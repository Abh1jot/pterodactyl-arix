<?php

namespace Pterodactyl\Services\Arix;

use Pterodactyl\Models\User;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;

class MailComposerService
{
    public function __construct(private SettingsRepositoryInterface $settings)
    {
    }

    /**
     * Compile the final HTML string for a recipient, applying template wrapping and placeholder substitution.
     */
    public function compileForUser(string $contentHtml, ?User $user = null, array $customSettings = []): string
    {
        $settings = array_merge($this->getAllMailSettings(), $customSettings);

        // If the content is already a complete standalone HTML document (e.g. imported from Stripo/BeeFree)
        $isFullDocument = (stripos($contentHtml, '<!DOCTYPE') !== false || stripos($contentHtml, '<html') !== false);

        if (!$isFullDocument) {
            $compiled = $this->wrapInMasterLayout($contentHtml, $settings);
        } else {
            $compiled = $contentHtml;
        }

        return $this->replacePlaceholders($compiled, $user, $settings);
    }

    /**
     * Retrieve all Arix mail branding settings.
     */
    public function getAllMailSettings(): array
    {
        return [
            'brand_name'          => $this->settings->get('settings::arix:mail_brand_name', config('app.name', 'Pterodactyl')),
            'brand_color'         => $this->settings->get('settings::arix:mail_color', config('arix.mail_color', '#4a35cf')),
            'logo_url'            => $this->settings->get('settings::arix:mail_logo', config('arix.mail_logo', '')),
            'header_title'        => $this->settings->get('settings::arix:mail_header_title', 'Official Notification'),
            'header_banner_url'   => $this->settings->get('settings::arix:mail_header_banner_url', ''),
            'footer_copyright'    => $this->settings->get('settings::arix:mail_footer_copyright', 'All rights reserved.'),
            'footer_disclaimer'   => $this->settings->get('settings::arix:mail_footer_disclaimer', 'You are receiving this email because you have an account registered on our service.'),
            'support_url'         => $this->settings->get('settings::arix:mail_support', config('arix.mail_support', '')),
            'discord_url'         => $this->settings->get('settings::arix:mail_discord', config('arix.mail_discord', '')),
            'default_from_name'   => $this->settings->get('settings::arix:mail_default_from_name', config('mail.from.name', 'Server Admin')),
            'default_reply_to'    => $this->settings->get('settings::arix:mail_default_reply_to', ''),
            'batch_size'          => (int) $this->settings->get('settings::arix:mail_batch_size', 50),
            'batch_pause_seconds' => (int) $this->settings->get('settings::arix:mail_batch_pause_seconds', 1),
            'year'                => date('Y'),
        ];
    }

    /**
     * Replace all dynamic tags with user & panel data.
     */
    public function replacePlaceholders(string $text, ?User $user = null, array $settings = []): string
    {
        $panelName = config('app.name', 'Pterodactyl');
        $panelUrl  = rtrim(config('app.url', 'http://localhost'), '/');

        $username    = $user ? $user->username : 'ValuedUser';
        $email       = $user ? $user->email : 'user@example.com';
        $firstName   = $user ? ($user->name_first ?: $user->username) : 'Valued';
        $lastName    = $user ? ($user->name_last ?: '') : 'Customer';
        $serverCount = $user ? (isset($user->servers_count) ? $user->servers_count : $user->servers()->count()) : 1;

        $replacements = [
            '{{user_name}}'      => htmlspecialchars($username, ENT_QUOTES, 'UTF-8'),
            '{{user_email}}'     => htmlspecialchars($email, ENT_QUOTES, 'UTF-8'),
            '{{user_firstname}}' => htmlspecialchars($firstName, ENT_QUOTES, 'UTF-8'),
            '{{user_lastname}}'  => htmlspecialchars($lastName, ENT_QUOTES, 'UTF-8'),
            '{{panel_name}}'     => htmlspecialchars($panelName, ENT_QUOTES, 'UTF-8'),
            '{{panel_url}}'      => htmlspecialchars($panelUrl, ENT_QUOTES, 'UTF-8'),
            '{{server_count}}'   => (string) $serverCount,
            '{{date}}'           => date('F j, Y'),
            '{{year}}'           => date('Y'),
        ];

        return str_ireplace(array_keys($replacements), array_values($replacements), $text);
    }

