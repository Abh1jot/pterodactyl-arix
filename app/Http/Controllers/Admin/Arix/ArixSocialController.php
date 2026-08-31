<?php

namespace Pterodactyl\Http\Controllers\Admin\Arix;

use Illuminate\View\View;
use Illuminate\Http\RedirectResponse;
use Prologue\Alerts\AlertsMessageBag;
use Illuminate\Contracts\Console\Kernel;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;
use Pterodactyl\Http\Requests\Admin\Arix\ArixSocialRequest;

class ArixSocialController extends Controller
{
    public function __construct(
        private AlertsMessageBag $alert,
        private Kernel $kernel,
        private SettingsRepositoryInterface $settings,
    ) {
    }

    public function index(): View
    {
        $rawSocials = $this->settings->get('settings::arix:socials', '[]');
        $socials = is_array($rawSocials) ? $rawSocials : (json_decode($rawSocials, true) ?? []);

        return view('admin.arix.social', [
            'socials' => $socials,
            'socialButtons' => $this->settings->get('settings::arix:socialButtons', config('arix.socialButtons', false) ? 'true' : 'false'),
            'discordBox' => $this->settings->get('settings::arix:discordBox', config('arix.discordBox', true) ? 'true' : 'false'),

            'discordClientId' => $this->settings->get('settings::arix:discord_client_id', ''),
            'discordClientSecret' => $this->settings->get('settings::arix:discord_client_secret', ''),
            'googleClientId' => $this->settings->get('settings::arix:google_client_id', ''),
            'googleClientSecret' => $this->settings->get('settings::arix:google_client_secret', ''),
            'githubClientId' => $this->settings->get('settings::arix:github_client_id', ''),
            'githubClientSecret' => $this->settings->get('settings::arix:github_client_secret', ''),
        ]);
    }

    public function store(ArixSocialRequest $request): RedirectResponse
    {
        $socials = $request->input('arix:socials', []);
        // Filter out empty items
        $filtered = array_values(array_filter($socials, function ($item) {
            return !empty($item['link']) || !empty($item['icon']);
        }));

        $this->settings->set('settings::arix:socials', json_encode($filtered));
        $this->settings->set('settings::arix:socialButtons', $request->input('arix:socialButtons'));
        $this->settings->set('settings::arix:discordBox', $request->input('arix:discordBox'));

        $this->settings->set('settings::arix:discord_client_id', $request->input('arix:discord_client_id', ''));
        $this->settings->set('settings::arix:discord_client_secret', $request->input('arix:discord_client_secret', ''));
        $this->settings->set('settings::arix:google_client_id', $request->input('arix:google_client_id', ''));
        $this->settings->set('settings::arix:google_client_secret', $request->input('arix:google_client_secret', ''));
        $this->settings->set('settings::arix:github_client_id', $request->input('arix:github_client_id', ''));
        $this->settings->set('settings::arix:github_client_secret', $request->input('arix:github_client_secret', ''));

        $this->kernel->call('queue:restart');
        $this->alert->success('Arix social settings have been updated successfully.')->flash();

        return redirect()->route('admin.arix.social');
    }
}
