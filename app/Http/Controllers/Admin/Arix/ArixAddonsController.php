<?php

namespace Pterodactyl\Http\Controllers\Admin\Arix;

use Illuminate\View\View;
use Illuminate\Http\RedirectResponse;
use Prologue\Alerts\AlertsMessageBag;
use Illuminate\Contracts\Console\Kernel;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;
use Pterodactyl\Http\Requests\Admin\Arix\ArixAddonsRequest;
use Pterodactyl\Models\Nest;
use Pterodactyl\Models\Egg;

class ArixAddonsController extends Controller
{
    public function __construct(
        private AlertsMessageBag $alert,
        private Kernel $kernel,
        private SettingsRepositoryInterface $settings,
    ) {
    }

    public function index(): View
    {
        $rawPluginEggs = $this->settings->get('settings::arix:plugins_eggs', '[]');
        $pluginEggs = is_array($rawPluginEggs) ? $rawPluginEggs : (json_decode($rawPluginEggs, true) ?? []);

        $rawModEggs = $this->settings->get('settings::arix:mods_eggs', '[]');
        $modEggs = is_array($rawModEggs) ? $rawModEggs : (json_decode($rawModEggs, true) ?? []);

        $nests = Nest::with('eggs')->get();

        return view('admin.arix.addons', [
            'pluginsEnabled' => $this->settings->get('settings::arix:plugins_enabled', 'true'),
            'pluginsAllMinecraft' => $this->settings->get('settings::arix:plugins_all_minecraft', 'true'),
            'pluginsEggs' => $pluginEggs,

            'modsEnabled' => $this->settings->get('settings::arix:mods_enabled', 'true'),
            'modsAllMinecraft' => $this->settings->get('settings::arix:mods_all_minecraft', 'true'),
            'modsEggs' => $modEggs,

            'nests' => $nests,
        ]);
    }

    public function store(ArixAddonsRequest $request): RedirectResponse
    {
        $this->settings->set('settings::arix:plugins_enabled', $request->input('arix:plugins_enabled'));
        $this->settings->set('settings::arix:plugins_all_minecraft', $request->input('arix:plugins_all_minecraft'));
        $this->settings->set('settings::arix:plugins_eggs', json_encode(array_map('intval', $request->input('arix:plugins_eggs', []))));

        $this->settings->set('settings::arix:mods_enabled', $request->input('arix:mods_enabled'));
        $this->settings->set('settings::arix:mods_all_minecraft', $request->input('arix:mods_all_minecraft'));
        $this->settings->set('settings::arix:mods_eggs', json_encode(array_map('intval', $request->input('arix:mods_eggs', []))));

        $this->kernel->call('queue:restart');
        $this->alert->success('Addon settings have been updated successfully.')->flash();

        return redirect()->route('admin.arix.addons');
    }
}
