<?php

namespace Pterodactyl\Services\Arix;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;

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
     * Download a file from Wings daemon directly to a local file path using stream sink.
     */
    public function downloadWingsFile(string $nodeScheme, string $nodeFqdn, int $nodePort, string $daemonToken, string $serverUuid, string $filePath, string $localDestinationPath): int
    {
        $url = "{$nodeScheme}://{$nodeFqdn}:{$nodePort}/api/servers/{$serverUuid}/files/contents?file=" . urlencode($filePath);

        $fp = fopen($localDestinationPath, 'w+b');
        if (!$fp) {
            throw new \RuntimeException("Failed to open local temporary file: {$localDestinationPath}");
        }

        $response = Http::withHeaders([
            'Authorization' => "Bearer {$daemonToken}",
        ])
        ->withOptions([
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
        if ($size === 0) {
            @unlink($localDestinationPath);
            throw new \RuntimeException("Downloaded archive '{$filePath}' is 0 bytes.");
        }

        return (int) $size;
    }

    /**
     * Upload a local file to destination Wings server.
     */
    public function uploadWingsFile(string $nodeScheme, string $nodeFqdn, int $nodePort, string $daemonToken, string $serverUuid, string $fileName, string $localFilePath): void
    {
        if (!file_exists($localFilePath) || filesize($localFilePath) === 0) {
            throw new \RuntimeException("Local archive file is missing or empty: {$localFilePath}");
        }

        $url = "{$nodeScheme}://{$nodeFqdn}:{$nodePort}/api/servers/{$serverUuid}/files/write?file=" . urlencode($fileName);

        $fp = fopen($localFilePath, 'rb');
        $response = Http::withHeaders([
            'Authorization' => "Bearer {$daemonToken}",
            'Content-Type'  => 'application/octet-stream',
        ])
        ->withOptions([
            'body'   => $fp,
            'verify' => false,
        ])
        ->timeout(1800)
        ->post($url);

        if (is_resource($fp)) {
            fclose($fp);
        }

        if ($response->successful()) {
            return;
        }

        // Fallback: try multipart form upload
        $fp = fopen($localFilePath, 'rb');
        $responseFallback = Http::withHeaders([
            'Authorization' => "Bearer {$daemonToken}",
        ])
        ->withOptions(['verify' => false])
        ->timeout(1800)
        ->attach('files', $fp, $fileName)
        ->post("{$nodeScheme}://{$nodeFqdn}:{$nodePort}/api/servers/{$serverUuid}/files/upload?directory=/");

        if (is_resource($fp)) {
            fclose($fp);
        }

        if (!$responseFallback->successful()) {
            throw new \RuntimeException("Wings upload failed for {$fileName} (HTTP {$response->status()} / Fallback HTTP {$responseFallback->status()}): " . $response->body());
        }
    }

    /**
     * Decompress a tar.gz archive on the destination Wings.
     */
    public function decompressWingsFile(string $nodeScheme, string $nodeFqdn, int $nodePort, string $daemonToken, string $serverUuid, string $filePath): void
    {
        $response = Http::withHeaders([
            'Authorization' => "Bearer {$daemonToken}",
            'Accept'        => 'application/json',
            'Content-Type'  => 'application/json',
        ])
        ->withOptions(['verify' => false])
        ->timeout(600)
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
