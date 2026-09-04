import React, { useEffect, useState } from 'react';
import { ServerContext } from '@/state/server';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import { HiOutlineSparkles } from 'react-icons/hi';
import { 
    LuDownload, LuTrash2, LuCheck, LuX, LuRotateCcw, LuLayers, LuSparkles, LuSearch, LuFileArchive 
} from 'react-icons/lu';
import { Button } from '@/components/elements/button/index';
import Spinner from '@/components/elements/Spinner';
import pullFile from '@/api/server/files/pullFile';
import loadDirectory, { FileObject } from '@/api/server/files/loadDirectory';
import renameFiles from '@/api/server/files/renameFiles';
import deleteFiles from '@/api/server/files/deleteFiles';
import getFileContents from '@/api/server/files/getFileContents';
import { bytesToString } from '@/lib/formatters';
import { Dialog } from '@/components/elements/dialog';
import useFlash from '@/plugins/useFlash';
import FlashMessageRender from '@/components/FlashMessageRender';
import classNames from 'classnames';
import useServerSoftwareDetector from '@/plugins/useServerSoftwareDetector';
import SoftwareCompatibilityNotice from '@/components/server/SoftwareCompatibilityNotice';

interface VanillaTweakPack {
    id: string;
    name: string;
    category: string;
    description: string;
    downloadUrl: string;
    filename: string;
}

