@extends('layouts.arix', ['navbar' => 'trustpilot', 'sideEditor' => true])

@section('title')
    Arix Trustpilot Reviews
@endsection

@section('content')
    <form action="{{ route('admin.arix.trustpilot') }}" method="POST">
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
                <option value="3" @if($trustpilot_popup_frequency === 3) selected @endif>Every 3 Days</option>
                <option value="7" @if($trustpilot_popup_frequency === 7) selected @endif>Every 7 Days (Recommended)</option>
                <option value="14" @if($trustpilot_popup_frequency === 14) selected @endif>Every 14 Days</option>
                <option value="30" @if($trustpilot_popup_frequency === 30) selected @endif>Every 30 Days (Monthly)</option>
                <option value="60" @if($trustpilot_popup_frequency === 60) selected @endif>Every 60 Days</option>
            </select>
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

        <div class="floating-button">
            {!! csrf_field() !!}
            <button type="submit" class="button button-primary">Save Changes</button>
        </div>
    </form>
@endsection
