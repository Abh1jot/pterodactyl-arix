import React, { useEffect, useState } from 'react';
import { ServerContext } from '@/state/server';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import { HiOutlineCube } from 'react-icons/hi';
import { LuSearch, LuDownload, LuTrash2, LuCheck, LuX, LuRotateCcw, LuLayers, LuSparkles, LuFilter } from 'react-icons/lu';
import { Button } from '@/components/elements/button/index';
import Spinner from '@/components/elements/Spinner';
import pullFile from '@/api/server/files/pullFile';
import loadDirectory, { FileObject } from '@/api/server/files/loadDirectory';
import renameFiles from '@/api/server/files/renameFiles';
import deleteFiles from '@/api/server/files/deleteFiles';
import { bytesToString } from '@/lib/formatters';
import { Dialog } from '@/components/elements/dialog';
import useFlash from '@/plugins/useFlash';
import FlashMessageRender from '@/components/FlashMessageRender';
import classNames from 'classnames';
import useServerSoftwareDetector from '@/plugins/useServerSoftwareDetector';
import SoftwareCompatibilityNotice from '@/components/server/SoftwareCompatibilityNotice';

interface ModrinthMod {
    project_id: string;
    title: string;
    description: string;
    author: string;
    icon_url: string | null;
    downloads: number;
    categories: string[];
    versions: string[];
}

const MOD_LOADERS = [
    { label: 'All Loaders', value: '' },
    { label: 'Fabric', value: 'fabric' },
    { label: 'Forge', value: 'forge' },
    { label: 'NeoForge', value: 'neoforge' },
    { label: 'Quilt', value: 'quilt' },
];

const MOD_CATEGORIES = [
    { label: 'All Categories', value: '' },
    { label: 'Optimization', value: 'optimization' },
    { label: 'Technology', value: 'technology' },
    { label: 'Adventure', value: 'adventure' },
    { label: 'Magic', value: 'magic' },
    { label: 'Storage', value: 'storage' },
    { label: 'Utility', value: 'utility' },
    { label: 'World Gen', value: 'worldgen' },
    { label: 'Decoration', value: 'decoration' },
];

const GAME_VERSIONS = [
    { label: 'All MC Versions', value: '' },
    { label: '1.21.1', value: '1.21.1' },
    { label: '1.21', value: '1.21' },
    { label: '1.20.4', value: '1.20.4' },
    { label: '1.20.2', value: '1.20.2' },
    { label: '1.20.1', value: '1.20.1' },
    { label: '1.19.4', value: '1.19.4' },
    { label: '1.19.2', value: '1.19.2' },
    { label: '1.18.2', value: '1.18.2' },
    { label: '1.16.5', value: '1.16.5' },
    { label: '1.12.2', value: '1.12.2' },
    { label: '1.7.10', value: '1.7.10' },
];

