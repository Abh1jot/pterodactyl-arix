import React, { useState, useEffect, useMemo } from 'react';
import { ServerContext } from '@/state/server';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import Spinner from '@/components/elements/Spinner';
import useFlash from '@/plugins/useFlash';
import getFileContents from '@/api/server/files/getFileContents';
import saveFileContents from '@/api/server/files/saveFileContents';
import sendServerCommand from '@/api/server/sendServerCommand';
import setServerPowerState from '@/api/server/setServerPowerState';
import { NavLink } from 'react-router-dom';
import { 
    LuSliders, LuSave, LuRotateCcw, LuFileText, LuSparkles, 
    LuSearch, LuHelpCircle, LuGamepad2, LuGlobe2, LuShield, LuCpu, LuPalette, LuCheck, LuArrowRight 
} from 'react-icons/lu';

interface PropertyDefinition {
    key: string;
    label: string;
    description: string;
    type: 'boolean' | 'number' | 'string' | 'select';
    options?: { label: string; value: string }[];
    category: 'gameplay' | 'world' | 'networking' | 'performance' | 'appearance';
    defaultValue?: string;
}

const PROPERTY_DEFINITIONS: PropertyDefinition[] = [
    // Gameplay
    { key: 'gamemode', label: 'Default Gamemode', description: 'Default game mode for new players', type: 'select', category: 'gameplay', options: [
        { label: 'Survival', value: 'survival' },
        { label: 'Creative', value: 'creative' },
        { label: 'Adventure', value: 'adventure' },
        { label: 'Spectator', value: 'spectator' },
    ]},
    { key: 'difficulty', label: 'Difficulty', description: 'Game difficulty level of the world', type: 'select', category: 'gameplay', options: [
        { label: 'Peaceful', value: 'peaceful' },
        { label: 'Easy', value: 'easy' },
        { label: 'Normal', value: 'normal' },
        { label: 'Hard', value: 'hard' },
    ]},
    { key: 'pvp', label: 'Player vs Player (PvP)', description: 'Enable or disable combat between players', type: 'boolean', category: 'gameplay' },
    { key: 'hardcore', label: 'Hardcore Mode', description: 'Players are banned upon death if enabled', type: 'boolean', category: 'gameplay' },
    { key: 'allow-flight', label: 'Allow Flight', description: 'Allows players to fly in Survival mode with flight mods', type: 'boolean', category: 'gameplay' },
    { key: 'allow-cheats', label: 'Allow In-Game Cheats (Bedrock)', description: 'Allows players with permissions to use slash commands in Bedrock', type: 'boolean', category: 'gameplay' },
    { key: 'enable-command-block', label: 'Command Blocks', description: 'Enable or disable command blocks in-game', type: 'boolean', category: 'gameplay' },
    { key: 'spawn-monsters', label: 'Spawn Monsters', description: 'Determines if hostile mobs will spawn', type: 'boolean', category: 'gameplay' },
    { key: 'spawn-animals', label: 'Spawn Animals', description: 'Determines if friendly animals will spawn', type: 'boolean', category: 'gameplay' },
    { key: 'spawn-npcs', label: 'Spawn Villagers/NPCs', description: 'Determines if villagers will spawn in villages', type: 'boolean', category: 'gameplay' },
    { key: 'spawn-protection', label: 'Spawn Protection Radius', description: 'Side length of spawn protection zone (in blocks, 0 to disable)', type: 'number', category: 'gameplay' },
    { key: 'max-world-size', label: 'Max World Size', description: 'Maximum radius of the world border in blocks', type: 'number', category: 'gameplay' },
    { key: 'default-player-permission-level', label: 'Default Player Permissions (Bedrock)', description: 'Permission level granted to newly joining Bedrock players', type: 'select', category: 'gameplay', options: [
        { label: 'Visitor (Cannot build/interact)', value: 'visitor' },
        { label: 'Member (Normal survival player)', value: 'member' },
        { label: 'Operator (Server admin)', value: 'operator' },
    ]},

    // World
    { key: 'level-name', label: 'World Name (Folder)', description: 'Name of the world folder on disk', type: 'string', category: 'world' },
    { key: 'level-seed', label: 'World Seed', description: 'Seed for random world generation', type: 'string', category: 'world' },
    { key: 'level-type', label: 'World Type', description: 'World generator type (default, flat, largebiomes, amplified)', type: 'select', category: 'world', options: [
        { label: 'Default', value: 'minecraft:normal' },
        { label: 'Flat', value: 'minecraft:flat' },
        { label: 'Large Biomes', value: 'minecraft:large_biomes' },
        { label: 'Amplified', value: 'minecraft:amplified' },
    ]},
    { key: 'generate-structures', label: 'Generate Structures', description: 'Defines whether structures (villages, temples) are generated', type: 'boolean', category: 'world' },
    { key: 'allow-nether', label: 'Allow Nether Dimension', description: 'Allows players to travel to the Nether', type: 'boolean', category: 'world' },

    // Networking & Access
    { key: 'server-port', label: 'Server Port (IPv4)', description: 'Network port the server listens on (Java: 25565, Bedrock: 19132)', type: 'number', category: 'networking' },
    { key: 'server-portv6', label: 'Server Port (IPv6 / Bedrock)', description: 'Bedrock IPv6 listening port (default: 19133)', type: 'number', category: 'networking' },
    { key: 'server-ip', label: 'Server IP Binding', description: 'Leave blank to bind to all available IP addresses', type: 'string', category: 'networking' },
    { key: 'max-players', label: 'Max Players', description: 'Maximum number of concurrent players allowed', type: 'number', category: 'networking' },
    { key: 'online-mode', label: 'Online Mode (Authentication)', description: 'Verify player accounts with Mojang/Microsoft authentication. Disable for offline/cracked servers.', type: 'boolean', category: 'networking' },
    { key: 'white-list', label: 'Whitelist Enabled', description: 'Only whitelisted players can join', type: 'boolean', category: 'networking' },
    { key: 'enforce-whitelist', label: 'Enforce Whitelist', description: 'Kicks non-whitelisted players immediately when whitelist reloads', type: 'boolean', category: 'networking' },
    { key: 'player-idle-timeout', label: 'Idle Kick Timeout (Minutes)', description: 'Kick idle AFK players after X minutes (0 = disabled)', type: 'number', category: 'networking' },
    { key: 'prevent-proxy-connections', label: 'Prevent Proxy Connections', description: 'Prevent players from joining via VPNs/Proxies if ISP is flaggable', type: 'boolean', category: 'networking' },

    // Performance
    { key: 'view-distance', label: 'View Distance (Chunks)', description: 'Server-side chunk render distance (4 - 32)', type: 'number', category: 'performance' },
    { key: 'simulation-distance', label: 'Simulation Distance (Chunks)', description: 'Chunk tick simulation radius around players (3 - 32)', type: 'number', category: 'performance' },
    { key: 'tick-distance', label: 'Tick Distance (Bedrock Chunks)', description: 'Bedrock chunk ticking radius around players (4 - 12)', type: 'number', category: 'performance' },
    { key: 'network-compression-threshold', label: 'Network Compression Threshold', description: 'Packet size threshold before compression (-1 = disabled, 256 = default)', type: 'number', category: 'performance' },
    { key: 'max-tick-time', label: 'Max Tick Time (Watchdog)', description: 'Max milliseconds a tick can take before watchdog crash (-1 to disable)', type: 'number', category: 'performance' },
    { key: 'entity-broadcast-range-percentage', label: 'Entity Broadcast Range %', description: 'Percentage of default distance to send entity updates to clients', type: 'number', category: 'performance' },

    // Appearance & MOTD
    { key: 'motd', label: 'Server MOTD (Message of the Day)', description: 'Displayed in the Minecraft multiplayer server list', type: 'string', category: 'appearance' },
    { key: 'server-name', label: 'Server Display Name (Bedrock)', description: 'Server name shown in the Bedrock friend list and LAN tab', type: 'string', category: 'appearance' },
    { key: 'resource-pack', label: 'Server Resource Pack URL', description: 'Direct URL to a .zip resource pack downloaded on join', type: 'string', category: 'appearance' },
    { key: 'resource-pack-sha1', label: 'Resource Pack SHA-1 Hash', description: 'SHA-1 hash for verifying the downloaded resource pack', type: 'string', category: 'appearance' },
    { key: 'texturepack-required', label: 'Force Texture Pack (Bedrock)', description: 'Requires Bedrock clients to download server texture pack', type: 'boolean', category: 'appearance' },
    { key: 'hide-online-players', label: 'Hide Online Players', description: 'Hide the player count and names from multiplayer ping', type: 'boolean', category: 'appearance' },
    { key: 'enable-status', label: 'Enable Server Status Query', description: 'Shows server as online in server list', type: 'boolean', category: 'appearance' },
];

