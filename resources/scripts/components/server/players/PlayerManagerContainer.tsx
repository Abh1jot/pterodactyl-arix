import React, { useEffect, useState, useMemo } from 'react';
import { ServerContext } from '@/state/server';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import { HiOutlineUserGroup } from 'react-icons/hi';
import {
    LuUsers, LuUserCheck, LuShield, LuBan, LuUserX, LuRefreshCw,
    LuCompass, LuPackage, LuZap, LuSearch, LuExternalLink, LuTerminal,
    LuCheck, LuSliders, LuTrash2, LuEye, LuSparkles, LuGlobe, LuUserPlus,
    LuShieldAlert, LuShieldCheck, LuCrown
} from 'react-icons/lu';
import { Button } from '@/components/elements/button/index';
import Spinner from '@/components/elements/Spinner';
import sendCommand from '@/api/server/sendCommand';
import getFileContents from '@/api/server/files/getFileContents';
import saveFileContents from '@/api/server/files/saveFileContents';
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
    bypassesPlayerLimit?: boolean;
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
    const allocations = ServerContext.useStoreState((state) => state.server.data?.allocations || []);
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
    const [opModal, setOpModal] = useState(false);

    // Form inputs for modals
    const [teleportTarget, setTeleportTarget] = useState({ type: 'coords', x: '0', y: '100', z: '0', targetPlayer: '' });
    const [banReason, setBanReason] = useState('Banned by server administrator.');
    const [selectedGamemode, setSelectedGamemode] = useState('survival');
    const [xpAmount, setXpAmount] = useState('30');

    // Add player form
    const [manualPlayerName, setManualPlayerName] = useState('');
    const [manualIsBedrock, setManualIsBedrock] = useState(false);
    const [manualGrantOp, setManualGrantOp] = useState(false);
    const [manualOpLevel, setManualOpLevel] = useState('4');
    const [manualAddToWhitelist, setManualAddToWhitelist] = useState(true);

    // Direct OP Modal form
    const [opPlayerName, setOpPlayerName] = useState('');
    const [opIsBedrock, setOpIsBedrock] = useState(false);
    const [opLevel, setOpLevel] = useState('4');
    const [opBypassLimit, setOpBypassLimit] = useState(false);

    // Inventory viewer state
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

    // Helper: Determine if name or uuid is Bedrock
    const checkIsBedrock = (name: string, pUuid?: string): boolean => {
        if (name.startsWith('.') || name.startsWith('*') || name.startsWith('_')) return true;
        if (pUuid && (pUuid.startsWith('00000000-0000-0000') || (pUuid.replace(/-/g, '').length === 32 && pUuid.startsWith('00000000')))) return true;
        return false;
    };

    // Helper: Avatar URLs
    const getAvatarUrl = (name: string, isBedrock: boolean): string => {
        const cleanName = name.replace(/^[.*_]/, '');
        return `https://mc-heads.net/avatar/${cleanName}/128`;
    };

    const getBustUrl = (name: string, isBedrock: boolean): string => {
        const cleanName = name.replace(/^[.*_]/, '');
        return `https://mc-heads.net/body/${cleanName}/200`;
    };

    // Direct Disk File Updaters (Works whether server is online or offline)
    const updateOpsFile = async (name: string, shouldOp: boolean, level: number = 4, bypassLimit: boolean = false, pUuid?: string): Promise<boolean> => {
        try {
            let ops: any[] = [];
            try {
                const raw = await getFileContents(uuid, 'ops.json');
                ops = JSON.parse(raw);
                if (!Array.isArray(ops)) ops = [];
            } catch {
                ops = [];
            }

            if (shouldOp) {
                const existing = ops.find(o => o.name?.toLowerCase() === name.toLowerCase());
                if (existing) {
                    existing.level = level;
                    existing.bypassesPlayerLimit = bypassLimit;
                } else {
                    ops.push({
                        uuid: pUuid || '00000000-0000-0000-0000-000000000000',
                        name: name,
                        level: level,
                        bypassesPlayerLimit: bypassLimit
                    });
                }
            } else {
                ops = ops.filter(o => o.name?.toLowerCase() !== name.toLowerCase());
            }

            await saveFileContents(uuid, 'ops.json', JSON.stringify(ops, null, 2));
            return true;
        } catch (e) {
            console.error('Failed to write ops.json:', e);
            return false;
        }
    };

    const updateWhitelistFile = async (name: string, shouldWhitelist: boolean, pUuid?: string): Promise<boolean> => {
        try {
            let wl: any[] = [];
            try {
                const raw = await getFileContents(uuid, 'whitelist.json');
                wl = JSON.parse(raw);
                if (!Array.isArray(wl)) wl = [];
            } catch {
                wl = [];
            }

            if (shouldWhitelist) {
                if (!wl.some(w => w.name?.toLowerCase() === name.toLowerCase())) {
                    wl.push({
                        uuid: pUuid || '00000000-0000-0000-0000-000000000000',
                        name: name
                    });
                }
            } else {
                wl = wl.filter(w => w.name?.toLowerCase() !== name.toLowerCase());
            }

            await saveFileContents(uuid, 'whitelist.json', JSON.stringify(wl, null, 2));
            return true;
        } catch (e) {
            console.error('Failed to write whitelist.json:', e);
            return false;
        }
    };

    const updateBannedFile = async (name: string, shouldBan: boolean, reason: string = 'Banned by server administrator', pUuid?: string): Promise<boolean> => {
        try {
            let bp: any[] = [];
            try {
                const raw = await getFileContents(uuid, 'banned-players.json');
                bp = JSON.parse(raw);
                if (!Array.isArray(bp)) bp = [];
            } catch {
                bp = [];
            }

            if (shouldBan) {
                if (!bp.some(b => b.name?.toLowerCase() === name.toLowerCase())) {
                    bp.push({
                        uuid: pUuid || '00000000-0000-0000-0000-000000000000',
                        name: name,
                        created: new Date().toISOString(),
                        source: 'Arix Panel',
                        expires: 'forever',
                        reason: reason
                    });
                }
            } else {
                bp = bp.filter(b => b.name?.toLowerCase() !== name.toLowerCase());
            }

            await saveFileContents(uuid, 'banned-players.json', JSON.stringify(bp, null, 2));
            return true;
        } catch (e) {
            console.error('Failed to write banned-players.json:', e);
            return false;
        }
    };

    // Load actual server player files (usercache, ops, whitelist, banned-players)
    const loadServerPlayers = async () => {
        setRefreshing(true);
        clearFlashes('players');

        const playerMap: Record<string, PlayerData> = {};

        try {
            // 1. usercache.json
            try {
                const usercacheStr = await getFileContents(uuid, 'usercache.json');
                const usercache = JSON.parse(usercacheStr);
                if (Array.isArray(usercache)) {
                    for (const u of usercache) {
                        if (!u || !u.name) continue;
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
            } catch { }

            // 2. ops.json
            try {
                const opsStr = await getFileContents(uuid, 'ops.json');
                const ops = JSON.parse(opsStr);
                if (Array.isArray(ops)) {
                    for (const op of ops) {
                        if (!op || !op.name) continue;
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
                                bypassesPlayerLimit: op.bypassesPlayerLimit || false,
                                isWhitelisted: false,
                                isBanned: false,
                                avatarUrl: getAvatarUrl(op.name, isBedrock),
                                bustUrl: getBustUrl(op.name, isBedrock),
                            };
                        } else {
                            playerMap[key].isOp = true;
                            playerMap[key].opLevel = op.level || 4;
                            playerMap[key].bypassesPlayerLimit = op.bypassesPlayerLimit || false;
                        }
                    }
                }
            } catch { }

            // 3. whitelist.json
            try {
                const wlStr = await getFileContents(uuid, 'whitelist.json');
                const wl = JSON.parse(wlStr);
                if (Array.isArray(wl)) {
                    for (const w of wl) {
                        if (!w || !w.name) continue;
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
            } catch { }

            // 4. banned-players.json
            try {
                const bpStr = await getFileContents(uuid, 'banned-players.json');
                const bp = JSON.parse(bpStr);
                if (Array.isArray(bp)) {
                    for (const b of bp) {
                        if (!b || !b.name) continue;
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
            } catch { }

            // 5. Detect Online Players from Logs (Vanilla, Spigot, Paper, Purpur, Forge, Fabric, Mohist, Bungee, Velocity, Bedrock)
            const onlinePlayerNames = new Set<string>();

            try {
                let logData = '';
                try {
                    logData = await getFileContents(uuid, 'logs/latest.log');
                } catch {
                    try {
                        logData = await getFileContents(uuid, 'logs/proxy.log');
                    } catch { }
                }

                if (logData) {
                    const lines = logData.split('\n');
                    for (const line of lines) {
                        if (/Stopping server|Closing Server|Stopping proxy/i.test(line)) {
                            onlinePlayerNames.clear();
                            continue;
                        }

                        // Match Join events
                        const joinMatch = line.match(/(?:\[.*?\]:\s+|\s*)([a-zA-Z0-9_\.\*]{1,24})(?:\s*\[\/[0-9a-fA-F\.:]+\])?\s+(?:logged in with entity id|joined the game|has connected|connected to)/i)
                            || line.match(/Player connected:\s*([a-zA-Z0-9_\.\*]{1,24})/i);

                        if (joinMatch && joinMatch[1]) {
                            const name = joinMatch[1].trim();
                            if (!['Server', 'INFO', 'WARN', 'ERROR', 'User', 'Thread', 'Proxy'].includes(name)) {
                                onlinePlayerNames.add(name.toLowerCase());
                            }
                        }

                        // Match Leave events
                        const leaveMatch = line.match(/(?:\[.*?\]:\s+|\s*)([a-zA-Z0-9_\.\*]{1,24})\s+(?:lost connection|left the game|disconnected|has disconnected)/i)
                            || line.match(/Player disconnected:\s*([a-zA-Z0-9_\.\*]{1,24})/i);

                        if (leaveMatch && leaveMatch[1]) {
                            onlinePlayerNames.delete(leaveMatch[1].trim().toLowerCase());
                        }

                        // Match /list responses
                        const listMatch = line.match(/(?:players online:\s*|Connected players:\s*|Online:\s*)([^\r\n]+)/i);
                        if (listMatch && listMatch[1]) {
                            const rawList = listMatch[1].trim();
                            if (rawList && !rawList.startsWith('0/')) {
                                const parsedNames = rawList.split(',').map(n => n.trim().replace(/^§[0-9a-fk-or]/g, '')).filter(Boolean);
                                for (const pName of parsedNames) {
                                    if (pName && pName.length <= 24 && !pName.includes(' ') && !['There', 'are', 'of', 'a', 'max'].includes(pName)) {
                                        onlinePlayerNames.add(pName.toLowerCase());
                                    }
                                }
                            }
                        }
                    }
                }
            } catch (e) {
                console.warn('Error reading server logs for online player tracking:', e);
            }

            // Method B: Live Minecraft Server Query Ping Status
            try {
                const defaultAllocation = allocations.find(a => a.isDefault) || allocations[0];
                if (defaultAllocation) {
                    const host = defaultAllocation.ipAlias || defaultAllocation.ip;
                    const port = defaultAllocation.port;
                    if (host && host !== '127.0.0.1' && host !== '0.0.0.0') {
                        const controller = new AbortController();
                        const timeoutId = setTimeout(() => controller.abort(), 3500);
                        const res = await fetch(`https://api.mcstatus.io/v2/status/java/${host}:${port}`, { signal: controller.signal })
                            .catch(() => null);
                        clearTimeout(timeoutId);

                        if (res && res.ok) {
                            const statusData = await res.json();
                            if (statusData && statusData.online && statusData.players?.list) {
                                for (const p of statusData.players.list) {
                                    if (p && (p.name_clean || p.name_raw || p.name)) {
                                        const cleanName = (p.name_clean || p.name_raw || p.name).trim();
                                        onlinePlayerNames.add(cleanName.toLowerCase());
                                        const pKey = cleanName.toLowerCase();
                                        if (!playerMap[pKey]) {
                                            const isBedrock = checkIsBedrock(cleanName, p.uuid);
                                            playerMap[pKey] = {
                                                name: cleanName,
                                                uuid: p.uuid || '',
                                                isBedrock,
                                                isOnline: true,
                                                isOp: false,
                                                isWhitelisted: false,
                                                isBanned: false,
                                                avatarUrl: getAvatarUrl(cleanName, isBedrock),
                                                bustUrl: getBustUrl(cleanName, isBedrock),
                                            };
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            } catch (e) {
                console.warn('Error querying live server status:', e);
            }

            // Apply online status to all matched players
            for (const [key, player] of Object.entries(playerMap)) {
                if (onlinePlayerNames.has(key) || onlinePlayerNames.has(player.name.toLowerCase())) {
                    player.isOnline = true;
                }
            }

            // Trigger non-blocking list command to ensure fresh logs for subsequent checks
            sendCommand(uuid, 'list').catch(() => { });

            // Real server players only - NO FAKE DEMOS
            setPlayers(Object.values(playerMap));
        } catch (err: any) {
            console.error('Error reading player data:', err);
            setPlayers([]);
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
        if (player.isBedrock) return;
        try {
            const cleanName = player.name.replace(/^[.*_]/, '');
            const res = await fetch(`https://playerdb.co/api/player/minecraft/${cleanName}`);
            const data = await res.json();
            const isPremium = data.success === true && data.data?.player?.id;
            setPlayers(prev => prev.map(p => p.name === player.name ? { ...p, isCracked: !isPremium } : p));
        } catch { }
    };

    // Generic command execution helper with offline file sync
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
                message: `Failed to execute live console command: ${err?.message || 'Server must be running.'}`,
            });
        } finally {
            setActionLoading(false);
        }
    };

    // OP Toggle Handler with live console & offline ops.json fallback
    const handleOpToggle = async (player: PlayerData) => {
        const nextOpState = !player.isOp;
        const targetLevel = 4;
        const cmd = nextOpState ? `op ${player.name}` : `deop ${player.name}`;
        const actionLabel = nextOpState ? `Granted OP operator to ${player.name}` : `Revoked OP privileges from ${player.name}`;

        setActionLoading(true);
        clearFlashes('players');

        let liveSuccess = false;
        try {
            await sendCommand(uuid, cmd);
            liveSuccess = true;
        } catch (e) {
            // Server offline (502)
        }

        // Always sync directly to disk ops.json
        const fileSuccess = await updateOpsFile(player.name, nextOpState, targetLevel, false, player.uuid);

        if (liveSuccess) {
            addFlash({
                key: 'players',
                type: 'success',
                message: `${actionLabel} via live server console!`,
            });
        } else if (fileSuccess) {
            addFlash({
                key: 'players',
                type: 'success',
                message: `${actionLabel} in ops.json! (Server is offline; change is saved and will apply on boot)`,
            });
        } else {
            addFlash({
                key: 'players',
                type: 'danger',
                message: `Failed to toggle OP status for ${player.name}.`,
            });
        }

        setActionLoading(false);
        await loadServerPlayers();
    };

    // Whitelist Toggle Handler with live console & offline whitelist.json fallback
    const handleWhitelistToggle = async (player: PlayerData) => {
        const nextWlState = !player.isWhitelisted;
        const cmd = nextWlState ? `whitelist add ${player.name}` : `whitelist remove ${player.name}`;
        const actionLabel = nextWlState ? `Added ${player.name} to whitelist` : `Removed ${player.name} from whitelist`;

        setActionLoading(true);
        clearFlashes('players');

        let liveSuccess = false;
        try {
            await sendCommand(uuid, cmd);
            liveSuccess = true;
        } catch (e) { }

        const fileSuccess = await updateWhitelistFile(player.name, nextWlState, player.uuid);

        if (liveSuccess) {
            addFlash({
                key: 'players',
                type: 'success',
                message: `${actionLabel} via live server console!`,
            });
        } else if (fileSuccess) {
            addFlash({
                key: 'players',
                type: 'success',
                message: `${actionLabel} in whitelist.json! (Server is offline; change is saved and will apply on boot)`,
            });
        } else {
            addFlash({
                key: 'players',
                type: 'danger',
                message: `Failed to update whitelist status for ${player.name}.`,
            });
        }

        setActionLoading(false);
        await loadServerPlayers();
    };

    // Direct OP Modal Submission
    const handleDirectOpSubmit = async () => {
        if (!opPlayerName.trim()) return;
        const name = opPlayerName.trim();
        const levelNum = parseInt(opLevel) || 4;

        setActionLoading(true);
        clearFlashes('players');

        let liveSuccess = false;
        try {
            await sendCommand(uuid, `op ${name}`);
            liveSuccess = true;
        } catch (e) { }

        const fileSuccess = await updateOpsFile(name, true, levelNum, opBypassLimit);

        if (liveSuccess) {
            addFlash({
                key: 'players',
                type: 'success',
                message: `Successfully granted OP (Level ${levelNum}) to ${name}!`,
            });
        } else if (fileSuccess) {
            addFlash({
                key: 'players',
                type: 'success',
                message: `Successfully added ${name} as OP (Level ${levelNum}) in ops.json! (Will apply on server boot)`,
            });
        }

        setOpPlayerName('');
        setOpModal(false);
        setActionLoading(false);
        await loadServerPlayers();
    };

    // Add Player Modal Submission
    const handleAddManualPlayer = async () => {
        if (!manualPlayerName.trim()) return;
        const name = manualPlayerName.trim();
        const isBedrock = manualIsBedrock || checkIsBedrock(name);

        setActionLoading(true);
        clearFlashes('players');

        // Whitelist if checked
        if (manualAddToWhitelist) {
            try { await sendCommand(uuid, `whitelist add ${name}`); } catch (e) { }
            await updateWhitelistFile(name, true);
        }

        // OP if checked
        if (manualGrantOp) {
            const levelNum = parseInt(manualOpLevel) || 4;
            try { await sendCommand(uuid, `op ${name}`); } catch (e) { }
            await updateOpsFile(name, true, levelNum, false);
        }

        addFlash({
            key: 'players',
            type: 'success',
            message: `Successfully registered player "${name}"${manualGrantOp ? ' with OP privileges' : ''}!`,
        });

        setManualPlayerName('');
        setAddPlayerModal(false);
        setActionLoading(false);
        await loadServerPlayers();
    };

    const handleKick = (player: PlayerData) => {
        executePlayerCommand(`kick ${player.name} Kicked by server administrator`, `Kicked player ${player.name}`);
        setModerationModal(null);
    };

    const handleBan = async (player: PlayerData) => {
        setActionLoading(true);
        clearFlashes('players');

        let liveSuccess = false;
        try {
            await sendCommand(uuid, `ban ${player.name} ${banReason}`);
            liveSuccess = true;
        } catch (e) { }

        const fileSuccess = await updateBannedFile(player.name, true, banReason, player.uuid);

        if (liveSuccess || fileSuccess) {
            addFlash({
                key: 'players',
                type: 'success',
                message: `Banned player ${player.name}!`,
            });
        }
        setModerationModal(null);
        setActionLoading(false);
        await loadServerPlayers();
    };

    const handlePardon = async (player: PlayerData) => {
        setActionLoading(true);
        clearFlashes('players');

        let liveSuccess = false;
        try {
            await sendCommand(uuid, `pardon ${player.name}`);
            liveSuccess = true;
        } catch (e) { }

        const fileSuccess = await updateBannedFile(player.name, false, '', player.uuid);

        if (liveSuccess || fileSuccess) {
            addFlash({
                key: 'players',
                type: 'success',
                message: `Pardoned & unbanned player ${player.name}!`,
            });
        }
        setModerationModal(null);
        setActionLoading(false);
        await loadServerPlayers();
    };

    const handleGamemode = (player: PlayerData, mode: string) => {
        executePlayerCommand(`gamemode ${mode} ${player.name}`, `Changed gamemode of ${player.name} to ${mode}`);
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
                                Manage both Java and Bedrock Edition players. Real-time OP permissions, whitelist, bans, 3D skins, inventory inspection, and offline file synchronization.
                            </p>
                        </div>
                    </div>

                    {/* Header Action Buttons */}
                    <div className={'flex flex-wrap items-center gap-2.5'}>
                        <button
                            onClick={loadServerPlayers}
                            disabled={refreshing}
                            className={'px-3.5 py-2 text-xs font-semibold rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-600 flex items-center gap-1.5 transition shadow-sm'}
                            title={'Reload player lists'}
                        >
                            <LuRefreshCw className={classNames('w-3.5 h-3.5', { 'animate-spin': refreshing })} />
                            <span>Refresh</span>
                        </button>

                        {/* Dedicated OP Option Button */}
                        <button
                            onClick={() => {
                                setOpPlayerName('');
                                setOpModal(true);
                            }}
                            className={'px-4 py-2 text-xs font-semibold rounded-lg bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-white shadow-md shadow-amber-500/20 flex items-center gap-1.5 transition'}
                        >
                            <LuShield className={'w-3.5 h-3.5'} />
                            <span>OP a Player</span>
                        </button>

                        <button
                            onClick={() => setAddPlayerModal(true)}
                            className={'px-4 py-2 text-xs font-semibold rounded-lg bg-primary hover:bg-primary/90 text-white shadow-md shadow-primary/20 flex items-center gap-1.5 transition'}
                        >
                            <LuUserPlus className={'w-3.5 h-3.5'} />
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

            {/* Players Grid / Clean Empty State */}
            {loading ? (
                <div className={'flex justify-center p-12'}>
                    <Spinner size={'large'} />
                </div>
            ) : filteredPlayers.length === 0 ? (
                <div className={'bg-gray-800/80 rounded-2xl p-12 text-center border border-gray-700 backdrop-blur-md shadow-xl'}>
                    <LuUsers className={'w-14 h-14 text-gray-500 mx-auto mb-3'} />
                    <h3 className={'text-gray-200 font-bold text-lg'}>No Players Recorded Yet</h3>
                    <p className={'text-xs text-gray-400 mt-1 max-w-md mx-auto leading-relaxed'}>
                        Players will automatically populate here as they connect to your server, or you can grant OP permissions or whitelist players directly using the buttons below.
                    </p>
                    <div className={'flex flex-wrap items-center justify-center gap-3 mt-6'}>
                        <button
                            onClick={() => {
                                setOpPlayerName('');
                                setOpModal(true);
                            }}
                            className={'px-5 py-2.5 text-xs font-semibold rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-white shadow-lg shadow-amber-500/25 flex items-center gap-2 transition'}
                        >
                            <LuShield className={'w-4 h-4'} />
                            <span>OP a Player (Java & Bedrock)</span>
                        </button>
                        <button
                            onClick={() => setAddPlayerModal(true)}
                            className={'px-5 py-2.5 text-xs font-semibold rounded-xl bg-gray-700 hover:bg-gray-600 text-gray-200 border border-gray-600 flex items-center gap-2 transition'}
                        >
                            <LuUserPlus className={'w-4 h-4 text-primary'} />
                            <span>Add to Whitelist</span>
                        </button>
                    </div>
                </div>
            ) : (
                <div className={'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-8'}>
                    {filteredPlayers.map(player => (
                        <div
                            key={player.name}
                            className={'bg-gray-800/90 hover:bg-gray-800 border border-gray-700/80 hover:border-gray-600 rounded-2xl p-5 shadow-xl transition flex flex-col justify-between backdrop-blur-md relative overflow-hidden'}
                        >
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

                                        {/* Status badges */}
                                        <div className={'flex items-center gap-1.5 flex-wrap mt-1.5'}>
                                            {player.isOp && (
                                                <span className={'px-2 py-0.2 text-[9px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded flex items-center gap-1'}>
                                                    <LuShield className={'w-2.5 h-2.5'} /> OP (Lv {player.opLevel || 4})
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
                                    {/* OP Option */}
                                    <button
                                        onClick={() => handleOpToggle(player)}
                                        className={classNames(
                                            'py-1 rounded font-semibold transition border text-center flex items-center justify-center gap-1',
                                            player.isOp
                                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                                                : 'bg-yellow-500/10 text-yellow-300 border-yellow-500/30 hover:bg-yellow-500/20'
                                        )}
                                        title={player.isOp ? 'De-op Player' : 'Grant Operator (OP)'}
                                    >
                                        <LuShield className={'w-3 h-3'} />
                                        <span>{player.isOp ? 'Deop' : 'OP'}</span>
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

            {/* DEDICATED OP A PLAYER MODAL */}
            <Dialog
                open={opModal}
                onClose={() => setOpModal(false)}
                title={'Grant Operator (OP) Privileges'}
            >
                <div className={'space-y-4 text-sm text-gray-300'}>
                    <p>
                        Grant operator status to any Java or Bedrock player. Changes are synchronized to the live console (if running) and written directly to <code className={'text-amber-400'}>ops.json</code>.
                    </p>

                    <div>
                        <label className={'block text-xs font-semibold text-gray-300 mb-1.5'}>
                            Player Username / Gamertag
                        </label>
                        <input
                            type={'text'}
                            value={opPlayerName}
                            onChange={(e) => setOpPlayerName(e.target.value)}
                            placeholder={'e.g. Notch, Steve, or .AlexBedrock'}
                            className={'w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-white text-sm focus:border-amber-400 focus:outline-none shadow-inner'}
                        />
                    </div>

                    <div className={'grid grid-cols-1 sm:grid-cols-2 gap-4'}>
                        <div>
                            <label className={'block text-xs font-semibold text-gray-300 mb-1.5'}>
                                OP Permission Level
                            </label>
                            <select
                                value={opLevel}
                                onChange={(e) => setOpLevel(e.target.value)}
                                className={'w-full px-3.5 py-2.5 rounded-xl bg-gray-800 border border-gray-700 text-white text-xs focus:border-amber-400 focus:outline-none'}
                            >
                                <option value={'4'}>Level 4 - Server Owner (All commands & admin)</option>
                                <option value={'3'}>Level 3 - Admin (/ban, /kick, /op)</option>
                                <option value={'2'}>Level 2 - Game Master (/gamemode, /tp, /clear)</option>
                                <option value={'1'}>Level 1 - Moderator (Bypass spawn protection)</option>
                            </select>
                        </div>

                        <div className={'flex flex-col justify-end'}>
                            <label className={'flex items-center gap-2.5 text-xs text-gray-300 cursor-pointer select-none py-2'}>
                                <input
                                    type={'checkbox'}
                                    checked={opBypassLimit}
                                    onChange={(e) => setOpBypassLimit(e.target.checked)}
                                    className={'w-4 h-4 rounded text-amber-500 accent-amber-500'}
                                />
                                <span>Bypass Player Server Limits</span>
                            </label>
                        </div>
                    </div>

                    <label className={'flex items-center gap-2.5 text-xs text-gray-300 cursor-pointer select-none'}>
                        <input
                            type={'checkbox'}
                            checked={opIsBedrock}
                            onChange={(e) => setOpIsBedrock(e.target.checked)}
                            className={'w-4 h-4 rounded text-purple-500 accent-purple-500'}
                        />
                        <span>This player is on Bedrock Edition (Geyser / Floodgate)</span>
                    </label>

                    <div className={'flex justify-end gap-3 pt-3 border-t border-gray-700'}>
                        <Button type={'button'} isSecondary onClick={() => setOpModal(false)}>
                            Cancel
                        </Button>
                        <Button
                            type={'button'}
                            onClick={handleDirectOpSubmit}
                            disabled={!opPlayerName.trim() || actionLoading}
                            className={'bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-white shadow-lg shadow-amber-500/20'}
                        >
                            {actionLoading ? <Spinner size={'small'} /> : <LuShieldCheck className={'w-4 h-4 mr-1.5'} />}
                            <span>Grant OP Status</span>
                        </Button>
                    </div>
                </div>
            </Dialog>

            {/* ADD / MANUAL LOOKUP MODAL */}
            <Dialog
                open={addPlayerModal}
                onClose={() => setAddPlayerModal(false)}
                title={'Add or Lookup Player'}
            >
                <div className={'space-y-4 text-sm text-gray-300'}>
                    <p>Register a Java or Bedrock player to your server lists.</p>
                    <div>
                        <label className={'block text-xs font-semibold text-gray-300 mb-1'}>Minecraft Username / Gamertag</label>
                        <input
                            type={'text'}
                            value={manualPlayerName}
                            onChange={(e) => setManualPlayerName(e.target.value)}
                            placeholder={'e.g. PlayerName or .BedrockName'}
                            className={'w-full px-3 py-2 rounded-xl bg-gray-800 border border-gray-700 text-white text-sm focus:border-primary focus:outline-none'}
                        />
                    </div>

                    <div className={'space-y-2.5 pt-1'}>
                        <label className={'flex items-center gap-2.5 text-xs text-gray-300 cursor-pointer select-none'}>
                            <input
                                type={'checkbox'}
                                checked={manualAddToWhitelist}
                                onChange={(e) => setManualAddToWhitelist(e.target.checked)}
                                className={'w-4 h-4 rounded text-primary accent-primary'}
                            />
                            <span className={'text-gray-200 font-medium'}>Add player to Whitelist (<code className={'text-emerald-400'}>whitelist.json</code>)</span>
                        </label>

                        <label className={'flex items-center gap-2.5 text-xs text-gray-300 cursor-pointer select-none'}>
                            <input
                                type={'checkbox'}
                                checked={manualGrantOp}
                                onChange={(e) => setManualGrantOp(e.target.checked)}
                                className={'w-4 h-4 rounded text-amber-500 accent-amber-500'}
                            />
                            <span className={'text-gray-200 font-medium'}>Grant Operator (OP) privileges</span>
                        </label>

                        {manualGrantOp && (
                            <div className={'pl-6'}>
                                <label className={'block text-[11px] font-semibold text-gray-400 mb-1'}>OP Level</label>
                                <select
                                    value={manualOpLevel}
                                    onChange={(e) => setManualOpLevel(e.target.value)}
                                    className={'w-full px-3 py-1.5 rounded-lg bg-gray-800 border border-gray-700 text-white text-xs'}
                                >
                                    <option value={'4'}>Level 4 - Server Owner (Full admin)</option>
                                    <option value={'3'}>Level 3 - Admin</option>
                                    <option value={'2'}>Level 2 - Game Master</option>
                                    <option value={'1'}>Level 1 - Moderator</option>
                                </select>
                            </div>
                        )}

                        <label className={'flex items-center gap-2.5 text-xs text-gray-300 cursor-pointer select-none'}>
                            <input
                                type={'checkbox'}
                                checked={manualIsBedrock}
                                onChange={(e) => setManualIsBedrock(e.target.checked)}
                                className={'w-4 h-4 rounded text-purple-500 accent-purple-500'}
                            />
                            <span>This is a Bedrock Edition player (Geyser / Floodgate)</span>
                        </label>
                    </div>

                    <div className={'flex justify-end gap-3 pt-3 border-t border-gray-700'}>
                        <Button type={'button'} isSecondary onClick={() => setAddPlayerModal(false)}>
                            Cancel
                        </Button>
                        <Button type={'button'} onClick={handleAddManualPlayer} disabled={!manualPlayerName.trim() || actionLoading}>
                            Save & Add Player
                        </Button>
                    </div>
                </div>
            </Dialog>

            {/* INVENTORY VIEWER MODAL */}
            {selectedPlayer && inventoryModal && (
                <Dialog
                    open={inventoryModal}
                    onClose={() => setInventoryModal(false)}
                    title={`Minecraft Inventory Inspector: ${selectedPlayer.name}`}
                >
                    <div className={'space-y-5 text-gray-200'}>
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

                        <div className={'bg-gray-900/90 p-5 rounded-2xl border border-gray-700 shadow-inner'}>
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

            {/* BAN MODAL */}
            {selectedPlayer && moderationModal === 'ban' && (
                <Dialog
                    open={moderationModal === 'ban'}
                    onClose={() => setModerationModal(null)}
                    title={`Ban Player: ${selectedPlayer.name}`}
                >
                    <div className={'space-y-4 text-sm text-gray-300'}>
                        <p>
                            Are you sure you want to ban <strong className={'text-red-400'}>{selectedPlayer.name}</strong>?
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

            {/* GAMEMODE MODAL */}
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
        </ServerContentBlock>
    );
};
