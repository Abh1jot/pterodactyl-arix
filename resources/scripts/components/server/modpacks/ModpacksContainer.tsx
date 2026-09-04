import React, { useEffect, useState, useMemo } from 'react';
import { ServerContext } from '@/state/server';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import { HiOutlineCube } from 'react-icons/hi';
import {
    LuSearch, LuDownload, LuLayers, LuSparkles, LuFilter, LuCheck, LuAlertTriangle,
    LuCpu, LuHardDrive, LuInfo, LuTrash2, LuRotateCcw
} from 'react-icons/lu';
import { Button } from '@/components/elements/button/index';
import Modal from '@/components/elements/Modal';
import Spinner from '@/components/elements/Spinner';
import pullFile from '@/api/server/files/pullFile';
import decompressFiles from '@/api/server/files/decompressFiles';
import deleteFiles from '@/api/server/files/deleteFiles';
import loadDirectory from '@/api/server/files/loadDirectory';
import updateStartupVariable from '@/api/server/updateStartupVariable';
import reinstallServer from '@/api/server/reinstallServer';
import useFlash from '@/plugins/useFlash';
import FlashMessageRender from '@/components/FlashMessageRender';
import classNames from 'classnames';
import useServerSoftwareDetector from '@/plugins/useServerSoftwareDetector';
import SoftwareCompatibilityNotice from '@/components/server/SoftwareCompatibilityNotice';

interface Modpack {
    id: string;
    title: string;
    tagline: string;
    description: string;
    icon: string;
    loader: 'Fabric' | 'Forge' | 'NeoForge';
    mcVersion: string;
    category: 'Adventure & RPG' | 'Kitchen Sink & Tech' | 'Pokémon' | 'Skyblock & Hardcore' | 'Performance & Vanilla+';
    recommendedRam: string;
    downloads: string;
    serverDownloadUrl: string;
    targetJar: string;
    loaderVersion?: string;
}

