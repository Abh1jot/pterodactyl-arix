<?php

namespace Pterodactyl\Http\Controllers\Admin\Arix;

use Illuminate\View\View;
use Illuminate\Http\RedirectResponse;
use Prologue\Alerts\AlertsMessageBag;
use Illuminate\Contracts\Console\Kernel;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;
use Pterodactyl\Http\Requests\Admin\Arix\ArixAnnouncementRequest;

class ArixAnnouncementController extends Controller
{
    public function __construct(
        private AlertsMessageBag $alert,
        private Kernel $kernel,
        private SettingsRepositoryInterface $settings,
    ) {
    }

    public function index(): View
    {
        return view('admin.arix.announcement', [
            'announcement' => $this->settings->get('settings::arix:announcement', config('arix.announcement', false) ? 'true' : 'false'),
            'announcementColor' => $this->settings->get('settings::arix:announcementColor', config('arix.announcementColor', '#16aaaa')),
            'announcementIcon' => $this->settings->get('settings::arix:announcementIcon', config('arix.announcementIcon', 'megaphone')),
            'announcementMessage' => $this->settings->get('settings::arix:announcementMessage', config('arix.announcementMessage', 'We have a brand new game panel design!')),
            'announcementCta' => $this->settings->get('settings::arix:announcementCta', config('arix.announcementCta', false) ? 'true' : 'false'),
            'announcementCtaTitle' => $this->settings->get('settings::arix:announcementCtaTitle', config('arix.announcementCtaTitle', 'Buy now!')),
            'announcementCtaLink' => $this->settings->get('settings::arix:announcementCtaLink', config('arix.announcementCtaLink', '/')),
            'announcementDismissable' => $this->settings->get('settings::arix:announcementDismissable', config('arix.announcementDismissable', false) ? 'true' : 'false'),
        ]);
    }

    public function store(ArixAnnouncementRequest $request): RedirectResponse
    {
        foreach ($request->normalize() as $key => $value) {
            $this->settings->set('settings::' . $key, $value);
        }

        $this->kernel->call('queue:restart');
        $this->alert->success('Arix announcement settings have been updated successfully.')->flash();

        return redirect()->route('admin.arix.announcement');
    }
}
