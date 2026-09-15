<?php

namespace Pterodactyl\Services\Arix;

use Carbon\Carbon;
use Exception;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;

class PaymenterService
{
    public function __construct(private SettingsRepositoryInterface $settings)
    {
    }

    /**
     * Get the configured Paymenter base URL.
     */
    public function getBaseUrl(): string
    {
        return rtrim((string) $this->settings->get('settings::arix:paymenter_url', config('arix.paymenter_url', '')), '/');
    }

    /**
     * Get the configured Paymenter Admin API Key.
     */
    public function getApiKey(): string
    {
        return (string) $this->settings->get('settings::arix:paymenter_api_key', config('arix.paymenter_api_key', ''));
    }

    /**
     * Check if Paymenter integration is enabled and configured.
     */
    public function isEnabled(): bool
    {
        $enabled = $this->settings->get('settings::arix:paymenter_enabled', config('arix.paymenter_enabled', false));
        $isEnabled = $enabled === true || $enabled === 'true';

        return $isEnabled && !empty($this->getBaseUrl()) && !empty($this->getApiKey());
    }

    /**
     * Get the configured threshold for renewal warnings (in days).
     */
    public function getRenewDaysThreshold(): int
    {
        return (int) $this->settings->get('settings::arix:paymenter_renew_days', config('arix.paymenter_renew_days', 6));
    }

    /**
     * Test connection to the Paymenter API with given credentials or saved settings.
     */
    public function testConnection(?string $url = null, ?string $apiKey = null): array
    {
        $targetUrl = rtrim($url ?: $this->getBaseUrl(), '/');
        $targetKey = $apiKey ?: $this->getApiKey();

        if (empty($targetUrl) || empty($targetKey)) {
            return [
                'success' => false,
                'message' => 'Paymenter URL and API Key are required.',
            ];
        }

        try {
            $response = Http::withToken($targetKey)
                ->acceptJson()
                ->timeout(8)
                ->withoutVerifying()
                ->get("{$targetUrl}/api/v1/admin/services", [
                    'per_page' => 1,
                ]);

            if ($response->successful()) {
                return [
                    'success' => true,
                    'message' => 'Successfully connected to Paymenter API.',
                    'status' => $response->status(),
                ];
            }

            if ($response->status() === 401 || $response->status() === 403) {
                return [
                    'success' => false,
                    'message' => 'Authentication failed. Please check that your Admin API Key is valid and has admin permissions.',
                    'status' => $response->status(),
                ];
            }

            return [
                'success' => false,
                'message' => "Paymenter responded with HTTP {$response->status()}: " . ($response->json('message') ?? $response->body()),
                'status' => $response->status(),
            ];
        } catch (Exception $e) {
            return [
                'success' => false,
                'message' => 'Connection failed: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Fetch service and billing details from Paymenter for a given external_id.
     */
    public function getServiceDetails(string|int $externalId): ?array
    {
        if (!$this->isEnabled()) {
            return null;
        }

        // Clean external ID (if it contains non-digits, extract numeric service ID)
        $cleanId = trim((string) $externalId);
        if (preg_match('/(\d+)/', $cleanId, $matches)) {
            $serviceId = $matches[1];
        } else {
            return null;
        }

        $cacheKey = "arix:paymenter:service:{$serviceId}";

        return Cache::remember($cacheKey, 60, function () use ($serviceId) {
            $baseUrl = $this->getBaseUrl();
            $apiKey = $this->getApiKey();

            try {
                $response = Http::withToken($apiKey)
                    ->acceptJson()
                    ->timeout(8)
                    ->withoutVerifying()
                    ->get("{$baseUrl}/api/v1/admin/services/{$serviceId}", [
                        'include' => 'invoices,product,user',
                    ]);

                if (!$response->successful()) {
                    Log::warning("Paymenter API request failed for service {$serviceId}: HTTP {$response->status()}");
                    return null;
                }

                $data = $response->json('data');
                if (!$data) {
                    return null;
                }

                $attributes = $data['attributes'] ?? $data;
                $relationships = $data['relationships'] ?? [];

                // Extract product name
                $productName = 'Game Server';
                if (isset($relationships['product']['data']['attributes']['name'])) {
                    $productName = $relationships['product']['data']['attributes']['name'];
                } elseif (isset($relationships['product']['name'])) {
                    $productName = $relationships['product']['name'];
                }

                $status = strtolower($attributes['status'] ?? 'active');
                $price = (string) ($attributes['price'] ?? '0.00');
                $currency = (string) ($attributes['currency_code'] ?? 'USD');
                $expiresAtRaw = $attributes['expires_at'] ?? null;
                $createdAtRaw = $attributes['created_at'] ?? null;

                $expiresAt = null;
                $daysUntilDue = null;
                $isDueSoon = false;
                $isOverdue = false;
                $renewDaysThreshold = $this->getRenewDaysThreshold();

                if ($expiresAtRaw) {
                    $expiresDate = Carbon::parse($expiresAtRaw);
                    $expiresAt = $expiresDate->toISOString();
                    $now = Carbon::now()->startOfDay();
                    $target = $expiresDate->copy()->startOfDay();
                    $daysUntilDue = (int) $now->diffInDays($target, false);

                    if ($daysUntilDue <= $renewDaysThreshold && $daysUntilDue >= 0) {
                        $isDueSoon = true;
                    } elseif ($daysUntilDue < 0) {
                        $isOverdue = true;
                    }
                }

                if ($status === 'suspended') {
                    $isOverdue = true;
                }

                // Look for an unpaid renewal invoice in relationships
                $unpaidInvoiceId = null;
                $invoicesData = $relationships['invoices']['data'] ?? $relationships['invoices'] ?? [];
                if (is_array($invoicesData)) {
                    foreach ($invoicesData as $inv) {
                        $invAttrs = $inv['attributes'] ?? $inv;
                        $invStatus = strtolower($invAttrs['status'] ?? '');
                        if (in_array($invStatus, ['pending', 'unpaid'])) {
                            $unpaidInvoiceId = $inv['id'] ?? $invAttrs['id'] ?? null;
                            break;
                        }
                    }
                }

                $serviceUrl = "{$baseUrl}/services/{$serviceId}";
                $renewUrl = $unpaidInvoiceId ? "{$baseUrl}/invoices/{$unpaidInvoiceId}" : $serviceUrl;

                return [
                    'enabled' => true,
                    'linked' => true,
                    'provider' => 'paymenter',
                    'service_id' => (int) $serviceId,
                    'product_name' => $productName,
                    'status' => $status,
                    'price' => $price,
                    'currency' => $currency,
                    'expires_at' => $expiresAt,
                    'created_at' => $createdAtRaw ? Carbon::parse($createdAtRaw)->toISOString() : null,
                    'days_until_due' => $daysUntilDue,
                    'is_due_soon' => $isDueSoon,
                    'is_overdue' => $isOverdue,
                    'renewal_needed' => $isDueSoon || $isOverdue || !empty($unpaidInvoiceId),
                    'unpaid_invoice_id' => $unpaidInvoiceId,
                    'renew_url' => $renewUrl,
                    'service_url' => $serviceUrl,
                ];
            } catch (Exception $e) {
                Log::error("Exception querying Paymenter API for service {$serviceId}: " . $e->getMessage());
                return null;
            }
        });
    }
}