const VANILLA_TWEAKS_CATALOG: VanillaTweakPack[] = [
    // Survival / Hermitcraft QoL
    {
        id: 'armor-statues',
        name: 'Armor Statues',
        category: 'Survival & QoL',
        description: 'Allows posing armor stands with custom arms, tools, angles, and invisible pedestals via a custom book.',
        downloadUrl: 'https://raw.githubusercontent.com/MSpaceDev/HermitcraftDatapacks/master/.Datapack%20ZIPS/customizable%20armor%20stands%20v1.0.0.zip',
        filename: 'armor-statues-vt.zip',
    },
    {
        id: 'multiplayer-sleep',
        name: 'Multiplayer Sleep',
        category: 'Survival & QoL',
        description: 'Only one player needs to sleep in bed to skip the night with animated countdown.',
        downloadUrl: 'https://raw.githubusercontent.com/MSpaceDev/HermitcraftDatapacks/master/.Datapack%20ZIPS/multiplayer%20sleep%20v1.0.0.zip',
        filename: 'multiplayer-sleep-vt.zip',
    },
    {
        id: 'player-head-drops',
        name: 'Player Head Drops',
        category: 'Survival & QoL',
        description: 'Players drop their custom skin head when killed by another player in PvP.',
        downloadUrl: 'https://raw.githubusercontent.com/MSpaceDev/HermitcraftDatapacks/master/.Datapack%20ZIPS/player%20head%20drops%20v1.0.0.zip',
        filename: 'player-head-drops-vt.zip',
    },
    {
        id: 'double-shulker-shells',
        name: 'Double Shulker Shells',
        category: 'Survival & QoL',
        description: 'Guarantees that Shulkers always drop 2 shulker shells upon death.',
        downloadUrl: 'https://raw.githubusercontent.com/MSpaceDev/HermitcraftDatapacks/master/.Datapack%20ZIPS/double%20shulker%20shells%20v1.0.0.zip',
        filename: 'double-shulker-shells-vt.zip',
    },
    {
        id: 'anti-creeper-grief',
        name: 'Anti-Creeper Grief',
        category: 'Protection',
        description: 'Creepers still damage entities and players but do not destroy blocks and terrain.',
        downloadUrl: 'https://raw.githubusercontent.com/MSpaceDev/HermitcraftDatapacks/master/.Datapack%20ZIPS/anti%20creeper%20grief%20v1.0.0.zip',
        filename: 'anti-creeper-grief-vt.zip',
    },
    {
        id: 'anti-enderman-grief',
        name: 'Anti-Enderman Grief',
        category: 'Protection',
        description: 'Prevents Endermen from picking up and displacing blocks.',
        downloadUrl: 'https://raw.githubusercontent.com/MSpaceDev/HermitcraftDatapacks/master/.Datapack%20ZIPS/anti%20enderman%20grief%20v1.0.0.zip',
        filename: 'anti-enderman-grief-vt.zip',
    },
    {
        id: 'anti-ghast-grief',
        name: 'Anti-Ghast Grief',
        category: 'Protection',
        description: 'Prevents Ghast fireballs from blowing up Nether blocks.',
        downloadUrl: 'https://raw.githubusercontent.com/MSpaceDev/HermitcraftDatapacks/master/.Datapack%20ZIPS/anti%20ghast%20grief%20v1.0.0.zip',
        filename: 'anti-ghast-grief-vt.zip',
    },
    {
        id: 'silence-mobs',
        name: 'Silence Mobs',
        category: 'Survival & QoL',
        description: 'Name a mob "silence" with a nametag to permanently mute its loud ambient noises.',
        downloadUrl: 'https://raw.githubusercontent.com/MSpaceDev/HermitcraftDatapacks/master/.Datapack%20ZIPS/silence%20mobs%20v1.0.0.zip',
        filename: 'silence-mobs-vt.zip',
    },
    {
        id: 'dragon-drops-elytra',
        name: 'Dragon Drops Elytra',
        category: 'Survival & QoL',
        description: 'Ender Dragon drops an Elytra and dragon head on death.',
        downloadUrl: 'https://raw.githubusercontent.com/MSpaceDev/HermitcraftDatapacks/master/.Datapack%20ZIPS/dragon%20drops%20elytra%20v1.0.0.zip',
        filename: 'dragon-drops-elytra-vt.zip',
    },
    // Utilities & Teleportation
    {
        id: 'homes',
        name: 'Homes Datapack',
        category: 'Teleportation',
        description: 'Allows players to set and teleport to home locations using simple /trigger commands.',
        downloadUrl: 'https://raw.githubusercontent.com/MSpaceDev/HermitcraftDatapacks/master/.Datapack%20ZIPS/sethome%20v1.0.0.zip',
        filename: 'homes-vt.zip',
    },
    {
        id: 'nether-portal-coords',
        name: 'Nether Portal Coordinates',
        category: 'Utilities',
        description: 'Displays the calculated coordinates for paired portals in the other dimension.',
        downloadUrl: 'https://raw.githubusercontent.com/MSpaceDev/HermitcraftDatapacks/master/.Datapack%20ZIPS/nether%20portal%20coords%20v1.0.0.zip',
        filename: 'nether-portal-coords-vt.zip',
    },
    {
        id: 'real-time-clock',
        name: 'Real Time Clock HUD',
        category: 'Utilities',
        description: 'Displays in-game day count and Minecraft clock time in the action bar.',
        downloadUrl: 'https://raw.githubusercontent.com/MSpaceDev/HermitcraftDatapacks/master/.Datapack%20ZIPS/real%20time%20clock%20v1.0.0.zip',
        filename: 'real-time-clock-vt.zip',
    },
    {
        id: 'afk-display',
        name: 'AFK Display',
        category: 'Utilities',
        description: 'Grays out player names in the tab list and announces when they go idle.',
        downloadUrl: 'https://raw.githubusercontent.com/MSpaceDev/HermitcraftDatapacks/master/.Datapack%20ZIPS/afk%20display%20v1.0.1.zip',
        filename: 'afk-display-vt.zip',
    },
    {
        id: 'track-statistics',
        name: 'Track Statistics',
        category: 'Utilities',
        description: 'Displays sidebar leaderboards for player deaths, mob kills, playtime, and mined blocks.',
        downloadUrl: 'https://raw.githubusercontent.com/MSpaceDev/HermitcraftDatapacks/master/.Datapack%20ZIPS/track%20statistics%20v1.0.0.zip',
        filename: 'track-statistics-vt.zip',
    },
    {
        id: 'player-graves',
        name: 'Player Graves',
        category: 'Survival & QoL',
        description: 'Spawns a protected grave at player death location holding all inventory items safely.',
        downloadUrl: 'https://raw.githubusercontent.com/MSpaceDev/HermitcraftDatapacks/master/.Datapack%20ZIPS/player%20graves%20v1.3.0.zip',
        filename: 'player-graves-vt.zip',
    },
    // Crafting Tweaks
    {
        id: 'universal-dyeing',
        name: 'Universal Dyeing',
        category: 'Crafting',
        description: 'Re-dye stained glass, terracotta, concrete powder, and beds to any desired color.',
        downloadUrl: 'https://raw.githubusercontent.com/MSpaceDev/HermitcraftDatapacks/master/.Datapack%20ZIPS/universal%20dyeing%20v1.0.0.zip',
        filename: 'universal-dyeing-vt.zip',
    },
    {
        id: 'more-trapdoors',
        name: 'More Trapdoors Crafting',
        category: 'Crafting',
        description: 'Crafting trapdoors gives 12 trapdoors instead of only 2, matching real wood proportions.',
        downloadUrl: 'https://raw.githubusercontent.com/MSpaceDev/HermitcraftDatapacks/master/.Datapack%20ZIPS/12%20trapdoors%20v1.0.0.zip',
        filename: 'more-trapdoors-vt.zip',
    },
    {
        id: 'dropper-to-dispenser',
        name: 'Dropper to Dispenser',
        category: 'Crafting',
        description: 'Upgrade an already crafted Dropper directly into a Dispenser using a bow.',
        downloadUrl: 'https://raw.githubusercontent.com/MSpaceDev/HermitcraftDatapacks/master/.Datapack%20ZIPS/dropper%20to%20dispenser%20v1.0.0.zip',
        filename: 'dropper-to-dispenser-vt.zip',
    },
    {
        id: 'rotten-flesh-to-leather',
        name: 'Rotten Flesh to Leather',
        category: 'Crafting',
        description: 'Smelt zombie rotten flesh in a furnace or smoker to produce usable leather.',
        downloadUrl: 'https://raw.githubusercontent.com/MSpaceDev/HermitcraftDatapacks/master/.Datapack%20ZIPS/rotten%20flesh%20to%20leather%20v1.0.0.zip',
        filename: 'rotten-flesh-to-leather-vt.zip',
    },
];

