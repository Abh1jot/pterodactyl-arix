import React from 'react';
import { ServerContext } from '@/state/server';
import routes from '@/routers/routes';
import Can from '@/components/elements/Can';
import { ChevronDownIcon } from '@heroicons/react/outline';
import { NavLink, Route, Switch, useRouteMatch } from 'react-router-dom';
import PermissionRoute from '@/components/elements/PermissionRoute';
import Spinner from '@/components/elements/Spinner';
import { NotFound } from '@/components/elements/ScreenBlock';
import TransitionRouter from '@/TransitionRouter';
import { useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ApplicationStore } from '@/state';
import { useStoreState } from 'easy-peasy';

const ICON_MAP: Record<string, number> = {
    heroicons: 0,
    heroiconsFilled: 1,
    lucide: 2,
    remixicon: 3,
    remixiconFilled: 4,
};

const ALL_ROUTES = [
    ...routes.server.general,
    ...routes.server.management,
    ...routes.server.configuration,
];

const shouldDisplayRoute = (route: any, nestId?: number, eggId?: number, arixSettings?: any): boolean => {
    // Dynamic Addon Filtering: Plugins
    if (route.path === '/plugins') {
        if (arixSettings?.plugins_enabled === false || String(arixSettings?.plugins_enabled) === 'false') {
            return false;
        }
        const allowAllMc = arixSettings?.plugins_all_minecraft !== false && String(arixSettings?.plugins_all_minecraft) !== 'false';
        const allowedEggs = (arixSettings?.plugins_eggs || []).map((id: any) => Number(id));
        if (allowAllMc && nestId === 1) return true;
        if (allowedEggs.length > 0 && eggId && allowedEggs.includes(Number(eggId))) return true;
        return false;
    }

    // Dynamic Addon Filtering: Mods
    if (route.path === '/mods') {
        if (arixSettings?.mods_enabled === false || String(arixSettings?.mods_enabled) === 'false') {
            return false;
        }
        const allowAllMc = arixSettings?.mods_all_minecraft !== false && String(arixSettings?.mods_all_minecraft) !== 'false';
        const allowedEggs = (arixSettings?.mods_eggs || []).map((id: any) => Number(id));
        if (allowAllMc && nestId === 1) return true;
        if (allowedEggs.length > 0 && eggId && allowedEggs.includes(Number(eggId))) return true;
        return false;
    }

    // Dynamic Addon Filtering: Modpacks
    if (route.path === '/modpacks') {
        if (arixSettings?.mods_enabled === false || String(arixSettings?.mods_enabled) === 'false') {
            return false;
        }
        const allowAllMc = arixSettings?.mods_all_minecraft !== false && String(arixSettings?.mods_all_minecraft) !== 'false';
        const allowedEggs = (arixSettings?.mods_eggs || []).map((id: any) => Number(id));
        if (allowAllMc && nestId === 1) return true;
        if (allowedEggs.length > 0 && eggId && allowedEggs.includes(Number(eggId))) return true;
        return false;
    }

    // Dynamic Addon Filtering: Worlds
    if (route.path === '/worlds') {
        if (arixSettings?.worlds_enabled === false || String(arixSettings?.worlds_enabled) === 'false') {
            return false;
        }
        const allowAllMc = arixSettings?.worlds_all_minecraft !== false && String(arixSettings?.worlds_all_minecraft) !== 'false';
        const allowedEggs = (arixSettings?.worlds_eggs || []).map((id: any) => Number(id));
        if (allowAllMc && nestId === 1) return true;
        if (allowedEggs.length > 0 && eggId && allowedEggs.includes(Number(eggId))) return true;
        return false;
    }

    // Dynamic Addon Filtering: Vanilla Tweaks
    if (route.path === '/vanillatweaks') {
        if (arixSettings?.vanillatweaks_enabled === false || String(arixSettings?.vanillatweaks_enabled) === 'false') {
            return false;
        }
        const allowAllMc = arixSettings?.vanillatweaks_all_minecraft !== false && String(arixSettings?.vanillatweaks_all_minecraft) !== 'false';
        const allowedEggs = (arixSettings?.vanillatweaks_eggs || []).map((id: any) => Number(id));
        if (allowAllMc && nestId === 1) return true;
        if (allowedEggs.length > 0 && eggId && allowedEggs.includes(Number(eggId))) return true;
        return false;
    }

    // Dynamic Addon Filtering: Version Changer
    if (route.path === '/versions') {
        if (arixSettings?.versions_enabled === false || String(arixSettings?.versions_enabled) === 'false') {
            return false;
        }
        const allowAllMc = arixSettings?.versions_all_minecraft !== false && String(arixSettings?.versions_all_minecraft) !== 'false';
        const allowedEggs = (arixSettings?.versions_eggs || []).map((id: any) => Number(id));
        if (allowAllMc && nestId === 1) return true;
        if (allowedEggs.length > 0 && eggId && allowedEggs.includes(Number(eggId))) return true;
        return false;
    }

    // Dynamic Addon Filtering: Player Manager
    if (route.path === '/players') {
        if (arixSettings?.players_enabled === false || String(arixSettings?.players_enabled) === 'false') {
            return false;
        }
        const allowAllMc = arixSettings?.players_all_minecraft !== false && String(arixSettings?.players_all_minecraft) !== 'false';
        const allowedEggs = (arixSettings?.players_eggs || []).map((id: any) => Number(id));
        if (allowAllMc && nestId === 1) return true;
        if (allowedEggs.length > 0 && eggId && allowedEggs.includes(Number(eggId))) return true;
        return false;
    }

    // Dynamic Addon Filtering: Minecraft server.properties Manager
    if (route.path === '/properties') {
        if (arixSettings?.properties_enabled === false || String(arixSettings?.properties_enabled) === 'false') {
            return false;
        }
        const allowAllMc = arixSettings?.properties_all_minecraft !== false && String(arixSettings?.properties_all_minecraft) !== 'false';
        const allowedEggs = (arixSettings?.properties_eggs || []).map((id: any) => Number(id));
        if (allowAllMc && nestId === 1) return true;
        if (allowedEggs.length > 0 && eggId && allowedEggs.includes(Number(eggId))) return true;
        return false;
    }

    // Dynamic Addon Filtering: Bedrock Crossplay
    if (route.path === '/crossplay') {
        return nestId === 1;
    }

    // Dynamic Addon Filtering: .env Secrets Manager
    if (route.path === '/env') {
        if (arixSettings?.env_enabled === false || String(arixSettings?.env_enabled) === 'false') {
            return false;
        }
        const allowAllBots = arixSettings?.env_all_bots !== false && String(arixSettings?.env_all_bots) !== 'false';
        const allowedEggs = (arixSettings?.env_eggs || []).map((id: any) => Number(id));
        if (allowedEggs.length > 0 && eggId && allowedEggs.includes(Number(eggId))) return true;
        if (allowAllBots && (nestId !== 1 || allowedEggs.length === 0)) return true;
        return false;
    }

    // Dynamic Addon Filtering: Package Manager
    if (route.path === '/packages') {
        if (arixSettings?.packages_enabled === false || String(arixSettings?.packages_enabled) === 'false') {
            return false;
        }
        const allowAllBots = arixSettings?.packages_all_bots !== false && String(arixSettings?.packages_all_bots) !== 'false';
        const allowedEggs = (arixSettings?.packages_eggs || []).map((id: any) => Number(id));
        if (allowedEggs.length > 0 && eggId && allowedEggs.includes(Number(eggId))) return true;
        if (allowAllBots && (nestId !== 1 || allowedEggs.length === 0)) return true;
        return false;
    }

    // Dynamic Addon Filtering: Bot Starter Templates
    if (route.path === '/bot-templates') {
        if (arixSettings?.bot_templates_enabled === false || String(arixSettings?.bot_templates_enabled) === 'false') {
            return false;
        }
        const allowAllBots = arixSettings?.bot_templates_all_bots !== false && String(arixSettings?.bot_templates_all_bots) !== 'false';
        const allowedEggs = (arixSettings?.bot_templates_eggs || []).map((id: any) => Number(id));
        if (allowedEggs.length > 0 && eggId && allowedEggs.includes(Number(eggId))) return true;
        if (allowAllBots && (nestId !== 1 || allowedEggs.length === 0)) return true;
        return false;
    }

    // Dynamic Addon Filtering: Git Auto-Deploy
    if (route.path === '/git') {
        if (arixSettings?.git_enabled === false || String(arixSettings?.git_enabled) === 'false') {
            return false;
        }
        const allowAllBots = arixSettings?.git_all_bots !== false && String(arixSettings?.git_all_bots) !== 'false';
        const allowedEggs = (arixSettings?.git_eggs || []).map((id: any) => Number(id));
        if (allowedEggs.length > 0 && eggId && allowedEggs.includes(Number(eggId))) return true;
        if (allowAllBots && (nestId !== 1 || allowedEggs.length === 0)) return true;
        return false;
    }

    const hasNestMatch = route.nestIds?.includes(nestId ?? 0) || route.nestId === nestId;
    const hasEggMatch = route.eggIds?.includes(eggId ?? 0) || route.eggId === eggId;
    const hasNoRestrictions = !route.eggIds && !route.nestIds && !route.nestId && !route.eggId;
    return hasNestMatch || hasEggMatch || hasNoRestrictions;
};

