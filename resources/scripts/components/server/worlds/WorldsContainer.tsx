import React, { useEffect, useState } from 'react';
import { ServerContext } from '@/state/server';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import { HiOutlineGlobeAlt } from 'react-icons/hi';
import { 
    LuLayers, LuPlus, LuRotateCcw, LuCheck, LuTrash2, LuDownload, LuCopy, LuSearch, LuFileArchive, LuFolder, LuHardDrive 
} from 'react-icons/lu';
import { Button } from '@/components/elements/button/index';
import Spinner from '@/components/elements/Spinner';
import loadDirectory, { FileObject } from '@/api/server/files/loadDirectory';
import getFileContents from '@/api/server/files/getFileContents';
import saveFileContents from '@/api/server/files/saveFileContents';
import createDirectory from '@/api/server/files/createDirectory';
import deleteFiles from '@/api/server/files/deleteFiles';
import compressFiles from '@/api/server/files/compressFiles';
import getFileDownloadUrl from '@/api/server/files/getFileDownloadUrl';
import { bytesToString } from '@/lib/formatters';
import { Dialog } from '@/components/elements/dialog';
import useFlash from '@/plugins/useFlash';
import FlashMessageRender from '@/components/FlashMessageRender';
import classNames from 'classnames';

interface WorldItem {
    name: string;
    isActive: boolean;
    fileObject: FileObject;
}

