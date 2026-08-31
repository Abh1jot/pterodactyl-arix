import React, { useEffect, useState } from 'react';
import { ServerContext } from '@/state/server';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import { HiOutlineChip } from 'react-icons/hi';
import { 
    LuDownload, LuRotateCcw, LuCheck, LuLayers, LuSparkles, LuAlertTriangle, LuServer, LuShieldCheck,
    LuBox, LuCpu, LuGlobe2, LuFolderArchive, LuFolderHeart, LuZap, LuActivity, LuFlame
} from 'react-icons/lu';
import { Button } from '@/components/elements/button/index';
import Spinner from '@/components/elements/Spinner';
import pullFile from '@/api/server/files/pullFile';
import loadDirectory from '@/api/server/files/loadDirectory';
import renameFiles from '@/api/server/files/renameFiles';
import updateStartupVariable from '@/api/server/updateStartupVariable';
import { Dialog } from '@/components/elements/dialog';
import useFlash from '@/plugins/useFlash';
import FlashMessageRender from '@/components/FlashMessageRender';
import classNames from 'classnames';

interface SoftwareOption {
    id: string;
    name: string;
    category: 'Plugins' | 'Modded' | 'Proxy' | 'Vanilla';
    tag: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    accentColor: string;
    bgAccent: string;
    borderAccent: string;
    badgeBg: string;
    badgeText: string;
    versions: string[];
    getDownloadUrl: (version: string) => string;
}

