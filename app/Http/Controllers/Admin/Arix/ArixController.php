<?php

namespace Pterodactyl\Http\Controllers\Admin\Arix;

use Illuminate\View\View;
use Illuminate\Http\RedirectResponse;
use Prologue\Alerts\AlertsMessageBag;
use Illuminate\Contracts\Console\Kernel;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;
use Pterodactyl\Http\Requests\Admin\Arix\ArixRequest;

class ArixController extends Controller
{
    public function __construct(
        private AlertsMessageBag $alert,
        private Kernel $kernel,
        private SettingsRepositoryInterface $settings,
    ) {
    }

    public function index(): View
    {
        return view('admin.arix.index', [
            'logo' => $this->settings->get('settings::arix:logo', config('arix.logo', '/arix/Arix.png')),
            'logoLight' => $this->settings->get('settings::arix:logoLight', config('arix.logoLight', '/arix/Arix.png')),
            'fullLogo' => $this->settings->get('settings::arix:fullLogo', config('arix.fullLogo', false) ? 'true' : 'false'),
            'logoHeight' => $this->settings->get('settings::arix:logoHeight', config('arix.logoHeight', '32')),
            'discord' => $this->settings->get('settings::arix:discord', config('arix.discord', '715281172422197300')),
            'support' => $this->settings->get('settings::arix:support', config('arix.support', 'https://discord.gg/geCjrRbAwC')),
        ]);
    }

    public function store(ArixRequest $request): RedirectResponse
    {
        foreach ($request->normalize() as $key => $value) {
            $this->settings->set('settings::' . $key, $value);
        }

        $this->kernel->call('queue:restart');
        $this->alert->success('Arix general settings have been updated successfully.')->flash();

        return redirect()->route('admin.arix');
    }
}
