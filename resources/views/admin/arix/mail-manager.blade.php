@extends('layouts.arix', ['navbar' => 'mailmanager', 'sideEditor' => false])

@section('title')
    Arix Mail Manager
@endsection

@section('content')
<style>
    .mm-card {
        background: rgba(30, 30, 48, 0.7);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 12px;
        backdrop-filter: blur(12px);
        padding: 24px;
        margin-bottom: 24px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
    }
    @media (max-width: 640px) {
        .mm-card {
            padding: 16px;
        }
    }
    .mm-stat-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
        gap: 14px;
        margin-bottom: 24px;
    }
    .mm-stat-card {
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid rgba(255, 255, 255, 0.06);
        border-radius: 10px;
        padding: 14px 16px;
        display: flex;
        align-items: center;
        gap: 14px;
    }
    .mm-stat-icon {
        width: 40px;
        height: 40px;
        border-radius: 10px;
        background: rgba(74, 53, 207, 0.15);
        color: #7b68ee;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        flex-shrink: 0;
    }
    .mm-stat-val {
        font-size: 20px;
        font-weight: 700;
        color: #fff;
        line-height: 1.1;
    }
    .mm-stat-lbl {
        font-size: 11.5px;
        color: #94a3b8;
        margin-top: 3px;
    }
    .mm-tabs {
        display: flex;
        gap: 8px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        padding-bottom: 12px;
        margin-bottom: 24px;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        white-space: nowrap;
    }
    .mm-tab-btn {
        background: transparent;
        border: 1px solid transparent;
        color: #94a3b8;
        padding: 8px 16px;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 8px;
        transition: all 0.2s ease;
        flex-shrink: 0;
    }
    .mm-tab-btn:hover {
        color: #fff;
        background: rgba(255, 255, 255, 0.04);
    }
    .mm-tab-btn.active {
        color: #fff;
        background: #4a35cf;
        box-shadow: 0 2px 10px rgba(74, 53, 207, 0.4);
    }
    .mm-badge {
        display: inline-flex;
        align-items: center;
        padding: 4px 10px;
        border-radius: 20px;
        font-size: 11px;
        font-weight: 700;
    }
    .mm-badge-success { background: rgba(34, 197, 94, 0.15); color: #4ade80; border: 1px solid rgba(34, 197, 94, 0.3); }
    .mm-badge-warning { background: rgba(245, 158, 11, 0.15); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.3); }
    .mm-badge-danger { background: rgba(239, 68, 68, 0.15); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.3); }
    .mm-chip {
        display: inline-block;
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.1);
        color: #cbd5e1;
        padding: 3px 8px;
        border-radius: 4px;
        font-size: 11px;
        font-family: monospace;
        cursor: pointer;
        margin: 2px;
        transition: background 0.15s;
    }
    .mm-chip:hover {
        background: #4a35cf;
        color: #fff;
    }
    .form-group-custom {
        margin-bottom: 18px;
    }
    .form-group-custom label {
        display: block;
        font-size: 12.5px;
        font-weight: 600;
        color: #cbd5e1;
        margin-bottom: 6px;
    }
    .form-control-custom {
        width: 100%;
        background: rgba(15, 15, 25, 0.6);
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 8px;
        padding: 10px 14px;
        color: #f1f5f9;
        font-size: 13.5px;
        outline: none;
        transition: border-color 0.2s;
    }
    .form-control-custom:focus {
        border-color: #4a35cf;
        box-shadow: 0 0 0 2px rgba(74, 53, 207, 0.25);
    }
    .mm-compose-grid {
        display: grid;
        grid-template-columns: 1.4fr 1fr;
        gap: 24px;
    }
    .mm-form-2col {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 16px;
    }
    @media (max-width: 1024px) {
        .mm-compose-grid {
            grid-template-columns: 1fr;
            gap: 18px;
        }
    }
    @media (max-width: 640px) {
        .mm-form-2col {
            grid-template-columns: 1fr;
            gap: 14px;
        }
    }
    .preview-phone-frame {
        max-width: 380px;
        margin: 0 auto;
        border: 8px solid #1e293b;
        border-radius: 32px;
        overflow: hidden;
        background: #ffffff;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
    }
    .spinner-custom {
        width: 34px;
        height: 34px;
        border: 3px solid #e2e8f0;
        border-top-color: #4f46e5;
        border-radius: 50%;
        animation: spin-custom 0.8s linear infinite;
    }
    @keyframes spin-custom {
        to { transform: rotate(360deg); }
    }
</style>

<div class="header" style="margin-bottom: 24px;">
    <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;">
        <div>
            <h2 style="margin: 0; color: #fff; font-size: 24px; font-weight: 700; display: flex; align-items: center; gap: 10px;">
                <i data-lucide="send" style="color: #7b68ee;"></i> Arix Mail Manager
            </h2>
            <span style="color: #94a3b8; font-size: 13.5px;">Compose, brand, preview, and broadcast emails to panel users using native SMTP.</span>
        </div>
    </div>
</div>

