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
        ])->timeout(30);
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
        return $this->http->post("{$this->baseUrl}/api/application/servers", $payload)
            ->throw()
            ->json('attributes');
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

    public function findEggByUuid(string $uuid): ?array
    {
        $nests = $this->getNests();
        foreach ($nests as $nest) {
            $nestId = $nest['attributes']['id'];
            $eggs = $this->getEggsByNest($nestId);
            foreach ($eggs as $egg) {
                if (($egg['attributes']['uuid'] ?? null) === $uuid) {
                    return $egg['attributes'];
                }
            }
        }
        return null;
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
     * Get a download link from Wings for a file (for inter-node transfer).
     */
    public function getWingsDownloadUrl(string $nodeScheme, string $nodeFqdn, int $nodePort, string $daemonToken, string $serverUuid, string $filePath): string
    {
        $response = Http::withHeaders([
            'Authorization' => "Bearer {$daemonToken}",
            'Accept' => 'application/json',
        ])->timeout(30)->get(
            "{$nodeScheme}://{$nodeFqdn}:{$nodePort}/api/servers/{$serverUuid}/files/download",
            ['file' => $filePath]
        );

        return $response->json('url') ?? '';
    }

    /**
     * Upload a file to the destination Wings server.
     */
    public function uploadWingsFile(string $nodeScheme, string $nodeFqdn, int $nodePort, string $daemonToken, string $serverUuid, string $directory, $fileContents, string $fileName): void
    {
        $response = Http::withHeaders([
            'Authorization' => "Bearer {$daemonToken}",
        ])->timeout(600)->attach('files', $fileContents, $fileName)->post(
            "{$nodeScheme}://{$nodeFqdn}:{$nodePort}/api/servers/{$serverUuid}/files/upload?directory={$directory}"
        );

        if (!$response->successful()) {
            throw new \RuntimeException("Wings upload failed for {$fileName}: " . $response->body());
        }
    }

    /**
     * Decompress a tar.gz archive on the destination Wings.
     */
    public function decompressWingsFile(string $nodeScheme, string $nodeFqdn, int $nodePort, string $daemonToken, string $serverUuid, string $filePath): void
    {
        $response = Http::withHeaders([
            'Authorization' => "Bearer {$daemonToken}",
            'Accept' => 'application/json',
            'Content-Type' => 'application/json',
        ])->timeout(300)->post(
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