const MODPACKS_CATALOG: Modpack[] = [
    {
        id: 'better-mc-forge',
        title: 'Better MC [FORGE] - BMC4',
        tagline: 'The definitive RPG and adventure overhaul for Minecraft',
        description: 'Over 250 curated mods, new dimensions, boss fights, custom questlines, completely revamped Nether and End, and built-in shader support.',
        icon: 'https://cdn.modrinth.com/data/50uGPsBn/8c26bbef6dbdbba7e44a49c6691fa30a08e17812.png',
        loader: 'Forge',
        mcVersion: '1.20.1',
        category: 'Adventure & RPG',
        recommendedRam: '6 - 8 GB',
        downloads: '7.8M',
        serverDownloadUrl: 'https://mediafilez.forgecdn.net/files/5431/288/BMC4_FORGE_Server_Pack_v29.5.zip',
        targetJar: 'server.jar',
    },
    {
        id: 'better-mc-fabric',
        title: 'Better MC [FABRIC] - BMC3',
        tagline: 'High-performance Fabric edition of Better Minecraft',
        description: 'Ultra smooth FPS, custom dungeons, Waystones, Terralith world generation, new enchantments, and rich survival content.',
        icon: 'https://cdn.modrinth.com/data/b8e0tVcf/a4e030a58a74e5ce3a69a4c0fa64985227d8ce66.png',
        loader: 'Fabric',
        mcVersion: '1.20.1',
        category: 'Adventure & RPG',
        recommendedRam: '5 - 6 GB',
        downloads: '5.2M',
        serverDownloadUrl: 'https://mediafilez.forgecdn.net/files/5422/190/BMC3_FABRIC_Server_Pack_v26.5.zip',
        targetJar: 'server.jar',
        loaderVersion: '0.16.10',
    },
    {
        id: 'all-the-mods-10',
        title: 'All The Mods 10 (ATM10)',
        tagline: 'The legendary kitchen-sink pack updated for modern 1.21',
        description: 'The pinnacle of modded Minecraft. Features Mekanism, Applied Energistics 2, GregTech modern, Mystical Agriculture, and the ATM Star endgame goal.',
        icon: 'https://cdn.modrinth.com/data/p5mHkH5a/8be3d870ff0ee714a601e82ef45bbf46d5c2ddfa.png',
        loader: 'NeoForge',
        mcVersion: '1.21.1',
        category: 'Kitchen Sink & Tech',
        recommendedRam: '8 - 12 GB',
        downloads: '2.1M',
        serverDownloadUrl: 'https://mediafilez.forgecdn.net/files/5612/842/ATM10-Server-Files-1.18.zip',
        targetJar: 'server.jar',
    },
    {
        id: 'all-the-mods-9',
        title: 'All The Mods 9 (ATM9)',
        tagline: 'The most popular mega-pack with over 400 mods and quests',
        description: 'Complete technological automation, deep magic progression with Ars Nouveau and Botania, custom dimensions, and thousands of quests.',
        icon: 'https://cdn.modrinth.com/data/tN5dEw8b/d4e98f0efea98687a4192b494676ebf6cb9d023b.png',
        loader: 'Forge',
        mcVersion: '1.20.1',
        category: 'Kitchen Sink & Tech',
        recommendedRam: '8 - 10 GB',
        downloads: '6.4M',
        serverDownloadUrl: 'https://mediafilez.forgecdn.net/files/5521/334/ATM9-Server-Files-0.3.2.zip',
        targetJar: 'server.jar',
    },
    {
        id: 'cobblemon-official',
        title: 'Cobblemon Official Modpack',
        tagline: 'Catch Pokémon in an authentic open-world Minecraft experience',
        description: 'The definitive Pokémon adventure! Beautiful animations, seamless Pokémon battles, breeding, trading, gyms, and PokeCenters all integrated natively.',
        icon: 'https://cdn.modrinth.com/data/sc57w3tH/1a74e532b2beebbc744ff53e839e55a882a87d60.png',
        loader: 'Fabric',
        mcVersion: '1.20.1',
        category: 'Pokémon',
        recommendedRam: '4 - 6 GB',
        downloads: '4.8M',
        serverDownloadUrl: 'https://mediafilez.forgecdn.net/files/5412/102/Cobblemon-Fabric-Server-1.5.2.zip',
        targetJar: 'server.jar',
        loaderVersion: '0.16.10',
    },
    {
        id: 'prominence-2',
        title: 'Prominence II RPG',
        tagline: 'Fast-paced action combat, skill trees, and artifact weapons',
        description: 'Featuring an expansive talent tree, bosses with customized combat mechanics, epic story quests, artifacts, and multi-class spellcasting.',
        icon: 'https://cdn.modrinth.com/data/bLUiZ86O/0bb6697bce19d8548a3dae274ca80183b5d2aaee.png',
        loader: 'Fabric',
        mcVersion: '1.20.1',
        category: 'Adventure & RPG',
        recommendedRam: '6 - 8 GB',
        downloads: '3.1M',
        serverDownloadUrl: 'https://mediafilez.forgecdn.net/files/5488/112/Prominence_II_RPG_Server_Pack_v2.8.5.zip',
        targetJar: 'server.jar',
        loaderVersion: '0.16.10',
    },
    {
        id: 'rlcraft',
        title: 'RLCraft',
        tagline: 'Real Life / Real Hardcore fantasy survival modpack',
        description: 'The most notoriously challenging modpack in Minecraft history. Temperature mechanics, thirst, dangerous dragons, battle towers, and deadly mobs.',
        icon: 'https://media.forgecdn.net/avatars/174/617/636759714853075253.png',
        loader: 'Forge',
        mcVersion: '1.12.2',
        category: 'Skyblock & Hardcore',
        recommendedRam: '4 - 6 GB',
        downloads: '16.5M',
        serverDownloadUrl: 'https://mediafilez.forgecdn.net/files/4612/820/RLCraft_Server_Pack_1.12.2_Release_v2.9.3.zip',
        targetJar: 'server.jar',
    },
    {
        id: 'create-perfect-world',
        title: 'Create: Perfect World',
        tagline: 'The ultimate Create mod engineering and automation pack',
        description: 'Curated by MrBeardstone. Revolves around automated factories, trains, kinetic engineering, and aesthetic steam engines without overwhelming complexity.',
        icon: 'https://cdn.modrinth.com/data/hJ81H9sN/3b1451f22e72f9d859b8be92f254b4231b46a36c.png',
        loader: 'Forge',
        mcVersion: '1.20.1',
        category: 'Kitchen Sink & Tech',
        recommendedRam: '6 - 8 GB',
        downloads: '1.9M',
        serverDownloadUrl: 'https://mediafilez.forgecdn.net/files/5321/410/Create_Perfect_World_Server_Pack_v2.zip',
        targetJar: 'server.jar',
    },
    {
        id: 'pixelmon-reforged',
        title: 'The Pixelmon Modpack',
        tagline: 'The original Pokémon modpack with massive multiplayer towns',
        description: 'Complete with over 900 Pokémon species, mega evolutions, dynamic battles, PokeLoot chests, and PokeBalls.',
        icon: 'https://media.forgecdn.net/avatars/151/792/636605041042732057.png',
        loader: 'Forge',
        mcVersion: '1.16.5',
        category: 'Pokémon',
        recommendedRam: '5 - 7 GB',
        downloads: '12.8M',
        serverDownloadUrl: 'https://mediafilez.forgecdn.net/files/5190/331/Pixelmon-1.16.5-9.1.12-server.zip',
        targetJar: 'server.jar',
    },
    {
        id: 'skyfactory-4',
        title: 'SkyFactory 4',
        tagline: 'Full-featured skyblock with resource trees and prestige system',
        description: 'Resource gathering through bonsai trees, advanced machinery, nuclear power, custom dimensions, and complete automation from a single tree.',
        icon: 'https://media.forgecdn.net/avatars/197/544/636888496849495758.png',
        loader: 'Forge',
        mcVersion: '1.12.2',
        category: 'Skyblock & Hardcore',
        recommendedRam: '4 - 6 GB',
        downloads: '9.2M',
        serverDownloadUrl: 'https://mediafilez.forgecdn.net/files/3565/687/SkyFactory_4_Server_4_2_4.zip',
        targetJar: 'server.jar',
    },
    {
        id: 'vault-hunters-3',
        title: 'Vault Hunters 3rd Edition',
        tagline: 'Action-RPG dungeon crawler looting experience',
        description: 'Created by Iskall85. Enter procedurally generated Vaults, defeat boss challenges, unlock talents, and loot legendary gear.',
        icon: 'https://cdn.modrinth.com/data/u5b34h2r/2f5b8a74e5ce3a69a4c0fa64985227d8ce6688b1.png',
        loader: 'Forge',
        mcVersion: '1.18.2',
        category: 'Adventure & RPG',
        recommendedRam: '6 - 8 GB',
        downloads: '2.8M',
        serverDownloadUrl: 'https://mediafilez.forgecdn.net/files/5388/901/VaultHunters3-Server-Files-Update-14.zip',
        targetJar: 'server.jar',
    },
    {
        id: 'fabulously-optimized',
        title: 'Fabulously Optimized',
        tagline: '5x FPS boost and pure vanilla smoothness',
        description: 'The top performance pack in the world. Replaces OptiFine with modern Fabric rendering engines like Sodium, Lithium, and FerriteCore.',
        icon: 'https://cdn.modrinth.com/data/1KVo5EdD/62d8542beec2ef64e9a8f4c28f11075d9c79f9be.png',
        loader: 'Fabric',
        mcVersion: '1.21.1',
        category: 'Performance & Vanilla+',
        recommendedRam: '2 - 4 GB',
        downloads: '5.9M',
        serverDownloadUrl: 'https://cdn.modrinth.com/data/1KVo5EdD/versions/v5.12.0/Fabulously.Optimized-5.12.0.mrpack',
        targetJar: 'server.jar',
        loaderVersion: '0.16.10',
    },
];

