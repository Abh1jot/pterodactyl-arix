import React from 'react';
import { Link } from 'react-router-dom';
import { ServerContext } from '@/state/server';
import { LuAlertTriangle, LuCheckCircle, LuLayers, LuArrowRight } from 'react-icons/lu';
import { SoftwareCapability } from '@/plugins/useServerSoftwareDetector';

interface Props {
    capability: SoftwareCapability;
    feature: 'plugins' | 'mods' | 'modpacks' | 'vanillatweaks';
}

export const SoftwareCompatibilityNotice: React.FC<Props> = ({ capability, feature }) => {
    const id = ServerContext.useStoreState((state) => state.server.data!.id);

    let isCompatible = true;
    let title = '';
    let description = '';
    let recommended = '';

    if (feature === 'plugins') {
        isCompatible = capability.supportsPlugins;
        title = `Server Software Incompatible with Bukkit/Spigot Plugins`;
        description = `Your server is currently running ${capability.softwareName}, which does not support Bukkit, Spigot, or Paper plugins. Plugins will not load or function on this engine.`;
        recommended = `Switch to Paper, Purpur, or Spigot (or a hybrid software like Mohist/Arclight) to use plugins.`;
    } else if (feature === 'mods') {
        isCompatible = capability.supportsMods;
        title = `Server Software Incompatible with Mods`;
        description = `Your server is currently running ${capability.softwareName}, which only supports plugins or vanilla gameplay, not Forge/Fabric mods. .jar mods will not execute.`;
        recommended = `Switch to Fabric, Forge, or NeoForge to install and run mods.`;
    } else if (feature === 'modpacks') {
        isCompatible = capability.supportsModpacks;
        title = `Server Software Incompatible with Modpacks`;
        description = `Modpacks require a modded engine (Forge, NeoForge, or Fabric). Your server is currently identified as running ${capability.softwareName}.`;
        recommended = `Switch your server software to Forge or Fabric in the Version Changer before installing a modpack.`;
    } else if (feature === 'vanillatweaks') {
        isCompatible = capability.supportsVanillaTweaks;
        title = `Vanilla Tweaks Incompatible`;
        description = `Vanilla Tweaks datapacks require a standard Java Edition Minecraft world. Your server is running ${capability.softwareName}.`;
        recommended = `Switch to Paper, Purpur, or Vanilla Java Edition.`;
    }

    if (isCompatible) {
        return (
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-2.5 mb-6 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-emerald-300">
                    <LuCheckCircle className="w-4 h-4 shrink-0 text-emerald-400" />
                    <span>Engine verified: <strong>{capability.softwareName}</strong> is fully compatible with this feature.</span>
                </div>
                <Link
                    to={`/server/${id}/versions`}
                    className="text-emerald-400 hover:text-emerald-200 font-medium inline-flex items-center gap-1"
                >
                    Change Software <LuArrowRight className="w-3 h-3" />
                </Link>
            </div>
        );
    }

    return (
        <div className="bg-amber-500/15 border border-amber-500/40 rounded-2xl p-5 mb-6 shadow-lg backdrop-blur-md">
            <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/30">
                    <LuAlertTriangle className="w-5 h-5" />
                </div>
                <div className="flex-1">
                    <div className="flex items-center gap-2">
                        <h4 className="font-bold text-gray-100 text-sm">{title}</h4>
                        <span className="px-2 py-0.5 text-[10px] font-semibold bg-amber-500/20 text-amber-300 rounded-full border border-amber-500/30">
                            Action Recommended
                        </span>
                    </div>
                    <p className="text-xs text-gray-300 mt-1 leading-relaxed">
                        {description}
                    </p>
                    <p className="text-xs text-amber-200/90 font-medium mt-1.5">
                        👉 {recommended}
                    </p>
                    <div className="mt-4 flex items-center gap-3">
                        <Link
                            to={`/server/${id}/versions`}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-500 text-white text-xs font-semibold rounded-xl shadow-md shadow-primary/20 transition-all"
                        >
                            <LuLayers className="w-4 h-4" />
                            <span>Switch Server Software in Version Changer</span>
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SoftwareCompatibilityNotice;