const CATEGORIES = ['All Categories', 'Survival & QoL', 'Protection', 'Teleportation', 'Utilities', 'Crafting'];

export default () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const { addFlash, clearFlashes } = useFlash();
    const capability = useServerSoftwareDetector();

    const [tab, setTab] = useState<'browse' | 'installed'>('browse');
    const [datapacksDir, setDatapacksDir] = useState<string>('/world/datapacks');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All Categories');

    // Installed state
    const [loadingInstalled, setLoadingInstalled] = useState(false);
    const [installedFiles, setInstalledFiles] = useState<FileObject[]>([]);
    const [installedSearch, setInstalledSearch] = useState('');
    const [actionFile, setActionFile] = useState<string | null>(null);
    const [installingId, setInstallingId] = useState<string | null>(null);
    const [deleteModal, setDeleteModal] = useState(false);
    const [fileToDelete, setFileToDelete] = useState<string | null>(null);

    // Detect active world and datapack folder
    const detectDatapacksDirectory = async (): Promise<string> => {
        let levelName = 'world';
        try {
            const props = await getFileContents(uuid, 'server.properties');
            const match = props.match(/^level-name=(.*)$/m);
            if (match && match[1]?.trim()) {
                levelName = match[1].trim();
            }
        } catch {
            levelName = 'world';
        }

        const targetDir = `/${levelName}/datapacks`;
        setDatapacksDir(targetDir);
        return targetDir;
    };

    // Load installed datapacks
    const loadInstalledDatapacks = async () => {
        setLoadingInstalled(true);
        try {
            const dir = await detectDatapacksDirectory();
            const files = await loadDirectory(uuid, dir);
            const packs = files.filter(
                (f) => f.name.endsWith('.zip') || f.name.endsWith('.zip.disabled') || !f.isFile
            );
            setInstalledFiles(packs);
        } catch {
            // Folder may not exist yet
            setInstalledFiles([]);
        } finally {
            setLoadingInstalled(false);
        }
    };

    useEffect(() => {
        loadInstalledDatapacks();
    }, [uuid]);

    // Install Datapack
    const installDatapack = async (pack: VanillaTweakPack) => {
        setInstallingId(pack.id);
        clearFlashes('vanillatweaks');

        try {
            const dir = await detectDatapacksDirectory();
            try {
                await createDirectory(uuid, dir.replace(/\/datapacks$/, ''), 'datapacks');
            } catch {
                // directory may already exist
            }
            await pullFile(uuid, pack.downloadUrl, dir, pack.filename);

            addFlash({
                key: 'vanillatweaks',
                type: 'success',
                message: `Successfully installed "${pack.name}" into ${dir}! Run "/reload" in-game to apply.`,
            });

            await loadInstalledDatapacks();
        } catch (err: any) {
            addFlash({
                key: 'vanillatweaks',
                type: 'danger',
                message: `Failed to install datapack: ${err?.message || 'Unknown error'}`,
            });
        } finally {
            setInstallingId(null);
        }
    };

    // Toggle Enable / Disable Datapack
    const toggleDatapack = async (file: FileObject) => {
        setActionFile(file.name);
        clearFlashes('vanillatweaks');

        try {
            const isCurrentlyDisabled = file.name.endsWith('.disabled');
            const newName = isCurrentlyDisabled
                ? file.name.replace(/\.disabled$/, '')
                : `${file.name}.disabled`;

            await renameFiles(uuid, datapacksDir, [{ from: file.name, to: newName }]);

            addFlash({
                key: 'vanillatweaks',
                type: 'success',
                message: `Datapack "${file.name}" has been ${isCurrentlyDisabled ? 'enabled' : 'disabled'}. Run "/reload" to apply.`,
            });
            await loadInstalledDatapacks();
        } catch (err: any) {
            addFlash({
                key: 'vanillatweaks',
                type: 'danger',
                message: `Failed to toggle datapack: ${err?.message || 'Unknown error'}`,
            });
        } finally {
            setActionFile(null);
        }
    };

    // Delete Datapack
    const confirmDelete = async () => {
        if (!fileToDelete) return;
        setActionFile(fileToDelete);
        clearFlashes('vanillatweaks');

        try {
            await deleteFiles(uuid, datapacksDir, [fileToDelete]);
            addFlash({
                key: 'vanillatweaks',
                type: 'success',
                message: `Datapack "${fileToDelete}" deleted successfully.`,
            });
            setDeleteModal(false);
            setFileToDelete(null);
            await loadInstalledDatapacks();
        } catch (err: any) {
            addFlash({
                key: 'vanillatweaks',
                type: 'danger',
                message: `Failed to delete datapack: ${err?.message || 'Unknown error'}`,
            });
        } finally {
            setActionFile(null);
        }
    };

    const filteredBrowse = VANILLA_TWEAKS_CATALOG.filter((pack) => {
        const matchesQuery =
            pack.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            pack.description.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCategory = selectedCategory === 'All Categories' || pack.category === selectedCategory;
        return matchesQuery && matchesCategory;
    });

    const filteredInstalled = installedFiles.filter((f) =>
        f.name.toLowerCase().includes(installedSearch.toLowerCase())
    );

    return (
        <ServerContentBlock title={'Vanilla Tweaks & Datapacks'} icon={HiOutlineSparkles}>
            <FlashMessageRender byKey={'vanillatweaks'} className={'mb-4'} />

            {/* Software Compatibility Notice */}
            <SoftwareCompatibilityNotice capability={capability} feature={'vanillatweaks'} />

            {/* Navigation Tabs */}
            <div className={'flex flex-wrap items-center justify-between gap-4 mb-6 border-b border-gray-600 pb-3'}>
                <div className={'flex gap-2'}>
                    <button
                        onClick={() => setTab('browse')}
                        className={classNames(
                            'px-4 py-2 text-sm font-medium rounded-component transition duration-150 flex items-center gap-2',
                            tab === 'browse'
                                ? 'bg-primary text-white shadow-md'
                                : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                        )}
                    >
                        <LuSparkles className={'w-4 h-4'} />
                        Browse Datapacks
                    </button>
                    <button
                        onClick={() => setTab('installed')}
                        className={classNames(
                            'px-4 py-2 text-sm font-medium rounded-component transition duration-150 flex items-center gap-2',
                            tab === 'installed'
                                ? 'bg-primary text-white shadow-md'
                                : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                        )}
                    >
                        <LuLayers className={'w-4 h-4'} />
                        Installed Datapacks
                        <span className={'ml-1.5 px-2 py-0.5 text-xs rounded-full bg-gray-800 text-gray-200'}>
                            {installedFiles.length}
                        </span>
                    </button>
                </div>

                <div className={'text-xs text-gray-400 font-mono bg-gray-800 px-3 py-1.5 rounded-component border border-gray-600'}>
                    Active Folder: <span className={'text-primary'}>{datapacksDir}</span>
                </div>
            </div>

            {/* TAB: BROWSE */}
            {tab === 'browse' && (
                <div>
                    {/* Filters Bar */}
                    <div className={'bg-gray-700 rounded-box backdrop p-4 mb-6 flex flex-col md:flex-row gap-4 items-center justify-between'}>
                        <div className={'relative w-full md:w-80'}>
                            <input
                                type={'text'}
                                placeholder={'Search datapacks (e.g. sleep, armor, grief)...'}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className={'w-full px-3 py-2 pl-9 rounded-input bg-gray-800 text-sm text-gray-200 border border-gray-600 focus:border-primary focus:outline-none'}
                            />
                            <LuSearch className={'w-4 h-4 text-gray-400 absolute left-3 top-3 pointer-events-none'} />
                        </div>

                        <div className={'flex flex-wrap items-center gap-2 w-full md:w-auto'}>
                            {CATEGORIES.map((cat) => (
                                <button
                                    key={cat}
                                    onClick={() => setSelectedCategory(cat)}
                                    className={classNames(
                                        'px-3 py-1.5 text-xs font-medium rounded-component transition',
                                        selectedCategory === cat
                                            ? 'bg-primary text-white'
                                            : 'bg-gray-800 hover:bg-gray-600 text-gray-300'
                                    )}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Datapack Cards Grid */}
                    <div className={'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'}>
                        {filteredBrowse.map((pack) => {
                            const isInstalling = installingId === pack.id;
                            const isInstalled = installedFiles.some(
                                (f) => f.name === pack.filename || f.name === `${pack.filename}.disabled`
                            );

                            return (
                                <div
                                    key={pack.id}
                                    className={'bg-gray-700 rounded-box backdrop p-5 flex flex-col justify-between border border-gray-600/40 hover:border-gray-500 transition duration-200'}
                                >
                                    <div>
                                        <div className={'flex items-start justify-between gap-3 mb-2.5'}>
                                            <div className={'flex items-center gap-2.5'}>
                                                <div className={'w-9 h-9 rounded-component bg-primary/20 text-primary flex items-center justify-center flex-shrink-0'}>
                                                    <HiOutlineSparkles className={'w-5 h-5'} />
                                                </div>
                                                <div>
                                                    <h4 className={'font-semibold text-gray-100 text-sm'}>{pack.name}</h4>
                                                    <span className={'text-[10px] uppercase font-semibold text-gray-400'}>
                                                        {pack.category}
                                                    </span>
                                                </div>
                                            </div>

                                            {isInstalled && (
                                                <span className={'px-2 py-0.5 text-[10px] font-semibold uppercase rounded-full bg-green-500/20 text-green-300 border border-green-500/30'}>
                                                    Installed
                                                </span>
                                            )}
                                        </div>

                                        <p className={'text-xs text-gray-300 leading-relaxed mb-4 min-h-[3rem]'}>
                                            {pack.description}
                                        </p>
                                    </div>

                                    <div className={'pt-3 border-t border-gray-600/40 flex items-center justify-between'}>
                                        <span className={'text-[11px] text-gray-400 font-mono'}>{pack.filename}</span>

                                        <Button
                                            size={Button.Sizes.Small}
                                            disabled={isInstalling}
                                            onClick={() => installDatapack(pack)}
                                            className={'text-xs flex items-center gap-1.5'}
                                        >
                                            {isInstalling ? (
                                                <>
                                                    <Spinner size={'small'} />
                                                    Installing...
                                                </>
                                            ) : isInstalled ? (
                                                <>
                                                    <LuRotateCcw className={'w-3.5 h-3.5'} />
                                                    Reinstall
                                                </>
                                            ) : (
                                                <>
                                                    <LuDownload className={'w-3.5 h-3.5'} />
                                                    Install
                                                </>
                                            )}
                                        </Button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* TAB: INSTALLED DATAPACKS */}
            {tab === 'installed' && (
                <div>
                    <div className={'bg-gray-700 rounded-box backdrop p-4 mb-4 flex flex-col md:flex-row items-center justify-between gap-4'}>
                        <div className={'relative w-full md:w-80'}>
                            <input
                                type={'text'}
                                placeholder={'Search installed datapacks...'}
                                value={installedSearch}
                                onChange={(e) => setInstalledSearch(e.target.value)}
                                className={'w-full px-3 py-2 pl-9 rounded-input bg-gray-800 text-sm text-gray-200 border border-gray-600 focus:border-primary focus:outline-none'}
                            />
                            <LuSearch className={'w-4 h-4 text-gray-400 absolute left-3 top-3 pointer-events-none'} />
                        </div>

                        <button
                            onClick={loadInstalledDatapacks}
                            disabled={loadingInstalled}
                            className={'px-3 py-2 text-xs font-medium rounded-component bg-gray-800 hover:bg-gray-600 text-gray-300 flex items-center gap-1.5 border border-gray-600'}
                        >
                            <LuRotateCcw className={classNames('w-3.5 h-3.5', loadingInstalled && 'animate-spin')} />
                            Refresh List
                        </button>
                    </div>

                    {loadingInstalled ? (
                        <div className={'p-12 flex justify-center'}>
                            <Spinner size={'large'} />
                        </div>
                    ) : filteredInstalled.length === 0 ? (
                        <div className={'bg-gray-700 rounded-box backdrop p-12 text-center text-gray-400'}>
                            <LuFileArchive className={'w-12 h-12 mx-auto mb-3 opacity-40'} />
                            <p className={'text-base font-medium text-gray-300'}>No installed datapacks found</p>
                            <p className={'text-xs mt-1'}>
                                Install datapacks from the "Browse Datapacks" tab or place zip files inside <code>{datapacksDir}</code>.
                            </p>
                        </div>
                    ) : (
                        <div className={'bg-gray-700 rounded-box backdrop overflow-hidden border border-gray-600/40'}>
                            <div className={'divide-y divide-gray-600/40'}>
                                {filteredInstalled.map((file) => {
                                    const isDisabled = file.name.endsWith('.disabled');
                                    const cleanName = file.name.replace(/\.disabled$/, '');
                                    const isBusy = actionFile === file.name;

                                    return (
                                        <div
                                            key={file.name}
                                            className={'p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-gray-600/20 transition'}
                                        >
                                            <div className={'flex items-center gap-3 min-w-0'}>
                                                <div
                                                    className={classNames(
                                                        'w-10 h-10 rounded-component flex items-center justify-center flex-shrink-0',
                                                        isDisabled
                                                            ? 'bg-gray-800 text-gray-500'
                                                            : 'bg-green-500/10 text-green-400 border border-green-500/20'
                                                    )}
                                                >
                                                    <HiOutlineSparkles className={'w-5 h-5'} />
                                                </div>

                                                <div className={'min-w-0'}>
                                                    <div className={'flex items-center gap-2'}>
                                                        <h5
                                                            className={classNames(
                                                                'font-medium text-sm truncate',
                                                                isDisabled ? 'text-gray-400 line-through' : 'text-gray-200'
                                                            )}
                                                            title={cleanName}
                                                        >
                                                            {cleanName}
                                                        </h5>
                                                        <span
                                                            className={classNames(
                                                                'px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-full',
                                                                isDisabled
                                                                    ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30'
                                                                    : 'bg-green-500/20 text-green-300 border border-green-500/30'
                                                            )}
                                                        >
                                                            {isDisabled ? 'Disabled' : 'Active'}
                                                        </span>
                                                    </div>

                                                    <div className={'flex items-center gap-3 mt-1 text-xs text-gray-400'}>
                                                        <span>{bytesToString(file.size)}</span>
                                                        <span>•</span>
                                                        <span>
                                                            Modified {new Date(file.modifiedAt).toLocaleDateString()}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className={'flex items-center gap-2 flex-shrink-0'}>
                                                <button
                                                    onClick={() => toggleDatapack(file)}
                                                    disabled={isBusy}
                                                    className={classNames(
                                                        'px-3 py-1.5 text-xs font-medium rounded-component transition flex items-center gap-1.5',
                                                        isDisabled
                                                            ? 'bg-green-600 hover:bg-green-500 text-white'
                                                            : 'bg-yellow-600 hover:bg-yellow-500 text-white'
                                                    )}
                                                >
                                                    {isBusy ? (
                                                        <Spinner size={'small'} />
                                                    ) : isDisabled ? (
                                                        <>
                                                            <LuCheck className={'w-3.5 h-3.5'} />
                                                            Enable
                                                        </>
                                                    ) : (
                                                        <>
                                                            <LuX className={'w-3.5 h-3.5'} />
                                                            Disable
                                                        </>
                                                    )}
                                                </button>

                                                <Button.Danger
                                                    size={Button.Sizes.Small}
                                                    disabled={isBusy}
                                                    onClick={() => {
                                                        setFileToDelete(file.name);
                                                        setDeleteModal(true);
                                                    }}
                                                    className={'text-xs flex items-center gap-1.5'}
                                                >
                                                    <LuTrash2 className={'w-3.5 h-3.5'} />
                                                    Delete
                                                </Button.Danger>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Confirmation Dialog for Delete */}
            <Dialog.Confirm
                open={deleteModal}
                onClose={() => setDeleteModal(false)}
                title={'Delete Datapack'}
                confirm={'Delete Permanently'}
                onConfirmed={confirmDelete}
            >
                Are you sure you want to delete <strong>{fileToDelete}</strong> from <code>{datapacksDir}</code>?
            </Dialog.Confirm>
        </ServerContentBlock>
    );
};