const CATEGORIES = [
    { id: 'all', label: 'All Settings', icon: LuSliders },
    { id: 'gameplay', label: 'Gameplay & Rules', icon: LuGamepad2 },
    { id: 'world', label: 'World & Dimensions', icon: LuGlobe2 },
    { id: 'networking', label: 'Networking & Access', icon: LuShield },
    { id: 'performance', label: 'Performance & Chunks', icon: LuCpu },
    { id: 'appearance', label: 'Appearance & MOTD', icon: LuPalette },
];

// Helper to convert Minecraft color codes (§ or &) to formatted HTML spans
const renderMinecraftMotd = (text: string) => {
    if (!text) return <span className="text-gray-400 italic">No MOTD configured</span>;

    const colorMap: Record<string, string> = {
        '0': '#000000', '1': '#0000AA', '2': '#00AA00', '3': '#00AAAA',
        '4': '#AA0000', '5': '#AA00AA', '6': '#FFAA00', '7': '#AAAAAA',
        '8': '#555555', '9': '#5555FF', 'a': '#55FF55', 'b': '#55FFFF',
        'c': '#FF5555', 'd': '#FF55FF', 'e': '#FFFF55', 'f': '#FFFFFF',
    };

    // Replace unicode escaped codes like \u00A7
    const normalized = text.replace(/\\u00A7/gi, '§').replace(/\\n/g, '\n');
    const parts = normalized.split(/([§&][0-9a-fk-or])/gi);

    let currentColor = '#FFFFFF';
    let isBold = false;
    let isItalic = false;
    let isUnderline = false;

    return (
        <span className="font-mono text-xs leading-relaxed select-text">
            {parts.map((part, index) => {
                if (part.startsWith('§') || part.startsWith('&')) {
                    const code = part.charAt(1).toLowerCase();
                    if (colorMap[code]) {
                        currentColor = colorMap[code];
                        isBold = false;
                        isItalic = false;
                    } else if (code === 'l') {
                        isBold = true;
                    } else if (code === 'o') {
                        isItalic = true;
                    } else if (code === 'n') {
                        isUnderline = true;
                    } else if (code === 'r') {
                        currentColor = '#FFFFFF';
                        isBold = false;
                        isItalic = false;
                        isUnderline = false;
                    }
                    return null;
                }

                return (
                    <span
                        key={index}
                        style={{
                            color: currentColor,
                            fontWeight: isBold ? 'bold' : 'normal',
                            fontStyle: isItalic ? 'italic' : 'normal',
                            textDecoration: isUnderline ? 'underline' : 'none',
                        }}
                    >
                        {part}
                    </span>
                );
            })}
        </span>
    );
};

