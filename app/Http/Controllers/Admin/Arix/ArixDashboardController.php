<?php

namespace Pterodactyl\Http\Controllers\Admin\Arix;

use Illuminate\View\View;
use Illuminate\Http\RedirectResponse;
use Prologue\Alerts\AlertsMessageBag;
use Illuminate\Contracts\Console\Kernel;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;
use Pterodactyl\Http\Requests\Admin\Arix\ArixDashboardRequest;

class ArixDashboardController extends Controller
{
    public function __construct(
        private AlertsMessageBag $alert,
        private Kernel $kernel,
        private SettingsRepositoryInterface $settings,
    ) {
    }

    public function index(): View
    {
        $rawWidgets = $this->settings->get('settings::arix:dashboardWidgets', '[]');
        $widgets = is_array($rawWidgets) ? $rawWidgets : (json_decode($rawWidgets, true) ?? config('arix.dashboardWidgets', []));

        return view('admin.arix.dashboard', [
            'dashboardWidgets' => $widgets,
        ]);
    }

    public function store(ArixDashboardRequest $request): RedirectResponse
    {
        $widgets = $request->input('arix:dashboardWidgets', []);
        $this->settings->set('settings::arix:dashboardWidgets', json_encode(array_values($widgets)));

        $this->kernel->call('queue:restart');
        $this->alert->success('Arix dashboard widgets have been updated successfully.')->flash();

        return redirect()->route('admin.arix.dashboard');
    }
}
