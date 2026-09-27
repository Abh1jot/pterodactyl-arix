<?php

namespace Pterodactyl\Http\Controllers\Admin\Arix;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Crypt;
use Illuminate\View\View;
use Prologue\Alerts\AlertsMessageBag;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Jobs\Arix\ProcessServerMigrationJob;
use Pterodactyl\Models\Arix\ArixMigrationJob;
use Pterodactyl\Models\Arix\ArixMigrationLog;
use Pterodactyl\Models\Arix\ArixMigrationProfile;
use Pterodactyl\Services\Arix\MigrationApiService;

class ArixMigrationController extends Controller
{
    public function __construct(
        private AlertsMessageBag $alert
    ) {
    }

    // -----------------------------------------------------------------------
    // Main Dashboard
    // -----------------------------------------------------------------------

    public function index(): View
    {
        $profiles = ArixMigrationProfile::orderByDesc('created_at')->get();

        $activeJob = ArixMigrationJob::where('status', ArixMigrationJob::STATUS_RUNNING)
            ->with('profile')
            ->orderByDesc('started_at')
            ->first();

        $recentJobs = ArixMigrationJob::with('profile')
            ->orderByDesc('created_at')
            ->take(30)
            ->get();

        $queuedJobs = ArixMigrationJob::where('status', ArixMigrationJob::STATUS_QUEUED)
            ->orderBy('queue_position')
            ->count();

        $stats = [
            'total'     => ArixMigrationJob::count(),
            'completed' => ArixMigrationJob::where('status', ArixMigrationJob::STATUS_COMPLETED)->count(),
            'failed'    => ArixMigrationJob::where('status', ArixMigrationJob::STATUS_FAILED)->count(),
            'queued'    => $queuedJobs,
            'running'   => ArixMigrationJob::where('status', ArixMigrationJob::STATUS_RUNNING)->count(),
        ];

        return view('admin.arix.migration', [
            'profiles'  => $profiles,
            'activeJob' => $activeJob,
            'jobs'      => $recentJobs,
            'stats'     => $stats,
        ]);
    }

    // -----------------------------------------------------------------------
    // Profile Management
    // -----------------------------------------------------------------------

    public function storeProfile(Request $request): RedirectResponse
    {
        $request->validate([
            'name'           => 'required|string|max:100',
            'source_url'     => 'required|url',
            'source_api_key' => 'required|string',
            'dest_url'       => 'required|url',
            'dest_api_key'   => 'required|string',
        ]);

        ArixMigrationProfile::create([
            'name'           => $request->input('name'),
            'source_url'     => rtrim($request->input('source_url'), '/'),
            'source_api_key' => Crypt::encryptString($request->input('source_api_key')),
            'dest_url'       => rtrim($request->input('dest_url'), '/'),
            'dest_api_key'   => Crypt::encryptString($request->input('dest_api_key')),
            'created_by'     => Auth::id(),
        ]);

        $this->alert->success('Migration profile saved.')->flash();
        return redirect()->route('admin.arix.migration');
    }

    public function deleteProfile(int $id): RedirectResponse
    {
        ArixMigrationProfile::findOrFail($id)->delete();
        $this->alert->success('Profile deleted.')->flash();
        return redirect()->route('admin.arix.migration');
    }

    // -----------------------------------------------------------------------
    // API: Validate connection to both panels
    // -----------------------------------------------------------------------

