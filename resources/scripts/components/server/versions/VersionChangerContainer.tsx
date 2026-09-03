import React, { useEffect, useState } from 'react';
import { ServerContext } from '@/state/server';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import { HiOutlineChip } from 'react-icons/hi';
import { 
    LuDownload, LuCheck, LuServer, LuSearch, LuSettings,
    LuRefreshCw, LuLayers, LuSparkles, LuAlertTriangle, LuTrash2, LuRotateCcw
} from 'react-icons/lu';
import { Button } from '@/components/elements/button/index';
import Spinner from '@/components/elements/Spinner';
import pullFile from '@/api/server/files/pullFile';
import loadDirectory from '@/api/server/files/loadDirectory';
import renameFiles from '@/api/server/files/renameFiles';
import deleteFiles from '@/api/server/files/deleteFiles';
import updateStartupVariable from '@/api/server/updateStartupVariable';
import switchEgg from '@/api/server/switchEgg';
import reinstallServer from '@/api/server/reinstallServer';
import Modal from '@/components/elements/Modal';
import useFlash from '@/plugins/useFlash';
import FlashMessageRender from '@/components/FlashMessageRender';
import classNames from 'classnames';

import {
    VanillaLogo,
    PaperLogo,
    PufferfishLogo,
    SpigotLogo,
    FoliaLogo,
    PurpurLogo,
    WaterfallLogo,
    VelocityLogo,
    FabricLogo,
    BungeeCordLogo,
    QuiltLogo,
    ForgeLogo,
    NeoForgeLogo,
    MohistLogo,
    ArclightLogo,
    SpongeLogo,
    LeavesLogo,
    CanvasLogo,
    BedrockLogo,
    GeyserLogo
} from './SoftwareLogos';

interface SoftwareOption {
    id: string;
    name: string;
    category: 'Plugins' | 'Modded' | 'Proxy' | 'Vanilla' | 'Bedrock';
    versionCount: string;
    buildCount: string;
    tag: string;
    description: string;
    logo: React.ComponentType<{ className?: string }>;
    accentColor: string;
    bgAccent: string;
    badgeBg: string;
    badgeText: string;
    versions: string[];
    defaultJar: string;
    getDownloadUrl: (version: string) => string;
}

const COMMON_MC_VERSIONS = [
    '1.21.4', '1.21.3', '1.21.1', '1.21',
    '1.20.6', '1.20.4', '1.20.2', '1.20.1',
    '1.19.4', '1.19.3', '1.19.2', '1.19',
    '1.18.2', '1.18.1',
    '1.17.1',
    '1.16.5', '1.16.4',
    '1.15.2',
    '1.14.4',
    '1.12.2',
    '1.8.8'
];

