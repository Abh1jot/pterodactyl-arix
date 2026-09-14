import React, { useEffect, useState } from 'react';
import { ServerContext } from '@/state/server';
import { LuGlobe } from 'react-icons/lu';
import GeyserCrossplayModal from '@/components/server/console/GeyserCrossplayModal';
import loadDirectory from '@/api/server/files/loadDirectory';
import classNames from 'classnames';

interface Props {
    icons?: boolean;
    className?: string;
}

export const GeyserCrossplayButton: React.FC<Props> = ({ icons, className }) => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const eggName = ServerContext.useStoreState((state) => state.server.data?.eggName || '');
    const [open, setOpen] = useState(false);
    const [isInstalled, setIsInstalled] = useState(false);

    useEffect(() => {
        const checkInstall = async () => {
            try {
                const lower = eggName.toLowerCase();
                const dir = lower.includes('fabric') || lower.includes('neoforge') ? '/mods' : '/plugins';
                const files = await loadDirectory(uuid, dir);
                const hasGeyser = files.some((f) => f.name.toLowerCase().includes('geyser') && f.name.endsWith('.jar'));
                setIsInstalled(hasGeyser);
            } catch {
                setIsInstalled(false);
            }
        };

        checkInstall();
    }, [uuid, eggName]);

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                title={isInstalled ? 'Bedrock/Mobile Crossplay (Active)' : 'Enable Bedrock/Mobile Players Crossplay'}
                className={classNames(
                    'flex items-center justify-center gap-x-1.5 px-3 py-2 rounded font-medium text-xs transition-all duration-200 shadow-sm select-none',
                    isInstalled
                        ? 'bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600/30 border border-emerald-500/30'
                        : 'bg-gray-600/70 text-gray-200 hover:bg-gray-600 hover:text-white border border-gray-500/30',
                    className
                )}
            >
                <div className="relative flex items-center justify-center">
                    <LuGlobe className={classNames('w-4 h-4', isInstalled ? 'text-emerald-400' : 'text-sky-400')} />
                    {isInstalled && (
                        <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    )}
                </div>
                {!icons && <span className="whitespace-nowrap truncate">{isInstalled ? 'Bedrock/Mobile Active' : 'Bedrock/Mobile'}</span>}
            </button>

            {open && (
                <GeyserCrossplayModal
                    open={open}
                    onClose={() => setOpen(false)}
                    onStatusChange={(installed) => setIsInstalled(installed)}
                />
            )}
        </>
    );
};

export default GeyserCrossplayButton;
