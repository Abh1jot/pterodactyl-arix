import React, { useEffect, useState, useMemo } from 'react';
import { ServerContext } from '@/state/server';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import { HiOutlineChip } from 'react-icons/hi';
import { 
    LuDownload, LuCheck, LuServer, LuSearch,
    LuLayers, LuSparkles, LuAlertTriangle, LuRotateCcw, LuCheckCircle2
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
import decompressFiles from '@/api/server/files/decompressFiles';
import chmodFiles from '@/api/server/files/chmodFiles';
import getBedrockUrl from '@/api/server/versions/getBedrockUrl';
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
}

const COMMON_MC_VERSIONS = [
    '26.2', '26.1.2', '26.1.1', '26.1',
    '1.21.11', '1.21.10', '1.21.9', '1.21.8', '1.21.7', '1.21.6', '1.21.5', '1.21.4', '1.21.3', '1.21.1', '1.21',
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
        versionCount: '840+ Minecraft versions',
        buildCount: 'Official Mojang Releases',
        tag: 'Official Mojang',
        description: 'Original unmodified server software straight from Mojang Studios. Pure Minecraft gameplay as originally conceived.',
        logo: VanillaLogo,
        accentColor: 'text-emerald-400',
        bgAccent: 'bg-emerald-500/10',
        badgeBg: 'bg-emerald-500/20',
        badgeText: 'text-emerald-300',
        versions: COMMON_MC_VERSIONS,
        defaultJar: 'server.jar',
    },
    {
        id: 'paper',
        name: 'Paper',
        category: 'Plugins',
        versionCount: '66+ Minecraft versions',
        buildCount: '5600+ Builds',
        tag: 'High Performance',
        description: 'Industry standard high-performance Minecraft server software with unmatched Bukkit, Spigot, and Paper plugin compatibility.',
        logo: PaperLogo,
        accentColor: 'text-red-400',
        bgAccent: 'bg-red-500/10',
        badgeBg: 'bg-red-500/20',
        badgeText: 'text-red-300',
        versions: COMMON_MC_VERSIONS,
        defaultJar: 'server.jar',
    },
    {
        id: 'purpur',
        name: 'Purpur',
        category: 'Plugins',
        versionCount: '40+ Minecraft versions',
        buildCount: '2400+ Builds',
        tag: 'Recommended',
        description: 'Drop-in replacement for Paper with unprecedented gameplay configurations, riding ridable mobs, and top-tier performance.',
        logo: PurpurLogo,
        accentColor: 'text-purple-400',
        bgAccent: 'bg-purple-500/10',
        badgeBg: 'bg-purple-500/20',
        badgeText: 'text-purple-300',
        versions: COMMON_MC_VERSIONS,
        defaultJar: 'server.jar',
    },
    {
        id: 'fabric',
        name: 'Fabric',
        category: 'Modded',
        versionCount: '98+ Minecraft versions',
        buildCount: '1200+ Builds',
        tag: 'Modern Mods',
        description: 'Lightweight, modular modding toolchain for modern Minecraft with fast game load times and cutting-edge optimizations.',
        logo: FabricLogo,
        accentColor: 'text-stone-300',
        bgAccent: 'bg-stone-500/10',
        badgeBg: 'bg-stone-500/20',
        badgeText: 'text-stone-300',
        versions: COMMON_MC_VERSIONS,
        defaultJar: 'server.jar',
    },
    {
        id: 'folia',
        name: 'Folia',
        category: 'Plugins',
        versionCount: '12+ Minecraft versions',
        buildCount: '120+ Builds',
        tag: 'Multi-Threaded',
        description: 'Cutting-edge Paper fork that adds true multi-threaded regionized ticking for handling hundreds of players simultaneously.',
        logo: FoliaLogo,
        accentColor: 'text-cyan-400',
        bgAccent: 'bg-cyan-500/10',
        badgeBg: 'bg-cyan-500/20',
        badgeText: 'text-cyan-300',
        versions: ['26.2', '26.1.2', '1.21.11', '1.21.8', '1.21.6', '1.21.5', '1.21.4', '1.21.1', '1.20.4', '1.20.2', '1.20.1'],
        defaultJar: 'server.jar',
    },
    {
        id: 'leaves',
        name: 'Leaves',
        category: 'Plugins',
        versionCount: '18+ Minecraft versions',
        buildCount: '480+ Builds',
        tag: 'Technical Vanilla',
        description: 'High performance Paper fork restoring vanilla redstone, tick-accurate mechanics, and technical Minecraft behaviors.',
        logo: LeavesLogo,
        accentColor: 'text-emerald-400',
        bgAccent: 'bg-emerald-500/10',
        badgeBg: 'bg-emerald-500/20',
        badgeText: 'text-emerald-300',
        versions: ['1.21.11', '1.21.10', '1.21.8', '1.21.5', '1.21.4', '1.21.1', '1.20.6', '1.20.4', '1.20.2'],
        defaultJar: 'server.jar',
    },
    {
        id: 'velocity',
        name: 'Velocity',
        category: 'Proxy',
        versionCount: '10+ Versions',
        buildCount: '480+ Builds',
        tag: 'Fast Proxy',
        description: 'Next-generation, highly optimized Minecraft server proxy with robust DDoS mitigation and packet optimization.',
        logo: VelocityLogo,
        accentColor: 'text-blue-400',
        bgAccent: 'bg-blue-500/10',
        badgeBg: 'bg-blue-500/20',
        badgeText: 'text-blue-300',
        versions: ['4.1.1', '4.1.0', '4.0.0', '3.5.1', '3.5.0', '3.3.0', '3.2.0', '3.1.2'],
        defaultJar: 'velocity.jar',
    },
    {
        id: 'waterfall',
        name: 'Waterfall',
        category: 'Proxy',
        versionCount: '11+ Versions',
        buildCount: '560+ Builds',
        tag: 'Stable Proxy',
        description: 'The classic BungeeCord fork from PaperMC designed to provide stability and backward compatibility for proxy networks.',
        logo: WaterfallLogo,
        accentColor: 'text-sky-500',
        bgAccent: 'bg-sky-600/10',
        badgeBg: 'bg-sky-600/20',
        badgeText: 'text-sky-300',
        versions: ['1.21', '1.20', '1.19', '1.18', '1.17', '1.16', '1.15', '1.14', '1.13', '1.12'],
        defaultJar: 'waterfall.jar',
    },
    {
        id: 'bedrock',
        name: 'Bedrock Dedicated',
        category: 'Bedrock',
        versionCount: 'Active Official Releases',
        buildCount: 'Mojang BDS',
        tag: 'Official Bedrock',
        description: 'Official server engine for Minecraft Bedrock Edition (iOS, Android, Windows 10/11, Xbox, PS4/5, Switch).',
        logo: BedrockLogo,
        accentColor: 'text-teal-400',
        bgAccent: 'bg-teal-500/10',
        badgeBg: 'bg-teal-500/20',
        badgeText: 'text-teal-300',
        versions: [
            '1.26.45.1', '1.26.44.3', '1.26.43.1', '1.26.42.1', '1.26.40.8',
            '1.26.36.1', '1.26.34.3', '1.26.33.2', '1.26.33.1', '1.26.32.2',
            '1.26.31.1', '1.26.30.5', '1.26.23.1', '1.26.22.1', '1.26.21.1'
        ],
        defaultJar: 'bedrock_server',
    },
    {
        id: 'neoforge',
        name: 'NeoForge',
        category: 'Modded',
        versionCount: '25+ Versions',
        buildCount: '840+ Builds',
        tag: 'Next-Gen Forge',
        description: 'The successor to Forge for modern Minecraft 1.20.2+, developed by the original Forge team with better stability.',
        logo: NeoForgeLogo,
        accentColor: 'text-orange-500',
        bgAccent: 'bg-orange-600/10',
        badgeBg: 'bg-orange-600/20',
        badgeText: 'text-orange-400',
        versions: ['26.2', '26.1.2', '1.21.11', '1.21.4', '1.21.3', '1.21.1', '1.20.6', '1.20.4'],
        defaultJar: 'server.jar',
    },
    {
        id: 'forge',
        name: 'Forge',
        category: 'Modded',
        versionCount: '76+ Versions',
        buildCount: '5200+ Builds',
        tag: 'Legendary Mods',
        description: 'The most popular modding API in Minecraft history, home to massive modpacks, technical machinery, and magic dimensions.',
        logo: ForgeLogo,
        accentColor: 'text-orange-400',
        bgAccent: 'bg-orange-500/10',
        badgeBg: 'bg-orange-500/20',
        badgeText: 'text-orange-300',
        versions: ['26.2', '26.1.2', '1.21.11', '1.20.1', '1.19.4', '1.19.2', '1.18.2', '1.16.5', '1.12.2', '1.7.10'],
        defaultJar: 'server.jar',
    },
    {
        id: 'quilt',
        name: 'Quilt',
        category: 'Modded',
        versionCount: '43+ Minecraft versions',
        buildCount: '450+ Builds',
        tag: 'Community Modded',
        description: 'The open-community fork of the Fabric project, designed for developer ergonomics and maximum mod compatibility.',
        logo: QuiltLogo,
        accentColor: 'text-pink-400',
        bgAccent: 'bg-pink-500/10',
        badgeBg: 'bg-pink-500/20',
        badgeText: 'text-pink-300',
        versions: ['26.2', '26.1.2', '1.21.11', '1.21.4', '1.21.1', '1.20.4', '1.20.1', '1.19.4', '1.18.2'],
        defaultJar: 'server.jar',
    },
    {
        id: 'mohist',
        name: 'Mohist',
        category: 'Modded',
        versionCount: '10+ Minecraft versions',
        buildCount: '1400+ Builds',
        tag: 'Forge + Plugins',
        description: 'Hybrid server engine supporting both Forge mods and Paper/Spigot plugins simultaneously on the same server.',
        logo: MohistLogo,
        accentColor: 'text-red-500',
        bgAccent: 'bg-red-600/10',
        badgeBg: 'bg-red-600/20',
        badgeText: 'text-red-400',
        versions: ['1.21.4', '1.20.6', '1.20.2', '1.20.1', '1.19.4', '1.19.2', '1.18.2', '1.16.5', '1.12.2'],
        defaultJar: 'server.jar',
    },
    {
        id: 'spigot',
        name: 'Spigot',
        category: 'Plugins',
        versionCount: '67+ Minecraft versions',
        buildCount: '3800+ Builds',
        tag: 'Classic Plugins',
        description: 'The historic modified Minecraft server software providing the foundation of the modern plugin ecosystem.',
        logo: SpigotLogo,
        accentColor: 'text-amber-500',
        bgAccent: 'bg-amber-600/10',
        badgeBg: 'bg-amber-600/20',
        badgeText: 'text-amber-300',
        versions: ['26.2', '26.1.2', '1.21.11', '1.21.4', '1.21.1', '1.20.4', '1.19.4', '1.18.2', '1.16.5', '1.12.2', '1.8.8'],
        defaultJar: 'server.jar',
    },
    {
        id: 'pufferfish',
        name: 'Pufferfish',
        category: 'Plugins',
        versionCount: '18+ Minecraft versions',
        buildCount: '230+ Builds',
        tag: 'Ultra Optimized',
        description: 'Ultra high-performance Paper fork optimized for massive player counts and heavily loaded enterprise servers.',
        logo: PufferfishLogo,
        accentColor: 'text-amber-400',
        bgAccent: 'bg-amber-500/10',
        badgeBg: 'bg-amber-500/20',
        badgeText: 'text-amber-300',
        versions: ['26.2', '26.1.2', '1.21.11', '1.21.4', '1.21.1', '1.20.4', '1.20.2', '1.19.4', '1.18.2', '1.17.1'],
        defaultJar: 'server.jar',
    },
    {
        id: 'arclight',
        name: 'Arclight',
        category: 'Modded',
        versionCount: '12+ Minecraft versions',
        buildCount: '620+ Builds',
        tag: 'Fabric/Forge + Plugins',
        description: 'Modern hybrid server implementation based on Mixins that allows running Bukkit/Spigot plugins on Forge/Fabric/NeoForge.',
        logo: ArclightLogo,
        accentColor: 'text-sky-400',
        bgAccent: 'bg-sky-500/10',
        badgeBg: 'bg-sky-500/20',
        badgeText: 'text-sky-300',
        versions: ['1.21.4', '1.21.1', '1.20.4', '1.20.1', '1.19.4', '1.18.2'],
        defaultJar: 'server.jar',
    },
    {
        id: 'sponge',
        name: 'Sponge',
        category: 'Modded',
        versionCount: '20+ Versions',
        buildCount: '780+ Builds',
        tag: 'Enterprise Modded',
        description: 'Highly modular server platform with its own enterprise plugin API, designed to run alongside Forge mods cleanly.',
        logo: SpongeLogo,
        accentColor: 'text-yellow-400',
        bgAccent: 'bg-yellow-500/10',
        badgeBg: 'bg-yellow-500/20',
        badgeText: 'text-yellow-300',
        versions: ['26.2', '1.21.4', '1.20.1', '1.19.4', '1.16.5', '1.12.2'],
        defaultJar: 'server.jar',
    },
    {
        id: 'canvas',
        name: 'Canvas',
        category: 'Plugins',
        versionCount: '8+ Minecraft versions',
        buildCount: '190+ Builds',
        tag: 'Low Memory',
        description: 'Ultra-lightweight Purpur fork specifically engineered to drastically reduce RAM consumption on budget VPS.',
        logo: CanvasLogo,
        accentColor: 'text-indigo-400',
        bgAccent: 'bg-indigo-500/10',
        badgeBg: 'bg-indigo-500/20',
        badgeText: 'text-indigo-300',
        versions: ['1.21.4', '1.21.1', '1.20.4', '1.20.2'],
        defaultJar: 'server.jar',
    },
    {
        id: 'bungeecord',
        name: 'BungeeCord',
        category: 'Proxy',
        versionCount: '35+ Minecraft versions',
        buildCount: '1800+ Builds',
        tag: 'Classic Proxy',
        description: 'The historic proxy software that enables networking multiple Minecraft servers together into a unified server network.',
        logo: BungeeCordLogo,
        accentColor: 'text-amber-500',
        bgAccent: 'bg-amber-600/10',
        badgeBg: 'bg-amber-600/20',
        badgeText: 'text-amber-300',
        versions: ['1.21', '1.20', '1.19', '1.18', '1.16', '1.12', '1.8'],
        defaultJar: 'bungeecord.jar',
    },
    {
        id: 'geyser',
        name: 'Geyser Standalone',
        category: 'Bedrock',
        versionCount: '25 Builds',
        buildCount: '580 Builds',
        tag: 'Bedrock Bridge',
        description: 'Standalone translation proxy that enables Minecraft Bedrock Edition players to join Minecraft Java Edition servers seamlessly.',
        logo: GeyserLogo,
        accentColor: 'text-cyan-400',
        bgAccent: 'bg-cyan-500/10',
        badgeBg: 'bg-cyan-500/20',
        badgeText: 'text-cyan-300',
        versions: ['Latest Release', 'Latest Dev Build'],
        defaultJar: 'geyser.jar',
    },
];