<!-- Stats Row -->
<div class="mm-stat-grid">
    <div class="mm-stat-card">
        <div class="mm-stat-icon"><i data-lucide="users"></i></div>
        <div>
            <div class="mm-stat-val">{{ number_format($stats['total_users']) }}</div>
            <div class="mm-stat-lbl">Registered Users</div>
        </div>
    </div>
    <div class="mm-stat-card">
        <div class="mm-stat-icon"><i data-lucide="server"></i></div>
        <div>
            <div class="mm-stat-val">{{ number_format($stats['server_owners']) }}</div>
            <div class="mm-stat-lbl">Active Server Owners</div>
        </div>
    </div>
    <div class="mm-stat-card">
        <div class="mm-stat-icon"><i data-lucide="mail-check"></i></div>
        <div>
            <div class="mm-stat-val">{{ number_format($stats['total_sent']) }}</div>
            <div class="mm-stat-lbl">Total Emails Sent</div>
        </div>
    </div>
    <div class="mm-stat-card">
        <div class="mm-stat-icon"><i data-lucide="hard-drive"></i></div>
        <div>
            <div class="mm-stat-val">{{ number_format($stats['total_nodes']) }}</div>
            <div class="mm-stat-lbl">Host Nodes</div>
        </div>
    </div>
</div>

<!-- Navigation Tabs -->
<div class="mm-tabs">
    <button class="mm-tab-btn active" onclick="switchTab('compose', this)">
        <i data-lucide="pen-tool"></i> Compose & Broadcast
    </button>
    <button class="mm-tab-btn" onclick="switchTab('preview', this)">
        <i data-lucide="smartphone"></i> Gmail Simulator
    </button>
    <button class="mm-tab-btn" onclick="switchTab('templates', this)">
        <i data-lucide="layout"></i> Template Library ({{ count($templates) }})
    </button>
    <button class="mm-tab-btn" onclick="switchTab('campaigns', this)">
        <i data-lucide="history"></i> Delivery Logs ({{ count($campaigns) }})
    </button>
    <button class="mm-tab-btn" onclick="switchTab('settings', this)">
        <i data-lucide="palette"></i> Email Branding & Delivery
    </button>
</div>

