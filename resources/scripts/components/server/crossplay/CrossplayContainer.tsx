import React, { useEffect, useState, useMemo } from 'react';
import { ServerContext } from '@/state/server';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import { Button } from '@/components/elements/button/index';
import Spinner from '@/components/elements/Spinner';
import pullFile from '@/api/server/files/pullFile';
import loadDirectory from '@/api/server/files/loadDirectory';
import createDirectory from '@/api/server/files/createDirectory';
import saveFileContents from '@/api/server/files/saveFileContents';
import getFileContents from '@/api/server/files/getFileContents';
import deleteFiles from '@/api/server/files/deleteFiles';
import { GeyserLogo } from '@/components/server/versions/SoftwareLogos';
import copy from 'copy-to-clipboard';
import { 
    LuCheck, 
    LuRefreshCw, 
    LuTrash2, 
    LuSparkles, 
    LuLayers, 
    LuAlertTriangle,
    LuGlobe,
    LuShieldCheck,
    LuPower,
    LuCopy,
    LuCheckCheck
} from 'react-icons/lu';
import { useServerSoftwareDetector } from '@/plugins/useServerSoftwareDetector';

export interface PlatformProfile {
    platform: 'spigot' | 'velocity' | 'bungeecord' | 'fabric' | 'neoforge' | 'unsupported' | 'bedrock';
    platformName: string;
    directory: string;
    geyserKey: string;
    floodgateKey?: string;
    configDir: string;
    configPath: string;
    supportsCrossplay: boolean;
    reason?: string;
}