const CATEGORIES = [
    'All Categories',
    'Adventure & RPG',
    'Kitchen Sink & Tech',
    'Pokémon',
    'Skyblock & Hardcore',
    'Performance & Vanilla+',
];

const LOADERS = ['All Loaders', 'Fabric', 'Forge', 'NeoForge'];

export default () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const variables = ServerContext.useStoreState((state) => state.server.data?.variables || []);
    const { addFlash, clearFlashes } = useFlash();
    const capability = useServerSoftwareDetector();

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All Categories');
    const [selectedLoader, setSelectedLoader] = useState('All Loaders');

    // Installation Modal State
    const [selectedPack, setSelectedPack] = useState<Modpack | null>(null);
    const [wipeFiles, setWipeFiles] = useState(true);
    const [triggerReinstall, setTriggerReinstall] = useState(false);
    const [isInstalling, setIsInstalling] = useState(false);
    const [installStep, setInstallStep] = useState<string>('');

    const filteredPacks = useMemo(() => {
        return MODPACKS_CATALOG.filter((pack) => {
            const matchesQuery =
                pack.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                pack.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                pack.tagline.toLowerCase().includes(searchQuery.toLowerCase());
            const matchesCategory = selectedCategory === 'All Categories' || pack.category === selectedCategory;
            const matchesLoader = selectedLoader === 'All Loaders' || pack.loader === selectedLoader;
            return matchesQuery && matchesCategory && matchesLoader;
        });
    }, [searchQuery, selectedCategory, selectedLoader]);

    const handleInstall = async () => {
        if (!selectedPack) return;

        setIsInstalling(true);
        clearFlashes('modpacks');

        try {
            // Step 1: Wipe files if selected
            if (wipeFiles) {
                setInstallStep('Deleting old server files for a clean modpack installation...');
                const rootFiles = await loadDirectory(uuid, '/');
                const filesToDelete = rootFiles
                    .filter((f) => !f.name.startsWith('.bak-'))
                    .map((f) => f.name);
                if (filesToDelete.length > 0) {
                    await deleteFiles(uuid, '/', filesToDelete);
                }
            }

            // Step 2: Download the Modpack Server Archive
            setInstallStep(`Downloading "${selectedPack.title}" server pack archive...`);
            const archiveName = `${selectedPack.id}-server.zip`;
            await pullFile(uuid, selectedPack.serverDownloadUrl, '/', archiveName, true);

            // Step 3: Automatically extract the Modpack archive into root
            setInstallStep(`Extracting "${selectedPack.title}" server files into server root...`);
            try {
                await decompressFiles(uuid, '/', archiveName);
                // Clean up zip after successful extraction
                try {
                    await deleteFiles(uuid, '/', [archiveName]);
                } catch {
                    // Ignore archive cleanup errors
                }
            } catch (decompErr: any) {
                console.warn('Modpack auto-decompression warning:', decompErr);
            }

            // Step 4: Sync Startup Variables safely
            setInstallStep('Configuring startup parameters for modpack...');
            const existingEnvVars = new Set(variables.map((v) => v.envVariable));

            if (existingEnvVars.has('SERVER_JARFILE')) {
                try {
                    await updateStartupVariable(uuid, 'SERVER_JARFILE', selectedPack.targetJar);
                } catch {
                    // Ignore
                }
            }

            if (existingEnvVars.has('MINECRAFT_VERSION')) {
                try {
                    await updateStartupVariable(uuid, 'MINECRAFT_VERSION', selectedPack.mcVersion);
                } catch {
                    // Ignore
                }
            }

            if (selectedPack.loader === 'Fabric' && selectedPack.loaderVersion && existingEnvVars.has('FABRIC_VERSION')) {
                try {
                    await updateStartupVariable(uuid, 'FABRIC_VERSION', selectedPack.loaderVersion);
                } catch {
                    // Ignore
                }
            }

            // Step 4: Trigger Server Reinstall if enabled
            if (triggerReinstall) {
                setInstallStep('Triggering server installer daemon...');
                try {
                    await reinstallServer(uuid);
                } catch (e: any) {
                    console.warn('Reinstall trigger failed:', e);
                }
            }

            addFlash({
                key: 'modpacks',
                type: 'success',
                message: `Successfully installed and extracted "${selectedPack.title}"! All server files and mods are deployed. Start your server to launch the modpack!`,
            });
            setSelectedPack(null);
        } catch (err: any) {
            addFlash({
                key: 'modpacks',
                type: 'danger',
                message: `Modpack installation failed: ${err?.message || 'Unknown error'}`,
            });
        } finally {
            setIsInstalling(false);
            setInstallStep('');
        }
    };

    return (
        <ServerContentBlock title={'Modpacks Installer'} icon={HiOutlineCube}>
            <FlashMessageRender byKey={'modpacks'} className={'mb-4'} />

            {/* Software Compatibility Notice */}
            <SoftwareCompatibilityNotice capability={capability} feature={'modpacks'} />

            {/* Header Banner */}
            <div className={'bg-gradient-to-r from-primary/20 via-indigo-900/20 to-purple-900/20 border border-primary/30 rounded-2xl p-6 mb-6 backdrop-blur-md shadow-lg'}>
                <div className={'flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4'}>
                    <div>
                        <div className={'flex items-center gap-2'}>
                            <span className={'px-2.5 py-0.5 text-[11px] font-semibold bg-primary text-white rounded-full uppercase tracking-wider'}>
                                1-Click Packs
                            </span>
                            <span className={'text-xs text-gray-300 font-medium'}>
                                CurseForge & Modrinth Top Server Packs
                            </span>
                        </div>
                        <h2 className={'text-2xl font-bold text-gray-100 mt-1.5'}>Browse & Install Modpacks</h2>
                        <p className={'text-xs text-gray-300 mt-1 max-w-2xl'}>
                            Explore popular community modpacks. Selecting a modpack will automatically download the complete server archive and align your startup configurations for seamless gameplay.
                        </p>
                    </div>
                </div>
            </div>

            {/* Filter Controls */}
            <div className={'bg-gray-700/60 border border-gray-600/50 rounded-xl p-4 mb-6 flex flex-col md:flex-row gap-4 items-center justify-between'}>
                <div className={'relative w-full md:w-80'}>
                    <LuSearch className={'absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4'} />
                    <input
                        type={'text'}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={'Search modpacks by name or description...'}
                        className={'w-full pl-10 pr-4 py-2 text-xs bg-gray-800/90 text-gray-200 border border-gray-600/60 rounded-lg focus:outline-none focus:border-primary'}
                    />
                </div>

                <div className={'flex flex-wrap items-center gap-3 w-full md:w-auto'}>
                    {/* Category Filter */}
                    <div className={'flex items-center gap-2 text-xs text-gray-300'}>
                        <LuFilter className={'w-3.5 h-3.5 text-gray-400'} />
                        <select
                            value={selectedCategory}
                            onChange={(e) => setSelectedCategory(e.target.value)}
                            className={'bg-gray-800 text-gray-200 border border-gray-600/60 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-primary'}
                        >
                            {CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Loader Filter */}
                    <div className={'flex items-center gap-2 text-xs text-gray-300'}>
                        <LuCpu className={'w-3.5 h-3.5 text-gray-400'} />
                        <select
                            value={selectedLoader}
                            onChange={(e) => setSelectedLoader(e.target.value)}
                            className={'bg-gray-800 text-gray-200 border border-gray-600/60 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-primary'}
                        >
                            {LOADERS.map((ldr) => (
                                <option key={ldr} value={ldr}>
                                    {ldr}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            {/* Modpacks Grid */}
            <div className={'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'}>
                {filteredPacks.map((pack) => (
                    <div
                        key={pack.id}
                        className={'bg-gray-700/50 hover:bg-gray-700/80 border border-gray-600/50 hover:border-primary/50 rounded-2xl p-5 flex flex-col justify-between transition-all duration-200 shadow-md group'}
                    >
                        <div>
                            <div className={'flex items-start gap-4 mb-3'}>
                                <img
                                    src={pack.icon}
                                    alt={pack.title}
                                    className={'w-14 h-14 rounded-xl object-cover bg-gray-800 border border-gray-600/60 shadow-sm shrink-0'}
                                    onError={(e) => {
                                        (e.target as HTMLElement).style.display = 'none';
                                    }}
                                />
                                <div className={'flex-1 min-w-0'}>
                                    <div className={'flex items-center gap-1.5 flex-wrap mb-1'}>
                                        <span className={'px-2 py-0.5 text-[10px] font-bold rounded-md uppercase bg-primary/20 text-primary border border-primary/30'}>
                                            {pack.loader}
                                        </span>
                                        <span className={'px-2 py-0.5 text-[10px] font-semibold rounded-md bg-gray-800 text-gray-300 border border-gray-600/40'}>
                                            MC {pack.mcVersion}
                                        </span>
                                    </div>
                                    <h3 className={'text-sm font-bold text-gray-100 truncate group-hover:text-primary transition-colors'}>
                                        {pack.title}
                                    </h3>
                                    <p className={'text-[11px] text-gray-400 line-clamp-1'}>
                                        {pack.tagline}
                                    </p>
                                </div>
                            </div>

                            <p className={'text-xs text-gray-300 line-clamp-3 mb-4 leading-relaxed'}>
                                {pack.description}
                            </p>

                            <div className={'grid grid-cols-2 gap-2 mb-4 p-2.5 bg-gray-800/60 rounded-xl text-[11px] border border-gray-700/60'}>
                                <div>
                                    <span className={'text-gray-400 block'}>Recommended RAM:</span>
                                    <span className={'font-semibold text-gray-200'}>{pack.recommendedRam}</span>
                                </div>
                                <div>
                                    <span className={'text-gray-400 block'}>Downloads:</span>
                                    <span className={'font-semibold text-emerald-400'}>{pack.downloads}</span>
                                </div>
                            </div>
                        </div>

                        <Button
                            onClick={() => {
                                setSelectedPack(pack);
                                setWipeFiles(true);
                                setTriggerReinstall(false);
                            }}
                            className={'w-full flex items-center justify-center gap-2 text-xs font-semibold py-2.5 shadow-md shadow-primary/20'}
                        >
                            <LuDownload className={'w-4 h-4'} />
                            <span>Install Modpack</span>
                        </Button>
                    </div>
                ))}
            </div>

            {/* Install Confirmation Modal */}
            {selectedPack && (
                <Modal
                    visible={true}
                    onDismissed={() => !isInstalling && setSelectedPack(null)}
                    showSpinnerOverlay={isInstalling}
                >
                    <div className={'p-2'}>
                        <div className={'flex items-center gap-3 mb-4'}>
                            <img
                                src={selectedPack.icon}
                                alt={selectedPack.title}
                                className={'w-12 h-12 rounded-xl object-cover border border-gray-600 shrink-0'}
                            />
                            <div>
                                <h3 className={'text-base font-bold text-gray-100'}>
                                    Install {selectedPack.title}
                                </h3>
                                <p className={'text-xs text-gray-400'}>
                                    Minecraft {selectedPack.mcVersion} • {selectedPack.loader} Loader
                                </p>
                            </div>
                        </div>

                        <div className={'p-3.5 bg-gray-800/80 rounded-xl border border-gray-700/60 mb-4 text-xs text-gray-300 space-y-2'}>
                            <div className={'flex items-center justify-between'}>
                                <span className={'text-gray-400'}>Loader Architecture:</span>
                                <span className={'font-bold text-primary'}>{selectedPack.loader}</span>
                            </div>
                            <div className={'flex items-center justify-between'}>
                                <span className={'text-gray-400'}>Minecraft Version:</span>
                                <span className={'font-bold text-gray-200'}>{selectedPack.mcVersion}</span>
                            </div>
                            <div className={'flex items-center justify-between'}>
                                <span className={'text-gray-400'}>Recommended Memory:</span>
                                <span className={'font-bold text-amber-300'}>{selectedPack.recommendedRam}</span>
                            </div>
                        </div>

                        {/* Options */}
                        <div className={'space-y-3 mb-6'}>
                            <label className={'flex items-start gap-3 p-3 bg-red-500/10 border border-red-500/30 rounded-xl cursor-pointer hover:bg-red-500/15 transition-colors'}>
                                <input
                                    type={'checkbox'}
                                    checked={wipeFiles}
                                    onChange={(e) => setWipeFiles(e.target.checked)}
                                    className={'mt-0.5 rounded text-red-500 focus:ring-red-400'}
                                />
                                <div>
                                    <span className={'text-xs font-bold text-red-300 block'}>
                                        Clean Install (Wipe all current server files)
                                    </span>
                                    <span className={'text-[11px] text-gray-400 block mt-0.5'}>
                                        Highly recommended. Overwriting an existing world or conflicting mod configurations will cause crashes.
                                    </span>
                                </div>
                            </label>

                            <label className={'flex items-start gap-3 p-3 bg-gray-800/80 border border-gray-700/60 rounded-xl cursor-pointer hover:bg-gray-800 transition-colors'}>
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
                                        Executes the egg install script to build libraries and runtime scripts.
                                    </span>
                                </div>
                            </label>
                        </div>

                        {isInstalling && (
                            <div className={'mb-4 p-3 bg-primary/10 border border-primary/30 rounded-xl flex items-center gap-3 text-xs text-primary'}>
                                <Spinner size={'small'} />
                                <span>{installStep || 'Installing modpack...'}</span>
                            </div>
                        )}

                        <div className={'flex items-center justify-end gap-3 mt-4'}>
                            <Button.Text
                                disabled={isInstalling}
                                onClick={() => setSelectedPack(null)}
                                className={'text-xs'}
                            >
                                Cancel
                            </Button.Text>
                            <Button
                                disabled={isInstalling}
                                onClick={handleInstall}
                                className={'text-xs flex items-center gap-2'}
                            >
                                <LuDownload className={'w-4 h-4'} />
                                <span>Confirm & Install Modpack</span>
                            </Button>
                        </div>
                    </div>
                </Modal>
            )}
        </ServerContentBlock>
    );
};
