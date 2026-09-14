import React, { useEffect, useState } from 'react';
import { ServerContext } from '@/state/server';
import loadDirectory from '@/api/server/files/loadDirectory';
import { GeyserLogo } from '@/components/server/versions/SoftwareLogos';
import GeyserCrossplayModal from './GeyserCrossplayModal';

export const GeyserCrossplayButton: React.FC = () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const nestId = ServerContext.useStoreState((state) => state.server.data?.nestId);
    const [open, setOpen] = useState(false);
    const [isInstalled, setIsInstalled] = useState(false);

    const checkCrossplayStatus = async () => {
        try {
            // Check /plugins
            const pluginFiles = await loadDirectory(uuid, '/plugins').catch(() => []);
            const hasGeyserPlugin = pluginFiles.some(
                (f) => f.name.toLowerCase().includes('geyser') && f.name.endsWith('.jar')
            );

            if (hasGeyserPlugin) {
                setIsInstalled(true);
                return;
            }

            // Check /mods for Fabric/NeoForge
            const modFiles = await loadDirectory(uuid, '/mods').catch(() => []);
            const hasGeyserMod = modFiles.some(
                (f) => f.name.toLowerCase().includes('geyser') && f.name.endsWith('.jar')
            );

            setIsInstalled(hasGeyserMod);
        } catch {
            setIsInstalled(false);
        }
    };

    useEffect(() => {
        if (nestId === 1) {
            checkCrossplayStatus();
        }
    }, [uuid, nestId]);

    // Only display for Minecraft servers (nestId 1)
    if (nestId !== 1) {
        return null;
    }

    return (
        <>
            {isInstalled ? (
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className="flex items-center gap-x-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 transition-all duration-200"
                    title="Bedrock Crossplay is active"
                >
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <GeyserLogo className="w-4 h-4" />
                    <span className="hidden sm:inline">Crossplay Active</span>
                </button>
            ) : (
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className="flex items-center gap-x-1.5 px-3 py-1 text-xs font-semibold rounded-md bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-sm transition-all duration-200"
                    title="Enable Bedrock Edition Crossplay"
                >
                    <GeyserLogo className="w-4 h-4" />
                    <span>Bedrock Crossplay</span>
                </button>
            )}

            <GeyserCrossplayModal
                visible={open}
                onDismissed={() => {
                    setOpen(false);
                    checkCrossplayStatus();
                }}
            />
        </>
    );
};

export default GeyserCrossplayButton;
