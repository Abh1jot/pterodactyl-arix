<?php

namespace Pterodactyl\Services\Arix;

use Carbon\CarbonImmutable;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Lcobucci\JWT\Configuration;
use Lcobucci\JWT\Signer\Hmac\Sha256;
use Lcobucci\JWT\Signer\Key\InMemory;
use Pterodactyl\Extensions\Lcobucci\JWT\Encoding\TimestampDates;

/**
 * Pterodactyl Application API v1 client for a remote panel.
 * Used during server migration to create users, servers, etc. on the destination.
 */
class MigrationApiService
{
    private PendingRequest $http;
    private string $baseUrl;

    public function __construct(string $panelUrl, string $apiKey)
    {
        $this->baseUrl = rtrim($panelUrl, '/');

        $this->http = Http::withHeaders([
            'Authorization' => 'Bearer ' . $apiKey,
            'Accept' => 'application/json',
            'Content-Type' => 'application/json',
        ])->timeout(60);
    }

    // -----------------------------------------------------------------------
    // Connectivity / Validation
    // -----------------------------------------------------------------------

    /**
     * Validate API connectivity by fetching the panel info (nodes list page 1).
     */
    public function validateConnection(): array
    {
        $response = $this->http->get("{$this->baseUrl}/api/application/nodes?per_page=1");

        if (!$response->successful()) {
            throw new \RuntimeException("Cannot connect to panel at {$this->baseUrl}. HTTP {$response->status()}");
        }

        return $response->json();
    }

    // -----------------------------------------------------------------------
    // Nodes
    // -----------------------------------------------------------------------

    public function getNodes(): array
    {
        return $this->paginate('/api/application/nodes?include=location');
    }

    public function getNode(int $nodeId): array
    {
        return $this->http->get("{$this->baseUrl}/api/application/nodes/{$nodeId}")
            ->throw()
            ->json('attributes');
    }

    // -----------------------------------------------------------------------
    // Servers
    // -----------------------------------------------------------------------

    public function getServers(int $page = 1, int $perPage = 50): array
    {
        $response = $this->http->get("{$this->baseUrl}/api/application/servers", [
            'per_page' => $perPage,
            'page' => $page,
            'include' => 'user,egg,nest,node,location,allocations',
        ])->throw()->json();

        return $response;
    }

    public function getAllServers(): array
    {
        $all = [];
        $page = 1;
        do {
            $response = $this->getServers($page, 50);
            $all = array_merge($all, $response['data'] ?? []);
            $page++;
        } while (isset($response['meta']['pagination']['links']['next']));
        return $all;
    }

    public function getServer(int $serverId): array
    {
        return $this->http->get(
            "{$this->baseUrl}/api/application/servers/{$serverId}?include=user,egg,nest,node,location,allocations,variables"
        )->throw()->json('attributes');
    }

    /**
     * Create a server on the destination panel.
     */
    public function createServer(array $payload): array
    {
        $response = $this->http->timeout(120)->post("{$this->baseUrl}/api/application/servers", $payload);

        if (!$response->successful()) {
            $errors = $response->json('errors');
            if (is_array($errors) && !empty($errors)) {
                $details = array_map(function ($err) {
                    $detail = $err['detail'] ?? ($err['code'] ?? 'Unknown error');
                    $field  = $err['source']['field'] ?? null;
                    return $field ? "{$field}: {$detail}" : $detail;
                }, $errors);
                $message = implode(' | ', $details);
            } else {
                $message = $response->body() ?: "HTTP {$response->status()}";
            }
            throw new \RuntimeException("Server creation rejected by destination panel: {$message}");
        }

        return $response->json('attributes');
    }

    /**
     * Suspend a server (used to lock source server after migration).
     */
    public function suspendServer(int $serverId): void
    {
        $this->http->post("{$this->baseUrl}/api/application/servers/{$serverId}/suspend")
            ->throw();
    }

    /**
     * Delete a server (NOT used automatically — present for completeness).
     */
    public function deleteServer(int $serverId, bool $force = false): void
    {
        $endpoint = "{$this->baseUrl}/api/application/servers/{$serverId}";
        if ($force) {
            $endpoint .= '/force';
        }
        $this->http->delete($endpoint)->throw();
    }

