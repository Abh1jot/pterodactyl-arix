<?php

namespace Pterodactyl\Services\Arix;

use Carbon\Carbon;
use Exception;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;

class WhmcsService
{
    public function __construct(private SettingsRepositoryInterface $settings)
    {
    }

    /**
     * Get the configured WHMCS base URL.
     */
    public function getBaseUrl(): string
    {
        return rtrim((string) $this->settings->get('settings::arix:whmcs_url', config('arix.whmcs_url', '')), '/');
    }

    /**
     * Get the configured WHMCS API Identifier.
     */
    public function getApiIdentifier(): string
    {
        return (string) $this->settings->get('settings::arix:whmcs_api_identifier', config('arix.whmcs_api_identifier', ''));
    }

    /**
     * Get the configured WHMCS API Secret.
     */
    public function getApiSecret(): string
    {
        return (string) $this->settings->get('settings::arix:whmcs_api_secret', config('arix.whmcs_api_secret', ''));
    }

    /**
     * Check if WHMCS integration is enabled and configured.
     */
    public function isEnabled(): bool
    {
        $enabled = $this->settings->get('settings::arix:whmcs_enabled', config('arix.whmcs_enabled', false));
        $isEnabled = $enabled === true || $enabled === 'true';

        return $isEnabled && !empty($this->getBaseUrl()) && !empty($this->getApiIdentifier()) && !empty($this->getApiSecret());
    }

    /**
     * Get the configured threshold for renewal warnings (in days).
     */
    public function getRenewDaysThreshold(): int
    {
        return (int) $this->settings->get('settings::arix:whmcs_renew_days', $this->settings->get('settings::arix:paymenter_renew_days', config('arix.whmcs_renew_days', 6)));
    }

