@extends('layouts.arix', ['navbar' => 'addons', 'sideEditor' => false])

@section('title')
    Arix Addons Settings
@endsection

@section('content')
    <form action="{{ route('admin.arix.addons') }}" method="POST" class="content-box content-box-wide">
        <div class="header">
            <p>Addons Management</p>
            <span class="description-text">Configure server addons including the Plugin Installer/Manager and Mod Installer/Manager, including which eggs display them.</span>
        </div>

        {{-- PLUGIN MANAGER SETTINGS --}}
        <x-arix.form-wrapper 
            title="Plugin Installer & Manager" 
            description="Allows users to browse and install plugins from Modrinth & SpigotMC, as well as enable, disable, and delete installed plugins."
        >
            <x-arix.switch 
                id="arix:plugins_enabled"
                name="arix:plugins_enabled"
                :value="$pluginsEnabled"
                label="Enable Plugin Manager"
                helpText="If disabled, the Plugins tab will be completely hidden from all servers." 
            />

            <x-arix.switch 
                hr="true"
                id="arix:plugins_all_minecraft"
                name="arix:plugins_all_minecraft"
                :value="$pluginsAllMinecraft"
                label="Show on All Minecraft Eggs"
                helpText="When enabled, any server with a Minecraft egg will show the Plugins tab automatically. When disabled, only the eggs selected below will show it." 
            />

            <div class="input-field hr" style="margin-top: 15px;">
                <label>Specific Allowed Eggs (Optional / Custom Filtering)</label>
                <small style="display:block;margin-bottom:10px;color:var(--gray400);">Select which eggs are permitted to display the Plugin Manager tab:</small>
                
                <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(280px, 1fr));gap:10px;max-height:220px;overflow-y:auto;background:var(--gray800);padding:14px;border-radius:var(--radiusInput);border:1px solid var(--gray600);">
                    @foreach($nests as $nest)
                        <div style="grid-column: 1 / -1; font-weight: 600; color: var(--primary); font-size: 11px; text-transform: uppercase; margin-top: 6px;">
                            {{ $nest->name }}
                        </div>
                        @foreach($nest->eggs as $egg)
                            <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--gray200);cursor:pointer;">
                                <input 
                                    type="checkbox" 
                                    name="arix:plugins_eggs[]" 
                                    value="{{ $egg->id }}"
                                    {{ in_array($egg->id, $pluginsEggs ?? []) ? 'checked' : '' }}
                                    style="width:16px;height:16px;accent-color:var(--primary);"
                                >
                                <span>{{ $egg->name }} <span style="font-size:11px;color:var(--gray400);">(#{{ $egg->id }})</span></span>
                            </label>
                        @endforeach
                    @endforeach
                </div>
            </div>
        </x-arix.form-wrapper>

        {{-- MOD MANAGER SETTINGS --}}
        <x-arix.form-wrapper 
            title="Mod Installer & Manager" 
            description="Allows users to browse and install mods from Modrinth (with Forge, Fabric, NeoForge, Quilt filters), as well as toggle and delete installed mods."
        >
            <x-arix.switch 
                id="arix:mods_enabled"
                name="arix:mods_enabled"
                :value="$modsEnabled"
                label="Enable Mod Manager"
                helpText="If disabled, the Mods tab will be completely hidden from all servers." 
            />

            <x-arix.switch 
                hr="true"
                id="arix:mods_all_minecraft"
                name="arix:mods_all_minecraft"
                :value="$modsAllMinecraft"
                label="Show on All Minecraft Eggs"
                helpText="When enabled, any server with a Minecraft egg will show the Mods tab. When disabled, only the eggs selected below will show it." 
            />

            <div class="input-field hr" style="margin-top: 15px;">
                <label>Specific Allowed Eggs (Optional / Custom Filtering)</label>
                <small style="display:block;margin-bottom:10px;color:var(--gray400);">Select which eggs are permitted to display the Mod Manager tab:</small>
                
                <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(280px, 1fr));gap:10px;max-height:220px;overflow-y:auto;background:var(--gray800);padding:14px;border-radius:var(--radiusInput);border:1px solid var(--gray600);">
                    @foreach($nests as $nest)
                        <div style="grid-column: 1 / -1; font-weight: 600; color: var(--primary); font-size: 11px; text-transform: uppercase; margin-top: 6px;">
                            {{ $nest->name }}
                        </div>
                        @foreach($nest->eggs as $egg)
                            <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--gray200);cursor:pointer;">
                                <input 
                                    type="checkbox" 
                                    name="arix:mods_eggs[]" 
                                    value="{{ $egg->id }}"
                                    {{ in_array($egg->id, $modsEggs ?? []) ? 'checked' : '' }}
                                    style="width:16px;height:16px;accent-color:var(--primary);"
                                >
                                <span>{{ $egg->name }} <span style="font-size:11px;color:var(--gray400);">(#{{ $egg->id }})</span></span>
                            </label>
                        @endforeach
                    @endforeach
                </div>
            </div>
        </x-arix.form-wrapper>

        <div class="floating-button">
            {!! csrf_field() !!}
            <button type="submit" class="button button-primary">Save changes</button>
        </div>
    </form>
@endsection
