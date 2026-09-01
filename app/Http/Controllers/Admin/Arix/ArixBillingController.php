<?php

namespace Pterodactyl\Http\Controllers\Admin\Arix;

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;
use Prologue\Alerts\AlertsMessageBag;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Http\Requests\Admin\Arix\ArixBillingRequest;
use Pterodactyl\Services\Arix\PaymenterService;

class ArixBillingController extends Controller
{
    public function __construct(
        private AlertsMessageBag $alert,
        private Kernel $kernel,
        private SettingsRepositoryInterface $settings,
        private PaymenterService $paymenterService,
    ) {
    }

    /**
     * Display the Arix Paymenter billing settings page.
     */
    public function index(): View
    {
        return view('admin.arix.billing', [
            'paymenter_enabled' => $this->settings->get('settings::arix:paymenter_enabled', config('arix.paymenter_enabled', false) ? 'true' : 'false'),
            'paymenter_url' => $this->settings->get('settings::arix:paymenter_url', config('arix.paymenter_url', '')),
            'paymenter_api_key' => $this->settings->get('settings::arix:paymenter_api_key', config('arix.paymenter_api_key', '')),
            'paymenter_renew_days' => $this->settings->get('settings::arix:paymenter_renew_days', config('arix.paymenter_renew_days', 6)),
            'paymenter_console_banner' => $this->settings->get('settings::arix:paymenter_console_banner', config('arix.paymenter_console_banner', true) ? 'true' : 'false'),
            'paymenter_show_price' => $this->settings->get('settings::arix:paymenter_show_price', config('arix.paymenter_show_price', true) ? 'true' : 'false'),
        ]);
    }

    /**
     * Save the Paymenter billing settings.
     */
    public function store(ArixBillingRequest $request): RedirectResponse
    {
        foreach ($request->normalize() as $key => $value) {
            $this->settings->set('settings::' . $key, $value);
        }

        $this->kernel->call('queue:restart');
        $this->alert->success('Paymenter billing settings have been updated successfully.')->flash();

        return redirect()->route('admin.arix.billing');
    }

    /**
     * Test connection to Paymenter API.
     */
    public function test(Request $request): JsonResponse
    {
        $url = $request->input('url') ?: $this->paymenterService->getBaseUrl();
        $apiKey = $request->input('api_key') ?: $this->paymenterService->getApiKey();

        $result = $this->paymenterService->testConnection($url, $apiKey);

        return new JsonResponse($result);
    }
}
