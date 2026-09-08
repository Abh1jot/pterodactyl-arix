<?php

namespace Pterodactyl\Http\Controllers\Admin\Arix;

use Illuminate\View\View;
use Illuminate\Http\Request;
use Illuminate\Http\RedirectResponse;
use Prologue\Alerts\AlertsMessageBag;
use Illuminate\Contracts\Console\Kernel;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;

class ArixTrustpilotController extends Controller
{
    public function __construct(
        private AlertsMessageBag $alert,
        private Kernel $kernel,
        private SettingsRepositoryInterface $settings,
    ) {
    }

    public function index(): View
    {
        return view('admin.arix.trustpilot', [
            'trustpilot_url'             => $this->settings->get('settings::arix:trustpilot_url', ''),
            'trustpilot_button_enabled'  => $this->settings->get('settings::arix:trustpilot_button_enabled', 'true') === 'true',
            'trustpilot_button_text'     => $this->settings->get('settings::arix:trustpilot_button_text', 'Review us on Trustpilot'),
            'trustpilot_button_position' => $this->settings->get('settings::arix:trustpilot_button_position', 'bottom-right'),
            'trustpilot_button_bg'       => $this->settings->get('settings::arix:trustpilot_button_bg', '#00b67a'),
            'trustpilot_button_fg'       => $this->settings->get('settings::arix:trustpilot_button_fg', '#ffffff'),
            'trustpilot_button_action'   => $this->settings->get('settings::arix:trustpilot_button_action', 'modal'),
            'trustpilot_popup_enabled'   => $this->settings->get('settings::arix:trustpilot_popup_enabled', 'true') === 'true',
            'trustpilot_popup_frequency' => max(1, (int) $this->settings->get('settings::arix:trustpilot_popup_frequency', 7)),
            'trustpilot_prompt_version'  => (int) $this->settings->get('settings::arix:trustpilot_prompt_version', 1),
            'trustpilot_popup_title'     => $this->settings->get('settings::arix:trustpilot_popup_title', 'Enjoying our server hosting?'),
            'trustpilot_popup_message'   => $this->settings->get('settings::arix:trustpilot_popup_message', 'We would really appreciate it if you could take 30 seconds to leave us a quick review on Trustpilot!'),
            'trustpilot_popup_dismiss'   => $this->settings->get('settings::arix:trustpilot_popup_dismiss', 'Maybe Later'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->settings->set('settings::arix:trustpilot_url', (string) $request->input('trustpilot_url', ''));
        $this->settings->set('settings::arix:trustpilot_button_enabled', $request->input('trustpilot_button_enabled') === 'true' ? 'true' : 'false');
        $this->settings->set('settings::arix:trustpilot_button_text', (string) $request->input('trustpilot_button_text', 'Review us on Trustpilot'));
        $this->settings->set('settings::arix:trustpilot_button_position', (string) $request->input('trustpilot_button_position', 'bottom-right'));
        $this->settings->set('settings::arix:trustpilot_button_bg', (string) $request->input('trustpilot_button_bg', '#00b67a'));
        $this->settings->set('settings::arix:trustpilot_button_fg', (string) $request->input('trustpilot_button_fg', '#ffffff'));
        $this->settings->set('settings::arix:trustpilot_button_action', (string) $request->input('trustpilot_button_action', 'modal'));
        $this->settings->set('settings::arix:trustpilot_popup_enabled', $request->input('trustpilot_popup_enabled') === 'true' ? 'true' : 'false');
        $this->settings->set('settings::arix:trustpilot_popup_frequency', (string) max(1, (int) $request->input('trustpilot_popup_frequency', '7')));
        $this->settings->set('settings::arix:trustpilot_popup_title', (string) $request->input('trustpilot_popup_title', 'Enjoying our server hosting?'));
        $this->settings->set('settings::arix:trustpilot_popup_message', (string) $request->input('trustpilot_popup_message', 'We would really appreciate it if you could take 30 seconds to leave us a quick review on Trustpilot!'));
        $this->settings->set('settings::arix:trustpilot_popup_dismiss', (string) $request->input('trustpilot_popup_dismiss', 'Maybe Later'));

        $this->kernel->call('queue:restart');
        $this->alert->success('Trustpilot review settings have been updated successfully.')->flash();

        return redirect()->route('admin.arix.trustpilot');
    }

    public function resetTimers(Request $request): RedirectResponse
    {
        $newVersion = time();
        $this->settings->set('settings::arix:trustpilot_prompt_version', (string) $newVersion);
        $this->kernel->call('queue:restart');

        $this->alert->success('Review popup timers have been reset for all users. The review prompt will show again on their next panel visit.')->flash();

        return redirect()->route('admin.arix.trustpilot');
    }
}
