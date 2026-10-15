<?php

namespace Pterodactyl\Http\ViewComposers;

use Illuminate\View\View;
use Pterodactyl\Services\Helpers\AssetHashService;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;

class AssetComposer
{
    /**
     * AssetComposer constructor.
     */
    public function __construct(private AssetHashService $assetHashService, private SettingsRepositoryInterface $settings)
    {
    }

    /**
     * Provide access to the asset service in the views.
     */
    public function compose(View $view): void
    {
        $view->with('asset', $this->assetHashService);
        $view->with('siteConfiguration', [
            'name' => config('app.name') ?? 'Pterodactyl',
            'arix' => [
                /* GENERAL */
                'logo' => $this->settings->get('settings::arix:logo', '/arix/Arix.png'),
                'logoLight' => $this->settings->get('settings::arix:logoLight', '/arix/Arix.png'),
                'fullLogo' => $this->settings->get('settings::arix:fullLogo', false),
                'logoHeight' => $this->settings->get('settings::arix:logoHeight', '32'),
                'discord' => $this->settings->get('settings::arix:discord', '715281172422197300'),
                'support' => $this->settings->get('settings::arix:support', 'https://discord.gg/geCjrRbAwC'),

                /* ANNOUNCEMENT */
                'announcement' => $this->settings->get('settings::arix:announcement', false),
                'announcementColor' => $this->settings->get('settings::arix:announcementColor', '#16aaaa'),
                'announcementIcon' => $this->settings->get('settings::arix:announcementIcon', "megaphone"),
                'announcementMessage' => $this->settings->get('settings::arix:announcementMessage', 'We have a brand new game panel design!'),
                'announcementCta' => $this->settings->get('settings::arix:announcementCta', false),
                'announcementCtaTitle' => $this->settings->get('settings::arix:announcementCtaTitle', 'Buy now!'),
                'announcementCtaLink' => $this->settings->get('settings::arix:announcementCtaLink', '/'),
                'announcementDismissable' => $this->settings->get('settings::arix:announcementDismissable', false),

                /* STYLING */
                'pageTitle' => $this->settings->get('settings::arix:pageTitle', true),

                'background' => $this->settings->get('settings::arix:background', true),
                'backgroundImage' => $this->settings->get('settings::arix:backgroundImage', ''),
                'backgroundImageLight' => $this->settings->get('settings::arix:backgroundImageLight', ''),
                'loginBackground' => $this->settings->get('settings::arix:loginBackground', '/arix/background-login.png'),
                'backgroundFaded' => $this->settings->get('settings::arix:backgroundFaded', 'default'),

                'backdrop' => $this->settings->get('settings::arix:backdrop', false),
                'backdropPercentage' => $this->settings->get('settings::arix:backdropPercentage', 100),
                
                'radiusInput' => $this->settings->get('settings::arix:radiusInput', 7),
                'radiusBox' => $this->settings->get('settings::arix:radiusBox', 10),
                'borderInput' => $this->settings->get('settings::arix:borderInput', true),

                'flashMessage' => $this->settings->get('settings::arix:flashMessage', 1),

                'font' => $this->settings->get('settings::arix:font', 'default'),
                'icon' => $this->settings->get('settings::arix:icon', 'heroicons'),

                /* LAYOUTS */
                'layout' => $this->settings->get('settings::arix:layout', 1),
                'searchComponent' => $this->settings->get('settings::arix:searchComponent', 1),

                'logoPosition' => $this->settings->get('settings::arix:logoPosition', 1),
                'socialPosition' => $this->settings->get('settings::arix:socialPosition', 1),
                'loginLayout' => $this->settings->get('settings::arix:loginLayout', 1),

                /* COMPONENTS */
                'serverRow' => $this->settings->get('settings::arix:serverRow', 1),
                'statsCards' => $this->settings->get('settings::arix:statsCards', 2),
                'sideGraphs' => $this->settings->get('settings::arix:sideGraphs', 2),
                'graphs' => $this->settings->get('settings::arix:graphs', 2),

                /* DASHBOARD WIDGETS */
                'dashboardWidgets' => json_decode($this->settings->get('settings::arix:dashboardWidgets', '[]'), true),

                /* COLORS DARKMODE */
                'primary' => $this->settings->get('settings::arix:primary', '#4A35CF'),
                
                'successText' => $this->settings->get('settings::arix:successText', '#E1FFD8'),
                'successBorder' => $this->settings->get('settings::arix:successBorder', '#56AA2B'),
                'successBackground' => $this->settings->get('settings::arix:successBackground', '#3D8F1F'),

                'dangerText' => $this->settings->get('settings::arix:dangerText', '#FFD8D8'),
                'dangerBorder' => $this->settings->get('settings::arix:dangerBorder', '#AA2A2A'),
                'dangerBackground' => $this->settings->get('settings::arix:dangerBackground', '#8F1F20'),

                'secondaryText' => $this->settings->get('settings::arix:secondaryText', '#B2B2C1'),
                'secondaryBorder' => $this->settings->get('settings::arix:secondaryBorder', '#42425B'),
                'secondaryBackground' => $this->settings->get('settings::arix:secondaryBackground', '#2B2B40'),

                'gray50' => $this->settings->get('settings::arix:gray50', '#F4F4F4'),
                'gray100' => $this->settings->get('settings::arix:gray100', '#D5D5DB'),
                'gray200' => $this->settings->get('settings::arix:gray200', '#B2B2C1'),
                'gray300' => $this->settings->get('settings::arix:gray300', '#8282A4'),
                'gray400' => $this->settings->get('settings::arix:gray400', '#5E5E7F'),
                'gray500' => $this->settings->get('settings::arix:gray500', '#42425B'),
                'gray600' => $this->settings->get('settings::arix:gray600', '#2B2B40'),
                'gray700' => $this->settings->get('settings::arix:gray700', '#1D1D37'),
                'gray800' => $this->settings->get('settings::arix:gray800', '#0B0D2A'),
                'gray900' => $this->settings->get('settings::arix:gray900', '#040519'),

                /* COLORS LIGHTMODE */
                'lightmode_primary' => $this->settings->get('settings::arix:lightmode_primary', '#4A35CF'),
                
                'lightmode_successText' => $this->settings->get('settings::arix:lightmode_successText', '#E1FFD8'),
                'lightmode_successBorder' => $this->settings->get('settings::arix:lightmode_successBorder', '#56AA2B'),
                'lightmode_successBackground' => $this->settings->get('settings::arix:lightmode_successBackground', '#3D8F1F'),

                'lightmode_dangerText' => $this->settings->get('settings::arix:lightmode_dangerText', '#FFD8D8'),
                'lightmode_dangerBorder' => $this->settings->get('settings::arix:lightmode_dangerBorder', '#AA2A2A'),
                'lightmode_dangerBackground' => $this->settings->get('settings::arix:lightmode_dangerBackground', '#8F1F20'),

                'lightmode_secondaryText' => $this->settings->get('settings::arix:lightmode_secondaryText', '#46464D'),
                'lightmode_secondaryBorder' => $this->settings->get('settings::arix:lightmode_secondaryBorder', '#C0C0D3'),
                'lightmode_secondaryBackground' => $this->settings->get('settings::arix:lightmode_secondaryBackground', '#A6A7BD'),

                'lightmode_gray50' => $this->settings->get('settings::arix:lightmode_gray50', '#141415'),
                'lightmode_gray100' => $this->settings->get('settings::arix:lightmode_gray100', '#27272C'),
                'lightmode_gray200' => $this->settings->get('settings::arix:lightmode_gray200', '#46464D'),
                'lightmode_gray300' => $this->settings->get('settings::arix:lightmode_gray300', '#626272'),
                'lightmode_gray400' => $this->settings->get('settings::arix:lightmode_gray400', '#757689'),
                'lightmode_gray500' => $this->settings->get('settings::arix:lightmode_gray500', '#A6A7BD'),
                'lightmode_gray600' => $this->settings->get('settings::arix:lightmode_gray600', '#C0C0D3'),
                'lightmode_gray700' => $this->settings->get('settings::arix:lightmode_gray700', '#E7E7EF'),
                'lightmode_gray800' => $this->settings->get('settings::arix:lightmode_gray800', '#F0F1F5'),
                'lightmode_gray900' => $this->settings->get('settings::arix:lightmode_gray900', '#FFFFFF'),

                /* META DATA */
                'meta_color' => $this->settings->get('settings::arix:meta_color', '#4a35cf'),
                'meta_title' => $this->settings->get('settings::arix:meta_title', 'Pterodactyl Panel'),
                'meta_description' => $this->settings->get('settings::arix:meta_description', 'Our official Pterodactyl panel'),
                'meta_image' => $this->settings->get('settings::arix:meta_image', '/arix/meta-tags.png'),
                'meta_favicon' => $this->settings->get('settings::arix:meta_favicon', '/arix/Arix.png'),

                /* EMAIL */
                'mail_color' => $this->settings->get('settings::arix:mail_color', '#4a35cf'),
                'mail_backgroundColor' => $this->settings->get('settings::arix:mail_backgroundColor', '#F5F5FF'),
                'mail_logo' => $this->settings->get('settings::arix:mail_logo', ''),
                'mail_logoFull' => $this->settings->get('settings::arix:mail_logoFull', false),
                'mail_mode' => $this->settings->get('settings::arix:mail_mode', 'light'),

                'mail_discord' => $this->settings->get('settings::arix:mail_discord', ''),
                'mail_twitter' => $this->settings->get('settings::arix:mail_twitter', 'https://x.com'),
                'mail_facebook' => $this->settings->get('settings::arix:mail_facebook', 'https://facebook.com'),
                'mail_instagram' => $this->settings->get('settings::arix:mail_instagram', 'https://instagram.com'),
                'mail_linkedin' => $this->settings->get('settings::arix:mail_linkedin', 'https://linkedin.com'),
                'mail_youtube' => $this->settings->get('settings::arix:mail_youtube', 'https://youtube.com'),

                'mail_status' => $this->settings->get('settings::arix:mail_status', ''),
                'mail_billing' => $this->settings->get('settings::arix:mail_billing', ''),
                'mail_support' => $this->settings->get('settings::arix:mail_support', ''),

                /* Advanced */
                'profileType'       => $this->settings->get('settings::arix:profileType', 'gravatar'),
                'modeToggler'       => $this->settings->get('settings::arix:modeToggler', true),
                'langSwitch'        => $this->settings->get('settings::arix:langSwitch', true),
                'defaultLang'      => $this->settings->get('settings::arix:defaultLang', 'en'),
                'languageOptions'    => json_decode($this->settings->get('settings::arix:languageOptions', '[{"key":"en","name":"English"}]'), true) ?? [['key' => 'en', 'name' => 'English']],
                'ipFlag'            => $this->settings->get('settings::arix:ipFlag', true),
                'lowResourcesAlert' => $this->settings->get('settings::arix:lowResourcesAlert', false),
                'alertLink'         => $this->settings->get('settings::arix:alertLink', ''),
                'dashboardPage'       => $this->settings->get('settings::arix:dashboardPage', true),
                'registration'     => filter_var($this->settings->get('settings::arix:registration', config('arix.registration', true)), FILTER_VALIDATE_BOOLEAN),
                'defaultMode' => $this->settings->get('settings::arix:defaultMode', 'darkmode'),
                'copyright' => $this->settings->get('settings::arix:copyright', 'Powered by Azion Cloud'),

                /* SOCIALS */
                'socials' => json_decode($this->settings->get('settings::arix:socials', '[]'), true),
                'socialButtons' => $this->settings->get('settings::arix:socialButtons', false),
                'discordBox' => $this->settings->get('settings::arix:discordBox', true),

                /* ADDONS */
                'plugins_enabled' => $this->settings->get('settings::arix:plugins_enabled', 'true') === 'true',
                'plugins_all_minecraft' => $this->settings->get('settings::arix:plugins_all_minecraft', 'true') === 'true',
                'plugins_eggs' => json_decode($this->settings->get('settings::arix:plugins_eggs', '[]'), true) ?? [],

                'mods_enabled' => $this->settings->get('settings::arix:mods_enabled', 'true') === 'true',
                'mods_all_minecraft' => $this->settings->get('settings::arix:mods_all_minecraft', 'true') === 'true',
                'mods_eggs' => json_decode($this->settings->get('settings::arix:mods_eggs', '[]'), true) ?? [],

                'worlds_enabled' => $this->settings->get('settings::arix:worlds_enabled', 'true') === 'true',
                'worlds_all_minecraft' => $this->settings->get('settings::arix:worlds_all_minecraft', 'true') === 'true',
                'worlds_eggs' => json_decode($this->settings->get('settings::arix:worlds_eggs', '[]'), true) ?? [],

                'vanillatweaks_enabled' => $this->settings->get('settings::arix:vanillatweaks_enabled', 'true') === 'true',
                'vanillatweaks_all_minecraft' => $this->settings->get('settings::arix:vanillatweaks_all_minecraft', 'true') === 'true',
                'vanillatweaks_eggs' => json_decode($this->settings->get('settings::arix:vanillatweaks_eggs', '[]'), true) ?? [],

                'versions_enabled' => $this->settings->get('settings::arix:versions_enabled', 'true') === 'true',
                'versions_all_minecraft' => $this->settings->get('settings::arix:versions_all_minecraft', 'true') === 'true',
                'versions_eggs' => json_decode($this->settings->get('settings::arix:versions_eggs', '[]'), true) ?? [],

                'players_enabled' => $this->settings->get('settings::arix:players_enabled', 'true') === 'true',
                'players_all_minecraft' => $this->settings->get('settings::arix:players_all_minecraft', 'true') === 'true',
                'players_eggs' => json_decode($this->settings->get('settings::arix:players_eggs', '[]'), true) ?? [],

                /* BOT & APPLICATION ADDONS */
                'env_enabled' => $this->settings->get('settings::arix:env_enabled', 'true') === 'true',
                'env_all_bots' => $this->settings->get('settings::arix:env_all_bots', 'true') === 'true',
                'env_eggs' => json_decode($this->settings->get('settings::arix:env_eggs', '[]'), true) ?? [],

                'packages_enabled' => $this->settings->get('settings::arix:packages_enabled', 'true') === 'true',
                'packages_all_bots' => $this->settings->get('settings::arix:packages_all_bots', 'true') === 'true',
                'packages_eggs' => json_decode($this->settings->get('settings::arix:packages_eggs', '[]'), true) ?? [],

                'bot_templates_enabled' => $this->settings->get('settings::arix:bot_templates_enabled', 'true') === 'true',
                'bot_templates_all_bots' => $this->settings->get('settings::arix:bot_templates_all_bots', 'true') === 'true',
                'bot_templates_eggs' => json_decode($this->settings->get('settings::arix:bot_templates_eggs', '[]'), true) ?? [],

                'git_enabled' => $this->settings->get('settings::arix:git_enabled', 'true') === 'true',
                'git_all_bots' => $this->settings->get('settings::arix:git_all_bots', 'true') === 'true',
                'git_eggs' => json_decode($this->settings->get('settings::arix:git_eggs', '[]'), true) ?? [],

                /* MINECRAFT PROPERTIES & SERVER ICON */
                'properties_enabled' => $this->settings->get('settings::arix:properties_enabled', 'true') === 'true',
                'properties_all_minecraft' => $this->settings->get('settings::arix:properties_all_minecraft', 'true') === 'true',
                'properties_eggs' => json_decode($this->settings->get('settings::arix:properties_eggs', '[]'), true) ?? [],

                'server_icon_enabled' => $this->settings->get('settings::arix:server_icon_enabled', 'true') === 'true',
                'server_icon_all_minecraft' => $this->settings->get('settings::arix:server_icon_all_minecraft', 'true') === 'true',
                'server_icon_eggs' => json_decode($this->settings->get('settings::arix:server_icon_eggs', '[]'), true) ?? [],

                /* BEDROCK CROSSPLAY */
                'crossplay_enabled' => $this->settings->get('settings::arix:crossplay_enabled', 'false') === 'true',
                'crossplay_all_minecraft' => $this->settings->get('settings::arix:crossplay_all_minecraft', 'true') === 'true',
                'crossplay_eggs' => json_decode($this->settings->get('settings::arix:crossplay_eggs', '[]'), true) ?? [],

                /* TRUSTPILOT */
                'trustpilot_url' => $this->settings->get('settings::arix:trustpilot_url', ''),
                'trustpilot_button_enabled' => $this->settings->get('settings::arix:trustpilot_button_enabled', 'true') === 'true',
                'trustpilot_button_text' => $this->settings->get('settings::arix:trustpilot_button_text', 'Review us on Trustpilot'),
                'trustpilot_button_position' => $this->settings->get('settings::arix:trustpilot_button_position', 'bottom-right'),
                'trustpilot_button_bg' => $this->settings->get('settings::arix:trustpilot_button_bg', '#00b67a'),
                'trustpilot_button_fg' => $this->settings->get('settings::arix:trustpilot_button_fg', '#ffffff'),
                'trustpilot_button_action' => $this->settings->get('settings::arix:trustpilot_button_action', 'modal'),
                'trustpilot_popup_enabled' => $this->settings->get('settings::arix:trustpilot_popup_enabled', 'true') === 'true',
                'trustpilot_popup_frequency' => max(1, (int) $this->settings->get('settings::arix:trustpilot_popup_frequency', 7)),
                'trustpilot_prompt_version' => (int) $this->settings->get('settings::arix:trustpilot_prompt_version', 1),
                'trustpilot_popup_title' => $this->settings->get('settings::arix:trustpilot_popup_title', 'Enjoying our server hosting?'),
                'trustpilot_popup_message' => $this->settings->get('settings::arix:trustpilot_popup_message', 'We would really appreciate it if you could take 30 seconds to leave us a quick review on Trustpilot!'),
                'trustpilot_popup_dismiss' => $this->settings->get('settings::arix:trustpilot_popup_dismiss', 'Maybe Later'),

                /* PAYMENTER BILLING */
                'paymenter_enabled' => $this->settings->get('settings::arix:paymenter_enabled', 'false') === 'true' || $this->settings->get('settings::arix:paymenter_enabled') === true,
                'paymenter_url' => rtrim($this->settings->get('settings::arix:paymenter_url', ''), '/'),
                'paymenter_renew_days' => (int) $this->settings->get('settings::arix:paymenter_renew_days', 6),
                'paymenter_console_banner' => $this->settings->get('settings::arix:paymenter_console_banner', 'true') === 'true' || $this->settings->get('settings::arix:paymenter_console_banner') === true,
                'paymenter_show_price' => $this->settings->get('settings::arix:paymenter_show_price', 'true') === 'true' || $this->settings->get('settings::arix:paymenter_show_price') === true,

                /* WHMCS BILLING */
                'whmcs_enabled' => $this->settings->get('settings::arix:whmcs_enabled', 'false') === 'true' || $this->settings->get('settings::arix:whmcs_enabled') === true,
                'whmcs_url' => rtrim($this->settings->get('settings::arix:whmcs_url', ''), '/'),

                /* AUTO SUSPENSION */
                'suspension_enabled' => $this->settings->get('settings::arix:suspension_enabled', 'true') === 'true' || $this->settings->get('settings::arix:suspension_enabled') === true,
            ],
            'locale' => config('app.locale') ?? 'en',
            'recaptcha' => [
                'enabled' => config('recaptcha.enabled', false),
                'method' => config('recaptcha.method', 'recaptcha'),
                'siteKey' => config('recaptcha.website_key') ?? '',
            ],
            'turnstile' => [
                'siteKey' => config('turnstile.site_key') ?? '',
            ],
        ]);
    }
}
