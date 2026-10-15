@extends('layouts.arix', ['navbar' => 'suspension', 'sideEditor' => false])

@section('title')
    Auto-Suspension & Deletion Manager
@endsection

@section('content')
<div class="suspension-manager">

    {{-- ====================================================================
         HEADER
    ==================================================================== --}}
    <div class="content-box content-box-wide" style="margin-bottom:0; border-radius:12px 12px 0 0;">
        <div class="header" style="margin-bottom:0;">
            <p>Auto-Suspension & Auto-Deletion Manager</p>
            <span class="description-text">
                Configure expiration dates for servers, manage automatic suspension schedules, define post-suspension grace periods before permanent deletion, and integrate external billing platforms via Application and Client APIs.
            </span>
        </div>
    </div>

    {{-- ====================================================================
         STATS BAR
    ==================================================================== --}}
    <div class="susp-stats-row">
        <div class="susp-stat">
            <span class="susp-stat-value">{{ $stats['total'] }}</span>
            <span class="susp-stat-label">Total Servers</span>
        </div>
        <div class="susp-stat susp-stat-info">
            <span class="susp-stat-value">{{ $stats['with_expiry'] }}</span>
            <span class="susp-stat-label">Scheduled Expirations</span>
        </div>
        <div class="susp-stat susp-stat-warning">
            <span class="susp-stat-value">{{ $stats['expiring_soon'] }}</span>
            <span class="susp-stat-label">Expiring in 7 Days</span>
        </div>
        <div class="susp-stat susp-stat-danger">
            <span class="susp-stat-value">{{ $stats['suspended'] }}</span>
            <span class="susp-stat-label">Currently Suspended</span>
        </div>
        <div class="susp-stat susp-stat-accent">
            <span class="susp-stat-value">{{ $stats['auto_suspended'] }}</span>
            <span class="susp-stat-label">Auto-Suspended</span>
        </div>
    </div>

    {{-- ====================================================================
         TABS NAVIGATION
    ==================================================================== --}}
    <div class="susp-tabs-bar">
        <button type="button" class="susp-tab-btn active" onclick="switchTab('tab-servers')">
            <i data-lucide="server"></i> Servers & Schedules
        </button>
        <button type="button" class="susp-tab-btn" onclick="switchTab('tab-settings')">
            <i data-lucide="settings-2"></i> Global Settings
        </button>
        <button type="button" class="susp-tab-btn" onclick="switchTab('tab-api')">
            <i data-lucide="terminal"></i> API Documentation & Live Examples
        </button>
    </div>

    {{-- ====================================================================
         TAB 1: SERVERS & SCHEDULES
    ==================================================================== --}}
    <div id="tab-servers" class="susp-tab-content active">
        <div class="susp-card">
            <div class="susp-toolbar">
                <form method="GET" action="{{ route('admin.arix.suspension') }}" class="susp-filter-form">
                    <div class="susp-search-box">
                        <i data-lucide="search"></i>
                        <input type="text" name="search" value="{{ $search }}" placeholder="Search by name, UUID, username, or email..." class="form-control" />
                    </div>
                    <select name="filter" class="form-control susp-select" onchange="this.form.submit()">
                        <option value="all" {{ $filter === 'all' ? 'selected' : '' }}>All Servers</option>
                        <option value="expiring_soon" {{ $filter === 'expiring_soon' ? 'selected' : '' }}>Expiring Soon (7 Days)</option>
                        <option value="expired" {{ $filter === 'expired' ? 'selected' : '' }}>Expired Schedule</option>
                        <option value="suspended" {{ $filter === 'suspended' ? 'selected' : '' }}>Suspended Servers</option>
                        <option value="pending_deletion" {{ $filter === 'pending_deletion' ? 'selected' : '' }}>Auto-Suspended (Pending Deletion)</option>
                    </select>
                    @if($search || $filter !== 'all')
                        <a href="{{ route('admin.arix.suspension') }}" class="susp-btn-reset">Reset</a>
                    @endif
                </form>

                <div class="susp-toolbar-actions">
                    <form method="POST" action="{{ route('admin.arix.suspension.process-now') }}" id="processNowForm">
                        @csrf
                        <button type="submit" class="susp-btn-primary" id="btn-process-now">
                            <i data-lucide="play-circle"></i> Run Processor Now
                        </button>
                    </form>
                </div>
            </div>

            <div class="susp-table-wrapper">
                <table class="susp-table">
                    <thead>
                        <tr>
                            <th>Server</th>
                            <th>Owner</th>
                            <th>Status</th>
                            <th>Expiration Date</th>
                            <th>Retention / Deletion</th>
                            <th>Renewal URL</th>
                            <th style="text-align:right;">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        @forelse($servers as $server)
                            @php
                                $susp = $server->suspension;
                                $isSuspended = $server->isSuspended();
                                $hasDate = $susp && $susp->suspension_date;
                                $daysToSusp = $susp ? $susp->daysUntilSuspension() : null;
                                $daysToDel = $susp ? $susp->daysUntilDeletion() : null;
                                $effDeletionDays = $susp ? $susp->getEffectiveDeletionDays() : $suspension_deletion_days;
                            @endphp
                            <tr id="server-row-{{ $server->id }}">
                                <td>
                                    <div class="susp-server-cell">
                                        <a href="{{ route('admin.servers.view', $server->id) }}" class="susp-server-name">{{ $server->name }}</a>
                                        <span class="susp-server-uuid">{{ $server->uuidShort }} &bull; Node: {{ $server->node->name ?? 'Unknown' }}</span>
                                    </div>
                                </td>
                                <td>
                                    @if($server->user)
                                        <div class="susp-user-cell">
                                            <a href="{{ route('admin.users.view', $server->user->id) }}">{{ $server->user->username }}</a>
                                            <span class="susp-user-email">{{ $server->user->email }}</span>
                                        </div>
                                    @else
                                        <span class="susp-muted">No Owner</span>
                                    @endif
                                </td>
                                <td>
                                    @if($isSuspended)
                                        @if($susp && $susp->auto_suspended)
                                            <span class="susp-badge susp-badge-danger">Auto-Suspended</span>
                                        @else
                                            <span class="susp-badge susp-badge-warning">Suspended</span>
                                        @endif
                                    @elseif($hasDate && $daysToSusp !== null && $daysToSusp <= 3)
                                        <span class="susp-badge susp-badge-danger">Expires in {{ $daysToSusp }}d</span>
                                    @elseif($hasDate && $daysToSusp !== null && $daysToSusp <= 7)
                                        <span class="susp-badge susp-badge-warning">Expires in {{ $daysToSusp }}d</span>
                                    @elseif($hasDate)
                                        <span class="susp-badge susp-badge-info">Expires in {{ $daysToSusp }}d</span>
                                    @else
                                        <span class="susp-badge susp-badge-active">Active (No Expiry)</span>
                                    @endif
                                </td>
                                <td>
                                    @if($hasDate)
                                        <div class="susp-date-cell">
                                            <span class="susp-date-text">{{ $susp->suspension_date->format('Y-m-d H:i') }}</span>
                                            <span class="susp-date-rel">{{ $susp->suspension_date->diffForHumans() }}</span>
                                        </div>
                                    @else
                                        <span class="susp-muted">—</span>
                                    @endif
                                </td>
                                <td>
                                    @if($isSuspended && $daysToDel !== null)
                                        <div class="susp-deletion-cell">
                                            <span class="susp-del-text danger">Deletion in {{ $daysToDel }} day(s)</span>
                                            <span class="susp-del-sub">Grace: {{ $effDeletionDays }}d total</span>
                                        </div>
                                    @elseif($effDeletionDays > 0)
                                        <span class="susp-muted">{{ $effDeletionDays }} days after suspension</span>
                                    @else
                                        <span class="susp-muted">Deletion Disabled</span>
                                    @endif
                                </td>
                                <td>
                                    @if($susp && $susp->billing_url)
                                        <a href="{{ $susp->billing_url }}" target="_blank" rel="noopener" class="susp-link-btn" title="{{ $susp->billing_url }}">
                                            <i data-lucide="external-link"></i> Link
                                        </a>
                                    @else
                                        <span class="susp-muted">—</span>
                                    @endif
                                </td>
                                <td style="text-align:right;">
                                    <div class="susp-actions-group">
                                        {{-- Quick Extension Presets --}}
                                        <button type="button" class="susp-btn-xs" onclick="quickExtend({{ $server->id }}, 7)" title="Extend +7 days">+7d</button>
                                        <button type="button" class="susp-btn-xs" onclick="quickExtend({{ $server->id }}, 14)" title="Extend +14 days">+14d</button>
                                        <button type="button" class="susp-btn-xs" onclick="quickExtend({{ $server->id }}, 30)" title="Extend +30 days">+30d</button>

                                        {{-- Edit Modal Trigger --}}
                                        <button type="button" class="susp-btn-icon" onclick="openDateModal({{ $server->id }}, '{{ addslashes($server->name) }}', '{{ $hasDate ? $susp->suspension_date->format('Y-m-d\TH:i') : '' }}', '{{ $susp ? $susp->deletion_days : '' }}', '{{ $susp ? addslashes($susp->billing_url ?? '') : '' }}')" title="Edit Expiration">
                                            <i data-lucide="calendar"></i>
                                        </button>

                                        {{-- Clear Button --}}
                                        @if($hasDate)
                                            <button type="button" class="susp-btn-icon danger" onclick="clearServerDate({{ $server->id }})" title="Clear Expiry Date">
                                                <i data-lucide="x"></i>
                                            </button>
                                        @endif
                                    </div>
                                </td>
                            </tr>
                        @empty
                            <tr>
                                <td colspan="7" class="susp-empty-state">
                                    <i data-lucide="check-circle-2"></i>
                                    <p>No servers found matching the selected filter.</p>
                                </td>
                            </tr>
                        @endforelse
                    </tbody>
                </table>
            </div>

            <div class="susp-pagination">
                {{ $servers->links() }}
            </div>
        </div>
    </div>

    {{-- ====================================================================
         TAB 2: GLOBAL CONFIGURATION
    ==================================================================== --}}
    <div id="tab-settings" class="susp-tab-content">
        <form method="POST" action="{{ route('admin.arix.suspension.settings') }}" class="susp-settings-form">
            @csrf
            <div class="susp-grid-2">
                {{-- Card 1: Core Policy --}}
                <div class="susp-card">
                    <div class="susp-card-header">
                        <i data-lucide="shield-alert"></i>
                        <h3>Suspension & Retention Policy</h3>
                    </div>
                    <p class="susp-card-desc">Control automated background evaluation of server expiration dates and automated lifecycle operations.</p>

                    <div class="susp-form-group" style="margin-top:16px;">
                        <x-arix.switch
                            id="suspension_enabled"
                            name="suspension_enabled"
                            :value="$suspension_enabled ? 'true' : 'false'"
                            label="Enable Automated Suspension System"
                            helpText="When enabled, servers whose expiration date has elapsed will be automatically suspended by the scheduler."
                        />
                    </div>

                    <div class="input-field" style="margin-top:20px;">
                        <label for="suspension_deletion_days">Post-Suspension Retention Period (Days)</label>
                        <input
                            type="number"
                            id="suspension_deletion_days"
                            name="suspension_deletion_days"
                            value="{{ old('suspension_deletion_days', $suspension_deletion_days) }}"
                            min="0"
                            max="365"
                            class="form-control"
                            required
                        />
                        <small class="susp-help-text">Number of days after suspension before a server is permanently destroyed from Wings and database. Enter 0 to disable automated deletion.</small>
                    </div>

                    <div class="input-field" style="margin-top:20px;">
                        <label for="suspension_warning_days">Pending Deletion Warning (Days Before Deletion)</label>
                        <input
                            type="number"
                            id="suspension_warning_days"
                            name="suspension_warning_days"
                            value="{{ old('suspension_warning_days', $suspension_warning_days) }}"
                            min="0"
                            max="30"
                            class="form-control"
                            required
                        />
                        <small class="susp-help-text">Number of days before permanent deletion to trigger an urgent warning email to the server owner. Set to 0 to disable.</small>
                    </div>
                </div>

                {{-- Card 2: Notifications & Renewal --}}
                <div class="susp-card">
                    <div class="susp-card-header">
                        <i data-lucide="bell"></i>
                        <h3>Customer Notifications & Billing</h3>
                    </div>
                    <p class="susp-card-desc">Configure customer notification emails sent during suspension, warning, and deletion events.</p>

                    <div class="susp-form-group" style="margin-top:16px;">
                        <x-arix.switch
                            id="suspension_notify_user"
                            name="suspension_notify_user"
                            :value="$suspension_notify_user ? 'true' : 'false'"
                            label="Send Email Upon Server Suspension"
                            helpText="Notify the server owner via email immediately when their server is automatically suspended."
                        />
                    </div>

                    <div class="susp-form-group" style="margin-top:20px;">
                        <x-arix.switch
                            id="suspension_notify_delete"
                            name="suspension_notify_delete"
                            :value="$suspension_notify_delete ? 'true' : 'false'"
                            label="Send Email Upon Server Deletion"
                            helpText="Send a final notification to the customer when the server is permanently purged from the system."
                        />
                    </div>

                    <div class="input-field" style="margin-top:20px;">
                        <label for="suspension_default_billing_url">Default Renewal / Billing URL</label>
                        <input
                            type="url"
                            id="suspension_default_billing_url"
                            name="suspension_default_billing_url"
                            value="{{ old('suspension_default_billing_url', $suspension_default_billing_url) }}"
                            placeholder="https://billing.example.com/clientarea"
                            class="form-control"
                        />
                        <small class="susp-help-text">Fallback renewal URL included in customer notifications and client API responses when no server-specific billing URL is configured.</small>
                    </div>
                </div>
            </div>

            <div class="susp-settings-actions">
                <button type="submit" class="susp-btn-primary">
                    <i data-lucide="save"></i> Save Configuration
                </button>
            </div>
        </form>
    </div>

    {{-- ====================================================================
         TAB 3: API DOCUMENTATION & LIVE EXAMPLES
    ==================================================================== --}}
    <div id="tab-api" class="susp-tab-content">
        {{-- Panel URL Banner --}}
        <div class="susp-api-banner">
            <div class="susp-api-banner-info">
                <span class="susp-api-banner-label">Active Panel Base URL:</span>
                <code id="api-panel-url" class="susp-api-url">{{ $panelUrl }}</code>
            </div>
            <button type="button" class="susp-btn-copy" onclick="copyToClipboard('{{ $panelUrl }}', this)">
                <i data-lucide="copy"></i> Copy Panel URL
            </button>
        </div>

        <div class="susp-api-grid">
            {{-- Endpoint 1: Set Server Suspension Expiration Date --}}
            <div class="susp-api-card">
                <div class="susp-api-card-header">
                    <span class="susp-method post">POST</span>
                    <span class="susp-method patch">PATCH</span>
                    <code class="susp-endpoint">/api/application/servers/{server_id}/suspension</code>
                </div>
                <p class="susp-api-desc">Sets or extends the expiration date, retention grace period, and custom billing link for a specific server. If the date is in the future, any auto-suspended server is automatically restored and unsuspended.</p>

                <div class="susp-code-block">
                    <div class="susp-code-header">
                        <span>cURL Request Example</span>
                        <button type="button" class="susp-btn-copy-sm" onclick="copySnippet('curl-set-susp', this)">Copy</button>
                    </div>
                    <pre><code id="curl-set-susp">curl -X POST "{{ $panelUrl }}/api/application/servers/1/suspension" \
  -H "Authorization: Bearer YOUR_APPLICATION_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Accept: Application/vnd.pterodactyl.v1+json" \
  -d '{
    "suspension_date": "{{ now()->addDays(30)->toIso8601String() }}",
    "deletion_days": 7,
    "billing_url": "{{ $panelUrl }}/billing/invoice/105"
  }'</code></pre>
                </div>

                <div class="susp-code-block">
                    <div class="susp-code-header">
                        <span>Expected JSON Response (200 OK)</span>
                    </div>
                    <pre><code>{
  "object": "server_suspension",
  "attributes": {
    "id": 1,
    "server_id": 1,
    "server_uuid": "d355fc19-...",
    "server_name": "Production Minecraft",
    "suspension_date": "{{ now()->addDays(30)->toIso8601String() }}",
    "suspended_at": null,
    "is_server_suspended": false,
    "is_auto_suspended": false,
    "is_expired": false,
    "deletion_days": 7,
    "effective_deletion_days": 7,
    "scheduled_deletion_date": "{{ now()->addDays(37)->toIso8601String() }}",
    "days_until_suspension": 30,
    "days_until_deletion": 37,
    "billing_url": "{{ $panelUrl }}/billing/invoice/105",
    "created_at": "{{ now()->toIso8601String() }}",
    "updated_at": "{{ now()->toIso8601String() }}"
  }
}</code></pre>
                </div>
            </div>

            {{-- Endpoint 2: Get Server Suspension Expiration Status --}}
            <div class="susp-api-card">
                <div class="susp-api-card-header">
                    <span class="susp-method get">GET</span>
                    <code class="susp-endpoint">/api/application/servers/{server_id}/suspension</code>
                </div>
                <p class="susp-api-desc">Retrieves the full expiration schedule, current suspension state, calculated deletion dates, and billing attributes for a server.</p>

                <div class="susp-code-block">
                    <div class="susp-code-header">
                        <span>cURL Request Example</span>
                        <button type="button" class="susp-btn-copy-sm" onclick="copySnippet('curl-get-susp', this)">Copy</button>
                    </div>
                    <pre><code id="curl-get-susp">curl -X GET "{{ $panelUrl }}/api/application/servers/1/suspension" \
  -H "Authorization: Bearer YOUR_APPLICATION_API_KEY" \
  -H "Accept: Application/vnd.pterodactyl.v1+json"</code></pre>
                </div>
            </div>

            {{-- Endpoint 3: Clear Server Suspension Date --}}
            <div class="susp-api-card">
                <div class="susp-api-card-header">
                    <span class="susp-method delete">DELETE</span>
                    <code class="susp-endpoint">/api/application/servers/{server_id}/suspension</code>
                </div>
                <p class="susp-api-desc">Clears the expiration date for a server, cancels pending deletion schedules, and automatically unsuspends the server if it was auto-suspended.</p>

                <div class="susp-code-block">
                    <div class="susp-code-header">
                        <span>cURL Request Example</span>
                        <button type="button" class="susp-btn-copy-sm" onclick="copySnippet('curl-del-susp', this)">Copy</button>
                    </div>
                    <pre><code id="curl-del-susp">curl -X DELETE "{{ $panelUrl }}/api/application/servers/1/suspension" \
  -H "Authorization: Bearer YOUR_APPLICATION_API_KEY" \
  -H "Accept: Application/vnd.pterodactyl.v1+json"</code></pre>
                </div>
            </div>

            {{-- Endpoint 4: List All Server Suspensions --}}
            <div class="susp-api-card">
                <div class="susp-api-card-header">
                    <span class="susp-method get">GET</span>
                    <code class="susp-endpoint">/api/application/servers/suspensions</code>
                </div>
                <p class="susp-api-desc">Queries and paginates through all server suspension records. Supports query parameters <code>?expired=true</code>, <code>?suspended=true</code>, and <code>?search=keyword</code>.</p>

                <div class="susp-code-block">
                    <div class="susp-code-header">
                        <span>cURL Request Example</span>
                        <button type="button" class="susp-btn-copy-sm" onclick="copySnippet('curl-list-susp', this)">Copy</button>
                    </div>
                    <pre><code id="curl-list-susp">curl -X GET "{{ $panelUrl }}/api/application/servers/suspensions?expired=true" \
  -H "Authorization: Bearer YOUR_APPLICATION_API_KEY" \
  -H "Accept: Application/vnd.pterodactyl.v1+json"</code></pre>
                </div>
            </div>

            {{-- Endpoint 5: Global Settings API --}}
            <div class="susp-api-card">
                <div class="susp-api-card-header">
                    <span class="susp-method get">GET</span>
                    <span class="susp-method post">POST</span>
                    <code class="susp-endpoint">/api/application/settings/suspension</code>
                </div>
                <p class="susp-api-desc">Read and modify panel-wide auto-suspension parameters, retention days, warning days, and default renewal URLs via API.</p>

                <div class="susp-code-block">
                    <div class="susp-code-header">
                        <span>cURL Request Example (Update Settings)</span>
                        <button type="button" class="susp-btn-copy-sm" onclick="copySnippet('curl-set-settings', this)">Copy</button>
                    </div>
                    <pre><code id="curl-set-settings">curl -X POST "{{ $panelUrl }}/api/application/settings/suspension" \
  -H "Authorization: Bearer YOUR_APPLICATION_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "enabled": true,
    "deletion_days": 7,
    "warning_days": 1,
    "notify_user": true,
    "notify_delete": true,
    "default_billing_url": "{{ $panelUrl }}/billing"
  }'</code></pre>
                </div>
            </div>

            {{-- Endpoint 6: Client API (Customer Facing) --}}
            <div class="susp-api-card">
                <div class="susp-api-card-header">
                    <span class="susp-method get">GET</span>
                    <code class="susp-endpoint">/api/client/servers/{server_uuid}/suspension</code>
                </div>
                <p class="susp-api-desc">Accessible by end-users and client frontend integrations using a Client API Key. Returns countdown to suspension, days remaining until deletion, and direct renewal link.</p>

                <div class="susp-code-block">
                    <div class="susp-code-header">
                        <span>cURL Request Example</span>
                        <button type="button" class="susp-btn-copy-sm" onclick="copySnippet('curl-client-susp', this)">Copy</button>
                    </div>
                    <pre><code id="curl-client-susp">curl -X GET "{{ $panelUrl }}/api/client/servers/d355fc19/suspension" \
  -H "Authorization: Bearer YOUR_CLIENT_API_KEY" \
  -H "Accept: Application/vnd.pterodactyl.v1+json"</code></pre>
                </div>

                <div class="susp-code-block">
                    <div class="susp-code-header">
                        <span>Expected JSON Response (200 OK)</span>
                    </div>
                    <pre><code>{
  "server_id": 1,
  "server_uuid": "d355fc19-...",
  "has_expiry": true,
  "is_suspended": false,
  "is_auto_suspended": false,
  "is_expired": false,
  "suspension_date": "{{ now()->addDays(14)->toIso8601String() }}",
  "suspended_at": null,
  "days_until_suspension": 14,
  "days_until_deletion": 21,
  "scheduled_deletion_date": "{{ now()->addDays(21)->toIso8601String() }}",
  "effective_deletion_days": 7,
  "billing_url": "{{ $panelUrl }}/billing"
}</code></pre>
                </div>
            </div>
        </div>
    </div>

