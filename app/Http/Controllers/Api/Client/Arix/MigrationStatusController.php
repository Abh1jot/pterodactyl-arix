<?php

namespace Pterodactyl\Http\Controllers\Api\Client\Arix;

use Illuminate\Http\JsonResponse;
use Pterodactyl\Http\Controllers\Api\Client\ClientApiController;
use Pterodactyl\Models\Arix\ArixMigrationJob;
use Pterodactyl\Models\Server;

/**
 * Client-accessible endpoint to check if a server has been migrated.
 * Used by the MigrationBanner React component on the client panel.
 */
class MigrationStatusController extends ClientApiController
{
    /**
     * GET /api/client/servers/{server}/migration-status
     * Returns migration status for the current server.
     * Returns { migrated: false } if no migration record exists.
     */
    public function check(Server $server): JsonResponse
    {
        $job = ArixMigrationJob::where('source_server_uuid', $server->uuid)
            ->where('status', ArixMigrationJob::STATUS_COMPLETED)
            ->with('profile:id,dest_url')
            ->orderByDesc('completed_at')
            ->first();

        if (!$job) {
            return new JsonResponse(['migrated' => false]);
        }

        return new JsonResponse([
            'migrated'     => true,
            'dest_url'     => $job->profile->dest_url ?? null,
            'dest_uuid'    => $job->dest_server_uuid,
            'completed_at' => $job->completed_at?->toISOString(),
        ]);
    }
}
