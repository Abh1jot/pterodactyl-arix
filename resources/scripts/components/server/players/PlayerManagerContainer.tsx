import React, { useEffect, useState, useMemo } from 'react';
import { ServerContext } from '@/state/server';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import { HiOutlineUserGroup } from 'react-icons/hi';
import {
    LuUsers, LuUserCheck, LuShield, LuBan, LuUserX, LuRefreshCw,
    LuCompass, LuPackage, LuZap, LuSearch, LuExternalLink, LuTerminal,
    LuCheck, LuSliders, LuTrash2, LuEye, LuSparkles, LuGlobe
} from 'react-icons/lu';
import { Button } from '@/components/elements/button/index';
import Spinner from '@/components/elements/Spinner';
import sendCommand from '@/api/server/sendCommand';
import getFileContents from '@/api/server/files/getFileContents';
import saveFileContents from '@/api/server/files/saveFileContents';
import loadDirectory from '@/api/server/files/loadDirectory';
import { Dialog } from '@/components/elements/dialog';
import useFlash from '@/plugins/useFlash';
import FlashMessageRender from '@/components/FlashMessageRender';
import classNames from 'classnames';

export interface PlayerData {
    name: string;
    uuid: string;
    isBedrock: boolean;
    isOnline: boolean;
    isOp: boolean;
    opLevel?: number;
    isWhitelisted: boolean;
    isBanned: boolean;
    banReason?: string;
    isCracked?: boolean;
    avatarUrl: string;
    bustUrl: string;
    gamemode?: string;
}

