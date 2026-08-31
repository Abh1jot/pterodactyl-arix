<?php

namespace Pterodactyl\Http\Controllers\Admin\Arix;

use Illuminate\View\View;
use Illuminate\Http\RedirectResponse;
use Prologue\Alerts\AlertsMessageBag;
use Illuminate\Contracts\Console\Kernel;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;
use Pterodactyl\Http\Requests\Admin\Arix\ArixStylingRequest;

class ArixStylingController extends Controller
{
    public function __construct(
        private AlertsMessageBag $alert,
        private Kernel $kernel,
        private SettingsRepositoryInterface $settings,
    ) {
    }

    public function index(): View
    {
        return view('admin.arix.styling', [
            'pageTitle' => $this->settings->get('settings::arix:pageTitle', config('arix.pageTitle', true) ? 'true' : 'false'),
            'background' => $this->settings->get('settings::arix:background', config('arix.background', true) ? 'true' : 'false'),
            'backgroundImage' => $this->settings->get('settings::arix:backgroundImage', config('arix.backgroundImage', '')),
            'backgroundImageLight' => $this->settings->get('settings::arix:backgroundImageLight', config('arix.backgroundImageLight', '')),
            'loginBackground' => $this->settings->get('settings::arix:loginBackground', config('arix.loginBackground', '/arix/background-login.png')),
            'backgroundFaded' => $this->settings->get('settings::arix:backgroundFaded', config('arix.backgroundFaded', 'default')),
            'backdrop' => $this->settings->get('settings::arix:backdrop', config('arix.backdrop', false) ? 'true' : 'false'),
            'backdropPercentage' => $this->settings->get('settings::arix:backdropPercentage', config('arix.backdropPercentage', 100)),
            'radiusBox' => $this->settings->get('settings::arix:radiusBox', config('arix.radiusBox', 10)),
            'radiusInput' => $this->settings->get('settings::arix:radiusInput', config('arix.radiusInput', 7)),
            'borderInput' => $this->settings->get('settings::arix:borderInput', config('arix.borderInput', true) ? 'true' : 'false'),
            'flashMessage' => $this->settings->get('settings::arix:flashMessage', config('arix.flashMessage', 1)),
            'font' => $this->settings->get('settings::arix:font', config('arix.font', 'default')),
            'icon' => $this->settings->get('settings::arix:icon', config('arix.icon', 'heroicons')),
        ]);
    }

    public function store(ArixStylingRequest $request): RedirectResponse
    {
        foreach ($request->normalize() as $key => $value) {
            $this->settings->set('settings::' . $key, $value);
        }

        $this->kernel->call('queue:restart');
        $this->alert->success('Arix styling settings have been updated successfully.')->flash();

        return redirect()->route('admin.arix.styling');
    }
}
