<?php

namespace Pterodactyl\Http\Controllers\Api\Client\Servers;

use Illuminate\Http\JsonResponse;
use Pterodactyl\Http\Controllers\Api\Client\ClientApiController;
use Pterodactyl\Http\Requests\Api\Client\Servers\GetServerRequest;
use Pterodactyl\Models\Server;
use Pterodactyl\Services\Arix\PaymenterService;

class ArixBillingController extends ClientApiController
{
    public function __construct(private PaymenterService $paymenterService)
    {
        parent::__construct();
    }

    /**
     * Return billing and renewal verification data from Paymenter for the given server.
     */
    public function index(GetServerRequest $request, Server $server): JsonResponse
    {
        if (!$this->paymenterService->isEnabled()) {
            return new JsonResponse([
                'enabled' => false,
                'linked' => false,
                'message' => 'Paymenter billing integration is not enabled on this panel.',
            ]);
        }

        $externalId = $server->external_id;
        if (empty($externalId)) {
            return new JsonResponse([
                'enabled' => true,
                'linked' => false,
                'message' => 'No Paymenter service ID linked (external_id is empty).',
            ]);
        }

        $details = $this->paymenterService->getServiceDetails($externalId);

        if (!$details) {
            return new JsonResponse([
                'enabled' => true,
                'linked' => false,
                'message' => 'Linked service could not be retrieved from Paymenter.',
            ]);
        }

        return new JsonResponse($details);
    }
}
