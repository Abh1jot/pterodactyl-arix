<?php

namespace Pterodactyl\Http\Controllers\Api\Application\Servers;

use Carbon\Carbon;
use Illuminate\Http\Response;
use Pterodactyl\Models\Server;
use Pterodactyl\Models\Arix\ServerSuspension;
use Pterodactyl\Services\Arix\AutoSuspensionService;
use Pterodactyl\Transformers\Api\Application\ServerSuspensionTransformer;
use Pterodactyl\Http\Requests\Api\Application\Servers\GetServerRequest;
use Pterodactyl\Http\Requests\Api\Application\Servers\GetServersRequest;
use Pterodactyl\Http\Requests\Api\Application\Servers\ServerWriteRequest;
use Pterodactyl\Http\Controllers\Api\Application\ApplicationApiController;
use Pterodactyl\Http\Requests\Api\Application\Servers\SetServerSuspensionRequest;

class ServerSuspensionApiController extends ApplicationApiController
{
    public function __construct(private AutoSuspensionService $autoSuspensionService)
    {
        parent::__construct();
    }

    /**
     * List all servers with their auto-suspension and deletion tracking info.
     */
    public function index(GetServersRequest $request): array
    {
        $query = ServerSuspension::query()->with(['server']);

        if ($request->filled('expired')) {
            $isExpired = filter_var($request->input('expired'), FILTER_VALIDATE_BOOLEAN);
            if ($isExpired) {
                $query->whereNotNull('suspension_date')->where('suspension_date', '<=', Carbon::now());
            } else {
                $query->where(function ($q) {
                    $q->whereNull('suspension_date')->orWhere('suspension_date', '>', Carbon::now());
                });
            }
        }

        if ($request->filled('suspended')) {
            $isSuspended = filter_var($request->input('suspended'), FILTER_VALIDATE_BOOLEAN);
            $query->where('auto_suspended', $isSuspended);
        }

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->whereHas('server', function ($q) use ($search) {
                $q->where('name', 'LIKE', "%{$search}%")
                    ->orWhere('uuid', 'LIKE', "%{$search}%")
                    ->orWhere('uuidShort', 'LIKE', "%{$search}%");
            });
        }

        $suspensions = $query->paginate(50);

        return $this->fractal->collection($suspensions)
            ->transformWith($this->getTransformer(ServerSuspensionTransformer::class))
            ->toArray();
    }

    /**
     * View suspension and expiry information for a specific server.
     */
    public function view(GetServerRequest $request, Server $server): array
    {
        $server->loadMissing('suspension');

        /** @var ServerSuspension $suspension */
        $suspension = $server->suspension ?? new ServerSuspension([
            'server_id' => $server->id,
            'suspension_date' => null,
            'suspended_at' => null,
            'auto_suspended' => false,
            'deletion_days' => null,
            'billing_url' => null,
        ]);

        $suspension->setRelation('server', $server);

        return $this->fractal->item($suspension)
            ->transformWith($this->getTransformer(ServerSuspensionTransformer::class))
            ->toArray();
    }

    /**
     * Set or update suspension date, retention deletion days, and renewal URL for a server.
     */
    public function update(SetServerSuspensionRequest $request, Server $server): array
    {
        $suspension = $this->autoSuspensionService->setSuspensionDate(
            $server,
            $request->input('suspension_date'),
            $request->input('deletion_days'),
            $request->input('billing_url'),
            $request->input('paymenter_service_id')
        );

        $suspension->setRelation('server', $server);

        return $this->fractal->item($suspension)
            ->transformWith($this->getTransformer(ServerSuspensionTransformer::class))
            ->toArray();
    }

    /**
     * Clear the suspension date and settings for a server.
     */
    public function delete(ServerWriteRequest $request, Server $server): Response
    {
        $this->autoSuspensionService->clearSuspension($server);

        return $this->returnNoContent();
    }
}
