@extends('layouts.arix', ['navbar' => 'billing', 'sideEditor' => true])

@section('title')
    Arix Billing & Renewal Verification
@endsection

@section('content')
    <form action="{{ route('admin.arix.billing') }}" method="POST">
        <div class="header">
            <p>Billing & Renewal Verification (Paymenter & WHMCS)</p>
            <span class="description-text">Connect your Pterodactyl panel with Paymenter and WHMCS to automatically match servers via external ID, track expiration & renewal dates, display live billing status on the dashboard and console, and offer direct 1-click renewal links without any conflicts.</span>
        </div>

        <!-- Section 1: Paymenter Integration -->
        <div style="margin-top: 10px;">
            <p class="subtitle">1. Paymenter Integration</p>
            <x-arix.callout
                message="Servers deployed by Paymenter are matched via their numeric Paymenter Service ID in the server external identifier field."
            />
        </div>

        <div style="margin-top: 14px;">
            <x-arix.switch 
                id="paymenter_enabled"
                name="arix:paymenter_enabled"
                :value="$paymenter_enabled ? 'true' : 'false'"
                label="Enable Paymenter Integration"
                helpText="Activate billing verification and renewal tracking for Paymenter servers."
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
                <i data-lucide="activity" style="display: inline-block; vertical-align: middle; width: 16px; height: 16px; margin-right: 6px;"></i> Test Paymenter Connection
            </button>
            <div id="test-connection-status" style="margin-top: 10px; font-size: 13px; display: none;"></div>
        </div>

        <hr style="margin: 28px 0; border-color: rgba(255,255,255,0.08);" />

        <!-- Section 2: WHMCS Integration -->
        <div>
            <p class="subtitle">2. WHMCS Integration</p>
            <x-arix.callout
                message="Servers deployed by WHMCS are identified by the format whmcs_{id} (e.g. whmcs_796). Service details link directly to your WHMCS client area (clientarea.php?action=productdetails&id={id}) or active renewal invoices."
            />
        </div>

        <div style="margin-top: 14px;">
            <x-arix.switch 
                id="whmcs_enabled"
                name="arix:whmcs_enabled"
                :value="$whmcs_enabled ? 'true' : 'false'"
                label="Enable WHMCS Integration"
                helpText="Activate billing verification and renewal tracking for WHMCS servers."
            />
        </div>

        <div class="input-field" style="margin-top: 14px;">
            <label for="whmcs_url">WHMCS Base URL</label>
            <input 
                type="url" 
                id="whmcs_url" 
                name="arix:whmcs_url" 
                value="{{ old('arix:whmcs_url', $whmcs_url) }}" 
                placeholder="https://client.oryncloud.com"
                class="form-control"
            />
            <small style="color: rgba(255,255,255,0.45); display: block; margin-top: 4px;">The public web URL of your WHMCS client portal (without trailing slash).</small>
        </div>

        <div class="input-field" style="margin-top: 14px;">
            <label for="whmcs_api_identifier">WHMCS API Identifier</label>
            <input 
                type="text" 
                id="whmcs_api_identifier" 
                name="arix:whmcs_api_identifier" 
                value="{{ old('arix:whmcs_api_identifier', $whmcs_api_identifier) }}" 
                placeholder="API Role Identifier from WHMCS"
                class="form-control"
            />
            <small style="color: rgba(255,255,255,0.45); display: block; margin-top: 4px;">Created in WHMCS Admin under Configuration &gt; System Settings &gt; API Credentials.</small>
        </div>

        <div class="input-field" style="margin-top: 14px;">
            <label for="whmcs_api_secret">WHMCS API Secret</label>
            <input 
                type="password" 
                id="whmcs_api_secret" 
                name="arix:whmcs_api_secret" 
                value="{{ old('arix:whmcs_api_secret', $whmcs_api_secret) }}" 
                placeholder="API Role Secret from WHMCS"
                class="form-control"
            />
            <small style="color: rgba(255,255,255,0.45); display: block; margin-top: 4px;">The secret key associated with your WHMCS API Credential.</small>
        </div>

        <div class="input-field" style="margin-top: 14px;">
            <label for="whmcs_currency">Default Currency Code</label>
            <input 
                type="text" 
                id="whmcs_currency" 
                name="arix:whmcs_currency" 
                value="{{ old('arix:whmcs_currency', $whmcs_currency) }}" 
                placeholder="INR"
                class="form-control"
                style="max-width: 200px;"
            />
            <small style="color: rgba(255,255,255,0.45); display: block; margin-top: 4px;">Currency code displayed alongside WHMCS recurring amounts (e.g. INR, USD, EUR).</small>
        </div>

        <div style="margin-top: 14px;">
            <button type="button" id="btn-test-whmcs" class="button" style="background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2); color: #fff; padding: 8px 16px; border-radius: 6px; cursor: pointer;">
                <i data-lucide="shield-check" style="display: inline-block; vertical-align: middle; width: 16px; height: 16px; margin-right: 6px;"></i> Test WHMCS Connection
            </button>
            <div id="test-whmcs-status" style="margin-top: 10px; font-size: 13px; display: none;"></div>
        </div>

        <hr style="margin: 28px 0; border-color: rgba(255,255,255,0.08);" />

        <!-- Section 3: Display & Renewal Rules -->
        <div>
            <p class="subtitle">3. Display & Renewal Rules</p>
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
            // Paymenter connection test
            const btnTestPaymenter = document.getElementById('btn-test-connection');
            const statusBoxPaymenter = document.getElementById('test-connection-status');
            const urlInputPaymenter = document.getElementById('paymenter_url');
            const keyInputPaymenter = document.getElementById('paymenter_api_key');

            if (btnTestPaymenter) {
                btnTestPaymenter.addEventListener('click', function() {
                    statusBoxPaymenter.style.display = 'block';
                    statusBoxPaymenter.innerHTML = '<span style="color: #60a5fa;"><i data-lucide="loader-2" class="animate-spin" style="width: 14px; height: 14px; display: inline-block;"></i> Testing connection to Paymenter...</span>';
                    if (window.lucide) window.lucide.createIcons();

                    fetch('{{ route("admin.arix.billing.test") }}', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'X-CSRF-TOKEN': '{{ csrf_token() }}',
                            'Accept': 'application/json'
                        },
                        body: JSON.stringify({
                            url: urlInputPaymenter ? urlInputPaymenter.value : '',
                            api_key: keyInputPaymenter ? keyInputPaymenter.value : ''
                        })
                    })
                    .then(response => response.json())
                    .then(data => {
                        if (data.success) {
                            statusBoxPaymenter.innerHTML = '<span style="color: #4ade80;">✓ ' + data.message + '</span>';
                        } else {
                            statusBoxPaymenter.innerHTML = '<span style="color: #f87171;">✗ ' + (data.message || 'Connection test failed.') + '</span>';
                        }
                    })
                    .catch(err => {
                        statusBoxPaymenter.innerHTML = '<span style="color: #f87171;">✗ Request error: ' + err.message + '</span>';
                    });
                });
            }

            // WHMCS connection test
            const btnTestWhmcs = document.getElementById('btn-test-whmcs');
            const statusBoxWhmcs = document.getElementById('test-whmcs-status');
            const urlInputWhmcs = document.getElementById('whmcs_url');
            const idInputWhmcs = document.getElementById('whmcs_api_identifier');
            const secretInputWhmcs = document.getElementById('whmcs_api_secret');

            if (btnTestWhmcs) {
                btnTestWhmcs.addEventListener('click', function() {
                    statusBoxWhmcs.style.display = 'block';
                    statusBoxWhmcs.innerHTML = '<span style="color: #60a5fa;"><i data-lucide="loader-2" class="animate-spin" style="width: 14px; height: 14px; display: inline-block;"></i> Testing connection to WHMCS...</span>';
                    if (window.lucide) window.lucide.createIcons();

                    fetch('{{ route("admin.arix.billing.test-whmcs") }}', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'X-CSRF-TOKEN': '{{ csrf_token() }}',
                            'Accept': 'application/json'
                        },
                        body: JSON.stringify({
                            url: urlInputWhmcs ? urlInputWhmcs.value : '',
                            api_identifier: idInputWhmcs ? idInputWhmcs.value : '',
                            api_secret: secretInputWhmcs ? secretInputWhmcs.value : ''
                        })
                    })
                    .then(response => response.json())
                    .then(data => {
                        if (data.success) {
                            statusBoxWhmcs.innerHTML = '<span style="color: #4ade80;">✓ ' + data.message + '</span>';
                        } else {
                            statusBoxWhmcs.innerHTML = '<span style="color: #f87171;">✗ ' + (data.message || 'WHMCS Connection test failed.') + '</span>';
                        }
                    })
                    .catch(err => {
                        statusBoxWhmcs.innerHTML = '<span style="color: #f87171;">✗ Request error: ' + err.message + '</span>';
                    });
                });
            }
        });
    </script>
@endsection
