<?php

namespace Pterodactyl\Http\Controllers\Admin\Arix;

use Illuminate\View\View;
use Illuminate\Http\RedirectResponse;
use Prologue\Alerts\AlertsMessageBag;
use Illuminate\Contracts\Console\Kernel;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;
use Pterodactyl\Http\Requests\Admin\Arix\ArixMetaRequest;

class ArixMetaController extends Controller
{
    public function __construct(
        private AlertsMessageBag $alert,
        private Kernel $kernel,
        private SettingsRepositoryInterface $settings,
    ) {
    }

    public function index(): View
    {
        return view('admin.arix.meta', [
            'meta_color' => $this->settings->get('settings::arix:meta_color', config('arix.meta_color', '#4a35cf')),
            'meta_title' => $this->settings->get('settings::arix:meta_title', config('arix.meta_title', 'Pterodactyl Panel')),
            'meta_description' => $this->settings->get('settings::arix:meta_description', config('arix.meta_description', 'Our official Pterodactyl panel')),
            'meta_image' => $this->settings->get('settings::arix:meta_image', config('arix.meta_image', '/arix/meta-tags.png')),
            'meta_favicon' => $this->settings->get('settings::arix:meta_favicon', config('arix.meta_favicon', '/arix/Arix.png')),
        ]);
    }

    public function store(ArixMetaRequest $request): RedirectResponse
    {
        foreach ($request->normalize() as $key => $value) {
            $this->settings->set('settings::' . $key, $value);
        }

        $this->kernel->call('queue:restart');
        $this->alert->success('Arix meta settings have been updated successfully.')->flash();

        return redirect()->route('admin.arix.meta');
    }
}
