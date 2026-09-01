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

        {{-- WORLD MANAGER SETTINGS --}}
        <x-arix.form-wrapper 
            title="Minecraft World Manager" 
            description="Allows users to scan, generate new worlds with seeds/types, backup/zip worlds, switch active world in server.properties, and delete worlds."
        >
            <x-arix.switch 
                id="arix:worlds_enabled"
                name="arix:worlds_enabled"
                :value="$worldsEnabled"
                label="Enable World Manager"
                helpText="If disabled, the Worlds tab will be completely hidden from all servers." 
            />

            <x-arix.switch 
                hr="true"
                id="arix:worlds_all_minecraft"
                name="arix:worlds_all_minecraft"
                :value="$worldsAllMinecraft"
                label="Show on All Minecraft Eggs"
                helpText="When enabled, any server with a Minecraft egg will show the Worlds tab. When disabled, only the eggs selected below will show it." 
            />

            <div class="input-field hr" style="margin-top: 15px;">
                <label>Specific Allowed Eggs (Optional / Custom Filtering)</label>
                <small style="display:block;margin-bottom:10px;color:var(--gray400);">Select which eggs are permitted to display the World Manager tab:</small>
                
                <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(280px, 1fr));gap:10px;max-height:220px;overflow-y:auto;background:var(--gray800);padding:14px;border-radius:var(--radiusInput);border:1px solid var(--gray600);">
                    @foreach($nests as $nest)
                        <div style="grid-column: 1 / -1; font-weight: 600; color: var(--primary); font-size: 11px; text-transform: uppercase; margin-top: 6px;">
                            {{ $nest->name }}
                        </div>
                        @foreach($nest->eggs as $egg)
                            <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--gray200);cursor:pointer;">
                                <input 
                                    type="checkbox" 
                                    name="arix:worlds_eggs[]" 
                                    value="{{ $egg->id }}"
                                    {{ in_array($egg->id, $worldsEggs ?? []) ? 'checked' : '' }}
                                    style="width:16px;height:16px;accent-color:var(--primary);"
                                >
                                <span>{{ $egg->name }} <span style="font-size:11px;color:var(--gray400);">(#{{ $egg->id }})</span></span>
                            </label>
                        @endforeach
                    @endforeach
                </div>
            </div>
        </x-arix.form-wrapper>

        {{-- VANILLA TWEAKS SETTINGS --}}
        <x-arix.form-wrapper 
            title="Vanilla Tweaks & Datapack Installer" 
            description="Allows users to install curated Hermitcraft and survival datapacks (multiplayer sleep, armor statues, player head drops, etc.) directly into their active world's datapacks folder."
        >
            <x-arix.switch 
                id="arix:vanillatweaks_enabled"
                name="arix:vanillatweaks_enabled"
                :value="$vanillatweaksEnabled"
                label="Enable Vanilla Tweaks Installer"
                helpText="If disabled, the Vanilla Tweaks tab will be completely hidden from all servers." 
            />

            <x-arix.switch 
                hr="true"
                id="arix:vanillatweaks_all_minecraft"
                name="arix:vanillatweaks_all_minecraft"
                :value="$vanillatweaksAllMinecraft"
                label="Show on All Minecraft Eggs"
                helpText="When enabled, any server with a Minecraft egg will show the Vanilla Tweaks tab. When disabled, only the eggs selected below will show it." 
            />

            <div class="input-field hr" style="margin-top: 15px;">
                <label>Specific Allowed Eggs (Optional / Custom Filtering)</label>
                <small style="display:block;margin-bottom:10px;color:var(--gray400);">Select which eggs are permitted to display the Vanilla Tweaks tab:</small>
                
                <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(280px, 1fr));gap:10px;max-height:220px;overflow-y:auto;background:var(--gray800);padding:14px;border-radius:var(--radiusInput);border:1px solid var(--gray600);">
                    @foreach($nests as $nest)
                        <div style="grid-column: 1 / -1; font-weight: 600; color: var(--primary); font-size: 11px; text-transform: uppercase; margin-top: 6px;">
                            {{ $nest->name }}
                        </div>
                        @foreach($nest->eggs as $egg)
                            <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--gray200);cursor:pointer;">
                                <input 
                                    type="checkbox" 
                                    name="arix:vanillatweaks_eggs[]" 
                                    value="{{ $egg->id }}"
                                    {{ in_array($egg->id, $vanillatweaksEggs ?? []) ? 'checked' : '' }}
                                    style="width:16px;height:16px;accent-color:var(--primary);"
                                >
                                <span>{{ $egg->name }} <span style="font-size:11px;color:var(--gray400);">(#{{ $egg->id }})</span></span>
                            </label>
                        @endforeach
                    @endforeach
                </div>
            </div>
        </x-arix.form-wrapper>

        {{-- VERSION CHANGER SETTINGS --}}
        <x-arix.form-wrapper 
            title="Minecraft Version & Software Changer" 
            description="Allows users to switch server software (Purpur, Paper, Fabric, Vanilla) and download specific release builds with 1-click installation and automatic startup jar linking."
        >
            <x-arix.switch 
                id="arix:versions_enabled"
                name="arix:versions_enabled"
                :value="$versionsEnabled"
                label="Enable Version Changer"
                helpText="If disabled, the Version Changer tab will be completely hidden from all servers." 
            />

            <x-arix.switch 
                hr="true"
                id="arix:versions_all_minecraft"
                name="arix:versions_all_minecraft"
                :value="$versionsAllMinecraft"
                label="Show on All Minecraft Eggs"
                helpText="When enabled, any server with a Minecraft egg will show the Version Changer tab. When disabled, only the eggs selected below will show it." 
            />

            <div class="input-field hr" style="margin-top: 15px;">
                <label>Specific Allowed Eggs (Optional / Custom Filtering)</label>
                <small style="display:block;margin-bottom:10px;color:var(--gray400);">Select which eggs are permitted to display the Version Changer tab:</small>
                
                <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(280px, 1fr));gap:10px;max-height:220px;overflow-y:auto;background:var(--gray800);padding:14px;border-radius:var(--radiusInput);border:1px solid var(--gray600);">
                    @foreach($nests as $nest)
                        <div style="grid-column: 1 / -1; font-weight: 600; color: var(--primary); font-size: 11px; text-transform: uppercase; margin-top: 6px;">
                            {{ $nest->name }}
                        </div>
                        @foreach($nest->eggs as $egg)
                            <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--gray200);cursor:pointer;">
                                <input 
                                    type="checkbox" 
                                    name="arix:versions_eggs[]" 
                                    value="{{ $egg->id }}"
                                    {{ in_array($egg->id, $versionsEggs ?? []) ? 'checked' : '' }}
                                    style="width:16px;height:16px;accent-color:var(--primary);"
                                >
                                <span>{{ $egg->name }} <span style="font-size:11px;color:var(--gray400);">(#{{ $egg->id }})</span></span>
                            </label>
                        @endforeach
                    @endforeach
                </div>
            </div>
        </x-arix.form-wrapper>

        {{-- PLAYER MANAGER SETTINGS --}}
        <x-arix.form-wrapper 
            title="Minecraft Player Manager" 
            description="Control Player Manager addon availability, skin rendering, Bedrock/Java support, inventory viewing, and player moderation."
        >
            <x-arix.switch 
                id="arix:players_enabled"
                name="arix:players_enabled"
                :value="$playersEnabled"
                label="Enable Player Manager"
                helpText="If disabled, the Players tab will be completely hidden from all servers." 
            />

            <x-arix.switch 
                hr="true"
                id="arix:players_all_minecraft"
                name="arix:players_all_minecraft"
                :value="$playersAllMinecraft"
                label="Show on All Minecraft Eggs"
                helpText="When enabled, any server with a Minecraft egg will show the Players tab. When disabled, only the eggs selected below will show it." 
            />

            <div class="input-field hr" style="margin-top: 15px;">
                <label>Specific Allowed Eggs (Optional / Custom Filtering)</label>
                <small style="display:block;margin-bottom:10px;color:var(--gray400);">Select which eggs are permitted to display the Player Manager tab:</small>
                
                <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(280px, 1fr));gap:10px;max-height:220px;overflow-y:auto;background:var(--gray800);padding:14px;border-radius:var(--radiusInput);border:1px solid var(--gray600);">
                    @foreach($nests as $nest)
                        <div style="grid-column: 1 / -1; font-weight: 600; color: var(--primary); font-size: 11px; text-transform: uppercase; margin-top: 6px;">
                            {{ $nest->name }}
                        </div>
                        @foreach($nest->eggs as $egg)
                            <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--gray200);cursor:pointer;">
                                <input 
                                    type="checkbox" 
                                    name="arix:players_eggs[]" 
                                    value="{{ $egg->id }}"
                                    {{ in_array($egg->id, $playersEggs ?? []) ? 'checked' : '' }}
                                    style="width:16px;height:16px;accent-color:var(--primary);"
                                >
                                <span>{{ $egg->name }} <span style="font-size:11px;color:var(--gray400);">(#{{ $egg->id }})</span></span>
                            </label>
                        @endforeach
                    @endforeach
                </div>
            </div>
        </x-arix.form-wrapper>

        {{-- EGG IMPORTER UTILITY --}}
        <x-arix.form-wrapper 
            title="Minecraft Software Eggs Auto-Importer" 
            description="Automatically downloads, imports, or updates official eggs for Paper, Purpur, Fabric, Forge, Bedrock, Velocity, BungeeCord, Sponge, and Vanilla directly into your Minecraft Nest."
        >
            <div style="display:flex;align-items:center;justify-content:space-between;gap:15px;background:var(--gray800);padding:16px;border-radius:var(--radiusInput);border:1px solid var(--gray600);">
                <div>
                    <div style="font-weight:600;font-size:14px;color:var(--gray100);">Auto-Import Minecraft Eggs</div>
                    <div style="font-size:12px;color:var(--gray400);margin-top:3px;">
                        Scans bundled seed eggs (Purpur, Paper, Fabric, Forge, Bedrock, Velocity, BungeeCord, Vanilla, Sponge) and registers them to your "Minecraft" Nest so the Version Changer can switch server eggs automatically.
                    </div>
                </div>
                <button 
                    type="button"
                    onclick="if(confirm('Import/update all Minecraft software eggs into your panel now?')) document.getElementById('arix-import-eggs-form').submit();"
                    class="button button-secondary"
                    style="white-space:nowrap;background:linear-gradient(135deg, var(--primary) 0%, #6366f1 100%);color:#fff;border:none;padding:8px 18px;border-radius:6px;cursor:pointer;font-weight:600;"
                >
                    <i class="ri-download-cloud-2-line" style="margin-right:6px;"></i> Import Eggs to Nest
                </button>
            </div>
        </x-arix.form-wrapper>

        <div class="floating-button">
            {!! csrf_field() !!}
            <button type="submit" class="button button-primary">Save changes</button>
        </div>
    </form>

    <form id="arix-import-eggs-form" action="{{ route('admin.arix.addons.import-eggs') }}" method="POST" style="display:none;">
        {!! csrf_field() !!}
    </form>
@endsection