<!-- Tab 1: Compose & Broadcast -->
<div id="tab-compose" class="mm-tab-content">
    <form action="{{ route('admin.arix.mailmanager.broadcast') }}" method="POST" id="broadcastForm">
        {!! csrf_field() !!}
        <div class="mm-compose-grid">
            <!-- Left Column: Message Content -->
            <div class="mm-card">
                <h3 style="margin-top: 0; color: #fff; font-size: 16px; font-weight: 700; margin-bottom: 18px; display: flex; align-items: center; gap: 8px;">
                    <i data-lucide="mail"></i> Email Message Content
                </h3>

                <div class="form-group-custom">
                    <label for="template_select">Load Saved Template (Optional)</label>
                    <select id="template_select" class="form-control-custom" onchange="loadSelectedTemplate(this.value)">
                        <option value="">-- Choose a template to load --</option>
                        @foreach($templates as $tpl)
                            <option value="{{ $tpl->id }}">{{ $tpl->name }} ({{ $tpl->subject }})</option>
                        @endforeach
                    </select>
                </div>

                <div class="form-group-custom">
                    <label for="subject">Email Subject Line <span style="color:#f87171;">*</span></label>
                    <input type="text" id="subject" name="subject" required class="form-control-custom" placeholder="e.g. Scheduled Infrastructure Maintenance on {{ $settings['brand_name'] }}" />
                </div>

                <div class="mm-form-2col">
                    <div class="form-group-custom">
                        <label for="from_name">Sender Name</label>
                        <input type="text" id="from_name" name="from_name" class="form-control-custom" value="{{ $settings['default_from_name'] }}" placeholder="e.g. Server Administration" />
                    </div>
                    <div class="form-group-custom">
                        <label for="reply_to">Reply-To Address</label>
                        <input type="email" id="reply_to" name="reply_to" class="form-control-custom" value="{{ $settings['default_reply_to'] }}" placeholder="support@yourdomain.com" />
                    </div>
                </div>

                <div class="form-group-custom">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                        <label for="content_html" style="margin-bottom: 0;">Email Body HTML <span style="color:#f87171;">*</span></label>
                        <span style="font-size: 11px; color: #94a3b8;">Supports full HTML & external templates</span>
                    </div>
                    <textarea id="content_html" name="content_html" rows="12" required class="form-control-custom" style="font-family: monospace; font-size: 13px;" placeholder="<p>Hello <strong>@{{user_name}}</strong>,</p><p>We are excited to announce...</p>"></textarea>
                </div>

                <!-- Dynamic Placeholders Helper -->
                <div style="background: rgba(0,0,0,0.2); padding: 12px 14px; border-radius: 8px; margin-bottom: 18px;">
                    <div style="font-size: 11.5px; font-weight: 600; color: #94a3b8; margin-bottom: 6px;">Click to insert dynamic placeholder:</div>
                    <span class="mm-chip" onclick="insertPlaceholder('&#123;&#123;user_name&#125;&#125;')">&#123;&#123;user_name&#125;&#125;</span>
                    <span class="mm-chip" onclick="insertPlaceholder('&#123;&#123;user_email&#125;&#125;')">&#123;&#123;user_email&#125;&#125;</span>
                    <span class="mm-chip" onclick="insertPlaceholder('&#123;&#123;user_firstname&#125;&#125;')">&#123;&#123;user_firstname&#125;&#125;</span>
                    <span class="mm-chip" onclick="insertPlaceholder('&#123;&#123;panel_name&#125;&#125;')">&#123;&#123;panel_name&#125;&#125;</span>
                    <span class="mm-chip" onclick="insertPlaceholder('&#123;&#123;panel_url&#125;&#125;')">&#123;&#123;panel_url&#125;&#125;</span>
                    <span class="mm-chip" onclick="insertPlaceholder('&#123;&#123;server_count&#125;&#125;')">&#123;&#123;server_count&#125;&#125;</span>
                    <span class="mm-chip" onclick="insertPlaceholder('&#123;&#123;date&#125;&#125;')">&#123;&#123;date&#125;&#125;</span>
                </div>

                <!-- Action Toolbar -->
                <div style="display: flex; gap: 12px; align-items: center; justify-content: space-between; flex-wrap: wrap;">
                    <div style="display: flex; gap: 8px; align-items: center;">
                        <input type="email" id="test_recipient" class="form-control-custom" style="width: 220px; padding: 8px 12px; font-size: 12.5px;" value="{{ Auth::user()->email }}" placeholder="test@domain.com" />
                        <button type="button" class="button button-secondary" onclick="sendTestEmail()" style="font-size: 12.5px; padding: 8px 14px;">
                            <i data-lucide="send"></i> Send Test
                        </button>
                    </div>

                    <button type="submit" class="button button-primary" onclick="return confirmBroadcast();" style="font-size: 13px; padding: 10px 22px; font-weight: 700;">
                        <i data-lucide="send"></i> Broadcast Email Now
                    </button>
                </div>
            </div>

            <!-- Right Column: Audience Targeting -->
            <div>
                <div class="mm-card">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
                        <h3 style="margin: 0; color: #fff; font-size: 16px; font-weight: 700; display: flex; align-items: center; gap: 8px;">
                            <i data-lucide="target"></i> Audience Targeting
                        </h3>
                        <span id="recipientCountBadge" class="mm-badge mm-badge-success" style="font-size: 12px;">
                            <i data-lucide="users" style="width: 13px; height: 13px; margin-right: 4px;"></i> <span id="countNumber">Calculating...</span>
                        </span>
                    </div>

                    <div class="form-group-custom">
                        <label style="margin-bottom: 10px;">Select Target Group</label>
                        <div style="display: flex; flex-direction: column; gap: 8px;">
                            <label style="display: flex; align-items: center; gap: 10px; cursor: pointer; font-size: 13px; color: #e2e8f0;">
                                <input type="radio" name="target_type" value="all" checked onchange="handleTargetChange()" style="accent-color: #4a35cf; width: 16px; height: 16px;" />
                                <div>
                                    <strong>All Registered Users</strong>
                                    <div style="font-size: 11.5px; color: #94a3b8;">Send to everyone registered on the panel.</div>
                                </div>
                            </label>

                            <label style="display: flex; align-items: center; gap: 10px; cursor: pointer; font-size: 13px; color: #e2e8f0;">
                                <input type="radio" name="target_type" value="has_server" onchange="handleTargetChange()" style="accent-color: #4a35cf; width: 16px; height: 16px;" />
                                <div>
                                    <strong>Active Server Owners</strong>
                                    <div style="font-size: 11.5px; color: #94a3b8;">Users who currently manage $\ge 1$ server.</div>
                                </div>
                            </label>

                            <label style="display: flex; align-items: center; gap: 10px; cursor: pointer; font-size: 13px; color: #e2e8f0;">
                                <input type="radio" name="target_type" value="nodes" onchange="handleTargetChange()" style="accent-color: #4a35cf; width: 16px; height: 16px;" />
                                <div>
                                    <strong>By Host Node(s)</strong>
                                    <div style="font-size: 11.5px; color: #94a3b8;">Clients with servers on specific physical nodes.</div>
                                </div>
                            </label>

                            <label style="display: flex; align-items: center; gap: 10px; cursor: pointer; font-size: 13px; color: #e2e8f0;">
                                <input type="radio" name="target_type" value="eggs" onchange="handleTargetChange()" style="accent-color: #4a35cf; width: 16px; height: 16px;" />
                                <div>
                                    <strong>By Game / Egg(s)</strong>
                                    <div style="font-size: 11.5px; color: #94a3b8;">Clients hosting specific game server types.</div>
                                </div>
                            </label>
                        </div>
                    </div>

                    <!-- Node Filter Selector -->
                    <div id="nodeFilterBlock" style="display: none; margin-top: 14px; padding-top: 14px; border-top: 1px solid rgba(255,255,255,0.06);">
                        <label style="font-size: 12px; font-weight: 600; color: #cbd5e1; margin-bottom: 6px; display: block;">Select Target Node(s):</label>
                        <select name="node_ids[]" id="node_ids" multiple class="form-control-custom" style="height: 110px;" onchange="updateRecipientCount()">
                            @foreach($nodes as $node)
                                <option value="{{ $node->id }}">{{ $node->name }} ({{ $node->servers_count }} servers)</option>
                            @endforeach
                        </select>
                        <span style="font-size: 11px; color: #94a3b8; display: block; margin-top: 4px;">Hold Ctrl/Cmd to select multiple nodes.</span>
                    </div>

                    <!-- Egg Filter Selector -->
                    <div id="eggFilterBlock" style="display: none; margin-top: 14px; padding-top: 14px; border-top: 1px solid rgba(255,255,255,0.06);">
                        <label style="font-size: 12px; font-weight: 600; color: #cbd5e1; margin-bottom: 6px; display: block;">Select Target Game / Egg(s):</label>
                        <select name="egg_ids[]" id="egg_ids" multiple class="form-control-custom" style="height: 130px;" onchange="updateRecipientCount()">
                            @foreach($nests as $nest)
                                <optgroup label="{{ $nest->name }}">
                                    @foreach($nest->eggs as $egg)
                                        <option value="{{ $egg->id }}">{{ $egg->name }} ({{ $egg->servers_count }} servers)</option>
                                    @endforeach
                                </optgroup>
                            @endforeach
                        </select>
                        <span style="font-size: 11px; color: #94a3b8; display: block; margin-top: 4px;">Hold Ctrl/Cmd to select multiple eggs.</span>
                    </div>

                    <div style="margin-top: 16px; padding-top: 14px; border-top: 1px solid rgba(255,255,255,0.06);">
                        <label style="display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: #cbd5e1; cursor: pointer;">
                            <input type="checkbox" name="exclude_admins" id="exclude_admins" onchange="updateRecipientCount()" style="accent-color: #4a35cf; width: 15px; height: 15px;" />
                            <span>Exclude Administrator accounts</span>
                        </label>
                    </div>
                </div>

                <div class="mm-card">
                    <h3 style="margin-top: 0; color: #fff; font-size: 15px; font-weight: 700; margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">
                        <i data-lucide="bookmark"></i> Save Current as Template
                    </h3>
                    <div class="form-group-custom">
                        <input type="text" id="new_template_name" class="form-control-custom" placeholder="Template Name (e.g. Monthly Promo)" />
                    </div>
                    <div class="form-group-custom">
                        <input type="text" id="new_template_desc" class="form-control-custom" placeholder="Short Description" />
                    </div>
                    <button type="button" class="button button-secondary" onclick="saveAsNewTemplate()" style="width: 100%; font-size: 12.5px;">
                        <i data-lucide="plus"></i> Save to Template Library
                    </button>
                </div>
            </div>
        </div>
    </form>
