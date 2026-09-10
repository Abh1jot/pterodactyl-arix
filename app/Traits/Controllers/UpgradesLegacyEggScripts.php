<?php

namespace Pterodactyl\Traits\Controllers;

trait UpgradesLegacyEggScripts
{
    /**
     * Upgrades sunset PaperMC v2 API calls to supported v3 endpoints in legacy egg scripts.
     */
    protected function upgradeLegacyEggScript(?string $script): ?string
    {
        if (empty($script)) {
            return $script;
        }

        if (str_contains($script, 'api.papermc.io/v2') || str_contains($script, 'fill.papermc.io')) {
            // Upgrade Paper version check
            $script = str_replace(
                "curl -s https://api.papermc.io/v2/projects/\${PROJECT} | jq -r --arg VERSION \$MINECRAFT_VERSION '.versions[] | contains(\$VERSION)' | grep -m1 true",
                "curl -sSL --user-agent \"Pterodactyl (https://pterodactyl.io)\" https://fill.papermc.io/v3/projects/\${PROJECT} | jq -r --arg VERSION \$MINECRAFT_VERSION '.versions | any(.[]; index(\$VERSION))' | grep -m1 true",
                $script
            );

            // Upgrade Paper latest version
            $script = str_replace(
                "curl -s https://api.papermc.io/v2/projects/\${PROJECT} | jq -r '.versions' | jq -r '.[-1]'",
                "curl -sSL --user-agent \"Pterodactyl (https://pterodactyl.io)\" https://fill.papermc.io/v3/projects/\${PROJECT} | jq -r '.versions | to_entries | .[0].value[0]'",
                $script
            );

            // Upgrade Paper build check
            $script = str_replace(
                "curl -s https://api.papermc.io/v2/projects/\${PROJECT}/versions/\${MINECRAFT_VERSION} | jq -r --arg BUILD \${BUILD_NUMBER} '.builds[] | tostring | contains(\$BUILD)' | grep -m1 true",
                "curl -sSL --user-agent \"Pterodactyl (https://pterodactyl.io)\" https://fill.papermc.io/v3/projects/\${PROJECT}/versions/\${MINECRAFT_VERSION} | jq -r --arg BUILD \${BUILD_NUMBER} '.builds[] | tostring | contains(\$BUILD)' | grep -m1 true",
                $script
            );

            // Upgrade Paper latest build
            $script = str_replace(
                "curl -s https://api.papermc.io/v2/projects/\${PROJECT}/versions/\${MINECRAFT_VERSION} | jq -r '.builds' | jq -r '.[-1]'",
                "curl -sSL --user-agent \"Pterodactyl (https://pterodactyl.io)\" https://fill.papermc.io/v3/projects/\${PROJECT}/versions/\${MINECRAFT_VERSION} | jq -r '.builds' | jq -r '.[0]'",
                $script
            );

            // Upgrade Paper download URL (matches both v2 and any malformed v3 /downloads/${JAR_NAME} paths with or without quotes)
            $script = preg_replace(
                '/DOWNLOAD_URL=["\']?https:\/\/(api\.papermc\.io\/v2|fill\.papermc\.io\/v3)\/projects\/\$\{?PROJECT\}?\/versions\/\$\{?MINECRAFT_VERSION\}?\/builds\/\$\{?BUILD_NUMBER\}?\/downloads\/[^\s"\']+["\']?/',
                'DOWNLOAD_URL=$(curl -sSL --user-agent "Pterodactyl (https://pterodactyl.io)" https://fill.papermc.io/v3/projects/${PROJECT}/versions/${MINECRAFT_VERSION}/builds/${BUILD_NUMBER} | jq -r \'(.downloads["server:default"].url // .downloads["application"].url // (.downloads | to_entries | .[0].value.url))\')',
                $script
            );

            // Upgrade Velocity version
            $script = str_replace(
                "VELOCITY_VERSION=\$(curl -sSL https://api.papermc.io/v2/projects/velocity | jq -r '.versions[-1]')",
                "VELOCITY_VERSION=\$(curl -sSL --user-agent \"Pterodactyl (https://pterodactyl.io)\" https://fill.papermc.io/v3/projects/velocity | jq -r '.versions | to_entries | .[0].value | map(select(contains(\"SNAPSHOT\") | not)) | .[0]')",
                $script
            );

            // Upgrade Velocity build number
            $script = str_replace(
                "BUILD_NUMBER=\$(curl -sSL https://api.papermc.io/v2/projects/velocity/versions/\${VELOCITY_VERSION} | jq -r '.builds[-1]')",
                "BUILD_NUMBER=\$(curl -sSL --user-agent \"Pterodactyl (https://pterodactyl.io)\" https://fill.papermc.io/v3/projects/velocity/versions/\${VELOCITY_VERSION} | jq -r '.builds[0]')",
                $script
            );

            // Upgrade Velocity download URL
            $script = preg_replace(
                '/DOWNLOAD_URL=["\']?https:\/\/api\.papermc\.io\/v2\/projects\/velocity\/versions\/\$\{?VELOCITY_VERSION\}?\/builds\/\$\{?BUILD_NUMBER\}?\/downloads\/[^\s"\']+["\']?/',
                'DOWNLOAD_URL=$(curl -sSL --user-agent "Pterodactyl (https://pterodactyl.io)" https://fill.papermc.io/v3/projects/velocity/versions/${VELOCITY_VERSION}/builds/${BUILD_NUMBER} | jq -r \'(.downloads["server:default"].url // .downloads["application"].url // (.downloads | to_entries | .[0].value.url))\')',
                $script
            );

            // Generic fallback replace for any remaining api.papermc.io/v2
            $script = str_replace('https://api.papermc.io/v2', 'https://fill.papermc.io/v3', $script);
        }

        // Ensure curl follows redirects (-L), fails on HTTP errors (-f), retries, and uses user-agent
        if (str_contains($script, 'curl -o ${SERVER_JARFILE} ${DOWNLOAD_URL}')) {
            $script = str_replace(
                'curl -o ${SERVER_JARFILE} ${DOWNLOAD_URL}',
                'curl -sSLf --user-agent "Pterodactyl (https://pterodactyl.io)" --retry 3 -o ${SERVER_JARFILE} "${DOWNLOAD_URL}"',
                $script
            );
        }

        // Protect against corrupt or incomplete jar files (< 100KB)
        if (str_contains($script, 'SERVER_JARFILE') && !str_contains($script, 'corrupt or incomplete')) {
            $script .= "\n\nif [ -f \"\${SERVER_JARFILE}\" ] && [ $(wc -c < \"\${SERVER_JARFILE}\") -lt 100000 ]; then\n    echo -e \"ERROR: Downloaded jar file is corrupt or incomplete (<100KB). Removing corrupt binary.\"\n    rm -f \"\${SERVER_JARFILE}\"\n    exit 1\nfi\n";
        }

        return $script;
    }
}
