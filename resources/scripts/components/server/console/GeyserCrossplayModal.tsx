import React, { useEffect, useState, useMemo } from 'react';
import { ServerContext } from '@/state/server';
import Modal from '@/components/elements/Modal';
import { Button } from '@/components/elements/button/index';
import Spinner from '@/components/elements/Spinner';
import pullFile from '@/api/server/files/pullFile';
import loadDirectory from '@/api/server/files/loadDirectory';
import createDirectory from '@/api/server/files/createDirectory';
import saveFileContents from '@/api/server/files/saveFileContents';
import getFileContents from '@/api/server/files/getFileContents';
import deleteFiles from '@/api/server/files/deleteFiles';
import { GeyserLogo } from '@/components/server/versions/SoftwareLogos';
import { 
    LuCheck, 
    LuRefreshCw, 
    LuTrash2, 
    LuSparkles, 
    LuLayers, 
    LuAlertTriangle,
    LuGlobe,
    LuShieldCheck,
    LuPower
} from 'react-icons/lu';
import { useServerSoftwareDetector } from '@/plugins/useServerSoftwareDetector';

export interface GeyserCrossplayModalProps {
    visible: boolean;
    onDismissed: () => void;
}

export interface PlatformProfile {
    platform: 'spigot' | 'velocity' | 'bungee' | 'fabric' | 'neoforge' | 'unsupported' | 'bedrock';
    platformName: string;
    directory: string;
    geyserJar: string;
    geyserUrl: string;
    floodgateJar?: string;
    floodgateUrl?: string;
    configDir: string;
    configPath: string;
    supportsCrossplay: boolean;
    reason?: string;
}

