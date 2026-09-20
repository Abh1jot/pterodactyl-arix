import React, { useEffect, useState } from 'react';
import { ServerContext } from '@/state/server';
import { DeviceMobileIcon } from '@heroicons/react/outline';
import GeyserCrossplayModal from '@/components/server/console/GeyserCrossplayModal';
import loadDirectory from '@/api/server/files/loadDirectory';
import classNames from 'classnames';
import { useStoreState } from 'easy-peasy';
import { ApplicationStore } from '@/state';

interface Props {
    icons?: boolean;
    className?: string;
}

export const GeyserCrossplayButton: React.FC<Props> = ({ className }) => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const eggName = ServerContext.useStoreState((state) => state.server.data?.eggName || '');
    const arixSettings = useStoreState((state: ApplicationStore) => state.settings.data?.arix);
    const [open, setOpen] = useState(false);
    const [isInstalled, setIsInstalled] = useState(false);

    const isEnabled = Boolean(arixSettings?.crossplay_enabled && String(arixSettings?.crossplay_enabled) !== 'false');

    useEffect(() => {
        if (!isEnabled) return;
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
    }, [uuid, eggName, isEnabled]);

    if (!isEnabled) {
        return null;
    }

    return (
        <>
            <button
                type="button"
                onClick={() => setOpen(true)}
                title={isInstalled ? 'Bedrock Crossplay (Active)' : 'Enable Bedrock Crossplay'}
                className={classNames(
                    'px-3.5 py-2 inline-flex items-center justify-center gap-x-1.5 rounded-component text-sm font-medium transition-all duration-150 select-none shadow-sm',
                    isInstalled
                        ? 'bg-success-200 text-success-50 hover:bg-success-100 hover:text-success-50 border-success-100 border-[1px]'
                        : 'bg-arix text-white/90 hover:text-white hover:opacity-90 border border-white/10',
                    className
                )}
            >
                <div className="relative flex items-center justify-center flex-shrink-0">
                    <DeviceMobileIcon className={classNames('w-5 h-5', isInstalled ? 'text-success-50' : 'text-white')} />
                    {isInstalled && (
                        <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                    )}
                </div>
                <span className="whitespace-nowrap font-medium text-xs md:text-sm">
                    {isInstalled ? 'Bedrock Crossplay Active' : 'Enable Bedrock Crossplay'}
                </span>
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