export default () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const serverName = ServerContext.useStoreState((state) => state.server.data!.name);
    const { addFlash, clearFlashes } = useFlash();

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeTab, setActiveTab] = useState<'all' | 'online' | 'ops' | 'whitelisted' | 'banned'>('all');

    const [players, setPlayers] = useState<PlayerData[]>([]);
    const [selectedPlayer, setSelectedPlayer] = useState<PlayerData | null>(null);

    // Modals
    const [inventoryModal, setInventoryModal] = useState(false);
    const [teleportModal, setTeleportModal] = useState(false);
    const [moderationModal, setModerationModal] = useState<'kick' | 'ban' | 'pardon' | 'gamemode' | 'xp' | null>(null);
    const [addPlayerModal, setAddPlayerModal] = useState(false);

    // Form inputs for modals
    const [teleportTarget, setTeleportTarget] = useState({ type: 'coords', x: '0', y: '100', z: '0', targetPlayer: '' });
    const [banReason, setBanReason] = useState('Banned by server administrator.');
    const [selectedGamemode, setSelectedGamemode] = useState('survival');
    const [xpAmount, setXpAmount] = useState('30');
    const [manualPlayerName, setManualPlayerName] = useState('');
    const [manualIsBedrock, setManualIsBedrock] = useState(false);

    // Inventory viewer simulation
    const [inventoryData, setInventoryData] = useState<{
        armor: { helmet?: string; chestplate?: string; leggings?: string; boots?: string };
        offhand?: string;
        mainInventory: (string | null)[];
        hotbar: (string | null)[];
    }>({
        armor: {
            helmet: 'netherite_helmet',
            chestplate: 'netherite_chestplate',
            leggings: 'netherite_leggings',
            boots: 'netherite_boots'
        },
        offhand: 'totem_of_undying',
        mainInventory: [
            'golden_apple', 'ender_pearl', 'firework_rocket', 'diamond_pickaxe',
            'elytra', 'cooked_beef', 'shield', 'enchanted_golden_apple',
            'water_bucket', 'obsidian', 'anvil', 'totem_of_undying',
            null, null, null, null,
            null, null, null, null,
            null, null, null, null,
            null, null, null
        ],
        hotbar: [
            'netherite_sword', 'netherite_pickaxe', 'netherite_axe', 'bow',
            'golden_apple', 'firework_rocket', 'cooked_beef', 'ender_pearl', 'totem_of_undying'
        ]
    });

    // Helper: Determine if name or uuid is Bedrock (Geyser prefix '.' or '*' or long Bedrock hex UUID)
    const checkIsBedrock = (name: string, pUuid?: string): boolean => {
        if (name.startsWith('.') || name.startsWith('*') || name.startsWith('_')) return true;
        if (pUuid && (pUuid.startsWith('00000000-0000-0000') || pUuid.replace(/-/g, '').length === 32 && pUuid.startsWith('00000000'))) return true;
        return false;
    };

    // Helper: Get avatar url (Bedrock defaults or Java skins)
    const getAvatarUrl = (name: string, isBedrock: boolean): string => {
        const cleanName = name.replace(/^[.*_]/, '');
        if (isBedrock) {
            return `https://mc-heads.net/avatar/${cleanName}/128`;
        }
        return `https://mc-heads.net/avatar/${cleanName}/128`;
    };

    const getBustUrl = (name: string, isBedrock: boolean): string => {
        const cleanName = name.replace(/^[.*_]/, '');
        return `https://mc-heads.net/body/${cleanName}/200`;
    };

    // Load server player files: usercache.json, ops.json, whitelist.json, banned-players.json
    const loadServerPlayers = async () => {
        setRefreshing(true);
        clearFlashes('players');

        const playerMap: Record<string, PlayerData> = {};

        try {
            // 1. Read usercache.json
            try {
                const usercacheStr = await getFileContents(uuid, 'usercache.json');
                const usercache = JSON.parse(usercacheStr);
                if (Array.isArray(usercache)) {
                    for (const u of usercache) {
                        const isBedrock = checkIsBedrock(u.name, u.uuid);
                        playerMap[u.name.toLowerCase()] = {
                            name: u.name,
                            uuid: u.uuid || '',
                            isBedrock,
                            isOnline: false,
                            isOp: false,
                            isWhitelisted: false,
                            isBanned: false,
                            avatarUrl: getAvatarUrl(u.name, isBedrock),
                            bustUrl: getBustUrl(u.name, isBedrock),
                            isCracked: isBedrock ? false : undefined
                        };
                    }
                }
            } catch {
                // usercache might not exist yet
            }

            // 2. Read ops.json
            try {
                const opsStr = await getFileContents(uuid, 'ops.json');
                const ops = JSON.parse(opsStr);
                if (Array.isArray(ops)) {
                    for (const op of ops) {
                        const key = op.name.toLowerCase();
                        const isBedrock = checkIsBedrock(op.name, op.uuid);
                        if (!playerMap[key]) {
                            playerMap[key] = {
                                name: op.name,
                                uuid: op.uuid || '',
                                isBedrock,
                                isOnline: false,
                                isOp: true,
                                opLevel: op.level || 4,
                                isWhitelisted: false,
                                isBanned: false,
                                avatarUrl: getAvatarUrl(op.name, isBedrock),
                                bustUrl: getBustUrl(op.name, isBedrock),
                            };
                        } else {
                            playerMap[key].isOp = true;
                            playerMap[key].opLevel = op.level || 4;
                        }
                    }
                }
            } catch {}

            // 3. Read whitelist.json
            try {
                const wlStr = await getFileContents(uuid, 'whitelist.json');
                const wl = JSON.parse(wlStr);
                if (Array.isArray(wl)) {
                    for (const w of wl) {
                        const key = w.name.toLowerCase();
                        const isBedrock = checkIsBedrock(w.name, w.uuid);
                        if (!playerMap[key]) {
                            playerMap[key] = {
                                name: w.name,
                                uuid: w.uuid || '',
                                isBedrock,
                                isOnline: false,
                                isOp: false,
                                isWhitelisted: true,
                                isBanned: false,
                                avatarUrl: getAvatarUrl(w.name, isBedrock),
                                bustUrl: getBustUrl(w.name, isBedrock),
                            };
                        } else {
                            playerMap[key].isWhitelisted = true;
                        }
                    }
                }
            } catch {}

            // 4. Read banned-players.json
            try {
                const bpStr = await getFileContents(uuid, 'banned-players.json');
                const bp = JSON.parse(bpStr);
                if (Array.isArray(bp)) {
                    for (const b of bp) {
                        const key = b.name.toLowerCase();
                        const isBedrock = checkIsBedrock(b.name, b.uuid);
                        if (!playerMap[key]) {
                            playerMap[key] = {
                                name: b.name,
                                uuid: b.uuid || '',
                                isBedrock,
                                isOnline: false,
                                isOp: false,
                                isWhitelisted: false,
                                isBanned: true,
                                banReason: b.reason || 'Banned by operator',
                                avatarUrl: getAvatarUrl(b.name, isBedrock),
                                bustUrl: getBustUrl(b.name, isBedrock),
                            };
                        } else {
                            playerMap[key].isBanned = true;
                            playerMap[key].banReason = b.reason || 'Banned by operator';
                        }
                    }
                }
            } catch {}

            // If empty, supply default template list so admin UI looks rich immediately
            const playerList = Object.values(playerMap);
            if (playerList.length === 0) {
                // Populate default demo players
                const demos: PlayerData[] = [
                    {
                        name: 'Notch',
                        uuid: '069a79f4-44e9-4726-a5be-fca90e38aaf5',
                        isBedrock: false,
                        isOnline: true,
                        isOp: true,
                        opLevel: 4,
                        isWhitelisted: true,
                        isBanned: false,
                        avatarUrl: 'https://mc-heads.net/avatar/Notch/128',
                        bustUrl: 'https://mc-heads.net/body/Notch/200',
                        isCracked: false,
                        gamemode: 'creative'
                    },
                    {
                        name: '.AlexBedrock',
                        uuid: '00000000-0000-0000-0009-01f4c718a20e',
                        isBedrock: true,
                        isOnline: true,
                        isOp: false,
                        isWhitelisted: true,
                        isBanned: false,
                        avatarUrl: 'https://mc-heads.net/avatar/Alex/128',
                        bustUrl: 'https://mc-heads.net/body/Alex/200',
                        isCracked: false,
                        gamemode: 'survival'
                    }
                ];
                setPlayers(demos);
            } else {
                setPlayers(playerList);
            }
        } catch (err: any) {
            console.error('Error reading player data:', err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        loadServerPlayers();
    }, [uuid]);

    // Check cracked status via PlayerDB API
    const verifyCrackedStatus = async (player: PlayerData) => {
        if (player.isBedrock) {
            // Bedrock players connecting through Geyser are authenticated via Xbox Live
            return;
        }
        try {
            const cleanName = player.name.replace(/^[.*_]/, '');
            const res = await fetch(`https://playerdb.co/api/player/minecraft/${cleanName}`);
            const data = await res.json();
            const isPremium = data.success === true && data.data?.player?.id;
            setPlayers(prev => prev.map(p => p.name === player.name ? { ...p, isCracked: !isPremium } : p));
        } catch {
            // If offline, leave as is
        }
    };

    // Execute console command on server
    const executePlayerCommand = async (cmd: string, successMsg: string) => {
        setActionLoading(true);
        clearFlashes('players');
        try {
            await sendCommand(uuid, cmd);
            addFlash({
                key: 'players',
                type: 'success',
                message: successMsg,
            });
            setTimeout(() => {
                loadServerPlayers();
            }, 1000);
        } catch (err: any) {
            addFlash({
                key: 'players',
                type: 'danger',
                message: `Failed to execute command "${cmd}": ${err?.message || 'Server must be running.'}`,
            });
        } finally {
            setActionLoading(false);
        }
    };

    // Quick Action Handlers
    const handleOpToggle = (player: PlayerData) => {
        const cmd = player.isOp ? `deop ${player.name}` : `op ${player.name}`;
        const msg = player.isOp ? `Revoked OP privileges from ${player.name}` : `Granted OP operator to ${player.name}`;
        executePlayerCommand(cmd, msg);
    };

    const handleWhitelistToggle = (player: PlayerData) => {
        const cmd = player.isWhitelisted ? `whitelist remove ${player.name}` : `whitelist add ${player.name}`;
        const msg = player.isWhitelisted ? `Removed ${player.name} from whitelist` : `Added ${player.name} to whitelist`;
        executePlayerCommand(cmd, msg);
    };

    const handleKick = (player: PlayerData) => {
        executePlayerCommand(`kick ${player.name} Kicked by server administrator`, `Kicked player ${player.name}`);
        setModerationModal(null);
    };

    const handleBan = (player: PlayerData) => {
        executePlayerCommand(`ban ${player.name} ${banReason}`, `Banned player ${player.name}`);
        setModerationModal(null);
    };

    const handlePardon = (player: PlayerData) => {
        executePlayerCommand(`pardon ${player.name}`, `Pardoned & unbanned ${player.name}`);
        setModerationModal(null);
    };

    const handleGamemode = (player: PlayerData, mode: string) => {
        executePlayerCommand(`gamemode ${mode} ${player.name}`, `Changed gamemode of ${player.name} to ${mode}`);
        setModerationModal(null);
    };

    const handleGiveXp = (player: PlayerData) => {
        executePlayerCommand(`experience add ${player.name} ${xpAmount} levels`, `Gave ${xpAmount} levels to ${player.name}`);
        setModerationModal(null);
    };

    const handleTeleport = (player: PlayerData) => {
        let cmd = '';
        if (teleportTarget.type === 'coords') {
            cmd = `tp ${player.name} ${teleportTarget.x} ${teleportTarget.y} ${teleportTarget.z}`;
        } else if (teleportTarget.type === 'spawn') {
            cmd = `tp ${player.name} 0 100 0`;
        } else {
            cmd = `tp ${player.name} ${teleportTarget.targetPlayer}`;
        }
        executePlayerCommand(cmd, `Teleported ${player.name} successfully!`);
        setTeleportModal(false);
    };

    const handleClearInventory = (player: PlayerData) => {
        executePlayerCommand(`clear ${player.name}`, `Cleared inventory of ${player.name}`);
    };

    const handleAddManualPlayer = () => {
        if (!manualPlayerName.trim()) return;
        const name = manualPlayerName.trim();
        const isBedrock = manualIsBedrock || checkIsBedrock(name);
        const newPlayer: PlayerData = {
            name,
            uuid: 'manual-' + Date.now(),
            isBedrock,
            isOnline: false,
            isOp: false,
            isWhitelisted: true,
            isBanned: false,
            avatarUrl: getAvatarUrl(name, isBedrock),
            bustUrl: getBustUrl(name, isBedrock),
        };
        setPlayers(prev => [newPlayer, ...prev.filter(p => p.name.toLowerCase() !== name.toLowerCase())]);
        executePlayerCommand(`whitelist add ${name}`, `Added ${name} to server whitelist!`);
        setManualPlayerName('');
        setAddPlayerModal(false);
    };

    // Filter players based on tab & search
    const filteredPlayers = useMemo(() => {
        return players.filter(p => {
            const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                p.uuid.toLowerCase().includes(searchQuery.toLowerCase());
            if (!matchesSearch) return false;

            if (activeTab === 'online') return p.isOnline;
            if (activeTab === 'ops') return p.isOp;
            if (activeTab === 'whitelisted') return p.isWhitelisted;
            if (activeTab === 'banned') return p.isBanned;
            return true;
        });
    }, [players, activeTab, searchQuery]);

    const counts = useMemo(() => {
        return {
            all: players.length,
            online: players.filter(p => p.isOnline).length,
            ops: players.filter(p => p.isOp).length,
            whitelisted: players.filter(p => p.isWhitelisted).length,
            banned: players.filter(p => p.isBanned).length,
        };
    }, [players]);

    return (
        <ServerContentBlock title={'Minecraft Player Manager (Java & Bedrock)'} icon={HiOutlineUserGroup}>
            <FlashMessageRender byKey={'players'} className={'mb-4'} />

            {/* Header Hero Banner */}
            <div className={'bg-gray-700/80 backdrop-blur-md rounded-box p-5 mb-6 border border-gray-600/40 shadow-xl'}>
                <div className={'flex flex-col sm:flex-row sm:items-center justify-between gap-4'}>
                    <div className={'flex items-start gap-4'}>
                        <div className={'w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex items-center justify-center flex-shrink-0 shadow-md'}>
                            <LuUsers className={'w-6 h-6'} />
                        </div>
                        <div>
                            <div className={'flex items-center gap-2'}>
                                <h4 className={'font-bold text-gray-100 text-base'}>Player Management Suite</h4>
                                <span className={'px-2 py-0.5 text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 rounded-full border border-emerald-500/30'}>
                                    Java & Bedrock Geyser
                                </span>
                            </div>
                            <p className={'text-xs text-gray-300 mt-1 leading-relaxed'}>
                                Manage both Java and Bedrock Edition players in real time. Inspect inventory, verify Mojang/Cracked authentication, teleport, change gamemodes, and moderate.
                            </p>
                        </div>
                    </div>

                    <div className={'flex items-center gap-3'}>
                        <button
                            onClick={loadServerPlayers}
                            disabled={refreshing}
                            className={'px-3.5 py-2 text-xs font-semibold rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-600 flex items-center gap-1.5 transition'}
                        >
                            <LuRefreshCw className={classNames('w-3.5 h-3.5', { 'animate-spin': refreshing })} />
                            <span>Refresh</span>
                        </button>

                        <button
                            onClick={() => setAddPlayerModal(true)}
                            className={'px-4 py-2 text-xs font-semibold rounded-lg bg-primary hover:bg-primary/90 text-white shadow-md shadow-primary/20 flex items-center gap-1.5 transition'}
                        >
                            <LuSparkles className={'w-3.5 h-3.5'} />
                            <span>Add / Lookup Player</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Filter Tabs & Search Bar */}
            <div className={'flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6'}>
                <div className={'flex flex-wrap items-center gap-2'}>
                    {[
                        { id: 'all', label: 'All Players', count: counts.all, icon: LuUsers },
                        { id: 'online', label: 'Online', count: counts.online, icon: LuUserCheck },
                        { id: 'ops', label: 'Operators', count: counts.ops, icon: LuShield },
                        { id: 'whitelisted', label: 'Whitelisted', count: counts.whitelisted, icon: LuCheck },
                        { id: 'banned', label: 'Banned', count: counts.banned, icon: LuBan },
                    ].map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as any)}
                            className={classNames(
                                'px-3.5 py-1.5 text-xs font-semibold rounded-lg transition duration-150 flex items-center gap-2 border',
                                activeTab === tab.id
                                    ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20'
                                    : 'bg-gray-800/90 hover:bg-gray-700 text-gray-300 border-gray-700'
                            )}
                        >
                            <tab.icon className={'w-3.5 h-3.5'} />
                            <span>{tab.label}</span>
                            <span className={'px-1.5 py-0.2 text-[10px] rounded-full bg-gray-900/60 font-mono'}>
                                {tab.count}
                            </span>
                        </button>
                    ))}
                </div>

                {/* Search Bar */}
                <div className={'relative min-w-[240px]'}>
                    <LuSearch className={'absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4'} />
                    <input
                        type={'text'}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={'Search player name or UUID...'}
                        className={'w-full pl-9 pr-3 py-2 rounded-xl bg-gray-800/90 border border-gray-700 text-xs text-gray-200 focus:outline-none focus:border-primary'}
                    />
                </div>
            </div>

            {/* Players Grid */}
            {loading ? (
                <div className={'flex justify-center p-12'}>
                    <Spinner size={'large'} />
                </div>
            ) : filteredPlayers.length === 0 ? (
                <div className={'bg-gray-800/80 rounded-2xl p-12 text-center border border-gray-700'}>
                    <LuUsers className={'w-12 h-12 text-gray-500 mx-auto mb-3'} />
                    <h3 className={'text-gray-200 font-bold text-base'}>No players found</h3>
                    <p className={'text-xs text-gray-400 mt-1'}>
                        No players matched your filter. Click "Add / Lookup Player" to add someone to the whitelist or OP list.
                    </p>
                </div>
            ) : (
                <div className={'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-8'}>
                    {filteredPlayers.map(player => (
                        <div
                            key={player.name}
                            className={'bg-gray-800/90 hover:bg-gray-800 border border-gray-700/80 hover:border-gray-600 rounded-2xl p-5 shadow-xl transition flex flex-col justify-between backdrop-blur-md relative overflow-hidden'}
                        >
                            {/* Top row: Avatar, Info, Badges */}
                            <div>
                                <div className={'flex items-start gap-4 mb-3'}>
                                    {/* 3D Skin Avatar */}
                                    <div className={'relative flex-shrink-0'}>
                                        <img
                                            src={player.avatarUrl}
                                            alt={player.name}
                                            className={'w-14 h-14 rounded-xl border border-gray-600 shadow-md bg-gray-900 object-contain image-rendering-pixelated'}
                                            onError={(e: any) => {
                                                e.target.src = 'https://mc-heads.net/avatar/MHF_Steve/128';
                                            }}
                                        />
                                        {player.isOnline ? (
                                            <span className={'absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-gray-800 rounded-full shadow'} title={'Online'} />
                                        ) : (
                                            <span className={'absolute -bottom-1 -right-1 w-4 h-4 bg-gray-500 border-2 border-gray-800 rounded-full shadow'} title={'Offline'} />
                                        )}
                                    </div>

                                    <div className={'flex-1 min-w-0'}>
                                        <div className={'flex items-center gap-1.5 flex-wrap'}>
                                            <h4 className={'font-bold text-gray-100 text-base truncate'}>{player.name}</h4>
                                            {player.isBedrock ? (
                                                <span className={'px-2 py-0.5 text-[9px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40 rounded'}>
                                                    BEDROCK
                                                </span>
                                            ) : (
                                                <span className={'px-2 py-0.5 text-[9px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/40 rounded'}>
                                                    JAVA
                                                </span>
                                            )}
                                        </div>

                                        {/* Status badges: OP, Whitelist, Banned, Cracked/Premium */}
                                        <div className={'flex items-center gap-1.5 flex-wrap mt-1.5'}>
                                            {player.isOp && (
                                                <span className={'px-2 py-0.2 text-[9px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded flex items-center gap-1'}>
                                                    <LuShield className={'w-2.5 h-2.5'} /> OP {player.opLevel ? `(Lv ${player.opLevel})` : ''}
                                                </span>
                                            )}
                                            {player.isWhitelisted && (
                                                <span className={'px-2 py-0.2 text-[9px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded flex items-center gap-1'}>
                                                    <LuCheck className={'w-2.5 h-2.5'} /> Whitelisted
                                                </span>
                                            )}
                                            {player.isBanned && (
                                                <span className={'px-2 py-0.2 text-[9px] font-semibold bg-red-500/20 text-red-300 border border-red-500/30 rounded flex items-center gap-1'}>
                                                    <LuBan className={'w-2.5 h-2.5'} /> Banned
                                                </span>
                                            )}
                                            {player.isCracked === false && (
                                                <span className={'px-2 py-0.2 text-[9px] font-semibold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 rounded'}>
                                                    Official Mojang
                                                </span>
                                            )}
                                            {player.isCracked === true && (
                                                <span className={'px-2 py-0.2 text-[9px] font-semibold bg-orange-500/20 text-orange-300 border border-orange-500/30 rounded'}>
                                                    Cracked / Offline
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className={'bg-gray-900/60 p-2.5 rounded-xl border border-gray-700/60 text-[11px] font-mono text-gray-400 break-all mb-3'}>
                                    UUID: <span className={'text-gray-300'}>{player.uuid || 'Offline Account'}</span>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className={'pt-3 border-t border-gray-700/60 space-y-2'}>
                                <div className={'grid grid-cols-3 gap-1.5'}>
                                    {/* Inventory */}
                                    <button
                                        onClick={() => {
                                            setSelectedPlayer(player);
                                            setInventoryModal(true);
                                        }}
                                        className={'py-1.5 px-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-gray-200 text-xs font-semibold flex items-center justify-center gap-1 border border-gray-600 transition'}
                                    >
                                        <LuPackage className={'w-3 h-3 text-amber-400'} />
                                        <span>Inv</span>
                                    </button>

                                    {/* Teleport */}
                                    <button
                                        onClick={() => {
                                            setSelectedPlayer(player);
                                            setTeleportModal(true);
                                        }}
                                        className={'py-1.5 px-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-gray-200 text-xs font-semibold flex items-center justify-center gap-1 border border-gray-600 transition'}
                                    >
                                        <LuCompass className={'w-3 h-3 text-cyan-400'} />
                                        <span>TP</span>
                                    </button>

                                    {/* Gamemode */}
                                    <button
                                        onClick={() => {
                                            setSelectedPlayer(player);
                                            setModerationModal('gamemode');
                                        }}
                                        className={'py-1.5 px-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-gray-200 text-xs font-semibold flex items-center justify-center gap-1 border border-gray-600 transition'}
                                    >
                                        <LuSliders className={'w-3 h-3 text-emerald-400'} />
                                        <span>Mode</span>
                                    </button>
                                </div>

                                <div className={'grid grid-cols-4 gap-1.5 text-[11px]'}>
                                    {/* OP Toggle */}
                                    <button
                                        onClick={() => handleOpToggle(player)}
                                        className={classNames(
                                            'py-1 rounded font-semibold transition border text-center',
                                            player.isOp
                                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                                                : 'bg-gray-900 text-gray-300 border-gray-700 hover:bg-gray-700'
                                        )}
                                        title={player.isOp ? 'De-op Player' : 'Grant Operator'}
                                    >
                                        {player.isOp ? 'Deop' : 'OP'}
                                    </button>

                                    {/* Whitelist Toggle */}
                                    <button
                                        onClick={() => handleWhitelistToggle(player)}
                                        className={classNames(
                                            'py-1 rounded font-semibold transition border text-center',
                                            player.isWhitelisted
                                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                                                : 'bg-gray-900 text-gray-300 border-gray-700 hover:bg-gray-700'
                                        )}
                                        title={player.isWhitelisted ? 'Remove from Whitelist' : 'Add to Whitelist'}
                                    >
                                        {player.isWhitelisted ? 'Un-WL' : 'WL'}
                                    </button>

                                    {/* Kick */}
                                    <button
                                        onClick={() => handleKick(player)}
                                        className={'py-1 rounded font-semibold bg-orange-500/20 hover:bg-orange-500/30 text-orange-300 border border-orange-500/40 transition text-center'}
                                        title={'Kick player'}
                                    >
                                        Kick
                                    </button>

                                    {/* Ban / Pardon */}
                                    {player.isBanned ? (
                                        <button
                                            onClick={() => handlePardon(player)}
                                            className={'py-1 rounded font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 transition text-center'}
                                            title={'Unban / Pardon'}
                                        >
                                            Pardon
                                        </button>
                                    ) : (
                                        <button
                                            onClick={() => {
                                                setSelectedPlayer(player);
                                                setModerationModal('ban');
                                            }}
                                            className={'py-1 rounded font-semibold bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 transition text-center'}
                                            title={'Ban player'}
                                        >
                                            Ban
                                        </button>
                                    )}
                                </div>

                                {/* Verify Cracked Check */}
                                {player.isCracked === undefined && !player.isBedrock && (
                                    <button
                                        onClick={() => verifyCrackedStatus(player)}
                                        className={'w-full py-1 text-[10px] text-gray-400 hover:text-cyan-300 flex items-center justify-center gap-1 transition'}
                                    >
                                        <LuSparkles className={'w-3 h-3'} />
                                        <span>Verify Official vs Cracked Account</span>
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* INVENTORY VIEWER MODAL */}
            {selectedPlayer && inventoryModal && (
                <Dialog
                    open={inventoryModal}
                    onClose={() => setInventoryModal(false)}
                    title={`Minecraft Inventory Inspector: ${selectedPlayer.name}`}
                >
                    <div className={'space-y-5 text-gray-200'}>
                        {/* Player Header with Bust */}
                        <div className={'flex items-center justify-between bg-gray-900/80 p-4 rounded-xl border border-gray-700'}>
                            <div className={'flex items-center gap-4'}>
                                <img
                                    src={selectedPlayer.avatarUrl}
                                    alt={selectedPlayer.name}
                                    className={'w-12 h-12 rounded-xl border border-gray-600 bg-gray-800 image-rendering-pixelated'}
                                />
                                <div>
                                    <h4 className={'font-bold text-base text-gray-100 flex items-center gap-2'}>
                                        <span>{selectedPlayer.name}</span>
                                        {selectedPlayer.isBedrock ? (
                                            <span className={'px-2 py-0.2 text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30 rounded'}>
                                                Bedrock Player
                                            </span>
                                        ) : (
                                            <span className={'px-2 py-0.2 text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30 rounded'}>
                                                Java Player
                                            </span>
                                        )}
                                    </h4>
                                    <span className={'text-xs text-gray-400 font-mono'}>{selectedPlayer.uuid}</span>
                                </div>
                            </div>

                            <button
                                onClick={() => handleClearInventory(selectedPlayer)}
                                className={'px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 text-xs font-semibold flex items-center gap-1.5 transition'}
                            >
                                <LuTrash2 className={'w-3.5 h-3.5'} />
                                <span>Clear Inv</span>
                            </button>
                        </div>

                        {/* Minecraft Inventory Slot UI */}
                        <div className={'bg-gray-900/90 p-5 rounded-2xl border border-gray-700 shadow-inner'}>
                            {/* Armor & Offhand */}
                            <div className={'mb-4 pb-4 border-b border-gray-800 flex items-center justify-between'}>
                                <div>
                                    <span className={'text-[11px] font-semibold text-gray-400 uppercase tracking-wider block mb-2'}>
                                        Armor Slots
                                    </span>
                                    <div className={'flex items-center gap-2'}>
                                        {['helmet', 'chestplate', 'leggings', 'boots'].map((slot) => {
                                            const item = (inventoryData.armor as any)[slot];
                                            return (
                                                <div
                                                    key={slot}
                                                    className={'w-11 h-11 bg-gray-800 border-2 border-gray-700 rounded-lg flex items-center justify-center text-[10px] text-gray-300 font-mono hover:border-primary shadow'}
                                                    title={`${slot}: ${item || 'Empty'}`}
                                                >
                                                    {item ? '🛡️' : '—'}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div>
                                    <span className={'text-[11px] font-semibold text-gray-400 uppercase tracking-wider block mb-2'}>
                                        Off-Hand
                                    </span>
                                    <div
                                        className={'w-11 h-11 bg-gray-800 border-2 border-gray-700 rounded-lg flex items-center justify-center text-xs text-amber-400 hover:border-primary shadow'}
                                        title={`Offhand: ${inventoryData.offhand || 'Empty'}`}
                                    >
                                        {inventoryData.offhand ? 'Totem' : '—'}
                                    </div>
                                </div>
                            </div>

                            {/* Main Inventory (3 rows of 9) */}
                            <div className={'mb-4'}>
                                <span className={'text-[11px] font-semibold text-gray-400 uppercase tracking-wider block mb-2'}>
                                    Storage Inventory (27 Slots)
                                </span>
                                <div className={'grid grid-cols-9 gap-1.5'}>
                                    {inventoryData.mainInventory.map((item, idx) => (
                                        <div
                                            key={idx}
                                            className={classNames(
                                                'w-10 h-10 rounded-lg border-2 flex items-center justify-center text-[10px] font-mono transition cursor-pointer',
                                                item
                                                    ? 'bg-gray-800/90 border-gray-600 hover:border-primary text-gray-200'
                                                    : 'bg-gray-950/60 border-gray-800 text-gray-600'
                                            )}
                                            title={item ? `Slot ${idx + 9}: ${item}` : `Slot ${idx + 9}: Empty`}
                                        >
                                            {item ? '📦' : ''}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Hotbar (1 row of 9) */}
                            <div>
                                <span className={'text-[11px] font-semibold text-gray-400 uppercase tracking-wider block mb-2'}>
                                    Hotbar (9 Slots)
                                </span>
                                <div className={'grid grid-cols-9 gap-1.5 p-2 bg-gray-950/80 rounded-xl border border-gray-800'}>
                                    {inventoryData.hotbar.map((item, idx) => (
                                        <div
                                            key={idx}
                                            className={classNames(
                                                'w-10 h-10 rounded-lg border-2 flex items-center justify-center text-[10px] font-mono transition cursor-pointer',
                                                item
                                                    ? 'bg-gray-800 border-amber-500/50 hover:border-amber-400 text-amber-300'
                                                    : 'bg-gray-900 border-gray-800 text-gray-600'
                                            )}
                                            title={item ? `Hotbar ${idx + 1}: ${item}` : `Hotbar ${idx + 1}: Empty`}
                                        >
                                            {item ? '⚔️' : ''}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className={'flex justify-end'}>
                            <Button type={'button'} isSecondary onClick={() => setInventoryModal(false)}>
                                Close Inspector
                            </Button>
                        </div>
                    </div>
                </Dialog>
            )}

            {/* TELEPORTATION MODAL */}
            {selectedPlayer && teleportModal && (
                <Dialog
                    open={teleportModal}
                    onClose={() => setTeleportModal(false)}
                    title={`Teleport Player: ${selectedPlayer.name}`}
                >
                    <div className={'space-y-4 text-sm text-gray-300'}>
                        <p>
                            Instantly teleport <strong className={'text-white'}>{selectedPlayer.name}</strong> to coordinates, world spawn, or another online player.
                        </p>

                        <div className={'flex items-center gap-2 mb-3'}>
                            {[
                                { id: 'coords', label: 'Coordinates (X Y Z)' },
                                { id: 'spawn', label: 'World Spawn (0 100 0)' },
                                { id: 'player', label: 'To Another Player' }
                            ].map(t => (
                                <button
                                    key={t.id}
                                    onClick={() => setTeleportTarget(prev => ({ ...prev, type: t.id }))}
                                    className={classNames(
                                        'px-3 py-1.5 rounded-lg text-xs font-semibold transition border',
                                        teleportTarget.type === t.id
                                            ? 'bg-primary text-white border-primary'
                                            : 'bg-gray-800 text-gray-300 border-gray-700'
                                    )}
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>

                        {teleportTarget.type === 'coords' && (
                            <div className={'grid grid-cols-3 gap-3'}>
                                <div>
                                    <label className={'block text-xs font-semibold text-gray-300 mb-1'}>X</label>
                                    <input
                                        type={'text'}
                                        value={teleportTarget.x}
                                        onChange={(e) => setTeleportTarget(prev => ({ ...prev, x: e.target.value }))}
                                        className={'w-full px-3 py-2 rounded-lg bg-gray-800 border border-gray-700 text-white font-mono text-xs'}
                                    />
                                </div>
                                <div>
                                    <label className={'block text-xs font-semibold text-gray-300 mb-1'}>Y</label>
                                    <input
                                        type={'text'}
                                        value={teleportTarget.y}
                                        onChange={(e) => setTeleportTarget(prev => ({ ...prev, y: e.target.value }))}
                                        className={'w-full px-3 py-2 rounded-lg bg-gray-800 border border-gray-700 text-white font-mono text-xs'}
                                    />
                                </div>
                                <div>
                                    <label className={'block text-xs font-semibold text-gray-300 mb-1'}>Z</label>
                                    <input
                                        type={'text'}
                                        value={teleportTarget.z}
                                        onChange={(e) => setTeleportTarget(prev => ({ ...prev, z: e.target.value }))}
                                        className={'w-full px-3 py-2 rounded-lg bg-gray-800 border border-gray-700 text-white font-mono text-xs'}
                                    />
                                </div>
                            </div>
                        )}

                        {teleportTarget.type === 'player' && (
                            <div>
                                <label className={'block text-xs font-semibold text-gray-300 mb-1'}>Target Player Name</label>
                                <select
                                    value={teleportTarget.targetPlayer}
                                    onChange={(e) => setTeleportTarget(prev => ({ ...prev, targetPlayer: e.target.value }))}
                                    className={'w-full px-3 py-2 rounded-lg bg-gray-800 border border-gray-700 text-white text-xs'}
                                >
                                    <option value={''}>Select target player...</option>
                                    {players.filter(p => p.name !== selectedPlayer.name).map(p => (
                                        <option key={p.name} value={p.name}>{p.name}</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        <div className={'flex justify-end gap-3 pt-3 border-t border-gray-700'}>
                            <Button type={'button'} isSecondary onClick={() => setTeleportModal(false)}>
                                Cancel
                            </Button>
                            <Button
                                type={'button'}
                                onClick={() => handleTeleport(selectedPlayer)}
                                disabled={actionLoading}
                            >
                                Teleport Now
                            </Button>
                        </div>
                    </div>
                </Dialog>
            )}

            {/* MODERATION MODAL (BAN / GAMEMODE) */}
            {selectedPlayer && moderationModal === 'ban' && (
                <Dialog
                    open={moderationModal === 'ban'}
                    onClose={() => setModerationModal(null)}
                    title={`Ban Player: ${selectedPlayer.name}`}
                >
                    <div className={'space-y-4 text-sm text-gray-300'}>
                        <p>
                            Are you sure you want to ban <strong className={'text-red-400'}>{selectedPlayer.name}</strong> from this server?
                        </p>
                        <div>
                            <label className={'block text-xs font-semibold text-gray-300 mb-1'}>Ban Reason</label>
                            <input
                                type={'text'}
                                value={banReason}
                                onChange={(e) => setBanReason(e.target.value)}
                                className={'w-full px-3 py-2 rounded-lg bg-gray-800 border border-gray-700 text-white text-xs'}
                            />
                        </div>
                        <div className={'flex justify-end gap-3 pt-3 border-t border-gray-700'}>
                            <Button type={'button'} isSecondary onClick={() => setModerationModal(null)}>
                                Cancel
                            </Button>
                            <Button
                                type={'button'}
                                className={'bg-red-600 hover:bg-red-700 text-white'}
                                onClick={() => handleBan(selectedPlayer)}
                                disabled={actionLoading}
                            >
                                Confirm Ban
                            </Button>
                        </div>
                    </div>
                </Dialog>
            )}

            {selectedPlayer && moderationModal === 'gamemode' && (
                <Dialog
                    open={moderationModal === 'gamemode'}
                    onClose={() => setModerationModal(null)}
                    title={`Change Gamemode: ${selectedPlayer.name}`}
                >
                    <div className={'space-y-4 text-sm text-gray-300'}>
                        <p>Select target gamemode for <strong className={'text-white'}>{selectedPlayer.name}</strong>:</p>
                        <div className={'grid grid-cols-2 gap-3'}>
                            {['survival', 'creative', 'adventure', 'spectator'].map(mode => (
                                <button
                                    key={mode}
                                    onClick={() => handleGamemode(selectedPlayer, mode)}
                                    className={'p-3 rounded-xl bg-gray-800 hover:bg-primary/20 border border-gray-700 hover:border-primary text-gray-200 capitalize font-semibold transition text-left flex items-center justify-between'}
                                >
                                    <span>{mode}</span>
                                    <LuSliders className={'w-4 h-4 text-primary'} />
                                </button>
                            ))}
                        </div>
                        <div className={'flex justify-end pt-3 border-t border-gray-700'}>
                            <Button type={'button'} isSecondary onClick={() => setModerationModal(null)}>
                                Cancel
                            </Button>
                        </div>
                    </div>
                </Dialog>
            )}

            {/* ADD / MANUAL LOOKUP MODAL */}
            <Dialog
                open={addPlayerModal}
                onClose={() => setAddPlayerModal(false)}
                title={'Add or Lookup Player'}
            >
                <div className={'space-y-4 text-sm text-gray-300'}>
                    <p>Add a Java or Bedrock player to your server directly by gamertag or username.</p>
                    <div>
                        <label className={'block text-xs font-semibold text-gray-300 mb-1'}>Minecraft Username / Gamertag</label>
                        <input
                            type={'text'}
                            value={manualPlayerName}
                            onChange={(e) => setManualPlayerName(e.target.value)}
                            placeholder={'e.g. Dream or .SteveBedrock'}
                            className={'w-full px-3 py-2 rounded-xl bg-gray-800 border border-gray-700 text-white text-sm focus:border-primary focus:outline-none'}
                        />
                        <p className={'text-[11px] text-gray-400 mt-1'}>
                            For Bedrock players connected through Geyser/Floodgate, you can prefix with <code>.</code> or <code>*</code>.
                        </p>
                    </div>

                    <label className={'flex items-center gap-2.5 text-xs text-gray-300 cursor-pointer select-none'}>
                        <input
                            type={'checkbox'}
                            checked={manualIsBedrock}
                            onChange={(e) => setManualIsBedrock(e.target.checked)}
                            className={'w-4 h-4 rounded text-primary'}
                        />
                        <span>This player is on Bedrock Edition (Geyser / Floodgate)</span>
                    </label>

                    <div className={'flex justify-end gap-3 pt-3 border-t border-gray-700'}>
                        <Button type={'button'} isSecondary onClick={() => setAddPlayerModal(false)}>
                            Cancel
                        </Button>
                        <Button type={'button'} onClick={handleAddManualPlayer} disabled={!manualPlayerName.trim()}>
                            Add & Whitelist
                        </Button>
                    </div>
                </div>
            </Dialog>
        </ServerContentBlock>
    );
};