    // -----------------------------------------------------------------------
    // Users
    // -----------------------------------------------------------------------

    public function getUsers(): array
    {
        return $this->paginate('/api/application/users');
    }

    public function getUserByEmail(string $email): ?array
    {
        $response = $this->http->get("{$this->baseUrl}/api/application/users", [
            'filter[email]' => $email,
        ])->throw()->json();

        $data = $response['data'] ?? [];
        if (empty($data)) {
            return null;
        }
        return $data[0]['attributes'];
    }

    public function createUser(array $payload): array
    {
        return $this->http->post("{$this->baseUrl}/api/application/users", $payload)
            ->throw()
            ->json('attributes');
    }

    // -----------------------------------------------------------------------
    // Eggs / Nests
    // -----------------------------------------------------------------------

    public function getNests(): array
    {
        return $this->paginate('/api/application/nests');
    }

    public function getEggsByNest(int $nestId): array
    {
        return $this->paginate("/api/application/nests/{$nestId}/eggs?include=variables");
    }

    private ?array $cachedNestsWithEggs = null;

    /**
     * Get all nests and their eggs from the panel, cached for this service instance.
     */
    public function getAllNestsWithEggs(bool $forceRefresh = false): array
    {
        if ($this->cachedNestsWithEggs !== null && !$forceRefresh) {
            return $this->cachedNestsWithEggs;
        }

        $results = [];
        $nests = $this->getNests();

        foreach ($nests as $nest) {
            $nestAttr = $nest['attributes'] ?? $nest;
            $nestId = (int) ($nestAttr['id'] ?? 0);
            if (!$nestId) {
                continue;
            }

            try {
                $eggs = $this->getEggsByNest($nestId);
            } catch (\Exception $e) {
                $eggs = [];
            }

            $formattedEggs = [];
            foreach ($eggs as $egg) {
                $eggAttr = $egg['attributes'] ?? $egg;
                if (!empty($egg['relationships'])) {
                    $eggAttr['relationships'] = $egg['relationships'];
                }
                $formattedEggs[] = $eggAttr;
            }

            $results[] = [
                'nest' => $nestAttr,
                'eggs' => $formattedEggs,
            ];
        }

        $this->cachedNestsWithEggs = $results;
        return $results;
    }

    /**
     * Find a matching egg on this panel.
     * Priority:
     * 1. Exact Egg Name + Same Nest Name (case-insensitive)
     * 2. Exact Egg Name across any Nest (case-insensitive)
     * 3. Normalized Egg Name (slug/alphanumeric match)
     * 4. UUID fallback match
     */
    public function findMatchingEgg(?string $eggName, ?string $nestName = null, ?string $eggUuid = null): ?array
    {
        $all = $this->getAllNestsWithEggs();

        $cleanEggName  = $eggName ? mb_strtolower(trim($eggName)) : null;
        $cleanNestName = $nestName ? mb_strtolower(trim($nestName)) : null;
        $eggSlug       = $eggName ? preg_replace('/[^a-z0-9]/', '', mb_strtolower($eggName)) : null;

        $exactEggOnly = null;
        $slugMatch    = null;
        $uuidMatch    = null;

        foreach ($all as $item) {
            $nest = $item['nest'];
            $currentNestName = mb_strtolower(trim($nest['name'] ?? ''));
            $nestMatches = ($cleanNestName !== null && $currentNestName === $cleanNestName);

            foreach ($item['eggs'] as $egg) {
                $currentEggName = mb_strtolower(trim($egg['name'] ?? ''));
                $currentEggUuid = $egg['uuid'] ?? '';
                $currentEggSlug = preg_replace('/[^a-z0-9]/', '', $currentEggName);

                // 1. Both Nest Name and Egg Name match exactly
                if ($cleanEggName && $currentEggName === $cleanEggName && $nestMatches) {
                    return $egg;
                }

                // 2. Exact Egg Name matches on any nest
                if ($cleanEggName && $currentEggName === $cleanEggName && !$exactEggOnly) {
                    $exactEggOnly = $egg;
                }

                // 3. Slug match (e.g. "Paper MC" == "PaperMC")
                if ($eggSlug && $currentEggSlug === $eggSlug && !$slugMatch) {
                    $slugMatch = $egg;
                }

                // 4. UUID fallback match
                if ($eggUuid && $currentEggUuid === $eggUuid && !$uuidMatch) {
                    $uuidMatch = $egg;
                }
            }
        }

        return $exactEggOnly ?? $slugMatch ?? $uuidMatch ?? null;
    }

