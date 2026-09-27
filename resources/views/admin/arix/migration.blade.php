@extends('layouts.arix', ['navbar' => 'migration', 'sideEditor' => false])

@section('title')
    Server Migration Manager
@endsection

@section('content')
<div class="migration-manager">

    {{-- ====================================================================
         HEADER
    ==================================================================== --}}
    <div class="content-box content-box-wide" style="margin-bottom:0; border-radius:12px 12px 0 0;">
        <div class="header" style="margin-bottom:0;">
            <p>⚡ Server Migration Manager</p>
            <span class="description-text">
                Safely migrate servers from one Pterodactyl panel to another. Migrations run one at a time, with full
                SHA256 checksum verification and automatic rollback protection.
            </span>
        </div>
    </div>

    {{-- ====================================================================
         STATS BAR
    ==================================================================== --}}
    <div class="mig-stats-row">
        <div class="mig-stat">
            <span class="mig-stat-value" id="stat-total">{{ $stats['total'] }}</span>
            <span class="mig-stat-label">Total Jobs</span>
        </div>
        <div class="mig-stat mig-stat-success">
            <span class="mig-stat-value" id="stat-completed">{{ $stats['completed'] }}</span>
            <span class="mig-stat-label">Completed</span>
        </div>
        <div class="mig-stat mig-stat-running">
            <span class="mig-stat-value" id="stat-running">{{ $stats['running'] }}</span>
            <span class="mig-stat-label">Running</span>
        </div>
        <div class="mig-stat mig-stat-queued">
            <span class="mig-stat-value" id="stat-queued">{{ $stats['queued'] }}</span>
            <span class="mig-stat-label">Queued</span>
        </div>
        <div class="mig-stat mig-stat-fail">
            <span class="mig-stat-value" id="stat-failed">{{ $stats['failed'] }}</span>
            <span class="mig-stat-label">Failed</span>
        </div>
    </div>

    <div class="mig-grid">

        {{-- ================================================================
             LEFT COLUMN — Profiles + Server Selection + Queue
        ================================================================ --}}
        <div class="mig-left">

            {{-- ----------------------------------------------------------------
                 STEP 1: Panel Connection Profile
            ---------------------------------------------------------------- --}}
            <div class="mig-card" id="card-profiles">
                <div class="mig-card-header">
                    <span class="mig-step-badge">1</span>
                    <h3>Panel Connection Profile</h3>
                </div>
                <p class="mig-card-desc">Enter the source and destination panel URLs and Application API Keys. These are saved encrypted and reused for future migrations.</p>

                @if(count($profiles) > 0)
                    <div style="margin-bottom:16px;">
                        <label class="mig-label">Select a saved profile</label>
                        <select id="profileSelect" class="form-control mig-select" onchange="onProfileChange(this.value)">
                            <option value="">— New connection —</option>
                            @foreach($profiles as $profile)
                                <option value="{{ $profile->id }}" data-name="{{ $profile->name }}">{{ $profile->name }}</option>
                            @endforeach
                        </select>
                    </div>
                    <hr class="mig-divider"/>
                @endif

                <form id="profileForm">
                    @csrf
                    <div class="mig-input-row">
                        <div class="mig-input-group">
                            <label class="mig-label">Profile Name</label>
                            <input type="text" id="profileName" name="name" class="form-control" placeholder="e.g. Node1 → Node2" required>
                        </div>
                    </div>
                    <div class="mig-panel-grid">
                        <div class="mig-panel-col">
                            <div class="mig-panel-label source">SOURCE PANEL</div>
                            <div class="mig-input-group">
                                <label class="mig-label">Panel URL</label>
                                <input type="url" id="sourceUrl" name="source_url" class="form-control" placeholder="https://panel-a.example.com" required>
                            </div>
                            <div class="mig-input-group" style="margin-top:10px;">
                                <label class="mig-label">Application API Key</label>
                                <input type="password" id="sourceKey" name="source_api_key" class="form-control" placeholder="ptla_..." required>
                            </div>
                            <button type="button" class="mig-btn-test" onclick="testConnection('source')">
                                <i data-lucide="plug-2"></i> Test Connection
                            </button>
                            <div id="source-conn-result" class="mig-conn-result"></div>
                        </div>
                        <div class="mig-panel-arrow"><i data-lucide="arrow-right-circle"></i></div>
                        <div class="mig-panel-col">
                            <div class="mig-panel-label dest">DESTINATION PANEL</div>
                            <div class="mig-input-group">
                                <label class="mig-label">Panel URL</label>
                                <input type="url" id="destUrl" name="dest_url" class="form-control" placeholder="https://panel-b.example.com" required>
                            </div>
                            <div class="mig-input-group" style="margin-top:10px;">
                                <label class="mig-label">Application API Key</label>
                                <input type="password" id="destKey" name="dest_api_key" class="form-control" placeholder="ptla_..." required>
                            </div>
                            <button type="button" class="mig-btn-test" onclick="testConnection('dest')">
                                <i data-lucide="plug-2"></i> Test Connection
                            </button>
                            <div id="dest-conn-result" class="mig-conn-result"></div>
                        </div>
                    </div>

                    <div class="mig-action-row" style="margin-top:16px;">
                        <button type="button" class="mig-btn mig-btn-primary" onclick="saveProfile()">
                            <i data-lucide="save"></i> Save Profile
                        </button>
                        <button type="button" class="mig-btn mig-btn-secondary" onclick="loadServers()">
                            <i data-lucide="server"></i> Load Servers
                        </button>
                        @if(count($profiles) > 0)
                            <button type="button" class="mig-btn mig-btn-danger" onclick="deleteCurrentProfile()" id="btnDeleteProfile" style="display:none;">
                                <i data-lucide="trash-2"></i> Delete Profile
                            </button>
                        @endif
                    </div>
                </form>
            </div>

            {{-- ----------------------------------------------------------------
                 STEP 2: Server Selection
            ---------------------------------------------------------------- --}}
            <div class="mig-card" id="card-servers">
                <div class="mig-card-header">
                    <span class="mig-step-badge">2</span>
                    <h3>Select Servers to Migrate</h3>
                </div>

                <div id="serverListState" class="mig-empty-state">
                    <i data-lucide="server-off"></i>
                    <p>Click <strong>Load Servers</strong> above to fetch the list from the source panel.</p>
                </div>

                <div id="serverListWrapper" style="display:none;">
                    <div class="mig-search-row">
                        <input type="text" id="serverSearch" class="form-control" placeholder="🔍 Filter servers…" oninput="filterServers()">
                        <button class="mig-btn mig-btn-sm" onclick="selectAllServers()">Select All</button>
                        <button class="mig-btn mig-btn-sm mig-btn-ghost" onclick="deselectAllServers()">Deselect All</button>
                    </div>
                    <div id="serverList" class="mig-server-list"></div>
                    <div id="selectedCount" class="mig-selected-count">0 servers selected</div>
                </div>
            </div>

            {{-- ----------------------------------------------------------------
                 STEP 3: Pre-flight Checks + Queue
            ---------------------------------------------------------------- --}}
            <div class="mig-card" id="card-queue">
                <div class="mig-card-header">
                    <span class="mig-step-badge">3</span>
                    <h3>Pre-flight Validation & Queue</h3>
                </div>
                <p class="mig-card-desc">
                    Run validation checks on all selected servers before queuing. Migrations run <strong>one at a time</strong> — never simultaneously.
                </p>

                <div class="mig-warning-box">
                    <i data-lucide="shield-alert"></i>
                    <span><strong>Safety guarantee:</strong> Source server data is <em>never deleted automatically</em>. The source server is only suspended after successful file transfer and checksum verification. You can always restore from the original panel.</span>
                </div>

                <div class="mig-action-row">
                    <button type="button" class="mig-btn mig-btn-secondary" onclick="runPreflight()">
                        <i data-lucide="shield-check"></i> Run Pre-flight Checks
                    </button>
                    <button type="button" class="mig-btn mig-btn-primary" id="btnQueue" onclick="queueMigrations()" disabled>
                        <i data-lucide="send"></i> Queue Migration(s)
                    </button>
                </div>

                <div id="preflightResults" style="margin-top:16px; display:none;"></div>
            </div>

        </div>

        {{-- ================================================================
             RIGHT COLUMN — Active Job + History
        ================================================================ --}}
        <div class="mig-right">

            {{-- Active Job Monitor --}}
            <div class="mig-card mig-card-monitor" id="card-monitor">
                <div class="mig-card-header">
                    <i data-lucide="activity"></i>
                    <h3>Live Migration Monitor</h3>
                    @if($activeJob)
                        <span class="mig-badge mig-badge-running pulse">● RUNNING</span>
                    @else
                        <span class="mig-badge mig-badge-idle">IDLE</span>
                    @endif
                </div>

                @if($activeJob)
                    <div class="mig-active-job" id="activeJobBlock" data-job-id="{{ $activeJob->id }}">
                        <div class="mig-job-meta" style="align-items:center;">
                            <span><strong>Server:</strong> {{ $activeJob->source_server_name ?? '#'.$activeJob->source_server_id }}</span>
                            <span><strong>Stage:</strong> <span id="activeStage" class="mig-stage-pill">{{ $activeJob->current_stage ?? 'starting' }}</span></span>
                            <span><strong>Started:</strong> {{ $activeJob->started_at?->diffForHumans() }}</span>
                            <button class="mig-btn mig-btn-sm mig-btn-danger" style="margin-left:auto;" onclick="cancelJob({{ $activeJob->id }})">
                                <i data-lucide="x"></i> Cancel Migration
                            </button>
                        </div>
                        <div class="mig-stage-timeline" id="stageTimeline">
                            @php
                                $stages = ['validate','create_user','create_server','stop_source','create_archive','transfer_files','extract','verify','start_dest','mark_migrated','done'];
                                $currentIdx = array_search($activeJob->current_stage, $stages);
                            @endphp
                            @foreach($stages as $i => $s)
                                <div class="mig-stage {{ $i < $currentIdx ? 'done' : ($i === $currentIdx ? 'active' : '') }}">
                                    <div class="mig-stage-dot"></div>
                                    <span>{{ str_replace('_', ' ', $s) }}</span>
                                </div>
                            @endforeach
                        </div>
                    </div>
                @else
                    <div class="mig-empty-state mig-empty-sm">
                        <i data-lucide="check-circle-2" style="color:var(--mig-success)"></i>
                        <p>No active migration. Queue is idle.</p>
                    </div>
                @endif

                {{-- Log Terminal --}}
                <div class="mig-log-terminal" id="logTerminal">
                    <div class="mig-log-header">
                        <span><i data-lucide="terminal"></i> Live Log</span>
                        <button class="mig-log-clear" onclick="clearLog()">Clear</button>
                    </div>
                    <div class="mig-log-body" id="logBody">
                        @if($activeJob)
                            @foreach($activeJob->logs as $log)
                                <div class="mig-log-line mig-log-{{ $log->level }}">
                                    <span class="mig-log-time">{{ $log->created_at->format('H:i:s') }}</span>
                                    <span class="mig-log-badge">{{ strtoupper($log->level) }}</span>
                                    <span class="mig-log-msg">{{ $log->message }}</span>
                                </div>
                            @endforeach
                        @else
                            <div class="mig-log-placeholder">Waiting for migration to start…</div>
                        @endif
                    </div>
                </div>
            </div>

            {{-- History Table --}}
            <div class="mig-card" id="card-history">
                <div class="mig-card-header">
                    <i data-lucide="history"></i>
                    <h3>Migration History</h3>
                </div>

                @if($jobs->isEmpty())
                    <div class="mig-empty-state mig-empty-sm">
                        <p>No migrations have been run yet.</p>
                    </div>
                @else
                    <div class="mig-table-wrap">
                        <table class="mig-table">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Server</th>
                                    <th>Profile</th>
                                    <th>Status</th>
                                    <th>Checksum</th>
                                    <th>Created</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                @foreach($jobs as $job)
                                    <tr id="job-row-{{ $job->id }}">
                                        <td>#{{ $job->id }}</td>
                                        <td title="{{ $job->source_server_uuid }}">{{ $job->source_server_name ?? 'Server #'.$job->source_server_id }}</td>
                                        <td>{{ $job->profile->name ?? '—' }}</td>
                                        <td>
                                            <span class="mig-badge mig-badge-{{ $job->status }}">
                                                {{ $job->status }}
                                            </span>
                                            @if($job->current_stage && !$job->isCompleted())
                                                <small class="mig-stage-small">{{ $job->current_stage }}</small>
                                            @endif
                                        </td>
                                        <td>
                                            @if($job->source_checksum)
                                                @if($job->checksumMatch())
                                                    <span style="color:var(--mig-success);" title="SHA256 matched">✓ Match</span>
                                                @else
                                                    <span style="color:var(--mig-danger);" title="SHA256 mismatch!">✗ Mismatch</span>
                                                @endif
                                            @else
                                                <span style="opacity:0.4;">—</span>
                                            @endif
                                        </td>
                                        <td>{{ $job->created_at->diffForHumans() }}</td>
                                        <td class="mig-actions">
                                            <button class="mig-btn mig-btn-sm" title="View live logs" onclick="viewJobLogs({{ $job->id }})">
                                                <i data-lucide="terminal"></i>
                                            </button>
                                            @if($job->isFailed() || $job->status === 'cancelled')
                                                <button class="mig-btn mig-btn-sm mig-btn-warning" title="Retry migration" onclick="retryJob({{ $job->id }})">
                                                    <i data-lucide="rotate-ccw"></i>
                                                </button>
                                            @endif
                                            @if($job->status === 'queued' || $job->status === 'running')
                                                <button class="mig-btn mig-btn-sm mig-btn-danger" title="Cancel migration" onclick="cancelJob({{ $job->id }})">
                                                    <i data-lucide="x"></i>
                                                </button>
                                            @endif
                                            @if($job->error_message)
                                                <button class="mig-btn mig-btn-sm mig-btn-ghost" title="{{ $job->error_message }}" onclick="alert('{{ addslashes($job->error_message) }}')">
                                                    <i data-lucide="alert-circle"></i>
                                                </button>
                                            @endif
                                        </td>
                                    </tr>
                                @endforeach
                            </tbody>
                        </table>
                    </div>
                @endif
            </div>

        </div>
    </div>