const CrossplayContainer: React.FC = () => {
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
    const [copiedField, setCopiedField] = useState<'address' | 'port' | null>(null);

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
                geyserKey: '',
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
                geyserKey: 'velocity',
                floodgateKey: 'velocity',
                configDir: '/plugins/Geyser-Velocity',
                configPath: '/plugins/Geyser-Velocity/config.yml',
                supportsCrossplay: true,
            };
        }

        if (lowerEgg.includes('bungee') || lowerEgg.includes('waterfall') || softwareCap.softwareName.toLowerCase().includes('proxy')) {
            return {
                platform: 'bungeecord',
                platformName: 'BungeeCord / Waterfall',
                directory: '/plugins',
                geyserKey: 'bungeecord',
                floodgateKey: 'bungee',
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
                geyserKey: 'fabric',
                floodgateKey: 'fabric',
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
                geyserKey: 'neoforge',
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
                geyserKey: 'spigot',
                floodgateKey: 'spigot',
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
            geyserKey: '',
            configDir: '',
            configPath: '',
            supportsCrossplay: false,
            reason: 'Vanilla Minecraft does not support plugins or mods. Please switch to Paper or Purpur in the Versions tab to enable Crossplay.',
        };
    }, [eggName, softwareCap]);

    // Check directory on mount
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
        scanForGeyser();
    }, [uuid, profile]);

    const handleCopy = (field: 'address' | 'port', val: string | number) => {
        copy(String(val));
        setCopiedField(field);
        setTimeout(() => setCopiedField(null), 2000);
    };

    // 1-Click Installation
    const handleInstall = async () => {
        if (!profile.supportsCrossplay) return;

        setStatus('installing');
        setErrorMessage(null);

        try {
            // 1. Resolve exact direct non-redirecting download URLs from Geyser API
            setStepMessage('Resolving direct download links from GeyserMC API...');
            const geyserApiRes = await fetch('https://download.geysermc.org/v2/projects/geyser/versions/latest/builds/latest');
            if (!geyserApiRes.ok) throw new Error('Failed to query GeyserMC API.');
            const geyserData = await geyserApiRes.json();

            const geyserFilename = geyserData?.downloads?.[profile.geyserKey]?.name || `Geyser-${profile.platformName}.jar`;
            // DIRECT download URL that returns HTTP 200 without redirects
            const directGeyserUrl = `https://download.geysermc.org/v2/projects/geyser/versions/${geyserData.version}/builds/${geyserData.build}/downloads/${profile.geyserKey}`;

            // Resolve Floodgate direct URL if supported
            let directFloodgateUrl = '';
            let floodgateFilename = '';
            if (profile.floodgateKey === 'fabric') {
                directFloodgateUrl = 'https://cdn.modrinth.com/data/bWrNNfkb/versions/BtLfDqqR/floodgate-fabric-2.2.0-SNAPSHOT%2Bbuild.12.jar';
                floodgateFilename = 'floodgate-fabric.jar';
            } else if (profile.floodgateKey) {
                try {
                    const floodgateApiRes = await fetch('https://download.geysermc.org/v2/projects/floodgate/versions/latest/builds/latest');
                    if (floodgateApiRes.ok) {
                        const fgData = await floodgateApiRes.json();
                        floodgateFilename = fgData?.downloads?.[profile.floodgateKey]?.name || `floodgate-${profile.floodgateKey}.jar`;
                        directFloodgateUrl = `https://download.geysermc.org/v2/projects/floodgate/versions/${fgData.version}/builds/${fgData.build}/downloads/${profile.floodgateKey}`;
                    }
                } catch (e) {
                    console.warn('Could not fetch floodgate build info:', e);
                }
            }

            // 2. Ensure target directory exists (e.g. /plugins or /mods)
            setStepMessage(`Preparing ${profile.directory} directory...`);
            await createDirectory(uuid, '/', profile.directory.replace('/', '')).catch(() => {});

            // 3. Trigger Wings pull (as background pull without foreground: true to prevent HTTP 500 timeouts)
            setStepMessage(`Downloading GeyserMC (${geyserFilename})...`);
            await pullFile(uuid, directGeyserUrl, profile.directory, geyserFilename);

            if (directFloodgateUrl && floodgateFilename) {
                setStepMessage(`Downloading Floodgate (${floodgateFilename})...`);
                await pullFile(uuid, directFloodgateUrl, profile.directory, floodgateFilename);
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
                try {
                    // Config doesn't exist yet; write starter config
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
                } catch (e) {
                    console.warn('Could not write initial config.yml (Geyser will generate it on startup):', e);
                }
            }

            // 5. Poll to confirm files arrived
            setStepMessage('Finalizing crossplay setup...');
            for (let i = 0; i < 10; i++) {
                await new Promise((r) => setTimeout(r, 1500));
                const checkFiles = await loadDirectory(uuid, profile.directory).catch(() => []);
                const found = checkFiles.some((f) => f.name.toLowerCase().includes('geyser'));
                if (found) break;
            }

            setStepMessage('Crossplay configured successfully!');
            setStatus('success');
            setIsInstalled(true);
            setGeyserFound(geyserFilename);
            if (floodgateFilename) setFloodgateFound(floodgateFilename);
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
        }
    };

    return (
        <ServerContentBlock title={'Bedrock Crossplay'} icon={LuGlobe}>
            <div className={'space-y-6 max-w-5xl'}>
                {/* Hero Header Card */}
                <div className={'bg-gray-700/80 backdrop rounded-box p-6 border border-gray-600/40 shadow-lg relative overflow-hidden'}>
                    <div className={'flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4'}>
                        <div className={'flex items-center gap-4'}>
                            <div className={'w-14 h-14 rounded-2xl bg-gradient-to-tr from-sky-500/20 to-emerald-500/20 border border-sky-500/30 flex items-center justify-center shadow-inner flex-shrink-0'}>
                                <GeyserLogo className={'w-11 h-11'} />
                            </div>
                            <div>
                                <div className={'flex items-center gap-2.5 flex-wrap'}>
                                    <h2 className={'text-xl font-bold text-gray-50 tracking-tight'}>Bedrock Edition Crossplay</h2>
                                    <span className={'px-2.5 py-0.5 rounded text-[11px] font-semibold tracking-wide uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'}>
                                        GeyserMC + Floodgate
                                    </span>
                                </div>
                                <p className={'text-xs text-gray-300 mt-1 max-w-2xl leading-relaxed'}>
                                    Allow Minecraft Bedrock Edition players on iOS, Android, Xbox, PlayStation, Nintendo Switch, and Windows 10/11 to join your Java Edition server without needing a separate Java account.
                                </p>
                            </div>
                        </div>

                        {/* Status Badge */}
                        <div className={'flex-shrink-0'}>
                            {scanning ? (
                                <span className={'text-gray-400 flex items-center gap-2 text-xs bg-gray-800/80 px-3 py-1.5 rounded-lg border border-gray-700/60'}>
                                    <Spinner size={'small'} /> Checking files...
                                </span>
                            ) : isInstalled ? (
                                <span className={'flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 font-semibold text-xs border border-emerald-500/30 shadow-sm'}>
                                    <span className={'w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse'} />
                                    Crossplay Active
                                </span>
                            ) : profile.supportsCrossplay ? (
                                <span className={'text-gray-300 text-xs bg-gray-800/80 px-3 py-1.5 rounded-lg border border-gray-700/60'}>
                                    Ready to Enable
                                </span>
                            ) : (
                                <span className={'text-amber-400 flex items-center gap-1.5 text-xs bg-amber-500/10 px-3 py-1.5 rounded-lg border border-amber-500/20'}>
                                    <LuAlertTriangle className={'w-4 h-4'} /> Not Supported
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* Restart Alert */}
                {showRestartPrompt && (
                    <div className={'bg-emerald-500/10 border border-emerald-500/30 rounded-box p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm'}>
                        <div className={'text-xs text-emerald-200'}>
                            <p className={'font-bold text-emerald-300 flex items-center gap-2 text-sm'}>
                                <LuSparkles className={'w-4 h-4 text-emerald-400'} /> Server Restart Required
                            </p>
                            <p className={'mt-0.5 text-gray-300'}>
                                Restart your server to activate the crossplay bridge and start accepting Bedrock player connections.
                            </p>
                        </div>
                        <Button.Success size={'small'} onClick={handleRestart} className={'flex items-center gap-1.5 whitespace-nowrap'}>
                            <LuPower className={'w-3.5 h-3.5'} /> Restart Server Now
                        </Button.Success>
                    </div>
                )}

                {/* Progress / Step message */}
                {(status === 'installing' || status === 'uninstalling') && (
                    <div className={'bg-gray-800/90 rounded-box p-4 border border-sky-500/30 flex items-center gap-3 shadow-md'}>
                        <Spinner size={'small'} />
                        <span className={'text-xs text-sky-300 font-medium'}>{stepMessage}</span>
                    </div>
                )}

                {/* Error Banner */}
                {status === 'error' && errorMessage && (
                    <div className={'bg-rose-500/10 border border-rose-500/30 rounded-box p-4 text-xs text-rose-300 flex items-start gap-3'}>
                        <LuAlertTriangle className={'w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5'} />
                        <div>
                            <p className={'font-semibold text-rose-300'}>Installation Error</p>
                            <p className={'mt-0.5 text-gray-300'}>{errorMessage}</p>
                        </div>
                    </div>
                )}

                {/* Main Action & Status Grid */}
                <div className={'grid lg:grid-cols-3 gap-6'}>
                    {/* Left 2 Cols: Details & Instructions */}
                    <div className={'lg:col-span-2 space-y-6'}>
                        {/* Bedrock Connection Information Card */}
                        <div className={'bg-gray-700/80 backdrop rounded-box p-5 border border-gray-600/40 space-y-4'}>
                            <div className={'flex items-center justify-between'}>
                                <h3 className={'text-sm font-semibold text-gray-100 flex items-center gap-2'}>
                                    <LuGlobe className={'w-4 h-4 text-sky-400'} /> Bedrock Connection Details
                                </h3>
                                <span className={'text-[11px] text-emerald-400 font-medium bg-emerald-500/10 px-2.5 py-0.5 rounded border border-emerald-500/20'}>
                                    UDP Port Cloning Enabled
                                </span>
                            </div>

                            <p className={'text-xs text-gray-300 leading-relaxed'}>
                                Bedrock players connect using the same server IP address and port as Java players. Enter these details in the Minecraft Bedrock &ldquo;Add Server&rdquo; screen:
                            </p>

                            <div className={'grid sm:grid-cols-2 gap-3'}>
                                <div className={'bg-gray-800/90 p-3 rounded-xl border border-gray-700/60 flex items-center justify-between'}>
                                    <div>
                                        <span className={'text-gray-400 block text-[10px] uppercase font-bold tracking-wider'}>Bedrock Server Address</span>
                                        <span className={'text-sm font-mono text-gray-100 font-semibold select-all'}>{bedrockAddress}</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleCopy('address', bedrockAddress)}
                                        className={'p-1.5 rounded-lg text-gray-400 hover:text-gray-100 hover:bg-gray-700 transition-colors'}
                                        title={'Copy Address'}
                                    >
                                        {copiedField === 'address' ? <LuCheckCheck className={'w-4 h-4 text-emerald-400'} /> : <LuCopy className={'w-4 h-4'} />}
                                    </button>
                                </div>

                                <div className={'bg-gray-800/90 p-3 rounded-xl border border-gray-700/60 flex items-center justify-between'}>
                                    <div>
                                        <span className={'text-gray-400 block text-[10px] uppercase font-bold tracking-wider'}>Bedrock Port</span>
                                        <span className={'text-sm font-mono text-emerald-400 font-semibold select-all'}>{bedrockPort}</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleCopy('port', bedrockPort)}
                                        className={'p-1.5 rounded-lg text-gray-400 hover:text-gray-100 hover:bg-gray-700 transition-colors'}
                                        title={'Copy Port'}
                                    >
                                        {copiedField === 'port' ? <LuCheckCheck className={'w-4 h-4 text-emerald-400'} /> : <LuCopy className={'w-4 h-4'} />}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* What Crossplay Includes (3 Cards) */}
                        <div className={'grid sm:grid-cols-3 gap-3'}>
                            <div className={'bg-gray-700/80 backdrop p-4 rounded-box border border-gray-600/40 flex flex-col justify-between space-y-3'}>
                                <div>
                                    <div className={'flex items-center gap-2 text-sky-400'}>
                                        <GeyserLogo className={'w-5 h-5'} />
                                        <span className={'font-bold text-xs text-gray-100'}>GeyserMC</span>
                                    </div>
                                    <p className={'text-[11px] text-gray-300 mt-2 leading-relaxed'}>
                                        Translates incoming Bedrock protocol packets to Java server packets in real-time.
                                    </p>
                                </div>
                                <span className={'text-[10px] font-mono text-sky-400'}>Protocol Bridge</span>
                            </div>

                            <div className={'bg-gray-700/80 backdrop p-4 rounded-box border border-gray-600/40 flex flex-col justify-between space-y-3'}>
                                <div>
                                    <div className={'flex items-center gap-2 text-emerald-400'}>
                                        <LuShieldCheck className={'w-5 h-5'} />
                                        <span className={'font-bold text-xs text-gray-100'}>Floodgate</span>
                                    </div>
                                    <p className={'text-[11px] text-gray-300 mt-2 leading-relaxed'}>
                                        Allows Bedrock players to join using their Xbox gamertag without needing a paid Java account.
                                    </p>
                                </div>
                                <span className={'text-[10px] font-mono text-emerald-400'}>Auth Bypass</span>
                            </div>

                            <div className={'bg-gray-700/80 backdrop p-4 rounded-box border border-gray-600/40 flex flex-col justify-between space-y-3'}>
                                <div>
                                    <div className={'flex items-center gap-2 text-amber-400'}>
                                        <LuGlobe className={'w-5 h-5'} />
                                        <span className={'font-bold text-xs text-gray-100'}>Port Cloning</span>
                                    </div>
                                    <p className={'text-[11px] text-gray-300 mt-2 leading-relaxed'}>
                                        Binds Bedrock UDP to the exact same port number as your Java server for a seamless IP.
                                    </p>
                                </div>
                                <span className={'text-[10px] font-mono text-amber-400'}>Port {bedrockPort}</span>
                            </div>
                        </div>
                    </div>

                    {/* Right Col: Setup Actions & Software Compatibility */}
                    <div className={'space-y-6'}>
                        {/* Action Card */}
                        <div className={'bg-gray-700/80 backdrop rounded-box p-5 border border-gray-600/40 space-y-4'}>
                            <h3 className={'text-sm font-semibold text-gray-100 flex items-center gap-2'}>
                                <LuSparkles className={'w-4 h-4 text-emerald-400'} /> Setup Actions
                            </h3>

                            {/* Software Detection Info */}
                            <div className={'bg-gray-800/80 p-3 rounded-xl border border-gray-700/60 text-xs space-y-1.5'}>
                                <div className={'flex items-center justify-between text-gray-300'}>
                                    <span>Detected Server:</span>
                                    <span className={'font-semibold text-gray-100'}>{profile.platformName}</span>
                                </div>
                                <div className={'flex items-center justify-between text-gray-300'}>
                                    <span>Target Folder:</span>
                                    <span className={'font-mono text-sky-400'}>{profile.directory}</span>
                                </div>
                            </div>

                            {/* Unsupported Message */}
                            {!profile.supportsCrossplay && (
                                <div className={'bg-amber-500/10 border border-amber-500/20 rounded-xl p-3.5 text-xs text-amber-200'}>
                                    <p className={'font-semibold text-amber-300'}>Loader Required</p>
                                    <p className={'mt-1 leading-relaxed'}>{profile.reason}</p>
                                </div>
                            )}

                            {/* Action Buttons */}
                            {profile.supportsCrossplay && (
                                <div className={'space-y-2.5 pt-1'}>
                                    {!isInstalled ? (
                                        <Button.Success
                                            size={'large'}
                                            disabled={status === 'installing' || status === 'uninstalling'}
                                            onClick={handleInstall}
                                            className={'w-full flex items-center justify-center gap-2 font-bold text-sm shadow-md'}
                                        >
                                            <LuSparkles className={'w-4 h-4'} /> Enable Crossplay (1-Click)
                                        </Button.Success>
                                    ) : (
                                        <Button.Success
                                            size={'large'}
                                            disabled={status === 'installing' || status === 'uninstalling'}
                                            onClick={handleInstall}
                                            className={'w-full flex items-center justify-center gap-2 font-semibold text-xs'}
                                        >
                                            <LuRefreshCw className={'w-4 h-4'} /> Update to Latest Build
                                        </Button.Success>
                                    )}

                                    {isInstalled && (
                                        <Button.Danger
                                            size={'small'}
                                            disabled={status === 'installing' || status === 'uninstalling'}
                                            onClick={handleUninstall}
                                            className={'w-full flex items-center justify-center gap-1.5 text-xs'}
                                        >
                                            <LuTrash2 className={'w-3.5 h-3.5'} /> Uninstall Crossplay
                                        </Button.Danger>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Installed Components Status Card */}
                        {isInstalled && (
                            <div className={'bg-gray-700/80 backdrop rounded-box p-5 border border-gray-600/40 space-y-3'}>
                                <h3 className={'text-xs font-bold uppercase tracking-wider text-gray-400'}>Installed Components</h3>
                                <div className={'space-y-2 text-xs'}>
                                    <div className={'bg-gray-800/80 p-2.5 rounded-lg border border-gray-700/60 flex items-center justify-between'}>
                                        <div className={'flex items-center gap-2'}>
                                            <LuCheck className={'w-4 h-4 text-emerald-400'} />
                                            <span className={'text-gray-200 font-medium'}>{geyserFound || 'GeyserMC'}</span>
                                        </div>
                                        <span className={'text-[10px] text-emerald-400 font-semibold'}>Active</span>
                                    </div>
                                    <div className={'bg-gray-800/80 p-2.5 rounded-lg border border-gray-700/60 flex items-center justify-between'}>
                                        <div className={'flex items-center gap-2'}>
                                            <LuShieldCheck className={'w-4 h-4 text-sky-400'} />
                                            <span className={'text-gray-200 font-medium'}>{floodgateFound || 'Floodgate'}</span>
                                        </div>
                                        <span className={'text-[10px] text-sky-400 font-semibold'}>Active</span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </ServerContentBlock>
    );
};

export default CrossplayContainer;
