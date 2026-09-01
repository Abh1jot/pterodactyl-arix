import React, { useEffect, useState } from 'react';
import { ServerContext } from '@/state/server';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import { HiOutlineGlobeAlt, HiGlobeAlt } from 'react-icons/hi';
import { 
    LuLayers, LuPlus, LuRotateCcw, LuCheck, LuTrash2, LuDownload, 
    LuCopy, LuSearch, LuFileArchive, LuFolder, LuHardDrive, LuFlame, 
    LuSparkles, LuTrees, LuCompass, LuUploadCloud, LuAlertTriangle,
    LuRefreshCw, LuShieldAlert, LuArchive, LuInfo
} from 'react-icons/lu';
import { Button } from '@/components/elements/button/index';
import Spinner from '@/components/elements/Spinner';
import loadDirectory, { FileObject } from '@/api/server/files/loadDirectory';
import getFileContents from '@/api/server/files/getFileContents';
import saveFileContents from '@/api/server/files/saveFileContents';
import createDirectory from '@/api/server/files/createDirectory';
import deleteFiles from '@/api/server/files/deleteFiles';
import compressFiles from '@/api/server/files/compressFiles';
import decompressFiles from '@/api/server/files/decompressFiles';
import pullFile from '@/api/server/files/pullFile';
import getFileDownloadUrl from '@/api/server/files/getFileDownloadUrl';
import { bytesToString } from '@/lib/formatters';
import { Dialog } from '@/components/elements/dialog';
import useFlash from '@/plugins/useFlash';
import FlashMessageRender from '@/components/FlashMessageRender';
import classNames from 'classnames';

export interface WorldItem {
    name: string;
    parentDirectory: string; // '/' or '/worlds'
    isActive: boolean;
    existsOnDisk: boolean;
    dimensionType: 'overworld' | 'nether' | 'the_end' | 'custom';
    engineType: 'java' | 'bedrock' | 'unknown';
    fileObject?: FileObject;
    hasInternalNether?: boolean; // DIM-1 inside folder
    hasInternalEnd?: boolean;    // DIM1 inside folder
    linkedNetherFolder?: string; // e.g. 'world_nether' on Paper/Spigot
    linkedEndFolder?: string;    // e.g. 'world_the_end' on Paper/Spigot
}

