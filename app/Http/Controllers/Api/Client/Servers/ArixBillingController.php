<?php

namespace Pterodactyl\Http\Controllers\Api\Client\Servers;

use Illuminate\Http\JsonResponse;
use Pterodactyl\Http\Controllers\Api\Client\ClientApiController;
use Pterodactyl\Http\Requests\Api\Client\Servers\GetServerRequest;
use Pterodactyl\Models\Server;
use Pterodactyl\Services\Arix\PaymenterService;
use Pterodactyl\Services\Arix\WhmcsService;

class ArixBillingController extends ClientApiController
{
    public function __construct(
        private PaymenterService $paymenterService,
        private WhmcsService $whmcsService,
    ) {
        parent::__construct();
    }

    /**
     * Return billing and renewal verification data from WHMCS or Paymenter for the given server.
     */
    public function index(GetServerRequest $request, Server $server): JsonResponse
    {
        $whmcsEnabled = $this->whmcsService->isEnabled();
        $paymenterEnabled = $this->paymenterService->isEnabled();

        if (!$whmcsEnabled && !$paymenterEnabled) {
            return new JsonResponse([
                'enabled' => false,
                'linked' => false,
                'message' => 'Billing integration is not enabled on this panel.',
            ]);
        }

        $externalId = trim((string) $server->external_id);
        if (empty($externalId)) {
            return new JsonResponse([
                'enabled' => true,
                'linked' => false,
                'message' => 'No billing service ID linked (external_id is empty).',
            ]);
        }

        // Case 1: WHMCS Server Identifier (format: whmcs_{id} e.g. whmcs_796)
        if (preg_match('/^whmcs_(\d+)$/i', $externalId, $matches)) {
            if (!$whmcsEnabled) {
                return new JsonResponse([
                    'enabled' => false,
                    'linked' => false,
                    'provider' => 'whmcs',
                    'message' => 'WHMCS billing integration is not enabled on this panel.',
                ]);
            }

            $serviceId = (int) $matches[1];
            $details = $this->whmcsService->getServiceDetails($serviceId);

            if (!$details) {
                return new JsonResponse([
                    'enabled' => true,
                    'linked' => false,
                    'provider' => 'whmcs',
                    'service_id' => $serviceId,
                    'message' => 'Linked service could not be retrieved from WHMCS.',
                ]);
            }

            return new JsonResponse($details);
        }

        // Case 2: Paymenter Server Identifier (numeric or standard external ID)
        if ($paymenterEnabled) {
            $details = $this->paymenterService->getServiceDetails($externalId);

            if (!$details) {
                return new JsonResponse([
                    'enabled' => true,
                    'linked' => false,
                    'provider' => 'paymenter',
                    'message' => 'Linked service could not be retrieved from Paymenter.',
                ]);
            }

            $details['provider'] = 'paymenter';

            return new JsonResponse($details);
        }

        // Fallback: If only WHMCS is enabled and externalId is numeric
        if ($whmcsEnabled && is_numeric($externalId)) {
            $details = $this->whmcsService->getServiceDetails((int) $externalId);
            if ($details) {
                return new JsonResponse($details);
            }
        }

        return new JsonResponse([
            'enabled' => true,
            'linked' => false,
            'message' => 'No matching billing provider found for external ID.',
        ]);
    }
}
