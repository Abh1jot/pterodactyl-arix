<?php

namespace Pterodactyl\Http\Controllers\Api\Client\Servers;

use Illuminate\Http\JsonResponse;
use Pterodactyl\Models\Server;
use Pterodactyl\Models\Arix\ServerSuspension;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;
use Pterodactyl\Http\Controllers\Api\Client\ClientApiController;
use Pterodactyl\Http\Requests\Api\Client\Servers\GetServerRequest;

class ServerSuspensionClientController extends ClientApiController
{
    public function __construct(private SettingsRepositoryInterface $settings)
    {
        parent::__construct();
    }

    /**
     * Return auto-suspension status, remaining days, and deletion schedule for the client.
     */
    public function index(GetServerRequest $request, Server $server): JsonResponse
    {
        $server->loadMissing('suspension');

        /** @var ServerSuspension|null $suspension */
        $suspension = $server->suspension;

        $defaultBillingUrl = (string) $this->settings->get('settings::arix:suspension_default_billing_url', config('arix.suspension_default_billing_url', ''));

        if (!$suspension || !$suspension->suspension_date) {
            return new JsonResponse([
                'server_id' => $server->id,
                'server_uuid' => $server->uuid,
                'has_expiry' => false,
                'is_suspended' => $server->isSuspended(),
                'suspension_date' => null,
                'days_until_suspension' => null,
                'days_until_deletion' => null,
                'scheduled_deletion_date' => null,
                'billing_url' => $defaultBillingUrl ?: null,
            ]);
        }

        $billingUrl = $suspension->billing_url ?: $defaultBillingUrl;

        return new JsonResponse([
            'server_id' => $server->id,
            'server_uuid' => $server->uuid,
            'has_expiry' => true,
            'is_suspended' => $server->isSuspended(),
            'is_auto_suspended' => (bool) $suspension->auto_suspended,
            'is_expired' => $suspension->isExpired(),
            'suspension_date' => $suspension->suspension_date?->toIso8601String(),
            'suspended_at' => $suspension->suspended_at?->toIso8601String(),
            'days_until_suspension' => $suspension->daysUntilSuspension(),
            'days_until_deletion' => $suspension->daysUntilDeletion(),
            'scheduled_deletion_date' => $suspension->getScheduledDeletionDate()?->toIso8601String(),
            'effective_deletion_days' => $suspension->getEffectiveDeletionDays(),
            'billing_url' => $billingUrl ?: null,
        ]);
    }
}