export default () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const serverEggName = ServerContext.useStoreState((state) => (state.server.data as any)?.eggFeatures?.name || '');
    const { addFlash, clearFlashes } = useFlash();

    const [loading, setLoading] = useState(true);
    const [worlds, setWorlds] = useState<WorldItem[]>([]);
    const [activeWorldName, setActiveWorldName] = useState<string>('world');
    const [searchQuery, setSearchQuery] = useState('');
    const [serverPropertiesContent, setServerPropertiesContent] = useState<string>('');
    const [isBedrockServer, setIsBedrockServer] = useState<boolean>(false);

    // Action busy state
    const [busyAction, setBusyAction] = useState<string | null>(null);

    // Create World Modal State
    const [newWorldModal, setNewWorldModal] = useState(false);
    const [newWorldName, setNewWorldName] = useState('');
    const [newWorldSeed, setNewWorldSeed] = useState('');
    const [newWorldType, setNewWorldType] = useState('default');
    const [newWorldGamemode, setNewWorldGamemode] = useState('survival');
    const [newWorldDifficulty, setNewWorldDifficulty] = useState('normal');
    const [newWorldHardcore, setNewWorldHardcore] = useState(false);
    const [setAsActiveImmediately, setSetAsActiveImmediately] = useState(true);

    // Import / Upload World Modal State
    const [importModal, setImportModal] = useState(false);
    const [importMethod, setImportMethod] = useState<'url' | 'serverFile'>('url');
    const [importUrl, setImportUrl] = useState('');
    const [importArchiveName, setImportArchiveName] = useState('');
    const [availableZipFiles, setAvailableZipFiles] = useState<string[]>([]);
    const [importTargetName, setImportTargetName] = useState('');

    // Delete Modal State
    const [deleteModal, setDeleteModal] = useState(false);
    const [worldToDelete, setWorldToDelete] = useState<WorldItem | null>(null);
    const [deleteLinkedDimensions, setDeleteLinkedDimensions] = useState(true);

    // Switch confirmation modal
    const [switchModal, setSwitchModal] = useState(false);
    const [targetWorldToActivate, setTargetWorldToActivate] = useState<WorldItem | null>(null);

    // Reset Dimension Modal State
    const [resetDimensionModal, setResetDimensionModal] = useState(false);
    const [dimensionToReset, setDimensionToReset] = useState<{
        world: WorldItem;
        dimension: 'nether' | 'the_end';
    } | null>(null);

    // Inspect if a folder is a genuine Minecraft world
    const inspectWorldFolder = async (parentDir: string, dirName: string): Promise<{
        isWorld: boolean;
        dimensionType: 'overworld' | 'nether' | 'the_end' | 'custom';
        engineType: 'java' | 'bedrock' | 'unknown';
        hasInternalNether: boolean;
        hasInternalEnd: boolean;
    }> => {
        const fullPath = parentDir === '/' ? `/${dirName}` : `${parentDir}/${dirName}`;
        try {
            const subItems = await loadDirectory(uuid, fullPath);
            const subNames = new Set(subItems.map((s) => s.name.toLowerCase()));

            const hasLevelDat = subNames.has('level.dat');
            const hasRegion = subNames.has('region');
            const hasDb = subNames.has('db'); // Bedrock LevelDB
            const hasEntities = subNames.has('entities');
            const hasPoi = subNames.has('poi');
            const hasData = subNames.has('data');
            const hasLevelnameTxt = subNames.has('levelname.txt');
            const hasInternalNether = subNames.has('dim-1') || subNames.has('dim1');
            const hasInternalEnd = subNames.has('dim1');

            // Strong world markers
            const isWorld = hasLevelDat || hasRegion || hasDb || hasEntities || hasPoi || hasData || hasLevelnameTxt || hasInternalNether || hasInternalEnd || parentDir.includes('/dimensions');

            if (!isWorld) {
                return {
                    isWorld: false,
                    dimensionType: 'custom',
                    engineType: 'unknown',
                    hasInternalNether: false,
                    hasInternalEnd: false,
                };
            }

            // Dimension detection
            let dimensionType: 'overworld' | 'nether' | 'the_end' | 'custom' = 'overworld';
            const lowerName = dirName.toLowerCase();
            if (lowerName.endsWith('_nether') || lowerName === 'the_nether' || lowerName.includes('dim-1')) {
                dimensionType = 'nether';
            } else if (lowerName.endsWith('_the_end') || lowerName === 'the_end' || lowerName.includes('dim1')) {
                dimensionType = 'the_end';
            } else if (parentDir.includes('/dimensions') && lowerName !== 'overworld') {
                dimensionType = 'custom';
            }

            // Engine detection
            const engineType = hasDb || hasLevelnameTxt || parentDir.startsWith('/worlds') ? 'bedrock' : 'java';

            return {
                isWorld: true,
                dimensionType,
                engineType,
                hasInternalNether,
                hasInternalEnd,
            };
        } catch {
            return {
                isWorld: false,
                dimensionType: 'custom',
                engineType: 'unknown',
                hasInternalNether: false,
                hasInternalEnd: false,
            };
        }
    };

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
            const rootDirectories = rootFiles.filter((f) => !f.isFile);
            
            // Look for existing zip archives in root for import
            const zipFiles = rootFiles.filter((f) => f.isFile && (f.name.endsWith('.zip') || f.name.endsWith('.tar.gz'))).map((f) => f.name);
            setAvailableZipFiles(zipFiles);

            // Check if /worlds folder exists (Bedrock Dedicated Server / PocketMine / Nukkit)
            const hasWorldsDir = rootDirectories.some((d) => d.name === 'worlds');
            setIsBedrockServer(hasWorldsDir || props.includes('server-portv6') || serverEggName.toLowerCase().includes('bedrock'));

            const detectedList: WorldItem[] = [];

            // Scan Root Directory for Java / Paper / Spigot / Fabric worlds
            for (const dir of rootDirectories) {
                // Skip common non-world folders immediately
                if (['plugins', 'mods', 'logs', 'crash-reports', 'config', 'libraries', 'versions', 'cache', 'worlds'].includes(dir.name.toLowerCase())) {
                    continue;
                }

                const inspection = await inspectWorldFolder('/', dir.name);
                if (inspection.isWorld) {
                    detectedList.push({
                        name: dir.name,
                        parentDirectory: '/',
                        isActive: dir.name === currentLevel,
                        existsOnDisk: true,
                        dimensionType: inspection.dimensionType,
                        engineType: inspection.engineType,
                        fileObject: dir,
                        hasInternalNether: inspection.hasInternalNether,
                        hasInternalEnd: inspection.hasInternalEnd,
                    });
                }
            }

            // 3. Scan for Nested Dimensions & Datapack Worlds (e.g. /world/dimensions/minecraft/* or /world/dimensions/*)
            for (const rootWorld of detectedList.slice()) {
                const worldPath = rootWorld.parentDirectory === '/' ? `/${rootWorld.name}` : `${rootWorld.parentDirectory}/${rootWorld.name}`;
                try {
                    const worldSubItems = await loadDirectory(uuid, worldPath);
                    const hasDimensionsDir = worldSubItems.some((item) => !item.isFile && item.name.toLowerCase() === 'dimensions');
                    if (hasDimensionsDir) {
                        try {
                            const dimNamespaces = await loadDirectory(uuid, `${worldPath}/dimensions`);
                            for (const ns of dimNamespaces.filter((item) => !item.isFile)) {
                                try {
                                    const dimensionWorlds = await loadDirectory(uuid, `${worldPath}/dimensions/${ns.name}`);
                                    for (const dWorld of dimensionWorlds.filter((item) => !item.isFile)) {
                                        const subInspection = await inspectWorldFolder(`${worldPath}/dimensions/${ns.name}`, dWorld.name);
                                        detectedList.push({
                                            name: dWorld.name,
                                            parentDirectory: `${worldPath}/dimensions/${ns.name}`,
                                            isActive: false,
                                            existsOnDisk: true,
                                            dimensionType: subInspection.dimensionType === 'overworld' ? 'custom' : subInspection.dimensionType,
                                            engineType: rootWorld.engineType,
                                            fileObject: dWorld,
                                            hasInternalNether: false,
                                            hasInternalEnd: false,
                                        });
                                    }
                                } catch {}
                            }
                        } catch {}
                    }
                } catch {}
            }

            // Scan /worlds Directory if present (Bedrock BDS / PocketMine / Nukkit)
            if (hasWorldsDir) {
                try {
                    const worldsSubFiles = await loadDirectory(uuid, '/worlds');
                    const worldsSubDirs = worldsSubFiles.filter((f) => !f.isFile);
                    for (const bDir of worldsSubDirs) {
                        const inspection = await inspectWorldFolder('/worlds', bDir.name);
                        detectedList.push({
                            name: bDir.name,
                            parentDirectory: '/worlds',
                            isActive: bDir.name === currentLevel,
                            existsOnDisk: true,
                            dimensionType: inspection.dimensionType,
                            engineType: 'bedrock',
                            fileObject: bDir,
                            hasInternalNether: false,
                            hasInternalEnd: false,
                        });
                    }
                } catch {
                    // /worlds folder not readable
                }
            }

            // Detect linked Paper/Spigot dimensions (_nether, _the_end)
            const worldNamesSet = new Set(detectedList.map((w) => w.name));
            for (const w of detectedList) {
                if (w.dimensionType === 'overworld') {
                    const expectedNether = `${w.name}_nether`;
                    const expectedEnd = `${w.name}_the_end`;
                    if (worldNamesSet.has(expectedNether)) {
                        w.linkedNetherFolder = expectedNether;
                    }
                    if (worldNamesSet.has(expectedEnd)) {
                        w.linkedEndFolder = expectedEnd;
                    }
                }
            }

            // Check if active level-name exists on disk
            const activeFoundOnDisk = detectedList.some((w) => w.name === currentLevel);
            if (!activeFoundOnDisk) {
                // Configured in server.properties but NOT created/generated on disk yet!
                // Add an accurate "Pending Generation" entry without fake file data
                detectedList.unshift({
                    name: currentLevel,
                    parentDirectory: hasWorldsDir ? '/worlds' : '/',
                    isActive: true,
                    existsOnDisk: false,
                    dimensionType: 'overworld',
                    engineType: hasWorldsDir ? 'bedrock' : 'java',
                });
            }

            setWorlds(detectedList);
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
        setBusyAction(targetWorldToActivate.name);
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
                newProps = props.replace(/^level-name=.*$/m, `level-name=${targetWorldToActivate.name}`);
            } else {
                newProps = `${props}\nlevel-name=${targetWorldToActivate.name}\n`;
            }

            await saveFileContents(uuid, 'server.properties', newProps);
            setActiveWorldName(targetWorldToActivate.name);

            addFlash({
                key: 'worlds',
                type: 'success',
                message: `Active world set to "${targetWorldToActivate.name}". Please restart your server for changes to take effect.`,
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
            const targetParent = isBedrockServer ? '/worlds' : '/';
            // Create world directory
            await createDirectory(uuid, targetParent, cleanName);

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
                if (newWorldSeed.trim()) {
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

                // Update difficulty
                if (newProps.includes('difficulty=')) {
                    newProps = newProps.replace(/^difficulty=.*$/m, `difficulty=${newWorldDifficulty}`);
                } else {
                    newProps += `\ndifficulty=${newWorldDifficulty}`;
                }

                // Update hardcore
                const hardcoreVal = newWorldHardcore ? 'true' : 'false';
                if (newProps.includes('hardcore=')) {
                    newProps = newProps.replace(/^hardcore=.*$/m, `hardcore=${hardcoreVal}`);
                } else {
                    newProps += `\nhardcore=${hardcoreVal}`;
                }

                await saveFileContents(uuid, 'server.properties', newProps);
            }

            addFlash({
                key: 'worlds',
                type: 'success',
                message: `World "${cleanName}" created successfully! ${setAsActiveImmediately ? 'Restart server to generate terrain chunks.' : ''}`,
            });

            setNewWorldModal(false);
            setNewWorldName('');
            setNewWorldSeed('');
            setNewWorldHardcore(false);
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

    // Import World from Direct URL or Local Archive
    const handleImportWorld = async () => {
        setBusyAction('importing');
        clearFlashes('worlds');

        try {
            const targetParent = isBedrockServer ? '/worlds' : '/';

            if (importMethod === 'url') {
                if (!importUrl.trim()) {
                    addFlash({ key: 'worlds', type: 'danger', message: 'Direct download URL is required.' });
                    setBusyAction(null);
                    return;
                }

                const filename = 'imported_world_' + Date.now() + '.zip';
                await pullFile(uuid, importUrl.trim(), targetParent, filename);
                await decompressFiles(uuid, targetParent, filename);
                
                // Clean up zip after decompressing
                try {
                    await deleteFiles(uuid, targetParent, [filename]);
                } catch {
                    // ignore cleanup failure
                }

                addFlash({
                    key: 'worlds',
                    type: 'success',
                    message: `World imported from URL and unpacked successfully!`,
                });
            } else {
                if (!importArchiveName) {
                    addFlash({ key: 'worlds', type: 'danger', message: 'Please select a ZIP archive from the list.' });
                    setBusyAction(null);
                    return;
                }

                await decompressFiles(uuid, '/', importArchiveName);
                addFlash({
                    key: 'worlds',
                    type: 'success',
                    message: `Archive "${importArchiveName}" unpacked successfully.`,
                });
            }

            setImportModal(false);
            setImportUrl('');
            setImportArchiveName('');
            await fetchWorlds();
        } catch (err: any) {
            addFlash({
                key: 'worlds',
                type: 'danger',
                message: `Failed to import world: ${err?.message || 'Unknown error'}`,
            });
        } finally {
            setBusyAction(null);
        }
    };

    // Backup / Export world to zip
    const handleBackupWorld = async (world: WorldItem, bundleDimensions = true) => {
        if (!world.existsOnDisk) {
            addFlash({
                key: 'worlds',
                type: 'danger',
                message: 'Cannot backup a world that has not been generated on disk yet. Start your server first.',
            });
            return;
        }

        setBusyAction(world.name);
        clearFlashes('worlds');

        try {
            const filesToCompress = [world.name];
            if (bundleDimensions) {
                if (world.linkedNetherFolder) filesToCompress.push(world.linkedNetherFolder);
                if (world.linkedEndFolder) filesToCompress.push(world.linkedEndFolder);
            }

            const archive = await compressFiles(uuid, world.parentDirectory, filesToCompress);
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

    // Reset Specific Dimension (Nether or The End)
    const handleResetDimension = async () => {
        if (!dimensionToReset) return;
        const { world, dimension } = dimensionToReset;
        setBusyAction(`reset_${world.name}_${dimension}`);
        clearFlashes('worlds');

        try {
            // Check if Paper/Spigot separate folder or Vanilla unified folder
            if (dimension === 'nether') {
                if (world.linkedNetherFolder) {
                    // Delete region inside linked folder or the folder itself
                    await deleteFiles(uuid, world.parentDirectory, [world.linkedNetherFolder]);
                } else if (world.hasInternalNether) {
                    await deleteFiles(uuid, `${world.parentDirectory === '/' ? '' : world.parentDirectory}/${world.name}`, ['DIM-1']);
                }
            } else if (dimension === 'the_end') {
                if (world.linkedEndFolder) {
                    await deleteFiles(uuid, world.parentDirectory, [world.linkedEndFolder]);
                } else if (world.hasInternalEnd) {
                    await deleteFiles(uuid, `${world.parentDirectory === '/' ? '' : world.parentDirectory}/${world.name}`, ['DIM1']);
                }
            }

            addFlash({
                key: 'worlds',
                type: 'success',
                message: `Successfully reset ${dimension === 'nether' ? 'Nether' : 'The End'} dimension for "${world.name}". Fresh terrain will generate when players enter the portal.`,
            });

            setResetDimensionModal(false);
            setDimensionToReset(null);
            await fetchWorlds();
        } catch (err: any) {
            addFlash({
                key: 'worlds',
                type: 'danger',
                message: `Failed to reset dimension: ${err?.message || 'Unknown error'}`,
            });
        } finally {
            setBusyAction(null);
        }
    };

    // Delete world
    const confirmDeleteWorld = async () => {
        if (!worldToDelete) return;
        if (worldToDelete.name === activeWorldName) {
            addFlash({
                key: 'worlds',
                type: 'danger',
                message: 'Cannot delete the currently active world. Please switch to another world first.',
            });
            setDeleteModal(false);
            return;
        }

        setBusyAction(worldToDelete.name);
        clearFlashes('worlds');

        try {
            const filesToDelete = [worldToDelete.name];
            if (deleteLinkedDimensions) {
                if (worldToDelete.linkedNetherFolder) filesToDelete.push(worldToDelete.linkedNetherFolder);
                if (worldToDelete.linkedEndFolder) filesToDelete.push(worldToDelete.linkedEndFolder);
            }

            await deleteFiles(uuid, worldToDelete.parentDirectory, filesToDelete);

            addFlash({
                key: 'worlds',
                type: 'success',
                message: `World "${worldToDelete.name}" ${deleteLinkedDimensions && filesToDelete.length > 1 ? 'and linked dimensions' : ''} deleted permanently.`,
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

            {/* Top Controls Bar */}
            <div className={'bg-gray-700 rounded-box backdrop p-4 mb-6 flex flex-col md:flex-row items-center justify-between gap-4'}>
                <div className={'relative w-full md:w-80'}>
                    <input
                        type={'text'}
                        placeholder={'Search worlds and dimensions...'}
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
                        className={'px-3 py-2 text-xs font-medium rounded-component bg-gray-800 hover:bg-gray-600 text-gray-300 flex items-center gap-1.5 border border-gray-600 transition'}
                    >
                        <LuRotateCcw className={classNames('w-3.5 h-3.5', loading && 'animate-spin')} />
                        Refresh
                    </button>

                    <Button.Text
                        size={Button.Sizes.Small}
                        onClick={() => setImportModal(true)}
                        className={'text-xs flex items-center gap-1.5 border border-gray-600 bg-gray-800 hover:bg-gray-700 text-gray-200'}
                    >
                        <LuUploadCloud className={'w-4 h-4 text-cyan-400'} />
                        Import / Upload Map
                    </Button.Text>

                    <Button
                        size={Button.Sizes.Small}
                        onClick={() => setNewWorldModal(true)}
                        className={'text-xs flex items-center gap-1.5'}
                    >
                        <LuPlus className={'w-4 h-4'} />
                        Generate New World
                    </Button>
                </div>
            </div>

            {/* Active World Banner */}
            <div className={'bg-primary/10 border border-primary/30 rounded-box backdrop p-4 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4'}>
                <div className={'flex items-center gap-3'}>
                    <div className={'w-11 h-11 rounded-component bg-primary text-white flex items-center justify-center shadow-md flex-shrink-0'}>
                        <HiOutlineGlobeAlt className={'w-6 h-6'} />
                    </div>
                    <div>
                        <div className={'flex items-center gap-2'}>
                            <span className={'text-[11px] font-semibold uppercase tracking-wider text-primary'}>Current Active World</span>
                            <span className={'px-2 py-0.2 text-[10px] rounded-full bg-primary/20 text-primary border border-primary/30 font-semibold'}>
                                {isBedrockServer ? 'Bedrock Engine' : 'Java Engine'}
                            </span>
                        </div>
                        <h3 className={'text-lg font-bold text-gray-100 mt-0.5'}>{activeWorldName}</h3>
                        <p className={'text-xs text-gray-400'}>
                            Defined as <code>level-name={activeWorldName}</code> in <code>server.properties</code>
                        </p>
                    </div>
                </div>

                <div className={'flex items-center gap-2'}>
                    {worlds.find((w) => w.name === activeWorldName)?.existsOnDisk ? (
                        <span className={'px-3 py-1 text-xs rounded-full bg-green-500/20 text-green-300 border border-green-500/30 font-medium flex items-center gap-1.5'}>
                            <span className={'w-2 h-2 rounded-full bg-green-400 animate-pulse'} />
                            Generated & Active
                        </span>
                    ) : (
                        <span className={'px-3 py-1 text-xs rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-medium flex items-center gap-1.5'}>
                            <LuAlertTriangle className={'w-3.5 h-3.5'} />
                            Pending Generation (Starts on Next Boot)
                        </span>
                    )}
                </div>
            </div>

            {/* Worlds Grid */}
            {loading ? (
                <div className={'p-16 flex flex-col items-center justify-center gap-3'}>
                    <Spinner size={'large'} />
                    <p className={'text-xs text-gray-400'}>Scanning server world directories & dimensions...</p>
                </div>
            ) : filteredWorlds.length === 0 ? (
                <div className={'bg-gray-700 rounded-box backdrop p-12 text-center text-gray-400 border border-gray-600/40'}>
                    <HiOutlineGlobeAlt className={'w-14 h-14 mx-auto mb-3 opacity-30 text-primary'} />
                    <h3 className={'text-base font-semibold text-gray-200'}>No World Folders Detected</h3>
                    <p className={'text-xs mt-1.5 max-w-md mx-auto text-gray-400'}>
                        Your server files do not contain any generated worlds yet. You can start your server to automatically generate the default world, generate a new world with custom seeds, or import an existing world archive.
                    </p>
                    <div className={'flex items-center justify-center gap-3 mt-5'}>
                        <Button size={Button.Sizes.Small} onClick={() => setNewWorldModal(true)}>
                            <LuPlus className={'w-4 h-4 mr-1'} /> Generate World
                        </Button>
                        <Button.Text size={Button.Sizes.Small} onClick={() => setImportModal(true)} className={'border border-gray-600'}>
                            <LuUploadCloud className={'w-4 h-4 mr-1 text-cyan-400'} /> Import Map
                        </Button.Text>
                    </div>
                </div>
            ) : (
                <div className={'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5'}>
                    {filteredWorlds.map((world) => {
                        const isCurrentActive = world.name === activeWorldName;
                        const isBusy = busyAction === world.name || busyAction === `reset_${world.name}_nether` || busyAction === `reset_${world.name}_the_end`;

                        return (
                            <div
                                key={`${world.parentDirectory}/${world.name}`}
                                className={classNames(
                                    'bg-gray-700 rounded-box backdrop p-5 flex flex-col justify-between border transition duration-200 shadow-sm relative overflow-hidden',
                                    isCurrentActive
                                        ? 'border-primary ring-1 ring-primary/40 shadow-md'
                                        : 'border-gray-600/50 hover:border-gray-500'
                                )}
                            >
                                {/* Dimension Accent Top Border */}
                                <div
                                    className={classNames(
                                        'absolute top-0 left-0 right-0 h-1',
                                        world.dimensionType === 'nether'
                                            ? 'bg-red-500'
                                            : world.dimensionType === 'the_end'
                                            ? 'bg-purple-500'
                                            : isCurrentActive
                                            ? 'bg-primary'
                                            : 'bg-emerald-600'
                                    )}
                                />

                                <div>
                                    {/* Header */}
                                    <div className={'flex items-start justify-between gap-2 mb-3'}>
                                        <div className={'flex items-center gap-3 overflow-hidden'}>
                                            <div
                                                className={classNames(
                                                    'w-10 h-10 rounded-component flex items-center justify-center flex-shrink-0 shadow-inner',
                                                    world.dimensionType === 'nether'
                                                        ? 'bg-red-950/60 text-red-400 border border-red-800/40'
                                                        : world.dimensionType === 'the_end'
                                                        ? 'bg-purple-950/60 text-purple-400 border border-purple-800/40'
                                                        : isCurrentActive
                                                        ? 'bg-primary text-white shadow-primary/30'
                                                        : 'bg-emerald-950/50 text-emerald-400 border border-emerald-800/40'
                                                )}
                                            >
                                                {world.dimensionType === 'nether' ? (
                                                    <LuFlame className={'w-5 h-5'} />
                                                ) : world.dimensionType === 'the_end' ? (
                                                    <LuSparkles className={'w-5 h-5'} />
                                                ) : (
                                                    <LuTrees className={'w-5 h-5'} />
                                                )}
                                            </div>

                                            <div className={'overflow-hidden'}>
                                                <h4 className={'font-bold text-gray-100 text-sm truncate'} title={world.name}>
                                                    {world.name}
                                                </h4>
                                                <div className={'flex items-center gap-1.5 mt-0.5'}>
                                                    <span className={'text-[11px] font-medium text-gray-400'}>
                                                        {world.dimensionType === 'nether'
                                                            ? '🔥 Nether Dimension'
                                                            : world.dimensionType === 'the_end'
                                                            ? '🔮 The End Dimension'
                                                            : '🌲 Overworld / Main'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className={'flex flex-col items-end gap-1 flex-shrink-0'}>
                                            {isCurrentActive && (
                                                <span className={'px-2 py-0.5 text-[10px] font-bold uppercase rounded-full bg-primary/20 text-primary border border-primary/30'}>
                                                    Active
                                                </span>
                                            )}
                                            <span className={'text-[10px] font-mono px-1.5 py-0.2 rounded bg-gray-800 text-gray-400 border border-gray-600'}>
                                                {world.engineType === 'bedrock' ? 'Bedrock' : 'Java'}
                                            </span>
                                        </div>
                                    </div>

                                    {/* World Info & Details */}
                                    <div className={'text-xs text-gray-400 space-y-1.5 bg-gray-800/60 p-2.5 rounded-component border border-gray-600/30 mb-4'}>
                                        <div className={'flex justify-between items-center'}>
                                            <span className={'text-gray-400'}>Folder:</span>
                                            <span className={'text-gray-300 font-mono text-[11px]'}>
                                                {world.parentDirectory === '/' ? `/${world.name}` : `${world.parentDirectory}/${world.name}`}
                                            </span>
                                        </div>

                                        <div className={'flex justify-between items-center'}>
                                            <span className={'text-gray-400'}>Status:</span>
                                            {world.existsOnDisk ? (
                                                <span className={'text-green-400 font-medium text-[11px]'}>On Disk (Ready)</span>
                                            ) : (
                                                <span className={'text-amber-400 font-medium text-[11px]'}>Pending Generation</span>
                                            )}
                                        </div>

                                        {world.fileObject && (
                                            <div className={'flex justify-between items-center'}>
                                                <span className={'text-gray-400'}>Last Modified:</span>
                                                <span className={'text-gray-300 text-[11px]'}>
                                                    {new Date(world.fileObject.modifiedAt).toLocaleDateString()}
                                                </span>
                                            </div>
                                        )}

                                        {/* Multi-Dimension Indicators */}
                                        {(world.linkedNetherFolder || world.linkedEndFolder || world.hasInternalNether || world.hasInternalEnd) && (
                                            <div className={'pt-1.5 border-t border-gray-600/30 flex items-center justify-between text-[11px]'}>
                                                <span className={'text-gray-400'}>Dimensions:</span>
                                                <div className={'flex items-center gap-1.5 font-medium'}>
                                                    <span className={'text-emerald-400'} title={'Overworld'}>Overworld</span>
                                                    {(world.linkedNetherFolder || world.hasInternalNether) && (
                                                        <span className={'text-red-400'} title={'Nether Dimension'}>• Nether</span>
                                                    )}
                                                    {(world.linkedEndFolder || world.hasInternalEnd) && (
                                                        <span className={'text-purple-400'} title={'The End Dimension'}>• End</span>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Dimension Reset Quick Actions (For Overworld worlds with dimensions) */}
                                {world.existsOnDisk && world.dimensionType === 'overworld' && (world.linkedNetherFolder || world.linkedEndFolder || world.hasInternalNether || world.hasInternalEnd) && (
                                    <div className={'mb-3 flex items-center gap-2 text-[11px]'}>
                                        {(world.linkedNetherFolder || world.hasInternalNether) && (
                                            <button
                                                onClick={() => {
                                                    setDimensionToReset({ world, dimension: 'nether' });
                                                    setResetDimensionModal(true);
                                                }}
                                                disabled={isBusy}
                                                className={'px-2 py-1 rounded bg-red-950/40 hover:bg-red-900/60 text-red-300 border border-red-800/40 text-[10px] font-medium flex items-center gap-1 transition'}
                                                title={'Reset Nether terrain & structures'}
                                            >
                                                <LuFlame className={'w-3 h-3 text-red-400'} /> Reset Nether
                                            </button>
                                        )}

                                        {(world.linkedEndFolder || world.hasInternalEnd) && (
                                            <button
                                                onClick={() => {
                                                    setDimensionToReset({ world, dimension: 'the_end' });
                                                    setResetDimensionModal(true);
                                                }}
                                                disabled={isBusy}
                                                className={'px-2 py-1 rounded bg-purple-950/40 hover:bg-purple-900/60 text-purple-300 border border-purple-800/40 text-[10px] font-medium flex items-center gap-1 transition'}
                                                title={'Reset The End & Ender Dragon'}
                                            >
                                                <LuSparkles className={'w-3 h-3 text-purple-400'} /> Reset The End
                                            </button>
                                        )}
                                    </div>
                                )}

                                {/* Bottom Action Bar */}
                                <div className={'pt-3 border-t border-gray-600/40 flex items-center justify-between gap-2'}>
                                    {/* Action: Activate */}
                                    {!isCurrentActive ? (
                                        <button
                                            onClick={() => {
                                                setTargetWorldToActivate(world);
                                                setSwitchModal(true);
                                            }}
                                            disabled={isBusy}
                                            className={'px-3 py-1.5 text-xs font-medium rounded-component bg-primary hover:bg-primary/90 text-white flex items-center gap-1.5 transition shadow-sm'}
                                        >
                                            <LuCheck className={'w-3.5 h-3.5'} />
                                            Set Active
                                        </button>
                                    ) : (
                                        <span className={'text-xs text-green-400 flex items-center gap-1 font-semibold'}>
                                            <LuCheck className={'w-3.5 h-3.5'} /> Currently Active
                                        </span>
                                    )}

                                    <div className={'flex items-center gap-1.5'}>
                                        {/* Action: Backup/Export */}
                                        <button
                                            onClick={() => handleBackupWorld(world, true)}
                                            disabled={isBusy || !world.existsOnDisk}
                                            title={world.existsOnDisk ? 'Download ZIP backup of this world' : 'World not generated yet on disk'}
                                            className={classNames(
                                                'p-1.5 rounded-component transition',
                                                world.existsOnDisk
                                                    ? 'bg-gray-800 hover:bg-gray-600 text-gray-300'
                                                    : 'bg-gray-800/40 text-gray-600 cursor-not-allowed'
                                            )}
                                        >
                                            {isBusy ? <Spinner size={'small'} /> : <LuDownload className={'w-4 h-4'} />}
                                        </button>

                                        {/* Action: Delete */}
                                        {!isCurrentActive && world.existsOnDisk && (
                                            <button
                                                onClick={() => {
                                                    setWorldToDelete(world);
                                                    setDeleteModal(true);
                                                }}
                                                disabled={isBusy}
                                                title={'Delete world folder from server'}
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
                title={'Generate New Minecraft World'}
            >
                <div className={'space-y-4 pt-2'}>
                    <div>
                        <label className={'block text-xs font-medium text-gray-300 mb-1'}>World Name (Folder)</label>
                        <input
                            type={'text'}
                            placeholder={'e.g. survival_s2, minigame_hub'}
                            value={newWorldName}
                            onChange={(e) => setNewWorldName(e.target.value)}
                            className={'w-full px-3 py-2 rounded-input bg-gray-800 text-sm text-gray-200 border border-gray-600 focus:border-primary focus:outline-none'}
                        />
                        <p className={'text-[11px] text-gray-400 mt-1'}>
                            Folder will be created in {isBedrockServer ? '<code>/worlds</code>' : 'root <code>/</code>'}.
                        </p>
                    </div>

                    <div>
                        <label className={'block text-xs font-medium text-gray-300 mb-1'}>World Seed (Optional)</label>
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
                                <option value={'buffet'}>Single Biome</option>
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

                    <div className={'grid grid-cols-2 gap-4'}>
                        <div>
                            <label className={'block text-xs font-medium text-gray-300 mb-1'}>Difficulty</label>
                            <select
                                value={newWorldDifficulty}
                                onChange={(e) => setNewWorldDifficulty(e.target.value)}
                                className={'w-full px-3 py-2 rounded-input bg-gray-800 text-xs text-gray-200 border border-gray-600 focus:outline-none'}
                            >
                                <option value={'peaceful'}>Peaceful</option>
                                <option value={'easy'}>Easy</option>
                                <option value={'normal'}>Normal</option>
                                <option value={'hard'}>Hard</option>
                            </select>
                        </div>

                        <div className={'flex flex-col justify-end'}>
                            <label className={'flex items-center gap-2 text-xs text-gray-300 cursor-pointer pb-2'}>
                                <input
                                    type={'checkbox'}
                                    checked={newWorldHardcore}
                                    onChange={(e) => setNewWorldHardcore(e.target.checked)}
                                    className={'w-4 h-4 rounded text-primary'}
                                />
                                <span>Hardcore Mode</span>
                            </label>
                        </div>
                    </div>

                    <label className={'flex items-center gap-2 text-xs text-gray-300 cursor-pointer pt-2 border-t border-gray-700'}>
                        <input
                            type={'checkbox'}
                            checked={setAsActiveImmediately}
                            onChange={(e) => setSetAsActiveImmediately(e.target.checked)}
                            className={'w-4 h-4 rounded text-primary'}
                        />
                        <span>Set as active level in <code>server.properties</code> immediately</span>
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

            {/* Import / Upload World Modal */}
            <Dialog
                open={importModal}
                onClose={() => setImportModal(false)}
                title={'Import / Upload Minecraft Map'}
            >
                <div className={'space-y-4 pt-2'}>
                    <div className={'flex items-center gap-2 p-1 bg-gray-800 rounded-component border border-gray-600/50'}>
                        <button
                            onClick={() => setImportMethod('url')}
                            className={classNames(
                                'flex-1 py-1.5 text-xs font-medium rounded transition',
                                importMethod === 'url' ? 'bg-primary text-white' : 'text-gray-400 hover:text-gray-200'
                            )}
                        >
                            Direct Download URL
                        </button>
                        <button
                            onClick={() => setImportMethod('serverFile')}
                            className={classNames(
                                'flex-1 py-1.5 text-xs font-medium rounded transition',
                                importMethod === 'serverFile' ? 'bg-primary text-white' : 'text-gray-400 hover:text-gray-200'
                            )}
                        >
                            Unpack Server ZIP Archive
                        </button>
                    </div>

                    {importMethod === 'url' ? (
                        <div>
                            <label className={'block text-xs font-medium text-gray-300 mb-1'}>Direct Download Link (.zip / .tar.gz)</label>
                            <input
                                type={'url'}
                                placeholder={'https://example.com/worlds/my_custom_map.zip'}
                                value={importUrl}
                                onChange={(e) => setImportUrl(e.target.value)}
                                className={'w-full px-3 py-2 rounded-input bg-gray-800 text-sm text-gray-200 border border-gray-600 focus:border-primary focus:outline-none'}
                            />
                            <p className={'text-[11px] text-gray-400 mt-1.5'}>
                                Direct links from Dropbox (dl=1), Google Drive (direct), MediaFire direct, or any web server are supported.
                            </p>
                        </div>
                    ) : (
                        <div>
                            <label className={'block text-xs font-medium text-gray-300 mb-1'}>Select Uploaded ZIP Archive</label>
                            {availableZipFiles.length === 0 ? (
                                <div className={'p-3 rounded bg-gray-800 text-xs text-amber-300 border border-amber-600/30'}>
                                    No <code>.zip</code> or <code>.tar.gz</code> archives found in your root folder. Upload a world ZIP file via the File Manager first.
                                </div>
                            ) : (
                                <select
                                    value={importArchiveName}
                                    onChange={(e) => setImportArchiveName(e.target.value)}
                                    className={'w-full px-3 py-2 rounded-input bg-gray-800 text-xs text-gray-200 border border-gray-600 focus:outline-none'}
                                >
                                    <option value={''}>-- Select an archive to unpack --</option>
                                    {availableZipFiles.map((file) => (
                                        <option key={file} value={file}>{file}</option>
                                    ))}
                                </select>
                            )}
                        </div>
                    )}

                    <div className={'pt-4 flex justify-end gap-2'}>
                        <Button.Text onClick={() => setImportModal(false)}>Cancel</Button.Text>
                        <Button
                            disabled={busyAction === 'importing' || (importMethod === 'url' ? !importUrl.trim() : !importArchiveName)}
                            onClick={handleImportWorld}
                        >
                            {busyAction === 'importing' ? <Spinner size={'small'} /> : 'Import & Extract'}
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
                Are you sure you want to set <strong>{targetWorldToActivate?.name}</strong> as the active world? This will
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
                <div>
                    Are you sure you want to permanently delete the world <strong>/{worldToDelete?.name}</strong>? All region files, player data, and structures inside will be completely erased.
                    
                    {(worldToDelete?.linkedNetherFolder || worldToDelete?.linkedEndFolder) && (
                        <div className={'mt-3 pt-3 border-t border-gray-600/40'}>
                            <label className={'flex items-center gap-2 text-xs text-red-300 cursor-pointer font-medium'}>
                                <input
                                    type={'checkbox'}
                                    checked={deleteLinkedDimensions}
                                    onChange={(e) => setDeleteLinkedDimensions(e.target.checked)}
                                    className={'w-4 h-4 rounded text-red-500'}
                                />
                                <span>Also delete linked dimensions ({[worldToDelete?.linkedNetherFolder, worldToDelete?.linkedEndFolder].filter(Boolean).join(', ')})</span>
                            </label>
                        </div>
                    )}
                </div>
            </Dialog.Confirm>

            {/* Reset Dimension Confirmation */}
            <Dialog.Confirm
                open={resetDimensionModal}
                onClose={() => setResetDimensionModal(false)}
                title={`Reset ${dimensionToReset?.dimension === 'nether' ? 'Nether' : 'The End'} Dimension`}
                confirm={'Reset Dimension'}
                onConfirmed={handleResetDimension}
            >
                Are you sure you want to reset the <strong>{dimensionToReset?.dimension === 'nether' ? 'Nether (DIM-1)' : 'The End (DIM1)'}</strong> dimension for world <strong>{dimensionToReset?.world.name}</strong>?
                <br /><br />
                This will delete the dimension's region chunk files. The Overworld will NOT be affected. A brand new dimension will be automatically generated with new structures when players next enter a portal.
            </Dialog.Confirm>
        </ServerContentBlock>
    );
};
