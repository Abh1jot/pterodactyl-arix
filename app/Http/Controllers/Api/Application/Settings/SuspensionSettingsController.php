<?php

namespace Pterodactyl\Http\Controllers\Api\Application\Settings;

use Illuminate\Http\JsonResponse;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;
use Pterodactyl\Http\Requests\Api\Application\ApplicationApiRequest;
use Pterodactyl\Http\Controllers\Api\Application\ApplicationApiController;

class SuspensionSettingsController extends ApplicationApiController
{
    public function __construct(private SettingsRepositoryInterface $settings)
    {
        parent::__construct();
    }

    /**
     * Get the global auto-suspension and deletion configuration.
     */
    public function index(ApplicationApiRequest $request): JsonResponse
    {
        return response()->json([
            'object' => 'suspension_settings',
            'attributes' => [
                'enabled' => (bool) $this->settings->get('settings::arix:suspension_enabled', config('arix.suspension_enabled', true)),
                'deletion_days' => (int) $this->settings->get('settings::arix:suspension_deletion_days', config('arix.suspension_deletion_days', 7)),
                'warning_days' => (int) $this->settings->get('settings::arix:suspension_warning_days', config('arix.suspension_warning_days', 1)),
                'notify_user' => (bool) $this->settings->get('settings::arix:suspension_notify_user', config('arix.suspension_notify_user', true)),
                'notify_delete' => (bool) $this->settings->get('settings::arix:suspension_notify_delete', config('arix.suspension_notify_delete', true)),
                'default_billing_url' => (string) $this->settings->get('settings::arix:suspension_default_billing_url', config('arix.suspension_default_billing_url', '')),
            ],
        ]);
    }

    /**
     * Update the global auto-suspension and deletion configuration.
     */
    public function update(ApplicationApiRequest $request): JsonResponse
    {
        $validated = $request->validate([
            'enabled' => 'nullable|boolean',
            'deletion_days' => 'nullable|integer|min:0|max:365',
            'warning_days' => 'nullable|integer|min:0|max:30',
            'notify_user' => 'nullable|boolean',
            'notify_delete' => 'nullable|boolean',
            'default_billing_url' => 'nullable|string|max:500',
        ]);

        if (array_key_exists('enabled', $validated)) {
            $this->settings->set('settings::arix:suspension_enabled', $validated['enabled']);
        }

        if (array_key_exists('deletion_days', $validated)) {
            $this->settings->set('settings::arix:suspension_deletion_days', $validated['deletion_days']);
        }

        if (array_key_exists('warning_days', $validated)) {
            $this->settings->set('settings::arix:suspension_warning_days', $validated['warning_days']);
        }

        if (array_key_exists('notify_user', $validated)) {
            $this->settings->set('settings::arix:suspension_notify_user', $validated['notify_user']);
        }

        if (array_key_exists('notify_delete', $validated)) {
            $this->settings->set('settings::arix:suspension_notify_delete', $validated['notify_delete']);
        }

        if (array_key_exists('default_billing_url', $validated)) {
            $this->settings->set('settings::arix:suspension_default_billing_url', $validated['default_billing_url'] ?? '');
        }

        return $this->index($request);
    }
}
