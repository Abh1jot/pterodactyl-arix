import { action, Action } from 'easy-peasy';

export interface SiteSettings {
    name: string;
    locale: string;
    arix: {
        logo: string,
        logoLight: string,
        fullLogo: boolean,
        logoHeight: number,
        
        announcement: boolean,
        announcementColor: string,
        announcementIcon: string,
        announcementMessage: string,
        announcementCta: boolean,
        announcementCtaTitle: string,
        announcementCtaLink: string,
        announcementDismissable: boolean,
      
        /* COMPONENTS */
        serverRow: number,
        socialButtons: boolean,
        discordBox: boolean,
      
        statsCards: number,
        sideGraphs: number,
        graphs: number,
      
        dashboardWidgets: string[],
      
        /* SOCIALS */
        discord: string,
        support: string,
      
        /* LAYOUT */
        layout: number,
        searchComponent: number,
        logoPosition: number,
        socialPosition: number,
        loginLayout: number,
      
        /* STYLING */
        background: boolean,
        backgroundImage: string,
        backgroundFaded: 'default' | 'translucent' | 'faded',
        backdrop: boolean,
        backdropPercentage: string,
        defaultMode: string,
        modeToggler: boolean,
        langSwitch: boolean,
        defaultLang: string,
        languageOptions: { key: string; name: string }[],
        copyright: string,
        radiusInput: string,
        borderInput: boolean,
        radiusBox: string,
        flashMessage: number,
        pageTitle: boolean,
        loginBackground: string,
        loginGradient: boolean,

        icon: string,
        
        socials: {
            title: string;
            icon: 'billing' | 'status' | 'support' | 'discord' | 'twitter' | 'instagram' | 'linkedin' | 'youtube' | 'github';
            description: string;
            link: string;
        }[];

        profileType: string,
        ipFlag: boolean;
        lowResourcesAlert: boolean;
        alertLink: string;
        dashboardPage: boolean;
        registration: boolean;

        /* ADDONS */
        plugins_enabled?: boolean;
        plugins_all_minecraft?: boolean;
        plugins_eggs?: number[];
        mods_enabled?: boolean;
        mods_all_minecraft?: boolean;
        mods_eggs?: number[];
        worlds_enabled?: boolean;
        worlds_all_minecraft?: boolean;
        worlds_eggs?: number[];
        vanillatweaks_enabled?: boolean;
        vanillatweaks_all_minecraft?: boolean;
        vanillatweaks_eggs?: number[];
        versions_enabled?: boolean;
        versions_all_minecraft?: boolean;
        versions_eggs?: number[];
        players_enabled?: boolean;
        players_all_minecraft?: boolean;
        players_eggs?: number[];

        /* MINECRAFT PROPERTIES & SERVER ICON */
        properties_enabled?: boolean;
        properties_all_minecraft?: boolean;
        properties_eggs?: number[];
        server_icon_enabled?: boolean;
        server_icon_all_minecraft?: boolean;
        server_icon_eggs?: number[];

        /* BEDROCK CROSSPLAY */
        crossplay_enabled?: boolean;
        crossplay_all_minecraft?: boolean;
        crossplay_eggs?: number[];

        /* BOT & APPLICATION ADDONS */
        env_enabled?: boolean;
        env_all_bots?: boolean;
        env_eggs?: number[];
        packages_enabled?: boolean;
        packages_all_bots?: boolean;
        packages_eggs?: number[];
        bot_templates_enabled?: boolean;
        bot_templates_all_bots?: boolean;
        bot_templates_eggs?: number[];
        git_enabled?: boolean;
        git_all_bots?: boolean;
        git_eggs?: number[];

        /* TRUSTPILOT */
        trustpilot_url?: string;
        trustpilot_button_enabled?: boolean;
        trustpilot_button_text?: string;
        trustpilot_button_position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
        trustpilot_button_bg?: string;
        trustpilot_button_fg?: string;
        trustpilot_button_action?: 'modal' | 'url';
        trustpilot_popup_enabled?: boolean;
        trustpilot_popup_frequency?: number;
        trustpilot_prompt_version?: number;
        trustpilot_popup_title?: string;
        trustpilot_popup_message?: string;
        trustpilot_popup_dismiss?: string;

        /* PAYMENTER BILLING */
        paymenter_enabled?: boolean;
        paymenter_url?: string;
        paymenter_renew_days?: number;
        paymenter_console_banner?: boolean;
        paymenter_show_price?: boolean;

        /* WHMCS BILLING */
        whmcs_enabled?: boolean;
        whmcs_url?: string;

        /* COLORS */
        primary: string,
    };
    recaptcha: {
        method: 'recaptcha' | 'turnstile';
        enabled: boolean;
        siteKey: string;
    };
    turnstile: {
        siteKey: string;
    };
}

export interface SettingsStore {
    data?: SiteSettings;
    setSettings: Action<SettingsStore, SiteSettings>;
}

const settings: SettingsStore = {
    data: undefined,

    setSettings: action((state, payload) => {
        state.data = payload;
    }),
};

export default settings;