export default () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const id = ServerContext.useStoreState((state) => state.server.data!.id);
    const { addFlash, clearFlashes } = useFlash();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [isRestarting, setIsRestarting] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');

    const [propertiesMap, setPropertiesMap] = useState<Record<string, string>>({});
    const [rawHeaderComments, setRawHeaderComments] = useState<string[]>([]);
    const [customProperties, setCustomProperties] = useState<string[]>([]);

    const loadProperties = async () => {
        setLoading(true);
        clearFlashes('properties');
        try {
            const content = await getFileContents(uuid, 'server.properties');
            const lines = content.split(/\r?\n/);
            const map: Record<string, string> = {};
            const comments: string[] = [];
            const custom: string[] = [];

            const definedKeys = new Set(PROPERTY_DEFINITIONS.map((d) => d.key));

            for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed) continue;
                if (trimmed.startsWith('#') || trimmed.startsWith('!')) {
                    comments.push(trimmed);
                    continue;
                }

                const splitIndex = trimmed.indexOf('=');
                if (splitIndex !== -1) {
                    const key = trimmed.substring(0, splitIndex).trim();
                    const value = trimmed.substring(splitIndex + 1).trim();
                    map[key] = value;
                    if (!definedKeys.has(key)) {
                        custom.push(key);
                    }
                }
            }

            setPropertiesMap(map);
            setRawHeaderComments(comments);
            setCustomProperties(custom);
        } catch (error: any) {
            addFlash({
                key: 'properties',
                type: 'error',
                message: 'Failed to load server.properties. Make sure your server has started at least once to generate the file.',
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadProperties();
    }, [uuid]);

    const handleSave = async () => {
        setSaving(true);
        clearFlashes('properties');
        try {
            // Reconstruct server.properties file
            const lines: string[] = [];
            if (rawHeaderComments.length > 0) {
                lines.push(...rawHeaderComments);
            } else {
                lines.push('# Minecraft server properties');
                lines.push(`# Edited via Arix Properties Manager on ${new Date().toISOString()}`);
            }

            for (const [key, value] of Object.entries(propertiesMap)) {
                lines.push(`${key}=${value}`);
            }

            await saveFileContents(uuid, 'server.properties', lines.join('\n') + '\n');

            addFlash({
                key: 'properties',
                type: 'success',
                message: 'server.properties saved successfully! Restart your server to apply any updated values.',
            });
        } catch (error: any) {
            addFlash({
                key: 'properties',
                type: 'error',
                message: error.message || 'Failed to save server.properties file.',
            });
        } finally {
            setSaving(false);
        }
    };

    const handleRestart = async () => {
        setIsRestarting(true);
        try {
            await setServerPowerState(uuid, 'restart');
            addFlash({
                key: 'properties',
                type: 'success',
                message: 'Server restart signal sent successfully!',
            });
        } catch (error: any) {
            addFlash({
                key: 'properties',
                type: 'error',
                message: error.message || 'Failed to restart server.',
            });
        } finally {
            setIsRestarting(false);
        }
    };

    const updateProperty = (key: string, value: string) => {
        setPropertiesMap((prev) => ({
            ...prev,
            [key]: value,
        }));
    };

    const filteredDefinitions = useMemo(() => {
        return PROPERTY_DEFINITIONS.filter((def) => {
            const matchesCategory = selectedCategory === 'all' || def.category === selectedCategory;
            const matchesSearch = !searchQuery.trim() || 
                def.key.toLowerCase().includes(searchQuery.toLowerCase()) || 
                def.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
                def.description.toLowerCase().includes(searchQuery.toLowerCase());
            return matchesCategory && matchesSearch;
        });
    }, [selectedCategory, searchQuery]);

    return (
        <ServerContentBlock title={'Minecraft server.properties Manager'}>
            <div className="flex flex-col gap-6">
                {/* Header Banner */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-gray-700/60 to-gray-800/80 border border-gray-600/50 backdrop-blur-md">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-primary/20 text-primary border border-primary/30 rounded-xl">
                            <LuSliders className="text-2xl" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-gray-100 flex items-center gap-2">
                                server.properties Manager
                                <span className="text-xs bg-primary/20 text-primary border border-primary/30 px-2 py-0.5 rounded-full font-semibold">
                                    Visual GUI
                                </span>
                            </h2>
                            <p className="text-xs text-gray-400 mt-0.5">
                                Easily customize world settings, player difficulty, networking ports, and MOTD visually.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center flex-wrap gap-2.5">
                        <NavLink
                            to={`/server/${id}/files/edit#server.properties`}
                            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-gray-800 hover:bg-gray-700 text-gray-300 border border-gray-600/50 duration-200"
                        >
                            <LuFileText /> Switch to Raw File View
                        </NavLink>

                        <button
                            type="button"
                            onClick={handleRestart}
                            disabled={isRestarting}
                            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-300 border border-yellow-500/40 duration-200 disabled:opacity-50"
                        >
                            <LuRotateCcw className={isRestarting ? 'animate-spin' : ''} />
                            {isRestarting ? 'Restarting...' : 'Restart Server'}
                        </button>

                        <button
                            type="button"
                            onClick={handleSave}
                            disabled={saving || loading}
                            className="flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-white shadow-lg shadow-primary/25 duration-200 disabled:opacity-50"
                        >
                            <LuSave />
                            {saving ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </div>

                {/* MOTD Live Preview Card */}
                {propertiesMap['motd'] !== undefined && (
                    <div className="p-4 rounded-2xl bg-gray-900/80 border border-gray-700/60 backdrop-blur-md shadow-inner">
                        <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-gray-800">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                                <LuSparkles className="text-yellow-400" /> Minecraft Multiplayer MOTD Preview
                            </span>
                            <span className="text-[11px] text-gray-500 font-mono">
                                Max Players: {propertiesMap['max-players'] || '20'} | Port: {propertiesMap['server-port'] || '25565'}
                            </span>
                        </div>
                        <div className="p-3 bg-black/70 rounded-xl border border-gray-800 min-h-[48px] flex items-center">
                            {renderMinecraftMotd(propertiesMap['motd'] || '')}
                        </div>
                    </div>
                )}

                {/* Category Navigation & Search */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
                        {CATEGORIES.map((cat) => {
                            const Icon = cat.icon;
                            const isActive = selectedCategory === cat.id;
                            return (
                                <button
                                    key={cat.id}
                                    type="button"
                                    onClick={() => setSelectedCategory(cat.id)}
                                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-150 ${
                                        isActive
                                            ? 'bg-primary text-white shadow-md shadow-primary/20'
                                            : 'bg-gray-700/50 hover:bg-gray-700 text-gray-300 border border-gray-600/40'
                                    }`}
                                >
                                    <Icon className="text-sm" />
                                    {cat.label}
                                </button>
                            );
                        })}
                    </div>

                    <div className="relative min-w-[220px]">
                        <LuSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
                        <input
                            type="text"
                            placeholder="Filter properties..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-9 pr-3.5 py-2 bg-gray-800 text-xs text-gray-200 placeholder-gray-500 rounded-xl border border-gray-600/60 focus:border-primary focus:outline-none duration-150"
                        />
                    </div>
                </div>

                {loading ? (
                    <div className="flex justify-center p-12">
                        <Spinner size="large" />
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {filteredDefinitions.map((def) => {
                            const currentValue = propertiesMap[def.key] ?? def.defaultValue ?? '';
                            const isBool = def.type === 'boolean';

                            return (
                                <div
                                    key={def.key}
                                    className="p-4 rounded-2xl bg-gray-700/50 border border-gray-600/40 backdrop-blur-md flex flex-col justify-between gap-3 hover:border-gray-500/60 transition-all duration-150"
                                >
                                    <div>
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-bold text-gray-100">
                                                {def.label}
                                            </span>
                                            <code className="text-[10px] text-gray-400 bg-gray-800/80 px-2 py-0.5 rounded-md border border-gray-700">
                                                {def.key}
                                            </code>
                                        </div>
                                        <p className="text-[11px] text-gray-400 mt-1 leading-relaxed">
                                            {def.description}
                                        </p>
                                    </div>

                                    <div className="pt-2 border-t border-gray-600/30">
                                        {isBool ? (
                                            <label className="flex items-center justify-between cursor-pointer py-1">
                                                <span className="text-xs font-semibold text-gray-300">
                                                    {currentValue === 'true' ? 'Enabled' : 'Disabled'}
                                                </span>
                                                <input
                                                    type="checkbox"
                                                    checked={currentValue === 'true'}
                                                    onChange={(e) => updateProperty(def.key, e.target.checked ? 'true' : 'false')}
                                                    className="w-4 h-4 accent-primary rounded cursor-pointer"
                                                />
                                            </label>
                                        ) : def.type === 'select' ? (
                                            <select
                                                value={currentValue}
                                                onChange={(e) => updateProperty(def.key, e.target.value)}
                                                className="w-full bg-gray-800 text-xs text-gray-200 px-3 py-2 rounded-xl border border-gray-600/60 focus:border-primary focus:outline-none duration-150 cursor-pointer"
                                            >
                                                {def.options?.map((opt) => (
                                                    <option key={opt.value} value={opt.value}>
                                                        {opt.label} ({opt.value})
                                                    </option>
                                                ))}
                                            </select>
                                        ) : (
                                            <input
                                                type={def.type === 'number' ? 'number' : 'text'}
                                                value={currentValue}
                                                onChange={(e) => updateProperty(def.key, e.target.value)}
                                                placeholder={`Default: ${def.defaultValue || 'none'}`}
                                                className="w-full font-mono text-xs text-gray-100 bg-gray-800 px-3.5 py-2 rounded-xl border border-gray-600/60 focus:border-primary focus:outline-none duration-150"
                                            />
                                        )}
                                    </div>
                                </div>
                            );
                        })}

                        {/* Custom Unmapped Properties */}
                        {customProperties.length > 0 && selectedCategory === 'all' && (
                            <div className="md:col-span-2 mt-4 pt-4 border-t border-gray-600/50">
                                <h3 className="text-xs font-bold text-gray-300 uppercase tracking-wider mb-3">
                                    Additional / Custom Properties ({customProperties.length})
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {customProperties.map((key) => (
                                        <div
                                            key={key}
                                            className="p-3.5 rounded-2xl bg-gray-800/60 border border-gray-700/60 flex items-center justify-between gap-3"
                                        >
                                            <code className="text-xs font-mono text-gray-300 truncate">{key}</code>
                                            <input
                                                type="text"
                                                value={propertiesMap[key] || ''}
                                                onChange={(e) => updateProperty(key, e.target.value)}
                                                className="w-1/2 font-mono text-xs text-gray-100 bg-gray-900 px-3 py-1.5 rounded-lg border border-gray-700 focus:border-primary focus:outline-none"
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </ServerContentBlock>
    );
};
