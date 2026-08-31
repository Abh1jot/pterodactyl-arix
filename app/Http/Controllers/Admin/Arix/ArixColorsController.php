<?php

namespace Pterodactyl\Http\Controllers\Admin\Arix;

use Illuminate\View\View;
use Illuminate\Http\RedirectResponse;
use Prologue\Alerts\AlertsMessageBag;
use Illuminate\Contracts\Console\Kernel;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;
use Pterodactyl\Http\Requests\Admin\Arix\ArixColorsRequest;

class ArixColorsController extends Controller
{
    public function __construct(
        private AlertsMessageBag $alert,
        private Kernel $kernel,
        private SettingsRepositoryInterface $settings,
    ) {
    }

    public function index(): View
    {
        $colorKeys = [
            'primary', 'successText', 'successBorder', 'successBackground',
            'dangerText', 'dangerBorder', 'dangerBackground',
            'secondaryText', 'secondaryBorder', 'secondaryBackground',
            'gray50', 'gray100', 'gray200', 'gray300', 'gray400',
            'gray500', 'gray600', 'gray700', 'gray800', 'gray900',
            'lightmode_primary',
            'lightmode_successText', 'lightmode_successBorder', 'lightmode_successBackground',
            'lightmode_dangerText', 'lightmode_dangerBorder', 'lightmode_dangerBackground',
            'lightmode_secondaryText', 'lightmode_secondaryBorder', 'lightmode_secondaryBackground',
            'lightmode_gray50', 'lightmode_gray100', 'lightmode_gray200', 'lightmode_gray300',
            'lightmode_gray400', 'lightmode_gray500', 'lightmode_gray600', 'lightmode_gray700',
            'lightmode_gray800', 'lightmode_gray900',
        ];

        $data = [];
        foreach ($colorKeys as $key) {
            $data[$key] = $this->settings->get('settings::arix:' . $key, config('arix.' . $key, '#4A35CF'));
        }

        return view('admin.arix.colors', $data);
    }

    public function store(ArixColorsRequest $request): RedirectResponse
    {
        foreach ($request->normalize() as $key => $value) {
            $this->settings->set('settings::' . $key, $value);
        }

        $this->kernel->call('queue:restart');
        $this->alert->success('Arix color settings have been updated successfully.')->flash();

        return redirect()->route('admin.arix.colors');
    }
}
