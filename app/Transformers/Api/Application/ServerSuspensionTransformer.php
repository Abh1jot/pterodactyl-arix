<?php

namespace Pterodactyl\Transformers\Api\Application;

use Pterodactyl\Models\Server;
use League\Fractal\Resource\Item;
use League\Fractal\Resource\NullResource;
use Pterodactyl\Services\Acl\Api\AdminAcl;
use Pterodactyl\Models\Arix\ServerSuspension;

class ServerSuspensionTransformer extends BaseTransformer
{
    /**
     * Relationships that can be loaded onto server suspension transformations.
     */
    protected array $availableIncludes = ['server'];

    /**
     * Return the resource name for the JSONAPI output.
     */
    public function getResourceName(): string
    {
        return 'server_suspension';
    }

    /**
     * Return a transformed server suspension array.
     */
    public function transform(ServerSuspension $suspension): array
    {
        $server = $suspension->server;
        $isServerSuspended = $server ? $server->isSuspended() : false;

        return [
            'id' => $suspension->id,
            'server_id' => $suspension->server_id,
            'server_uuid' => $server?->uuid,
            'server_name' => $server?->name,
            'suspension_date' => $suspension->suspension_date?->toIso8601String(),
            'suspended_at' => $suspension->suspended_at?->toIso8601String(),
            'is_server_suspended' => $isServerSuspended,
            'is_auto_suspended' => (bool) $suspension->auto_suspended,
            'is_expired' => $suspension->isExpired(),
            'deletion_days' => $suspension->deletion_days,
            'effective_deletion_days' => $suspension->getEffectiveDeletionDays(),
            'scheduled_deletion_date' => $suspension->getScheduledDeletionDate()?->toIso8601String(),
            'days_until_suspension' => $suspension->daysUntilSuspension(),
            'days_until_deletion' => $suspension->daysUntilDeletion(),
            'billing_url' => $suspension->billing_url,
            'paymenter_service_id' => $suspension->paymenter_service_id,
            'created_at' => $suspension->created_at->toIso8601String(),
            'updated_at' => $suspension->updated_at->toIso8601String(),
        ];
    }

    /**
     * Load the server relationship onto a given transformation.
     */
    public function includeServer(ServerSuspension $suspension): Item|NullResource
    {
        if (!$this->authorize(AdminAcl::RESOURCE_SERVERS) || !$suspension->server) {
            return $this->null();
        }

        return $this->item(
            $suspension->server,
            $this->makeTransformer(ServerTransformer::class),
            Server::RESOURCE_NAME
        );
    }
}