</div>

{{-- ====================================================================
     LOG VIEWER MODAL
==================================================================== --}}
<div class="mig-modal-overlay" id="logModal" style="display:none;">
    <div class="mig-modal">
        <div class="mig-modal-header">
            <h3><i data-lucide="terminal"></i> Migration Log — Job #<span id="modalJobId"></span></h3>
            <button onclick="closeLogModal()"><i data-lucide="x"></i></button>
        </div>
        <div class="mig-log-body mig-log-body-modal" id="modalLogBody"></div>
    </div>
</div>

{{-- ====================================================================
     STYLES
==================================================================== --}}
<style>
:root {
    --mig-primary: #6c5ce7;
    --mig-primary-glow: rgba(108,92,231,0.18);
    --mig-success: #00b894;
    --mig-danger: #ff6b6b;
    --mig-warning: #fdcb6e;
    --mig-running: #0984e3;
    --mig-bg-card: rgba(255,255,255,0.035);
    --mig-border: rgba(255,255,255,0.09);
    --mig-text: rgba(255,255,255,0.88);
    --mig-text-muted: rgba(255,255,255,0.45);
    --mig-radius: 10px;
    --mig-terminal-bg: #0d1117;
    --mig-log-height: 280px;
}

/* ---- Layout ---- */
.migration-manager { padding: 0 0 40px; }

