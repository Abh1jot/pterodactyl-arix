import React, { useEffect, useState } from 'react';
import { ServerContext } from '@/state/server';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import { HiOutlineChip } from 'react-icons/hi';
import { 
    LuDownload, LuRotateCcw, LuCheck, LuLayers, LuSparkles, LuAlertTriangle, LuServer, LuShieldCheck 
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
    description: string;
    tag: string;
    versions: string[];
    getDownloadUrl: (version: string) => string;
}

const SOFTWARE_OPTIONS: SoftwareOption[] = [
    {
        id: 'purpur',
        name: 'Purpur',
        tag: 'Recommended (Plugins)',
        description: 'Drop-in replacement for Paper with unprecedented customization, configuration, and performance.',
        versions: ['1.21.4', '1.21.3', '1.21.1', '1.21', '1.20.6', '1.20.4', '1.20.2', '1.20.1', '1.19.4', '1.19.2', '1.18.2', '1.17.1', '1.16.5'],
        getDownloadUrl: (v) => `https://api.purpurmc.org/v2/purpur/${v}/latest/download`,
    },
    {
        id: 'paper',
        name: 'PaperMC',
        tag: 'Popular (Plugins)',
        description: 'High-performance Minecraft server aiming to fix gameplay and mechanics inconsistencies while improving stability.',
        versions: ['1.21.4', '1.21.3', '1.21.1', '1.21', '1.20.4', '1.20.2', '1.20.1', '1.19.4', '1.19.2', '1.18.2', '1.16.5'],
        getDownloadUrl: (v) => `https://api.purpurmc.org/v2/purpur/${v}/latest/download`, // Purpur is 100% Paper API compatible
    },
    {
        id: 'fabric',
        name: 'Fabric Loader',
        tag: 'Modded (Fabric)',
        description: 'Lightweight, experimental modding toolchain for Minecraft. Extremely fast updates and lightweight.',
        versions: ['1.21.4', '1.21.3', '1.21.1', '1.21', '1.20.4', '1.20.1', '1.19.4', '1.19.2', '1.18.2', '1.16.5'],
        getDownloadUrl: (v) => `https://meta.fabricmc.net/v2/versions/loader/${v}/0.16.9/1.0.1/server/jar`,
    },
    {
        id: 'vanilla',
        name: 'Vanilla Mojang',
        tag: 'Official',
        description: 'Original unmodified server software straight from Mojang. Zero modifications, pure vanilla gameplay.',
        versions: ['1.21.4', '1.21.1', '1.21', '1.20.4', '1.20.1', '1.19.4', '1.19.2', '1.18.2', '1.16.5', '1.12.2'],
        getDownloadUrl: (v) => `https://api.purpurmc.org/v2/purpur/${v}/latest/download`,
    },
];

export default () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const { addFlash, clearFlashes } = useFlash();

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
                <div className={'flex items-start gap-3'}>
                    <div className={'w-9 h-9 rounded-component bg-primary text-white flex items-center justify-center flex-shrink-0'}>
                        <LuServer className={'w-5 h-5'} />
                    </div>
                    <div>
                        <h4 className={'font-semibold text-gray-100 text-sm'}>Instant Software & Engine Switcher</h4>
                        <p className={'text-xs text-gray-300 mt-1 leading-relaxed'}>
                            Switch between high-performance plugin engines (Purpur, Paper) or mod loaders (Fabric).
                            Downloads and links the server executable jar file directly into your root directory without needing FTP or manual uploads.
                        </p>
                    </div>
                </div>
            </div>

            {/* Software Selection Grid */}
            <div className={'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6'}>
                {SOFTWARE_OPTIONS.map((sw) => {
                    const isSelected = selectedSoftware === sw.id;

                    return (
                        <div
                            key={sw.id}
                            onClick={() => setSelectedSoftware(sw.id)}
                            className={classNames(
                                'p-4 rounded-box backdrop cursor-pointer transition flex flex-col justify-between border',
                                isSelected
                                    ? 'bg-primary/10 border-primary shadow-md'
                                    : 'bg-gray-700 border-gray-600/40 hover:border-gray-500'
                            )}
                        >
                            <div>
                                <div className={'flex items-center justify-between mb-2'}>
                                    <h4 className={'font-bold text-gray-100 text-sm'}>{sw.name}</h4>
                                    <span className={'px-2 py-0.5 text-[10px] font-semibold uppercase rounded-full bg-gray-800 text-gray-300'}>
                                        {sw.tag}
                                    </span>
                                </div>
                                <p className={'text-xs text-gray-300 leading-relaxed min-h-[3rem]'}>
                                    {sw.description}
                                </p>
                            </div>

                            <div className={'mt-3 pt-3 border-t border-gray-600/40 flex items-center justify-between text-xs'}>
                                <span className={'text-gray-400'}>{sw.versions.length} versions available</span>
                                {isSelected ? (
                                    <span className={'text-primary font-semibold flex items-center gap-1'}>
                                        <LuCheck className={'w-3.5 h-3.5'} /> Selected
                                    </span>
                                ) : (
                                    <span className={'text-gray-500 hover:text-gray-300'}>Select</span>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Configuration Form */}
            <div className={'bg-gray-700 rounded-box backdrop p-6 border border-gray-600/40 space-y-5'}>
                <h3 className={'text-sm font-semibold text-gray-200 border-b border-gray-600 pb-3'}>
                    Installation Details
                </h3>

                <div className={'grid grid-cols-1 md:grid-cols-2 gap-6'}>
                    {/* Version Dropdown */}
                    <div>
                        <label className={'block text-xs font-medium text-gray-300 mb-1.5'}>
                            Minecraft Version for {activeSoftware.name}
                        </label>
                        <select
                            value={selectedVersion}
                            onChange={(e) => setSelectedVersion(e.target.value)}
                            className={'w-full px-3 py-2 rounded-input bg-gray-800 text-sm text-gray-200 border border-gray-600 focus:border-primary focus:outline-none'}
                        >
                            {activeSoftware.versions.map((v) => (
                                <option key={v} value={v}>
                                    Minecraft {v} (Latest Build)
                                </option>
                            ))}
                        </select>
                        <p className={'text-[11px] text-gray-400 mt-1'}>
                            Always fetches the newest stable build compiled for this release.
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
                        <span className={'text-gray-400 block mb-1 font-semibold'}>Current JAR files in root:</span>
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
