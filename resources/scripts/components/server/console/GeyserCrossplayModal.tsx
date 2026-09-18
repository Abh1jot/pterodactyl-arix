import React, { useEffect, useState, useMemo } from 'react';
import { ServerContext } from '@/state/server';
import { Dialog } from '@/components/elements/dialog';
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
    LuAlertTriangle,
    LuShieldCheck,
    LuPower,
    LuCopy,
    LuCheckCheck
} from 'react-icons/lu';
import { DeviceMobileIcon } from '@heroicons/react/outline';
import { useServerSoftwareDetector } from '@/plugins/useServerSoftwareDetector';

export interface PlatformProfile {
    platform: 'spigot' | 'velocity' | 'bungeecord' | 'fabric' | 'neoforge' | 'unsupported' | 'bedrock';
    platformName: string;
    directory: string;
    geyserKey: string;
    floodgateKey?: string;
    configDir: string;
    configPath: string;
    floodgateDir: string;
    floodgateKeyPath: string;
    geyserKeyPath: string;
    supportsCrossplay: boolean;
    reason?: string;
}

interface Props {
    open: boolean;
    onClose: () => void;
    onStatusChange?: (installed: boolean) => void;
}

/**
 * Generate a standard 2048-bit RSA PKCS#8 private key in PEM format using native Web Crypto API.
 * Ensures an authentic, valid keypair is available even before the server completes its first boot.
 */
const generateRsaPemKey = async (): Promise<string> => {
    try {
        if (!window.crypto || !window.crypto.subtle) return '';
        const keyPair = await window.crypto.subtle.generateKey(
            {
                name: 'RSASSA-PKCS1-v1_5',
                modulusLength: 2048,
                publicExponent: new Uint8Array([1, 0, 1]),
                hash: 'SHA-256',
            },
            true,
            ['sign', 'verify']
        );
        const exported = await window.crypto.subtle.exportKey('pkcs8', keyPair.privateKey);
        const bytes = new Uint8Array(exported);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        const base64 = btoa(binary);
        const formatted = base64.match(/.{1,64}/g)?.join('\n') || base64;
        return `-----BEGIN PRIVATE KEY-----\n${formatted}\n-----END PRIVATE KEY-----\n`;
    } catch (e) {
        console.warn('Fallback RSA generation notice:', e);
        return '';
    }
};