    public function findEggByName(string $eggName, ?string $nestName = null): ?array
    {
        return $this->findMatchingEgg($eggName, $nestName, null);
    }

    public function findEggByUuid(string $uuid): ?array
    {
        return $this->findMatchingEgg(null, null, $uuid);
    }

    // -----------------------------------------------------------------------
    // Allocations
    // -----------------------------------------------------------------------

    public function getNodeAllocations(int $nodeId): array
    {
        return $this->paginate("/api/application/nodes/{$nodeId}/allocations");
    }

    public function getFreeAllocation(int $nodeId): ?array
    {
        $allocations = $this->getNodeAllocations($nodeId);
        foreach ($allocations as $alloc) {
            if (empty($alloc['attributes']['assigned'])) {
                return $alloc['attributes'];
            }
        }
        return null;
    }

    // -----------------------------------------------------------------------
    // Wings / Daemon (file operations via node FQDN)
    // -----------------------------------------------------------------------

    /**
     * Generate a signed Wings JWT for file download or upload.
     *
     * Wings validates the JWT signature against its daemon_token, and checks:
     *  - 'iss' (issuedBy) matches the panel URL configured in Wings
     *  - 'aud' (permittedFor) matches the node's own connection address
     *  - 'scope' contains the expected scope value
     *
     * @param string $daemonToken  The raw (decrypted) daemon token for the node
     * @param string $panelUrl     The base URL of the panel that owns this node
     * @param string $nodeAddress  The node's full connection address (e.g. https://wings.example.com:8080)
     * @param string $scope        'file-download' or 'file-upload'
     * @param string $serverUuid   The server UUID
     * @param string|null $filePath  Required for file-download scope
     */
    private function generateWingsJwt(
        string $daemonToken,
        string $panelUrl,
        string $nodeAddress,
        string $scope,
        string $serverUuid,
        ?string $filePath = null
    ): string {
        $config = Configuration::forSymmetricSigner(
            new Sha256(),
            InMemory::plainText($daemonToken)
        );

        $uniqueId  = Str::random(16);
        $identifier = hash('sha256', $uniqueId);
        $now        = CarbonImmutable::now();

        $builder = $config->builder(new TimestampDates())
            ->issuedBy(rtrim($panelUrl, '/'))
            ->permittedFor($nodeAddress)
            ->identifiedBy($identifier)
            ->withHeader('jti', $identifier)
            ->issuedAt($now)
            ->canOnlyBeUsedAfter($now->subMinutes(5))
            ->expiresAt($now->addMinutes(15))
            ->withClaim('server_uuid', $serverUuid)
            ->withClaim('scope', $scope)
            ->withClaim('unique_id', $uniqueId);

        if ($filePath !== null) {
            $builder = $builder->withClaim('file_path', $filePath);
        }

        return $builder->getToken($config->signer(), $config->signingKey())->toString();
    }

    /**
     * Tell the source Wings to compress the server files into a tar.gz archive.
     * Wings API: POST /api/servers/{uuid}/compress
     */
    public function compressServerFiles(string $nodeScheme, string $nodeFqdn, int $nodePort, string $daemonToken, string $serverUuid): array
    {
        $response = Http::withHeaders([
            'Authorization' => "Bearer {$daemonToken}",
            'Accept' => 'application/json',
            'Content-Type' => 'application/json',
        ])->timeout(300)->post(
            "{$nodeScheme}://{$nodeFqdn}:{$nodePort}/api/servers/{$serverUuid}/files/compress",
            [
                'root' => '/',
                'files' => ['.'],
            ]
        );

        if (!$response->successful()) {
            throw new \RuntimeException('Wings compress failed: ' . $response->body());
        }

        return $response->json();
    }