const useArixSettings = () => {
    const arix = useStoreState((state: ApplicationStore) => state.settings.data!.arix);
    const isDashboardDisabled = String(arix.dashboardPage) === 'false';
    return { isDashboardDisabled, icon: arix.icon, arix };
};

const useServerIds = () => {
    const nestId = ServerContext.useStoreState((state) => state.server.data?.nestId);
    const eggId = ServerContext.useStoreState((state) => state.server.data?.eggId);
    return { nestId, eggId };
};

const usePathBuilder = () => {
    const match = useRouteMatch<{ id: string }>();
    return (value: string, useUrl = false) => {
        const base = (useUrl ? match.url : match.path).replace(/\/*$/, '');
        return `${base}/${value.replace(/^\/+/, '')}`;
    };
};

const getAdjustedPath = (path: string, isDashboardDisabled: boolean) => 
    path === '/console' && isDashboardDisabled ? '/' : path;

const renderIcon = (route: any, iconType: string) => {
    const iconIndex = ICON_MAP[iconType] ?? 0;
    const IconComponent = route.icon?.[iconIndex] ?? route.icon?.[0];
    return typeof IconComponent === 'function' || (typeof IconComponent === 'object' && IconComponent !== null)
        ? <IconComponent size="1.25rem" />
        : null;
};

const NavItem = ({ route }: { route: any }) => {
    const { t } = useTranslation('arix/navigation');
    const { isDashboardDisabled, icon, arix } = useArixSettings();
    const { nestId, eggId } = useServerIds();
    const buildPath = usePathBuilder();

    if (!shouldDisplayRoute(route, nestId, eggId, arix)) return null;

    const path = getAdjustedPath(route.path, isDashboardDisabled);

    const handleContextMenu = (event: React.MouseEvent) => {
        event.preventDefault();
        window.open(`${buildPath(route.path, true)}?floating=true`, '_blank', 'height=500,width=800,left=100,top=100');
    };

    return (
        <NavLink to={buildPath(path, true)} exact={route.exact} onContextMenu={handleContextMenu}>
            {renderIcon(route, icon)}
            <span>{t(route.name)}</span>
        </NavLink>
    );
};

const NavItemWrapper = ({ route }: { route: any }) => {
    const { isDashboardDisabled } = useArixSettings();
    
    if (route.path === '/' && isDashboardDisabled) return null;

    return route.permission ? (
        <Can key={route.path} action={route.permission} matchAny>
            <NavItem route={route} />
        </Can>
    ) : (
        <NavItem route={route} />
    );
};

const RouteList = ({ routes }: { routes: any[] }) => (
    <>
        {routes
            .filter((route) => !!route.name)
            .map((route) => <NavItemWrapper key={route.path} route={route} />)}
    </>
);

const NavigationDropdown = ({ label, routes }: { label: string; routes: any[] }) => (
    <div className="dropdown">
        <span>{label} <ChevronDownIcon className="w-3" /></span>
        <div className="dropdown-body">
            <RouteList routes={routes} />
        </div>
    </div>
);

const NavigationSection = ({ label, routes }: { label: string; routes: any[] }) => {
    
    return (
        <div>
            <span>{label}</span>
            <RouteList routes={routes} />
        </div>
    )
};

export const SubNavigationLinks = () => {
    const { t } = useTranslation('arix/navigation');

    return (
        <>
            <RouteList routes={routes.server.general} />
            <NavigationDropdown label={t('management')} routes={routes.server.management} />
            <NavigationDropdown label={t('configuration')} routes={routes.server.configuration} />
        </>
    );
};

export const Navigation = () => {
    const { t } = useTranslation('arix/navigation');

    return (
        <>
            <NavigationSection label={t('general')} routes={routes.server.general} />
            <NavigationSection label={t('management')} routes={routes.server.management} />
            <NavigationSection label={t('configuration')} routes={routes.server.configuration} />
        </>
    );
};

export const ComponentLoader = () => {
    const location = useLocation();
    const { isDashboardDisabled, arix } = useArixSettings();
    const { nestId, eggId } = useServerIds();
    const buildPath = usePathBuilder();

    return (
        <TransitionRouter>
            <Switch location={location}>
                {ALL_ROUTES.map((route) => {
                    if (!shouldDisplayRoute(route, nestId, eggId, arix)) return null;
                    if (route.path === '/' && isDashboardDisabled) return null;

                    const path = getAdjustedPath(route.path, isDashboardDisabled);
                    const Component = route.component;

                    return (
                        <PermissionRoute key={path} permission={route.permission} path={buildPath(path)} exact>
                            <Spinner.Suspense>
                                <Component />
                            </Spinner.Suspense>
                        </PermissionRoute>
                    );
                })}
                <Route path={'*'} component={NotFound} />
            </Switch>
        </TransitionRouter>
    );
};