</div>

{{-- ====================================================================
     MODAL: EDIT SERVER EXPIRATION DATE
==================================================================== --}}
<div id="dateModal" class="susp-modal-backdrop" style="display:none;" onclick="if(event.target===this)closeDateModal()">
    <div class="susp-modal">
        <div class="susp-modal-header">
            <h3 id="modalServerTitle">Set Server Expiration Date</h3>
            <button type="button" class="susp-modal-close" onclick="closeDateModal()">&times;</button>
        </div>
        <form method="POST" action="{{ route('admin.arix.suspension.set-date') }}" id="dateModalForm">
            @csrf
            <input type="hidden" name="server_id" id="modalServerId" />

            <div class="input-field" style="margin-top:14px;">
                <label for="modalSuspensionDate">Suspension / Expiration Date & Time</label>
                <input type="datetime-local" id="modalSuspensionDate" name="suspension_date" class="form-control" />
                <small class="susp-help-text">Leave blank to clear the expiration date.</small>
            </div>

            <div style="margin-top:12px;">
                <label class="susp-label-sm">Quick Presets (From Now)</label>
                <div class="susp-preset-buttons">
                    <button type="button" class="susp-preset-btn" onclick="applyModalPreset(7)">+7 Days</button>
                    <button type="button" class="susp-preset-btn" onclick="applyModalPreset(14)">+14 Days</button>
                    <button type="button" class="susp-preset-btn" onclick="applyModalPreset(30)">+30 Days</button>
                    <button type="button" class="susp-preset-btn" onclick="applyModalPreset(60)">+60 Days</button>
                    <button type="button" class="susp-preset-btn" onclick="applyModalPreset(365)">+1 Year</button>
                </div>
            </div>

            <div class="input-field" style="margin-top:16px;">
                <label for="modalDeletionDays">Per-Server Retention Override (Days)</label>
                <input type="number" id="modalDeletionDays" name="deletion_days" min="0" max="365" class="form-control" placeholder="Default: {{ $suspension_deletion_days }}" />
                <small class="susp-help-text">Leave blank to inherit the global retention setting ({{ $suspension_deletion_days }} days). Set to 0 to prevent automated deletion.</small>
            </div>

            <div class="input-field" style="margin-top:16px;">
                <label for="modalBillingUrl">Custom Renewal / Invoice URL</label>
                <input type="url" id="modalBillingUrl" name="billing_url" class="form-control" placeholder="https://..." />
                <small class="susp-help-text">Optional direct link for the customer to renew this server.</small>
            </div>

            <div class="susp-modal-footer">
                <button type="button" class="susp-btn-secondary" onclick="closeDateModal()">Cancel</button>
                <button type="submit" class="susp-btn-primary">
                    <i data-lucide="check"></i> Save Schedule
                </button>
            </div>
        </form>
    </div>