.mig-stats-row {
    display: flex;
    gap: 12px;
    padding: 18px 0;
    border-bottom: 1px solid var(--mig-border);
    margin-bottom: 20px;
}
.mig-stat {
    flex: 1;
    background: var(--mig-bg-card);
    border: 1px solid var(--mig-border);
    border-radius: var(--mig-radius);
    padding: 16px;
    text-align: center;
    transition: border-color .2s;
}
.mig-stat:hover { border-color: var(--mig-primary); }
.mig-stat-value { display: block; font-size: 28px; font-weight: 700; color: var(--mig-text); }
.mig-stat-label { font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: var(--mig-text-muted); }
.mig-stat-success .mig-stat-value { color: var(--mig-success); }
.mig-stat-running .mig-stat-value { color: var(--mig-running); }
.mig-stat-queued .mig-stat-value { color: var(--mig-warning); }
.mig-stat-fail .mig-stat-value { color: var(--mig-danger); }

.mig-grid {
    display: grid;
    grid-template-columns: 1fr 1.1fr;
    gap: 20px;
    align-items: start;
}

/* ---- Cards ---- */
.mig-card {
    background: var(--mig-bg-card);
    border: 1px solid var(--mig-border);
    border-radius: var(--mig-radius);
    padding: 22px;
    margin-bottom: 16px;
    transition: border-color .2s;
}
.mig-card:hover { border-color: rgba(108,92,231,0.3); }
.mig-card-monitor { border-left: 3px solid var(--mig-running); }

