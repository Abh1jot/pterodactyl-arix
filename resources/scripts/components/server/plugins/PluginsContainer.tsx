import React, { useEffect, useState } from 'react';
import { ServerContext } from '@/state/server';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import { HiOutlinePuzzle } from 'react-icons/hi';
import { LuSearch, LuDownload, LuTrash2, LuCheck, LuX, LuRotateCcw, LuLayers, LuSparkles, LuGlobe } from 'react-icons/lu';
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

interface ModrinthPlugin {
    project_id: string;
    title: string;
    description: string;
    author: string;
    icon_url: string | null;
    downloads: number;
    categories: string[];
    versions: string[];
    source: 'modrinth';
}

interface SpigetPlugin {
    id: number;
    name: string;
    tag: string;
    downloads: number;
    source: 'spiget';
    external?: boolean;
    externalUrl?: string | null;
    premium?: boolean;
}

type BrowsePlugin = ModrinthPlugin | SpigetPlugin;

const CATEGORIES = [
    { label: 'All Categories', value: '' },
    { label: 'Administration', value: 'administration' },
    { label: 'Economy', value: 'economy' },
    { label: 'Chat', value: 'chat' },
    { label: 'Protection', value: 'world-management' },
    { label: 'Minigames', value: 'minigame' },
    { label: 'Utility', value: 'utility' },
];

