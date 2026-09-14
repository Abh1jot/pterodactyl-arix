import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/elements/button/index';
import Can from '@/components/elements/Can';
import { ServerContext } from '@/state/server';
import { StopIcon, RefreshIcon, PlayIcon, MinusCircleIcon } from '@heroicons/react/outline';
import { PowerAction } from '@/components/server/console/ServerConsoleContainer';
import { Dialog } from '@/components/elements/dialog';
import { useTranslation } from 'react-i18next';
import GeyserCrossplayButton from '@/components/server/console/GeyserCrossplayButton';
import { useServerSoftwareDetector } from '@/plugins/useServerSoftwareDetector';

interface PowerButtonProps {
    icons?: boolean;
    className?: string;
}

export default ({ className, icons }: PowerButtonProps) => {
    const { t } = useTranslation('arix/utilities');
    const [open, setOpen] = useState(false);
    const status = ServerContext.useStoreState((state) => state.status.value);
    const instance = ServerContext.useStoreState((state) => state.socket.instance);
    const nestId = ServerContext.useStoreState((state) => state.server.data?.nestId);
    const eggName = ServerContext.useStoreState((state) => state.server.data?.eggName || '');
    const softwareCap = useServerSoftwareDetector();

    const killable = status === 'stopping';
    const onButtonClick = (
        action: PowerAction | 'kill-confirmed',
        e: React.MouseEvent<HTMLButtonElement, MouseEvent>
    ): void => {
        e.preventDefault();
        if (action === 'kill') {
            return setOpen(true);
        }

        if (instance) {
            setOpen(false);
            instance.send('set state', action === 'kill-confirmed' ? 'kill' : action);
        }
    };

    useEffect(() => {
        if (status === 'offline') {
            setOpen(false);
        }
    }, [status]);

    // Check if the current server egg actually supports Geyser crossplay
    const isSupported = useMemo(() => {
        if (nestId !== 1) return false;
        const lowerEgg = eggName.toLowerCase();

        // Explicitly unsupported eggs
        if (lowerEgg.includes('bedrock') || lowerEgg.includes('pocketmine') || lowerEgg.includes('nukkit')) return false;
        if (softwareCap.isBedrock) return false;
        if ((lowerEgg === 'vanilla' || lowerEgg.includes('vanilla minecraft')) && !softwareCap.supportsPlugins) return false;
        if ((lowerEgg.includes('forge') && !lowerEgg.includes('neoforge')) && !softwareCap.supportsPlugins) return false;

        const supportedKeywords = [
            'paper', 'purpur', 'spigot', 'bukkit', 'folia', 'pufferfish', 'leaves',
            'bungee', 'waterfall', 'velocity', 'proxy',
            'fabric', 'quilt', 'neoforge', 'sponge',
            'mohist', 'arclight', 'magma', 'catserver'
        ];

        return (
            supportedKeywords.some((k) => lowerEgg.includes(k)) ||
            softwareCap.supportsPlugins ||
            softwareCap.isProxy ||
            softwareCap.softwareName.toLowerCase().includes('fabric') ||
            softwareCap.softwareName.toLowerCase().includes('neoforge')
        );
    }, [nestId, eggName, softwareCap]);

    const computedClassName = (isSupported && className?.includes('grid-cols-3'))
        ? className.replace('grid-cols-3', 'grid-cols-4')
        : className;

    return (
        <div className={computedClassName}>
            <Dialog.Confirm
                open={open}
                hideCloseIcon
                onClose={() => setOpen(false)}
                title={t('forcibly-stop-process')}
                confirm={t('continue')}
                onConfirmed={onButtonClick.bind(this, 'kill-confirmed')}
            >
                {t('forcibly-stopping-alert')}
            </Dialog.Confirm>
            <Can action={'control.start'}>
                <Button.Success
                    className={'flex items-center gap-x-1'}
                    disabled={status !== 'offline'}
                    onClick={onButtonClick.bind(this, 'start')}
                >
                    <PlayIcon className={'w-5'}/> {!icons && t('start')}
                </Button.Success>
            </Can>
            <Can action={'control.restart'}>
                <Button.Text className={'flex items-center gap-x-1'} disabled={!status} onClick={onButtonClick.bind(this, 'restart')}>
                    <RefreshIcon className={'w-5'}/> {!icons && t('restart')}
                </Button.Text>
            </Can>
            <Can action={'control.stop'}>
                <Button.Danger
                    className={'flex items-center gap-x-1'}
                    disabled={status === 'offline'}
                    onClick={onButtonClick.bind(this, killable ? 'kill' : 'stop')}
                >

                    {killable ? <MinusCircleIcon className={'w-5'}/> : <StopIcon className={'w-5'}/>}
                    {!icons && <>{killable ? t('kill') : t('stop')}</>}
                </Button.Danger>
            </Can>
            {isSupported && (
                <Can action={'file.*'}>
                    <GeyserCrossplayButton icons={icons} />
                </Can>
            )}
        </div>
    );
};