    /**
     * Wraps the email content in a responsive, modern HTML email structure matching Arix aesthetics.
     */
    public function wrapInMasterLayout(string $bodyHtml, array $settings): string
    {
        $brandName        = htmlspecialchars($settings['brand_name'] ?? config('app.name', 'Pterodactyl'), ENT_QUOTES, 'UTF-8');
        $brandColor       = preg_match('/^#[0-9A-Fa-f]{6}$/', $settings['brand_color'] ?? '') ? $settings['brand_color'] : '#4a35cf';
        $logoUrl          = filter_var($settings['logo_url'] ?? '', FILTER_VALIDATE_URL) ? $settings['logo_url'] : '';
        $headerBanner     = filter_var($settings['header_banner_url'] ?? '', FILTER_VALIDATE_URL) ? $settings['header_banner_url'] : '';
        $headerTitle      = htmlspecialchars($settings['header_title'] ?? '', ENT_QUOTES, 'UTF-8');
        $footerDisclaimer = htmlspecialchars($settings['footer_disclaimer'] ?? 'You are receiving this email because you have an account registered on our service.', ENT_QUOTES, 'UTF-8');
        $footerCopyright  = htmlspecialchars($settings['footer_copyright'] ?? 'All rights reserved.', ENT_QUOTES, 'UTF-8');
        $supportUrl       = filter_var($settings['support_url'] ?? '', FILTER_VALIDATE_URL) ? $settings['support_url'] : '';
        $discordUrl       = filter_var($settings['discord_url'] ?? '', FILTER_VALIDATE_URL) ? $settings['discord_url'] : '';
        $panelUrl         = rtrim(config('app.url', '#'), '/');
        $year             = $settings['year'] ?? date('Y');

        // Build header brand element
        $logoHtml = '';
        if ($logoUrl) {
            $logoHtml = "<img src=\"{$logoUrl}\" alt=\"{$brandName}\" style=\"max-height:42px;width:auto;display:inline-block;vertical-align:middle;\" border=\"0\" />";
        } else {
            $logoHtml = "<span style=\"font-size:22px;font-weight:800;letter-spacing:-0.4px;color:#0f172a;text-decoration:none;\">{$brandName}</span>";
        }

        // Build optional header banner
        $bannerHtml = '';
        if ($headerBanner) {
            $bannerHtml = "<tr><td style=\"padding:0;\"><img src=\"{$headerBanner}\" alt=\"Banner\" style=\"width:100%;max-height:180px;object-fit:cover;display:block;border-radius:14px 14px 0 0;\" border=\"0\" /></td></tr>";
        }

        // Build support / community links in footer
        $footerLinks = [];
        if ($supportUrl) {
            $footerLinks[] = "<a href=\"{$supportUrl}\" style=\"color:#64748b;text-decoration:none;font-weight:600;margin:0 10px;font-size:13px;\">Support Desk</a>";
        }
        if ($discordUrl) {
            $footerLinks[] = "<a href=\"{$discordUrl}\" style=\"color:#64748b;text-decoration:none;font-weight:600;margin:0 10px;font-size:13px;\">Discord Community</a>";
        }
        $footerLinks[] = "<a href=\"{$panelUrl}\" style=\"color:#64748b;text-decoration:none;font-weight:600;margin:0 10px;font-size:13px;\">Control Panel</a>";
        $linksString = implode("<span style=\"color:#cbd5e1;\">&bull;</span>", $footerLinks);

        return <<<HTML
<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <title>{$headerTitle}</title>
    <!--[if mso]>
    <style type="text/css">
        table, td, div, p, a, h1, h2, h3 { font-family: -apple-system, Segoe UI, Arial, sans-serif !important; }
    </style>
    <![endif]-->
    <style type="text/css">
        body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
        table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
        img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
        body { height: 100% !important; margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
        @media screen and (max-width: 600px) {
            .email-container { width: 100% !important; margin: auto !important; }
            .content-cell { padding: 24px 20px !important; }
            .header-cell { padding: 20px !important; }
        }
    </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; -webkit-font-smoothing: antialiased;">
    <center style="width: 100%; background-color: #f1f5f9; padding: 32px 0 48px 0;">
        <!-- Email Card Wrapper -->
        <table align="center" border="0" cellpadding="0" cellspacing="0" role="presentation" class="email-container" style="max-width: 620px; width: 100%; margin: 0 auto; background-color: #ffffff; border-radius: 14px; box-shadow: 0 4px 24px rgba(0, 0, 0, 0.06); border: 1px solid #e2e8f0; overflow: hidden;">
            {$bannerHtml}
            <!-- Brand Header -->
            <tr>
                <td class="header-cell" style="padding: 28px 36px 20px 36px; text-align: left; border-bottom: 2px solid #f1f5f9;">
                    <table border="0" cellpadding="0" cellspacing="0" role="presentation" width="100%">
                        <tr>
                            <td align="left" style="vertical-align: middle;">
                                {$logoHtml}
                            </td>
                            <td align="right" style="vertical-align: middle;">
                                <span style="display: inline-block; padding: 5px 12px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 20px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: {$brandColor};">{$headerTitle}</span>
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>

            <!-- Main Content Area -->
            <tr>
                <td class="content-cell" style="padding: 36px 36px 32px 36px; color: #334155; font-size: 15px; line-height: 1.65; text-align: left;">
                    {$bodyHtml}
                </td>
            </tr>

            <!-- Footer Area -->
            <tr>
                <td style="background-color: #f8fafc; padding: 28px 36px; text-align: center; border-top: 1px solid #e2e8f0; border-radius: 0 0 14px 14px;">
                    <div style="margin-bottom: 14px;">
                        {$linksString}
                    </div>
                    <p style="margin: 0 0 8px 0; font-size: 12px; line-height: 1.5; color: #94a3b8;">
                        {$footerDisclaimer}
                    </p>
                    <p style="margin: 0; font-size: 12px; color: #94a3b8;">
                        &copy; {$year} {$brandName}. {$footerCopyright}
                    </p>
                </td>
            </tr>
        </table>
    </center>
</body>
</html>
HTML;
    }
}
