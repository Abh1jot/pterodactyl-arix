@extends('layouts.arix', ['navbar' => 'trustpilot', 'sideEditor' => true])

@section('title')
    Arix Trustpilot Reviews
@endsection

@section('content')
    <form id="trustpilotForm" action="{{ route('admin.arix.trustpilot') }}" method="POST">
        <div class="header">
            <p>Trustpilot Review Booster</p>
            <span class="description-text">Collect genuine Trustpilot reviews from your panel users with a customizable floating review button and periodic smart popup prompt.</span>
        </div>

        <div>
            <p class="subtitle">Review Destination</p>
            <x-arix.callout
                message="Enter your official Trustpilot business profile URL (e.g. https://www.trustpilot.com/evaluate/yourdomain.com)."
            />
        </div>

        <div class="input-field" style="margin-top: 14px;">
            <label for="trustpilot_url">Trustpilot Profile / Review URL</label>
            <input 
                type="url" 
                id="trustpilot_url" 
                name="trustpilot_url" 
                value="{{ old('trustpilot_url', $trustpilot_url) }}" 
                placeholder="https://www.trustpilot.com/evaluate/yourdomain.com"
                class="form-control"
            />
        </div>

        <hr style="margin: 24px 0; border-color: rgba(255,255,255,0.08);" />

        <div>
            <p class="subtitle">1. Floating Review Button</p>
        </div>

        <x-arix.switch 
            id="trustpilot_button_enabled"
            name="trustpilot_button_enabled"
            :value="$trustpilot_button_enabled ? 'true' : 'false'"
            label="Enable Floating Review Button"
            helpText="Display a sleek pill-shaped review button on the client dashboard."
        />

        <div class="input-field" style="margin-top: 12px;">
            <label for="trustpilot_button_text">Button Label</label>
            <input 
                type="text" 
                id="trustpilot_button_text" 
                name="trustpilot_button_text" 
                value="{{ old('trustpilot_button_text', $trustpilot_button_text) }}" 
                placeholder="Review us on Trustpilot"
                class="form-control"
            />
        </div>

        <div class="input-field" style="margin-top: 12px;">
            <label for="trustpilot_button_action">Button Click Action</label>
            <select id="trustpilot_button_action" name="trustpilot_button_action" class="form-control">
                <option value="modal" @if(($trustpilot_button_action ?? 'modal') === 'modal') selected @endif>Open Review Prompt Modal (Recommended - instant on-demand popup)</option>
                <option value="url" @if(($trustpilot_button_action ?? 'modal') === 'url') selected @endif>Open Trustpilot URL Directly in New Tab</option>
            </select>
            <small style="color: rgba(255,255,255,0.5); display: block; margin-top: 4px;">Opening the modal displays the 5-star graphic, custom heading, and reminder notice before sending them to Trustpilot.</small>
        </div>

        <div class="input-field" style="margin-top: 12px;">
            <label for="trustpilot_button_position">Button Position</label>
            <select id="trustpilot_button_position" name="trustpilot_button_position" class="form-control">
                <option value="bottom-right" @if($trustpilot_button_position === 'bottom-right') selected @endif>Bottom Right</option>
                <option value="bottom-left" @if($trustpilot_button_position === 'bottom-left') selected @endif>Bottom Left</option>
                <option value="top-right" @if($trustpilot_button_position === 'top-right') selected @endif>Top Right</option>
                <option value="top-left" @if($trustpilot_button_position === 'top-left') selected @endif>Top Left</option>
            </select>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; margin-top: 12px;">
            <x-arix.color-input
                id="trustpilot_button_bg" 
                name="trustpilot_button_bg"
                :value="$trustpilot_button_bg"
                label="Button Background"
            />
            <x-arix.color-input
                id="trustpilot_button_fg" 
                name="trustpilot_button_fg"
                :value="$trustpilot_button_fg"
                label="Button Text Color"
            />
        </div>

        <hr style="margin: 24px 0; border-color: rgba(255,255,255,0.08);" />

        <div>
            <p class="subtitle">2. Periodic Smart Review Prompt Modal</p>
        </div>

        <x-arix.switch 
            id="trustpilot_popup_enabled"
            name="trustpilot_popup_enabled"
            :value="$trustpilot_popup_enabled ? 'true' : 'false'"
            label="Enable Periodic Review Popup"
            helpText="Automatically prompts active clients to leave a review after a set interval."
        />

        <div class="input-field" style="margin-top: 12px;">
            <label for="trustpilot_popup_frequency">Prompt Frequency (Days per user)</label>
            <select id="trustpilot_popup_frequency" name="trustpilot_popup_frequency" class="form-control">
                <option value="1" @if($trustpilot_popup_frequency === 1) selected @endif>Every 1 Day (Daily)</option>
                <option value="2" @if($trustpilot_popup_frequency === 2) selected @endif>Every 2 Days</option>
                <option value="3" @if($trustpilot_popup_frequency === 3) selected @endif>Every 3 Days</option>
                <option value="5" @if($trustpilot_popup_frequency === 5) selected @endif>Every 5 Days</option>
                <option value="7" @if($trustpilot_popup_frequency === 7) selected @endif>Every 7 Days (Recommended)</option>
                <option value="14" @if($trustpilot_popup_frequency === 14) selected @endif>Every 14 Days</option>
                <option value="30" @if($trustpilot_popup_frequency === 30) selected @endif>Every 30 Days (Monthly)</option>
                <option value="60" @if($trustpilot_popup_frequency === 60) selected @endif>Every 60 Days</option>
            </select>
            <small style="color: rgba(255,255,255,0.5); display: block; margin-top: 4px;">When clients open the panel after this many days have elapsed, the review popup will reappear.</small>
        </div>

        <div class="input-field" style="margin-top: 12px;">
            <label for="trustpilot_popup_title">Popup Heading</label>
            <input 
                type="text" 
                id="trustpilot_popup_title" 
                name="trustpilot_popup_title" 
                value="{{ old('trustpilot_popup_title', $trustpilot_popup_title) }}" 
                placeholder="Enjoying our server hosting?"
                class="form-control"
            />
        </div>

        <div class="input-field" style="margin-top: 12px;">
            <label for="trustpilot_popup_message">Popup Body Text</label>
            <textarea 
                id="trustpilot_popup_message" 
                name="trustpilot_popup_message" 
                rows="3" 
                class="form-control"
                style="resize: vertical;"
            >{{ old('trustpilot_popup_message', $trustpilot_popup_message) }}</textarea>
        </div>

        <div class="input-field" style="margin-top: 12px;">
            <label for="trustpilot_popup_dismiss">Dismiss Button Text</label>
            <input 
                type="text" 
                id="trustpilot_popup_dismiss" 
                name="trustpilot_popup_dismiss" 
                value="{{ old('trustpilot_popup_dismiss', $trustpilot_popup_dismiss) }}" 
                placeholder="Maybe Later"
                class="form-control"
            />
        </div>

        <hr style="margin: 28px 0; border-color: rgba(255,255,255,0.08);" />

        <!-- 3. Timer Control Center & Diagnostics -->
        <div>
            <p class="subtitle">3. Review Booster Control & Timer Tools</p>
            <span class="description-text">Test the popup immediately, inspect countdown schedules, or reset the prompt timer for all users.</span>
        </div>

        <div style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 12px; padding: 18px; margin-top: 14px;">
            <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 14px; margin-bottom: 16px;">
                <div>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: {{ $trustpilot_popup_enabled ? '#00b67a' : '#AA2A2A' }}; box-shadow: 0 0 10px {{ $trustpilot_popup_enabled ? '#00b67a' : '#AA2A2A' }};"></span>
                        <strong style="color: #fff; font-size: 14px;">Popup Status: {{ $trustpilot_popup_enabled ? 'Active (Reappears every ' . $trustpilot_popup_frequency . ' days)' : 'Disabled' }}</strong>
                    </div>
                    <div id="deviceTimerStatus" style="font-size: 12px; color: rgba(255,255,255,0.6); margin-top: 6px;">
                        <i class="fa-solid fa-spinner fa-spin"></i> Checking device timer status...
                    </div>
                </div>

                <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                    <button type="button" id="btnPreviewPopup" class="button" style="background: #00b67a; color: #fff; font-size: 12px; padding: 7px 14px; display: inline-flex; align-items: center; gap: 6px; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
                        <i class="fa-solid fa-eye"></i> Show Popup Now (Preview)
                    </button>
                    <button type="button" id="btnResetLocalTimer" class="button" style="background: rgba(255,255,255,0.1); color: #fff; font-size: 12px; padding: 7px 14px; display: inline-flex; align-items: center; gap: 6px; border: none; border-radius: 6px; cursor: pointer; font-weight: 500;">
                        <i class="fa-solid fa-clock-rotate-left"></i> Reset My Browser Timer
                    </button>
                </div>
            </div>

            <div style="border-top: 1px solid rgba(255,255,255,0.06); padding-top: 14px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px;">
                <div style="max-width: 520px;">
                    <strong style="color: #e2e8f0; font-size: 13px;"><i class="fa-solid fa-users" style="margin-right: 6px; color: #38bdf8;"></i>Reset Prompt Timer for All Users</strong>
                    <p style="font-size: 11px; color: rgba(255,255,255,0.5); margin: 3px 0 0 0; line-height: 1.4;">
                        Bumps the server prompt cycle version (current: <code style="color: #38bdf8; font-size: 10px;">cycle_{{ $trustpilot_prompt_version }}</code>). When users open the panel, their local countdown is reset and the review modal will reappear immediately.
                    </p>
                </div>
                <div>
                    <button type="button" id="btnResetAllTimers" class="button" style="background: rgba(239, 68, 68, 0.15); border: 1px solid rgba(239, 68, 68, 0.3); color: #f87171; font-size: 12px; padding: 7px 14px; border-radius: 6px; cursor: pointer; font-weight: 600; display: inline-flex; align-items: center; gap: 6px;">
                        <i class="fa-solid fa-bolt"></i> Reset All Users' Timers
                    </button>
                </div>
            </div>
        </div>

        <div class="floating-button">
            {!! csrf_field() !!}
            <button type="submit" class="button button-primary">Save Changes</button>
        </div>
    </form>

    <!-- Hidden Form for Resetting All Timers -->
    <form id="formResetAllTimers" action="{{ route('admin.arix.trustpilot.reset-timers') }}" method="POST" style="display: none;">
        {!! csrf_field() !!}
    </form>

    <!-- Admin Interactive Live Preview Modal -->
    <div id="trustpilotPreviewModal" style="display: none; position: fixed; inset: 0; z-index: 99999; background: rgba(0,0,0,0.75); backdrop-filter: blur(8px); align-items: center; justify-content: center; padding: 16px;">
        <div style="background: #1d1d37; border: 1px solid rgba(255,255,255,0.12); border-radius: 16px; width: 100%; max-width: 480px; padding: 28px 24px; text-align: center; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5); position: relative; animation: modalFadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1);">
            <button type="button" id="btnClosePreviewModal" style="position: absolute; top: 14px; right: 14px; background: transparent; border: none; color: rgba(255,255,255,0.4); font-size: 18px; cursor: pointer;">
                <i class="fa-solid fa-xmark"></i>
            </button>

            <!-- 5 Star Graphic -->
            <div style="display: flex; justify-content: center; gap: 6px; margin-bottom: 16px;">
                @for ($i = 0; $i < 5; $i++)
                    <div style="width: 32px; height: 32px; border-radius: 4px; background: #00b67a; color: #fff; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,182,122,0.3);">
                        <svg style="width: 18px; height: 18px;" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                        </svg>
                    </div>
                @endfor
            </div>

            <h3 id="previewTitle" style="color: #fff; font-size: 18px; font-weight: 700; margin: 0 0 8px 0;">{{ $trustpilot_popup_title }}</h3>
            <p id="previewMessage" style="color: rgba(255,255,255,0.75); font-size: 13px; line-height: 1.5; margin: 0 0 14px 0;">{{ $trustpilot_popup_message }}</p>

            <p id="previewFrequencyText" style="color: rgba(255,255,255,0.45); font-size: 11px; margin: 0 0 20px 0;">
                You will be reminded again in <strong style="color: rgba(255,255,255,0.85);">{{ $trustpilot_popup_frequency }} {{ $trustpilot_popup_frequency === 1 ? 'day' : 'days' }}</strong>.
            </p>

            <div style="display: flex; flex-direction: column; sm:flex-direction: row; gap: 10px; justify-content: center; align-items: center;">
                <button type="button" id="previewDismissBtn" style="background: transparent; border: none; color: rgba(255,255,255,0.5); font-size: 12px; cursor: pointer; padding: 8px 14px;">
                    {{ $trustpilot_popup_dismiss }}
                </button>
                <button type="button" id="previewActionBtn" style="background: {{ $trustpilot_button_bg }}; color: #fff; border: none; border-radius: 8px; font-size: 13px; font-weight: 700; padding: 10px 20px; display: inline-flex; align-items: center; gap: 8px; cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.3);">
                    <svg style="width: 16px; height: 16px;" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                    </svg>
                    Write a Review on Trustpilot
                </button>
            </div>
        </div>
    </div>

    <style>
        @keyframes modalFadeIn {
            from { opacity: 0; transform: scale(0.95); }
            to { opacity: 1; transform: scale(1); }
        }
    </style>

    <script>
        document.addEventListener('DOMContentLoaded', function () {
            var STORAGE_KEY_LAST = 'arix_tp_last_prompt';
            var freqSelect = document.getElementById('trustpilot_popup_frequency');
            var statusEl = document.getElementById('deviceTimerStatus');
            var previewModal = document.getElementById('trustpilotPreviewModal');
            var btnPreview = document.getElementById('btnPreviewPopup');
            var btnClosePreview = document.getElementById('btnClosePreviewModal');
            var btnPreviewDismiss = document.getElementById('previewDismissBtn');
            var btnResetLocal = document.getElementById('btnResetLocalTimer');
            var btnResetAll = document.getElementById('btnResetAllTimers');

            function updateDeviceStatus() {
                try {
                    var freqDays = parseInt(freqSelect.value, 10) || 7;
                    var intervalMs = freqDays * 24 * 60 * 60 * 1000;
                    var lastPromptStr = localStorage.getItem(STORAGE_KEY_LAST);
                    var now = Date.now();

                    if (!lastPromptStr) {
                        statusEl.innerHTML = '<span style="color: #38bdf8;"><i class="fa-solid fa-circle-check"></i> Device Status: <strong>Ready to show immediately on panel open</strong> (Never prompted on this browser).</span>';
                        return;
                    }

                    var lastPrompt = parseInt(lastPromptStr, 10);
                    if (isNaN(lastPrompt) || lastPrompt > now) {
                        statusEl.innerHTML = '<span style="color: #38bdf8;"><i class="fa-solid fa-circle-check"></i> Device Status: <strong>Ready to show immediately on panel open</strong>.</span>';
                        return;
                    }

                    var elapsed = now - lastPrompt;
                    var remainingMs = intervalMs - elapsed;

                    if (remainingMs <= 0) {
                        statusEl.innerHTML = '<span style="color: #00b67a;"><i class="fa-solid fa-circle-check"></i> Device Status: <strong>Ready to popup on next panel open</strong> (' + Math.floor(elapsed / (24*60*60*1000)) + ' days since last prompt).</span>';
                    } else {
                        var remDays = Math.floor(remainingMs / (24 * 60 * 60 * 1000));
                        var remHours = Math.floor((remainingMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
                        var remMins = Math.floor((remainingMs % (60 * 60 * 1000)) / (60 * 1000));

                        var countdownText = remDays > 0 
                            ? remDays + ' day(s) and ' + remHours + ' hour(s)' 
                            : remHours + ' hour(s) and ' + remMins + ' min(s)';

                        statusEl.innerHTML = '<span style="color: #fbbf24;"><i class="fa-solid fa-hourglass-half"></i> Next popup on this browser in: <strong>' + countdownText + '</strong> (Scheduled every ' + freqDays + ' days).</span>';
                    }
                } catch (e) {
                    statusEl.innerHTML = '<span style="color: rgba(255,255,255,0.6);">Timer schedule active.</span>';
                }
            }

            updateDeviceStatus();
            if (freqSelect) {
                freqSelect.addEventListener('change', updateDeviceStatus);
            }

            // Preview Modal
            if (btnPreview && previewModal) {
                btnPreview.addEventListener('click', function () {
                    // Sync current input values into preview modal
                    var titleInput = document.getElementById('trustpilot_popup_title');
                    var msgInput = document.getElementById('trustpilot_popup_message');
                    var dismissInput = document.getElementById('trustpilot_popup_dismiss');
                    var bgInput = document.getElementById('trustpilot_button_bg');
                    var freqDays = parseInt(freqSelect.value, 10) || 7;

                    if (titleInput) document.getElementById('previewTitle').innerText = titleInput.value || 'Enjoying our server hosting?';
                    if (msgInput) document.getElementById('previewMessage').innerText = msgInput.value || 'We would really appreciate it if you could take 30 seconds to leave us a quick review on Trustpilot!';
                    if (dismissInput) document.getElementById('previewDismissBtn').innerText = dismissInput.value || 'Maybe Later';
                    if (bgInput) document.getElementById('previewActionBtn').style.backgroundColor = bgInput.value || '#00b67a';
                    document.getElementById('previewFrequencyText').innerHTML = 'You will be reminded again in <strong style="color: rgba(255,255,255,0.85);">' + freqDays + ' ' + (freqDays === 1 ? 'day' : 'days') + '</strong>.';

                    previewModal.style.display = 'flex';
                });
            }

            function closePreview() {
                if (previewModal) previewModal.style.display = 'none';
            }

            if (btnClosePreview) btnClosePreview.addEventListener('click', closePreview);
            if (btnPreviewDismiss) btnPreviewDismiss.addEventListener('click', closePreview);
            if (previewModal) {
                previewModal.addEventListener('click', function (e) {
                    if (e.target === previewModal) closePreview();
                });
            }

            // Reset My Browser Timer
            if (btnResetLocal) {
                btnResetLocal.addEventListener('click', function () {
                    try {
                        localStorage.removeItem(STORAGE_KEY_LAST);
                        localStorage.removeItem('arix_tp_prompt_version');
                        updateDeviceStatus();
                        if (window.swal) {
                            swal({
                                title: "Browser Timer Reset!",
                                text: "The review prompt timer on this browser has been cleared. The review popup will show immediately when you open or reload the panel dashboard.",
                                type: "success"
                            });
                        } else {
                            alert("Browser timer cleared! The popup will show immediately next time you open the dashboard.");
                        }
                    } catch (e) {
                        alert("Timer reset: " + e.message);
                    }
                });
            }

            // Reset All Users' Timers
            if (btnResetAll) {
                btnResetAll.addEventListener('click', function () {
                    var confirmMsg = "Are you sure you want to reset the review prompt timer for ALL panel users? Every active user will see the review popup on their next visit.";
                    if (window.swal) {
                        swal({
                            title: "Reset All Users' Timers?",
                            text: confirmMsg,
                            type: "warning",
                            showCancelButton: true,
                            confirmButtonColor: "#ef4444",
                            confirmButtonText: "Yes, Reset For All Users",
                            closeOnConfirm: false
                        }, function () {
                            document.getElementById('formResetAllTimers').submit();
                        });
                    } else if (confirm(confirmMsg)) {
                        document.getElementById('formResetAllTimers').submit();
                    }
                });
            }
        });
    </script>
@endsection