export default () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const { addFlash, clearFlashes } = useFlash();
    const capability = useServerSoftwareDetector();

    const [tab, setTab] = useState<'browse' | 'installed'>('browse');
    const [source, setSource] = useState<'modrinth' | 'spiget'>('modrinth');

    // Browse state
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState('');
    const [searching, setSearching] = useState(false);
    const [results, setResults] = useState<BrowsePlugin[]>([]);
    const [installingId, setInstallingId] = useState<string | number | null>(null);

    // Installed state
    const [loadingInstalled, setLoadingInstalled] = useState(false);
    const [installedFiles, setInstalledFiles] = useState<FileObject[]>([]);
    const [installedSearch, setInstalledSearch] = useState('');
    const [actionFile, setActionFile] = useState<string | null>(null);
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [fileToDelete, setFileToDelete] = useState<string | null>(null);

    // Fetch installed plugins
    const loadInstalledPlugins = async () => {
        setLoadingInstalled(true);
        try {
            const files = await loadDirectory(uuid, '/plugins');
            const jarFiles = files.filter(
                (f) => f.isFile && (f.name.endsWith('.jar') || f.name.endsWith('.jar.disabled'))
            );
            setInstalledFiles(jarFiles);
        } catch (err: any) {
            // Directory may not exist yet if fresh server
            setInstalledFiles([]);
        } finally {
            setLoadingInstalled(false);
        }
    };

    useEffect(() => {
        loadInstalledPlugins();
    }, [uuid]);

    // Search plugins
    const handleSearch = async () => {
        setSearching(true);
        clearFlashes('plugins');

        try {
            if (source === 'modrinth') {
                const facets: string[][] = [['project_type:plugin']];
                if (category) {
                    facets.push([`categories:${category}`]);
                }
                const facetParam = encodeURIComponent(JSON.stringify(facets));
                const searchUrl = `https://api.modrinth.com/v2/search?query=${encodeURIComponent(query)}&facets=${facetParam}&limit=24&index=downloads`;

                const res = await fetch(searchUrl);
                if (!res.ok) throw new Error('Failed to fetch from Modrinth');
                const data = await res.json();

                const hits: ModrinthPlugin[] = (data.hits || []).map((h: any) => ({
                    project_id: h.project_id,
                    title: h.title,
                    description: h.description,
                    author: h.author,
                    icon_url: h.icon_url,
                    downloads: h.downloads,
                    categories: h.display_categories || h.categories || [],
                    versions: h.versions || [],
                    source: 'modrinth' as const,
                }));
                setResults(hits);
            } else {
                // Spiget search
                const spigetUrl = query.trim()
                    ? `https://api.spiget.org/v2/search/resources/${encodeURIComponent(query.trim())}?field=name&size=24&sort=-downloads`
                    : `https://api.spiget.org/v2/resources?size=24&sort=-downloads`;

                const res = await fetch(spigetUrl);
                if (!res.ok) throw new Error('Failed to fetch from SpigotMC');
                const data = await res.json();

                const items: SpigetPlugin[] = (Array.isArray(data) ? data : []).map((r: any) => ({
                    id: r.id,
                    name: r.name,
                    tag: r.tag,
                    downloads: r.downloads,
                    source: 'spiget' as const,
                    external: Boolean(r.external),
                    externalUrl: r.file?.externalUrl || null,
                    premium: Boolean(r.premium),
                }));
                setResults(items);
            }
        } catch (err: any) {
            addFlash({
                key: 'plugins',
                type: 'danger',
                message: err?.message || 'Error searching plugins.',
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
    }, [source, category, query, tab]);

    // Install plugin
    const installModrinthPlugin = async (plugin: ModrinthPlugin) => {
        if (!capability.supportsPlugins) {
            addFlash({
                key: 'plugins',
                type: 'danger',
                message: `This server software (${capability.softwareName}) does not support plugins. Please change your software to Paper, Purpur, or Spigot from the Versions tab.`,
            });
            return;
        }

        setInstallingId(plugin.project_id);
        clearFlashes('plugins');
        try {
            const res = await fetch(`https://api.modrinth.com/v2/project/${plugin.project_id}/version`);
            if (!res.ok) throw new Error('Could not fetch project versions');
            const versions = await res.json();

            if (!versions.length || !versions[0].files?.length) {
                throw new Error('No downloadable file found for this plugin');
            }

            const file = versions[0].files[0];
            await pullFile(uuid, file.url, '/plugins', file.filename);

            addFlash({
                key: 'plugins',
                type: 'success',
                message: `Successfully queued installation for "${plugin.title}" (${file.filename}).`,
            });
            await loadInstalledPlugins();
        } catch (err: any) {
            addFlash({
                key: 'plugins',
                type: 'danger',
                message: `Installation failed: ${err?.message || 'Unknown error'}`,
            });
        } finally {
            setInstallingId(null);
        }
    };

    const installSpigetPlugin = async (plugin: SpigetPlugin) => {
        if (!capability.supportsPlugins) {
            addFlash({
                key: 'plugins',
                type: 'danger',
                message: `This server software (${capability.softwareName}) does not support plugins. Please change your software to Paper, Purpur, or Spigot from the Versions tab.`,
            });
            return;
        }

        setInstallingId(plugin.id);
        clearFlashes('plugins');
        try {
            const cleanName = plugin.name.replace(/[^a-zA-Z0-9._-]/g, '_');
            const filename = `${cleanName}.jar`;
            let downloadUrl = `https://api.spiget.org/v2/resources/${plugin.id}/download`;

            if (plugin.external && plugin.externalUrl) {
                if (plugin.externalUrl.endsWith('.jar') || plugin.externalUrl.includes('/artifact/')) {
                    downloadUrl = plugin.externalUrl;
                } else {
                    window.open(plugin.externalUrl, '_blank');
                    addFlash({
                        key: 'plugins',
                        type: 'info',
                        message: `"${plugin.name}" is hosted externally on GitHub/CI. Opened official download page in a new tab.`,
                    });
                    return;
                }
            }

            await pullFile(uuid, downloadUrl, '/plugins', filename);

            addFlash({
                key: 'plugins',
                type: 'success',
                message: `Successfully queued installation for "${plugin.name}" (${filename}).`,
            });
            await loadInstalledPlugins();
        } catch (err: any) {
            addFlash({
                key: 'plugins',
                type: 'danger',
                message: `Installation failed: ${err?.message || 'Unknown error'}`,
            });
        } finally {
            setInstallingId(null);
        }
    };

    // Toggle Enable / Disable plugin
    const togglePlugin = async (file: FileObject) => {
        setActionFile(file.name);
        clearFlashes('plugins');
        try {
            const isCurrentlyDisabled = file.name.endsWith('.disabled');
            const newName = isCurrentlyDisabled
                ? file.name.replace(/\.disabled$/, '')
                : `${file.name}.disabled`;

            await renameFiles(uuid, '/plugins', [{ from: file.name, to: newName }]);

            addFlash({
                key: 'plugins',
                type: 'success',
                message: `Plugin "${file.name}" has been ${isCurrentlyDisabled ? 'enabled' : 'disabled'}. Restart server to apply.`,
            });
            await loadInstalledPlugins();
        } catch (err: any) {
            addFlash({
                key: 'plugins',
                type: 'danger',
                message: `Failed to update plugin state: ${err?.message || 'Unknown error'}`,
            });
        } finally {
            setActionFile(null);
        }
    };

    // Delete plugin
    const confirmDelete = async () => {
        if (!fileToDelete) return;
        setActionFile(fileToDelete);
        clearFlashes('plugins');
        try {
            await deleteFiles(uuid, '/plugins', [fileToDelete]);
            addFlash({
                key: 'plugins',
                type: 'success',
                message: `Plugin "${fileToDelete}" deleted successfully.`,
            });
            setDeleteModalOpen(false);
            setFileToDelete(null);
            await loadInstalledPlugins();
        } catch (err: any) {
            addFlash({
                key: 'plugins',
                type: 'danger',
                message: `Failed to delete plugin: ${err?.message || 'Unknown error'}`,
            });
        } finally {
            setActionFile(null);
        }
    };

    const filteredInstalled = installedFiles.filter((f) =>
        f.name.toLowerCase().includes(installedSearch.toLowerCase())
    );

    return (
        <ServerContentBlock title={'Plugin Manager & Installer'} icon={HiOutlinePuzzle}>
            <FlashMessageRender byKey={'plugins'} className={'mb-4'} />

            {/* Software Compatibility Notice */}
            <SoftwareCompatibilityNotice capability={capability} feature={'plugins'} />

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
                        Installed Plugins
                        <span className={'ml-1.5 px-2 py-0.5 text-xs rounded-full bg-gray-800 text-gray-200'}>
                            {installedFiles.length}
                        </span>
                    </button>
                </div>

                {tab === 'installed' && (
                    <button
                        onClick={loadInstalledPlugins}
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
                    <div className={'bg-gray-700 rounded-box backdrop p-4 mb-6 flex flex-col md:flex-row gap-4 items-center justify-between'}>
                        {/* Search Input */}
                        <div className={'relative w-full md:w-80'}>
                            <input
                                type={'text'}
                                placeholder={'Search plugins (e.g. LuckPerms, Essentials)...'}
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                                className={'w-full px-3 py-2 pl-9 rounded-input bg-gray-800 text-sm text-gray-200 border border-gray-600 focus:border-primary focus:outline-none'}
                            />
                            <LuSearch className={'w-4 h-4 text-gray-400 absolute left-3 top-3 pointer-events-none'} />
                        </div>

                        {/* Controls */}
                        <div className={'flex flex-wrap items-center gap-3 w-full md:w-auto'}>
                            {/* Source Selector */}
                            <div className={'flex items-center rounded-component bg-gray-800 p-1 border border-gray-600'}>
                                <button
                                    onClick={() => setSource('modrinth')}
                                    className={classNames(
                                        'px-3 py-1 text-xs font-medium rounded-sm transition',
                                        source === 'modrinth' ? 'bg-primary text-white' : 'text-gray-400 hover:text-gray-200'
                                    )}
                                >
                                    Modrinth
                                </button>
                                <button
                                    onClick={() => setSource('spiget')}
                                    className={classNames(
                                        'px-3 py-1 text-xs font-medium rounded-sm transition',
                                        source === 'spiget' ? 'bg-primary text-white' : 'text-gray-400 hover:text-gray-200'
                                    )}
                                >
                                    SpigotMC
                                </button>
                            </div>

                            {/* Category Filter (Modrinth) */}
                            {source === 'modrinth' && (
                                <select
                                    value={category}
                                    onChange={(e) => setCategory(e.target.value)}
                                    className={'px-3 py-2 text-xs rounded-input bg-gray-800 text-gray-200 border border-gray-600 focus:outline-none'}
                                >
                                    {CATEGORIES.map((c) => (
                                        <option key={c.value} value={c.value}>
                                            {c.label}
                                        </option>
                                    ))}
                                </select>
                            )}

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
                            <HiOutlinePuzzle className={'w-12 h-12 mx-auto mb-3 opacity-40'} />
                            <p className={'text-base font-medium text-gray-300'}>No plugins found</p>
                            <p className={'text-xs mt-1'}>Try searching with different keywords or switch provider.</p>
                        </div>
                    ) : (
                        <div className={'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'}>
                            {results.map((plugin) => {
                                const isModrinth = plugin.source === 'modrinth';
                                const modrinth = isModrinth ? (plugin as ModrinthPlugin) : null;
                                const spiget = !isModrinth ? (plugin as SpigetPlugin) : null;
                                const isInstalling = installingId === (modrinth ? modrinth.project_id : spiget?.id);

                                return (
                                    <div
                                        key={modrinth ? modrinth.project_id : spiget!.id}
                                        className={'bg-gray-700 rounded-box backdrop p-5 flex flex-col justify-between border border-gray-600/40 hover:border-gray-500 transition duration-200'}
                                    >
                                        <div>
                                            <div className={'flex items-start gap-3 mb-3'}>
                                                {modrinth?.icon_url ? (
                                                    <img
                                                        src={modrinth.icon_url}
                                                        alt={modrinth.title}
                                                        className={'w-12 h-12 rounded-component object-cover flex-shrink-0 bg-gray-800'}
                                                    />
                                                ) : (
                                                    <div className={'w-12 h-12 rounded-component bg-gray-800 flex items-center justify-center flex-shrink-0 text-primary'}>
                                                        <HiOutlinePuzzle className={'w-6 h-6'} />
                                                    </div>
                                                )}

                                                <div className={'overflow-hidden'}>
                                                    <h4 className={'font-medium text-gray-200 text-sm truncate'} title={modrinth ? modrinth.title : spiget!.name}>
                                                        {modrinth ? modrinth.title : spiget!.name}
                                                    </h4>
                                                    <p className={'text-xs text-gray-400 mt-0.5'}>
                                                        {modrinth ? `by ${modrinth.author}` : 'SpigotMC Resource'}
                                                    </p>
                                                    <div className={'flex items-center gap-2 mt-1 text-[11px] text-gray-400'}>
                                                        <span className={'flex items-center gap-1'}>
                                                            <LuDownload className={'w-3 h-3'} />
                                                            {plugin.downloads.toLocaleString()}
                                                        </span>
                                                        <span className={'px-1.5 py-0.2 rounded bg-gray-800 text-gray-300 font-mono text-[10px]'}>
                                                            {isModrinth ? 'Modrinth' : 'Spigot'}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            <p className={'text-xs text-gray-300 line-clamp-3 leading-relaxed mb-4 min-h-[3rem]'}>
                                                {modrinth ? modrinth.description : spiget!.tag || 'No description provided.'}
                                            </p>
                                        </div>

                                        <div className={'pt-3 border-t border-gray-600/40 flex items-center justify-between'}>
                                            <div className={'flex items-center gap-1 overflow-hidden'}>
                                                {modrinth?.categories.slice(0, 2).map((cat) => (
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
                                                onClick={() =>
                                                    modrinth
                                                        ? installModrinthPlugin(modrinth)
                                                        : installSpigetPlugin(spiget!)
                                                }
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

            {/* TAB: INSTALLED PLUGINS */}
            {tab === 'installed' && (
                <div>
                    {/* Search & Statistics */}
                    <div className={'bg-gray-700 rounded-box backdrop p-4 mb-4 flex flex-col md:flex-row items-center justify-between gap-4'}>
                        <div className={'relative w-full md:w-80'}>
                            <input
                                type={'text'}
                                placeholder={'Search installed plugins...'}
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
                            <p className={'text-base font-medium text-gray-300'}>No installed plugins found</p>
                            <p className={'text-xs mt-1'}>
                                Switch to the "Browse & Install" tab to install plugins directly to your server.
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
                                                    <HiOutlinePuzzle className={'w-5 h-5'} />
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
                                                    onClick={() => togglePlugin(file)}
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
                title={'Delete Plugin'}
                confirm={'Delete Permanently'}
                onConfirmed={confirmDelete}
            >
                Are you sure you want to delete <strong>{fileToDelete}</strong>? This action cannot be undone and will
                remove the plugin file from your server.
            </Dialog.Confirm>
        </ServerContentBlock>
    );
};