    /**
     * Send an API request to WHMCS includes/api.php.
     */
    public function callApi(string $action, array $params = [], ?string $url = null, ?string $identifier = null, ?string $secret = null): array
    {
        $targetUrl = rtrim($url ?: $this->getBaseUrl(), '/');
        $targetIdentifier = $identifier ?: $this->getApiIdentifier();
        $targetSecret = $secret ?: $this->getApiSecret();

        if (empty($targetUrl) || empty($targetIdentifier) || empty($targetSecret)) {
            return [
                'result' => 'error',
                'message' => 'WHMCS URL, API Identifier, and API Secret are required.',
            ];
        }

        $apiUrl = "{$targetUrl}/includes/api.php";

        $postFields = array_merge([
            'action' => $action,
            'identifier' => $targetIdentifier,
            'secret' => $targetSecret,
            'responsetype' => 'json',
        ], $params);

        try {
            $response = Http::asForm()
                ->timeout(8)
                ->withoutVerifying()
                ->withHeaders([
                    'User-Agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    'Accept' => 'application/json',
                ])
                ->post($apiUrl, $postFields);

            // WHMCS returns JSON even on HTTP 403 / 401 / error responses (e.g. {"result":"error","message":"Invalid IP 127.0.0.1"})
            $json = $response->json();
            if (is_array($json)) {
                if (($json['result'] ?? '') === 'error') {
                    $rawMsg = $json['message'] ?? 'Unknown error';
                    if (stripos($rawMsg, 'Invalid IP') !== false) {
                        $rawMsg .= " — WHMCS blocked this connection due to its API IP Access Restriction. Please add this IP to WHMCS: Configuration > System Settings > General Settings > Security > 'API IP Access Restriction' and check your API Credential's allowed IPs.";
                    } elseif (stripos($rawMsg, 'Authentication Failed') !== false) {
                        $rawMsg .= " — Please verify that your API Identifier and Secret are correct and active in WHMCS: Configuration > System Settings > API Credentials.";
                    }

                    return [
                        'result' => 'error',
                        'message' => $rawMsg,
                        'http_status' => $response->status(),
                        'data' => $json,
                    ];
                }

                return $json;
            }

            // WHMCS legacy fallback format: result=error;message=Invalid IP ...
            $body = $response->body();
            if (preg_match('/message=([^;\n\r]+)/i', $body, $matches)) {
                $rawMsg = trim($matches[1]);
                if (stripos($rawMsg, 'Invalid IP') !== false) {
                    $rawMsg .= " — WHMCS blocked this connection due to its API IP Access Restriction. Please add this IP to WHMCS: Configuration > System Settings > General Settings > Security > 'API IP Access Restriction' and check your API Credential's allowed IPs.";
                }

                return [
                    'result' => 'error',
                    'message' => $rawMsg,
                    'http_status' => $response->status(),
                ];
            }

            // If non-JSON and non-legacy, report HTTP status and snippet
            if (!$response->successful()) {
                $snippet = trim(substr(strip_tags($body), 0, 200));
                $errorMsg = "WHMCS responded with HTTP {$response->status()}";
                if (!empty($snippet)) {
                    $errorMsg .= ": {$snippet}";
                }
                if ($response->status() === 403) {
                    $errorMsg .= " (Request blocked. Check WHMCS IP Access Restriction or Cloudflare WAF for /includes/api.php).";
                }

                return [
                    'result' => 'error',
                    'message' => $errorMsg,
                    'http_status' => $response->status(),
                ];
            }

            return [
                'result' => 'error',
                'message' => 'Invalid non-JSON response received from WHMCS. Check your WHMCS URL.',
                'raw_response' => substr($body, 0, 300),
            ];
        } catch (Exception $e) {
            return [
                'result' => 'error',
                'message' => 'Connection to WHMCS failed: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Test connection to the WHMCS API with given credentials or saved settings.
     */
    public function testConnection(?string $url = null, ?string $identifier = null, ?string $secret = null): array
    {
        $response = $this->callApi('GetCurrencies', [], $url, $identifier, $secret);

        if (($response['result'] ?? '') === 'success') {
            return [
                'success' => true,
                'message' => 'Successfully connected to WHMCS API.',
                'data' => $response,
            ];
        }

        $errorMsg = $response['message'] ?? 'Authentication failed or unknown error returned from WHMCS.';

        return [
            'success' => false,
            'message' => $errorMsg,
        ];
    }

    /**
     * Fetch service and billing details from WHMCS for a given service ID (e.g. from whmcs_796).
     */
    public function getServiceDetails(string|int $rawId): ?array
    {
        if (!$this->isEnabled()) {
            return null;
        }

        // Clean ID (supports "whmcs_796", "796", etc.)
        $cleanString = trim((string) $rawId);
        if (preg_match('/(\d+)/', $cleanString, $matches)) {
            $serviceId = (int) $matches[1];
        } else {
            return null;
        }

        $cacheKey = "arix:whmcs:service:{$serviceId}";

        return Cache::remember($cacheKey, 60, function () use ($serviceId) {
            $baseUrl = $this->getBaseUrl();

            try {
                $response = $this->callApi('GetClientsProducts', [
                    'serviceid' => $serviceId,
                ]);

                if (($response['result'] ?? '') !== 'success') {
                    Log::warning("WHMCS GetClientsProducts failed for service {$serviceId}: " . ($response['message'] ?? 'Unknown error'));
                    return null;
                }

                $products = $response['products']['product'] ?? null;
                if (!$products) {
                    return null;
                }

                // WHMCS returns either an indexed list or single product associative array
                $product = isset($products[0]) ? $products[0] : $products;

                if (!isset($product['id'])) {
                    return null;
                }

                $productName = $product['translated_name'] ?? $product['name'] ?? 'Game Server';
                if (!empty($product['groupname']) && !str_contains($productName, $product['groupname'])) {
                    $productName = "{$product['groupname']} - {$productName}";
                }

                $status = strtolower($product['domainstatus'] ?? 'active');
                $price = (string) ($product['recurringamount'] ?? $product['firstpaymentamount'] ?? '0.00');
                $billingCycle = $product['billingcycle'] ?? 'Monthly';

                // Currency resolution
                $currency = (string) $this->settings->get('settings::arix:whmcs_currency', 'INR');

                $nextDueDateRaw = $product['nextduedate'] ?? null;
                $regDateRaw = $product['regdate'] ?? null;

                $expiresAt = null;
                $daysUntilDue = null;
                $isDueSoon = false;
                $isOverdue = false;
                $renewDaysThreshold = $this->getRenewDaysThreshold();

                if ($nextDueDateRaw && $nextDueDateRaw !== '0000-00-00') {
                    $expiresDate = Carbon::parse($nextDueDateRaw);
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

                if ($status === 'suspended' || $status === 'terminated') {
                    $isOverdue = true;
                }

                // Check for unpaid renewal invoice for this service in WHMCS
                $unpaidInvoiceId = null;
                try {
                    $invoiceRes = $this->callApi('GetInvoices', [
                        'serviceid' => $serviceId,
                        'status' => 'Unpaid',
                        'orderby' => 'id',
                        'order' => 'desc',
                        'limitnum' => 1,
                    ]);

                    if (($invoiceRes['result'] ?? '') === 'success' && !empty($invoiceRes['invoices']['invoice'])) {
                        $invList = $invoiceRes['invoices']['invoice'];
                        $firstInv = isset($invList[0]) ? $invList[0] : $invList;
                        $unpaidInvoiceId = $firstInv['id'] ?? null;
                    }
                } catch (Exception $e) {
                    Log::debug("WHMCS invoice check notice for service {$serviceId}: " . $e->getMessage());
                }

                // Exact URL requested: https://client.oryncloud.com/clientarea.php?action=productdetails&id=(id)
                $serviceUrl = "{$baseUrl}/clientarea.php?action=productdetails&id={$serviceId}";
                $renewUrl = $unpaidInvoiceId ? "{$baseUrl}/viewinvoice.php?id={$unpaidInvoiceId}" : $serviceUrl;

                return [
                    'enabled' => true,
                    'linked' => true,
                    'provider' => 'whmcs',
                    'service_id' => (int) $serviceId,
                    'product_name' => $productName,
                    'status' => $status,
                    'price' => $price,
                    'currency' => $currency,
                    'billing_cycle' => $billingCycle,
                    'expires_at' => $expiresAt,
                    'created_at' => ($regDateRaw && $regDateRaw !== '0000-00-00') ? Carbon::parse($regDateRaw)->toISOString() : null,
                    'days_until_due' => $daysUntilDue,
                    'is_due_soon' => $isDueSoon,
                    'is_overdue' => $isOverdue,
                    'renewal_needed' => $isDueSoon || $isOverdue || !empty($unpaidInvoiceId),
                    'unpaid_invoice_id' => $unpaidInvoiceId,
                    'renew_url' => $renewUrl,
                    'service_url' => $serviceUrl,
                ];
            } catch (Exception $e) {
                Log::error("Exception querying WHMCS API for service {$serviceId}: " . $e->getMessage());
                return null;
            }
        });
    }
}