.mig-card-header {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 14px;
}
.mig-card-header h3 {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
    color: var(--mig-text);
    flex: 1;
}
.mig-card-header > [data-lucide] { width: 18px; height: 18px; color: var(--mig-primary); }

.mig-step-badge {
    background: var(--mig-primary);
    color: #fff;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 11px;
    font-weight: 700;
    flex-shrink: 0;
}

.mig-card-desc {
    color: var(--mig-text-muted);
    font-size: 12.5px;
    line-height: 1.6;
    margin-bottom: 16px;
}

/* ---- Panels ---- */
.mig-panel-grid {
    display: grid;
    grid-template-columns: 1fr 32px 1fr;
    gap: 12px;
    align-items: start;
    margin-top: 14px;
}
.mig-panel-col {}
.mig-panel-arrow {
    display: flex;
    align-items: center;
    justify-content: center;
    padding-top: 38px;
    color: var(--mig-text-muted);
}
.mig-panel-arrow [data-lucide] { width: 22px; height: 22px; }
.mig-panel-label {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 2px;
    text-transform: uppercase;
    margin-bottom: 8px;
    padding: 3px 8px;
    border-radius: 4px;
    display: inline-block;
}
.mig-panel-label.source { background: rgba(108,92,231,0.18); color: #a29bfe; }
.mig-panel-label.dest { background: rgba(0,184,148,0.15); color: #55efc4; }

/* ---- Inputs ---- */
.mig-input-group { margin-bottom: 0; }
.mig-label { font-size: 11px; font-weight: 600; color: var(--mig-text-muted); letter-spacing: 0.5px; display: block; margin-bottom: 5px; }
.mig-input-row { margin-bottom: 14px; }
.mig-select { width: 100%; background: rgba(255,255,255,0.05); }
.mig-divider { border-color: var(--mig-border); margin: 14px 0; }

/* ---- Buttons ---- */
.mig-action-row { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 12px; }
.mig-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 16px;
    border-radius: 7px;
    font-size: 12.5px;
    font-weight: 600;
    border: 1px solid transparent;
    cursor: pointer;
    transition: all .2s;
    text-decoration: none;
}
.mig-btn [data-lucide] { width: 14px; height: 14px; }
.mig-btn-primary { background: var(--mig-primary); color: #fff; }
.mig-btn-primary:hover:not(:disabled) { background: #7c6ef0; transform: translateY(-1px); }
.mig-btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
.mig-btn-secondary { background: rgba(255,255,255,0.06); color: var(--mig-text); border-color: var(--mig-border); }
.mig-btn-secondary:hover { background: rgba(255,255,255,0.1); }
.mig-btn-danger { background: rgba(255,107,107,0.15); color: var(--mig-danger); border-color: rgba(255,107,107,0.3); }
.mig-btn-danger:hover { background: rgba(255,107,107,0.25); }
.mig-btn-warning { background: rgba(253,203,110,0.15); color: var(--mig-warning); border-color: rgba(253,203,110,0.3); }
.mig-btn-warning:hover { background: rgba(253,203,110,0.25); }
.mig-btn-ghost { background: transparent; color: var(--mig-text-muted); border-color: var(--mig-border); }
.mig-btn-ghost:hover { background: rgba(255,255,255,0.05); }
.mig-btn-sm { padding: 5px 10px; font-size: 11px; }
.mig-btn-test {
    margin-top: 8px;
    background: none;
    border: 1px solid var(--mig-border);
    color: var(--mig-text-muted);
    font-size: 11px;
    padding: 5px 10px;
    border-radius: 6px;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 5px;
    transition: all .2s;
}
.mig-btn-test [data-lucide] { width: 12px; height: 12px; }
.mig-btn-test:hover { border-color: var(--mig-primary); color: #fff; }

/* ---- Connection Result ---- */
.mig-conn-result {
    margin-top: 6px;
    font-size: 11.5px;
    min-height: 18px;
}
.mig-conn-ok { color: var(--mig-success); }
.mig-conn-err { color: var(--mig-danger); }

/* ---- Server List ---- */
.mig-search-row { display: flex; gap: 8px; margin-bottom: 12px; align-items: center; }
.mig-search-row .form-control { flex: 1; }
.mig-server-list { max-height: 340px; overflow-y: auto; }
.mig-server-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 14px;
    border: 1px solid var(--mig-border);
    border-radius: 8px;
    margin-bottom: 6px;
    cursor: pointer;
    transition: all .15s;
}
.mig-server-item:hover { border-color: var(--mig-primary); background: var(--mig-primary-glow); }
.mig-server-item.selected { border-color: var(--mig-primary); background: var(--mig-primary-glow); }
.mig-server-item input[type="checkbox"] { accent-color: var(--mig-primary); width: 15px; height: 15px; }
.mig-server-info { flex: 1; }
.mig-server-name { font-size: 13px; font-weight: 600; color: var(--mig-text); }
.mig-server-meta { font-size: 11px; color: var(--mig-text-muted); display: flex; gap: 10px; margin-top: 2px; }
.mig-server-badge { padding: 1px 6px; border-radius: 4px; background: rgba(108,92,231,0.15); color: #a29bfe; font-size: 10px; font-weight: 600; }
.mig-selected-count { text-align: right; font-size: 11.5px; color: var(--mig-primary); font-weight: 600; margin-top: 8px; }

/* ---- Warning Box ---- */
.mig-warning-box {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 12px 14px;
    background: rgba(253,203,110,0.08);
    border: 1px solid rgba(253,203,110,0.2);
    border-radius: 8px;
    font-size: 12px;
    color: rgba(255,255,255,0.75);
    margin-bottom: 14px;
}
.mig-warning-box [data-lucide] { width: 16px; height: 16px; color: var(--mig-warning); flex-shrink: 0; margin-top: 1px; }

/* ---- Pre-flight Results ---- */
.mig-preflight-server {
    border: 1px solid var(--mig-border);
    border-radius: 8px;
    overflow: hidden;
    margin-bottom: 10px;
}
.mig-preflight-server-header {
    padding: 10px 14px;
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 600;
    font-size: 13px;
    cursor: pointer;
    background: rgba(255,255,255,0.03);
}
.mig-preflight-server-header.pass { border-left: 3px solid var(--mig-success); }
.mig-preflight-server-header.fail { border-left: 3px solid var(--mig-danger); }
.mig-preflight-checks { padding: 10px 14px; display: flex; flex-direction: column; gap: 6px; }
.mig-check-row { display: flex; align-items: center; gap: 8px; font-size: 12px; }
.mig-check-icon { width: 14px; height: 14px; flex-shrink: 0; }
.mig-check-pass .mig-check-icon { color: var(--mig-success); }
.mig-check-fail .mig-check-icon { color: var(--mig-danger); }
.mig-check-warning .mig-check-icon { color: var(--mig-warning); }
.mig-check-info .mig-check-icon { color: var(--mig-running); }
.mig-check-label { flex: 1; color: var(--mig-text-muted); }
.mig-check-detail { font-weight: 500; color: var(--mig-text); }

/* ---- Stage Timeline ---- */
.mig-active-job { margin-bottom: 14px; }
.mig-job-meta { display: flex; flex-wrap: wrap; gap: 14px; font-size: 12px; color: var(--mig-text-muted); margin-bottom: 12px; }
.mig-job-meta strong { color: var(--mig-text); }
.mig-stage-pill { background: rgba(9,132,227,0.2); color: #74b9ff; padding: 2px 8px; border-radius: 20px; font-size: 11px; font-weight: 600; }

.mig-stage-timeline { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 16px; }
.mig-stage {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 11px;
    color: var(--mig-text-muted);
    padding: 4px 10px;
    border-radius: 20px;
    border: 1px solid var(--mig-border);
    transition: all .2s;
}
.mig-stage.done { border-color: var(--mig-success); color: var(--mig-success); background: rgba(0,184,148,0.08); }
.mig-stage.active { border-color: var(--mig-running); color: #74b9ff; background: rgba(9,132,227,0.12); animation: stagePulse 1.5s ease-in-out infinite; }
.mig-stage-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
@keyframes stagePulse { 0%,100%{opacity:1;} 50%{opacity:0.5;} }

/* ---- Log Terminal ---- */
.mig-log-terminal { border: 1px solid rgba(255,255,255,0.07); border-radius: 8px; overflow: hidden; }
.mig-log-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 12px;
    background: rgba(0,0,0,0.3);
    font-size: 11px;
    color: var(--mig-text-muted);
    border-bottom: 1px solid rgba(255,255,255,0.05);
}
.mig-log-header [data-lucide] { width: 12px; height: 12px; margin-right: 4px; }
.mig-log-clear { background: none; border: none; color: var(--mig-text-muted); font-size: 10px; cursor: pointer; }
.mig-log-clear:hover { color: var(--mig-text); }
.mig-log-body {
    height: var(--mig-log-height);
    overflow-y: auto;
    background: var(--mig-terminal-bg);
    padding: 10px;
    font-family: 'Fira Code', 'Courier New', monospace;
    font-size: 11.5px;
    scroll-behavior: smooth;
}
.mig-log-body-modal { height: 500px; }
.mig-log-line { display: flex; gap: 8px; margin-bottom: 3px; align-items: flex-start; }
.mig-log-time { color: rgba(255,255,255,0.3); flex-shrink: 0; font-size: 10.5px; padding-top: 1px; }
.mig-log-badge {
    flex-shrink: 0;
    font-size: 9px;
    padding: 1px 5px;
    border-radius: 3px;
    font-weight: 700;
    letter-spacing: 0.5px;
    margin-top: 1px;
}
.mig-log-info .mig-log-badge { background: rgba(116,185,255,0.15); color: #74b9ff; }
.mig-log-success .mig-log-badge { background: rgba(0,184,148,0.15); color: #55efc4; }
.mig-log-warning .mig-log-badge { background: rgba(253,203,110,0.15); color: #fdcb6e; }
.mig-log-error .mig-log-badge { background: rgba(255,107,107,0.15); color: #ff6b6b; }
.mig-log-msg { color: rgba(255,255,255,0.8); flex: 1; line-height: 1.5; word-break: break-word; }
.mig-log-placeholder { color: rgba(255,255,255,0.25); font-size: 12px; text-align: center; padding: 30px; }

/* ---- Badges ---- */
.mig-badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 10px;
    border-radius: 20px;
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.5px;
    text-transform: uppercase;
}
.mig-badge-running, .mig-badge-running span { background: rgba(9,132,227,0.15); color: #74b9ff; }
.mig-badge-completed { background: rgba(0,184,148,0.15); color: #55efc4; }
.mig-badge-failed { background: rgba(255,107,107,0.15); color: #ff6b6b; }
.mig-badge-queued { background: rgba(253,203,110,0.15); color: #fdcb6e; }
.mig-badge-cancelled { background: rgba(255,255,255,0.06); color: var(--mig-text-muted); }
.mig-badge-idle { background: rgba(255,255,255,0.06); color: var(--mig-text-muted); }
.pulse { animation: badgePulse 2s ease-in-out infinite; }
@keyframes badgePulse { 0%,100%{opacity:1;} 50%{opacity:0.5;} }

/* ---- Table ---- */
.mig-table-wrap { overflow-x: auto; }
.mig-table { width: 100%; border-collapse: collapse; font-size: 12px; }
.mig-table th { text-align: left; padding: 8px 10px; color: var(--mig-text-muted); font-size: 10px; text-transform: uppercase; letter-spacing: 1px; border-bottom: 1px solid var(--mig-border); }
.mig-table td { padding: 10px; border-bottom: 1px solid rgba(255,255,255,0.04); color: var(--mig-text); vertical-align: middle; }
.mig-table tr:last-child td { border-bottom: none; }
.mig-table tr:hover td { background: rgba(255,255,255,0.02); }
.mig-stage-small { display: block; font-size: 10px; color: var(--mig-text-muted); }
.mig-actions { display: flex; gap: 5px; }

/* ---- Empty State ---- */
.mig-empty-state {
    text-align: center;
    padding: 30px;
    color: var(--mig-text-muted);
}
.mig-empty-state [data-lucide] { width: 36px; height: 36px; margin-bottom: 10px; opacity: 0.4; display: block; margin-left: auto; margin-right: auto; }
.mig-empty-state p { font-size: 13px; margin: 0; }
.mig-empty-sm { padding: 20px; }

/* ---- Modal ---- */
.mig-modal-overlay {
    position: fixed; inset: 0;
    background: rgba(0,0,0,0.7);
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
    backdrop-filter: blur(4px);
}
.mig-modal {
    background: #1a1d2e;
    border: 1px solid var(--mig-border);
    border-radius: 12px;
    width: 700px;
    max-width: 95vw;
    overflow: hidden;
    box-shadow: 0 20px 60px rgba(0,0,0,0.5);
}
.mig-modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px 20px;
    border-bottom: 1px solid var(--mig-border);
}
.mig-modal-header h3 { margin: 0; font-size: 14px; display: flex; align-items: center; gap: 8px; }
.mig-modal-header h3 [data-lucide] { width: 16px; height: 16px; }
.mig-modal-header button { background: none; border: none; cursor: pointer; color: var(--mig-text-muted); }
.mig-modal-header button:hover { color: var(--mig-text); }
</style>

{{-- ====================================================================
     JAVASCRIPT
==================================================================== --}}
<script>
    // -----------------------------------------------------------------------
    // State
    // -----------------------------------------------------------------------
    const CSRF = '{{ csrf_token() }}';
    let allServers = [];
    let selectedServerIds = new Set();
    let currentProfileId = null;
    let pollingInterval = null;
    let lastLogId = 0;

    // -----------------------------------------------------------------------
    // Profile Management
    // -----------------------------------------------------------------------
    function onProfileChange(value) {
        currentProfileId = value || null;
        document.getElementById('btnDeleteProfile').style.display = value ? 'inline-flex' : 'none';
    }

    async function saveProfile() {
        const name = document.getElementById('profileName').value.trim();
        const sourceUrl = document.getElementById('sourceUrl').value.trim();
        const sourceKey = document.getElementById('sourceKey').value.trim();
        const destUrl = document.getElementById('destUrl').value.trim();
        const destKey = document.getElementById('destKey').value.trim();

        if (!name || !sourceUrl || !sourceKey || !destUrl || !destKey) {
            alert('Please fill all fields before saving a profile.');
            return;
        }

        const form = document.getElementById('profileForm');
        const data = new FormData();
        data.append('_token', CSRF);
        data.append('name', name);
        data.append('source_url', sourceUrl);
        data.append('source_api_key', sourceKey);
        data.append('dest_url', destUrl);
        data.append('dest_api_key', destKey);

        const res = await fetch('{{ route("admin.arix.migration.profile.store") }}', { method: 'POST', body: data });
        if (res.ok || res.redirected) {
            window.location.reload();
        } else {
            alert('Failed to save profile.');
        }
    }

    async function deleteCurrentProfile() {
        if (!currentProfileId) return;
        if (!confirm('Delete this profile? Existing migration jobs linked to it will remain in history.')) return;
        const res = await fetch(`/admin/arix/migration/profiles/${currentProfileId}`, {
            method: 'POST',
            headers: { 'X-CSRF-TOKEN': CSRF, 'Content-Type': 'application/json' },
            body: JSON.stringify({ _method: 'DELETE' })
        });
        if (res.ok || res.redirected) { window.location.reload(); }
    }

    // -----------------------------------------------------------------------
    // Connection Test
    // -----------------------------------------------------------------------
    async function testConnection(side) {
        const url = document.getElementById(side === 'source' ? 'sourceUrl' : 'destUrl').value.trim();
        const key = document.getElementById(side === 'source' ? 'sourceKey' : 'destKey').value.trim();
        const resultEl = document.getElementById(`${side}-conn-result`);

        resultEl.innerHTML = '<span style="color:var(--mig-text-muted);">Testing…</span>';

        try {
            const res = await fetch('{{ route("admin.arix.migration.validate-panel") }}', {
                method: 'POST',
                headers: { 'X-CSRF-TOKEN': CSRF, 'Content-Type': 'application/json' },
                body: JSON.stringify({ url, api_key: key })
            });
            const json = await res.json();
            resultEl.innerHTML = json.success
                ? '<span class="mig-conn-ok">✓ ' + json.message + '</span>'
                : '<span class="mig-conn-err">✗ ' + json.message + '</span>';
        } catch (e) {
            resultEl.innerHTML = '<span class="mig-conn-err">✗ Request failed: ' + e.message + '</span>';
        }
        lucide.createIcons();
    }

    // -----------------------------------------------------------------------
    // Load Servers
    // -----------------------------------------------------------------------
    async function loadServers() {
        const profileId = document.getElementById('profileSelect')?.value;
        if (!profileId) {
            alert('Please select a saved profile first, or save your current connection details.');
            return;
        }

        currentProfileId = profileId;
        document.getElementById('serverListState').innerHTML = '<span style="color:var(--mig-text-muted);">Loading servers…</span>';

        try {
            const res = await fetch('{{ route("admin.arix.migration.fetch-servers") }}', {
                method: 'POST',
                headers: { 'X-CSRF-TOKEN': CSRF, 'Content-Type': 'application/json' },
                body: JSON.stringify({ profile_id: profileId })
            });
            const json = await res.json();
            if (!json.success) {
                document.getElementById('serverListState').innerHTML = '<span style="color:var(--mig-danger);">Error: ' + json.message + '</span>';
                return;
            }

            allServers = json.servers;
            renderServerList(allServers);
            document.getElementById('serverListWrapper').style.display = 'block';
            document.getElementById('serverListState').style.display = 'none';
        } catch (e) {
            document.getElementById('serverListState').innerHTML = '<span style="color:var(--mig-danger);">Request failed: ' + e.message + '</span>';
        }
    }

    function renderServerList(servers) {
        const list = document.getElementById('serverList');
        list.innerHTML = '';
        servers.forEach(s => {
            const attr = s.attributes;
            const item = document.createElement('div');
            item.className = 'mig-server-item' + (selectedServerIds.has(attr.id) ? ' selected' : '');
            item.dataset.id = attr.id;
            item.innerHTML = `
                <input type="checkbox" ${selectedServerIds.has(attr.id) ? 'checked' : ''}>
                <div class="mig-server-info">
                    <div class="mig-server-name">${attr.name}</div>
                    <div class="mig-server-meta">
                        <span>ID: ${attr.id}</span>
                        <span>${attr.limits.memory} MB RAM</span>
                        <span>${attr.limits.disk} MB Disk</span>
                        <span>${attr.limits.cpu}% CPU</span>
                        <span class="mig-server-badge">${attr.relationships?.egg?.attributes?.name ?? 'Unknown egg'}</span>
                    </div>
                </div>
            `;
            item.addEventListener('click', () => toggleServer(attr.id, item));
            list.appendChild(item);
        });
        updateSelectedCount();
    }

    function toggleServer(id, el) {
        if (selectedServerIds.has(id)) {
            selectedServerIds.delete(id);
            el.classList.remove('selected');
            el.querySelector('input').checked = false;
        } else {
            selectedServerIds.add(id);
            el.classList.add('selected');
            el.querySelector('input').checked = true;
        }
        updateSelectedCount();
    }

    function updateSelectedCount() {
        const c = selectedServerIds.size;
        document.getElementById('selectedCount').textContent = c + ' server' + (c !== 1 ? 's' : '') + ' selected';
    }

    function filterServers() {
        const q = document.getElementById('serverSearch').value.toLowerCase();
        const filtered = allServers.filter(s => s.attributes.name.toLowerCase().includes(q) || String(s.attributes.id).includes(q));
        renderServerList(filtered);
    }

    function selectAllServers() {
        allServers.forEach(s => selectedServerIds.add(s.attributes.id));
        renderServerList(allServers);
    }

    function deselectAllServers() {
        selectedServerIds.clear();
        renderServerList(allServers);
    }

    // -----------------------------------------------------------------------
    // Pre-flight
    // -----------------------------------------------------------------------
    async function runPreflight() {
        if (selectedServerIds.size === 0) {
            alert('Select at least one server first.');
            return;
        }
        if (!currentProfileId) {
            alert('Please load servers using a saved profile first.');
            return;
        }

        const box = document.getElementById('preflightResults');
        box.style.display = 'block';
        box.innerHTML = '<span style="color:var(--mig-text-muted);">Running pre-flight checks…</span>';

        try {
            const res = await fetch('{{ route("admin.arix.migration.preflight") }}', {
                method: 'POST',
                headers: { 'X-CSRF-TOKEN': CSRF, 'Content-Type': 'application/json' },
                body: JSON.stringify({ profile_id: currentProfileId, server_ids: [...selectedServerIds] })
            });
            const json = await res.json();
            if (!json.success) {
                box.innerHTML = '<span style="color:var(--mig-danger);">Error: ' + json.message + '</span>';
                return;
            }

            let allPass = true;
            let html = '';
            json.results.forEach(r => {
                if (!r.pass) allPass = false;
                const icon = r.pass ? '✅' : '❌';
                html += `
                    <div class="mig-preflight-server">
                        <div class="mig-preflight-server-header ${r.pass ? 'pass' : 'fail'}" onclick="this.nextElementSibling.style.display=this.nextElementSibling.style.display==='none'?'block':'none'">
                            ${icon} ${r.name} <small style="color:var(--mig-text-muted);margin-left:8px;">Server #${r.server_id}</small>
                        </div>
                        <div class="mig-preflight-checks">
                            ${r.checks.map(c => `
                                <div class="mig-check-row mig-check-${c.status}">
                                    <span class="mig-check-icon">${c.status === 'pass' ? '✓' : c.status === 'fail' ? '✗' : c.status === 'warning' ? '⚠' : 'ℹ'}</span>
                                    <span class="mig-check-label">${c.label}</span>
                                    <span class="mig-check-detail">${c.detail}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;
            });

            box.innerHTML = html;
            document.getElementById('btnQueue').disabled = false;
        } catch (e) {
            box.innerHTML = '<span style="color:var(--mig-danger);">Pre-flight failed: ' + e.message + '</span>';
        }
    }

    // -----------------------------------------------------------------------
    // Queue Migrations
    // -----------------------------------------------------------------------
    async function queueMigrations() {
        if (selectedServerIds.size === 0) {
            alert('No servers selected.');
            return;
        }
        if (!confirm(`Queue migration for ${selectedServerIds.size} server(s)? This will process them one at a time.`)) return;

        const btn = document.getElementById('btnQueue');
        btn.disabled = true;
        btn.innerHTML = '<i data-lucide="loader-circle"></i> Queuing…';
        lucide.createIcons();

        try {
            const res = await fetch('{{ route("admin.arix.migration.queue") }}', {
                method: 'POST',
                headers: { 'X-CSRF-TOKEN': CSRF, 'Content-Type': 'application/json' },
                body: JSON.stringify({ profile_id: currentProfileId, server_ids: [...selectedServerIds] })
            });
            const json = await res.json();
            if (json.success) {
                showToast(json.message, 'success');
                setTimeout(() => window.location.reload(), 1500);
            } else {
                showToast(json.message, 'error');
                btn.disabled = false;
                btn.innerHTML = '<i data-lucide="send"></i> Queue Migration(s)';
                lucide.createIcons();
            }
        } catch (e) {
            showToast('Queue request failed: ' + e.message, 'error');
        }
    }

    // -----------------------------------------------------------------------
    // Job Actions
    // -----------------------------------------------------------------------
    async function cancelJob(id) {
        if (!confirm('Cancel this queued migration?')) return;
        const res = await fetch(`/admin/arix/migration/jobs/${id}/cancel`, {
            method: 'POST',
            headers: { 'X-CSRF-TOKEN': CSRF }
        });
        const json = await res.json();
        showToast(json.message, json.success ? 'success' : 'error');
        if (json.success) setTimeout(() => window.location.reload(), 1000);
    }

    async function retryJob(id) {
        if (!confirm('Retry this failed migration from scratch?')) return;
        const res = await fetch(`/admin/arix/migration/jobs/${id}/retry`, {
            method: 'POST',
            headers: { 'X-CSRF-TOKEN': CSRF }
        });
        const json = await res.json();
        showToast(json.message, json.success ? 'success' : 'error');
        if (json.success) setTimeout(() => window.location.reload(), 1000);
    }

    // -----------------------------------------------------------------------
    // Log Viewer Modal
    // -----------------------------------------------------------------------
    async function viewJobLogs(id) {
        document.getElementById('modalJobId').textContent = id;
        document.getElementById('logModal').style.display = 'flex';
        document.getElementById('modalLogBody').innerHTML = '<div class="mig-log-placeholder">Loading logs…</div>';

        try {
            const res = await fetch(`/admin/arix/migration/jobs/${id}/status`);
            const json = await res.json();
            renderLogs(json.logs, 'modalLogBody');
        } catch (e) {
            document.getElementById('modalLogBody').innerHTML = '<div class="mig-log-placeholder">Failed to load logs.</div>';
        }
    }

    function closeLogModal() {
        document.getElementById('logModal').style.display = 'none';
    }

    function renderLogs(logs, containerId) {
        const body = document.getElementById(containerId);
        body.innerHTML = '';
        if (!logs || logs.length === 0) {
            body.innerHTML = '<div class="mig-log-placeholder">No log entries yet.</div>';
            return;
        }
        logs.forEach(log => {
            const line = document.createElement('div');
            line.className = `mig-log-line mig-log-${log.level}`;
            const ts = log.created_at ? new Date(log.created_at).toLocaleTimeString() : '--:--:--';
            line.innerHTML = `<span class="mig-log-time">${ts}</span><span class="mig-log-badge">${log.level.toUpperCase()}</span><span class="mig-log-msg">${log.message}</span>`;
            body.appendChild(line);
        });
        body.scrollTop = body.scrollHeight;
    }

    function clearLog() {
        document.getElementById('logBody').innerHTML = '<div class="mig-log-placeholder">Log cleared.</div>';
    }

    // -----------------------------------------------------------------------
    // Live Polling (if active job)
    // -----------------------------------------------------------------------
    @if($activeJob)
    (function startPolling() {
        const jobId = {{ $activeJob->id }};

        pollingInterval = setInterval(async () => {
            try {
                const res = await fetch(`/admin/arix/migration/jobs/${jobId}/status`);
                const json = await res.json();

                // Update stage display
                const stageEl = document.getElementById('activeStage');
                if (stageEl) stageEl.textContent = json.current_stage ?? json.status;

                // Append new logs
                renderLogs(json.logs, 'logBody');

                // Reload page if job finished/failed
                if (json.status === 'completed' || json.status === 'failed' || json.status === 'cancelled') {
                    clearInterval(pollingInterval);
                    setTimeout(() => window.location.reload(), 3000);
                }
            } catch (e) {
                // ignore polling errors
            }
        }, 2500);
    })();
    @endif

    // -----------------------------------------------------------------------
    // Utility
    // -----------------------------------------------------------------------
    function showToast(message, type = 'info') {
        const el = document.createElement('div');
        el.style.cssText = `position:fixed;bottom:24px;right:24px;z-index:99999;padding:12px 20px;border-radius:8px;font-size:13px;font-weight:600;color:#fff;background:${type==='success'?'#00b894':type==='error'?'#ff6b6b':'#6c5ce7'};box-shadow:0 4px 20px rgba(0,0,0,0.4);animation:fadeUp .3s ease;`;
        el.textContent = message;
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 4000);
    }

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') closeLogModal();
    });
</script>
@endsection
