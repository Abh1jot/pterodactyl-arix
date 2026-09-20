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

        $rawEnvEggs = $this->settings->get('settings::arix:env_eggs', '[]');
        $envEggs = is_array($rawEnvEggs) ? $rawEnvEggs : (json_decode($rawEnvEggs, true) ?? []);

        $rawPackagesEggs = $this->settings->get('settings::arix:packages_eggs', '[]');
        $packagesEggs = is_array($rawPackagesEggs) ? $rawPackagesEggs : (json_decode($rawPackagesEggs, true) ?? []);

        $rawTemplateEggs = $this->settings->get('settings::arix:bot_templates_eggs', '[]');
        $templateEggs = is_array($rawTemplateEggs) ? $rawTemplateEggs : (json_decode($rawTemplateEggs, true) ?? []);

        $rawGitEggs = $this->settings->get('settings::arix:git_eggs', '[]');
        $gitEggs = is_array($rawGitEggs) ? $rawGitEggs : (json_decode($rawGitEggs, true) ?? []);

        $rawPropertiesEggs = $this->settings->get('settings::arix:properties_eggs', '[]');
        $propertiesEggs = is_array($rawPropertiesEggs) ? $rawPropertiesEggs : (json_decode($rawPropertiesEggs, true) ?? []);

        $rawServerIconEggs = $this->settings->get('settings::arix:server_icon_eggs', '[]');
        $serverIconEggs = is_array($rawServerIconEggs) ? $rawServerIconEggs : (json_decode($rawServerIconEggs, true) ?? []);

        $rawCrossplayEggs = $this->settings->get('settings::arix:crossplay_eggs', '[]');
        $crossplayEggs = is_array($rawCrossplayEggs) ? $rawCrossplayEggs : (json_decode($rawCrossplayEggs, true) ?? []);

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

            'propertiesEnabled' => $this->settings->get('settings::arix:properties_enabled', 'true'),
            'propertiesAllMinecraft' => $this->settings->get('settings::arix:properties_all_minecraft', 'true'),
            'propertiesEggs' => $propertiesEggs,

            'serverIconEnabled' => $this->settings->get('settings::arix:server_icon_enabled', 'true'),
            'serverIconAllMinecraft' => $this->settings->get('settings::arix:server_icon_all_minecraft', 'true'),
            'serverIconEggs' => $serverIconEggs,

            'crossplayEnabled' => $this->settings->get('settings::arix:crossplay_enabled', 'false'),
            'crossplayAllMinecraft' => $this->settings->get('settings::arix:crossplay_all_minecraft', 'true'),
            'crossplayEggs' => $crossplayEggs,

            'envEnabled' => $this->settings->get('settings::arix:env_enabled', 'true'),
            'envAllBots' => $this->settings->get('settings::arix:env_all_bots', 'true'),
            'envEggs' => $envEggs,

            'packagesEnabled' => $this->settings->get('settings::arix:packages_enabled', 'true'),
            'packagesAllBots' => $this->settings->get('settings::arix:packages_all_bots', 'true'),
            'packagesEggs' => $packagesEggs,

            'botTemplatesEnabled' => $this->settings->get('settings::arix:bot_templates_enabled', 'true'),
            'botTemplatesAllBots' => $this->settings->get('settings::arix:bot_templates_all_bots', 'true'),
            'botTemplatesEggs' => $templateEggs,

            'gitEnabled' => $this->settings->get('settings::arix:git_enabled', 'true'),
            'gitAllBots' => $this->settings->get('settings::arix:git_all_bots', 'true'),
            'gitEggs' => $gitEggs,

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

        $this->settings->set('settings::arix:properties_enabled', $request->input('arix:properties_enabled'));
        $this->settings->set('settings::arix:properties_all_minecraft', $request->input('arix:properties_all_minecraft'));
        $this->settings->set('settings::arix:properties_eggs', json_encode(array_map('intval', $request->input('arix:properties_eggs', []))));

        $this->settings->set('settings::arix:server_icon_enabled', $request->input('arix:server_icon_enabled'));
        $this->settings->set('settings::arix:server_icon_all_minecraft', $request->input('arix:server_icon_all_minecraft'));
        $this->settings->set('settings::arix:server_icon_eggs', json_encode(array_map('intval', $request->input('arix:server_icon_eggs', []))));

        $this->settings->set('settings::arix:crossplay_enabled', $request->input('arix:crossplay_enabled', 'false'));
        $this->settings->set('settings::arix:crossplay_all_minecraft', $request->input('arix:crossplay_all_minecraft', 'true'));
        $this->settings->set('settings::arix:crossplay_eggs', json_encode(array_map('intval', $request->input('arix:crossplay_eggs', []))));

        $this->settings->set('settings::arix:env_enabled', $request->input('arix:env_enabled'));
        $this->settings->set('settings::arix:env_all_bots', $request->input('arix:env_all_bots'));
        $this->settings->set('settings::arix:env_eggs', json_encode(array_map('intval', $request->input('arix:env_eggs', []))));

        $this->settings->set('settings::arix:packages_enabled', $request->input('arix:packages_enabled'));
        $this->settings->set('settings::arix:packages_all_bots', $request->input('arix:packages_all_bots'));
        $this->settings->set('settings::arix:packages_eggs', json_encode(array_map('intval', $request->input('arix:packages_eggs', []))));

        $this->settings->set('settings::arix:bot_templates_enabled', $request->input('arix:bot_templates_enabled'));
        $this->settings->set('settings::arix:bot_templates_all_bots', $request->input('arix:bot_templates_all_bots'));
        $this->settings->set('settings::arix:bot_templates_eggs', json_encode(array_map('intval', $request->input('arix:bot_templates_eggs', []))));

        $this->settings->set('settings::arix:git_enabled', $request->input('arix:git_enabled'));
        $this->settings->set('settings::arix:git_all_bots', $request->input('arix:git_all_bots'));
        $this->settings->set('settings::arix:git_eggs', json_encode(array_map('intval', $request->input('arix:git_eggs', []))));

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
