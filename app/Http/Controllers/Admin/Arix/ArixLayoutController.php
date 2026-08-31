<?php

namespace Pterodactyl\Http\Controllers\Admin\Arix;

use Illuminate\View\View;
use Illuminate\Http\RedirectResponse;
use Prologue\Alerts\AlertsMessageBag;
use Illuminate\Contracts\Console\Kernel;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;
use Pterodactyl\Http\Requests\Admin\Arix\ArixLayoutRequest;

class ArixLayoutController extends Controller
{
    public function __construct(
        private AlertsMessageBag $alert,
        private Kernel $kernel,
        private SettingsRepositoryInterface $settings,
    ) {
    }

    public function index(): View
    {
        return view('admin.arix.layout', [
            'layout' => $this->settings->get('settings::arix:layout', config('arix.layout', 1)),
            'searchComponent' => $this->settings->get('settings::arix:searchComponent', config('arix.searchComponent', 1)),
            'logoPosition' => $this->settings->get('settings::arix:logoPosition', config('arix.logoPosition', 1)),
            'socialPosition' => $this->settings->get('settings::arix:socialPosition', config('arix.socialPosition', 1)),
            'loginLayout' => $this->settings->get('settings::arix:loginLayout', config('arix.loginLayout', 1)),
        ]);
    }

    public function store(ArixLayoutRequest $request): RedirectResponse
    {
        foreach ($request->normalize() as $key => $value) {
            $this->settings->set('settings::' . $key, $value);
        }

        $this->kernel->call('queue:restart');
        $this->alert->success('Arix layout settings have been updated successfully.')->flash();

        return redirect()->route('admin.arix.layout');
    }
}