    /**
     * List directory contents on Wings to find archive name.
     */
    public function listWingsDirectory(string $nodeScheme, string $nodeFqdn, int $nodePort, string $daemonToken, string $serverUuid, string $dir = '/'): array
    {
        $response = Http::withHeaders([
            'Authorization' => "Bearer {$daemonToken}",
            'Accept' => 'application/json',
        ])->timeout(30)->get(
            "{$nodeScheme}://{$nodeFqdn}:{$nodePort}/api/servers/{$serverUuid}/files/list",
            ['directory' => $dir]
        );

        return $response->json() ?? [];
    }

    /**
     * Download a file from Wings using a signed JWT download token.
     *
     * Wings' /download/file endpoint requires a JWT signed with the node's daemon token.
     * Using /api/servers/{uuid}/files/contents is ONLY for small text files and will
     * return a JSON error for binary archives.
     *
     * @param string $panelUrl  The source panel's base URL (used as JWT issuer)
     */
    public function downloadWingsFile(
        string $nodeScheme,
        string $nodeFqdn,
        int $nodePort,
        string $daemonToken,
        string $serverUuid,
        string $filePath,
        string $localDestinationPath,
        string $panelUrl = ''
    ): int {
        $nodeAddress = "{$nodeScheme}://{$nodeFqdn}:{$nodePort}";

        // Build a signed JWT for the download
        $token = $this->generateWingsJwt(
            $daemonToken,
            $panelUrl ?: $this->baseUrl,
            $nodeAddress,
            'file-download',
            $serverUuid,
            $filePath
        );

        $url = "{$nodeAddress}/download/file?token=" . urlencode($token);

        $fp = fopen($localDestinationPath, 'w+b');
        if (!$fp) {
            throw new \RuntimeException("Failed to open local temporary file: {$localDestinationPath}");
        }

        $response = Http::withOptions([
            'sink'   => $fp,
            'verify' => false,
        ])
        ->timeout(1800)
        ->get($url);

        fclose($fp);

        if (!$response->successful()) {
            @unlink($localDestinationPath);
            throw new \RuntimeException("Wings download failed for '{$filePath}' (HTTP {$response->status()}): " . $response->body());
        }

        $size = filesize($localDestinationPath);
        if ($size === false || $size === 0) {
            @unlink($localDestinationPath);
            throw new \RuntimeException("Downloaded archive '{$filePath}' is 0 bytes — download may have failed silently.");
        }

        // Sanity check: reject tiny files that are clearly JSON error responses
        if ($size < 512) {
            $peek = file_get_contents($localDestinationPath, false, null, 0, 512);
            if ($peek !== false && (str_starts_with(trim($peek), '{') || str_starts_with(trim($peek), '['))) {
                @unlink($localDestinationPath);
                throw new \RuntimeException("Downloaded file looks like a JSON error response ({$size} bytes): " . trim($peek));
            }
        }

        return (int) $size;
    }

    /**
     * Upload a local file to destination Wings using a signed JWT upload token.
     *
     * Wings' /upload/file endpoint requires:
     *  - A JWT signed with the node's daemon token, scope 'file-upload'
     *  - A multipart/form-data POST with field 'files' containing the file stream
     *  - Query param ?directory=/ to place the file at the root of the server
     *
     * @param string $panelUrl  The destination panel's base URL (used as JWT issuer)
     */
    public function uploadWingsFile(
        string $nodeScheme,
        string $nodeFqdn,
        int $nodePort,
        string $daemonToken,
        string $serverUuid,
        string $fileName,
        string $localFilePath,
        string $panelUrl = ''
    ): void {
        if (!file_exists($localFilePath) || filesize($localFilePath) === 0) {
            throw new \RuntimeException("Local archive file is missing or empty: {$localFilePath}");
        }

        $nodeAddress = "{$nodeScheme}://{$nodeFqdn}:{$nodePort}";

        // Build a signed JWT for the upload
        $token = $this->generateWingsJwt(
            $daemonToken,
            $panelUrl ?: $this->baseUrl,
            $nodeAddress,
            'file-upload',
            $serverUuid
        );

        $uploadUrl = "{$nodeAddress}/upload/file?token=" . urlencode($token) . "&directory=/";

        $fp = fopen($localFilePath, 'rb');
        if (!$fp) {
            throw new \RuntimeException("Failed to open local archive for upload: {$localFilePath}");
        }

        $response = Http::withOptions(['verify' => false])
            ->timeout(1800)
            ->attach('files', $fp, $fileName)
            ->post($uploadUrl);

        if (is_resource($fp)) {
            fclose($fp);
        }

        if (!$response->successful()) {
            throw new \RuntimeException(
                "Wings upload failed for '{$fileName}' (HTTP {$response->status()}): " . $response->body()
            );
        }
    }