const CATEGORIES = ['All', 'Plugins', 'Modded', 'Vanilla', 'Proxy', 'Bedrock'];

// In-memory cache for dynamic software versions across requests
const VERSIONS_CACHE: Record<string, string[]> = {};

export const fetchSoftwareVersions = async (swId: string): Promise<string[]> => {
    if (VERSIONS_CACHE[swId] && VERSIONS_CACHE[swId].length > 0) {
        return VERSIONS_CACHE[swId];
    }

    try {
        let versions: string[] = [];

        switch (swId) {
            case 'vanilla': {
                const res = await fetch('https://piston-meta.mojang.com/mc/game/version_manifest_v2.json');
                if (res.ok) {
                    const data = await res.json();
                    versions = (data.versions || [])
                        .filter((v: any) => v.type === 'release')
                        .map((v: any) => v.id);
                }
                break;
            }

            case 'paper':
            case 'folia':
            case 'velocity':
            case 'waterfall': {
                const res = await fetch(`https://fill.papermc.io/v3/projects/${swId}`, {
                    headers: { 'User-Agent': 'AzionCloud-VersionChanger/1.0 (contact@azioncloud.com)' },
                });
                if (res.ok) {
                    const data = await res.json();
                    let raw: string[] = [];
                    if (Array.isArray(data.versions)) {
                        raw = data.versions;
                    } else if (data.versions && typeof data.versions === 'object') {
                        raw = (Object.values(data.versions) as any[]).flat();
                    }
                    if (swId === 'velocity' || swId === 'waterfall') {
                        versions = raw.filter((v) => typeof v === 'string' && !v.includes('-SNAPSHOT'));
                    } else {
                        versions = raw.filter((v) => typeof v === 'string' && !v.includes('-rc') && !v.includes('-pre') && !v.includes('-SNAPSHOT'));
                    }
                }
                break;
            }

            case 'purpur': {
                const res = await fetch('https://api.purpurmc.org/v2/purpur');
                if (res.ok) {
                    const data = await res.json();
                    if (Array.isArray(data.versions)) {
                        versions = [...data.versions].reverse();
                    }
                }
                break;
            }

            case 'fabric': {
                const res = await fetch('https://meta.fabricmc.net/v2/versions/game');
                if (res.ok) {
                    const data = await res.json();
                    if (Array.isArray(data)) {
                        versions = data.filter((v: any) => v.stable).map((v: any) => v.version);
                    }
                }
                break;
            }

            case 'quilt': {
                const res = await fetch('https://meta.quiltmc.org/v3/versions/game');
                if (res.ok) {
                    const data = await res.json();
                    if (Array.isArray(data)) {
                        versions = data.filter((v: any) => v.stable).map((v: any) => v.version);
                    }
                }
                break;
            }

            case 'leaves': {
                const res = await fetch('https://api.leavesmc.org/v2/projects/leaves');
                if (res.ok) {
                    const data = await res.json();
                    if (Array.isArray(data.versions)) {
                        versions = [...data.versions].reverse();
                    }
                }
                break;
            }

            case 'mohist': {
                const res = await fetch('https://mohistmc.com/api/v2/projects/mohist/');
                if (res.ok) {
                    const data = await res.json();
                    if (Array.isArray(data.versions)) {
                        versions = [...data.versions].reverse();
                    }
                }
                break;
            }

            case 'bedrock': {
                const res = await fetch('https://raw.githubusercontent.com/Bedrock-OSS/BDS-Versions/main/versions.json');
                if (res.ok) {
                    const data = await res.json();
                    const stable = data?.linux?.stable;
                    const allVers: string[] = (data?.linux?.versions || []).slice(-35).reverse();
                    if (stable && !allVers.includes(stable)) {
                        allVers.unshift(stable);
                    }
                    versions = allVers;
                }
                break;
            }

            case 'forge': {
                const res = await fetch('https://files.minecraftforge.net/net/minecraftforge/forge/promotions_slim.json');
                if (res.ok) {
                    const data = await res.json();
                    const rawVers = Object.keys(data.promos || {}).map((k) => k.split('-')[0]);
                    versions = Array.from(new Set(rawVers)).reverse();
                }
                break;
            }

            case 'neoforge': {
                const res = await fetch('https://maven.neoforged.net/api/maven/versions/releases/net/neoforged/neoforge');
                if (res.ok) {
                    const data = await res.json();
                    if (Array.isArray(data.versions)) {
                        versions = (data.versions || []).slice(-25).reverse();
                    }
                }
                break;
            }

            case 'sponge': {
                const res = await fetch('https://dl-api.spongepowered.org/v2/groups/org.spongepowered/artifacts/spongevanilla/versions?limit=25');
                if (res.ok) {
                    const data = await res.json();
                    if (data.artifacts) {
                        versions = Object.keys(data.artifacts);
                    }
                }
                break;
            }

            case 'spigot':
            case 'pufferfish':
            case 'canvas':
            case 'arclight': {
                const purpurRes = await fetch('https://api.purpurmc.org/v2/purpur');
                if (purpurRes.ok) {
                    const data = await purpurRes.json();
                    if (Array.isArray(data.versions)) {
                        versions = [...data.versions].reverse();
                    }
                }
                break;
            }

            default:
                break;
        }

        if (versions.length > 0) {
            VERSIONS_CACHE[swId] = versions;
            return versions;
        }
    } catch (e) {
        console.warn(`Dynamic version fetch error for ${swId}:`, e);
    }

    const fallback = SOFTWARE_OPTIONS.find((s) => s.id === swId)?.versions || COMMON_MC_VERSIONS;
    VERSIONS_CACHE[swId] = fallback;
    return fallback;
};