    public function validatePanel(Request $request): JsonResponse
    {
        $url    = rtrim($request->input('url', ''), '/');
        $apiKey = $request->input('api_key', '');

        if (empty($url) || empty($apiKey)) {
            return response()->json(['success' => false, 'message' => 'URL and API key are required.'], 422);
        }

        try {
            $api = new MigrationApiService($url, $apiKey);
            $api->validateConnection();
            return response()->json(['success' => true, 'message' => 'Connected successfully.']);
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'message' => $e->getMessage()], 422);
        }
    }

    // -----------------------------------------------------------------------
    // API: Fetch servers from source panel
    // -----------------------------------------------------------------------

    public function fetchSourceServers(Request $request): JsonResponse
    {
        $profileId = $request->input('profile_id');
        $profile   = ArixMigrationProfile::findOrFail($profileId);

        try {
            $sourceKey = Crypt::decryptString($profile->source_api_key);
            $api       = new MigrationApiService($profile->source_url, $sourceKey);
            $servers   = $api->getAllServers();
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'message' => $e->getMessage()], 422);
        }

        return response()->json(['success' => true, 'servers' => $servers]);
    }

    // -----------------------------------------------------------------------
    // API: Pre-flight validation report for selected servers
    // -----------------------------------------------------------------------

    public function preflight(Request $request): JsonResponse
    {
        $request->validate([
            'profile_id'  => 'required|integer',
            'server_ids'  => 'required|array',
            'server_ids.*' => 'integer',
        ]);

        $profile = ArixMigrationProfile::findOrFail($request->input('profile_id'));

        try {
            $sourceKey = Crypt::decryptString($profile->source_api_key);
            $destKey   = Crypt::decryptString($profile->dest_api_key);
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'message' => 'Could not decrypt API keys.'], 500);
        }

        $source  = new MigrationApiService($profile->source_url, $sourceKey);
        $dest    = new MigrationApiService($profile->dest_url, $destKey);
        $results = [];

        try {
            $destNodes = $dest->getNodes();
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'message' => 'Could not fetch destination nodes: ' . $e->getMessage()], 422);
        }

        $totalFreeAllocs = 0;
        foreach ($destNodes as $node) {
            try {
                $allocs = $dest->getNodeAllocations((int) $node['attributes']['id']);
                foreach ($allocs as $alloc) {
                    if (empty($alloc['attributes']['assigned'])) {
                        $totalFreeAllocs++;
                    }
                }
            } catch (\Exception $e) {
                // skip
            }
        }

        foreach ($request->input('server_ids') as $serverId) {
            $checks  = [];
            $pass    = true;

            try {
                $server = $source->getServer((int) $serverId);
                $checks[] = ['label' => 'Source server exists', 'status' => 'pass', 'detail' => $server['name']];

                // Check egg exists on dest (match by name/nest, fallback to UUID)
                $eggAttr  = $server['relationships']['egg']['attributes'] ?? [];
                $nestAttr = $server['relationships']['nest']['attributes'] ?? [];
                $eggName  = $eggAttr['name'] ?? null;
                $nestName = $nestAttr['name'] ?? null;
                $eggUuid  = $eggAttr['uuid'] ?? null;

                $destEgg = null;
                if ($eggName || $eggUuid) {
                    try {
                        $destEgg = $dest->findMatchingEgg($eggName, $nestName, $eggUuid);
                    } catch (\Exception $e) {
                        // ignore
                    }
                }

                if ($destEgg) {
                    $checks[] = ['label' => 'Matching egg found on destination', 'status' => 'pass', 'detail' => $destEgg['name'] . ' (ID #' . $destEgg['id'] . ')'];
                } else {
                    $eggDisplayName = $eggName ?: "UUID {$eggUuid}";
                    $checks[] = ['label' => 'Matching egg found on destination', 'status' => 'fail', 'detail' => "Egg '{$eggDisplayName}' not found on destination panel"];
                    $pass = false;
                }

                // Check user
                $userEmail = $server['relationships']['user']['attributes']['email'] ?? null;
                if ($userEmail) {
                    $checks[] = ['label' => 'Server owner email', 'status' => 'info', 'detail' => $userEmail];
                }

                // Check allocations
                if ($totalFreeAllocs > 0) {
                    $checks[] = ['label' => 'Free allocation available', 'status' => 'pass', 'detail' => "{$totalFreeAllocs} free on destination"];
                } else {
                    $checks[] = ['label' => 'Free allocation available', 'status' => 'fail', 'detail' => 'No free allocations on destination'];
                    $pass = false;
                }

                // Disk check
                $diskMb = $server['limits']['disk'] ?? 0;
                $checks[] = ['label' => 'Required disk space', 'status' => 'info', 'detail' => $diskMb . ' MB'];

                // Check if already migrated
                $alreadyMigrated = ArixMigrationJob::where('source_server_id', $serverId)
                    ->where('status', ArixMigrationJob::STATUS_COMPLETED)->exists();
                if ($alreadyMigrated) {
                    $checks[] = ['label' => 'Already migrated', 'status' => 'warning', 'detail' => 'This server was already successfully migrated'];
                }

            } catch (\Exception $e) {
                $checks[] = ['label' => 'Source server lookup', 'status' => 'fail', 'detail' => $e->getMessage()];
                $pass = false;
            }

            $results[] = [
                'server_id' => $serverId,
                'name'      => $server['name'] ?? "Server #{$serverId}",
                'pass'      => $pass,
                'checks'    => $checks,
            ];
        }

        return response()->json(['success' => true, 'results' => $results]);
    }

    // -----------------------------------------------------------------------
    // Queue migration jobs
    // -----------------------------------------------------------------------

    public function queueMigrations(Request $request): JsonResponse
    {
        $request->validate([
            'profile_id'  => 'required|integer',
            'server_ids'  => 'required|array|min:1',
            'server_ids.*' => 'integer',
        ]);

        $profile    = ArixMigrationProfile::findOrFail($request->input('profile_id'));
        $serverIds  = $request->input('server_ids');
        $queued     = 0;
        $position   = ArixMigrationJob::where('status', ArixMigrationJob::STATUS_QUEUED)->max('queue_position') ?? 0;

        foreach ($serverIds as $serverId) {
            // Don't queue duplicates that are already queued/running
            $exists = ArixMigrationJob::where('source_server_id', $serverId)
                ->whereIn('status', [ArixMigrationJob::STATUS_QUEUED, ArixMigrationJob::STATUS_RUNNING])
                ->exists();

            if ($exists) {
                continue;
            }

            $position++;
            $job = ArixMigrationJob::create([
                'profile_id'       => $profile->id,
                'source_server_id' => (string) $serverId,
                'status'           => ArixMigrationJob::STATUS_QUEUED,
                'queue_position'   => $position,
                'initiated_by'     => Auth::id(),
            ]);

            ProcessServerMigrationJob::dispatch($job->id);
            $queued++;
        }

        if ($queued === 0) {
            return response()->json(['success' => false, 'message' => 'All selected servers are already queued or running.'], 422);
        }

        return response()->json(['success' => true, 'message' => "{$queued} migration(s) queued."]);
    }

    // -----------------------------------------------------------------------
    // Cancel a queued migration
    // -----------------------------------------------------------------------

    public function cancelJob(int $id): JsonResponse
    {
        $job = ArixMigrationJob::findOrFail($id);

        if ($job->status === ArixMigrationJob::STATUS_COMPLETED) {
            return response()->json(['success' => false, 'message' => 'Cannot cancel an already completed migration.'], 422);
        }

        $job->update([
            'status'        => ArixMigrationJob::STATUS_CANCELLED,
            'error_message' => 'Cancelled by administrator.',
        ]);

        ArixMigrationLog::create([
            'migration_job_id' => $job->id,
            'level'            => 'warning',
            'stage'            => $job->current_stage,
            'message'          => 'Migration was cancelled by administrator.',
        ]);

        return response()->json(['success' => true, 'message' => 'Migration cancelled.']);
    }

    // -----------------------------------------------------------------------
    // Retry a failed or cancelled migration
    // -----------------------------------------------------------------------

    public function retryJob(int $id): JsonResponse
    {
        $job = ArixMigrationJob::findOrFail($id);

        if (!$job->isFailed() && $job->status !== ArixMigrationJob::STATUS_CANCELLED) {
            return response()->json(['success' => false, 'message' => 'Only failed or cancelled jobs can be retried.'], 422);
        }

        // Reset the job
        $job->update([
            'status'          => ArixMigrationJob::STATUS_QUEUED,
            'current_stage'   => null,
            'error_message'   => null,
            'started_at'      => null,
            'completed_at'    => null,
            'dest_server_id'  => null,
            'dest_server_uuid' => null,
            'source_checksum' => null,
            'dest_checksum'   => null,
        ]);

        // Clear old logs
        ArixMigrationLog::where('migration_job_id', $id)->delete();

        ProcessServerMigrationJob::dispatch($id);

        return response()->json(['success' => true, 'message' => 'Migration re-queued.']);
    }

    // -----------------------------------------------------------------------
    // API: Poll job status (for live progress update)
    // -----------------------------------------------------------------------

    public function jobStatus(int $id): JsonResponse
    {
        $job = ArixMigrationJob::findOrFail($id);

        $logs = ArixMigrationLog::where('migration_job_id', $id)
            ->orderBy('created_at')
            ->get(['id', 'level', 'stage', 'message', 'created_at'])
            ->map(function ($l) {
                return [
                    'id'         => $l->id,
                    'level'      => $l->level,
                    'stage'      => $l->stage,
                    'message'    => $l->message,
                    'created_at' => $l->created_at?->toISOString(),
                ];
            });

        return response()->json([
            'id'            => $job->id,
            'status'        => $job->status,
            'current_stage' => $job->current_stage,
            'error_message' => $job->error_message,
            'started_at'    => $job->started_at?->toISOString(),
            'completed_at'  => $job->completed_at?->toISOString(),
            'source_checksum' => $job->source_checksum,
            'dest_checksum'  => $job->dest_checksum,
            'checksum_match' => $job->checksumMatch(),
            'logs'          => $logs,
        ]);
    }

    // -----------------------------------------------------------------------
    // API: Check if THIS server has been migrated (used by client-side banner)
    // -----------------------------------------------------------------------

    public function checkServerMigrated(string $serverUuid): JsonResponse
    {
        $migrated = ArixMigrationJob::where('source_server_uuid', $serverUuid)
            ->where('status', ArixMigrationJob::STATUS_COMPLETED)
            ->with('profile:id,dest_url')
            ->first();

        if (!$migrated) {
            return response()->json(['migrated' => false]);
        }

        return response()->json([
            'migrated'     => true,
            'dest_url'     => $migrated->profile->dest_url ?? null,
            'dest_uuid'    => $migrated->dest_server_uuid,
            'completed_at' => $migrated->completed_at?->toISOString(),
        ]);
    }
}