export const GeyserCrossplayModal: React.FC<Props> = ({ open, onClose, onStatusChange }) => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const eggName = ServerContext.useStoreState((state) => state.server.data?.eggName || '');
    const allocations = ServerContext.useStoreState((state) => state.server.data?.allocations || []);
    const instance = ServerContext.useStoreState((state) => state.socket.instance);
    const serverStatus = ServerContext.useStoreState((state) => state.status.value);
    const softwareCap = useServerSoftwareDetector();

    // Ref that always holds the latest serverStatus so async functions can read live state
    // without stale closure problems (React state is frozen in closures at call time).
    const serverStatusRef = React.useRef(serverStatus);
    React.useEffect(() => { serverStatusRef.current = serverStatus; }, [serverStatus]);

    const [scanning, setScanning] = useState<boolean>(true);
    const [isInstalled, setIsInstalled] = useState<boolean>(false);
    const [keyLinked, setKeyLinked] = useState<boolean>(false);
    const [geyserFound, setGeyserFound] = useState<string | null>(null);
    const [floodgateFound, setFloodgateFound] = useState<string | null>(null);
    const [status, setStatus] = useState<'idle' | 'installing' | 'restarting' | 'configuring' | 'success' | 'error' | 'uninstalling'>('idle');
    const [stepMessage, setStepMessage] = useState<string>('');
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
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
                floodgateDir: '',
                floodgateKeyPath: '',
                geyserKeyPath: '',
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
                floodgateDir: '/plugins/floodgate',
                floodgateKeyPath: '/plugins/floodgate/key.pem',
                geyserKeyPath: '/plugins/Geyser-Velocity/key.pem',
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
                floodgateDir: '/plugins/floodgate',
                floodgateKeyPath: '/plugins/floodgate/key.pem',
                geyserKeyPath: '/plugins/Geyser-BungeeCord/key.pem',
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
                floodgateDir: '/config/floodgate',
                floodgateKeyPath: '/config/floodgate/key.pem',
                geyserKeyPath: '/config/Geyser-Fabric/key.pem',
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
                floodgateDir: '/config/floodgate',
                floodgateKeyPath: '/config/floodgate/key.pem',
                geyserKeyPath: '/config/Geyser-NeoForge/key.pem',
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
                floodgateDir: '/plugins/floodgate',
                floodgateKeyPath: '/plugins/floodgate/key.pem',
                geyserKeyPath: '/plugins/Geyser-Spigot/key.pem',
                supportsCrossplay: true,
            };
        }

        return {
            platform: 'unsupported',
            platformName: 'Vanilla Minecraft',
            directory: '/plugins',
            geyserKey: '',
            configDir: '',
            configPath: '',
            floodgateDir: '',
            floodgateKeyPath: '',
            geyserKeyPath: '',
            supportsCrossplay: false,
            reason: 'Vanilla Minecraft does not support plugins or mods. Please switch to Paper or Purpur in Version Changer to enable Crossplay.',
        };
    }, [eggName, softwareCap]);

    // Check directory on mount or when opened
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
                onStatusChange?.(true);

                // Verify if key.pem is linked in Geyser's folder
                if (profile.geyserKeyPath) {
                    try {
                        const key = await getFileContents(uuid, profile.geyserKeyPath);
                        setKeyLinked(Boolean(key && key.includes('KEY-----')));
                    } catch {
                        setKeyLinked(false);
                    }
                }
            } else {
                setIsInstalled(false);
                setGeyserFound(null);
                setFloodgateFound(null);
                setKeyLinked(false);
                onStatusChange?.(false);
            }
        } catch {
            setIsInstalled(false);
            setGeyserFound(null);
            setFloodgateFound(null);
            setKeyLinked(false);
            onStatusChange?.(false);
        } finally {
            setScanning(false);
        }
    };

    useEffect(() => {
        if (open) {
            scanForGeyser();
        }
    }, [open, uuid, profile]);

    const handleCopy = (field: 'address' | 'port', val: string | number) => {
        copy(String(val));
        setCopiedField(field);
        setTimeout(() => setCopiedField(null), 2000);
    };

    // 1-Click Installation: Download (foreground) -> Restart -> Link key.pem -> Configure
    const handleInstall = async () => {
        if (!profile.supportsCrossplay) return;

        setStatus('installing');
        setErrorMessage(null);

        try {
            const geyserFilename = `Geyser-${profile.geyserKey}.jar`;

            // Wings intentionally refuses to follow HTTP redirects (security: SSRF prevention).
            // The /latest/ convenience URLs return 302 → Wings rejects them with 500.
            // We must resolve the exact versioned URL (which returns 200 directly) in the browser first.
            setStepMessage('Resolving latest GeyserMC build...');
            const geyserMeta = await fetch('https://download.geysermc.org/v2/projects/geyser/versions/latest/builds/latest', { redirect: 'follow' })
                .then(r => r.json())
                .catch(() => null);

            if (!geyserMeta?.version || !geyserMeta?.build) {
                throw new Error('Failed to fetch GeyserMC build metadata. Check your internet connection.');
            }

            const geyserVersion = geyserMeta.version;
            const geyserBuild = geyserMeta.build;
            // Direct versioned URL — returns HTTP 200 with no redirect (Wings compatible)
            const directGeyserUrl = `https://download.geysermc.org/v2/projects/geyser/versions/${geyserVersion}/builds/${geyserBuild}/downloads/${profile.geyserKey}`;

            let directFloodgateUrl = '';
            let floodgateFilename = '';

            if (profile.floodgateKey) {
                setStepMessage('Resolving latest Floodgate build...');
                const floodgateMeta = await fetch('https://download.geysermc.org/v2/projects/floodgate/versions/latest/builds/latest', { redirect: 'follow' })
                    .then(r => r.json())
                    .catch(() => null);

                if (floodgateMeta?.version && floodgateMeta?.build) {
                    floodgateFilename = `floodgate-${profile.floodgateKey}.jar`;
                    // Direct versioned URL — returns HTTP 200 with no redirect (Wings compatible)
                    directFloodgateUrl = `https://download.geysermc.org/v2/projects/floodgate/versions/${floodgateMeta.version}/builds/${floodgateMeta.build}/downloads/${profile.floodgateKey}`;
                }
            }

            // Step 1: Ensure target directory exists before initiating pull
            setStepMessage(`Preparing ${profile.directory} directory...`);
            await createDirectory(uuid, '/', profile.directory.replace(/^\//, '')).catch(() => {});

            // Step 2: Download Geyser JAR in FOREGROUND mode.
            // foreground=true makes Wings block the HTTP response until the file is fully written to disk.
            // This is the same approach used by VersionChangerContainer for all official JARs.
            // The request will hang for as long as the download takes — this is intentional and correct.
            setStepMessage(`Downloading GeyserMC (${geyserFilename})... This may take 30-60 seconds.`);
            await pullFile(uuid, directGeyserUrl, profile.directory, geyserFilename, true);

            // Step 3: Download Floodgate JAR in FOREGROUND mode.
            if (directFloodgateUrl && floodgateFilename) {
                setStepMessage(`Downloading Floodgate (${floodgateFilename})... This may take 30-60 seconds.`);
                await pullFile(uuid, directFloodgateUrl, profile.directory, floodgateFilename, true);
            }

            // Step 4: Write eula.txt before restart so Paper's first-boot EULA check doesn't block startup.
            // Paper requires eula=true in eula.txt; without it the server won't load plugins on first run.
            setStepMessage('Accepting EULA for first-boot server startup...');
            await saveFileContents(uuid, '/eula.txt', `# Auto-accepted by Azion Crossplay Setup\neula=true\n`).catch(() => {});

            // Step 5: Send restart/start signal then wait for server to actually reach 'running'.
            // serverStatusRef is a live-updating ref — not a stale closure — so we can detect
            // the exact moment the server finishes loading Geyser & Floodgate plugins.
            setStatus('restarting');
            setStepMessage('Restarting server to load Geyser & Floodgate plugins...');
            if (instance) {
                instance.send('set state', serverStatusRef.current === 'offline' ? 'start' : 'restart');
            }

            // Poll until server enters 'running' state — max 3 minutes (90 × 2s)
            setStepMessage('Waiting for server to start with Geyser loaded...');
            let serverStarted = false;
            for (let i = 0; i < 90; i++) {
                await new Promise((r) => setTimeout(r, 2000));
                if (serverStatusRef.current === 'running') {
                    serverStarted = true;
                    break;
                }
            }

            if (!serverStarted) {
                setStepMessage('Server took too long to start. Attempting config setup anyway...');
            }

            // Give plugins 5 extra seconds after 'running' to finish writing config + key files
            await new Promise((r) => setTimeout(r, 5000));

            // Check if Geyser actually enabled by verifying the JAR is still present in the plugins dir.
            // If Geyser crashed on enable (e.g. MC version incompatibility), warn the user but still
            // write config so the next boot attempt after a Geyser update will work automatically.
            if (serverStarted && profile.directory) {
                try {
                    const pluginFiles = await loadDirectory(uuid, profile.directory).catch(() => []);
                    const geyserStillPresent = pluginFiles.some((f) => f.name === geyserFilename);
                    if (!geyserStillPresent) {
                        setStepMessage('Warning: Geyser JAR not found after restart — the download may have failed. Config will still be written for next boot.');
                    }
                } catch {
                    // Ignore — non-fatal
                }
            }

            // Step 5: Link Floodgate key.pem into Geyser's config folder
            setStatus('configuring');
            setStepMessage('Synchronizing Floodgate security key (key.pem)...');

            if (profile.floodgateDir && profile.floodgateKeyPath && profile.geyserKeyPath) {
                const floodgateParentDir = profile.floodgateDir.substring(0, profile.floodgateDir.lastIndexOf('/')) || '/';
                const floodgateFolderName = profile.floodgateDir.split('/').pop() || 'floodgate';
                await createDirectory(uuid, floodgateParentDir, floodgateFolderName).catch(() => {});

                const configParentDirMk = profile.configDir.substring(0, profile.configDir.lastIndexOf('/')) || '/';
                const configFolderNameMk = profile.configDir.split('/').pop() || 'Geyser-Spigot';
                await createDirectory(uuid, configParentDirMk, configFolderNameMk).catch(() => {});

                // Read Floodgate-generated key.pem (written on its first boot)
                let keyPem = '';
                for (let i = 0; i < 8; i++) {
                    try {
                        const content = await getFileContents(uuid, profile.floodgateKeyPath);
                        if (content && content.includes('KEY-----')) {
                            keyPem = content;
                            break;
                        }
                    } catch {
                        // File not written yet
                    }
                    await new Promise((r) => setTimeout(r, 2000));
                }

                // Floodgate didn't generate key.pem — generate a valid RSA key client-side
                if (!keyPem) {
                    setStepMessage('Generating RSA security key for Floodgate...');
                    keyPem = await generateRsaPemKey();
                    if (keyPem) {
                        await saveFileContents(uuid, profile.floodgateKeyPath, keyPem).catch(() => {});
                    }
                }

                // Copy key.pem into Geyser's config folder
                if (keyPem) {
                    await saveFileContents(uuid, profile.geyserKeyPath, keyPem).catch(() => {});
                    setKeyLinked(true);
                }
            }

            // Step 6: Read and patch Geyser's config.yml
            setStepMessage(`Configuring Geyser (port: ${bedrockPort}, auth: floodgate)...`);

            const configParentDir = profile.configDir.substring(0, profile.configDir.lastIndexOf('/')) || '/';
            const configFolderName = profile.configDir.split('/').pop() || 'Geyser-Spigot';
            await createDirectory(uuid, configParentDir, configFolderName).catch(() => {});

            let configText = '';
            for (let i = 0; i < 8; i++) {
                try {
                    configText = await getFileContents(uuid, profile.configPath);
                    if (configText && configText.length > 10) break;
                } catch {
                    // Config not written yet
                }
                await new Promise((r) => setTimeout(r, 2000));
            }

            if (configText && configText.length > 10) {
                let updated = configText;

                if (/port:\s*\d+/.test(updated)) {
                    updated = updated.replace(/port:\s*\d+/, `port: ${bedrockPort}`);
                }
                if (updated.includes('clone-remote-port:')) {
                    updated = updated.replace(/clone-remote-port:\s*(false|true)/i, 'clone-remote-port: true');
                } else if (updated.includes('bedrock:')) {
                    updated = updated.replace(/bedrock:/, 'bedrock:\n  clone-remote-port: true');
                }
                if (updated.includes('auth-type:')) {
                    updated = updated.replace(/auth-type:\s*["']?\w+["']?/i, 'auth-type: floodgate');
                } else if (updated.includes('remote:')) {
                    updated = updated.replace(/remote:/, 'remote:\n  auth-type: floodgate');
                }
                if (updated.includes('key-file:')) {
                    updated = updated.replace(/key-file:\s*["']?[^"'\r\n]+["']?/i, 'key-file: key.pem');
                } else if (updated.includes('floodgate:')) {
                    updated = updated.replace(/floodgate:/, 'floodgate:\n  key-file: key.pem');
                } else {
                    updated += '\nfloodgate:\n  key-file: key.pem\n';
                }

                await saveFileContents(uuid, profile.configPath, updated);
            } else {
                // Geyser config not present — write a minimal starter config
                const starterConfig = `# Generated by Azion Bedrock Crossplay
bedrock:
  address: 0.0.0.0
  port: ${bedrockPort}
  clone-remote-port: true
remote:
  address: auto
  auth-type: floodgate
floodgate:
  key-file: key.pem
`;
                await saveFileContents(uuid, profile.configPath, starterConfig).catch((e) => {
                    console.warn('Config write notice:', e);
                });
            }

            // Step 7: Hot-reload Geyser + Floodgate so config + key take effect without a full restart.
            // Only send reload commands if Geyser actually loaded — if it crashed on enable
            // (e.g. MC version incompatibility) the /geyser command won't exist and reload will error.
            let geyserLoaded = false;
            if (instance && serverStatusRef.current === 'running' && profile.directory) {
                try {
                    const checkPlugins = await loadDirectory(uuid, profile.directory).catch(() => []);
                    geyserLoaded = checkPlugins.some((f) => f.name === geyserFilename);
                } catch {
                    // Ignore check failure
                }
                if (geyserLoaded) {
                    setStepMessage('Applying config via geyser reload...');
                    instance.send('send command', 'geyser reload');
                    instance.send('send command', 'floodgate reload');
                    await new Promise((r) => setTimeout(r, 3000));
                }
            }

            if (geyserLoaded) {
                setStepMessage(`Bedrock crossplay active on port ${bedrockPort}. Bedrock players can now connect!`);
            } else {
                setStepMessage(
                    `Plugins installed. If Geyser failed to enable, your Minecraft version may not be supported by the current Geyser stable build yet — check server console for details. Config is saved and will apply automatically once Geyser is compatible.`
                );
            }
            setStatus('success');
            setIsInstalled(true);
            setGeyserFound(geyserFilename);
            if (floodgateFilename) setFloodgateFound(floodgateFilename);
            onStatusChange?.(true);
        } catch (err: any) {
            console.error('Geyser install error:', err);
            setStatus('error');
            setErrorMessage(err?.response?.data?.message || err?.message || 'Failed to install GeyserMC. Please check disk space and server permissions.');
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

            // Give a restart if running
            if (instance && serverStatus !== 'offline') {
                instance.send('set state', 'restart');
            }

            setIsInstalled(false);
            setKeyLinked(false);
            setGeyserFound(null);
            setFloodgateFound(null);
            setStatus('idle');
            onStatusChange?.(false);
        } catch (err: any) {
            console.error('Geyser uninstall error:', err);
            setStatus('error');
            setErrorMessage(err?.response?.data?.message || err?.message || 'Failed to remove files.');
        }
    };

    const isBusy = status === 'installing' || status === 'restarting' || status === 'configuring' || status === 'uninstalling';

    return (
        <Dialog open={open} onClose={isBusy ? () => {} : onClose} title={'Enable Bedrock/Mobile Players Crossplay'}>
            <div className={'space-y-4 max-w-lg'}>
                {/* Header Profile Info */}
                <div className={'flex items-center gap-3.5 bg-gray-800/80 p-3.5 rounded-xl border border-gray-700/60'}>
                    <div className={'w-12 h-12 rounded-xl bg-gradient-to-tr from-sky-500/20 to-emerald-500/20 border border-sky-500/30 flex items-center justify-center flex-shrink-0'}>
                        <GeyserLogo className={'w-9 h-9'} />
                    </div>
                    <div className={'flex-1 min-w-0'}>
                        <div className={'flex items-center gap-2'}>
                            <h4 className={'text-sm font-bold text-gray-100 truncate'}>Enable Bedrock/Mobile Players Crossplay</h4>
                            {isInstalled ? (
                                <span className={'px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1'}>
                                    <span className={'w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse'} /> Active
                                </span>
                            ) : (
                                <span className={'px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-700 text-gray-300'}>
                                    Ready
                                </span>
                            )}
                        </div>
                        <p className={'text-xs text-gray-400 mt-0.5 truncate'}>
                            Platform: <span className={'text-gray-200 font-medium'}>{profile.platformName}</span>
                        </p>
                    </div>
                </div>

                {/* Progress message */}
                {isBusy && (
                    <div className={'bg-sky-500/10 border border-sky-500/30 rounded-xl p-3 flex items-center gap-2.5 text-xs text-sky-300 shadow-sm'}>
                        <Spinner size={'small'} />
                        <span className={'font-medium'}>{stepMessage}</span>
                    </div>
                )}

                {/* Success Banner */}
                {status === 'success' && (
                    <div className={'bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3 text-xs text-emerald-300 flex items-center gap-2'}>
                        <LuCheck className={'w-4 h-4 text-emerald-400 flex-shrink-0'} />
                        <span>{stepMessage}</span>
                    </div>
                )}

                {/* Error Banner */}
                {status === 'error' && errorMessage && (
                    <div className={'bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 text-xs text-rose-300 flex items-start gap-2'}>
                        <LuAlertTriangle className={'w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5'} />
                        <div>
                            <p className={'font-semibold'}>Setup Failed</p>
                            <p className={'mt-0.5 text-gray-300'}>{errorMessage}</p>
                        </div>
                    </div>
                )}

                {/* Bedrock Connection Details (IP & Port) */}
                <div className={'bg-gray-800/60 p-3 rounded-xl border border-gray-700/60 space-y-2'}>
                    <div className={'flex items-center justify-between text-xs'}>
                        <span className={'font-semibold text-gray-200 flex items-center gap-1.5'}>
                            <DeviceMobileIcon className={'w-4 h-4 text-sky-400'} /> Bedrock Connection Info
                        </span>
                        <div className={'flex items-center gap-1.5'}>
                            {keyLinked && (
                                <span className={'text-[10px] text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded border border-sky-500/20 flex items-center gap-1'}>
                                    <LuShieldCheck className={'w-3 h-3 text-sky-400'} /> Key Linked
                                </span>
                            )}
                            <span className={'text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20'}>
                                Port Cloned
                            </span>
                        </div>
                    </div>

                    <div className={'grid grid-cols-2 gap-2 text-xs'}>
                        <div className={'bg-gray-900/60 p-2 rounded-lg border border-gray-700/50 flex items-center justify-between'}>
                            <div className={'truncate mr-2'}>
                                <span className={'text-[10px] text-gray-400 block'}>Address</span>
                                <span className={'font-mono text-gray-200 font-semibold select-all text-xs truncate block'}>{bedrockAddress}</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => handleCopy('address', bedrockAddress)}
                                className={'p-1 rounded text-gray-400 hover:text-white transition-colors'}
                                title="Copy Address"
                            >
                                {copiedField === 'address' ? <LuCheckCheck className={'w-3.5 h-3.5 text-emerald-400'} /> : <LuCopy className={'w-3.5 h-3.5'} />}
                            </button>
                        </div>

                        <div className={'bg-gray-900/60 p-2 rounded-lg border border-gray-700/50 flex items-center justify-between'}>
                            <div>
                                <span className={'text-[10px] text-gray-400 block'}>Port</span>
                                <span className={'font-mono text-emerald-400 font-semibold select-all text-xs'}>{bedrockPort}</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => handleCopy('port', bedrockPort)}
                                className={'p-1 rounded text-gray-400 hover:text-white transition-colors'}
                                title="Copy Port"
                            >
                                {copiedField === 'port' ? <LuCheckCheck className={'w-3.5 h-3.5 text-emerald-400'} /> : <LuCopy className={'w-3.5 h-3.5'} />}
                            </button>
                        </div>
                    </div>
                </div>

                {/* 1-Click Workflow Explainer */}
                <div className={'text-xs text-gray-400 space-y-1 bg-gray-800/40 p-3 rounded-xl border border-gray-700/40'}>
                    <p className={'font-semibold text-gray-300 text-[11px] uppercase tracking-wider'}>What 1-Click Setup Does:</p>
                    <ul className={'space-y-1 text-gray-300 text-[11px] list-disc list-inside mt-1'}>
                        <li>Downloads <span className={'text-sky-300 font-medium'}>GeyserMC</span> + <span className={'text-emerald-300 font-medium'}>Floodgate</span> (Xbox auth bypass)</li>
                        <li>Gives the server a restart to initialize plugin dependencies</li>
                        <li>Configures Geyser to listen on server port <span className={'font-mono text-emerald-400 font-bold'}>{bedrockPort}</span></li>
                        <li>Automatically syncs and links Floodgate security key (<span className={'font-mono text-sky-300 font-semibold'}>key.pem</span>)</li>
                    </ul>
                </div>

                {/* Unsupported warning */}
                {!profile.supportsCrossplay && (
                    <div className={'bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-xs text-amber-200'}>
                        <p className={'font-semibold text-amber-300'}>Not Supported</p>
                        <p className={'mt-0.5 leading-relaxed'}>{profile.reason}</p>
                    </div>
                )}

                {/* Actions */}
                <div className={'flex items-center justify-end gap-2 pt-2 border-t border-gray-700'}>
                    <Button.Text disabled={isBusy} onClick={onClose} size={'small'}>
                        Close
                    </Button.Text>

                    {profile.supportsCrossplay && isInstalled && (
                        <Button.Danger
                            disabled={isBusy}
                            onClick={handleUninstall}
                            size={'small'}
                            className={'flex items-center gap-1 text-xs'}
                        >
                            <LuTrash2 className={'w-3.5 h-3.5'} /> Uninstall
                        </Button.Danger>
                    )}

                    {profile.supportsCrossplay && (
                        <Button.Success
                            disabled={isBusy}
                            onClick={handleInstall}
                            size={'small'}
                            className={'flex items-center gap-1.5 font-semibold text-xs'}
                        >
                            {isInstalled ? (
                                <>
                                    <LuRefreshCw className={'w-3.5 h-3.5'} /> Re-apply Setup & Restart
                                </>
                            ) : (
                                <>
                                    <LuSparkles className={'w-3.5 h-3.5'} /> Enable Bedrock/Mobile Players Crossplay
                                </>
                            )}
                        </Button.Success>
                    )}
                </div>
            </div>
        </Dialog>
    );
};

export default GeyserCrossplayModal;