</div>

<!-- Tab 2: Gmail Simulator -->
<div id="tab-preview" class="mm-tab-content" style="display: none;">
    <div class="mm-card">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 12px;">
            <div>
                <h3 style="margin: 0; color: #fff; font-size: 17px; font-weight: 700;">Live Gmail Reading Simulator</h3>
                <span style="color: #94a3b8; font-size: 12.5px;">Test how your email looks in desktop and mobile viewports.</span>
            </div>
            <div style="display: flex; gap: 8px;">
                <button type="button" id="btnViewDesktop" class="button button-primary" onclick="setSimulatorView('desktop')" style="font-size: 12px; padding: 6px 14px;">
                    <i data-lucide="monitor"></i> Desktop Web View
                </button>
                <button type="button" id="btnViewMobile" class="button button-secondary" onclick="setSimulatorView('mobile')" style="font-size: 12px; padding: 6px 14px;">
                    <i data-lucide="smartphone"></i> Mobile App View
                </button>
                <button type="button" class="button button-secondary" onclick="refreshLivePreview()" style="font-size: 12px; padding: 6px 14px;">
                    <i data-lucide="refresh-cw"></i> Refresh Preview
                </button>
            </div>
        </div>

        <div id="simulatorContainer" style="background: #cbd5e1; padding: 24px; border-radius: 12px; min-height: 540px; position: relative;">
            <div id="previewFrameWrapper" style="width: 100%; max-width: 780px; margin: 0 auto; transition: max-width 0.3s ease; box-shadow: 0 20px 40px -15px rgba(0,0,0,0.3); border-radius: 12px; overflow: hidden; background: #ffffff;">
                
                <!-- Desktop Chrome / Gmail Top Bar -->
                <div id="desktopBrowserBar" style="background: #f1f3f4; border-bottom: 1px solid #e0e0e0; padding: 10px 16px; display: flex; align-items: center; justify-content: space-between;">
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span style="width: 11px; height: 11px; border-radius: 50%; background: #ff5f56; display: inline-block;"></span>
                        <span style="width: 11px; height: 11px; border-radius: 50%; background: #ffbd2e; display: inline-block;"></span>
                        <span style="width: 11px; height: 11px; border-radius: 50%; background: #27c93f; display: inline-block;"></span>
                    </div>
                    <div style="background: #ffffff; border-radius: 20px; padding: 4px 18px; font-size: 11.5px; color: #5f6368; font-family: monospace; display: flex; align-items: center; gap: 6px; box-shadow: inset 0 1px 2px rgba(0,0,0,0.05); width: 340px; justify-content: center;">
                        <i data-lucide="lock" style="width: 12px; height: 12px; color: #1e8e3e;"></i> mail.google.com/mail/u/0/#inbox
                    </div>
                    <div style="display: flex; align-items: center; gap: 8px; color: #5f6368;">
                        <i data-lucide="minus" style="width: 14px; height: 14px;"></i>
                        <i data-lucide="square" style="width: 12px; height: 12px;"></i>
                        <i data-lucide="x" style="width: 14px; height: 14px;"></i>
                    </div>
                </div>

                <!-- Gmail Inner Header (Subject, Sender info, Toolbar) -->
                <div id="gmailHeaderBar" style="background: #ffffff; border-bottom: 1px solid #eaedf0; padding: 16px 22px;">
                    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <h2 id="gmailHeaderSubject" style="margin: 0; font-size: 18px; font-weight: 700; color: #202124; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">Scheduled Node Maintenance Notice</h2>
                            <span style="background: #f1f3f4; color: #444746; font-size: 11px; font-weight: 600; padding: 2px 7px; border-radius: 4px;">Inbox <span style="cursor: pointer;">&times;</span></span>
                        </div>
                        <div style="display: flex; align-items: center; gap: 12px; color: #5f6368; font-size: 13px;">
                            <i data-lucide="printer" style="width: 16px; height: 16px; cursor: pointer;"></i>
                            <i data-lucide="external-link" style="width: 16px; height: 16px; cursor: pointer;"></i>
                        </div>
                    </div>

                    <div style="display: flex; align-items: center; justify-content: space-between;">
                        <div style="display: flex; align-items: center; gap: 12px;">
                            <div id="gmailSenderAvatar" style="width: 36px; height: 36px; border-radius: 50%; background: #4f46e5; color: #ffffff; font-weight: 700; font-size: 15px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                                S
                            </div>
                            <div>
                                <div style="font-size: 13.5px; color: #202124;">
                                    <strong id="gmailHeaderFromName">{{ $settings['default_from_name'] }}</strong>
                                    <span id="gmailHeaderReplyTo" style="color: #5f6368; font-size: 12px; margin-left: 4px;">&lt;{{ $settings['default_reply_to'] ?: 'support@yourdomain.com' }}&gt;</span>
                                </div>
                                <div style="font-size: 11.5px; color: #5f6368; margin-top: 1px;">
                                    to me &bull; <span id="gmailHeaderDate">{{ date('M j, Y, g:i A') }}</span>
                                </div>
                            </div>
                        </div>
                        <div style="display: flex; align-items: center; gap: 10px; color: #5f6368;">
                            <i data-lucide="star" style="width: 16px; height: 16px; cursor: pointer;"></i>
                            <i data-lucide="reply" style="width: 16px; height: 16px; cursor: pointer;"></i>
                            <i data-lucide="more-vertical" style="width: 16px; height: 16px; cursor: pointer;"></i>
                        </div>
                    </div>
                </div>

                <!-- Mobile Notch Bar (Visible only in Mobile View) -->
                <div id="mobilePhoneBar" style="display: none; background: #0f172a; color: #ffffff; padding: 8px 16px; justify-content: space-between; align-items: center; font-size: 11px; font-weight: 600;">
                    <span>9:41</span>
                    <div style="width: 80px; height: 14px; background: #000; border-radius: 10px;"></div>
                    <div style="display: flex; align-items: center; gap: 6px;">
                        <i data-lucide="wifi" style="width: 12px; height: 12px;"></i>
                        <i data-lucide="battery-charging" style="width: 14px; height: 14px;"></i>
                    </div>
                </div>

                <!-- Iframe Container with Loading Overlay -->
                <div style="position: relative; background: #ffffff;">
                    <div id="previewLoadingSpinner" style="display: none; position: absolute; inset: 0; background: rgba(255,255,255,0.9); z-index: 10; align-items: center; justify-content: center; flex-direction: column; gap: 10px;">
                        <div class="spinner-custom"></div>
                        <span style="font-size: 12.5px; color: #475569; font-weight: 600;">Rendering Gmail Live Preview...</span>
                    </div>
                    <iframe id="livePreviewIframe" style="width: 100%; height: 600px; border: none; background: #fff; display: block;" title="Live Preview"></iframe>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- Tab 3: Template Library -->
