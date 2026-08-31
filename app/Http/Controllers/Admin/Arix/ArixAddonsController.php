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

        $rawWorldEggs = $this->settings->get('settings::arix:worlds_eggs', '[]');
        $worldEggs = is_array($rawWorldEggs) ? $rawWorldEggs : (json_decode($rawWorldEggs, true) ?? []);

        $rawVtEggs = $this->settings->get('settings::arix:vanillatweaks_eggs', '[]');
        $vtEggs = is_array($rawVtEggs) ? $rawVtEggs : (json_decode($rawVtEggs, true) ?? []);

        $rawVerEggs = $this->settings->get('settings::arix:versions_eggs', '[]');
        $verEggs = is_array($rawVerEggs) ? $rawVerEggs : (json_decode($rawVerEggs, true) ?? []);

        $rawPlayerEggs = $this->settings->get('settings::arix:players_eggs', '[]');
        $playerEggs = is_array($rawPlayerEggs) ? $rawPlayerEggs : (json_decode($rawPlayerEggs, true) ?? []);

        $nests = Nest::with('eggs')->get();

        return view('admin.arix.addons', [
            'pluginsEnabled' => $this->settings->get('settings::arix:plugins_enabled', 'true'),
            'pluginsAllMinecraft' => $this->settings->get('settings::arix:plugins_all_minecraft', 'true'),
            'pluginsEggs' => $pluginEggs,

            'modsEnabled' => $this->settings->get('settings::arix:mods_enabled', 'true'),
            'modsAllMinecraft' => $this->settings->get('settings::arix:mods_all_minecraft', 'true'),
            'modsEggs' => $modEggs,

            'worldsEnabled' => $this->settings->get('settings::arix:worlds_enabled', 'true'),
            'worldsAllMinecraft' => $this->settings->get('settings::arix:worlds_all_minecraft', 'true'),
            'worldsEggs' => $worldEggs,

            'vanillatweaksEnabled' => $this->settings->get('settings::arix:vanillatweaks_enabled', 'true'),
            'vanillatweaksAllMinecraft' => $this->settings->get('settings::arix:vanillatweaks_all_minecraft', 'true'),
            'vanillatweaksEggs' => $vtEggs,

            'versionsEnabled' => $this->settings->get('settings::arix:versions_enabled', 'true'),
            'versionsAllMinecraft' => $this->settings->get('settings::arix:versions_all_minecraft', 'true'),
            'versionsEggs' => $verEggs,

            'playersEnabled' => $this->settings->get('settings::arix:players_enabled', 'true'),
            'playersAllMinecraft' => $this->settings->get('settings::arix:players_all_minecraft', 'true'),
            'playersEggs' => $playerEggs,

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

        $this->settings->set('settings::arix:worlds_enabled', $request->input('arix:worlds_enabled'));
        $this->settings->set('settings::arix:worlds_all_minecraft', $request->input('arix:worlds_all_minecraft'));
        $this->settings->set('settings::arix:worlds_eggs', json_encode(array_map('intval', $request->input('arix:worlds_eggs', []))));

        $this->settings->set('settings::arix:vanillatweaks_enabled', $request->input('arix:vanillatweaks_enabled'));
        $this->settings->set('settings::arix:vanillatweaks_all_minecraft', $request->input('arix:vanillatweaks_all_minecraft'));
        $this->settings->set('settings::arix:vanillatweaks_eggs', json_encode(array_map('intval', $request->input('arix:vanillatweaks_eggs', []))));

        $this->settings->set('settings::arix:versions_enabled', $request->input('arix:versions_enabled'));
        $this->settings->set('settings::arix:versions_all_minecraft', $request->input('arix:versions_all_minecraft'));
        $this->settings->set('settings::arix:versions_eggs', json_encode(array_map('intval', $request->input('arix:versions_eggs', []))));

        $this->settings->set('settings::arix:players_enabled', $request->input('arix:players_enabled'));
        $this->settings->set('settings::arix:players_all_minecraft', $request->input('arix:players_all_minecraft'));
        $this->settings->set('settings::arix:players_eggs', json_encode(array_map('intval', $request->input('arix:players_eggs', []))));

        $this->kernel->call('queue:restart');
        $this->alert->success('Addon settings have been updated successfully.')->flash();

        return redirect()->route('admin.arix.addons');
    }

    public function importEggs(): RedirectResponse
    {
        try {
            $exitCode = $this->kernel->call('arix:import-eggs');
            if ($exitCode === 0) {
                $this->alert->success('All Minecraft software eggs have been successfully imported and updated in your Minecraft nest!')->flash();
            } else {
                $this->alert->danger('Egg import finished with errors. Please check your console logs.')->flash();
            }
        } catch (\Exception $e) {
            $this->alert->danger('Failed to import eggs: ' . $e->getMessage())->flash();
        }

        return redirect()->route('admin.arix.addons');
    }
}
