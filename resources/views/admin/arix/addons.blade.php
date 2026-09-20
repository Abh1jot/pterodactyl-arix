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

        {{-- VISUAL SERVER.PROPERTIES MANAGER SETTINGS --}}
        <x-arix.form-wrapper 
            title="Minecraft server.properties Manager" 
            description="Allows Minecraft server owners to visually configure server.properties with categorized settings, colorized MOTD preview, and instant redirection from File Manager."
        >
            <x-arix.switch 
                id="arix:properties_enabled"
                name="arix:properties_enabled"
                :value="$propertiesEnabled"
                label="Enable server.properties Manager"
                helpText="If disabled, the Properties tab and File Manager redirection will be disabled." 
            />

            <x-arix.switch 
                hr="true"
                id="arix:properties_all_minecraft"
                name="arix:properties_all_minecraft"
                :value="$propertiesAllMinecraft"
                label="Show on All Minecraft Eggs"
                helpText="When enabled, any server with a Minecraft egg will show the Properties tab. When disabled, only the eggs selected below will show it." 
            />

            <div class="input-field hr" style="margin-top: 15px;">
                <label>Specific Allowed Eggs (Optional / Custom Filtering)</label>
                <small style="display:block;margin-bottom:10px;color:var(--gray400);">Select which eggs are permitted to display the Properties Manager tab:</small>
                
                <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(280px, 1fr));gap:10px;max-height:220px;overflow-y:auto;background:var(--gray800);padding:14px;border-radius:var(--radiusInput);border:1px solid var(--gray600);">
                    @foreach($nests as $nest)
                        <div style="grid-column: 1 / -1; font-weight: 600; color: var(--primary); font-size: 11px; text-transform: uppercase; margin-top: 6px;">
                            {{ $nest->name }}
                        </div>
                        @foreach($nest->eggs as $egg)
                            <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--gray200);cursor:pointer;">
                                <input 
                                    type="checkbox" 
                                    name="arix:properties_eggs[]" 
                                    value="{{ $egg->id }}"
                                    {{ in_array($egg->id, $propertiesEggs ?? []) ? 'checked' : '' }}
                                    style="width:16px;height:16px;accent-color:var(--primary);"
                                >
                                <span>{{ $egg->name }} <span style="font-size:11px;color:var(--gray400);">(#{{ $egg->id }})</span></span>
                            </label>
                        @endforeach
                    @endforeach
                </div>
            </div>
        </x-arix.form-wrapper>

        {{-- MINECRAFT SERVER ICON UPLOADER SETTINGS --}}
        <x-arix.form-wrapper 
            title="Minecraft Server Icon Uploader" 
            description="Adds a 1-click 'Set Server Icon' button to the File Manager with strict 64x64 pixel validation, canvas auto-resizer, and server restart trigger."
        >
            <x-arix.switch 
                id="arix:server_icon_enabled"
                name="arix:server_icon_enabled"
                :value="$serverIconEnabled"
                label="Enable Server Icon Uploader"
                helpText="If disabled, the Server Icon button in the File Manager toolbar will be hidden." 
            />

            <x-arix.switch 
                hr="true"
                id="arix:server_icon_all_minecraft"
                name="arix:server_icon_all_minecraft"
                :value="$serverIconAllMinecraft"
                label="Show on All Minecraft Eggs"
                helpText="When enabled, any Minecraft server will show the Server Icon button in the File Manager." 
            />

            <div class="input-field hr" style="margin-top: 15px;">
                <label>Specific Allowed Eggs (Optional / Custom Filtering)</label>
                <small style="display:block;margin-bottom:10px;color:var(--gray400);">Select which eggs are permitted to display the Server Icon button:</small>
                
                <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(280px, 1fr));gap:10px;max-height:220px;overflow-y:auto;background:var(--gray800);padding:14px;border-radius:var(--radiusInput);border:1px solid var(--gray600);">
                    @foreach($nests as $nest)
                        <div style="grid-column: 1 / -1; font-weight: 600; color: var(--primary); font-size: 11px; text-transform: uppercase; margin-top: 6px;">
                            {{ $nest->name }}
                        </div>
                        @foreach($nest->eggs as $egg)
                            <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--gray200);cursor:pointer;">
                                <input 
                                    type="checkbox" 
                                    name="arix:server_icon_eggs[]" 
                                    value="{{ $egg->id }}"
                                    {{ in_array($egg->id, $serverIconEggs ?? []) ? 'checked' : '' }}
                                    style="width:16px;height:16px;accent-color:var(--primary);"
                                >
                                <span>{{ $egg->name }} <span style="font-size:11px;color:var(--gray400);">(#{{ $egg->id }})</span></span>
                            </label>
                        @endforeach
                    @endforeach
                </div>
            </div>
        </x-arix.form-wrapper>

        {{-- BEDROCK CROSSPLAY (GEYSER) SETTINGS --}}
        <x-arix.form-wrapper 
            title="Bedrock Crossplay (GeyserMC) Manager" 
            description="Allows Minecraft Java server owners to enable Bedrock/Mobile edition crossplay via 1-click Geyser & Floodgate automated installation and port/key configuration."
        >
            <x-arix.switch 
                id="arix:crossplay_enabled"
                name="arix:crossplay_enabled"
                :value="$crossplayEnabled"
                label="Enable Bedrock Crossplay Feature"
                helpText="When disabled, the 'Enable Bedrock Crossplay' button in the server console will be completely hidden." 
            />

            <x-arix.switch 
                hr="true"
                id="arix:crossplay_all_minecraft"
                name="arix:crossplay_all_minecraft"
                :value="$crossplayAllMinecraft"
                label="Show on All Minecraft Eggs"
                helpText="When enabled, compatible Minecraft servers (Paper, Purpur, Spigot, Fabric, etc.) will show the Crossplay button. When disabled, only the eggs selected below will show it." 
            />

            <div class="input-field hr" style="margin-top: 15px;">
                <label>Specific Allowed Eggs (Optional / Custom Filtering)</label>
                <small style="display:block;margin-bottom:10px;color:var(--gray400);">Select which eggs are permitted to display the Bedrock Crossplay button:</small>
                
                <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(280px, 1fr));gap:10px;max-height:220px;overflow-y:auto;background:var(--gray800);padding:14px;border-radius:var(--radiusInput);border:1px solid var(--gray600);">
                    @foreach($nests as $nest)
                        <div style="grid-column: 1 / -1; font-weight: 600; color: var(--primary); font-size: 11px; text-transform: uppercase; margin-top: 6px;">
                            {{ $nest->name }}
                        </div>
                        @foreach($nest->eggs as $egg)
                            <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--gray200);cursor:pointer;">
                                <input 
                                    type="checkbox" 
                                    name="arix:crossplay_eggs[]" 
                                    value="{{ $egg->id }}"
                                    {{ in_array($egg->id, $crossplayEggs ?? []) ? 'checked' : '' }}
                                    style="width:16px;height:16px;accent-color:var(--primary);"
                                >
                                <span>{{ $egg->name }} <span style="font-size:11px;color:var(--gray400);">(#{{ $egg->id }})</span></span>
                            </label>
                        @endforeach
                    @endforeach
                </div>
            </div>
        </x-arix.form-wrapper>

        {{-- ENV & SECRETS MANAGER SETTINGS --}}
        <x-arix.form-wrapper 
            title=".env & Secrets Manager" 
            description="Allows bot and application servers to visually manage environment variables, tokens, and secrets with masked fields and raw editor mode."
        >
            <x-arix.switch 
                id="arix:env_enabled"
                name="arix:env_enabled"
                :value="$envEnabled"
                label="Enable .env & Secrets Manager"
                helpText="If disabled, the .env Manager tab will be completely hidden from all servers." 
            />

            <x-arix.switch 
                hr="true"
                id="arix:env_all_bots"
                name="arix:env_all_bots"
                :value="$envAllBots"
                label="Show on All Generic / Bot Nests"
                helpText="When enabled, any server with a generic, NodeJS, Python, Java, or Bot nest will display the .env Manager tab automatically. Or select specific eggs below." 
            />

            <div class="input-field hr" style="margin-top: 15px;">
                <label>Specific Allowed Eggs (Optional / Custom Filtering)</label>
                <small style="display:block;margin-bottom:10px;color:var(--gray400);">Select which eggs are permitted to display the .env Manager tab:</small>
                
                <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(280px, 1fr));gap:10px;max-height:220px;overflow-y:auto;background:var(--gray800);padding:14px;border-radius:var(--radiusInput);border:1px solid var(--gray600);">
                    @foreach($nests as $nest)
                        <div style="grid-column: 1 / -1; font-weight: 600; color: var(--primary); font-size: 11px; text-transform: uppercase; margin-top: 6px;">
                            {{ $nest->name }}
                        </div>
                        @foreach($nest->eggs as $egg)
                            <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--gray200);cursor:pointer;">
                                <input 
                                    type="checkbox" 
                                    name="arix:env_eggs[]" 
                                    value="{{ $egg->id }}"
                                    {{ in_array($egg->id, $envEggs ?? []) ? 'checked' : '' }}
                                    style="width:16px;height:16px;accent-color:var(--primary);"
                                >
                                <span>{{ $egg->name }} <span style="font-size:11px;color:var(--gray400);">(#{{ $egg->id }})</span></span>
                            </label>
                        @endforeach
                    @endforeach
                </div>
            </div>
        </x-arix.form-wrapper>

        {{-- PACKAGE MANAGER SETTINGS --}}
        <x-arix.form-wrapper 
            title="Package & Dependency Manager (NPM & PIP)" 
            description="Allows users to search and install NPM (package.json) and Python PIP (requirements.txt) dependencies visually."
        >
            <x-arix.switch 
                id="arix:packages_enabled"
                name="arix:packages_enabled"
                :value="$packagesEnabled"
                label="Enable Package Manager"
                helpText="If disabled, the Packages tab will be completely hidden from all servers." 
            />

            <x-arix.switch 
                hr="true"
                id="arix:packages_all_bots"
                name="arix:packages_all_bots"
                :value="$packagesAllBots"
                label="Show on All Generic / Bot Nests"
                helpText="When enabled, any server with a generic, NodeJS, Python, Java, or Bot nest will display the Packages tab." 
            />

            <div class="input-field hr" style="margin-top: 15px;">
                <label>Specific Allowed Eggs (Optional / Custom Filtering)</label>
                <small style="display:block;margin-bottom:10px;color:var(--gray400);">Select which eggs are permitted to display the Packages tab:</small>
                
                <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(280px, 1fr));gap:10px;max-height:220px;overflow-y:auto;background:var(--gray800);padding:14px;border-radius:var(--radiusInput);border:1px solid var(--gray600);">
                    @foreach($nests as $nest)
                        <div style="grid-column: 1 / -1; font-weight: 600; color: var(--primary); font-size: 11px; text-transform: uppercase; margin-top: 6px;">
                            {{ $nest->name }}
                        </div>
                        @foreach($nest->eggs as $egg)
                            <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--gray200);cursor:pointer;">
                                <input 
                                    type="checkbox" 
                                    name="arix:packages_eggs[]" 
                                    value="{{ $egg->id }}"
                                    {{ in_array($egg->id, $packagesEggs ?? []) ? 'checked' : '' }}
                                    style="width:16px;height:16px;accent-color:var(--primary);"
                                >
                                <span>{{ $egg->name }} <span style="font-size:11px;color:var(--gray400);">(#{{ $egg->id }})</span></span>
                            </label>
                        @endforeach
                    @endforeach
                </div>
            </div>
        </x-arix.form-wrapper>

        {{-- BOT STARTER TEMPLATES SETTINGS --}}
        <x-arix.form-wrapper 
            title="1-Click Bot Starter Templates" 
            description="Allows users to deploy clean, ready-to-run starter templates for Discord.js (JS/TS), Discord.py, Disnake, Telegram Bots, Lavalink, and Express APIs."
        >
            <x-arix.switch 
                id="arix:bot_templates_enabled"
                name="arix:bot_templates_enabled"
                :value="$botTemplatesEnabled"
                label="Enable Bot Starter Templates"
                helpText="If disabled, the Bot Templates tab will be completely hidden from all servers." 
            />

            <x-arix.switch 
                hr="true"
                id="arix:bot_templates_all_bots"
                name="arix:bot_templates_all_bots"
                :value="$botTemplatesAllBots"
                label="Show on All Generic / Bot Nests"
                helpText="When enabled, any bot/generic server will display the Templates tab." 
            />

            <div class="input-field hr" style="margin-top: 15px;">
                <label>Specific Allowed Eggs (Optional / Custom Filtering)</label>
                <small style="display:block;margin-bottom:10px;color:var(--gray400);">Select which eggs are permitted to display the Bot Templates tab:</small>
                
                <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(280px, 1fr));gap:10px;max-height:220px;overflow-y:auto;background:var(--gray800);padding:14px;border-radius:var(--radiusInput);border:1px solid var(--gray600);">
                    @foreach($nests as $nest)
                        <div style="grid-column: 1 / -1; font-weight: 600; color: var(--primary); font-size: 11px; text-transform: uppercase; margin-top: 6px;">
                            {{ $nest->name }}
                        </div>
                        @foreach($nest->eggs as $egg)
                            <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--gray200);cursor:pointer;">
                                <input 
                                    type="checkbox" 
                                    name="arix:bot_templates_eggs[]" 
                                    value="{{ $egg->id }}"
                                    {{ in_array($egg->id, $botTemplatesEggs ?? []) ? 'checked' : '' }}
                                    style="width:16px;height:16px;accent-color:var(--primary);"
                                >
                                <span>{{ $egg->name }} <span style="font-size:11px;color:var(--gray400);">(#{{ $egg->id }})</span></span>
                            </label>
                        @endforeach
                    @endforeach
                </div>
            </div>
        </x-arix.form-wrapper>

        {{-- GIT AUTO-DEPLOY SETTINGS --}}
        <x-arix.form-wrapper 
            title="Git Auto-Deploy & Private Repo Sync" 
            description="Allows bot developers to link public and private GitHub repositories (using Personal Access Tokens), select branch, configure webhooks, and trigger 1-click deployments."
        >
            <x-arix.switch 
                id="arix:git_enabled"
                name="arix:git_enabled"
                :value="$gitEnabled"
                label="Enable Git Auto-Deploy"
                helpText="If disabled, the Git Deploy tab will be completely hidden from all servers." 
            />

            <x-arix.switch 
                hr="true"
                id="arix:git_all_bots"
                name="arix:git_all_bots"
                :value="$gitAllBots"
                label="Show on All Generic / Bot Nests"
                helpText="When enabled, any bot/generic server will display the Git Deploy tab." 
            />

            <div class="input-field hr" style="margin-top: 15px;">
                <label>Specific Allowed Eggs (Optional / Custom Filtering)</label>
                <small style="display:block;margin-bottom:10px;color:var(--gray400);">Select which eggs are permitted to display the Git Deploy tab:</small>
                
                <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(280px, 1fr));gap:10px;max-height:220px;overflow-y:auto;background:var(--gray800);padding:14px;border-radius:var(--radiusInput);border:1px solid var(--gray600);">
                    @foreach($nests as $nest)
                        <div style="grid-column: 1 / -1; font-weight: 600; color: var(--primary); font-size: 11px; text-transform: uppercase; margin-top: 6px;">
                            {{ $nest->name }}
                        </div>
                        @foreach($nest->eggs as $egg)
                            <label style="display:flex;align-items:center;gap:8px;font-size:13px;color:var(--gray200);cursor:pointer;">
                                <input 
                                    type="checkbox" 
                                    name="arix:git_eggs[]" 
                                    value="{{ $egg->id }}"
                                    {{ in_array($egg->id, $gitEggs ?? []) ? 'checked' : '' }}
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
