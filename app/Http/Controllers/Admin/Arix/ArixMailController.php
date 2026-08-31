<?php

namespace Pterodactyl\Http\Controllers\Admin\Arix;

use Illuminate\View\View;
use Illuminate\Http\RedirectResponse;
use Prologue\Alerts\AlertsMessageBag;
use Illuminate\Contracts\Console\Kernel;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;
use Pterodactyl\Http\Requests\Admin\Arix\ArixMailRequest;

class ArixMailController extends Controller
{
    public function __construct(
        private AlertsMessageBag $alert,
        private Kernel $kernel,
        private SettingsRepositoryInterface $settings,
    ) {
    }

    public function index(): View
    {
        return view('admin.arix.mail', [
            'mail_logo' => $this->settings->get('settings::arix:mail_logo', config('arix.mail_logo', 'https://arix.gg/arix.png')),
            'mail_logoFull' => $this->settings->get('settings::arix:mail_logoFull', config('arix.mail_logoFull', false) ? 'true' : 'false'),
            'mail_color' => $this->settings->get('settings::arix:mail_color', config('arix.mail_color', '#4a35cf')),
            'mail_backgroundColor' => $this->settings->get('settings::arix:mail_backgroundColor', config('arix.mail_backgroundColor', '#F5F5FF')),
            'mail_mode' => $this->settings->get('settings::arix:mail_mode', config('arix.mail_mode', 'light')),
            'mail_status' => $this->settings->get('settings::arix:mail_status', config('arix.mail_status', 'https://arix.gg/status')),
            'mail_billing' => $this->settings->get('settings::arix:mail_billing', config('arix.mail_billing', 'https://arix.gg/billing')),
            'mail_support' => $this->settings->get('settings::arix:mail_support', config('arix.mail_support', 'https://arix.gg/support')),
            'mail_discord' => $this->settings->get('settings::arix:mail_discord', config('arix.mail_discord', 'https://arix.gg/discord')),
            'mail_twitter' => $this->settings->get('settings::arix:mail_twitter', config('arix.mail_twitter', 'https://x.com')),
            'mail_facebook' => $this->settings->get('settings::arix:mail_facebook', config('arix.mail_facebook', 'https://facebook.com')),
            'mail_instagram' => $this->settings->get('settings::arix:mail_instagram', config('arix.mail_instagram', 'https://instagram.com')),
            'mail_linkedin' => $this->settings->get('settings::arix:mail_linkedin', config('arix.mail_linkedin', 'https://linkedin.com')),
            'mail_youtube' => $this->settings->get('settings::arix:mail_youtube', config('arix.mail_youtube', 'https://youtube.com')),
        ]);
    }

    public function store(ArixMailRequest $request): RedirectResponse
    {
        foreach ($request->normalize() as $key => $value) {
            $this->settings->set('settings::' . $key, $value);
        }

        $this->kernel->call('queue:restart');
        $this->alert->success('Arix mail settings have been updated successfully.')->flash();

        return redirect()->route('admin.arix.mail');
    }
}
