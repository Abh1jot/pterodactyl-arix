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
use Pterodactyl\Services\Arix\WhmcsService;

class ArixBillingController extends Controller
{
    public function __construct(
        private AlertsMessageBag $alert,
        private Kernel $kernel,
        private SettingsRepositoryInterface $settings,
        private PaymenterService $paymenterService,
        private WhmcsService $whmcsService,
    ) {
    }

    /**
     * Display the Arix billing settings page (Paymenter & WHMCS).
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

            /* WHMCS Settings */
            'whmcs_enabled' => $this->settings->get('settings::arix:whmcs_enabled', config('arix.whmcs_enabled', false) ? 'true' : 'false'),
            'whmcs_url' => $this->settings->get('settings::arix:whmcs_url', config('arix.whmcs_url', '')),
            'whmcs_api_identifier' => $this->settings->get('settings::arix:whmcs_api_identifier', config('arix.whmcs_api_identifier', '')) ?: $this->settings->get('settings::arix:whmcs_api_key', ''),
            'whmcs_api_secret' => $this->settings->get('settings::arix:whmcs_api_secret', config('arix.whmcs_api_secret', '')),
            'whmcs_currency' => $this->settings->get('settings::arix:whmcs_currency', 'INR'),
        ]);
    }

    /**
     * Save the billing settings (Paymenter & WHMCS).
     */
    public function store(ArixBillingRequest $request): RedirectResponse
    {
        foreach ($request->normalize() as $key => $value) {
            $this->settings->set('settings::' . $key, $value);
        }

        $this->kernel->call('queue:restart');
        $this->alert->success('Billing settings have been updated successfully.')->flash();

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

    /**
     * Test connection to WHMCS API.
     */
    public function testWhmcs(Request $request): JsonResponse
    {
        $url = $request->input('url') ?: $this->whmcsService->getBaseUrl();
        $identifier = $request->input('api_identifier') ?: $this->whmcsService->getApiIdentifier();
        $secret = $request->input('api_secret') ?: $this->whmcsService->getApiSecret();

        $result = $this->whmcsService->testConnection($url, $identifier, $secret);

        return new JsonResponse($result);
    }
}