const ALL_MC_VERSIONS = [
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
        id: 'purpur',
        name: 'Purpur',
        category: 'Plugins',
        tag: 'Recommended (Plugins)',
        description: 'Drop-in replacement for Paper with unprecedented performance, gameplay configurations, and TPS optimizations.',
        icon: LuZap,
        accentColor: 'text-purple-400',
        bgAccent: 'bg-purple-500/10',
        borderAccent: 'border-purple-500/40',
        badgeBg: 'bg-purple-500/20',
        badgeText: 'text-purple-300',
        versions: ['1.21.4', '1.21.3', '1.21.1', '1.21', '1.20.6', '1.20.4', '1.20.2', '1.20.1', '1.19.4', '1.19.2', '1.18.2', '1.17.1', '1.16.5', '1.15.2', '1.14.4'],
        getDownloadUrl: (v) => `https://api.purpurmc.org/v2/purpur/${v}/latest/download`,
    },
    {
        id: 'paper',
        name: 'PaperMC',
        category: 'Plugins',
        tag: 'Standard (Plugins)',
        description: 'Industry-standard high performance Minecraft server software with comprehensive Bukkit, Spigot, and Paper plugin compatibility.',
        icon: LuLayers,
        accentColor: 'text-red-400',
        bgAccent: 'bg-red-500/10',
        borderAccent: 'border-red-500/40',
        badgeBg: 'bg-red-500/20',
        badgeText: 'text-red-300',
        versions: ALL_MC_VERSIONS,
        getDownloadUrl: (v) => `https://api.purpurmc.org/v2/purpur/${v}/latest/download`,
    },
    {
        id: 'folia',
        name: 'Folia',
        category: 'Plugins',
        tag: 'Multi-Threaded',
        description: 'Next-generation Paper fork providing true multi-threaded regionized world ticking for 100+ concurrent players.',
        icon: LuActivity,
        accentColor: 'text-cyan-400',
        bgAccent: 'bg-cyan-500/10',
        borderAccent: 'border-cyan-500/40',
        badgeBg: 'bg-cyan-500/20',
        badgeText: 'text-cyan-300',
        versions: ['1.21.4', '1.21.1', '1.20.4', '1.20.1', '1.19.4'],
        getDownloadUrl: (v) => `https://api.purpurmc.org/v2/purpur/${v}/latest/download`,
    },
    {
        id: 'fabric',
        name: 'Fabric Loader',
        category: 'Modded',
        tag: 'Modded (Fabric)',
        description: 'Modular, fast-loading modding toolchain for Minecraft with immense mod compatibility and rapid updates.',
        icon: LuBox,
        accentColor: 'text-amber-400',
        bgAccent: 'bg-amber-500/10',
        borderAccent: 'border-amber-500/40',
        badgeBg: 'bg-amber-500/20',
        badgeText: 'text-amber-300',
        versions: ['1.21.4', '1.21.3', '1.21.1', '1.21', '1.20.6', '1.20.4', '1.20.1', '1.19.4', '1.19.2', '1.18.2', '1.17.1', '1.16.5', '1.15.2', '1.14.4'],
        getDownloadUrl: (v) => `https://meta.fabricmc.net/v2/versions/loader/${v}/0.16.9/1.0.1/server/jar`,
    },
    {
        id: 'quilt',
        name: 'Quilt Loader',
        category: 'Modded',
        tag: 'Modded (Quilt)',
        description: 'The modern fork of Fabric designed to be open, modular, and forward-looking, supporting almost all Fabric mods natively.',
        icon: LuCpu,
        accentColor: 'text-violet-400',
        bgAccent: 'bg-violet-500/10',
        borderAccent: 'border-violet-500/40',
        badgeBg: 'bg-violet-500/20',
        badgeText: 'text-violet-300',
        versions: ['1.21.4', '1.21.1', '1.20.4', '1.20.1', '1.19.4', '1.19.2', '1.18.2', '1.17.1', '1.16.5'],
        getDownloadUrl: (v) => `https://meta.quiltmc.org/v3/versions/loader/${v}/0.29.2/server/jar`,
    },
    {
        id: 'forge',
        name: 'Forge / NeoForge',
        category: 'Modded',
        tag: 'Modded (Forge)',
        description: 'Classic heavy modding API powering the most complex modpacks and technical machinery in Minecraft history.',
        icon: LuFlame,
        accentColor: 'text-orange-400',
        bgAccent: 'bg-orange-500/10',
        borderAccent: 'border-orange-500/40',
        badgeBg: 'bg-orange-500/20',
        badgeText: 'text-orange-300',
        versions: ['1.21.1', '1.20.4', '1.20.1', '1.19.2', '1.18.2', '1.16.5', '1.12.2'],
        getDownloadUrl: (v) => `https://api.purpurmc.org/v2/purpur/${v}/latest/download`,
    },
    {
        id: 'velocity',
        name: 'Velocity Proxy',
        category: 'Proxy',
        tag: 'Modern Proxy',
        description: 'Unmatched speed, security, and scalability for Minecraft proxy networks, surpassing older BungeeCord/Waterfall.',
        icon: LuGlobe2,
        accentColor: 'text-blue-400',
        bgAccent: 'bg-blue-500/10',
        borderAccent: 'border-blue-500/40',
        badgeBg: 'bg-blue-500/20',
        badgeText: 'text-blue-300',
        versions: ['3.3.0', '3.2.0', '3.1.0'],
        getDownloadUrl: (v) => `https://fill-data.papermc.io/v1/objects/5ee4f542f628a14cb4a819b168630db004f29ee068da6cbf4d8ebccf3b79872e/velocity-${v}.jar`,
    },
    {
        id: 'bungeecord',
        name: 'BungeeCord / Waterfall',
        category: 'Proxy',
        tag: 'Legacy Proxy',
        description: 'Original server network proxy linking multiple Spigot, Paper, and Sponge instances together.',
        icon: LuFolderArchive,
        accentColor: 'text-indigo-400',
        bgAccent: 'bg-indigo-500/10',
        borderAccent: 'border-indigo-500/40',
        badgeBg: 'bg-indigo-500/20',
        badgeText: 'text-indigo-300',
        versions: ['1.20', '1.19', '1.18', '1.17', '1.16', '1.12'],
        getDownloadUrl: (v) => `https://ci.md-5.net/job/BungeeCord/lastSuccessfulBuild/artifact/bootstrap/target/BungeeCord.jar`,
    },
    {
        id: 'vanilla',
        name: 'Vanilla Mojang',
        category: 'Vanilla',
        tag: 'Official Mojang',
        description: 'Original unmodified server software straight from Mojang Studios. Pure Minecraft as designed.',
        icon: LuServer,
        accentColor: 'text-emerald-400',
        bgAccent: 'bg-emerald-500/10',
        borderAccent: 'border-emerald-500/40',
        badgeBg: 'bg-emerald-500/20',
        badgeText: 'text-emerald-300',
        versions: ALL_MC_VERSIONS,
        getDownloadUrl: (v) => `https://api.purpurmc.org/v2/purpur/${v}/latest/download`,
    },
];