export default () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const { addFlash, clearFlashes } = useFlash();
    const capability = useServerSoftwareDetector();

    const [tab, setTab] = useState<'browse' | 'installed'>('browse');

    // Browse filters
    const [query, setQuery] = useState('');
    const [loader, setLoader] = useState('');
    const [category, setCategory] = useState('');
    const [gameVersion, setGameVersion] = useState('');
    const [searching, setSearching] = useState(false);
    const [results, setResults] = useState<ModrinthMod[]>([]);
    const [installingId, setInstallingId] = useState<string | null>(null);

    // Installed mods state
    const [loadingInstalled, setLoadingInstalled] = useState(false);
    const [installedFiles, setInstalledFiles] = useState<FileObject[]>([]);
    const [installedSearch, setInstalledSearch] = useState('');
    const [actionFile, setActionFile] = useState<string | null>(null);
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [fileToDelete, setFileToDelete] = useState<string | null>(null);

    // Load installed mods from /mods
    const loadInstalledMods = async () => {
        setLoadingInstalled(true);
        try {
            const files = await loadDirectory(uuid, '/mods');
            const jarFiles = files.filter(
                (f) => f.isFile && (f.name.endsWith('.jar') || f.name.endsWith('.jar.disabled'))
            );
            setInstalledFiles(jarFiles);
        } catch (err: any) {
            // Directory /mods might not exist yet
            setInstalledFiles([]);
        } finally {
            setLoadingInstalled(false);
        }
    };

    useEffect(() => {
        loadInstalledMods();
    }, [uuid]);

    // Search mods on Modrinth
    const handleSearch = async () => {
        setSearching(true);
        clearFlashes('mods');

        try {
            const facets: string[][] = [['project_type:mod']];
            if (loader) {
                facets.push([`categories:${loader}`]);
            }
            if (category) {
                facets.push([`categories:${category}`]);
            }
            if (gameVersion) {
                facets.push([`versions:${gameVersion}`]);
            }

            const facetParam = encodeURIComponent(JSON.stringify(facets));
            const searchUrl = `https://api.modrinth.com/v2/search?query=${encodeURIComponent(query)}&facets=${facetParam}&limit=24&index=downloads`;

            const res = await fetch(searchUrl);
            if (!res.ok) throw new Error('Failed to fetch mods from Modrinth');
            const data = await res.json();

            const hits: ModrinthMod[] = (data.hits || []).map((h: any) => ({
                project_id: h.project_id,
                title: h.title,
                description: h.description,
                author: h.author,
                icon_url: h.icon_url,
                downloads: h.downloads,
                categories: h.display_categories || h.categories || [],
                versions: h.versions || [],
            }));
            setResults(hits);
        } catch (err: any) {
            addFlash({
                key: 'mods',
                type: 'danger',
                message: err?.message || 'Error searching mods.',
            });
        } finally {
            setSearching(false);
        }
    };

    useEffect(() => {
        if (tab === 'browse') {
            const timer = setTimeout(() => {
                handleSearch();
            }, 350);
            return () => clearTimeout(timer);
        }
    }, [loader, category, gameVersion, query, tab]);

    // Install mod to /mods
    const installMod = async (mod: ModrinthMod) => {
        if (!capability.supportsMods) {
            addFlash({
                key: 'mods',
                type: 'danger',
                message: `This server software (${capability.softwareName}) does not support Forge/Fabric mods. Please change your software to Fabric, Forge, or NeoForge from the Versions tab.`,
            });
            return;
        }

        setInstallingId(mod.project_id);
        clearFlashes('mods');

        try {
            const params = new URLSearchParams();
            if (loader) params.append('loaders', JSON.stringify([loader]));
            if (gameVersion) params.append('game_versions', JSON.stringify([gameVersion]));

            const res = await fetch(`https://api.modrinth.com/v2/project/${mod.project_id}/version?${params.toString()}`);
            if (!res.ok) throw new Error('Could not fetch mod versions');
            const versions = await res.json();

            if (!versions.length || !versions[0].files?.length) {
                // If filtered query didn't return, try without filters
                const fallbackRes = await fetch(`https://api.modrinth.com/v2/project/${mod.project_id}/version`);
                const fallbackVersions = await fallbackRes.json();
                if (!fallbackVersions.length || !fallbackVersions[0].files?.length) {
                    throw new Error('No downloadable file found for this mod');
                }
                const file = fallbackVersions[0].files[0];
                await pullFile(uuid, file.url, '/mods', file.filename);
                addFlash({
                    key: 'mods',
                    type: 'success',
                    message: `Installed "${mod.title}" (${file.filename}) into /mods.`,
                });
            } else {
                const file = versions[0].files[0];
                await pullFile(uuid, file.url, '/mods', file.filename);
                addFlash({
                    key: 'mods',
                    type: 'success',
                    message: `Installed "${mod.title}" (${file.filename}) into /mods.`,
                });
            }

            await loadInstalledMods();
        } catch (err: any) {
            addFlash({
                key: 'mods',
                type: 'danger',
                message: `Installation failed: ${err?.message || 'Unknown error'}`,
            });
        } finally {
            setInstallingId(null);
        }
    };

    // Toggle Enable / Disable mod
    const toggleMod = async (file: FileObject) => {
        setActionFile(file.name);
        clearFlashes('mods');
        try {
            const isCurrentlyDisabled = file.name.endsWith('.disabled');
            const newName = isCurrentlyDisabled
                ? file.name.replace(/\.disabled$/, '')
                : `${file.name}.disabled`;

            await renameFiles(uuid, '/mods', [{ from: file.name, to: newName }]);

            addFlash({
                key: 'mods',
                type: 'success',
                message: `Mod "${file.name}" has been ${isCurrentlyDisabled ? 'enabled' : 'disabled'}. Restart server to apply.`,
            });
            await loadInstalledMods();
        } catch (err: any) {
            addFlash({
                key: 'mods',
                type: 'danger',
                message: `Failed to update mod state: ${err?.message || 'Unknown error'}`,
            });
        } finally {
            setActionFile(null);
        }
    };

    // Delete mod
    const confirmDelete = async () => {
        if (!fileToDelete) return;
        setActionFile(fileToDelete);
        clearFlashes('mods');
        try {
            await deleteFiles(uuid, '/mods', [fileToDelete]);
            addFlash({
                key: 'mods',
                type: 'success',
                message: `Mod "${fileToDelete}" deleted successfully.`,
            });
            setDeleteModalOpen(false);
            setFileToDelete(null);
            await loadInstalledMods();
        } catch (err: any) {
            addFlash({
                key: 'mods',
                type: 'danger',
                message: `Failed to delete mod: ${err?.message || 'Unknown error'}`,
            });
        } finally {
            setActionFile(null);
        }
    };

    const filteredInstalled = installedFiles.filter((f) =>
        f.name.toLowerCase().includes(installedSearch.toLowerCase())
    );

    return (
        <ServerContentBlock title={'Mod Manager & Installer'} icon={HiOutlineCube}>
            <FlashMessageRender byKey={'mods'} className={'mb-4'} />

            {/* Software Compatibility Notice */}
            <SoftwareCompatibilityNotice capability={capability} feature={'mods'} />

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
                        Browse & Install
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
                        Installed Mods
                        <span className={'ml-1.5 px-2 py-0.5 text-xs rounded-full bg-gray-800 text-gray-200'}>
                            {installedFiles.length}
                        </span>
                    </button>
                </div>

                {tab === 'installed' && (
                    <button
                        onClick={loadInstalledMods}
                        disabled={loadingInstalled}
                        className={'px-3 py-2 text-xs font-medium rounded-component bg-gray-700 hover:bg-gray-600 text-gray-300 flex items-center gap-1.5'}
                    >
                        <LuRotateCcw className={classNames('w-3.5 h-3.5', loadingInstalled && 'animate-spin')} />
                        Refresh List
                    </button>
                )}
            </div>

            {/* TAB: BROWSE */}
            {tab === 'browse' && (
                <div>
                    {/* Filters Bar */}
                    <div className={'bg-gray-700 rounded-box backdrop p-4 mb-6 flex flex-col lg:flex-row gap-4 items-center justify-between'}>
                        {/* Search Input */}
                        <div className={'relative w-full lg:w-72'}>
                            <input
                                type={'text'}
                                placeholder={'Search mods (e.g. Sodium, JEI)...'}
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                                className={'w-full px-3 py-2 pl-9 rounded-input bg-gray-800 text-sm text-gray-200 border border-gray-600 focus:border-primary focus:outline-none'}
                            />
                            <LuSearch className={'w-4 h-4 text-gray-400 absolute left-3 top-3 pointer-events-none'} />
                        </div>

                        {/* Dropdown Filters */}
                        <div className={'flex flex-wrap items-center gap-3 w-full lg:w-auto'}>
                            {/* Loader Filter */}
                            <select
                                value={loader}
                                onChange={(e) => setLoader(e.target.value)}
                                className={'px-3 py-2 text-xs rounded-input bg-gray-800 text-gray-200 border border-gray-600 focus:outline-none'}
                            >
                                {MOD_LOADERS.map((l) => (
                                    <option key={l.value} value={l.value}>
                                        {l.label}
                                    </option>
                                ))}
                            </select>

                            {/* Game Version Filter */}
                            <select
                                value={gameVersion}
                                onChange={(e) => setGameVersion(e.target.value)}
                                className={'px-3 py-2 text-xs rounded-input bg-gray-800 text-gray-200 border border-gray-600 focus:outline-none'}
                            >
                                {GAME_VERSIONS.map((v) => (
                                    <option key={v.value} value={v.value}>
                                        {v.label}
                                    </option>
                                ))}
                            </select>

                            {/* Category Filter */}
                            <select
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                className={'px-3 py-2 text-xs rounded-input bg-gray-800 text-gray-200 border border-gray-600 focus:outline-none'}
                            >
                                {MOD_CATEGORIES.map((c) => (
                                    <option key={c.value} value={c.value}>
                                        {c.label}
                                    </option>
                                ))}
                            </select>

                            <Button onClick={handleSearch} size={Button.Sizes.Small} className={'text-xs'}>
                                Search
                            </Button>
                        </div>
                    </div>

                    {/* Results Grid */}
                    {searching ? (
                        <div className={'p-12 flex justify-center'}>
                            <Spinner size={'large'} />
                        </div>
                    ) : results.length === 0 ? (
                        <div className={'bg-gray-700 rounded-box backdrop p-12 text-center text-gray-400'}>
                            <HiOutlineCube className={'w-12 h-12 mx-auto mb-3 opacity-40'} />
                            <p className={'text-base font-medium text-gray-300'}>No mods found</p>
                            <p className={'text-xs mt-1'}>Try adjusting your loader, Minecraft version, or search query.</p>
                        </div>
                    ) : (
                        <div className={'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'}>
                            {results.map((mod) => {
                                const isInstalling = installingId === mod.project_id;

                                return (
                                    <div
                                        key={mod.project_id}
                                        className={'bg-gray-700 rounded-box backdrop p-5 flex flex-col justify-between border border-gray-600/40 hover:border-gray-500 transition duration-200'}
                                    >
                                        <div>
                                            <div className={'flex items-start gap-3 mb-3'}>
                                                {mod.icon_url ? (
                                                    <img
                                                        src={mod.icon_url}
                                                        alt={mod.title}
                                                        className={'w-12 h-12 rounded-component object-cover flex-shrink-0 bg-gray-800'}
                                                    />
                                                ) : (
                                                    <div className={'w-12 h-12 rounded-component bg-gray-800 flex items-center justify-center flex-shrink-0 text-primary'}>
                                                        <HiOutlineCube className={'w-6 h-6'} />
                                                    </div>
                                                )}

                                                <div className={'overflow-hidden'}>
                                                    <h4 className={'font-medium text-gray-200 text-sm truncate'} title={mod.title}>
                                                        {mod.title}
                                                    </h4>
                                                    <p className={'text-xs text-gray-400 mt-0.5 truncate'}>
                                                        by {mod.author}
                                                    </p>
                                                    <div className={'flex items-center gap-2 mt-1 text-[11px] text-gray-400'}>
                                                        <span className={'flex items-center gap-1'}>
                                                            <LuDownload className={'w-3 h-3'} />
                                                            {mod.downloads.toLocaleString()}
                                                        </span>
                                                        <span className={'px-1.5 py-0.2 rounded bg-gray-800 text-gray-300 font-mono text-[10px]'}>
                                                            Modrinth
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            <p className={'text-xs text-gray-300 line-clamp-3 leading-relaxed mb-4 min-h-[3rem]'}>
                                                {mod.description || 'No description provided.'}
                                            </p>
                                        </div>

                                        <div className={'pt-3 border-t border-gray-600/40 flex items-center justify-between'}>
                                            <div className={'flex items-center gap-1 overflow-hidden'}>
                                                {mod.categories.slice(0, 3).map((cat) => (
                                                    <span
                                                        key={cat}
                                                        className={'px-2 py-0.5 text-[10px] rounded bg-gray-800 text-gray-400 truncate max-w-[80px]'}
                                                    >
                                                        {cat}
                                                    </span>
                                                ))}
                                            </div>

                                            <Button
                                                size={Button.Sizes.Small}
                                                disabled={isInstalling}
                                                onClick={() => installMod(mod)}
                                                className={'text-xs flex items-center gap-1.5 flex-shrink-0'}
                                            >
                                                {isInstalling ? (
                                                    <>
                                                        <Spinner size={'small'} />
                                                        Installing...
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
                    )}
                </div>
            )}

            {/* TAB: INSTALLED MODS */}
            {tab === 'installed' && (
                <div>
                    {/* Search & Statistics */}
                    <div className={'bg-gray-700 rounded-box backdrop p-4 mb-4 flex flex-col md:flex-row items-center justify-between gap-4'}>
                        <div className={'relative w-full md:w-80'}>
                            <input
                                type={'text'}
                                placeholder={'Search installed mods...'}
                                value={installedSearch}
                                onChange={(e) => setInstalledSearch(e.target.value)}
                                className={'w-full px-3 py-2 pl-9 rounded-input bg-gray-800 text-sm text-gray-200 border border-gray-600 focus:border-primary focus:outline-none'}
                            />
                            <LuSearch className={'w-4 h-4 text-gray-400 absolute left-3 top-3 pointer-events-none'} />
                        </div>

                        <div className={'text-xs text-gray-400 flex items-center gap-4'}>
                            <span>
                                Enabled:{' '}
                                <strong className={'text-green-400'}>
                                    {installedFiles.filter((f) => !f.name.endsWith('.disabled')).length}
                                </strong>
                            </span>
                            <span>
                                Disabled:{' '}
                                <strong className={'text-yellow-400'}>
                                    {installedFiles.filter((f) => f.name.endsWith('.disabled')).length}
                                </strong>
                            </span>
                            <span>
                                Total: <strong className={'text-gray-200'}>{installedFiles.length}</strong>
                            </span>
                        </div>
                    </div>

                    {loadingInstalled ? (
                        <div className={'p-12 flex justify-center'}>
                            <Spinner size={'large'} />
                        </div>
                    ) : filteredInstalled.length === 0 ? (
                        <div className={'bg-gray-700 rounded-box backdrop p-12 text-center text-gray-400'}>
                            <LuLayers className={'w-12 h-12 mx-auto mb-3 opacity-40'} />
                            <p className={'text-base font-medium text-gray-300'}>No installed mods found</p>
                            <p className={'text-xs mt-1'}>
                                Switch to the "Browse & Install" tab to install mods into your server's /mods folder.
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
                                                    <HiOutlineCube className={'w-5 h-5'} />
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
                                                            Updated {new Date(file.modifiedAt).toLocaleDateString()}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Action buttons */}
                                            <div className={'flex items-center gap-2 flex-shrink-0'}>
                                                <button
                                                    onClick={() => toggleMod(file)}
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
                                                        setDeleteModalOpen(true);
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
                open={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                title={'Delete Mod'}
                confirm={'Delete Permanently'}
                onConfirmed={confirmDelete}
            >
                Are you sure you want to delete <strong>{fileToDelete}</strong>? This action cannot be undone and will
                remove the mod file from your server.
            </Dialog.Confirm>
        </ServerContentBlock>
    );
};