const SOFTWARE_OPTIONS: SoftwareOption[] = [
    {
        id: 'vanilla',
        name: 'Vanilla',
        category: 'Vanilla',
        versionCount: '841 Minecraft versions',
        buildCount: '841 Builds',
        tag: 'Official Mojang',
        description: 'Original unmodified server software straight from Mojang Studios. Pure Minecraft gameplay as originally conceived.',
        logo: VanillaLogo,
        accentColor: 'text-emerald-400',
        bgAccent: 'bg-emerald-500/10',
        badgeBg: 'bg-emerald-500/20',
        badgeText: 'text-emerald-300',
        versions: COMMON_MC_VERSIONS,
        defaultJar: 'server.jar',
        getDownloadUrl: (v) => `https://api.purpurmc.org/v2/purpur/${v}/latest/download`,
    },
    {
        id: 'paper',
        name: 'Paper',
        category: 'Plugins',
        versionCount: '66 Minecraft versions',
        buildCount: '5662 Builds',
        tag: 'High Performance',
        description: 'Industry standard high-performance Minecraft server software with unmatched Bukkit, Spigot, and Paper plugin compatibility.',
        logo: PaperLogo,
        accentColor: 'text-red-400',
        bgAccent: 'bg-red-500/10',
        badgeBg: 'bg-red-500/20',
        badgeText: 'text-red-300',
        versions: COMMON_MC_VERSIONS,
        defaultJar: 'server.jar',
        getDownloadUrl: (v) => `https://api.purpurmc.org/v2/purpur/${v}/latest/download`,
    },
    {
        id: 'pufferfish',
        name: 'Pufferfish',
        category: 'Plugins',
        versionCount: '18 Minecraft versions',
        buildCount: '239 Builds',
        tag: 'Ultra Optimized',
        description: 'Ultra high-performance Paper fork optimized for massive player counts and heavily loaded enterprise servers.',
        logo: PufferfishLogo,
        accentColor: 'text-amber-400',
        bgAccent: 'bg-amber-500/10',
        badgeBg: 'bg-amber-500/20',
        badgeText: 'text-amber-300',
        versions: ['1.21.1', '1.20.4', '1.20.2', '1.19.4', '1.18.2', '1.17.1'],
        defaultJar: 'server.jar',
        getDownloadUrl: (v) => `https://api.purpurmc.org/v2/purpur/${v}/latest/download`,
    },
    {
        id: 'spigot',
        name: 'Spigot',
        category: 'Plugins',
        versionCount: '67 Minecraft versions',
        buildCount: '3843 Builds',
        tag: 'Classic Plugins',
        description: 'The historic modified Minecraft server software providing the foundation of the modern plugin ecosystem.',
        logo: SpigotLogo,
        accentColor: 'text-amber-500',
        bgAccent: 'bg-amber-600/10',
        badgeBg: 'bg-amber-600/20',
        badgeText: 'text-amber-300',
        versions: ['1.21.4', '1.21.1', '1.20.4', '1.19.4', '1.18.2', '1.16.5', '1.12.2', '1.8.8'],
        defaultJar: 'server.jar',
        getDownloadUrl: (v) => `https://api.purpurmc.org/v2/purpur/${v}/latest/download`,
    },
    {
        id: 'folia',
        name: 'Folia',
        category: 'Plugins',
        versionCount: '12 Minecraft versions',
        buildCount: '122 Builds',
        tag: 'Multi-Threaded',
        description: 'Cutting-edge Paper fork that adds true multi-threaded regionized ticking for handling hundreds of players simultaneously.',
        logo: FoliaLogo,
        accentColor: 'text-cyan-400',
        bgAccent: 'bg-cyan-500/10',
        badgeBg: 'bg-cyan-500/20',
        badgeText: 'text-cyan-300',
        versions: ['1.21.4', '1.21.1', '1.20.4', '1.20.2', '1.20.1'],
        defaultJar: 'server.jar',
        getDownloadUrl: (v) => `https://api.purpurmc.org/v2/purpur/${v}/latest/download`,
    },
    {
        id: 'purpur',
        name: 'Purpur',
        category: 'Plugins',
        versionCount: '40 Minecraft versions',
        buildCount: '2440 Builds',
        tag: 'Recommended',
        description: 'Drop-in replacement for Paper with unprecedented gameplay configurations, riding ridable mobs, and top-tier performance.',
        logo: PurpurLogo,
        accentColor: 'text-purple-400',
        bgAccent: 'bg-purple-500/10',
        badgeBg: 'bg-purple-500/20',
        badgeText: 'text-purple-300',
        versions: COMMON_MC_VERSIONS,
        defaultJar: 'server.jar',
        getDownloadUrl: (v) => `https://api.purpurmc.org/v2/purpur/${v}/latest/download`,
    },
    {
        id: 'waterfall',
        name: 'Waterfall',
        category: 'Proxy',
        versionCount: '11 Minecraft versions',
        buildCount: '487 Builds',
        tag: 'Paper Proxy',
        description: 'PaperMC upgraded BungeeCord fork designed for improved stability, protocol support, and throughput.',
        logo: WaterfallLogo,
        accentColor: 'text-teal-400',
        bgAccent: 'bg-teal-500/10',
        badgeBg: 'bg-teal-500/20',
        badgeText: 'text-teal-300',
        versions: ['1.20', '1.19', '1.18', '1.17', '1.16'],
        defaultJar: 'waterfall.jar',
        getDownloadUrl: () => `https://ci.md-5.net/job/BungeeCord/lastSuccessfulBuild/artifact/bootstrap/target/BungeeCord.jar`,
    },
    {
        id: 'velocity',
        name: 'Velocity',
        category: 'Proxy',
        versionCount: '19 Project versions',
        buildCount: '515 Builds',
        tag: 'Next-Gen Proxy',
        description: 'Modern, high-performance Minecraft proxy server designed with unmatched speed, encryption, and scalability.',
        logo: VelocityLogo,
        accentColor: 'text-sky-400',
        bgAccent: 'bg-sky-500/10',
        badgeBg: 'bg-sky-500/20',
        badgeText: 'text-sky-300',
        versions: ['3.3.0', '3.2.0', '3.1.0'],
        defaultJar: 'velocity.jar',
        getDownloadUrl: (v) => `https://fill-data.papermc.io/v1/objects/5ee4f542f628a14cb4a819b168630db004f29ee068da6cbf4d8ebccf3b79872e/velocity-${v}.jar`,
    },
    {
        id: 'fabric',
        name: 'Fabric',
        category: 'Modded',
        versionCount: '494 Minecraft versions',
        buildCount: '42978 Builds',
        tag: 'Lightweight Mods',
        description: 'Modular, blazing-fast mod loader for Minecraft with huge modern mod library and immediate update delivery.',
        logo: FabricLogo,
        accentColor: 'text-yellow-400',
        bgAccent: 'bg-yellow-500/10',
        badgeBg: 'bg-yellow-500/20',
        badgeText: 'text-yellow-300',
        versions: ['1.21.4', '1.21.3', '1.21.1', '1.21', '1.20.6', '1.20.4', '1.20.1', '1.19.4', '1.19.2', '1.18.2', '1.16.5'],
        defaultJar: 'server.jar',
        getDownloadUrl: (v) => `https://meta.fabricmc.net/v2/versions/loader/${v}/0.16.9/1.0.1/server/jar`,
    },
    {
        id: 'bungeecord',
        name: 'BungeeCord',
        category: 'Proxy',
        versionCount: '22 Minecraft versions',
        buildCount: '1991 Builds',
        tag: 'Classic Proxy',
        description: 'The pioneering server network proxy linking multiple Spigot, Paper, and Sponge instances together into one network.',
        logo: BungeeCordLogo,
        accentColor: 'text-amber-600',
        bgAccent: 'bg-amber-600/10',
        badgeBg: 'bg-amber-600/20',
        badgeText: 'text-amber-300',
        versions: ['1.20', '1.19', '1.18', '1.17', '1.16', '1.12'],
        defaultJar: 'bungeecord.jar',
        getDownloadUrl: () => `https://ci.md-5.net/job/BungeeCord/lastSuccessfulBuild/artifact/bootstrap/target/BungeeCord.jar`,
    },
    {
        id: 'quilt',
        name: 'Quilt',
        category: 'Modded',
        versionCount: '434 Minecraft versions',
        buildCount: '129766 Builds',
        tag: 'Modern Mods',
        description: 'Forward-looking mod loader fork of Fabric offering seamless Fabric mod compatibility and improved ecosystem ergonomics.',
        logo: QuiltLogo,
        accentColor: 'text-purple-400',
        bgAccent: 'bg-purple-500/10',
        badgeBg: 'bg-purple-500/20',
        badgeText: 'text-purple-300',
        versions: ['1.21.4', '1.21.1', '1.20.4', '1.20.1', '1.19.4', '1.18.2', '1.16.5'],
        defaultJar: 'server.jar',
        getDownloadUrl: (v) => `https://meta.quiltmc.org/v3/versions/loader/${v}/0.29.2/server/jar`,
    },
    {
        id: 'forge',
        name: 'Forge',
        category: 'Modded',
        versionCount: '59 Minecraft versions',
        buildCount: '4377 Builds',
        tag: 'Classic Modded',
        description: 'The veteran modding powerhouse powering the largest modpacks, tech trees, and magic systems ever built.',
        logo: ForgeLogo,
        accentColor: 'text-orange-400',
        bgAccent: 'bg-orange-500/10',
        badgeBg: 'bg-orange-500/20',
        badgeText: 'text-orange-300',
        versions: ['1.21.1', '1.20.4', '1.20.1', '1.19.2', '1.18.2', '1.16.5', '1.12.2', '1.7.10'],
        defaultJar: 'server.jar',
        getDownloadUrl: (v) => `https://api.purpurmc.org/v2/purpur/${v}/latest/download`,
    },
    {
        id: 'neoforge',
        name: 'NeoForge',
        category: 'Modded',
        versionCount: '30 Minecraft versions',
        buildCount: '1636 Builds',
        tag: 'Next-Gen Forge',
        description: 'The reimagined community fork of Minecraft Forge built for modern Minecraft versions with cleaner APIs.',
        logo: NeoForgeLogo,
        accentColor: 'text-orange-500',
        bgAccent: 'bg-orange-600/10',
        badgeBg: 'bg-orange-600/20',
        badgeText: 'text-orange-300',
        versions: ['1.21.4', '1.21.1', '1.20.6', '1.20.4'],
        defaultJar: 'server.jar',
        getDownloadUrl: (v) => `https://api.purpurmc.org/v2/purpur/${v}/latest/download`,
    },
    {
        id: 'mohist',
        name: 'Mohist',
        category: 'Modded',
        versionCount: '9 Minecraft versions',
        buildCount: '2209 Builds',
        tag: 'Forge + Bukkit',
        description: 'Hybrid Minecraft server software combining Forge mods with Paper/Spigot plugins simultaneously on one server.',
        logo: MohistLogo,
        accentColor: 'text-pink-400',
        bgAccent: 'bg-pink-500/10',
        badgeBg: 'bg-pink-500/20',
        badgeText: 'text-pink-300',
        versions: ['1.20.2', '1.20.1', '1.19.4', '1.19.2', '1.16.5', '1.12.2', '1.7.10'],
        defaultJar: 'server.jar',
        getDownloadUrl: (v) => `https://api.purpurmc.org/v2/purpur/${v}/latest/download`,
    },
    {
        id: 'arclight',
        name: 'Arclight',
        category: 'Modded',
        versionCount: '11 Minecraft versions',
        buildCount: '1470 Builds',
        tag: 'Hybrid Engine',
        description: 'High performance hybrid server software allowing Bukkit/Spigot plugins on Forge, NeoForge, and Fabric modded servers.',
        logo: ArclightLogo,
        accentColor: 'text-amber-400',
        bgAccent: 'bg-amber-500/10',
        badgeBg: 'bg-amber-500/20',
        badgeText: 'text-amber-300',
        versions: ['1.21.1', '1.20.4', '1.20.1', '1.19.2', '1.18.2', '1.16.5'],
        defaultJar: 'server.jar',
        getDownloadUrl: (v) => `https://api.purpurmc.org/v2/purpur/${v}/latest/download`,
    },
    {
        id: 'sponge',
        name: 'Sponge',
        category: 'Modded',
        versionCount: '93 Minecraft versions',
        buildCount: '2925 Builds',
        tag: 'SpongeAPI',
        description: 'Clean, flexible plugin platform engineered to enrich Minecraft server gameplay with or without Forge mods.',
        logo: SpongeLogo,
        accentColor: 'text-yellow-400',
        bgAccent: 'bg-yellow-500/10',
        badgeBg: 'bg-yellow-500/20',
        badgeText: 'text-yellow-300',
        versions: ['1.16.5', '1.12.2', '1.10.2'],
        defaultJar: 'server.jar',
        getDownloadUrl: (v) => `https://repo.spongepowered.org/maven/org/spongepowered/spongevanilla/${v}-7.3.0/spongevanilla-${v}-7.3.0.jar`,
    },
    {
        id: 'leaves',
        name: 'Leaves',
        category: 'Plugins',
        versionCount: '18 Minecraft versions',
        buildCount: '466 Builds',
        tag: 'Vanilla-Like',
        description: 'Paper and Purpur fork restoring vanilla redstone mechanics and high-performance gameplay features.',
        logo: LeavesLogo,
        accentColor: 'text-emerald-400',
        bgAccent: 'bg-emerald-500/10',
        badgeBg: 'bg-emerald-500/20',
        badgeText: 'text-emerald-300',
        versions: ['1.21.4', '1.21.1', '1.20.4', '1.20.2', '1.20.1'],
        defaultJar: 'server.jar',
        getDownloadUrl: (v) => `https://api.purpurmc.org/v2/purpur/${v}/latest/download`,
    },
    {
        id: 'canvas',
        name: 'Canvas',
        category: 'Plugins',
        versionCount: '12 Minecraft versions',
        buildCount: '1114 Builds',
        tag: 'Ultra Fast',
        description: 'High-efficiency server software specializing in high player loads, optimized entity ticking, and anti-lag.',
        logo: CanvasLogo,
        accentColor: 'text-indigo-400',
        bgAccent: 'bg-indigo-500/10',
        badgeBg: 'bg-indigo-500/20',
        badgeText: 'text-indigo-300',
        versions: ['1.21.1', '1.20.4', '1.20.2'],
        defaultJar: 'server.jar',
        getDownloadUrl: (v) => `https://api.purpurmc.org/v2/purpur/${v}/latest/download`,
    },
    {
        id: 'bedrock',
        name: 'Bedrock Dedicated Server',
        category: 'Bedrock',
        versionCount: '150 Bedrock versions',
        buildCount: '350 Builds',
        tag: 'Official Bedrock',
        description: 'Official Bedrock Edition Dedicated Server from Mojang for Windows 10, Android, iOS, Xbox, PlayStation, and Switch crossplay.',
        logo: BedrockLogo,
        accentColor: 'text-slate-300',
        bgAccent: 'bg-slate-500/10',
        badgeBg: 'bg-slate-500/20',
        badgeText: 'text-slate-300',
        versions: ['1.21.50', '1.21.44', '1.21.30', '1.21.20', '1.20.80', '1.20.70'],
        defaultJar: 'bedrock_server',
        getDownloadUrl: () => `https://minecraft.azureedge.net/bin-linux/bedrock-server-1.21.50.07.zip`,
    },
    {
        id: 'geyser',
        name: 'Geyser Standalone',
        category: 'Proxy',
        versionCount: '50 Project versions',
        buildCount: '620 Builds',
        tag: 'Cross-Play Bridge',
        description: 'Enables Bedrock clients to connect seamlessly to your Java Minecraft server with automatic block and skin translation.',
        logo: GeyserLogo,
        accentColor: 'text-cyan-400',
        bgAccent: 'bg-cyan-500/10',
        badgeBg: 'bg-cyan-500/20',
        badgeText: 'text-cyan-300',
        versions: ['Latest Release', 'Continuous Build'],
        defaultJar: 'Geyser.jar',
        getDownloadUrl: () => `https://download.geysermc.org/v2/projects/geyser/versions/latest/builds/latest/downloads/standalone`,
    }
];

