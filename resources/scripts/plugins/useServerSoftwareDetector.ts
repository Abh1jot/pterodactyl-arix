import { useEffect, useState, useMemo } from 'react';
import { ServerContext } from '@/state/server';
import loadDirectory from '@/api/server/files/loadDirectory';

export interface SoftwareCapability {
    softwareName: string;
    isDetected: boolean;
    supportsPlugins: boolean;
    supportsMods: boolean;
    supportsModpacks: boolean;
    supportsVanillaTweaks: boolean;
    isBedrock: boolean;
    isProxy: boolean;
    isHybrid: boolean;
}

export const useServerSoftwareDetector = (): SoftwareCapability => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const invocation = ServerContext.useStoreState((state) => state.server.data?.invocation || '');
    const variables = ServerContext.useStoreState((state) => state.server.data?.variables || []);

    const [detectedFiles, setDetectedFiles] = useState<string[]>([]);
    const [scanned, setScanned] = useState(false);

    useEffect(() => {
        let isMounted = true;
        loadDirectory(uuid, '/')
            .then((files) => {
                if (isMounted) {
                    setDetectedFiles(files.map((f) => f.name.toLowerCase()));
                    setScanned(true);
                }
            })
            .catch(() => {
                if (isMounted) setScanned(true);
            });

        return () => {
            isMounted = false;
        };
    }, [uuid]);

    const serverJar = useMemo(() => {
        const jarVar = variables.find((v) => v.envVariable === 'SERVER_JARFILE');
        return jarVar?.serverValue || jarVar?.defaultValue || 'server.jar';
    }, [variables]);

    return useMemo((): SoftwareCapability => {
        const inv = invocation.toLowerCase();
        const jar = serverJar.toLowerCase();
        const files = detectedFiles;

        // 1. Bedrock
        if (files.includes('bedrock_server') || files.includes('bedrock_server.exe') || jar.includes('bedrock') || inv.includes('bedrock') || variables.some((v) => v.envVariable === 'BEDROCK_VERSION')) {
            return {
                softwareName: 'Bedrock Dedicated Server',
                isDetected: true,
                supportsPlugins: false,
                supportsMods: false,
                supportsModpacks: false,
                supportsVanillaTweaks: false,
                isBedrock: true,
                isProxy: false,
                isHybrid: false,
            };
        }

        // 2. Proxies (Velocity / BungeeCord / Waterfall)
        if (files.includes('velocity.toml') || files.includes('waterfall.jar') || files.includes('bungeecord.jar') || jar.includes('velocity') || jar.includes('waterfall') || jar.includes('bungee')) {
            return {
                softwareName: 'Minecraft Proxy',
                isDetected: true,
                supportsPlugins: false,
                supportsMods: false,
                supportsModpacks: false,
                supportsVanillaTweaks: false,
                isBedrock: false,
                isProxy: true,
                isHybrid: false,
            };
        }

        // 3. Hybrid (Mohist / Arclight - Supports BOTH plugins and mods!)
        if (files.includes('mohist.yml') || files.includes('arclight.conf') || jar.includes('mohist') || jar.includes('arclight')) {
            return {
                softwareName: 'Hybrid (Mohist / Arclight)',
                isDetected: true,
                supportsPlugins: true,
                supportsMods: true,
                supportsModpacks: true,
                supportsVanillaTweaks: true,
                isBedrock: false,
                isProxy: false,
                isHybrid: true,
            };
        }

        // 4. Fabric / Quilt
        if (files.includes('fabric-server-launch.jar') || files.includes('quilt-server-launch.jar') || jar.includes('fabric') || jar.includes('quilt') || variables.some((v) => v.envVariable === 'FABRIC_VERSION')) {
            return {
                softwareName: 'Fabric / Quilt',
                isDetected: true,
                supportsPlugins: false,
                supportsMods: true,
                supportsModpacks: true,
                supportsVanillaTweaks: true,
                isBedrock: false,
                isProxy: false,
                isHybrid: false,
            };
        }

        // 5. Forge / NeoForge
        if (files.some((f) => f.includes('forge') || f.includes('neoforge')) || jar.includes('forge') || jar.includes('neoforge') || variables.some((v) => v.envVariable === 'FORGE_VERSION')) {
            return {
                softwareName: 'Forge / NeoForge',
                isDetected: true,
                supportsPlugins: false,
                supportsMods: true,
                supportsModpacks: true,
                supportsVanillaTweaks: true,
                isBedrock: false,
                isProxy: false,
                isHybrid: false,
            };
        }

        // 6. Paper / Purpur / Spigot / Folia / Pufferfish / Leaves / Canvas
        if (
            files.includes('paper.yml') ||
            files.includes('purpur.yml') ||
            files.includes('spigot.yml') ||
            files.includes('bukkit.yml') ||
            files.includes('leaves.yml') ||
            jar.includes('paper') ||
            jar.includes('purpur') ||
            jar.includes('spigot') ||
            jar.includes('folia') ||
            jar.includes('leaves') ||
            jar.includes('pufferfish') ||
            variables.some((v) => ['PAPER_VERSION', 'PURPUR_VERSION', 'SPIGOT_VERSION', 'FOLIA_VERSION', 'MINECRAFT_VERSION'].includes(v.envVariable))
        ) {
            return {
                softwareName: 'Paper / Purpur / Spigot',
                isDetected: true,
                supportsPlugins: true,
                supportsMods: false,
                supportsModpacks: false,
                supportsVanillaTweaks: true,
                isBedrock: false,
                isProxy: false,
                isHybrid: false,
            };
        }

        // 7. Default / Fallback: If plugin folder exists, assume plugin support; if mods folder exists, assume mod support
        const hasModsFolder = files.includes('mods');
        const hasPluginsFolder = files.includes('plugins');

        return {
            softwareName: hasModsFolder && !hasPluginsFolder ? 'Modded Server' : hasPluginsFolder ? 'Paper / Spigot' : 'Vanilla / Standard Server',
            isDetected: scanned,
            supportsPlugins: hasPluginsFolder || !hasModsFolder,
            supportsMods: hasModsFolder,
            supportsModpacks: hasModsFolder,
            supportsVanillaTweaks: true,
            isBedrock: false,
            isProxy: false,
            isHybrid: hasModsFolder && hasPluginsFolder,
        };
    }, [invocation, serverJar, detectedFiles, scanned, variables]);
};

export default useServerSoftwareDetector;