<div id="tab-templates" class="mm-tab-content" style="display: none;">
    <div class="mm-card">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
            <div>
                <h3 style="margin: 0; color: #fff; font-size: 17px; font-weight: 700;">Email Template Library</h3>
                <span style="color: #94a3b8; font-size: 12.5px;">Choose from pre-built notices or create custom saved templates.</span>
            </div>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 18px;">
            @foreach($templates as $tpl)
                <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 10px; padding: 18px; display: flex; flex-direction: column; justify-content: space-between;">
                    <div>
                        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
                            <h4 style="margin: 0; color: #fff; font-size: 15px; font-weight: 700;">{{ $tpl->name }}</h4>
                            <span class="mm-badge mm-badge-success">Ready</span>
                        </div>
                        <p style="margin: 0 0 10px 0; font-size: 12.5px; color: #94a3b8; line-height: 1.4;">{{ $tpl->description ?: 'No description provided.' }}</p>
                        <div style="font-size: 12px; color: #cbd5e1; background: rgba(0,0,0,0.2); padding: 8px 10px; border-radius: 6px; margin-bottom: 14px;">
                            <strong>Subject:</strong> {{ $tpl->subject }}
                        </div>
                    </div>

                    <div style="display: flex; gap: 8px; border-top: 1px solid rgba(255,255,255,0.06); padding-top: 12px;">
                        <button type="button" class="button button-primary" onclick="loadTemplateAndSwitch({{ $tpl->id }})" style="flex: 1; font-size: 12px; padding: 6px 12px;">
                            <i data-lucide="check"></i> Load in Composer
                        </button>
                        <button type="button" class="button button-danger" onclick="deleteTemplate({{ $tpl->id }})" style="padding: 6px 10px; font-size: 12px;" title="Delete Template">
                            <i data-lucide="trash-2"></i>
                        </button>
                    </div>
                </div>
            @endforeach
        </div>
    </div>
