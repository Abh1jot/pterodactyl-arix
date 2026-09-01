@extends('layouts.arix', ['navbar' => 'billing', 'sideEditor' => true])

@section('title')
    Arix Paymenter Billing
@endsection

@section('content')
    <form action="{{ route('admin.arix.billing') }}" method="POST">
        <div class="header">
            <p>Paymenter Billing & Renewal Verification</p>
            <span class="description-text">Connect your Pterodactyl panel with Paymenter to automatically match servers via external ID, track expiration & renewal dates, display live billing status on the dashboard and console, and offer direct 1-click renewal invoice links.</span>
        </div>

        <div>
            <p class="subtitle">1. API Configuration</p>
            <x-arix.callout
                message="Servers deployed by Paymenter are automatically assigned their Paymenter Service ID in the server external identifier field. Enter your Paymenter API details below to enable real-time billing synchronization."
            />
        </div>

        <div style="margin-top: 14px;">
            <x-arix.switch 
                id="paymenter_enabled"
                name="arix:paymenter_enabled"
                :value="$paymenter_enabled ? 'true' : 'false'"
                label="Enable Paymenter Integration"
                helpText="Activate billing verification and renewal tracking across all client servers."
            />
        </div>

        <div class="input-field" style="margin-top: 14px;">
            <label for="paymenter_url">Paymenter Base URL</label>
            <input 
                type="url" 
                id="paymenter_url" 
                name="arix:paymenter_url" 
                value="{{ old('arix:paymenter_url', $paymenter_url) }}" 
                placeholder="https://billing.yourdomain.com"
                class="form-control"
            />
            <small style="color: rgba(255,255,255,0.45); display: block; margin-top: 4px;">The public web URL of your Paymenter installation (without trailing slash).</small>
        </div>

        <div class="input-field" style="margin-top: 14px;">
            <label for="paymenter_api_key">Paymenter Admin API Key</label>
            <input 
                type="password" 
                id="paymenter_api_key" 
                name="arix:paymenter_api_key" 
                value="{{ old('arix:paymenter_api_key', $paymenter_api_key) }}" 
                placeholder="Bearer token from Paymenter Admin -> API Keys"
                class="form-control"
            />
            <small style="color: rgba(255,255,255,0.45); display: block; margin-top: 4px;">Generate an Admin API Key in Paymenter Admin with permissions to read Services and Invoices.</small>
        </div>

        <div style="margin-top: 14px;">
            <button type="button" id="btn-test-connection" class="button" style="background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); color: #fff; padding: 8px 16px; border-radius: 6px; cursor: pointer;">
                <i data-lucide="activity" style="display: inline-block; vertical-align: middle; width: 16px; height: 16px; margin-right: 6px;"></i> Test API Connection
            </button>
            <div id="test-connection-status" style="margin-top: 10px; font-size: 13px; display: none;"></div>
        </div>

        <hr style="margin: 24px 0; border-color: rgba(255,255,255,0.08);" />

        <div>
            <p class="subtitle">2. Display & Renewal Rules</p>
        </div>

        <div class="input-field" style="margin-top: 12px;">
            <label for="paymenter_renew_days">Renewal Warning Threshold (Days)</label>
            <input 
                type="number" 
                id="paymenter_renew_days" 
                name="arix:paymenter_renew_days" 
                value="{{ old('arix:paymenter_renew_days', $paymenter_renew_days) }}" 
                min="1"
                max="30"
                class="form-control"
            />
            <small style="color: rgba(255,255,255,0.45); display: block; margin-top: 4px;">When a server is within this many days of expiration, show the prominent &quot;Renew Now&quot; button and status highlights (Default: 6 days).</small>
        </div>

        <div style="margin-top: 16px;">
            <x-arix.switch 
                id="paymenter_console_banner"
                name="arix:paymenter_console_banner"
                :value="$paymenter_console_banner ? 'true' : 'false'"
                label="Show Expiry Banner on Server Console"
                helpText="Displays a renewal alert bar directly above the server console when service expiration is approaching."
            />
        </div>

        <div style="margin-top: 16px;">
            <x-arix.switch 
                id="paymenter_show_price"
                name="arix:paymenter_show_price"
                :value="$paymenter_show_price ? 'true' : 'false'"
                label="Show Service Pricing"
                helpText="Displays the recurring price and currency alongside expiration dates on the dashboard billing card."
            />
        </div>

        <div class="floating-button">
            {!! csrf_field() !!}
            <button type="submit" class="button button-primary">Save changes</button>
        </div>
    </form>

    <script>
        document.addEventListener('DOMContentLoaded', function() {
            const btnTest = document.getElementById('btn-test-connection');
            const statusBox = document.getElementById('test-connection-status');
            const urlInput = document.getElementById('paymenter_url');
            const keyInput = document.getElementById('paymenter_api_key');

            if (btnTest) {
                btnTest.addEventListener('click', function() {
                    statusBox.style.display = 'block';
                    statusBox.innerHTML = '<span style="color: #60a5fa;"><i data-lucide="loader-2" class="animate-spin" style="width: 14px; height: 14px; display: inline-block;"></i> Testing connection to Paymenter...</span>';
                    if (window.lucide) window.lucide.createIcons();

                    fetch('{{ route("admin.arix.billing.test") }}', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'X-CSRF-TOKEN': '{{ csrf_token() }}',
                            'Accept': 'application/json'
                        },
                        body: JSON.stringify({
                            url: urlInput ? urlInput.value : '',
                            api_key: keyInput ? keyInput.value : ''
                        })
                    })
                    .then(response => response.json())
                    .then(data => {
                        if (data.success) {
                            statusBox.innerHTML = '<span style="color: #4ade80;">✓ ' + data.message + '</span>';
                        } else {
                            statusBox.innerHTML = '<span style="color: #f87171;">✗ ' + (data.message || 'Connection test failed.') + '</span>';
                        }
                    })
                    .catch(err => {
                        statusBox.innerHTML = '<span style="color: #f87171;">✗ Request error: ' + err.message + '</span>';
                    });
                });
            }
        });
    </script>
@endsection