</div>

{{-- Inline Form for Clear Server Date --}}
<form id="clearDateForm" method="POST" action="{{ route('admin.arix.suspension.clear-date') }}" style="display:none;">
    @csrf
    <input type="hidden" name="server_id" id="clearServerId" />
</form>

{{-- ====================================================================
     STYLES
==================================================================== --}}
<style>
.suspension-manager {
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding-bottom: 40px;
}
.susp-stats-row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 12px;
}
.susp-stat {
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 10px;
    padding: 16px 20px;
    display: flex;
    flex-direction: column;
    gap: 4px;
}
.susp-stat-value {
    font-size: 26px;
    font-weight: 700;
    color: #fff;
    line-height: 1.2;
}
.susp-stat-label {
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: rgba(255, 255, 255, 0.5);
}
.susp-stat-info .susp-stat-value { color: #60a5fa; }
.susp-stat-warning .susp-stat-value { color: #fbbf24; }
.susp-stat-danger .susp-stat-value { color: #f87171; }
.susp-stat-accent .susp-stat-value { color: #a78bfa; }

.susp-tabs-bar {
    display: flex;
    gap: 8px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    padding-bottom: 8px;
    margin-top: 4px;
}
.susp-tab-btn {
    background: transparent;
    border: none;
    color: rgba(255, 255, 255, 0.6);
    padding: 10px 18px;
    font-size: 14px;
    font-weight: 600;
    border-radius: 8px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    transition: all 0.2s ease;
}
.susp-tab-btn i { width: 16px; height: 16px; }
.susp-tab-btn:hover {
    color: #fff;
    background: rgba(255, 255, 255, 0.05);
}
.susp-tab-btn.active {
    color: #fff;
    background: var(--primary, #4a35cf);
}
.susp-tab-content { display: none; }
.susp-tab-content.active { display: block; }

.susp-card {
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    padding: 24px;
}
.susp-card-header {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 6px;
}
.susp-card-header i { width: 20px; height: 20px; color: var(--primary, #4a35cf); }
.susp-card-header h3 { font-size: 17px; font-weight: 600; color: #fff; margin: 0; }
.susp-card-desc { font-size: 13px; color: rgba(255, 255, 255, 0.5); margin: 0 0 16px 0; }

.susp-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
    margin-bottom: 18px;
}
.susp-filter-form {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: 1;
    max-width: 700px;
}
.susp-search-box {
    position: relative;
    flex: 1;
}
.susp-search-box i {
    position: absolute;
    left: 12px;
    top: 50%;
    transform: translateY(-50%);
    width: 16px;
    height: 16px;
    color: rgba(255, 255, 255, 0.4);
    pointer-events: none;
}
.susp-search-box input {
    padding-left: 36px !important;
    background: rgba(0, 0, 0, 0.25) !important;
}
.susp-select {
    width: 220px;
    background: rgba(0, 0, 0, 0.25) !important;
}
.susp-btn-reset {
    font-size: 13px;
    color: rgba(255, 255, 255, 0.5);
    padding: 6px 12px;
    text-decoration: underline;
}
.susp-btn-reset:hover { color: #fff; }

.susp-btn-primary {
    background: var(--primary, #4a35cf);
    color: #fff;
    border: none;
    padding: 9px 18px;
    border-radius: 8px;
    font-weight: 600;
    font-size: 13px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    transition: filter 0.2s;
}
.susp-btn-primary:hover { filter: brightness(1.15); }
.susp-btn-secondary {
    background: rgba(255, 255, 255, 0.08);
    color: #fff;
    border: 1px solid rgba(255, 255, 255, 0.15);
    padding: 9px 18px;
    border-radius: 8px;
    font-weight: 600;
    font-size: 13px;
    cursor: pointer;
}
.susp-btn-secondary:hover { background: rgba(255, 255, 255, 0.12); }

.susp-table-wrapper {
    overflow-x: auto;
    border: 1px solid rgba(255, 255, 255, 0.06);
    border-radius: 8px;
}
.susp-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
}
.susp-table th {
    background: rgba(0, 0, 0, 0.25);
    padding: 12px 16px;
    text-align: left;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.7);
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.susp-table td {
    padding: 14px 16px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.04);
    vertical-align: middle;
}
.susp-table tr:hover td {
    background: rgba(255, 255, 255, 0.02);
}

.susp-server-cell { display: flex; flex-direction: column; gap: 2px; }
.susp-server-name { color: #fff; font-weight: 600; text-decoration: none; }
.susp-server-name:hover { text-decoration: underline; }
.susp-server-uuid { font-size: 11px; color: rgba(255, 255, 255, 0.4); font-family: monospace; }

.susp-user-cell { display: flex; flex-direction: column; gap: 2px; }
.susp-user-cell a { color: rgba(255, 255, 255, 0.9); font-weight: 500; text-decoration: none; }
.susp-user-cell a:hover { text-decoration: underline; }
.susp-user-email { font-size: 11px; color: rgba(255, 255, 255, 0.4); }

.susp-badge {
    display: inline-block;
    padding: 4px 10px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.03em;
}
.susp-badge-active { background: rgba(34, 197, 94, 0.15); color: #4ade80; border: 1px solid rgba(34, 197, 94, 0.25); }
.susp-badge-info { background: rgba(59, 130, 246, 0.15); color: #60a5fa; border: 1px solid rgba(59, 130, 246, 0.25); }
.susp-badge-warning { background: rgba(245, 158, 11, 0.15); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.25); }
.susp-badge-danger { background: rgba(239, 68, 68, 0.15); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.25); }

.susp-date-cell { display: flex; flex-direction: column; gap: 2px; }
.susp-date-text { color: #fff; font-weight: 500; font-family: monospace; }
.susp-date-rel { font-size: 11px; color: rgba(255, 255, 255, 0.45); }

.susp-deletion-cell { display: flex; flex-direction: column; gap: 2px; }
.susp-del-text.danger { color: #f87171; font-weight: 600; }
.susp-del-sub { font-size: 11px; color: rgba(255, 255, 255, 0.45); }

.susp-muted { color: rgba(255, 255, 255, 0.35); font-style: italic; }
.susp-link-btn {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.12);
    color: #fff;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 11px;
    text-decoration: none;
}
.susp-link-btn:hover { background: rgba(255, 255, 255, 0.1); }
.susp-link-btn i { width: 12px; height: 12px; }

.susp-actions-group {
    display: inline-flex;
    align-items: center;
    gap: 6px;
}
.susp-btn-xs {
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.15);
    color: #fff;
    padding: 4px 8px;
    font-size: 11px;
    font-weight: 600;
    border-radius: 4px;
    cursor: pointer;
    transition: background 0.15s;
}
.susp-btn-xs:hover { background: var(--primary, #4a35cf); border-color: var(--primary, #4a35cf); }

.susp-btn-icon {
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.15);
    color: #fff;
    padding: 6px;
    border-radius: 6px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
}
.susp-btn-icon:hover { background: rgba(255, 255, 255, 0.15); }
.susp-btn-icon i { width: 14px; height: 14px; }
.susp-btn-icon.danger:hover { background: #dc2626; border-color: #dc2626; }

.susp-empty-state {
    text-align: center;
    padding: 48px 16px !important;
    color: rgba(255, 255, 255, 0.4);
}
.susp-empty-state i { width: 32px; height: 32px; margin-bottom: 8px; stroke-width: 1.5; }

.susp-pagination { margin-top: 16px; }

/* Grid 2 */
.susp-grid-2 {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(380px, 1fr));
    gap: 16px;
}
.susp-help-text {
    display: block;
    color: rgba(255, 255, 255, 0.45);
    font-size: 12px;
    margin-top: 4px;
}
.susp-settings-actions {
    margin-top: 20px;
    display: flex;
    justify-content: flex-end;
}

/* API Docs Section */
.susp-api-banner {
    background: rgba(0, 0, 0, 0.35);
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 10px;
    padding: 16px 20px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
    margin-bottom: 20px;
}
.susp-api-banner-info {
    display: flex;
    align-items: center;
    gap: 12px;
}
.susp-api-banner-label {
    font-size: 13px;
    color: rgba(255, 255, 255, 0.6);
    font-weight: 500;
}
.susp-api-url {
    background: rgba(255, 255, 255, 0.08);
    color: #4ade80;
    padding: 6px 12px;
    border-radius: 6px;
    font-size: 14px;
    font-family: monospace;
    font-weight: 600;
}
.susp-btn-copy {
    background: rgba(255, 255, 255, 0.1);
    border: 1px solid rgba(255, 255, 255, 0.2);
    color: #fff;
    padding: 6px 14px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 6px;
}
.susp-btn-copy:hover { background: rgba(255, 255, 255, 0.16); }
.susp-btn-copy i { width: 14px; height: 14px; }

.susp-api-grid {
    display: flex;
    flex-direction: column;
    gap: 20px;
}
.susp-api-card {
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 10px;
    padding: 20px;
}
.susp-api-card-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
    flex-wrap: wrap;
}
.susp-method {
    font-size: 11px;
    font-weight: 700;
    padding: 3px 8px;
    border-radius: 4px;
    letter-spacing: 0.04em;
    font-family: monospace;
}
.susp-method.get { background: rgba(34, 197, 94, 0.2); color: #4ade80; }
.susp-method.post { background: rgba(59, 130, 246, 0.2); color: #60a5fa; }
.susp-method.patch { background: rgba(245, 158, 11, 0.2); color: #fbbf24; }
.susp-method.delete { background: rgba(239, 68, 68, 0.2); color: #f87171; }
.susp-endpoint {
    font-size: 14px;
    color: #fff;
    font-family: monospace;
    font-weight: 600;
}
.susp-api-desc {
    font-size: 13px;
    color: rgba(255, 255, 255, 0.6);
    margin: 0 0 14px 0;
    line-height: 1.5;
}
.susp-code-block {
    background: rgba(0, 0, 0, 0.35);
    border: 1px solid rgba(255, 255, 255, 0.06);
    border-radius: 8px;
    overflow: hidden;
    margin-top: 10px;
}
.susp-code-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 14px;
    background: rgba(0, 0, 0, 0.2);
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    font-size: 11px;
    color: rgba(255, 255, 255, 0.5);
    font-weight: 600;
}
.susp-btn-copy-sm {
    background: rgba(255, 255, 255, 0.08);
    border: none;
    color: #fff;
    padding: 2px 8px;
    border-radius: 4px;
    font-size: 11px;
    cursor: pointer;
}
.susp-btn-copy-sm:hover { background: rgba(255, 255, 255, 0.16); }
.susp-code-block pre {
    margin: 0;
    padding: 14px;
    overflow-x: auto;
}
.susp-code-block code {
    font-family: monospace;
    font-size: 12px;
    color: #d1d5db;
    line-height: 1.6;
}

/* Modal */
.susp-modal-backdrop {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.7);
    backdrop-filter: blur(4px);
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
}
.susp-modal {
    background: #141424;
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 12px;
    width: 100%;
    max-width: 520px;
    padding: 24px;
    box-shadow: 0 20px 40px rgba(0,0,0,0.5);
}
.susp-modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    padding-bottom: 14px;
}
.susp-modal-header h3 {
    font-size: 17px;
    color: #fff;
    margin: 0;
    font-weight: 600;
}
.susp-modal-close {
    background: transparent;
    border: none;
    color: rgba(255, 255, 255, 0.5);
    font-size: 24px;
    cursor: pointer;
    line-height: 1;
}
.susp-modal-close:hover { color: #fff; }

.susp-label-sm {
    display: block;
    font-size: 12px;
    color: rgba(255, 255, 255, 0.7);
    margin-bottom: 6px;
    font-weight: 500;
}
.susp-preset-buttons {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
}
.susp-preset-btn {
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.12);
    color: #fff;
    padding: 5px 10px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
}
.susp-preset-btn:hover {
    background: var(--primary, #4a35cf);
    border-color: var(--primary, #4a35cf);
}
.susp-modal-footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
    margin-top: 24px;
    padding-top: 16px;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
}
</style>

{{-- ====================================================================
     JAVASCRIPT LOGIC
==================================================================== --}}
<script>
function switchTab(tabId) {
    document.querySelectorAll('.susp-tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.susp-tab-content').forEach(content => content.classList.remove('active'));

    const activeBtn = Array.from(document.querySelectorAll('.susp-tab-btn')).find(b => b.getAttribute('onclick').includes(tabId));
    if (activeBtn) activeBtn.classList.add('active');

    const targetContent = document.getElementById(tabId);
    if (targetContent) targetContent.classList.add('active');

    if (window.lucide) {
        window.lucide.createIcons();
    }
}

function openDateModal(serverId, serverName, currentDate, deletionDays, billingUrl) {
    document.getElementById('modalServerId').value = serverId;
    document.getElementById('modalServerTitle').innerText = 'Set Expiration: ' + serverName;
    document.getElementById('modalSuspensionDate').value = currentDate || '';
    document.getElementById('modalDeletionDays').value = deletionDays || '';
    document.getElementById('modalBillingUrl').value = billingUrl || '';
    document.getElementById('dateModal').style.display = 'flex';
}

function closeDateModal() {
    document.getElementById('dateModal').style.display = 'none';
}

function applyModalPreset(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    // Format YYYY-MM-DDTHH:mm
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    document.getElementById('modalSuspensionDate').value = `${year}-${month}-${day}T${hours}:${minutes}`;
}

function quickExtend(serverId, days) {
    const btn = event.currentTarget;
    const origText = btn.innerText;
    btn.innerText = '...';
    btn.disabled = true;

    fetch('{{ route('admin.arix.suspension.set-date') }}', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'X-CSRF-TOKEN': '{{ csrf_token() }}'
        },
        body: JSON.stringify({
            server_id: serverId,
            preset_days: days
        })
    })
    .then(r => r.json())
    .then(data => {
        btn.innerText = origText;
        btn.disabled = false;
        if (data.success) {
            window.location.reload();
        } else {
            alert(data.message || 'Operation failed.');
        }
    })
    .catch(err => {
        btn.innerText = origText;
        btn.disabled = false;
        alert('Request failed: ' + err.message);
    });
}

function clearServerDate(serverId) {
    if (!confirm('Are you sure you want to clear the expiration date and remove the suspension schedule for this server?')) {
        return;
    }
    document.getElementById('clearServerId').value = serverId;
    document.getElementById('clearDateForm').submit();
}

function copyToClipboard(text, btnElement) {
    navigator.clipboard.writeText(text).then(() => {
        const origHtml = btnElement.innerHTML;
        btnElement.innerHTML = '<i data-lucide="check"></i> Copied!';
        if (window.lucide) window.lucide.createIcons();
        setTimeout(() => {
            btnElement.innerHTML = origHtml;
            if (window.lucide) window.lucide.createIcons();
        }, 2000);
    });
}

function copySnippet(elementId, btnElement) {
    const code = document.getElementById(elementId).innerText;
    navigator.clipboard.writeText(code).then(() => {
        const origText = btnElement.innerText;
        btnElement.innerText = 'Copied!';
        setTimeout(() => {
            btnElement.innerText = origText;
        }, 2000);
    });
}
</script>
@endsection