    /**
     * Decompress a tar.gz archive on the destination Wings.
     * Wings processes this in the background; we wait up to 15 minutes.
     */
    public function decompressWingsFile(string $nodeScheme, string $nodeFqdn, int $nodePort, string $daemonToken, string $serverUuid, string $filePath): void
    {
        $response = Http::withHeaders([
            'Authorization' => "Bearer {$daemonToken}",
            'Accept'        => 'application/json',
            'Content-Type'  => 'application/json',
        ])
        ->withOptions(['verify' => false])
        ->timeout(900) // 15 min — large archives can take a while
        ->post(
            "{$nodeScheme}://{$nodeFqdn}:{$nodePort}/api/servers/{$serverUuid}/files/decompress",
            [
                'root' => '/',
                'file' => $filePath,
            ]
        );

        if (!$response->successful()) {
            throw new \RuntimeException('Wings decompress failed: ' . $response->body());
        }
    }

    /**
     * Delete files from a server on Wings.
     */
    public function deleteWingsFiles(string $nodeScheme, string $nodeFqdn, int $nodePort, string $daemonToken, string $serverUuid, array $files, string $root = '/'): void
    {
        Http::withHeaders([
            'Authorization' => "Bearer {$daemonToken}",
            'Accept'        => 'application/json',
            'Content-Type'  => 'application/json',
        ])
        ->withOptions(['verify' => false])
        ->timeout(60)
        ->post(
            "{$nodeScheme}://{$nodeFqdn}:{$nodePort}/api/servers/{$serverUuid}/files/delete",
            [
                'root'  => $root,
                'files' => $files,
            ]
        );
    }

    /**
     * Get a node's daemon token (needed for Wings API calls).
     * This requires the source panel admin API key.
     */
    public function getNodeDaemonToken(int $nodeId): string
    {
        $node = $this->http->get("{$this->baseUrl}/api/application/nodes/{$nodeId}/configuration")
            ->throw()
            ->json();

        // token is at: $node['token']
        return $node['token'] ?? '';
    }

    /**
     * Power action on source server via Wings.
     */
    public function serverPowerAction(string $nodeScheme, string $nodeFqdn, int $nodePort, string $daemonToken, string $serverUuid, string $action): void
    {
        $response = Http::withHeaders([
            'Authorization' => "Bearer {$daemonToken}",
            'Accept' => 'application/json',
            'Content-Type' => 'application/json',
        ])->timeout(60)->post(
            "{$nodeScheme}://{$nodeFqdn}:{$nodePort}/api/servers/{$serverUuid}/power",
            ['action' => $action] // start|stop|restart|kill
        );

        if (!$response->successful()) {
            throw new \RuntimeException("Wings power action '{$action}' failed: " . $response->body());
        }
    }

    // -----------------------------------------------------------------------
    // Helpers
    // -----------------------------------------------------------------------

    private function paginate(string $endpoint): array
    {
        $all = [];
        $page = 1;
        do {
            $response = $this->http->get("{$this->baseUrl}{$endpoint}", [
                'page' => $page,
                'per_page' => 100,
            ])->throw()->json();

            $all = array_merge($all, $response['data'] ?? []);
            $page++;
        } while (!empty($response['meta']['pagination']['links']['next']));

        return $all;
    }
}
