<?php

namespace Pterodactyl\Http\Controllers\Admin\Arix;

use Illuminate\View\View;
use Illuminate\Http\RedirectResponse;
use Prologue\Alerts\AlertsMessageBag;
use Illuminate\Contracts\Console\Kernel;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;
use Pterodactyl\Traits\Helpers\AvailableLanguages;
use Pterodactyl\Http\Requests\Admin\Arix\ArixAdvancedRequest;
use Pterodactyl\Http\Requests\Admin\Arix\ArixPresetRequest;

class ArixAdvancedController extends Controller
{
    use AvailableLanguages;

    public function __construct(
        private AlertsMessageBag $alert,
        private Kernel $kernel,
        private SettingsRepositoryInterface $settings,
    ) {
    }

    public function index(): View
    {
        $allArixConfig = config('arix', []);
        $arixSettings = [];
        foreach ($allArixConfig as $key => $defaultVal) {
            $val = $this->settings->get('settings::arix:' . $key, $defaultVal);
            if (is_string($val) && (str_starts_with($val, '{') || str_starts_with($val, '['))) {
                $decoded = json_decode($val, true);
                if (json_last_error() === JSON_ERROR_NONE) {
                    $val = $decoded;
                }
            }
            $arixSettings[$key] = $val;
        }

        return view('admin.arix.advanced', [
            'copyright' => $this->settings->get('settings::arix:copyright', config('arix.copyright', 'Designed by Weijers.one')),
            'defaultMode' => $this->settings->get('settings::arix:defaultMode', config('arix.defaultMode', 'darkmode')),
            'profileType' => $this->settings->get('settings::arix:profileType', config('arix.profileType', 'gravatar')),
            'lowResourcesAlert' => $this->settings->get('settings::arix:lowResourcesAlert', config('arix.lowResourcesAlert', false) ? 'true' : 'false'),
            'alertLink' => $this->settings->get('settings::arix:alertLink', config('arix.alertLink', '')),
            'ipFlag' => $this->settings->get('settings::arix:ipFlag', config('arix.ipFlag', true) ? 'true' : 'false'),
            'modeToggler' => $this->settings->get('settings::arix:modeToggler', config('arix.modeToggler', true) ? 'true' : 'false'),
            'langSwitch' => $this->settings->get('settings::arix:langSwitch', config('arix.langSwitch', true) ? 'true' : 'false'),
            'defaultLang' => $this->settings->get('settings::arix:defaultLang', config('arix.defaultLang', 'en')),
            'languageOptions' => $this->settings->get('settings::arix:languageOptions', json_encode([['key' => 'en', 'name' => 'English']])),
            'languages' => $this->getAvailableLanguages(),
            'dashboardPage' => $this->settings->get('settings::arix:dashboardPage', config('arix.dashboardPage', true) ? 'true' : 'false'),
            'registration' => $this->settings->get('settings::arix:registration', config('arix.registration', false) ? 'true' : 'false'),
            'arixSettings' => $arixSettings,
        ]);
    }

    public function store(ArixAdvancedRequest $request): RedirectResponse
    {
        $languages = $this->getAvailableLanguages();
        $selectedKeys = $request->input('arix:languageOptions', ['en']);
        $languageOptions = [];
        foreach ($selectedKeys as $key) {
            if (isset($languages[$key])) {
                $languageOptions[] = ['key' => $key, 'name' => $languages[$key]];
            }
        }

        foreach ($request->normalize() as $key => $value) {
            if ($key === 'arix:languageOptions') {
                $this->settings->set('settings::arix:languageOptions', json_encode($languageOptions));
            } else {
                $this->settings->set('settings::' . $key, $value);
            }
        }

        $this->kernel->call('queue:restart');
        $this->alert->success('Arix advanced settings have been updated successfully.')->flash();

        return redirect()->route('admin.arix.advanced');
    }

    public function preset(ArixPresetRequest $request): RedirectResponse
    {
        $raw = $request->input('preset_json');
        $data = json_decode($raw, true);

        if (is_array($data)) {
            foreach ($data as $key => $value) {
                if (is_array($value)) {
                    $value = json_encode($value);
                } elseif (is_bool($value)) {
                    $value = $value ? 'true' : 'false';
                }
                $this->settings->set('settings::arix:' . $key, $value);
            }

            $this->kernel->call('queue:restart');
            $this->alert->success('Arix preset imported successfully.')->flash();
        } else {
            $this->alert->danger('Failed to parse preset JSON.')->flash();
        }

        return redirect()->route('admin.arix.advanced');
    }
}