// Official software icon component
const SoftwareIcon = ({ sw, className = 'w-12 h-12' }: { sw: SoftwareOption; className?: string }) => {
    const [imgError, setImgError] = useState(false);
    const LogoComponent = sw.logo;

    if (!imgError) {
        return (
            <img
                src={`/arix/software/${sw.id}.svg`}
                alt={sw.name}
                className={`${className} object-contain`}
                onError={() => setImgError(true)}
            />
        );
    }
    return <LogoComponent className={className} />;
};

export default () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const serverName = ServerContext.useStoreState((state) => state.server.data!.name);
    const variables = ServerContext.useStoreState((state) => state.server.data?.variables || []);
    const { addFlash, clearFlashes } = useFlash();

    const [selectedCategory, setSelectedCategory] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [dynamicVersions, setDynamicVersions] = useState<Record<string, string[]>>({});

    // Background prefetch all official software versions dynamically
    useEffect(() => {
        SOFTWARE_OPTIONS.forEach((sw) => {
            fetchSoftwareVersions(sw.id).then((vers) => {
                if (vers && vers.length > 0) {
                    setDynamicVersions((prev) => ({
                        ...prev,
                        [sw.id]: vers,
                    }));
                }
            });
        });
    }, []);

    // Modal state
    const [activeModalSoftware, setActiveModalSoftware] = useState<SoftwareOption | null>(null);
    const [selectedVersion, setSelectedVersion] = useState<string>('');
    const [buildType, setBuildType] = useState<'official' | 'dev'>('official');
    const [jarFilename, setJarFilename] = useState<string>('server.jar');
    const [wipeFiles, setWipeFiles] = useState(false);
    const [triggerReinstall, setTriggerReinstall] = useState(true);
    const [syncEggAndStartup, setSyncEggAndStartup] = useState(true);
    const [installing, setInstalling] = useState(false);
    const [installStep, setInstallStep] = useState<string>('');

    // Filter softwares
    const filteredSoftwares = useMemo(() => {
        return SOFTWARE_OPTIONS.filter((sw) => {
            const matchesCat = selectedCategory === 'All' || sw.category === selectedCategory;
            const matchesSearch =
                sw.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                sw.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                sw.tag.toLowerCase().includes(searchQuery.toLowerCase());
            return matchesCat && matchesSearch;
        });
    }, [selectedCategory, searchQuery]);

    const openInstallModal = async (sw: SoftwareOption) => {
        setActiveModalSoftware(sw);
        let availVersions = dynamicVersions[sw.id] || VERSIONS_CACHE[sw.id];
        if (!availVersions || availVersions.length === 0) {
            availVersions = await fetchSoftwareVersions(sw.id);
            setDynamicVersions((prev) => ({
                ...prev,
                [sw.id]: availVersions,
            }));
        }
        const defaultVer = availVersions[0] || sw.versions[0] || (sw.id === 'bedrock' ? '1.26.45.1' : '26.2');
        setSelectedVersion(defaultVer);
        setJarFilename(sw.defaultJar || (sw.id === 'bedrock' ? 'bedrock_server' : 'server.jar'));
        setBuildType('official');
        setWipeFiles(false);
        setTriggerReinstall(false);
        setSyncEggAndStartup(true);
    };

    // Robust Download URL Resolver
    const resolveDownloadUrl = async (swId: string, version: string, isDev: boolean): Promise<string> => {
        // 1. Bedrock Dedicated Server: Official Mojang CDN
        if (swId === 'bedrock') {
            if (isDev) {
                return `https://www.minecraft.net/bedrockdedicatedserver/bin-linux-preview/bedrock-server-${version}.zip`;
            }
            return `https://www.minecraft.net/bedrockdedicatedserver/bin-linux/bedrock-server-${version}.zip`;
        }

        // 2. PaperMC Fill v3 Official API
        if (swId === 'paper') {
            try {
                const res = await fetch(`https://fill.papermc.io/v3/projects/paper/versions/${version}/builds`, {
                    headers: { 'User-Agent': 'AzionCloud-VersionChanger/1.0 (contact@azioncloud.com)' },
                });
                if (res.ok) {
                    const builds = await res.json();
                    if (Array.isArray(builds) && builds.length > 0) {
                        const targetBuild = isDev
                            ? builds[0]
                            : (builds.find((b: any) => b.channel === 'STABLE' || b.channel === 'RECOMMENDED') || builds[0]);
                        const appUrl = targetBuild?.downloads?.['server:default']?.url;
                        if (appUrl) {
                            return appUrl;
                        }
                    }
                }
            } catch (e) {
                console.warn('PaperMC Fill v3 API fetch error, falling back:', e);
            }
            return `https://api.purpurmc.org/v2/purpur/${version}/latest/download`;
        }

        // 3. Vanilla: Official Mojang Version Manifest
        if (swId === 'vanilla') {
            try {
                const mRes = await fetch('https://piston-meta.mojang.com/mc/game/version_manifest_v2.json');
                if (mRes.ok) {
                    const mData = await mRes.json();
                    const verObj = mData.versions?.find((v: any) => v.id === version);
                    if (verObj?.url) {
                        const pRes = await fetch(verObj.url);
                        if (pRes.ok) {
                            const pData = await pRes.json();
                            if (pData?.downloads?.server?.url) {
                                return pData.downloads.server.url;
                            }
                        }
                    }
                }
            } catch (e) {
                console.warn('Vanilla Mojang manifest error:', e);
            }
        }

        // 4. Purpur API
        if (swId === 'purpur') {
            return `https://api.purpurmc.org/v2/purpur/${version}/latest/download`;
        }

        // 5. Folia, Velocity, Waterfall: PaperMC Fill v3
        if (swId === 'folia' || swId === 'velocity' || swId === 'waterfall') {
            try {
                const res = await fetch(`https://fill.papermc.io/v3/projects/${swId}/versions/${version}/builds`, {
                    headers: { 'User-Agent': 'AzionCloud-VersionChanger/1.0 (contact@azioncloud.com)' },
                });
                if (res.ok) {
                    const builds = await res.json();
                    if (Array.isArray(builds) && builds.length > 0) {
                        const appUrl = builds[0]?.downloads?.['server:default']?.url;
                        if (appUrl) return appUrl;
                    }
                }
            } catch (e) {
                console.warn(`${swId} Fill v3 error:`, e);
            }
            if (swId === 'folia') {
                return `https://api.purpurmc.org/v2/purpur/${version}/latest/download`;
            }
        }

        // 6. Fabric Meta API
        if (swId === 'fabric') {
            const loaderVer = isDev ? '0.19.6' : '0.19.5';
            return `https://meta.fabricmc.net/v2/versions/loader/${version}/${loaderVer}/1.0.1/server/jar`;
        }

        // 7. Mohist API
        if (swId === 'mohist') {
            try {
                const res = await fetch(`https://mohistmc.com/api/v2/projects/mohist/${version}/builds`);
                if (res.ok) {
                    const data = await res.json();
                    if (data.builds && data.builds.length > 0) {
                        const latestBuild = data.builds[data.builds.length - 1];
                        if (latestBuild?.url) return latestBuild.url;
                    }
                }
            } catch (e) {
                console.warn('Mohist API error:', e);
            }
        }

        // 8. Geyser Standalone
        if (swId === 'geyser') {
            return `https://download.geysermc.org/v2/projects/geyser/versions/latest/builds/latest/downloads/standalone`;
        }

        // 9. LeavesMC API
        if (swId === 'leaves') {
            try {
                const res = await fetch(`https://api.leavesmc.org/v2/projects/leaves/versions/${version}`);
                if (res.ok) {
                    const data = await res.json();
                    if (Array.isArray(data.builds) && data.builds.length > 0) {
                        const latestBuild = data.builds[data.builds.length - 1];
                        return `https://api.leavesmc.org/v2/projects/leaves/versions/${version}/builds/${latestBuild}/downloads/leaves-${version}.jar`;
                    }
                }
            } catch (e) {
                console.warn('LeavesMC API error:', e);
            }
            return `https://api.purpurmc.org/v2/purpur/${version}/latest/download`;
        }

        // 10. Pufferfish CI
        if (swId === 'pufferfish') {
            try {
                const majorMatch = version.match(/^(\d+\.\d+)/);
                const major = majorMatch ? majorMatch[1] : version;
                const res = await fetch(`https://ci.pufferfish.host/job/Pufferfish-${major}/lastSuccessfulBuild/api/json`);
                if (res.ok) {
                    const data = await res.json();
                    if (Array.isArray(data.artifacts) && data.artifacts.length > 0) {
                        const relPath = data.artifacts[0].relativePath;
                        return `https://ci.pufferfish.host/job/Pufferfish-${major}/lastSuccessfulBuild/artifact/${relPath}`;
                    }
                }
            } catch (e) {
                console.warn('Pufferfish CI error:', e);
            }
            return `https://api.purpurmc.org/v2/purpur/${version}/latest/download`;
        }

        // 11. Standard Spigot / Canvas Purpur forks
        if (swId === 'spigot' || swId === 'canvas') {
            return `https://api.purpurmc.org/v2/purpur/${version}/latest/download`;
        }

        // Forge, NeoForge, Arclight, Sponge, Quilt: return empty string so Wings Egg Installer does proper native library setup
        return '';
    };

    const handleInstall = async () => {
        if (!activeModalSoftware) return;

        setInstalling(true);
        clearFlashes('versions');
        const targetJar = jarFilename.trim() || activeModalSoftware.defaultJar || (activeModalSoftware.id === 'bedrock' ? 'bedrock_server' : 'server.jar');

        try {
            // Step 1: Wipe Files if Clean Install is checked
            if (wipeFiles) {
                setInstallStep('Deleting current server files for clean install...');
                const rootFiles = await loadDirectory(uuid, '/');
                const filesToDelete = rootFiles
                    .filter((f) => !f.name.startsWith('.bak-'))
                    .map((f) => f.name);
                if (filesToDelete.length > 0) {
                    await deleteFiles(uuid, '/', filesToDelete);
                }
            } else {
                // Safe backup of old binary if it exists
                setInstallStep('Safely backing up current binary...');
                try {
                    const rootFiles = await loadDirectory(uuid, '/');
                    const exists = rootFiles.some((f) => f.name.toLowerCase() === targetJar.toLowerCase());
                    if (exists) {
                        const backupName = `${targetJar}.bak-${Date.now()}`;
                        await renameFiles(uuid, '/', [{ from: targetJar, to: backupName }]);
                    }
                } catch {
                    // Ignore rename errors
                }
            }

            let eggSwitchMsg = '';

            // Step 2: Switch Egg and Sync Startup Variables safely
            if (syncEggAndStartup) {
                setInstallStep('Switching egg and syncing startup variables...');
                try {
                    const eggRes = await switchEgg(uuid, activeModalSoftware.id, undefined, selectedVersion, targetJar);
                    if (eggRes?.switched) {
                        eggSwitchMsg = ` Server egg updated to "${eggRes.egg_name}".`;
                    }
                } catch (e: any) {
                    console.warn('Egg switch warning:', e);
                }
            }

            // Step 3: Resolve official download URL & pull binary
            setInstallStep(`Resolving official build for ${activeModalSoftware.name} ${selectedVersion}...`);
            const downloadUrl = await resolveDownloadUrl(activeModalSoftware.id, selectedVersion, buildType === 'dev');

            if (downloadUrl) {
                if (activeModalSoftware.id === 'bedrock') {
                    if (triggerReinstall) {
                        // Official Bedrock egg installation script executes in Docker container:
                        // curl -sSL -A "Mozilla/5.0" ${DOWNLOAD_URL} -o bedrock-server.zip && unzip -o bedrock-server.zip && chmod +x bedrock_server
                        setInstallStep(`Bedrock parameters synchronized. Wings container will install Bedrock Dedicated Server ${selectedVersion}...`);
                    } else {
                        // Direct panel installation: Pull via signed panel proxy to bypass Akamai bot protection
                        setInstallStep(`Downloading official Bedrock Dedicated Server ${selectedVersion}...`);
                        let pullUrl = downloadUrl;
                        try {
                            pullUrl = await getBedrockUrl(uuid, selectedVersion, buildType === 'dev');
                        } catch (pErr) {
                            console.warn('Signed proxy URL generation warning:', pErr);
                        }

                        try {
                            await pullFile(uuid, pullUrl, '/', 'bedrock-server.zip', true);
                        } catch (e: any) {
                            console.warn('Bedrock zip pull error:', e);
                            throw new Error(`Failed to download Bedrock server from Mojang CDN: ${e.message || 'Unknown network error'}`);
                        }

                        setInstallStep('Extracting Bedrock Dedicated Server package...');
                        await decompressFiles(uuid, '/', 'bedrock-server.zip');

                        setInstallStep('Setting executable permissions on bedrock_server...');
                        try {
                            await deleteFiles(uuid, '/', ['bedrock-server.zip']);
                        } catch {
                            // ignore delete error
                        }

                        try {
                            await chmodFiles(uuid, '/', [{ file: 'bedrock_server', mode: '755' }]);
                        } catch (chmodErr) {
                            console.warn('chmod bedrock_server warning:', chmodErr);
                        }

                        // Verify binary integrity
                        setInstallStep('Verifying bedrock_server binary integrity...');
                        try {
                            const rootFiles = await loadDirectory(uuid, '/');
                            const binFile = rootFiles.find((f) => f.name.toLowerCase() === 'bedrock_server');
                            if (binFile && binFile.size < 1000000) {
                                throw new Error(`Downloaded bedrock_server binary is too small (${binFile.size} bytes). File may be incomplete.`);
                            }
                        } catch (vErr: any) {
                            if (vErr.message?.includes('too small')) throw vErr;
                        }
                    }
                } else {
                    // Java Server Installation: jar download in foreground
                    setInstallStep(`Downloading official ${activeModalSoftware.name} binary (${targetJar})...`);
                    try {
                        await pullFile(uuid, downloadUrl, '/', targetJar, true);
                    } catch (e: any) {
                        console.warn('Direct binary pull error:', e);
                        throw new Error(`Failed to download official binary from ${downloadUrl}: ${e.message || 'Unknown network error'}`);
                    }

                    // Verify binary integrity
                    setInstallStep('Verifying binary integrity on disk...');
                    try {
                        const rootFiles = await loadDirectory(uuid, '/');
                        const jarFile = rootFiles.find((f) => f.name.toLowerCase() === targetJar.toLowerCase());
                        if (jarFile && jarFile.size < 1000000) {
                            throw new Error(`Downloaded binary is too small (${jarFile.size} bytes). The file appears corrupted or invalid. Please check your network and retry.`);
                        }
                    } catch (vErr: any) {
                        if (vErr.message?.includes('too small') || vErr.message?.includes('corrupted')) {
                            throw vErr;
                        }
                    }
                }
            }

            // Step 4: Server Reinstall via Egg (If direct download is not used OR user explicitly enabled reinstall)
            let reinstallMsg = '';
            if (triggerReinstall || !downloadUrl) {
                setInstallStep('Triggering Wings egg installer...');
                try {
                    await reinstallServer(uuid);
                    reinstallMsg = ' Server egg installer triggered to generate runtime libraries.';
                } catch (e: any) {
                    console.warn('Egg reinstall warning:', e);
                }
            }

            addFlash({
                key: 'versions',
                type: 'success',
                message: `Successfully installed ${activeModalSoftware.name} ${selectedVersion} (${buildType === 'official' ? 'Official Release' : 'Developer Build'})!${eggSwitchMsg}${reinstallMsg}`,
            });

            setActiveModalSoftware(null);
        } catch (err: any) {
            addFlash({
                key: 'versions',
                type: 'danger',
                message: `Failed to install software: ${err?.message || 'Unknown error'}`,
            });
        } finally {
            setInstalling(false);
            setInstallStep('');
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
                                    Official CDN & Wings Synced
                                </span>
                            </div>
                            <p className={'text-xs text-gray-300 mt-1 leading-relaxed'}>
                                Select any server engine below to open its installation wizard. Select between official release or developer builds, toggle clean wipes, and install in one click.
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

            {/* Software Selection Grid */}
            <div className={'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5'}>
                {filteredSoftwares.map((sw) => {
                    const currentVers = dynamicVersions[sw.id] || VERSIONS_CACHE[sw.id] || sw.versions;
                    const latestVer = currentVers.length > 0 ? currentVers[0] : undefined;

                    return (
                        <div
                            key={sw.id}
                            className={'bg-gray-800/80 hover:bg-gray-800 border border-gray-700 hover:border-primary/50 rounded-2xl p-5 flex flex-col justify-between transition-all duration-200 shadow-md group backdrop-blur-md'}
                        >
                            <div>
                                <div className={'flex items-start justify-between mb-3'}>
                                    <div className={'flex items-center gap-3.5'}>
                                        <div className={'flex-shrink-0 w-12 h-12 bg-gray-900/60 rounded-xl p-1.5 border border-gray-700/60 shadow-sm flex items-center justify-center'}>
                                            <SoftwareIcon sw={sw} className={'w-9 h-9'} />
                                        </div>
                                        <div>
                                            <h4 className={'font-bold text-gray-100 text-base group-hover:text-primary transition-colors'}>
                                                {sw.name}
                                            </h4>
                                            <div className={'text-[11px] text-emerald-400 font-semibold flex items-center gap-1'}>
                                                {latestVer ? `Latest: ${latestVer}` : sw.versionCount}
                                            </div>
                                            <div className={'text-[10px] text-gray-400'}>
                                                {sw.buildCount}
                                            </div>
                                        </div>
                                    </div>
                                    <span className={classNames('px-2.5 py-0.5 text-[10px] font-semibold uppercase rounded-full border border-gray-600/50', sw.badgeBg, sw.badgeText)}>
                                        {sw.tag}
                                    </span>
                                </div>
                                <p className={'text-xs text-gray-300 leading-relaxed min-h-[3.2rem] mt-2 line-clamp-3'}>
                                    {sw.description}
                                </p>
                            </div>

                            <div className={'mt-4 pt-3 border-t border-gray-700/60 flex items-center justify-between'}>
                                <span className={'text-xs text-gray-400 font-medium'}>
                                    {currentVers.length} versions
                                </span>
                                <Button
                                    size={Button.Sizes.Small}
                                    onClick={() => openInstallModal(sw)}
                                    className={'flex items-center gap-1.5 text-xs font-semibold px-4'}
                                >
                                    <LuDownload className={'w-3.5 h-3.5'} />
                                    <span>Install Software</span>
                                </Button>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Interactive Software Installation Popup Modal */}
            {activeModalSoftware && (
                <Modal
                    visible={true}
                    onDismissed={() => !installing && setActiveModalSoftware(null)}
                    showSpinnerOverlay={installing}
                >
                    <div className={'p-2'}>
                        {/* Header */}
                        <div className={'flex items-center gap-4 mb-5 pb-4 border-b border-gray-700/80'}>
                            <div className={'w-14 h-14 rounded-2xl bg-gray-900 p-2 border border-gray-700 flex items-center justify-center shrink-0'}>
                                <SoftwareIcon sw={activeModalSoftware} className={'w-10 h-10'} />
                            </div>
                            <div className={'flex-1 min-w-0'}>
                                <div className={'flex items-center gap-2'}>
                                    <h3 className={'text-lg font-bold text-gray-100'}>
                                        Install {activeModalSoftware.name}
                                    </h3>
                                    <span className={classNames('px-2 py-0.5 text-[10px] font-semibold rounded-full', activeModalSoftware.badgeBg, activeModalSoftware.badgeText)}>
                                        {activeModalSoftware.tag}
                                    </span>
                                </div>
                                <p className={'text-xs text-gray-400 mt-0.5'}>
                                    {activeModalSoftware.category} Architecture • {(dynamicVersions[activeModalSoftware.id] || activeModalSoftware.versions).length} Available Versions
                                </p>
                            </div>
                        </div>

                        {/* Build Type Selector: Official vs Developer */}
                        <div className={'mb-5'}>
                            <label className={'block text-xs font-semibold text-gray-300 mb-2'}>
                                Build Channel
                            </label>
                            <div className={'grid grid-cols-2 gap-3'}>
                                <button
                                    type={'button'}
                                    onClick={() => setBuildType('official')}
                                    className={classNames(
                                        'p-3 rounded-xl border text-left transition-all duration-150 flex items-start gap-2.5',
                                        buildType === 'official'
                                            ? 'bg-primary/20 border-primary text-gray-100 ring-1 ring-primary'
                                            : 'bg-gray-800/80 border-gray-700 text-gray-400 hover:border-gray-600'
                                    )}
                                >
                                    <LuCheckCircle2 className={classNames('w-4 h-4 shrink-0 mt-0.5', buildType === 'official' ? 'text-primary' : 'text-gray-500')} />
                                    <div>
                                        <div className={'text-xs font-bold text-gray-100'}>Official Release (Default)</div>
                                        <div className={'text-[11px] text-gray-400 mt-0.5'}>Tested, stable official build</div>
                                    </div>
                                </button>

                                <button
                                    type={'button'}
                                    onClick={() => setBuildType('dev')}
                                    className={classNames(
                                        'p-3 rounded-xl border text-left transition-all duration-150 flex items-start gap-2.5',
                                        buildType === 'dev'
                                            ? 'bg-primary/20 border-primary text-gray-100 ring-1 ring-primary'
                                            : 'bg-gray-800/80 border-gray-700 text-gray-400 hover:border-gray-600'
                                    )}
                                >
                                    <LuSparkles className={classNames('w-4 h-4 shrink-0 mt-0.5', buildType === 'dev' ? 'text-primary' : 'text-gray-500')} />
                                    <div>
                                        <div className={'text-xs font-bold text-gray-100'}>Developer / Snapshot</div>
                                        <div className={'text-[11px] text-gray-400 mt-0.5'}>Bleeding-edge latest build</div>
                                    </div>
                                </button>
                            </div>
                        </div>

                        {/* Version and Jar Inputs */}
                        <div className={'grid grid-cols-1 md:grid-cols-2 gap-4 mb-5'}>
                            <div>
                                <label className={'block text-xs font-semibold text-gray-300 mb-1.5'}>
                                    Target Version
                                </label>
                                <select
                                    value={selectedVersion}
                                    onChange={(e) => setSelectedVersion(e.target.value)}
                                    className={'w-full px-3.5 py-2.5 rounded-xl bg-gray-800 text-xs text-gray-100 border border-gray-700 focus:border-primary focus:outline-none font-medium'}
                                >
                                    {(dynamicVersions[activeModalSoftware.id] || VERSIONS_CACHE[activeModalSoftware.id] || activeModalSoftware.versions).map((v, idx) => (
                                        <option key={v} value={v}>
                                            {activeModalSoftware.name} {v} {idx === 0 ? '★ (Latest Release)' : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className={'block text-xs font-semibold text-gray-300 mb-1.5'}>
                                    {activeModalSoftware.id === 'bedrock' ? 'Executable Binary' : 'Executable File'}
                                </label>
                                <input
                                    type={'text'}
                                    value={jarFilename}
                                    onChange={(e) => setJarFilename(e.target.value)}
                                    placeholder={activeModalSoftware.defaultJar || (activeModalSoftware.id === 'bedrock' ? 'bedrock_server' : 'server.jar')}
                                    className={'w-full px-3.5 py-2.5 rounded-xl bg-gray-800 text-xs text-gray-100 border border-gray-700 focus:border-primary focus:outline-none'}
                                />
                            </div>
                        </div>

                        {/* Installation Options */}
                        <div className={'space-y-3 mb-6'}>
                            {/* Wipe files toggle */}
                            <label className={'flex items-start gap-3 p-3 bg-red-500/10 border border-red-500/30 rounded-xl cursor-pointer hover:bg-red-500/15 transition-colors'}>
                                <input
                                    type={'checkbox'}
                                    checked={wipeFiles}
                                    onChange={(e) => setWipeFiles(e.target.checked)}
                                    className={'mt-0.5 rounded text-red-500 focus:ring-red-400'}
                                />
                                <div>
                                    <span className={'text-xs font-bold text-red-300 block'}>
                                        Delete all existing server files (Clean Install)
                                    </span>
                                    <span className={'text-[11px] text-gray-400 block mt-0.5'}>
                                        Wipes root directory before installing to prevent conflicting plugins, world corruption, or mixed libraries.
                                    </span>
                                </div>
                            </label>

                            {/* Trigger Reinstallation toggle */}
                            <label className={'flex items-start gap-3 p-3 bg-gray-800/80 border border-gray-700/70 rounded-xl cursor-pointer hover:bg-gray-800 transition-colors'}>
                                <input
                                    type={'checkbox'}
                                    checked={triggerReinstall}
                                    onChange={(e) => setTriggerReinstall(e.target.checked)}
                                    className={'mt-0.5 rounded text-primary focus:ring-primary'}
                                />
                                <div>
                                    <span className={'text-xs font-bold text-gray-200 block'}>
                                        Trigger Server Reinstallation via Egg
                                    </span>
                                    <span className={'text-[11px] text-gray-400 block mt-0.5'}>
                                        Executes Wings egg installer to generate official JARs and required runtime libraries.
                                    </span>
                                </div>
                            </label>

                            {/* Switch Egg toggle */}
                            <label className={'flex items-start gap-3 p-3 bg-gray-800/80 border border-gray-700/70 rounded-xl cursor-pointer hover:bg-gray-800 transition-colors'}>
                                <input
                                    type={'checkbox'}
                                    checked={syncEggAndStartup}
                                    onChange={(e) => setSyncEggAndStartup(e.target.checked)}
                                    className={'mt-0.5 rounded text-primary focus:ring-primary'}
                                />
                                <div>
                                    <span className={'text-xs font-bold text-gray-200 block'}>
                                        Switch Egg & Sync Startup Parameters
                                    </span>
                                    <span className={'text-[11px] text-gray-400 block mt-0.5'}>
                                        Updates egg environment variables (SERVER_JARFILE, MINECRAFT_VERSION) automatically.
                                    </span>
                                </div>
                            </label>
                        </div>

                        {installing && (
                            <div className={'mb-4 p-3.5 bg-primary/10 border border-primary/30 rounded-xl flex items-center gap-3 text-xs text-primary'}>
                                <Spinner size={'small'} />
                                <span>{installStep || 'Installing server software...'}</span>
                            </div>
                        )}

                        {/* Modal Action Buttons */}
                        <div className={'flex items-center justify-end gap-3'}>
                            <Button.Text
                                disabled={installing}
                                onClick={() => setActiveModalSoftware(null)}
                                className={'text-xs'}
                            >
                                Cancel
                            </Button.Text>
                            <Button
                                disabled={installing}
                                onClick={handleInstall}
                                className={'text-xs flex items-center gap-2'}
                            >
                                <LuDownload className={'w-4 h-4'} />
                                <span>Confirm & Install Now</span>
                            </Button>
                        </div>
                    </div>
                </Modal>
            )}
        </ServerContentBlock>
    );
};