</div>

<!-- Tab 4: Delivery Logs -->
<div id="tab-campaigns" class="mm-tab-content" style="display: none;">
    <div class="mm-card">
        <h3 style="margin-top: 0; color: #fff; font-size: 17px; font-weight: 700; margin-bottom: 16px;">Campaign Delivery Logs</h3>
        @if(count($campaigns) === 0)
            <div style="text-align: center; padding: 40px 20px; color: #94a3b8;">
                <i data-lucide="mail" style="width: 48px; height: 48px; opacity: 0.3; margin-bottom: 12px;"></i>
                <p style="margin: 0; font-size: 15px;">No campaigns sent yet.</p>
            </div>
        @else
            <div style="overflow-x: auto;">
                <table style="width: 100%; border-collapse: collapse; font-size: 13px; text-align: left;">
                    <thead>
                        <tr style="border-bottom: 1px solid rgba(255,255,255,0.1); color: #94a3b8;">
                            <th style="padding: 10px;">Date & Time</th>
                            <th style="padding: 10px;">Subject</th>
                            <th style="padding: 10px;">Sender</th>
                            <th style="padding: 10px;">Audience</th>
                            <th style="padding: 10px;">Delivered</th>
                            <th style="padding: 10px;">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach($campaigns as $camp)
                            <tr style="border-bottom: 1px solid rgba(255,255,255,0.04); color: #cbd5e1;">
                                <td style="padding: 12px 10px; font-family: monospace; font-size: 12px;">{{ $camp->created_at->format('Y-m-d H:i') }}</td>
                                <td style="padding: 12px 10px; font-weight: 600; color: #fff;">{{ $camp->subject }}</td>
                                <td style="padding: 12px 10px;">{{ $camp->sender_name ?: ($camp->sender ? $camp->sender->username : 'Admin') }}</td>
                                <td style="padding: 12px 10px; text-transform: capitalize;">{{ str_replace('_', ' ', $camp->target_type) }}</td>
                                <td style="padding: 12px 10px;">
                                    <span style="color: #4ade80; font-weight: 700;">{{ $camp->sent_count }}</span> / {{ $camp->total_recipients }}
                                    @if($camp->failed_count > 0)
                                        <span style="color: #f87171; font-size: 11px; margin-left: 4px;">({{ $camp->failed_count }} failed)</span>
                                    @endif
                                </td>
                                <td style="padding: 12px 10px;">
                                    @if($camp->status === 'completed')
                                        <span class="mm-badge mm-badge-success">Delivered</span>
                                    @elseif($camp->status === 'partial')
                                        <span class="mm-badge mm-badge-warning">Partial</span>
                                    @else
                                        <span class="mm-badge mm-badge-danger">Failed</span>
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

<!-- Tab 5: Branding Settings -->
<div id="tab-settings" class="mm-tab-content" style="display: none;">
    <form action="{{ route('admin.arix.mailmanager.settings') }}" method="POST">
        {!! csrf_field() !!}
        <div class="mm-card">
            <h3 style="margin-top: 0; color: #fff; font-size: 17px; font-weight: 700; margin-bottom: 18px;">Email Branding & Master Layout</h3>

            <div class="mm-form-2col">
                <div class="form-group-custom">
                    <label for="brand_name">Brand / Company Name</label>
                    <input type="text" id="brand_name" name="brand_name" class="form-control-custom" value="{{ $settings['brand_name'] }}" />
                </div>
                <div class="form-group-custom">
                    <label for="brand_color">Brand Accent Color</label>
                    <input type="text" id="brand_color" name="brand_color" class="form-control-custom" value="{{ $settings['brand_color'] }}" />
                </div>
            </div>

            <div class="mm-form-2col">
                <div class="form-group-custom">
                    <label for="logo_url">Header Logo Image URL</label>
                    <input type="url" id="logo_url" name="logo_url" class="form-control-custom" value="{{ $settings['logo_url'] }}" placeholder="https://domain.com/logo.png" />
                </div>
                <div class="form-group-custom">
                    <label for="header_banner_url">Top Banner Image URL (Optional)</label>
                    <input type="url" id="header_banner_url" name="header_banner_url" class="form-control-custom" value="{{ $settings['header_banner_url'] }}" placeholder="https://domain.com/banner.png" />
                </div>
            </div>

            <div class="mm-form-2col">
                <div class="form-group-custom">
                    <label for="support_url">Support Desk URL</label>
                    <input type="url" id="support_url" name="support_url" class="form-control-custom" value="{{ $settings['support_url'] }}" placeholder="https://domain.com/support" />
                </div>
                <div class="form-group-custom">
                    <label for="discord_url">Discord Community URL</label>
                    <input type="url" id="discord_url" name="discord_url" class="form-control-custom" value="{{ $settings['discord_url'] }}" placeholder="https://discord.gg/invite" />
                </div>
            </div>

            <div class="form-group-custom">
                <label for="footer_disclaimer">Footer Legal Disclaimer</label>
                <textarea id="footer_disclaimer" name="footer_disclaimer" rows="2" class="form-control-custom">{{ $settings['footer_disclaimer'] }}</textarea>
            </div>

            <div class="form-group-custom">
                <label for="footer_copyright">Footer Copyright Text</label>
                <input type="text" id="footer_copyright" name="footer_copyright" class="form-control-custom" value="{{ $settings['footer_copyright'] }}" />
            </div>

            <hr style="margin: 20px 0; border-color: rgba(255,255,255,0.08);" />

            <h4 style="color: #fff; font-size: 15px; font-weight: 700; margin-bottom: 14px;">Throttled Batch Dispatching</h4>
            <div class="mm-form-2col">
                <div class="form-group-custom">
                    <label for="batch_size">Batch Chunk Size (Emails per batch)</label>
                    <input type="number" id="batch_size" name="batch_size" min="5" max="500" class="form-control-custom" value="{{ $settings['batch_size'] }}" />
                </div>
                <div class="form-group-custom">
                    <label for="batch_pause_seconds">Pause Between Batches (Seconds)</label>
                    <input type="number" id="batch_pause_seconds" name="batch_pause_seconds" min="0" max="60" class="form-control-custom" value="{{ $settings['batch_pause_seconds'] }}" />
                </div>
            </div>

            <button type="submit" class="button button-primary" style="margin-top: 12px;">Save Branding Settings</button>
        </div>
    </form>