export const GeyserCrossplayModal: React.FC<GeyserCrossplayModalProps> = ({ visible, onDismissed }) => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const eggName = ServerContext.useStoreState((state) => state.server.data?.eggName || '');
    const allocations = ServerContext.useStoreState((state) => state.server.data?.allocations || []);
    const instance = ServerContext.useStoreState((state) => state.socket.instance);
    const serverStatus = ServerContext.useStoreState((state) => state.status.value);
    const softwareCap = useServerSoftwareDetector();

    const [scanning, setScanning] = useState<boolean>(true);
    const [isInstalled, setIsInstalled] = useState<boolean>(false);
    const [geyserFound, setGeyserFound] = useState<string | null>(null);
    const [floodgateFound, setFloodgateFound] = useState<string | null>(null);
    const [status, setStatus] = useState<'idle' | 'installing' | 'success' | 'error' | 'uninstalling'>('idle');
    const [stepMessage, setStepMessage] = useState<string>('');
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [showRestartPrompt, setShowRestartPrompt] = useState<boolean>(false);

    // Primary allocation details
    const primaryAllocation = useMemo(() => {
        return allocations.find((a) => a.isDefault) || allocations[0];
    }, [allocations]);

    const bedrockAddress = primaryAllocation?.alias || primaryAllocation?.ip || 'Server IP';
    const bedrockPort = primaryAllocation?.port || 25565;

    // Resolve platform profile
    const profile = useMemo((): PlatformProfile => {
        const lowerEgg = eggName.toLowerCase();

        if (softwareCap.isBedrock || lowerEgg.includes('bedrock')) {
            return {
                platform: 'bedrock',
                platformName: 'Bedrock Dedicated Server',
                directory: '/',
                geyserJar: '',
                geyserUrl: '',
                configDir: '',
                configPath: '',
                supportsCrossplay: false,
                reason: 'This server is already running native Minecraft Bedrock Edition.',
            };
        }

        if (lowerEgg.includes('velocity') || softwareCap.softwareName.toLowerCase().includes('velocity')) {
            return {
                platform: 'velocity',
                platformName: 'Velocity Proxy',
                directory: '/plugins',
                geyserJar: 'Geyser-Velocity.jar',
                geyserUrl: 'https://download.geysermc.org/v2/projects/geyser/versions/latest/builds/latest/downloads/velocity',
                floodgateJar: 'floodgate-velocity.jar',
                floodgateUrl: 'https://download.geysermc.org/v2/projects/floodgate/versions/latest/builds/latest/downloads/velocity',
                configDir: '/plugins/Geyser-Velocity',
                configPath: '/plugins/Geyser-Velocity/config.yml',
                supportsCrossplay: true,
            };
        }

        if (lowerEgg.includes('bungee') || lowerEgg.includes('waterfall') || softwareCap.softwareName.toLowerCase().includes('proxy')) {
            return {
                platform: 'bungee',
                platformName: 'BungeeCord / Waterfall',
                directory: '/plugins',
                geyserJar: 'Geyser-BungeeCord.jar',
                geyserUrl: 'https://download.geysermc.org/v2/projects/geyser/versions/latest/builds/latest/downloads/bungeecord',
                floodgateJar: 'floodgate-bungee.jar',
                floodgateUrl: 'https://download.geysermc.org/v2/projects/floodgate/versions/latest/builds/latest/downloads/bungee',
                configDir: '/plugins/Geyser-BungeeCord',
                configPath: '/plugins/Geyser-BungeeCord/config.yml',
                supportsCrossplay: true,
            };
        }

        if (lowerEgg.includes('fabric') || lowerEgg.includes('quilt') || softwareCap.softwareName.toLowerCase().includes('fabric')) {
            return {
                platform: 'fabric',
                platformName: 'Fabric Loader',
                directory: '/mods',
                geyserJar: 'Geyser-Fabric.jar',
                geyserUrl: 'https://download.geysermc.org/v2/projects/geyser/versions/latest/builds/latest/downloads/fabric',
                floodgateJar: 'floodgate-fabric.jar',
                floodgateUrl: 'https://cdn.modrinth.com/data/bWrNNfkb/versions/BtLfDqqR/floodgate-fabric-2.2.0-SNAPSHOT%2Bbuild.12.jar',
                configDir: '/config/Geyser-Fabric',
                configPath: '/config/Geyser-Fabric/config.yml',
                supportsCrossplay: true,
            };
        }

        if (lowerEgg.includes('neoforge') || softwareCap.softwareName.toLowerCase().includes('neoforge')) {
            return {
                platform: 'neoforge',
                platformName: 'NeoForge Loader',
                directory: '/mods',
                geyserJar: 'Geyser-NeoForge.jar',
                geyserUrl: 'https://download.geysermc.org/v2/projects/geyser/versions/latest/builds/latest/downloads/neoforge',
                configDir: '/config/Geyser-NeoForge',
                configPath: '/config/Geyser-NeoForge/config.yml',
                supportsCrossplay: true,
            };
        }

        if (
            softwareCap.supportsPlugins ||
            lowerEgg.includes('paper') ||
            lowerEgg.includes('purpur') ||
            lowerEgg.includes('spigot') ||
            lowerEgg.includes('sponge')
        ) {
            return {
                platform: 'spigot',
                platformName: 'Paper / Purpur / Spigot',
                directory: '/plugins',
                geyserJar: 'Geyser-Spigot.jar',
                geyserUrl: 'https://download.geysermc.org/v2/projects/geyser/versions/latest/builds/latest/downloads/spigot',
                floodgateJar: 'floodgate-spigot.jar',
                floodgateUrl: 'https://download.geysermc.org/v2/projects/floodgate/versions/latest/builds/latest/downloads/spigot',
                configDir: '/plugins/Geyser-Spigot',
                configPath: '/plugins/Geyser-Spigot/config.yml',
                supportsCrossplay: true,
            };
        }

        // Vanilla or Unsupported
        return {
            platform: 'unsupported',
            platformName: 'Vanilla Minecraft',
            directory: '/plugins',
            geyserJar: '',
            geyserUrl: '',
            configDir: '',
            configPath: '',
            supportsCrossplay: false,
            reason: 'Vanilla Minecraft does not support plugins or mods. Please switch to Paper or Purpur in the Version Changer to enable Crossplay.',
        };
    }, [eggName, softwareCap]);

    // Check directory on modal open
    const scanForGeyser = async () => {
        if (!profile.supportsCrossplay) {
            setScanning(false);
            return;
        }

        setScanning(true);
        try {
            const files = await loadDirectory(uuid, profile.directory);
            const foundGeyser = files.find(f => f.name.toLowerCase().includes('geyser') && f.name.endsWith('.jar'));
            const foundFloodgate = files.find(f => f.name.toLowerCase().includes('floodgate') && f.name.endsWith('.jar'));

            if (foundGeyser) {
                setIsInstalled(true);
                setGeyserFound(foundGeyser.name);
                setFloodgateFound(foundFloodgate ? foundFloodgate.name : null);
            } else {
                setIsInstalled(false);
                setGeyserFound(null);
                setFloodgateFound(null);
            }
        } catch {
            setIsInstalled(false);
            setGeyserFound(null);
            setFloodgateFound(null);
        } finally {
            setScanning(false);
        }
    };

    useEffect(() => {
        if (visible) {
            setStatus('idle');
            setErrorMessage(null);
            setShowRestartPrompt(false);
            scanForGeyser();
        }
    }, [visible, profile]);

    // 1-Click Installation
    const handleInstall = async () => {
        if (!profile.supportsCrossplay) return;

        setStatus('installing');
        setErrorMessage(null);

        try {
            // 1. Ensure target directory exists (e.g. /plugins or /mods)
            setStepMessage(`Preparing ${profile.directory} directory...`);
            await createDirectory(uuid, '/', profile.directory.replace('/', '')).catch(() => {});

            // 2. Download Geyser Jar
            setStepMessage(`Downloading GeyserMC (${profile.geyserJar})...`);
            await pullFile(uuid, profile.geyserUrl, profile.directory, profile.geyserJar, true);

            // 3. Download Floodgate Jar if available
            if (profile.floodgateUrl && profile.floodgateJar) {
                setStepMessage(`Downloading Floodgate (${profile.floodgateJar})...`);
                await pullFile(uuid, profile.floodgateUrl, profile.directory, profile.floodgateJar, true);
            }

            // 4. Configure config.yml for seamless port cloning & Floodgate authentication
            setStepMessage('Configuring port cloning & Floodgate authentication...');
            const configParentDir = profile.configDir.substring(0, profile.configDir.lastIndexOf('/')) || '/';
            const configFolderName = profile.configDir.split('/').pop() || 'Geyser-Spigot';
            await createDirectory(uuid, configParentDir, configFolderName).catch(() => {});

            try {
                const existingConfig = await getFileContents(uuid, profile.configPath);
                let updatedConfig = existingConfig;

                // Configure clone-remote-port: true
                if (updatedConfig.includes('clone-remote-port:')) {
                    updatedConfig = updatedConfig.replace(/clone-remote-port:\s*(false|true)/i, 'clone-remote-port: true');
                } else if (updatedConfig.includes('bedrock:')) {
                    updatedConfig = updatedConfig.replace(/bedrock:/, "bedrock:\n  clone-remote-port: true");
                }

                // Configure auth-type: floodgate
                if (updatedConfig.includes('auth-type:')) {
                    updatedConfig = updatedConfig.replace(/auth-type:\s*["']?\w+["']?/i, 'auth-type: floodgate');
                } else if (updatedConfig.includes('remote:')) {
                    updatedConfig = updatedConfig.replace(/remote:/, "remote:\n  auth-type: floodgate");
                }

                await saveFileContents(uuid, profile.configPath, updatedConfig);
            } catch {
                // Config doesn't exist yet; write initial starter config
                const starterConfig = `# Generated by Azion Bedrock Crossplay
bedrock:
  address: 0.0.0.0
  port: 19132
  clone-remote-port: true
remote:
  address: auto
  auth-type: floodgate
`;
                await saveFileContents(uuid, profile.configPath, starterConfig);
            }

            setStepMessage('Crossplay configured successfully!');
            setStatus('success');
            setIsInstalled(true);
            setGeyserFound(profile.geyserJar);
            if (profile.floodgateJar) setFloodgateFound(profile.floodgateJar);
            setShowRestartPrompt(true);
        } catch (err: any) {
            console.error('Geyser install error:', err);
            setStatus('error');
            setErrorMessage(err?.response?.data?.message || err?.message || 'Failed to install GeyserMC. Please check server disk space and permissions.');
        }
    };

    // Uninstall
    const handleUninstall = async () => {
        setStatus('uninstalling');
        setErrorMessage(null);

        try {
            setStepMessage('Removing Geyser and Floodgate files...');
            const filesToRemove: string[] = [];
            if (geyserFound) filesToRemove.push(geyserFound);
            if (floodgateFound) filesToRemove.push(floodgateFound);

            if (filesToRemove.length > 0) {
                await deleteFiles(uuid, profile.directory, filesToRemove);
            }

            setIsInstalled(false);
            setGeyserFound(null);
            setFloodgateFound(null);
            setStatus('idle');
            setShowRestartPrompt(true);
        } catch (err: any) {
            console.error('Geyser uninstall error:', err);
            setStatus('error');
            setErrorMessage(err?.response?.data?.message || err?.message || 'Failed to remove files.');
        }
    };

    // 1-Click Server Restart
    const handleRestart = () => {
        if (instance) {
            instance.send('set state', serverStatus === 'offline' ? 'start' : 'restart');
            setShowRestartPrompt(false);
            onDismissed();
        }
    };

    return (
        <Modal visible={visible} onDismissed={onDismissed} dismissable={status !== 'installing' && status !== 'uninstalling'}>
            <div className={'bg-gray-700 backdrop p-6 rounded-box text-white max-w-2xl mx-auto shadow-2xl border border-gray-600/40'}>
                {/* Header */}
                <div className={'flex items-start justify-between gap-4 pb-4 border-b border-gray-600/40'}>
                    <div className={'flex items-center gap-3.5'}>
                        <div className={'w-12 h-12 rounded-xl bg-gradient-to-tr from-sky-500/20 to-emerald-500/20 border border-sky-500/30 flex items-center justify-center shadow-inner'}>
                            <GeyserLogo className={'w-9 h-9'} />
                        </div>
                        <div>
                            <div className={'flex items-center gap-2'}>
                                <h3 className={'text-lg font-bold text-gray-50 tracking-tight'}>Bedrock Crossplay Setup</h3>
                                <span className={'px-2 py-0.5 rounded text-[10px] font-semibold tracking-wide uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'}>
                                    GeyserMC
                                </span>
                            </div>
                            <p className={'text-xs text-gray-300 mt-0.5'}>
                                Allow players on mobile, console, and Windows 10/11 to join your Java server.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Content Body */}
                <div className={'py-4 space-y-4'}>
                    {/* Platform detection card */}
                    <div className={'bg-gray-800/80 rounded-xl p-3.5 border border-gray-700/60 flex items-center justify-between text-xs'}>
                        <div className={'flex items-center gap-2.5'}>
                            <LuLayers className={'w-4 h-4 text-sky-400'} />
                            <span className={'text-gray-300'}>Detected Platform:</span>
                            <span className={'font-semibold text-gray-100'}>{profile.platformName}</span>
                        </div>
                        <div>
                            {scanning ? (
                                <span className={'text-gray-400 flex items-center gap-1.5'}>
                                    <Spinner size={'small'} /> Checking files...
                                </span>
                            ) : isInstalled ? (
                                <span className={'flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-medium border border-emerald-500/20'}>
                                    <span className={'w-2 h-2 rounded-full bg-emerald-400 animate-pulse'} />
                                    Installed & Active
                                </span>
                            ) : profile.supportsCrossplay ? (
                                <span className={'text-gray-400'}>Ready to Enable</span>
                            ) : (
                                <span className={'text-amber-400 flex items-center gap-1'}>
                                    <LuAlertTriangle className={'w-3.5 h-3.5'} /> Not Supported
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Unsupported reason */}
                    {!profile.supportsCrossplay && (
                        <div className={'bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 text-xs text-amber-200 flex items-start gap-3'}>
                            <LuAlertTriangle className={'w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5'} />
                            <div>
                                <p className={'font-semibold text-amber-300'}>Crossplay Loader Required</p>
                                <p className={'mt-1 leading-relaxed'}>{profile.reason}</p>
                            </div>
                        </div>
                    )}

                    {/* Progress indicator */}
                    {(status === 'installing' || status === 'uninstalling') && (
                        <div className={'bg-gray-800/90 rounded-xl p-4 border border-sky-500/30 flex items-center gap-3'}>
                            <Spinner size={'small'} />
                            <span className={'text-xs text-sky-300 font-medium'}>{stepMessage}</span>
                        </div>
                    )}

                    {/* Error message */}
                    {status === 'error' && errorMessage && (
                        <div className={'bg-rose-500/10 border border-rose-500/20 rounded-xl p-3.5 text-xs text-rose-300 flex items-start gap-2.5'}>
                            <LuAlertTriangle className={'w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5'} />
                            <span>{errorMessage}</span>
                        </div>
                    )}

                    {/* Restart prompt alert */}
                    {showRestartPrompt && (
                        <div className={'bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 flex items-center justify-between gap-4'}>
                            <div className={'text-xs text-emerald-200'}>
                                <p className={'font-bold text-emerald-300 flex items-center gap-1.5'}>
                                    <LuSparkles className={'w-4 h-4 text-emerald-400'} /> Restart Required
                                </p>
                                <p className={'mt-0.5 text-gray-300'}>Restart your server to activate Bedrock crossplay connections.</p>
                            </div>
                            <Button.Success size={'small'} onClick={handleRestart} className={'flex items-center gap-1.5 whitespace-nowrap'}>
                                <LuPower className={'w-3.5 h-3.5'} /> Restart Now
                            </Button.Success>
                        </div>
                    )}

                    {/* When Crossplay is Active: Show connection details */}
                    {isInstalled && profile.supportsCrossplay && (
                        <div className={'space-y-3'}>
                            <div className={'bg-gradient-to-r from-gray-800 to-gray-800/60 rounded-xl p-4 border border-emerald-500/30 space-y-3'}>
                                <div className={'flex items-center justify-between'}>
                                    <span className={'text-xs font-semibold text-emerald-400 flex items-center gap-1.5'}>
                                        <LuGlobe className={'w-4 h-4'} /> Bedrock Connection Info
                                    </span>
                                    <span className={'text-[11px] text-gray-400'}>Uses UDP Port Cloning</span>
                                </div>
                                <div className={'grid sm:grid-cols-2 gap-3 text-xs'}>
                                    <div className={'bg-gray-900/60 p-2.5 rounded-lg border border-gray-700/50'}>
                                        <span className={'text-gray-400 block text-[10px] uppercase font-bold tracking-wider'}>Bedrock Server Address</span>
                                        <span className={'text-sm font-mono text-gray-100 select-all font-semibold'}>{bedrockAddress}</span>
                                    </div>
                                    <div className={'bg-gray-900/60 p-2.5 rounded-lg border border-gray-700/50'}>
                                        <span className={'text-gray-400 block text-[10px] uppercase font-bold tracking-wider'}>Bedrock Port</span>
                                        <span className={'text-sm font-mono text-emerald-400 select-all font-semibold'}>{bedrockPort}</span>
                                    </div>
                                </div>
                                <p className={'text-[11px] text-gray-300 leading-relaxed'}>
                                    Bedrock players enter the address and port above in Minecraft (iOS, Android, Xbox, PlayStation, Switch, Windows 10/11) to join directly!
                                </p>
                            </div>

                            {/* Installed components checklist */}
                            <div className={'grid sm:grid-cols-2 gap-2.5 text-xs'}>
                                <div className={'bg-gray-800/60 p-3 rounded-lg border border-gray-700/40 flex items-center gap-2.5'}>
                                    <LuCheck className={'w-4 h-4 text-emerald-400 flex-shrink-0'} />
                                    <div>
                                        <span className={'font-medium text-gray-200 block'}>{geyserFound || profile.geyserJar}</span>
                                        <span className={'text-[10px] text-gray-400'}>Protocol Translator</span>
                                    </div>
                                </div>
                                <div className={'bg-gray-800/60 p-3 rounded-lg border border-gray-700/40 flex items-center gap-2.5'}>
                                    <LuShieldCheck className={'w-4 h-4 text-sky-400 flex-shrink-0'} />
                                    <div>
                                        <span className={'font-medium text-gray-200 block'}>{floodgateFound || profile.floodgateJar || 'Floodgate'}</span>
                                        <span className={'text-[10px] text-gray-400'}>Xbox Account Bypass</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Features checklist when NOT installed */}
                    {!isInstalled && profile.supportsCrossplay && (
                        <div className={'space-y-2.5'}>
                            <div className={'text-xs font-semibold text-gray-300 uppercase tracking-wider text-[10px]'}>
                                What 1-Click Setup Will Do:
                            </div>
                            <div className={'grid sm:grid-cols-3 gap-2.5 text-xs'}>
                                <div className={'bg-gray-800/70 p-3 rounded-xl border border-gray-700/50 flex flex-col justify-between'}>
                                    <div>
                                        <span className={'font-semibold text-gray-100 flex items-center gap-1.5'}>
                                            <GeyserLogo className={'w-4 h-4 text-sky-400'} /> GeyserMC
                                        </span>
                                        <p className={'text-[11px] text-gray-300 mt-1.5 leading-relaxed'}>
                                            Translates Bedrock packets in real-time so mobile and console players can play on Java.
                                        </p>
                                    </div>
                                    <span className={'text-[10px] text-sky-400 font-mono mt-2 block'}>v2 Latest</span>
                                </div>

                                <div className={'bg-gray-800/70 p-3 rounded-xl border border-gray-700/50 flex flex-col justify-between'}>
                                    <div>
                                        <span className={'font-semibold text-gray-100 flex items-center gap-1.5'}>
                                            <LuShieldCheck className={'w-4 h-4 text-emerald-400'} /> Floodgate
                                        </span>
                                        <p className={'text-[11px] text-gray-300 mt-1.5 leading-relaxed'}>
                                            Allows Bedrock players to join using their Xbox gamertag without purchasing Java edition.
                                        </p>
                                    </div>
                                    <span className={'text-[10px] text-emerald-400 font-mono mt-2 block'}>Auth Bypass</span>
                                </div>

                                <div className={'bg-gray-800/70 p-3 rounded-xl border border-gray-700/50 flex flex-col justify-between'}>
                                    <div>
                                        <span className={'font-semibold text-gray-100 flex items-center gap-1.5'}>
                                            <LuGlobe className={'w-4 h-4 text-amber-400'} /> Port Cloning
                                        </span>
                                        <p className={'text-[11px] text-gray-300 mt-1.5 leading-relaxed'}>
                                            Automatically aligns Bedrock UDP port with Java TCP port so players use the same address.
                                        </p>
                                    </div>
                                    <span className={'text-[10px] text-amber-400 font-mono mt-2 block'}>Port: {bedrockPort}</span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer Buttons */}
                <div className={'flex items-center justify-between pt-4 border-t border-gray-600/40 mt-2'}>
                    <div>
                        {isInstalled && (
                            <Button.Danger
                                size={'small'}
                                disabled={status === 'installing' || status === 'uninstalling'}
                                onClick={handleUninstall}
                                className={'flex items-center gap-1.5 text-xs'}
                            >
                                <LuTrash2 className={'w-3.5 h-3.5'} /> Uninstall Crossplay
                            </Button.Danger>
                        )}
                    </div>

                    <div className={'flex items-center gap-2.5'}>
                        <Button.Text size={'small'} onClick={onDismissed} disabled={status === 'installing' || status === 'uninstalling'}>
                            Close
                        </Button.Text>

                        {profile.supportsCrossplay && !isInstalled && (
                            <Button.Success
                                size={'small'}
                                disabled={status === 'installing' || status === 'uninstalling'}
                                onClick={handleInstall}
                                className={'flex items-center gap-1.5 font-semibold text-xs'}
                            >
                                <LuSparkles className={'w-4 h-4'} /> Enable Crossplay (1-Click)
                            </Button.Success>
                        )}

                        {profile.supportsCrossplay && isInstalled && (
                            <Button.Success
                                size={'small'}
                                disabled={status === 'installing' || status === 'uninstalling'}
                                onClick={handleInstall}
                                className={'flex items-center gap-1.5 text-xs'}
                            >
                                <LuRefreshCw className={'w-3.5 h-3.5'} /> Update to Latest
                            </Button.Success>
                        )}
                    </div>
                </div>
            </div>
        </Modal>
    );
};

export default GeyserCrossplayModal;
