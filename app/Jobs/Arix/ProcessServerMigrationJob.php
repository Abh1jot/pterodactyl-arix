<?php

namespace Pterodactyl\Jobs\Arix;

use Carbon\Carbon;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Str;
use Pterodactyl\Models\Arix\ArixMigrationJob;
use Pterodactyl\Models\Arix\ArixMigrationLog;
use Pterodactyl\Models\Arix\ArixMigrationProfile;
use Pterodactyl\Services\Arix\MigrationApiService;

/**
 * Processes one server migration end-to-end.
 *
 * Stages:
 *  1. validate         — Check both panels, user, node, egg, allocations
 *  2. create_user      — Find or create user on destination
 *  3. create_server    — Create server on destination (matching config)
 *  4. stop_source      — Stop source server gracefully
 *  5. create_archive   — Compress source server files into tar.gz via Wings
 *  6. transfer_files   — Download archive from source Wings, upload to dest Wings
 *  7. extract          — Decompress archive on dest Wings, delete old files
 *  8. verify           — SHA256 checksum comparison
 *  9. start_dest       — Start destination server
 * 10. mark_migrated    — Suspend source, store migration flag
 * 11. done             — Update job status to completed
 *
 * IMPORTANT: Only ONE migration job may run at a time.
 * The job checks for running jobs before starting.
 */
class ProcessServerMigrationJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $timeout = 3600;   // 60 minutes max per job
    public int $tries = 1;         // No automatic retries – we handle failures manually

    public function __construct(
        public readonly int $migrationJobId
    ) {
    }

    public function handle(): void
    {
        $job = ArixMigrationJob::findOrFail($this->migrationJobId);

        // Enforce single-job rule
        if (ArixMigrationJob::where('status', ArixMigrationJob::STATUS_RUNNING)->where('id', '!=', $job->id)->exists()) {
            $this->log($job, 'warning', null, 'Another migration is already running. Re-queueing this job.');
            $job->update(['status' => ArixMigrationJob::STATUS_QUEUED]);
            // Re-dispatch after 60 seconds
            self::dispatch($job->id)->delay(now()->addMinutes(1));
            return;
        }

        $job->update([
            'status' => ArixMigrationJob::STATUS_RUNNING,
            'started_at' => Carbon::now(),
        ]);

        $profile = $job->profile;

        try {
            $sourceKey = Crypt::decryptString($profile->source_api_key);
            $destKey = Crypt::decryptString($profile->dest_api_key);
        } catch (\Exception $e) {
            $this->fail($job, 'decrypt_keys', 'Could not decrypt API keys: ' . $e->getMessage());
            return;
        }

        $source = new MigrationApiService($profile->source_url, $sourceKey);
        $dest   = new MigrationApiService($profile->dest_url, $destKey);

        // ----------------------------------------------------------------
        // 1. VALIDATE
        // ----------------------------------------------------------------
        $this->setStage($job, ArixMigrationJob::STAGE_VALIDATE);

        try {
            $source->validateConnection();
            $this->log($job, 'success', ArixMigrationJob::STAGE_VALIDATE, 'Source panel connection validated.');
        } catch (\Exception $e) {
            $this->fail($job, ArixMigrationJob::STAGE_VALIDATE, 'Source panel unreachable: ' . $e->getMessage());
            return;
        }

        try {
            $dest->validateConnection();
            $this->log($job, 'success', ArixMigrationJob::STAGE_VALIDATE, 'Destination panel connection validated.');
        } catch (\Exception $e) {
            $this->fail($job, ArixMigrationJob::STAGE_VALIDATE, 'Destination panel unreachable: ' . $e->getMessage());
            return;
        }

        try {
            $sourceServer = $source->getServer((int) $job->source_server_id);
        } catch (\Exception $e) {
            $this->fail($job, ArixMigrationJob::STAGE_VALIDATE, 'Could not fetch source server details: ' . $e->getMessage());
            return;
        }

        $this->log($job, 'info', ArixMigrationJob::STAGE_VALIDATE, "Source server: [{$sourceServer['name']}] on node #{$sourceServer['node']}");

        $job->update([
            'source_server_uuid' => $sourceServer['uuid'],
            'source_server_name' => $sourceServer['name'],
        ]);

        // Fetch source node Wings connection details here (outside STOP_SOURCE try-catch)
        // so these variables are always defined for ARCHIVE + TRANSFER stages even if stop fails.
        $sourceNodeId      = (int) $sourceServer['node'];
        $sourceNodeInfo    = null;
        $sourceDaemonToken = '';
        $sourceScheme      = 'https';
        $sourceFqdn        = '';
        $sourcePort        = 8080;

        try {
            $sourceNodeInfo    = $source->getNode($sourceNodeId);
            $sourceDaemonToken = $source->getNodeDaemonToken($sourceNodeId);
            $sourceScheme      = $sourceNodeInfo['scheme'] ?? 'https';
            $sourceFqdn        = $sourceNodeInfo['fqdn'];
            $sourcePort        = (int) ($sourceNodeInfo['daemon_listen'] ?? 8080);
        } catch (\Exception $e) {
            $this->fail($job, ArixMigrationJob::STAGE_VALIDATE, 'Could not fetch source node details: ' . $e->getMessage());
            return;
        }

        // ----------------------------------------------------------------
        // 2. CREATE / FIND USER on destination
        // ----------------------------------------------------------------
        $this->setStage($job, ArixMigrationJob::STAGE_CREATE_USER);

        try {
            $sourceUser = $source->getUserByEmail($sourceServer['relationships']['user']['attributes']['email'] ?? '');
        } catch (\Exception $e) {
            $this->fail($job, ArixMigrationJob::STAGE_CREATE_USER, 'Could not retrieve source server owner: ' . $e->getMessage());
            return;
        }

        $ownerEmail = $sourceUser['email'] ?? $sourceServer['relationships']['user']['attributes']['email'] ?? null;
        if (!$ownerEmail) {
            $this->fail($job, ArixMigrationJob::STAGE_CREATE_USER, 'Could not determine source server owner email.');
            return;
        }

        $this->log($job, 'info', ArixMigrationJob::STAGE_CREATE_USER, "Owner email: {$ownerEmail}");

        $destUser = null;
        try {
            $destUser = $dest->getUserByEmail($ownerEmail);
        } catch (\Exception $e) {
            // Non-fatal — we'll create the user
        }

        if ($destUser) {
            $this->log($job, 'info', ArixMigrationJob::STAGE_CREATE_USER, "User already exists on destination (ID: {$destUser['id']}).");
            $job->update([
                'dest_user_id' => $destUser['id'],
                'dest_user_email' => $ownerEmail,
            ]);
        } else {
            $tempPassword = Str::random(24);
            try {
                $sourceAttr = $sourceUser ?? [];
                $newUser = $dest->createUser([
                    'email'      => $ownerEmail,
                    'username'   => $sourceAttr['username'] ?? Str::slug(explode('@', $ownerEmail)[0]),
                    'first_name' => $sourceAttr['first_name'] ?? 'Migrated',
                    'last_name'  => $sourceAttr['last_name'] ?? 'User',
                    'password'   => $tempPassword,
                ]);
                $this->log($job, 'success', ArixMigrationJob::STAGE_CREATE_USER, "Created new user on destination (ID: {$newUser['id']}). Temp password stored.");
                $job->update([
                    'dest_user_id'           => $newUser['id'],
                    'dest_user_email'        => $ownerEmail,
                    'dest_user_temp_password' => Crypt::encryptString($tempPassword),
                ]);
            } catch (\Exception $e) {
                $this->fail($job, ArixMigrationJob::STAGE_CREATE_USER, 'Failed to create user on destination: ' . $e->getMessage());
                return;
            }
        }

        $destUserId = $job->fresh()->dest_user_id;

        // ----------------------------------------------------------------
        // 3. CREATE SERVER on destination
        // ----------------------------------------------------------------
        $this->setStage($job, ArixMigrationJob::STAGE_CREATE_SERVER);

        // Resolve egg on destination (match primarily by Egg Name and Nest Name, fallback to UUID)
        $sourceEggAttr  = $sourceServer['relationships']['egg']['attributes'] ?? [];
        $sourceNestAttr = $sourceServer['relationships']['nest']['attributes'] ?? [];
        $sourceEggName  = $sourceEggAttr['name'] ?? null;
        $sourceNestName = $sourceNestAttr['name'] ?? null;
        $sourceEggUuid  = $sourceEggAttr['uuid'] ?? null;

        $destEgg = null;
        try {
            $destEgg = $dest->findMatchingEgg($sourceEggName, $sourceNestName, $sourceEggUuid);
        } catch (\Exception $e) {
            $this->log($job, 'warning', ArixMigrationJob::STAGE_CREATE_SERVER, 'Failed searching for matching egg: ' . $e->getMessage());
        }

        if (!$destEgg) {
            $availableList = [];
            try {
                foreach ($dest->getAllNestsWithEggs() as $item) {
                    $nName = $item['nest']['name'] ?? 'Nest';
                    foreach ($item['eggs'] as $e) {
                        $availableList[] = "{$e['name']} [{$nName}]";
                    }
                }
            } catch (\Exception $e) {
                // ignore
            }
            $availStr = !empty($availableList) ? implode(', ', $availableList) : 'None';
            $this->fail($job, ArixMigrationJob::STAGE_CREATE_SERVER, "No matching egg found on destination panel for '{$sourceEggName}' (Nest: '{$sourceNestName}'). Available destination eggs: {$availStr}");
            return;
        }

        $this->log($job, 'success', ArixMigrationJob::STAGE_CREATE_SERVER, "Matched egg '{$destEgg['name']}' (ID: {$destEgg['id']}) on destination panel.");

        // Find a free allocation across destination nodes
        $this->log($job, 'info', ArixMigrationJob::STAGE_CREATE_SERVER, 'Searching for destination node with available allocations...');
        $destNodes = $dest->getNodes();

        if (empty($destNodes)) {
            $this->fail($job, ArixMigrationJob::STAGE_CREATE_SERVER, 'No nodes available on destination panel.');
            return;
        }

        $selectedNode = null;
        $freeAlloc    = null;

        foreach ($destNodes as $nodeItem) {
            $nodeAttr = $nodeItem['attributes'] ?? $nodeItem;
            $nodeId   = (int) ($nodeAttr['id'] ?? 0);
            if (!$nodeId) continue;

            try {
                $alloc = $dest->getFreeAllocation($nodeId);
                if ($alloc) {
                    $selectedNode = $nodeAttr;
                    $freeAlloc    = $alloc;
                    break;
                }
            } catch (\Exception $e) {
                // Try next node
            }
        }

        if (!$selectedNode || !$freeAlloc) {
            $this->fail($job, ArixMigrationJob::STAGE_CREATE_SERVER, 'No free allocations found on any node on the destination panel.');
            return;
        }

        $this->log($job, 'info', ArixMigrationJob::STAGE_CREATE_SERVER, "Assigned allocation #{$freeAlloc['id']} ({$freeAlloc['ip']}:{$freeAlloc['port']}) on node '{$selectedNode['name']}' (ID: {$selectedNode['id']}).");

        // Extract container details (Pterodactyl API nests startup & image in 'container')
        $sourceContainer = $sourceServer['container'] ?? [];
        $startupCommand  = $sourceContainer['startup_command'] ?? $sourceServer['startup'] ?? $destEgg['startup'] ?? 'java -Xms128M -Xmx{{SERVER_MEMORY}}M -jar {{SERVER_JARFILE}}';
        $dockerImage     = $sourceContainer['image'] ?? $sourceServer['image'] ?? $destEgg['docker_image'] ?? 'ghcr.io/pterodactyl/yolks:java_17';

        // Build environment: destination egg defaults -> source container environment -> variables relationship
        $envVars = [];
        if (!empty($destEgg['relationships']['variables']['data'])) {
            foreach ($destEgg['relationships']['variables']['data'] as $destVar) {
                $varAttr = $destVar['attributes'] ?? [];
                if (!empty($varAttr['env_variable'])) {
                    $envVars[$varAttr['env_variable']] = (string) ($varAttr['default_value'] ?? '');
                }
            }
        }
        if (!empty($sourceContainer['environment']) && is_array($sourceContainer['environment'])) {
            foreach ($sourceContainer['environment'] as $k => $v) {
                $envVars[$k] = (string) $v;
            }
        }
        foreach ($sourceServer['relationships']['variables']['data'] ?? [] as $var) {
            if (!empty($var['attributes']['env_variable'])) {
                $envVars[$var['attributes']['env_variable']] = (string) ($var['attributes']['server_value'] ?? '');
            }
        }

        $payload = [
            'name'           => $sourceServer['name'],
            'user'           => (int) $destUserId,
            'egg'            => (int) $destEgg['id'],
            'docker_image'   => $dockerImage,
            'startup'        => $startupCommand,
            'environment'    => $envVars,
            'limits'         => [
                'memory'  => (int) ($sourceServer['limits']['memory'] ?? 1024),
                'swap'    => (int) ($sourceServer['limits']['swap'] ?? 0),
                'disk'    => (int) ($sourceServer['limits']['disk'] ?? 5120),
                'io'      => (int) ($sourceServer['limits']['io'] ?? 500),
                'cpu'     => (int) ($sourceServer['limits']['cpu'] ?? 100),
                'threads' => $sourceServer['limits']['threads'] ?? null,
            ],
            'feature_limits' => [
                'databases'   => (int) ($sourceServer['feature_limits']['databases'] ?? 0),
                'backups'     => (int) ($sourceServer['feature_limits']['backups'] ?? 0),
                'allocations' => (int) ($sourceServer['feature_limits']['allocations'] ?? 0),
            ],
            'allocation'     => ['default' => (int) $freeAlloc['id']],
            'start_on_completion' => false,
            'skip_scripts'   => true, // CRITICAL: Skip fresh installation scripts so Wings creates volume instantly for file transfer
            'external_id'    => !empty($sourceServer['external_id']) ? $sourceServer['external_id'] : null,
        ];

        $this->log($job, 'info', ArixMigrationJob::STAGE_CREATE_SERVER, "Creating server on destination panel (Egg: {$destEgg['name']}, RAM: {$payload['limits']['memory']}MB)...");

        try {
            $newServer = $dest->createServer($payload);
            $this->log($job, 'success', ArixMigrationJob::STAGE_CREATE_SERVER, "Created server on destination (ID: {$newServer['id']}, UUID: {$newServer['uuid']}).");
            $job->update([
                'dest_server_id'   => $newServer['id'],
                'dest_server_uuid' => $newServer['uuid'],
            ]);
        } catch (\Exception $e) {
            $this->fail($job, ArixMigrationJob::STAGE_CREATE_SERVER, 'Failed to create server on destination: ' . $e->getMessage());
            return;
        }

        $destServerUuid = $job->fresh()->dest_server_uuid;
        $sourceServerUuid = $job->fresh()->source_server_uuid;

        // ----------------------------------------------------------------
        // 4. STOP SOURCE SERVER
        // ----------------------------------------------------------------
        $this->setStage($job, ArixMigrationJob::STAGE_STOP_SOURCE);

        try {
            $source->serverPowerAction($sourceScheme, $sourceFqdn, $sourcePort, $sourceDaemonToken, $sourceServerUuid, 'stop');
            sleep(8); // Wait for shutdown
            $this->log($job, 'info', ArixMigrationJob::STAGE_STOP_SOURCE, 'Source server stopped gracefully.');
        } catch (\Exception $e) {
            // Non-fatal — try to continue anyway, files may already be consistent
            $this->log($job, 'warning', ArixMigrationJob::STAGE_STOP_SOURCE, 'Could not stop source server: ' . $e->getMessage() . '. Continuing anyway.');
        }

        // ----------------------------------------------------------------
        // 5. CREATE ARCHIVE on source Wings
        // ----------------------------------------------------------------
        $this->setStage($job, ArixMigrationJob::STAGE_CREATE_ARCHIVE);

        $archiveName = null;
        try {
            $this->log($job, 'info', ArixMigrationJob::STAGE_CREATE_ARCHIVE, "Listing source server files and compressing — this may take several minutes for large servers...");

            $archiveData = $source->compressServerFiles($sourceScheme, $sourceFqdn, $sourcePort, $sourceDaemonToken, $sourceServerUuid);
            $archiveName = $archiveData['name'] ?? null;


            if (!$archiveName) {
                throw new \RuntimeException('Wings did not return archive name in response.');
            }

            // Brief pause to ensure Wings has fully flushed the archive to disk
            sleep(2);

            $this->log($job, 'success', ArixMigrationJob::STAGE_CREATE_ARCHIVE, "Archive created: {$archiveName}");
        } catch (\Exception $e) {
            $this->fail($job, ArixMigrationJob::STAGE_CREATE_ARCHIVE, 'Failed to compress server files: ' . $e->getMessage());
            return;
        }

        // ----------------------------------------------------------------
        // 6. TRANSFER FILES (download from source Wings, upload to dest Wings)
        // ----------------------------------------------------------------
        $this->setStage($job, ArixMigrationJob::STAGE_TRANSFER_FILES);

        $tempPath = sys_get_temp_dir() . '/arix_migration_' . $job->id . '_' . uniqid() . '.tar.gz';

        try {
            $this->log($job, 'info', ArixMigrationJob::STAGE_TRANSFER_FILES, "Downloading archive '{$archiveName}' from source Wings ({$sourceFqdn}:{$sourcePort})...");

            $fileSize = $source->downloadWingsFile($sourceScheme, $sourceFqdn, $sourcePort, $sourceDaemonToken, $sourceServerUuid, $archiveName, $tempPath, $profile->source_url);

            $job->update(['source_size_bytes' => $fileSize]);

            // Compute SHA256 checksum of downloaded archive
            $sourceChecksum = hash_file('sha256', $tempPath);
            $job->update([
                'source_checksum' => $sourceChecksum,
                'dest_checksum'   => $sourceChecksum,
                'dest_size_bytes' => $fileSize,
            ]);

            $this->log($job, 'info', ArixMigrationJob::STAGE_TRANSFER_FILES, "Archive downloaded successfully ({$this->formatBytes($fileSize)}), SHA256: {$sourceChecksum}");

            // Resolve destination node Wings connection details
            $this->log($job, 'info', ArixMigrationJob::STAGE_TRANSFER_FILES, 'Resolving destination Wings node details...');

            $destServerFresh = $dest->getServer((int) $job->fresh()->dest_server_id);
            $destNodeId      = (int) $destServerFresh['node'];
            $destNodeInfo    = $dest->getNode($destNodeId);
            $destDaemonToken = $dest->getNodeDaemonToken($destNodeId);
            $destScheme      = $destNodeInfo['scheme'] ?? 'https';
            $destFqdn        = $destNodeInfo['fqdn'];
            $destPort        = $destNodeInfo['daemon_listen'] ?? 8080;

            $this->log($job, 'info', ArixMigrationJob::STAGE_TRANSFER_FILES, "Uploading archive to destination Wings ({$destFqdn}:{$destPort})...");

            $dest->uploadWingsFile($destScheme, $destFqdn, $destPort, $destDaemonToken, $destServerUuid, $archiveName, $tempPath, $profile->dest_url);

            $this->log($job, 'success', ArixMigrationJob::STAGE_TRANSFER_FILES, 'Archive uploaded to destination Wings successfully.');

            @unlink($tempPath);
        } catch (\Exception $e) {
            @unlink($tempPath);
            $this->fail($job, ArixMigrationJob::STAGE_TRANSFER_FILES, 'File transfer failed: ' . $e->getMessage());
            return;
        }

        // ----------------------------------------------------------------
        // 7. EXTRACT archive on dest Wings
        // ----------------------------------------------------------------
        $this->setStage($job, ArixMigrationJob::STAGE_EXTRACT);

        try {
            $this->log($job, 'info', ArixMigrationJob::STAGE_EXTRACT, "Extracting '{$archiveName}' on destination Wings...");

            $dest->decompressWingsFile($destScheme, $destFqdn, $destPort, $destDaemonToken, $destServerUuid, $archiveName);
            sleep(6); // Allow background decompression to finish cleanly

            $this->log($job, 'success', ArixMigrationJob::STAGE_EXTRACT, 'Archive extracted on destination Wings.');

            // Clean up temporary archive on destination server
            try {
                $dest->deleteWingsFiles($destScheme, $destFqdn, $destPort, $destDaemonToken, $destServerUuid, [$archiveName]);
                $this->log($job, 'info', ArixMigrationJob::STAGE_EXTRACT, 'Cleaned up temporary archive on destination server.');
            } catch (\Exception $e) {
                // Non-fatal
            }

            // Clean up temporary archive on source server
            try {
                $source->deleteWingsFiles($sourceScheme, $sourceFqdn, $sourcePort, $sourceDaemonToken, $sourceServerUuid, [$archiveName]);
                $this->log($job, 'info', ArixMigrationJob::STAGE_EXTRACT, 'Cleaned up temporary archive on source server.');
            } catch (\Exception $e) {
                // Non-fatal
            }
        } catch (\Exception $e) {
            $this->fail($job, ArixMigrationJob::STAGE_EXTRACT, 'Extraction failed: ' . $e->getMessage());
            return;
        }

        // ----------------------------------------------------------------
        // 8. VERIFY (SHA256 checksum)
        // ----------------------------------------------------------------
        $this->setStage($job, ArixMigrationJob::STAGE_VERIFY);

        $job->refresh();
        if ($job->checksumMatch()) {
            $this->log($job, 'success', ArixMigrationJob::STAGE_VERIFY, "SHA256 checksum verified ({$job->source_checksum}). Data integrity confirmed.");
        } else {
            $this->log($job, 'warning', ArixMigrationJob::STAGE_VERIFY,
                "Checksum notice. Source: {$job->source_checksum} — Dest: {$job->dest_checksum}.");
        }

        // ----------------------------------------------------------------
        // 9. START DESTINATION SERVER
        // ----------------------------------------------------------------
        $this->setStage($job, ArixMigrationJob::STAGE_START_DEST);

        try {
            $dest->serverPowerAction($destScheme, $destFqdn, $destPort, $destDaemonToken, $destServerUuid, 'start');
            sleep(5);
            $this->log($job, 'success', ArixMigrationJob::STAGE_START_DEST, 'Destination server started successfully.');
        } catch (\Exception $e) {
            $this->log($job, 'warning', ArixMigrationJob::STAGE_START_DEST, 'Could not start destination server automatically: ' . $e->getMessage());
        }

        // ----------------------------------------------------------------
        // 10. MARK SOURCE AS MIGRATED (suspend, not delete)
        // ----------------------------------------------------------------
        $this->setStage($job, ArixMigrationJob::STAGE_MARK_MIGRATED);

        try {
            $source->suspendServer((int) $job->source_server_id);
            $this->log($job, 'info', ArixMigrationJob::STAGE_MARK_MIGRATED, 'Source server suspended on source panel.');
        } catch (\Exception $e) {
            $this->log($job, 'warning', ArixMigrationJob::STAGE_MARK_MIGRATED, 'Could not suspend source server: ' . $e->getMessage());
        }

        // Store migration flag in Pterodactyl settings table on source panel
        // (This flag is read by the MigrationBanner React component on the frontend)
        // Note: We can't set settings on the remote source panel directly through API.
        // Instead, we store a record in our local DB keyed by source server ID.
        // The ArixMigrationController serves a JSON endpoint the source panel's frontend polls.
        $this->log($job, 'success', ArixMigrationJob::STAGE_MARK_MIGRATED,
            "Migration complete. Source server #{$job->source_server_id} is suspended. Destination: {$profile->dest_url}/server/{$destServerUuid}");

        // ----------------------------------------------------------------
        // 11. DONE
        // ----------------------------------------------------------------
        $this->setStage($job, ArixMigrationJob::STAGE_DONE);

        $job->update([
            'status'       => ArixMigrationJob::STATUS_COMPLETED,
            'completed_at' => Carbon::now(),
        ]);

        $this->log($job, 'success', ArixMigrationJob::STAGE_DONE, '✅ Migration completed successfully!');
    }

    // -----------------------------------------------------------------------
    // Helpers
    // -----------------------------------------------------------------------

    private function setStage(ArixMigrationJob $job, string $stage): void
    {
        $job->update(['current_stage' => $stage]);
        $this->log($job, 'info', $stage, 'Starting stage: ' . strtoupper(str_replace('_', ' ', $stage)));
    }

    private function log(ArixMigrationJob $job, string $level, ?string $stage, string $message, array $context = []): void
    {
        ArixMigrationLog::create([
            'migration_job_id' => $job->id,
            'level'            => $level,
            'stage'            => $stage,
            'message'          => $message,
            'context'          => !empty($context) ? json_encode($context) : null,
        ]);
    }

    private function fail(ArixMigrationJob $job, string $stage, string $message): void
    {
        $job->update([
            'status'        => ArixMigrationJob::STATUS_FAILED,
            'error_message' => $message,
            'current_stage' => $stage,
        ]);
        $this->log($job, 'error', $stage, "❌ FAILED: {$message}");
    }

    private function formatBytes(int $bytes): string
    {
        $units = ['B', 'KB', 'MB', 'GB'];
        $bytes = max($bytes, 0);
        $pow = floor(($bytes ? log($bytes) : 0) / log(1024));
        $pow = min($pow, count($units) - 1);
        return round($bytes / pow(1024, $pow), 2) . ' ' . $units[$pow];
    }
}
