<?php

return [
        /* GENERAL */
        'logo' => '/arix/Arix.png',
        'logoLight' => '/arix/Arix.png',
        'fullLogo' => false,
        'logoHeight' => '32',
        'discord' => '715281172422197300',
        'support' => 'https://discord.gg/geCjrRbAwC',

        /* ANNOUNCEMENT */
        'announcement' => false,
        'announcementColor' => '#16aaaa',
        'announcementIcon' => "megaphone",
        'announcementMessage' => 'We have a brand new game panel design!',
        'announcementCta' => false,
        'announcementCtaTitle' => 'Buy now!',
        'announcementCtaLink' => '/',
        'announcementDismissable' => false,

        /* STYLING */
        'pageTitle' => true,

        'background' => true,
        'backgroundImage' => '',
        'backgroundImageLight' => '',
        'loginBackground' => '/arix/background-login.png',
        'backgroundFaded' => 'default',

        'backdrop' => false,
        'backdropPercentage' => 100,
        
        'radiusInput' => 7,
        'radiusBox' => 10,
        'borderInput' => true,

        'flashMessage' => 1,

        'font' => 'default',
        'icon' => 'heroicons',

        /* LAYOUTS */
        'layout' => 1,
        'searchComponent' => 1,

        'logoPosition' => 1,
        'socialPosition' => 1,
        'loginLayout' => 1,

        /* COMPONENTS */
        'serverRow' => 1,
        'statsCards' => 2,
        'sideGraphs' => 2,
        'graphs' => 2,

        /* DASHBOARD WIDGETS */
        'dashboardWidgets' => [],

        /* COLORS DARKMODE */
        'primary' => '#4A35CF',
        
        'successText' => '#E1FFD8',
        'successBorder' => '#56AA2B',
        'successBackground' => '#3D8F1F',

        'dangerText' => '#FFD8D8',
        'dangerBorder' => '#AA2A2A',
        'dangerBackground' => '#8F1F20',

        'secondaryText' => '#B2B2C1',
        'secondaryBorder' => '#42425B',
        'secondaryBackground' => '#2B2B40',

        'gray50' => '#F4F4F4',
        'gray100' => '#D5D5DB',
        'gray200' => '#B2B2C1',
        'gray300' => '#8282A4',
        'gray400' => '#5E5E7F',
        'gray500' => '#42425B',
        'gray600' => '#2B2B40',
        'gray700' => '#1D1D37',
        'gray800' => '#0B0D2A',
        'gray900' => '#040519',

        /* COLORS LIGHTMODE */
        'lightmode_primary' => '#4A35CF',
        
        'lightmode_successText' => '#E1FFD8',
        'lightmode_successBorder' => '#56AA2B',
        'lightmode_successBackground' => '#3D8F1F',

        'lightmode_dangerText' => '#FFD8D8',
        'lightmode_dangerBorder' => '#AA2A2A',
        'lightmode_dangerBackground' => '#8F1F20',

        'lightmode_secondaryText' => '#46464D',
        'lightmode_secondaryBorder' => '#C0C0D3',
        'lightmode_secondaryBackground' => '#A6A7BD',

        'lightmode_gray50' => '#141415',
        'lightmode_gray100' => '#27272C',
        'lightmode_gray200' => '#46464D',
        'lightmode_gray300' => '#626272',
        'lightmode_gray400' => '#757689',
        'lightmode_gray500' => '#A6A7BD',
        'lightmode_gray600' => '#C0C0D3',
        'lightmode_gray700' => '#E7E7EF',
        'lightmode_gray800' => '#F0F1F5',
        'lightmode_gray900' => '#FFFFFF',

        /* META DATA */
        'meta_color' => '#4a35cf',
        'meta_title' => 'Pterodactyl Panel',
        'meta_description' => 'Our official Pterodactyl panel',
        'meta_image' => '/arix/meta-tags.png',
        'meta_favicon' => '/arix/Arix.png',

        /* EMAIL */
        'mail_color' => '#4a35cf',
        'mail_backgroundColor' => '#F5F5FF',
        'mail_logo' => '',
        'mail_logoFull' => false,
        'mail_mode' => 'light',
        'mail_discord' => '',
        'mail_twitter' => '',
        'mail_facebook' => '',
        'mail_instagram' => '',
        'mail_linkedin' => '',
        'mail_youtube' => '',

        'mail_status' => '',
        'mail_billing' => '',
        'mail_support' => '',
        
        /* Advanced */
        'profileType'       => 'gravatar',
        'modeToggler'       => true,
        'langSwitch'        => true,
        'ipFlag'            => true,
        'lowResourcesAlert' => false,
        'alertLink'         => '',
        'dashboardPage'       => true,
        'registration'     => true,
        'defaultMode' => 'darkmode',
        'copyright' => 'Powered by Azion Cloud',

        /* SOCIALS */
        'socials' => [],
        'socialButtons' => false,
        'discordBox' => true,

        /* PAYMENTER BILLING */
        'paymenter_enabled' => false,
        'paymenter_url' => '',
        'paymenter_api_key' => '',
        'paymenter_renew_days' => 6,
        'paymenter_console_banner' => true,
        'paymenter_show_price' => true,

        /* WHMCS BILLING */
        'whmcs_enabled' => false,
        'whmcs_url' => '',
        'whmcs_api_identifier' => '',
        'whmcs_api_secret' => '',
        'whmcs_renew_days' => 6,
        'whmcs_currency' => 'INR',

        /* BOT & APPLICATION ADDONS */
        'env_enabled' => true,
        'env_all_bots' => true,
        'env_eggs' => [],

        'packages_enabled' => true,
        'packages_all_bots' => true,
        'packages_eggs' => [],

        'bot_templates_enabled' => true,
        'bot_templates_all_bots' => true,
        'bot_templates_eggs' => [],

        'git_enabled' => true,
        'git_all_bots' => true,
        'git_eggs' => [],

        /* MINECRAFT PROPERTIES & SERVER ICON */
        'properties_enabled' => true,
        'properties_all_minecraft' => true,
        'properties_eggs' => [],

        'server_icon_enabled' => true,
        'server_icon_all_minecraft' => true,
        'server_icon_eggs' => [],

        /* AUTO SUSPENSION & AUTO DELETION */
        'suspension_enabled' => true,
        'suspension_deletion_days' => 7,
        'suspension_warning_days' => 1,
        'suspension_notify_user' => true,
        'suspension_notify_delete' => true,
        'suspension_default_billing_url' => '',
];