export default () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const { addFlash, clearFlashes } = useFlash();

    const [loading, setLoading] = useState(true);
    const [worlds, setWorlds] = useState<WorldItem[]>([]);
    const [activeWorldName, setActiveWorldName] = useState<string>('world');
    const [searchQuery, setSearchQuery] = useState('');
    const [serverPropertiesContent, setServerPropertiesContent] = useState<string>('');

    // Action busy state
    const [busyAction, setBusyAction] = useState<string | null>(null);

    // New World Modal State
    const [newWorldModal, setNewWorldModal] = useState(false);
    const [newWorldName, setNewWorldName] = useState('');
    const [newWorldSeed, setNewWorldSeed] = useState('');
    const [newWorldType, setNewWorldType] = useState('default');
    const [newWorldGamemode, setNewWorldGamemode] = useState('survival');
    const [setAsActiveImmediately, setSetAsActiveImmediately] = useState(true);

    // Delete Modal State
    const [deleteModal, setDeleteModal] = useState(false);
    const [worldToDelete, setWorldToDelete] = useState<string | null>(null);

    // Switch confirmation modal
    const [switchModal, setSwitchModal] = useState(false);
    const [targetWorldToActivate, setTargetWorldToActivate] = useState<string | null>(null);

    const fetchWorlds = async () => {
        setLoading(true);
        clearFlashes('worlds');

        try {
            // 1. Read server.properties to determine active level-name
            let currentLevel = 'world';
            let props = '';
            try {
                props = await getFileContents(uuid, 'server.properties');
                setServerPropertiesContent(props);
                const match = props.match(/^level-name=(.*)$/m);
                if (match && match[1]?.trim()) {
                    currentLevel = match[1].trim();
                }
            } catch (e) {
                // If server.properties doesn't exist yet, defaults to 'world'
                currentLevel = 'world';
            }
            setActiveWorldName(currentLevel);

            // 2. Read root directory files
            const rootFiles = await loadDirectory(uuid, '/');
            const directories = rootFiles.filter((f) => !f.isFile);

            // 3. Scan for world folders: checks common folders or folders containing level.dat
            const detectedWorlds: WorldItem[] = [];

            for (const dir of directories) {
                // Known default worlds or check if directory contains level.dat
                const isLikelyWorld = 
                    dir.name === currentLevel ||
                    dir.name === `${currentLevel}_nether` ||
                    dir.name === `${currentLevel}_the_end` ||
                    dir.name === 'world' ||
                    dir.name.toLowerCase().includes('world');

                if (isLikelyWorld) {
                    detectedWorlds.push({
                        name: dir.name,
                        isActive: dir.name === currentLevel,
                        fileObject: dir,
                    });
                } else {
                    // Quick check if folder contains level.dat or region
                    try {
                        const sub = await loadDirectory(uuid, `/${dir.name}`);
                        if (sub.some((s) => s.name === 'level.dat' || s.name === 'region' || s.name === 'DIM-1')) {
                            detectedWorlds.push({
                                name: dir.name,
                                isActive: dir.name === currentLevel,
                                fileObject: dir,
                            });
                        }
                    } catch (err) {
                        // ignore unreadable subfolders
                    }
                }
            }

            // If active level-name folder wasn't in list but server.properties says so, add placeholder
            if (!detectedWorlds.some((w) => w.name === currentLevel)) {
                detectedWorlds.unshift({
                    name: currentLevel,
                    isActive: true,
                    fileObject: {
                        name: currentLevel,
                        created: new Date().toISOString(),
                        modifiedAt: new Date().toISOString(),
                        isFile: false,
                        size: 0,
                        mode: 'drwxr-xr-x',
                        modeBits: '0755',
                        isSymlink: false,
                    } as FileObject,
                });
            }

            setWorlds(detectedWorlds);
        } catch (err: any) {
            addFlash({
                key: 'worlds',
                type: 'danger',
                message: `Failed to load worlds: ${err?.message || 'Unknown error'}`,
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchWorlds();
    }, [uuid]);

    // Switch active world
    const confirmSwitchActiveWorld = async () => {
        if (!targetWorldToActivate) return;
        setBusyAction(targetWorldToActivate);
        clearFlashes('worlds');

        try {
            let props = serverPropertiesContent;
            if (!props) {
                try {
                    props = await getFileContents(uuid, 'server.properties');
                } catch {
                    props = '';
                }
            }

            let newProps = '';
            if (props.includes('level-name=')) {
                newProps = props.replace(/^level-name=.*$/m, `level-name=${targetWorldToActivate}`);
            } else {
                newProps = `${props}\nlevel-name=${targetWorldToActivate}\n`;
            }

            await saveFileContents(uuid, 'server.properties', newProps);
            setActiveWorldName(targetWorldToActivate);

            addFlash({
                key: 'worlds',
                type: 'success',
                message: `Active world set to "${targetWorldToActivate}". Please restart your server for changes to take effect.`,
            });

            setSwitchModal(false);
            setTargetWorldToActivate(null);
            await fetchWorlds();
        } catch (err: any) {
            addFlash({
                key: 'worlds',
                type: 'danger',
                message: `Failed to switch active world: ${err?.message || 'Unknown error'}`,
            });
        } finally {
            setBusyAction(null);
        }
    };

    // Create new world
    const handleCreateWorld = async () => {
        if (!newWorldName.trim()) {
            addFlash({ key: 'worlds', type: 'danger', message: 'World name is required.' });
            return;
        }

        const cleanName = newWorldName.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
        setBusyAction('creating');
        clearFlashes('worlds');

        try {
            // Create world directory
            await createDirectory(uuid, '/', cleanName);

            // Update server.properties if setAsActiveImmediately is checked
            if (setAsActiveImmediately) {
                let props = serverPropertiesContent;
                try {
                    props = await getFileContents(uuid, 'server.properties');
                } catch {
                    props = '';
                }

                let newProps = props;
                // Update level-name
                if (newProps.includes('level-name=')) {
                    newProps = newProps.replace(/^level-name=.*$/m, `level-name=${cleanName}`);
                } else {
                    newProps += `\nlevel-name=${cleanName}`;
                }

                // Update seed if specified
                if (newWorldSeed) {
                    if (newProps.includes('level-seed=')) {
                        newProps = newProps.replace(/^level-seed=.*$/m, `level-seed=${newWorldSeed.trim()}`);
                    } else {
                        newProps += `\nlevel-seed=${newWorldSeed.trim()}`;
                    }
                }

                // Update level-type
                if (newProps.includes('level-type=')) {
                    newProps = newProps.replace(/^level-type=.*$/m, `level-type=${newWorldType}`);
                } else {
                    newProps += `\nlevel-type=${newWorldType}`;
                }

                // Update gamemode
                if (newProps.includes('gamemode=')) {
                    newProps = newProps.replace(/^gamemode=.*$/m, `gamemode=${newWorldGamemode}`);
                } else {
                    newProps += `\ngamemode=${newWorldGamemode}`;
                }

                await saveFileContents(uuid, 'server.properties', newProps);
            }

            addFlash({
                key: 'worlds',
                type: 'success',
                message: `World "${cleanName}" created successfully! ${setAsActiveImmediately ? 'Restart server to generate terrain.' : ''}`,
            });

            setNewWorldModal(false);
            setNewWorldName('');
            setNewWorldSeed('');
            await fetchWorlds();
        } catch (err: any) {
            addFlash({
                key: 'worlds',
                type: 'danger',
                message: `Failed to create world: ${err?.message || 'Unknown error'}`,
            });
        } finally {
            setBusyAction(null);
        }
    };

    // Backup / Export world to zip
    const handleBackupWorld = async (worldName: string) => {
        setBusyAction(worldName);
        clearFlashes('worlds');

        try {
            const archive = await compressFiles(uuid, '/', [worldName]);
            const downloadUrl = await getFileDownloadUrl(uuid, archive.name);

            // Open download in new tab
            window.open(downloadUrl, '_blank');

            addFlash({
                key: 'worlds',
                type: 'success',
                message: `World backup archive "${archive.name}" generated and download started.`,
            });
        } catch (err: any) {
            addFlash({
                key: 'worlds',
                type: 'danger',
                message: `Backup failed: ${err?.message || 'Unknown error'}`,
            });
        } finally {
            setBusyAction(null);
        }
    };

    // Delete world
    const confirmDeleteWorld = async () => {
        if (!worldToDelete) return;
        if (worldToDelete === activeWorldName) {
            addFlash({
                key: 'worlds',
                type: 'danger',
                message: 'Cannot delete the currently active world. Please activate another world first.',
            });
            setDeleteModal(false);
            return;
        }

        setBusyAction(worldToDelete);
        clearFlashes('worlds');

        try {
            await deleteFiles(uuid, '/', [worldToDelete]);

            addFlash({
                key: 'worlds',
                type: 'success',
                message: `World folder "${worldToDelete}" has been deleted.`,
            });

            setDeleteModal(false);
            setWorldToDelete(null);
            await fetchWorlds();
        } catch (err: any) {
            addFlash({
                key: 'worlds',
                type: 'danger',
                message: `Failed to delete world: ${err?.message || 'Unknown error'}`,
            });
        } finally {
            setBusyAction(null);
        }
    };

    const filteredWorlds = worlds.filter((w) =>
        w.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <ServerContentBlock title={'Minecraft World Manager'} icon={HiOutlineGlobeAlt}>
            <FlashMessageRender byKey={'worlds'} className={'mb-4'} />

            {/* Top Bar: Search, Stats, & Actions */}
            <div className={'bg-gray-700 rounded-box backdrop p-4 mb-6 flex flex-col md:flex-row items-center justify-between gap-4'}>
                <div className={'relative w-full md:w-80'}>
                    <input
                        type={'text'}
                        placeholder={'Search worlds...'}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className={'w-full px-3 py-2 pl-9 rounded-input bg-gray-800 text-sm text-gray-200 border border-gray-600 focus:border-primary focus:outline-none'}
                    />
                    <LuSearch className={'w-4 h-4 text-gray-400 absolute left-3 top-3 pointer-events-none'} />
                </div>

                <div className={'flex flex-wrap items-center gap-3 w-full md:w-auto justify-end'}>
                    <button
                        onClick={fetchWorlds}
                        disabled={loading}
                        className={'px-3 py-2 text-xs font-medium rounded-component bg-gray-800 hover:bg-gray-600 text-gray-300 flex items-center gap-1.5 border border-gray-600'}
                    >
                        <LuRotateCcw className={classNames('w-3.5 h-3.5', loading && 'animate-spin')} />
                        Refresh
                    </button>

                    <Button
                        size={Button.Sizes.Small}
                        onClick={() => setNewWorldModal(true)}
                        className={'text-xs flex items-center gap-1.5'}
                    >
                        <LuPlus className={'w-4 h-4'} />
                        Create New World
                    </Button>
                </div>
            </div>

            {/* Active World Banner */}
            <div className={'bg-primary/10 border border-primary/30 rounded-box backdrop p-4 mb-6 flex items-center justify-between'}>
                <div className={'flex items-center gap-3'}>
                    <div className={'w-10 h-10 rounded-component bg-primary text-white flex items-center justify-center'}>
                        <HiOutlineGlobeAlt className={'w-6 h-6'} />
                    </div>
                    <div>
                        <span className={'text-[11px] font-semibold uppercase tracking-wider text-primary'}>Current Active World</span>
                        <h3 className={'text-base font-bold text-gray-100 mt-0.5'}>{activeWorldName}</h3>
                    </div>
                </div>
                <span className={'px-3 py-1 text-xs rounded-full bg-green-500/20 text-green-300 border border-green-500/30 font-medium'}>
                    Loaded on Boot
                </span>
            </div>

            {/* Worlds Grid */}
            {loading ? (
                <div className={'p-12 flex justify-center'}>
                    <Spinner size={'large'} />
                </div>
            ) : filteredWorlds.length === 0 ? (
                <div className={'bg-gray-700 rounded-box backdrop p-12 text-center text-gray-400'}>
                    <HiOutlineGlobeAlt className={'w-12 h-12 mx-auto mb-3 opacity-40'} />
                    <p className={'text-base font-medium text-gray-300'}>No world folders detected</p>
                    <p className={'text-xs mt-1'}>
                        Create a new world above or start your server to generate the default world folder.
                    </p>
                </div>
            ) : (
                <div className={'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'}>
                    {filteredWorlds.map((world) => {
                        const isCurrentActive = world.name === activeWorldName;
                        const isBusy = busyAction === world.name;

                        return (
                            <div
                                key={world.name}
                                className={classNames(
                                    'bg-gray-700 rounded-box backdrop p-5 flex flex-col justify-between border transition duration-200',
                                    isCurrentActive
                                        ? 'border-primary shadow-md'
                                        : 'border-gray-600/40 hover:border-gray-500'
                                )}
                            >
                                <div>
                                    <div className={'flex items-center justify-between mb-3'}>
                                        <div className={'flex items-center gap-2.5 overflow-hidden'}>
                                            <div
                                                className={classNames(
                                                    'w-9 h-9 rounded-component flex items-center justify-center flex-shrink-0',
                                                    isCurrentActive ? 'bg-primary text-white' : 'bg-gray-800 text-gray-400'
                                                )}
                                            >
                                                <LuFolder className={'w-4 h-4'} />
                                            </div>
                                            <div className={'overflow-hidden'}>
                                                <h4 className={'font-semibold text-gray-100 text-sm truncate'} title={world.name}>
                                                    {world.name}
                                                </h4>
                                                <p className={'text-[11px] text-gray-400'}>
                                                    {world.name.endsWith('_nether')
                                                        ? 'Nether Dimension'
                                                        : world.name.endsWith('_the_end')
                                                        ? 'The End Dimension'
                                                        : 'Overworld / Main'}
                                                </p>
                                            </div>
                                        </div>

                                        {isCurrentActive && (
                                            <span className={'px-2 py-0.5 text-[10px] font-semibold uppercase rounded-full bg-primary/20 text-primary border border-primary/30 flex-shrink-0'}>
                                                Active
                                            </span>
                                        )}
                                    </div>

                                    <div className={'text-xs text-gray-400 space-y-1 mb-4'}>
                                        <div className={'flex justify-between'}>
                                            <span>Folder:</span>
                                            <span className={'text-gray-300 font-mono text-[11px]'}>/{world.name}</span>
                                        </div>
                                        <div className={'flex justify-between'}>
                                            <span>Last Modified:</span>
                                            <span className={'text-gray-300'}>
                                                {new Date(world.fileObject.modifiedAt).toLocaleDateString()}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className={'pt-3 border-t border-gray-600/40 flex items-center justify-between gap-2'}>
                                    {/* Action: Activate */}
                                    {!isCurrentActive ? (
                                        <button
                                            onClick={() => {
                                                setTargetWorldToActivate(world.name);
                                                setSwitchModal(true);
                                            }}
                                            disabled={isBusy}
                                            className={'px-3 py-1.5 text-xs font-medium rounded-component bg-primary hover:bg-primary/90 text-white flex items-center gap-1.5 transition'}
                                        >
                                            <LuCheck className={'w-3.5 h-3.5'} />
                                            Set Active
                                        </button>
                                    ) : (
                                        <span className={'text-xs text-green-400 flex items-center gap-1 font-medium'}>
                                            <LuCheck className={'w-3.5 h-3.5'} /> Currently Active
                                        </span>
                                    )}

                                    <div className={'flex items-center gap-1.5'}>
                                        {/* Action: Backup/Export */}
                                        <button
                                            onClick={() => handleBackupWorld(world.name)}
                                            disabled={isBusy}
                                            title={'Download ZIP backup of this world'}
                                            className={'p-1.5 rounded-component bg-gray-800 hover:bg-gray-600 text-gray-300 transition'}
                                        >
                                            {isBusy ? <Spinner size={'small'} /> : <LuDownload className={'w-4 h-4'} />}
                                        </button>

                                        {/* Action: Delete */}
                                        {!isCurrentActive && (
                                            <button
                                                onClick={() => {
                                                    setWorldToDelete(world.name);
                                                    setDeleteModal(true);
                                                }}
                                                disabled={isBusy}
                                                title={'Delete world folder'}
                                                className={'p-1.5 rounded-component bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white transition'}
                                            >
                                                <LuTrash2 className={'w-4 h-4'} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Create World Modal */}
            <Dialog
                open={newWorldModal}
                onClose={() => setNewWorldModal(false)}
                title={'Generate New World'}
            >
                <div className={'space-y-4 pt-2'}>
                    <div>
                        <label className={'block text-xs font-medium text-gray-300 mb-1'}>World Name (Folder)</label>
                        <input
                            type={'text'}
                            placeholder={'e.g. survival_s2, minigame_map'}
                            value={newWorldName}
                            onChange={(e) => setNewWorldName(e.target.value)}
                            className={'w-full px-3 py-2 rounded-input bg-gray-800 text-sm text-gray-200 border border-gray-600 focus:border-primary focus:outline-none'}
                        />
                    </div>

                    <div>
                        <label className={'block text-xs font-medium text-gray-300 mb-1'}>Seed (Optional)</label>
                        <input
                            type={'text'}
                            placeholder={'Leave empty for random seed'}
                            value={newWorldSeed}
                            onChange={(e) => setNewWorldSeed(e.target.value)}
                            className={'w-full px-3 py-2 rounded-input bg-gray-800 text-sm text-gray-200 border border-gray-600 focus:border-primary focus:outline-none'}
                        />
                    </div>

                    <div className={'grid grid-cols-2 gap-4'}>
                        <div>
                            <label className={'block text-xs font-medium text-gray-300 mb-1'}>World Type</label>
                            <select
                                value={newWorldType}
                                onChange={(e) => setNewWorldType(e.target.value)}
                                className={'w-full px-3 py-2 rounded-input bg-gray-800 text-xs text-gray-200 border border-gray-600 focus:outline-none'}
                            >
                                <option value={'default'}>Default (Normal)</option>
                                <option value={'flat'}>Superflat</option>
                                <option value={'large_biomes'}>Large Biomes</option>
                                <option value={'amplified'}>Amplified</option>
                                <option value={'buffet'}>Buffet / Single Biome</option>
                            </select>
                        </div>

                        <div>
                            <label className={'block text-xs font-medium text-gray-300 mb-1'}>Game Mode</label>
                            <select
                                value={newWorldGamemode}
                                onChange={(e) => setNewWorldGamemode(e.target.value)}
                                className={'w-full px-3 py-2 rounded-input bg-gray-800 text-xs text-gray-200 border border-gray-600 focus:outline-none'}
                            >
                                <option value={'survival'}>Survival</option>
                                <option value={'creative'}>Creative</option>
                                <option value={'adventure'}>Adventure</option>
                                <option value={'spectator'}>Spectator</option>
                            </select>
                        </div>
                    </div>

                    <label className={'flex items-center gap-2 text-xs text-gray-300 cursor-pointer pt-2'}>
                        <input
                            type={'checkbox'}
                            checked={setAsActiveImmediately}
                            onChange={(e) => setSetAsActiveImmediately(e.target.checked)}
                            className={'w-4 h-4 rounded text-primary'}
                        />
                        <span>Set as active level in server.properties immediately</span>
                    </label>

                    <div className={'pt-4 flex justify-end gap-2'}>
                        <Button.Text onClick={() => setNewWorldModal(false)}>Cancel</Button.Text>
                        <Button
                            disabled={busyAction === 'creating' || !newWorldName.trim()}
                            onClick={handleCreateWorld}
                        >
                            {busyAction === 'creating' ? <Spinner size={'small'} /> : 'Generate World'}
                        </Button>
                    </div>
                </div>
            </Dialog>

            {/* Switch Active World Confirmation */}
            <Dialog.Confirm
                open={switchModal}
                onClose={() => setSwitchModal(false)}
                title={'Switch Active World'}
                confirm={'Switch World'}
                onConfirmed={confirmSwitchActiveWorld}
            >
                Are you sure you want to set <strong>{targetWorldToActivate}</strong> as the active world? This will
                update <code>level-name</code> in your <code>server.properties</code>. You will need to restart your
                server for the change to take effect.
            </Dialog.Confirm>

            {/* Delete World Confirmation */}
            <Dialog.Confirm
                open={deleteModal}
                onClose={() => setDeleteModal(false)}
                title={'Delete World Folder'}
                confirm={'Delete Permanently'}
                onConfirmed={confirmDeleteWorld}
            >
                Are you sure you want to delete the world folder <strong>/{worldToDelete}</strong>? All region files,
                player data, and structures inside this world will be permanently erased.
            </Dialog.Confirm>
        </ServerContentBlock>
    );
};
