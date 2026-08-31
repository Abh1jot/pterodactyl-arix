<?php

namespace Pterodactyl\Http\Controllers\Admin\Arix;

use Illuminate\View\View;
use Illuminate\Http\RedirectResponse;
use Prologue\Alerts\AlertsMessageBag;
use Illuminate\Contracts\Console\Kernel;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;
use Pterodactyl\Http\Requests\Admin\Arix\ArixComponentsRequest;

class ArixComponentsController extends Controller
{
    public function __construct(
        private AlertsMessageBag $alert,
        private Kernel $kernel,
        private SettingsRepositoryInterface $settings,
    ) {
    }

    public function index(): View
    {
        return view('admin.arix.components', [
            'serverRow' => $this->settings->get('settings::arix:serverRow', config('arix.serverRow', 1)),
            'statsCards' => $this->settings->get('settings::arix:statsCards', config('arix.statsCards', 2)),
            'sideGraphs' => $this->settings->get('settings::arix:sideGraphs', config('arix.sideGraphs', 2)),
            'graphs' => $this->settings->get('settings::arix:graphs', config('arix.graphs', 2)),
        ]);
    }

    public function store(ArixComponentsRequest $request): RedirectResponse
    {
        foreach ($request->normalize() as $key => $value) {
            $this->settings->set('settings::' . $key, $value);
        }

        $this->kernel->call('queue:restart');
        $this->alert->success('Arix component settings have been updated successfully.')->flash();

        return redirect()->route('admin.arix.components');
    }
}