</div>

<script>
    function switchTab(tabId, el) {
        document.querySelectorAll('.mm-tab-content').forEach(t => t.style.display = 'none');
        document.querySelectorAll('.mm-tab-btn').forEach(b => b.classList.remove('active'));
        
        const target = document.getElementById('tab-' + tabId);
        if (target) target.style.display = 'block';
        if (el) el.classList.add('active');

        if (tabId === 'preview') {
            setTimeout(function() {
                refreshLivePreview();
                if (typeof lucide !== 'undefined') {
                    lucide.createIcons();
                }
            }, 60);
        }
    }

    function handleTargetChange() {
        const val = document.querySelector('input[name="target_type"]:checked').value;
        document.getElementById('nodeFilterBlock').style.display = (val === 'nodes') ? 'block' : 'none';
        document.getElementById('eggFilterBlock').style.display = (val === 'eggs') ? 'block' : 'none';
        updateRecipientCount();
    }

    function updateRecipientCount() {
        const targetType = document.querySelector('input[name="target_type"]:checked').value;
        const excludeAdmins = document.getElementById('exclude_admins').checked;
        
        const nodeSelect = document.getElementById('node_ids');
        const nodeIds = Array.from(nodeSelect.selectedOptions).map(o => o.value);

        const eggSelect = document.getElementById('egg_ids');
        const eggIds = Array.from(eggSelect.selectedOptions).map(o => o.value);

        const badge = document.getElementById('countNumber');
        badge.innerText = 'Calculating...';

        fetch('{{ route('admin.arix.mailmanager.calculate-recipients') }}', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'X-CSRF-TOKEN': '{{ csrf_token() }}'
            },
            body: JSON.stringify({
                target_type: targetType,
                node_ids: nodeIds,
                egg_ids: eggIds,
                exclude_admins: excludeAdmins
            })
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                badge.innerText = data.count + ' recipient' + (data.count === 1 ? '' : 's');
            }
        })
        .catch(() => {
            badge.innerText = 'Error calculating';
        });
    }

    function insertPlaceholder(tag) {
        const textarea = document.getElementById('content_html');
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const text = textarea.value;
        textarea.value = text.substring(0, start) + tag + text.substring(end);
        textarea.focus();
        textarea.selectionStart = textarea.selectionEnd = start + tag.length;
    }

    function loadSelectedTemplate(templateId) {
        if (!templateId) return;
        fetch('/admin/arix/mail-manager/templates/' + templateId, {
            headers: { 'Accept': 'application/json' }
        })
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    document.getElementById('subject').value = data.template.subject;
                    document.getElementById('content_html').value = data.template.content_html;
                    refreshLivePreview();
                }
            });
    }

    function loadTemplateAndSwitch(templateId) {
        loadSelectedTemplate(templateId);
        document.getElementById('template_select').value = templateId;
        switchTab('compose', document.querySelectorAll('.mm-tab-btn')[0]);
    }

    function saveAsNewTemplate() {
        const name = document.getElementById('new_template_name').value.trim();
        const desc = document.getElementById('new_template_desc').value.trim();
        const subject = document.getElementById('subject').value.trim();
        const html = document.getElementById('content_html').value.trim();

        if (!name || !subject || !html) {
            alert('Please fill in Template Name, Subject, and Email Body HTML.');
            return;
        }

        fetch('{{ route('admin.arix.mailmanager.template.save') }}', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'X-CSRF-TOKEN': '{{ csrf_token() }}'
            },
            body: JSON.stringify({
                name: name,
                description: desc,
                subject: subject,
                content_html: html
            })
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                alert('Template saved successfully!');
                window.location.reload();
            } else {
                alert('Error: ' + data.message);
            }
        });
    }

    function deleteTemplate(id) {
        if (!confirm('Are you sure you want to delete this template?')) return;
        fetch('/admin/arix/mail-manager/templates/' + id, {
            method: 'DELETE',
            headers: {
                'Accept': 'application/json',
                'X-CSRF-TOKEN': '{{ csrf_token() }}'
            }
        })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                window.location.reload();
            } else {
                alert('Error: ' + data.message);
            }
        });
    }

    function sendTestEmail() {
        const email = document.getElementById('test_recipient').value.trim();
        const subject = document.getElementById('subject').value.trim();
        const html = document.getElementById('content_html').value.trim();
        const fromName = document.getElementById('from_name').value.trim();
        const replyTo = document.getElementById('reply_to').value.trim();

        if (!email || !subject || !html) {
            alert('Please enter Subject, Body HTML, and a valid Test Recipient address.');
            return;
        }

        fetch('{{ route('admin.arix.mailmanager.test-email') }}', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'X-CSRF-TOKEN': '{{ csrf_token() }}'
            },
            body: JSON.stringify({
                test_email: email,
                subject: subject,
                content_html: html,
                from_name: fromName,
                reply_to: replyTo
            })
        })
        .then(async res => {
            const data = await res.json().catch(() => ({ success: false, message: 'Server error (HTTP ' + res.status + ')' }));
            if (!res.ok && !data.message) {
                data.message = 'HTTP ' + res.status;
            }
            return data;
        })
        .then(data => {
            alert(data.message || (data.success ? 'Test email sent successfully!' : 'Failed to send test email.'));
        })
        .catch(err => {
            alert('Failed to send test email: ' + (err.message || err));
        });
    }

    let previewDebounceTimer = null;

    function refreshLivePreview() {
        const htmlInput = document.getElementById('content_html');
        const html = htmlInput ? htmlInput.value : '';
        const subjectInput = document.getElementById('subject');
        const fromNameInput = document.getElementById('from_name');
        const replyToInput = document.getElementById('reply_to');

        const subject = (subjectInput && subjectInput.value.trim()) ? subjectInput.value.trim() : 'Scheduled Node Maintenance Notice';
        const fromName = (fromNameInput && fromNameInput.value.trim()) ? fromNameInput.value.trim() : '{{ $settings['default_from_name'] ?: 'Support' }}';
        const replyTo = (replyToInput && replyToInput.value.trim()) ? replyToInput.value.trim() : '{{ $settings['default_reply_to'] ?: 'support@yourdomain.com' }}';

        const elSubject = document.getElementById('gmailHeaderSubject');
        if (elSubject) elSubject.textContent = subject;

        const elFromName = document.getElementById('gmailHeaderFromName');
        if (elFromName) elFromName.textContent = fromName;

        const elReplyTo = document.getElementById('gmailHeaderReplyTo');
        if (elReplyTo) elReplyTo.textContent = '<' + replyTo + '>';

        const elAvatar = document.getElementById('gmailSenderAvatar');
        if (elAvatar) elAvatar.textContent = (fromName.charAt(0) || 'A').toUpperCase();

        const spinner = document.getElementById('previewLoadingSpinner');
        if (spinner) spinner.style.display = 'flex';

        fetch('{{ route('admin.arix.mailmanager.preview') }}', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'X-CSRF-TOKEN': '{{ csrf_token() }}'
            },
            body: JSON.stringify({ content_html: html })
        })
        .then(res => res.json())
        .then(data => {
            if (data && data.html) {
                const iframe = document.getElementById('livePreviewIframe');
                if (iframe) {
                    iframe.srcdoc = data.html;
                    try {
                        const doc = iframe.contentWindow ? iframe.contentWindow.document : (iframe.contentDocument || null);
                        if (doc) {
                            doc.open();
                            doc.write(data.html);
                            doc.close();
                        }
                    } catch (e) {
                        // srcdoc handles fallback
                    }
                }
            }
        })
        .catch(err => {
            console.warn('Live preview refresh warning:', err);
        })
        .finally(() => {
            if (spinner) spinner.style.display = 'none';
        });
    }

    function debouncedRefreshLivePreview() {
        clearTimeout(previewDebounceTimer);
        previewDebounceTimer = setTimeout(refreshLivePreview, 400);
    }

    function setSimulatorView(view) {
        const wrapper = document.getElementById('previewFrameWrapper');
        const btnDesktop = document.getElementById('btnViewDesktop');
        const btnMobile = document.getElementById('btnViewMobile');
        const desktopBar = document.getElementById('desktopBrowserBar');
        const mobileBar = document.getElementById('mobilePhoneBar');

        if (view === 'mobile') {
            if (wrapper) wrapper.style.maxWidth = '390px';
            if (btnMobile) { btnMobile.className = 'button button-primary'; }
            if (btnDesktop) { btnDesktop.className = 'button button-secondary'; }
            if (desktopBar) desktopBar.style.display = 'none';
            if (mobileBar) mobileBar.style.display = 'flex';
        } else {
            if (wrapper) wrapper.style.maxWidth = '780px';
            if (btnDesktop) { btnDesktop.className = 'button button-primary'; }
            if (btnMobile) { btnMobile.className = 'button button-secondary'; }
            if (desktopBar) desktopBar.style.display = 'flex';
            if (mobileBar) mobileBar.style.display = 'none';
        }
    }

    function confirmBroadcast() {
        const count = document.getElementById('countNumber').innerText;
        return confirm('Are you sure you want to broadcast this email to ' + count + '? This action cannot be undone.');
    }

    // Initial count update and live preview on load
    document.addEventListener('DOMContentLoaded', function() {
        updateRecipientCount();
        refreshLivePreview();
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }

        ['content_html', 'subject', 'from_name', 'reply_to'].forEach(function(id) {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('input', debouncedRefreshLivePreview);
            }
        });
    });
</script>
@endsection