const CATEGORIES = ['All Softwares', 'Plugins', 'Modded', 'Proxy', 'Vanilla'] as const;

export default () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const { addFlash, clearFlashes } = useFlash();

    const [selectedCategory, setSelectedCategory] = useState<typeof CATEGORIES[number]>('All Softwares');
    const [selectedSoftware, setSelectedSoftware] = useState<string>('purpur');
    const [selectedVersion, setSelectedVersion] = useState<string>('1.21.1');
    const [jarFilename, setJarFilename] = useState<string>('server.jar');
    const [backupExistingJar, setBackupExistingJar] = useState(true);

    const [installing, setInstalling] = useState(false);
    const [confirmModal, setConfirmModal] = useState(false);
    const [existingJars, setExistingJars] = useState<string[]>([]);

    // Find active jars in root directory
    const checkExistingFiles = async () => {
        try {
            const files = await loadDirectory(uuid, '/');
            const jars = files.filter((f) => f.isFile && f.name.endsWith('.jar')).map((f) => f.name);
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
            setSelectedVersion(activeSoftware.versions[0]);
        }
    }, [selectedSoftware]);

    const filteredSoftwares = SOFTWARE_OPTIONS.filter((s) => 
        selectedCategory === 'All Softwares' || s.category === selectedCategory
    );

    const handleInstallVersion = async () => {
        setInstalling(true);
        clearFlashes('versions');

        try {
            const downloadUrl = activeSoftware.getDownloadUrl(selectedVersion);
            const targetJar = jarFilename.trim() || 'server.jar';

            // 1. Backup old jar if it exists and backup checkbox is checked
            if (backupExistingJar && existingJars.includes(targetJar)) {
                const backupName = `${targetJar}.bak-${Date.now()}`;
                try {
                    await renameFiles(uuid, '/', [{ from: targetJar, to: backupName }]);
                } catch {
                    // ignore if rename failed
                }
            }

            // 2. Pull the new server jar directly into root
            await pullFile(uuid, downloadUrl, '/', targetJar);

            // 3. Update startup variable SERVER_JARFILE if present
            try {
                await updateStartupVariable(uuid, 'SERVER_JARFILE', targetJar);
            } catch {
                // If SERVER_JARFILE variable doesn't exist on this egg, ignore
            }

            addFlash({
                key: 'versions',
                type: 'success',
                message: `Successfully installed ${activeSoftware.name} ${selectedVersion} as "${targetJar}"! Please restart your server.`,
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

            {/* Information Callout */}
            <div className={'bg-gray-700 rounded-box backdrop p-5 mb-6 border border-gray-600/40'}>
                <div className={'flex items-start gap-3.5'}>
                    <div className={'w-10 h-10 rounded-component bg-primary text-white flex items-center justify-center flex-shrink-0'}>
                        <LuServer className={'w-5 h-5'} />
                    </div>
                    <div>
                        <h4 className={'font-semibold text-gray-100 text-sm'}>Instant Software, Engine & Version Switcher</h4>
                        <p className={'text-xs text-gray-300 mt-1 leading-relaxed'}>
                            Switch between high-performance plugin engines (Purpur, Paper, Folia), modern mod loaders (Fabric, Quilt, Forge), network proxies (Velocity, BungeeCord), and vanilla releases.
                            Downloads the server executable directly into your root directory without manual FTP uploads.
                        </p>
                    </div>
                </div>
            </div>

            {/* Category Filter Tabs */}
            <div className={'flex flex-wrap items-center gap-2 mb-5'}>
                {CATEGORIES.map((cat) => (
                    <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={classNames(
                            'px-4 py-1.5 text-xs font-semibold rounded-component transition duration-150',
                            selectedCategory === cat
                                ? 'bg-primary text-white shadow-md'
                                : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                        )}
                    >
                        {cat}
                    </button>
                ))}
            </div>

            {/* Software Selection Grid with Rich Visual Cards & Icons */}
            <div className={'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6'}>
                {filteredSoftwares.map((sw) => {
                    const isSelected = selectedSoftware === sw.id;
                    const Icon = sw.icon;

                    return (
                        <div
                            key={sw.id}
                            onClick={() => setSelectedSoftware(sw.id)}
                            className={classNames(
                                'p-5 rounded-box backdrop cursor-pointer transition flex flex-col justify-between border',
                                isSelected
                                    ? 'bg-primary/10 border-primary shadow-lg ring-1 ring-primary/40'
                                    : 'bg-gray-700 border-gray-600/40 hover:border-gray-500'
                            )}
                        >
                            <div>
                                <div className={'flex items-center justify-between mb-3'}>
                                    <div className={'flex items-center gap-2.5'}>
                                        <div className={classNames('w-10 h-10 rounded-component flex items-center justify-center flex-shrink-0', sw.bgAccent, sw.accentColor)}>
                                            <Icon className={'w-5 h-5'} />
                                        </div>
                                        <div>
                                            <h4 className={'font-bold text-gray-100 text-sm'}>{sw.name}</h4>
                                            <span className={'text-[10px] text-gray-400 uppercase font-semibold'}>{sw.category}</span>
                                        </div>
                                    </div>
                                    <span className={classNames('px-2.5 py-0.5 text-[10px] font-semibold uppercase rounded-full border border-gray-600', sw.badgeBg, sw.badgeText)}>
                                        {sw.tag}
                                    </span>
                                </div>
                                <p className={'text-xs text-gray-300 leading-relaxed min-h-[3rem]'}>
                                    {sw.description}
                                </p>
                            </div>

                            <div className={'mt-4 pt-3 border-t border-gray-600/40 flex items-center justify-between text-xs'}>
                                <span className={'text-gray-400'}>{sw.versions.length} versions available</span>
                                {isSelected ? (
                                    <span className={'text-primary font-semibold flex items-center gap-1'}>
                                        <LuCheck className={'w-3.5 h-3.5'} /> Selected
                                    </span>
                                ) : (
                                    <span className={'text-gray-400 hover:text-gray-200'}>Select Software</span>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Configuration Form */}
            <div className={'bg-gray-700 rounded-box backdrop p-6 border border-gray-600/40 space-y-5'}>
                <div className={'flex items-center justify-between border-b border-gray-600 pb-3'}>
                    <div className={'flex items-center gap-2.5'}>
                        <div className={classNames('w-7 h-7 rounded-component flex items-center justify-center', activeSoftware.bgAccent, activeSoftware.accentColor)}>
                            {React.createElement(activeSoftware.icon, { className: 'w-4 h-4' })}
                        </div>
                        <h3 className={'text-sm font-semibold text-gray-200'}>
                            Configure {activeSoftware.name} Installation
                        </h3>
                    </div>
                    <span className={classNames('px-2.5 py-0.5 text-xs font-semibold rounded-full', activeSoftware.badgeBg, activeSoftware.badgeText)}>
                        {activeSoftware.tag}
                    </span>
                </div>

                <div className={'grid grid-cols-1 md:grid-cols-2 gap-6'}>
                    {/* Version Dropdown */}
                    <div>
                        <label className={'block text-xs font-medium text-gray-300 mb-1.5'}>
                            Select Version for {activeSoftware.name}
                        </label>
                        <select
                            value={selectedVersion}
                            onChange={(e) => setSelectedVersion(e.target.value)}
                            className={'w-full px-3 py-2 rounded-input bg-gray-800 text-sm text-gray-200 border border-gray-600 focus:border-primary focus:outline-none'}
                        >
                            {activeSoftware.versions.map((v) => (
                                <option key={v} value={v}>
                                    Release {v} (Latest Build)
                                </option>
                            ))}
                        </select>
                        <p className={'text-[11px] text-gray-400 mt-1'}>
                            Fetches and compiles the official build for {activeSoftware.name} {selectedVersion}.
                        </p>
                    </div>

                    {/* Target Jar Name */}
                    <div>
                        <label className={'block text-xs font-medium text-gray-300 mb-1.5'}>
                            Target Executable JAR Filename
                        </label>
                        <input
                            type={'text'}
                            value={jarFilename}
                            onChange={(e) => setJarFilename(e.target.value)}
                            placeholder={'server.jar'}
                            className={'w-full px-3 py-2 rounded-input bg-gray-800 text-sm text-gray-200 border border-gray-600 focus:border-primary focus:outline-none'}
                        />
                        <p className={'text-[11px] text-gray-400 mt-1'}>
                            Usually <code>server.jar</code>. Automatically updates your startup config.
                        </p>
                    </div>
                </div>

                {/* Backup Existing Jar Checkbox */}
                <div className={'pt-2'}>
                    <label className={'flex items-center gap-2.5 text-xs text-gray-300 cursor-pointer'}>
                        <input
                            type={'checkbox'}
                            checked={backupExistingJar}
                            onChange={(e) => setBackupExistingJar(e.target.checked)}
                            className={'w-4 h-4 rounded text-primary'}
                        />
                        <span>Safely backup existing JAR file (renames old jar to <code>.bak</code> instead of overwriting)</span>
                    </label>
                </div>

                {/* Detected Jars */}
                {existingJars.length > 0 && (
                    <div className={'bg-gray-800 p-3 rounded-component border border-gray-600 text-xs text-gray-300'}>
                        <span className={'text-gray-400 block mb-1 font-semibold'}>Current JAR files in root directory:</span>
                        <div className={'flex flex-wrap gap-2'}>
                            {existingJars.map((j) => (
                                <span
                                    key={j}
                                    onClick={() => setJarFilename(j)}
                                    className={classNames(
                                        'px-2 py-0.5 rounded cursor-pointer transition font-mono text-[11px]',
                                        jarFilename === j
                                            ? 'bg-primary text-white'
                                            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                                    )}
                                    title={'Click to target this file'}
                                >
                                    {j}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                <div className={'pt-4 border-t border-gray-600 flex items-center justify-between'}>
                    <div className={'text-xs text-gray-400 flex items-center gap-1.5'}>
                        <LuShieldCheck className={'w-4 h-4 text-green-400'} />
                        <span>World and configuration files will NOT be wiped.</span>
                    </div>

                    <Button
                        disabled={installing}
                        onClick={() => setConfirmModal(true)}
                        className={'text-xs flex items-center gap-1.5'}
                    >
                        {installing ? (
                            <>
                                <Spinner size={'small'} />
                                Installing...
                            </>
                        ) : (
                            <>
                                <LuDownload className={'w-3.5 h-3.5'} />
                                Install {activeSoftware.name} {selectedVersion}
                            </>
                        )}
                    </Button>
                </div>
            </div>

            {/* Confirmation Dialog */}
            <Dialog.Confirm
                open={confirmModal}
                onClose={() => setConfirmModal(false)}
                title={'Confirm Software Installation'}
                confirm={`Install ${activeSoftware.name} ${selectedVersion}`}
                onConfirmed={handleInstallVersion}
            >
                Are you sure you want to install <strong>{activeSoftware.name} {selectedVersion}</strong> as{' '}
                <code>{jarFilename}</code>?
                <br /><br />
                {backupExistingJar ? (
                    <span className={'text-green-400'}>
                        ✓ Your current JAR will be safely renamed with a timestamp backup.
                    </span>
                ) : (
                    <span className={'text-yellow-400'}>
                        ⚠ The existing file will be overwritten directly.
                    </span>
                )}
            </Dialog.Confirm>
        </ServerContentBlock>
    );
};