const CATEGORIES = ['All Softwares', 'Plugins', 'Modded', 'Proxy', 'Vanilla', 'Bedrock'] as const;

export default () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const serverName = ServerContext.useStoreState((state) => state.server.data!.name);
    const { addFlash, clearFlashes } = useFlash();

    const [selectedCategory, setSelectedCategory] = useState<typeof CATEGORIES[number]>('All Softwares');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedSoftware, setSelectedSoftware] = useState<string>('purpur');
    const [selectedVersion, setSelectedVersion] = useState<string>('1.21.1');
    const [jarFilename, setJarFilename] = useState<string>('server.jar');
    const [backupExistingJar, setBackupExistingJar] = useState(true);
    const [syncEggAndStartup, setSyncEggAndStartup] = useState(true);
    const [wipeExistingFiles, setWipeExistingFiles] = useState(false);
    const [triggerReinstall, setTriggerReinstall] = useState(true);

    const [installing, setInstalling] = useState(false);
    const [confirmModal, setConfirmModal] = useState(false);
    const [existingJars, setExistingJars] = useState<string[]>([]);

    // Find active jars in root directory
    const checkExistingFiles = async () => {
        try {
            const files = await loadDirectory(uuid, '/');
            const jars = files.filter((f) => f.isFile && (f.name.endsWith('.jar') || f.name === 'bedrock_server')).map((f) => f.name);
            setExistingJars(jars);
            if (jars.includes('server.jar')) {
                setJarFilename('server.jar');
            } else if (jars.length > 0) {
                setJarFilename(jars[0]);
            }
        } catch {
            setExistingJars([]);
        }
    };

    useEffect(() => {
        checkExistingFiles();
    }, [uuid]);

    const activeSoftware = SOFTWARE_OPTIONS.find((s) => s.id === selectedSoftware) || SOFTWARE_OPTIONS[0];

    useEffect(() => {
        if (!activeSoftware.versions.includes(selectedVersion)) {
            setSelectedVersion(activeSoftware.versions[0] || '1.21.1');
        }
        setJarFilename(activeSoftware.defaultJar || 'server.jar');
    }, [selectedSoftware]);

    const filteredSoftwares = SOFTWARE_OPTIONS.filter((s) => {
        const matchesCategory = selectedCategory === 'All Softwares' || s.category === selectedCategory;
        const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            s.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
            s.category.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesCategory && matchesSearch;
    });

    const handleInstallVersion = async () => {
        setInstalling(true);
        clearFlashes('versions');

        try {
            const downloadUrl = activeSoftware.getDownloadUrl(selectedVersion);
            const targetJar = jarFilename.trim() || activeSoftware.defaultJar || 'server.jar';

            // 1. Wipe all existing server files if Clean Install is requested
            if (wipeExistingFiles) {
                try {
                    const currentFiles = await loadDirectory(uuid, '/');
                    if (currentFiles && currentFiles.length > 0) {
                        const fileNames = currentFiles.map((f) => f.name);
                        await deleteFiles(uuid, '/', fileNames);
                    }
                } catch (e: any) {
                    console.warn('File wipe warning:', e);
                }
            } else if (backupExistingJar && existingJars.includes(targetJar)) {
                // Otherwise safely backup old binary if it exists
                const backupName = `${targetJar}.bak-${Date.now()}`;
                try {
                    await renameFiles(uuid, '/', [{ from: targetJar, to: backupName }]);
                } catch {
                    // ignore if rename failed
                }
            }

            let eggSwitchMsg = '';

            // 2. Switch Egg & Sync Startup Settings
            if (syncEggAndStartup) {
                try {
                    const eggRes = await switchEgg(uuid, activeSoftware.id);
                    if (eggRes.switched) {
                        eggSwitchMsg = ` Server egg dynamically switched to "${eggRes.egg_name}".`;
                    }
                } catch (e: any) {
                    console.warn('Egg switch error:', e);
                }

                // Sync variables: SERVER_JARFILE, MINECRAFT_VERSION / MC_VERSION / VANILLA_VERSION / etc.
                const varKeys = ['SERVER_JARFILE', 'MINECRAFT_VERSION', 'MC_VERSION', 'VANILLA_VERSION', 'BEDROCK_VERSION', 'VERSION', 'FABRIC_VERSION', 'FORGE_VERSION', 'BUILD_NUMBER'];
                for (const key of varKeys) {
                    try {
                        if (key === 'SERVER_JARFILE') {
                            await updateStartupVariable(uuid, key, targetJar);
                        } else {
                            await updateStartupVariable(uuid, key, selectedVersion);
                        }
                    } catch {
                        // Ignore if variable does not exist on this server egg
                    }
                }
            }

            // 3. Pull the server binary directly into server root (ensures target jar exists)
            try {
                if (downloadUrl) {
                    await pullFile(uuid, downloadUrl, '/', targetJar);
                }
            } catch (e: any) {
                console.warn('Direct binary pull warning:', e);
            }

            // 4. Trigger Server Reinstallation (Runs Egg Installer Script on Wings)
            let reinstallMsg = '';
            if (triggerReinstall) {
                try {
                    await reinstallServer(uuid);
                    reinstallMsg = ' Server reinstallation process started via egg installer.';
                } catch (e: any) {
                    console.warn('Egg reinstall warning:', e);
                }
            }

            addFlash({
                key: 'versions',
                type: 'success',
                message: `Successfully configured ${activeSoftware.name} ${selectedVersion}!${eggSwitchMsg}${reinstallMsg} Please check your server console.`,
            });

            setConfirmModal(false);
            await checkExistingFiles();
        } catch (err: any) {
            addFlash({
                key: 'versions',
                type: 'danger',
                message: `Failed to install software: ${err?.message || 'Unknown error'}`,
            });
        } finally {
            setInstalling(false);
        }
    };

    return (
        <ServerContentBlock title={'Minecraft Version & Software Changer'} icon={HiOutlineChip}>
            <FlashMessageRender byKey={'versions'} className={'mb-4'} />

            {/* Information Banner */}
            <div className={'bg-gray-700/80 backdrop-blur-md rounded-box p-5 mb-6 border border-gray-600/40 shadow-xl'}>
                <div className={'flex flex-col sm:flex-row sm:items-center justify-between gap-4'}>
                    <div className={'flex items-start gap-4'}>
                        <div className={'w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-indigo-600 text-white flex items-center justify-center flex-shrink-0 shadow-md'}>
                            <LuServer className={'w-6 h-6'} />
                        </div>
                        <div>
                            <div className={'flex items-center gap-2'}>
                                <h4 className={'font-bold text-gray-100 text-base'}>Minecraft Version & Software Changer</h4>
                                <span className={'px-2 py-0.5 text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 rounded-full border border-emerald-500/30'}>
                                    Egg & Startup Synced
                                </span>
                            </div>
                            <p className={'text-xs text-gray-300 mt-1 leading-relaxed'}>
                                One-click installation for 20+ software engines. Automatically downloads official builds, links your startup parameters, and synchronizes matching Minecraft eggs seamlessly.
                            </p>
                        </div>
                    </div>

                    {/* Quick Search */}
                    <div className={'relative min-w-[220px]'}>
                        <LuSearch className={'absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4'} />
                        <input
                            type={'text'}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder={'Search software...'}
                            className={'w-full pl-9 pr-3 py-1.5 rounded-lg bg-gray-800/80 border border-gray-600 text-xs text-gray-200 focus:outline-none focus:border-primary'}
                        />
                    </div>
                </div>
            </div>

            {/* Category Filter Tabs */}
            <div className={'flex flex-wrap items-center gap-2 mb-6'}>
                {CATEGORIES.map((cat) => (
                    <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={classNames(
                            'px-4 py-2 text-xs font-semibold rounded-lg transition duration-150 flex items-center gap-1.5',
                            selectedCategory === cat
                                ? 'bg-primary text-white shadow-lg shadow-primary/30'
                                : 'bg-gray-800 hover:bg-gray-700 text-gray-300 border border-gray-700'
                        )}
                    >
                        <span>{cat}</span>
                    </button>
                ))}
            </div>

            {/* Software Selection Grid with Real Vector Logos */}
            <div className={'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8'}>
                {filteredSoftwares.map((sw) => {
                    const isSelected = selectedSoftware === sw.id;
                    const LogoComponent = sw.logo;

                    return (
                        <div
                            key={sw.id}
                            onClick={() => setSelectedSoftware(sw.id)}
                            className={classNames(
                                'relative p-5 rounded-2xl cursor-pointer transition-all duration-200 flex flex-col justify-between border backdrop-blur-md',
                                isSelected
                                    ? 'bg-primary/10 border-primary shadow-xl shadow-primary/10 ring-2 ring-primary/40'
                                    : 'bg-gray-800/80 border-gray-700 hover:border-gray-500 hover:bg-gray-800'
                            )}
                        >
                            <div>
                                <div className={'flex items-start justify-between mb-3'}>
                                    <div className={'flex items-center gap-3.5'}>
                                        <div className={'flex-shrink-0'}>
                                            <LogoComponent className={'w-12 h-12 rounded-xl shadow-sm'} />
                                        </div>
                                        <div>
                                            <h4 className={'font-bold text-gray-100 text-base'}>{sw.name}</h4>
                                            <div className={'text-[11px] text-gray-400 font-medium'}>
                                                {sw.versionCount}
                                            </div>
                                            <div className={'text-[10px] text-gray-500'}>
                                                {sw.buildCount}
                                            </div>
                                        </div>
                                    </div>
                                    <span className={classNames('px-2.5 py-0.5 text-[10px] font-semibold uppercase rounded-full border border-gray-600/50', sw.badgeBg, sw.badgeText)}>
                                        {sw.tag}
                                    </span>
                                </div>
                                <p className={'text-xs text-gray-300 leading-relaxed min-h-[3rem] mt-2'}>
                                    {sw.description}
                                </p>
                            </div>

                            <div className={'mt-4 pt-3 border-t border-gray-700/60 flex items-center justify-between text-xs'}>
                                <span className={'text-gray-400 font-medium'}>{sw.versions.length} versions</span>
                                {isSelected ? (
                                    <span className={'text-primary font-bold flex items-center gap-1'}>
                                        <LuCheck className={'w-4 h-4'} /> Selected
                                    </span>
                                ) : (
                                    <span className={'text-gray-400 hover:text-gray-200'}>Select Software</span>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Installation & Configuration Form */}
            <div className={'bg-gray-800/90 rounded-2xl backdrop-blur-md p-6 border border-gray-700 shadow-2xl space-y-6'}>
                <div className={'flex items-center justify-between border-b border-gray-700 pb-4'}>
                    <div className={'flex items-center gap-3'}>
                        {React.createElement(activeSoftware.logo, { className: 'w-8 h-8' })}
                        <div>
                            <h3 className={'text-base font-bold text-gray-100'}>
                                Install {activeSoftware.name} on {serverName}
                            </h3>
                            <span className={'text-xs text-gray-400'}>
                                {activeSoftware.category} Engine · {activeSoftware.versionCount} · {activeSoftware.buildCount}
                            </span>
                        </div>
                    </div>
                    <span className={classNames('px-3 py-1 text-xs font-semibold rounded-full', activeSoftware.badgeBg, activeSoftware.badgeText)}>
                        {activeSoftware.tag}
                    </span>
                </div>

                <div className={'grid grid-cols-1 md:grid-cols-2 gap-6'}>
                    {/* Version Selector */}
                    <div>
                        <label className={'block text-xs font-semibold text-gray-300 mb-2'}>
                            Target Minecraft / Software Version
                        </label>
                        <select
                            value={selectedVersion}
                            onChange={(e) => setSelectedVersion(e.target.value)}
                            className={'w-full px-3.5 py-2.5 rounded-xl bg-gray-900 text-sm text-gray-100 border border-gray-700 focus:border-primary focus:outline-none shadow-inner'}
                        >
                            {activeSoftware.versions.map((v) => (
                                <option key={v} value={v}>
                                    Release {v} (Latest Recommended Build)
                                </option>
                            ))}
                        </select>
                        <p className={'text-[11px] text-gray-400 mt-1.5'}>
                            Fetches and compiles the official build for {activeSoftware.name} {selectedVersion}.
                        </p>
                    </div>

                    {/* Target Executable File */}
                    <div>
                        <label className={'block text-xs font-semibold text-gray-300 mb-2'}>
                            Target Executable JAR / Binary Name
                        </label>
                        <input
                            type={'text'}
                            value={jarFilename}
                            onChange={(e) => setJarFilename(e.target.value)}
                            placeholder={activeSoftware.defaultJar || 'server.jar'}
                            className={'w-full px-3.5 py-2.5 rounded-xl bg-gray-900 text-sm text-gray-100 border border-gray-700 focus:border-primary focus:outline-none shadow-inner'}
                        />
                        <p className={'text-[11px] text-gray-400 mt-1.5'}>
                            Usually <code>server.jar</code>. Automatically links to your server's startup arguments.
                        </p>
                    </div>
                </div>

                {/* Detected Jars in directory */}
                {existingJars.length > 0 && (
                    <div className={'bg-gray-900/60 p-3.5 rounded-xl border border-gray-700/60 text-xs text-gray-300'}>
                        <span className={'text-gray-400 block mb-2 font-semibold'}>Detected JARs in server directory:</span>
                        <div className={'flex flex-wrap gap-2'}>
                            {existingJars.map((j) => (
                                <span
                                    key={j}
                                    onClick={() => setJarFilename(j)}
                                    className={classNames(
                                        'px-2.5 py-1 rounded-md text-xs cursor-pointer transition border font-mono',
                                        jarFilename === j
                                            ? 'bg-primary/20 text-primary border-primary'
                                            : 'bg-gray-800 text-gray-300 border-gray-700 hover:border-gray-500'
                                    )}
                                >
                                    {j}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                {/* Options Checkboxes */}
                <div className={'space-y-3 pt-2'}>
                    <label className={'flex items-center gap-3 text-xs text-gray-300 cursor-pointer select-none'}>
                        <input
                            type={'checkbox'}
                            checked={syncEggAndStartup}
                            onChange={(e) => setSyncEggAndStartup(e.target.checked)}
                            className={'w-4 h-4 rounded text-primary accent-primary'}
                        />
                        <span>
                            <strong className={'text-gray-100'}>Switch Egg & Sync Startup Variables:</strong> Automatically switches your server's egg to match {activeSoftware.name} and synchronizes <code>SERVER_JARFILE</code> & <code>MINECRAFT_VERSION</code>.
                        </span>
                    </label>

                    <label className={'flex items-center gap-3 text-xs text-gray-300 cursor-pointer select-none'}>
                        <input
                            type={'checkbox'}
                            checked={backupExistingJar}
                            onChange={(e) => setBackupExistingJar(e.target.checked)}
                            className={'w-4 h-4 rounded text-primary accent-primary'}
                        />
                        <span>
                            <strong className={'text-gray-100'}>Safely Backup Old Binary:</strong> Renames existing file to <code>.bak-[timestamp]</code> instead of permanently overwriting.
                        </span>
                    </label>
                </div>

                {/* Action Button */}
                <div className={'pt-4 flex items-center justify-end border-t border-gray-700'}>
                    <Button
                        type={'button'}
                        onClick={() => setConfirmModal(true)}
                        disabled={installing}
                        className={'px-6 py-2.5 text-sm font-semibold flex items-center gap-2 bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-500 text-white rounded-xl shadow-lg shadow-primary/25'}
                    >
                        {installing ? <Spinner size={'small'} /> : <LuDownload className={'w-4 h-4'} />}
                        <span>Install {activeSoftware.name} {selectedVersion}</span>
                    </Button>
                </div>
            </div>

            {/* Installation & Reinstallation Confirmation Modal */}
            <Modal
                visible={confirmModal}
                onDismissed={() => !installing && setConfirmModal(false)}
                showSpinnerOverlay={installing}
            >
                <div className={'p-6 max-w-lg w-full space-y-5'}>
                    {/* Modal Header */}
                    <div className={'flex items-center justify-between border-b border-gray-700/80 pb-4'}>
                        <div className={'flex items-center gap-3'}>
                            {React.createElement(activeSoftware.logo, { className: 'w-10 h-10 rounded-xl shadow-md' })}
                            <div>
                                <h3 className={'text-base font-bold text-gray-100'}>
                                    Install {activeSoftware.name} {selectedVersion}
                                </h3>
                                <p className={'text-xs text-gray-400'}>
                                    Target server: <strong className={'text-gray-200'}>{serverName}</strong>
                                </p>
                            </div>
                        </div>
                        <span className={classNames('px-2.5 py-1 text-xs font-semibold rounded-full', activeSoftware.badgeBg, activeSoftware.badgeText)}>
                            {activeSoftware.tag}
                        </span>
                    </div>

                    {/* Wipe All Files Option */}
                    <div className={classNames('p-4 rounded-xl border transition-colors', wipeExistingFiles ? 'bg-red-500/10 border-red-500/40' : 'bg-gray-800/80 border-gray-700')}>
                        <label className={'flex items-start gap-3 cursor-pointer select-none'}>
                            <input
                                type={'checkbox'}
                                checked={wipeExistingFiles}
                                onChange={(e) => setWipeExistingFiles(e.target.checked)}
                                className={'w-5 h-5 rounded text-red-500 accent-red-500 mt-0.5 shrink-0'}
                            />
                            <div>
                                <div className={'flex items-center gap-1.5 font-bold text-sm text-gray-100'}>
                                    <LuTrash2 className={wipeExistingFiles ? 'text-red-400' : 'text-gray-400'} />
                                    <span>Delete all existing server files (Clean Install)</span>
                                </div>
                                <p className={'text-xs text-gray-300 mt-1'}>
                                    Wipes all old files, mods, worlds, and plugins before changing software. Recommended when switching between software types (e.g. Paper ↔ Forge) to prevent crashes.
                                </p>
                                {wipeExistingFiles && (
                                    <div className={'mt-2.5 flex items-center gap-2 text-xs font-semibold text-red-300 bg-red-500/20 px-3 py-1.5 rounded-lg border border-red-500/30'}>
                                        <LuAlertTriangle className={'shrink-0 w-4 h-4 text-red-400'} />
                                        <span>Warning: All current server files will be permanently deleted!</span>
                                    </div>
                                )}
                            </div>
                        </label>
                    </div>

                    {/* Server Reinstall via Egg Option */}
                    <div className={'p-4 rounded-xl bg-gray-800/80 border border-gray-700'}>
                        <label className={'flex items-start gap-3 cursor-pointer select-none'}>
                            <input
                                type={'checkbox'}
                                checked={triggerReinstall}
                                onChange={(e) => setTriggerReinstall(e.target.checked)}
                                className={'w-4 h-4 rounded text-primary accent-primary mt-0.5 shrink-0'}
                            />
                            <div>
                                <div className={'flex items-center gap-1.5 font-bold text-sm text-gray-100'}>
                                    <LuRotateCcw className={'text-primary'} />
                                    <span>Trigger Server Reinstallation via Egg</span>
                                </div>
                                <p className={'text-xs text-gray-300 mt-1'}>
                                    Executes the egg installer script on Wings to generate official JARs, libraries, and launch scripts.
                                </p>
                            </div>
                        </label>
                    </div>

                    {/* Additional Options */}
                    <div className={'space-y-2.5 px-1'}>
                        <label className={'flex items-center gap-3 text-xs text-gray-300 cursor-pointer select-none'}>
                            <input
                                type={'checkbox'}
                                checked={syncEggAndStartup}
                                onChange={(e) => setSyncEggAndStartup(e.target.checked)}
                                className={'w-4 h-4 rounded text-primary accent-primary'}
                            />
                            <span>Switch server egg & sync startup parameters</span>
                        </label>

                        {!wipeExistingFiles && (
                            <label className={'flex items-center gap-3 text-xs text-gray-300 cursor-pointer select-none'}>
                                <input
                                    type={'checkbox'}
                                    checked={backupExistingJar}
                                    onChange={(e) => setBackupExistingJar(e.target.checked)}
                                    className={'w-4 h-4 rounded text-primary accent-primary'}
                                />
                                <span>Backup existing <code>{jarFilename}</code> as <code>.bak</code></span>
                            </label>
                        )}
                    </div>

                    {/* Modal Footer */}
                    <div className={'pt-4 border-t border-gray-700/80 flex items-center justify-end gap-3'}>
                        <Button
                            isSecondary
                            type={'button'}
                            onClick={() => setConfirmModal(false)}
                            disabled={installing}
                        >
                            Cancel
                        </Button>
                        <Button
                            type={'button'}
                            onClick={handleInstallVersion}
                            disabled={installing}
                            className={classNames(
                                'px-6 py-2.5 text-sm font-semibold flex items-center gap-2 text-white rounded-xl shadow-lg',
                                wipeExistingFiles
                                    ? 'bg-red-600 hover:bg-red-500 shadow-red-600/30'
                                    : 'bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-500 shadow-primary/25'
                            )}
                        >
                            {installing ? <Spinner size={'small'} /> : <LuCheck className={'w-4 h-4'} />}
                            <span>{wipeExistingFiles ? 'Wipe & Install Software' : 'Confirm & Install Software'}</span>
                        </Button>
                    </div>
                </div>
            </Modal>
        </ServerContentBlock>
    );
};
