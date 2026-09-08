<?php

namespace Pterodactyl\Http\Controllers\Api\Client\Servers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Pterodactyl\Models\Server;
use Pterodactyl\Http\Controllers\Api\Client\ClientApiController;
use Pterodactyl\Http\Requests\Api\Client\Servers\GetServerRequest;
use Pterodactyl\Repositories\Wings\DaemonCommandRepository;
use Pterodactyl\Repositories\Wings\DaemonFileRepository;
use Pterodactyl\Repositories\Wings\DaemonPowerRepository;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;

class ArixGitDeployController extends ClientApiController
{
    private const CONFIG_FILE = '.arix-git.json';

    public function __construct(
        private DaemonCommandRepository $commandRepository,
        private DaemonFileRepository $fileRepository,
        private DaemonPowerRepository $powerRepository,
        private SettingsRepositoryInterface $settings,
    ) {
        parent::__construct();
    }

    /**
     * Get Git configuration for the given server.
     */
    public function getSettings(GetServerRequest $request, Server $server): JsonResponse
    {
        $config = $this->loadConfig($server);

        $hasToken = !empty($config['access_token']);
        $maskedToken = $hasToken ? (substr($config['access_token'], 0, 4) . '••••••••••••••••' . substr($config['access_token'], -4)) : '';

        $secretParam = !empty($config['webhook_secret']) ? ('?secret=' . $config['webhook_secret']) : '';
        $webhookUrl = url("/api/client/servers/{$server->uuid}/git/webhook{$secretParam}");

        return new JsonResponse([
            'repo_url' => $config['repo_url'] ?? '',
            'branch' => $config['branch'] ?? 'main',
            'has_token' => $hasToken,
            'masked_token' => $maskedToken,
            'auto_install' => (bool) ($config['auto_install'] ?? true),
            'auto_restart' => (bool) ($config['auto_restart'] ?? true),
            'custom_command' => $config['custom_command'] ?? '',
            'webhook_secret' => $config['webhook_secret'] ?? '',
            'webhook_url' => $webhookUrl,
            'last_deployed_at' => $config['last_deployed_at'] ?? null,
            'last_deploy_status' => $config['last_deploy_status'] ?? null,
        ]);
    }

    /**
     * Save Git configuration for the given server.
     */
    public function saveSettings(Request $request, Server $server): JsonResponse
    {
        $validated = $request->validate([
            'repo_url' => 'nullable|string|max:500',
            'branch' => 'nullable|string|max:100',
            'access_token' => 'nullable|string|max:500',
            'auto_install' => 'boolean',
            'auto_restart' => 'boolean',
            'custom_command' => 'nullable|string|max:500',
        ]);

        $existing = $this->loadConfig($server);

        // Keep existing token if not provided in update
        $token = $request->input('access_token');
        if (empty($token) && !empty($existing['access_token']) && $request->has('access_token') && $token !== '') {
            $token = $existing['access_token'];
        } elseif (empty($token) && !$request->has('access_token')) {
            $token = $existing['access_token'] ?? '';
        }

        $secret = $existing['webhook_secret'] ?? Str::random(32);

        $newConfig = [
            'repo_url' => trim($validated['repo_url'] ?? ''),
            'branch' => trim($validated['branch'] ?? 'main') ?: 'main',
            'access_token' => trim($token ?? ''),
            'auto_install' => (bool) ($validated['auto_install'] ?? true),
            'auto_restart' => (bool) ($validated['auto_restart'] ?? true),
            'custom_command' => trim($validated['custom_command'] ?? ''),
            'webhook_secret' => $secret,
            'last_deployed_at' => $existing['last_deployed_at'] ?? null,
            'last_deploy_status' => $existing['last_deploy_status'] ?? null,
        ];

        $this->saveConfig($server, $newConfig);

        return $this->getSettings(new GetServerRequest(), $server);
    }

    /**
     * Trigger a deployment (pull code, install dependencies, and restart).
     */
    public function deploy(Request $request, Server $server): JsonResponse
    {
        $config = $this->loadConfig($server);

        if (empty($config['repo_url'])) {
            return new JsonResponse([
                'success' => false,
                'message' => 'No Git repository configured. Please set a Repository URL first.',
            ], 400);
        }

        $repoUrl = $config['repo_url'];
        $branch = $config['branch'] ?? 'main';
        $token = $config['access_token'] ?? '';
        $autoInstall = (bool) ($config['auto_install'] ?? true);
        $autoRestart = (bool) ($config['auto_restart'] ?? true);
        $customCommand = $config['custom_command'] ?? '';

        // Format authenticated URL if token provided
        $authRepoUrl = $repoUrl;
        if (!empty($token)) {
            // Strip any existing credentials and prepend token
            $cleanUrl = preg_replace('#^https?://[^@]+@#', 'https://', $repoUrl);
            $cleanUrl = preg_replace('#^https?://#', '', $cleanUrl);
            $authRepoUrl = "https://{$token}@{$cleanUrl}";
        }

        $commands = [];

        // Check if git is initialized or pull
        $commands[] = "if [ -d .git ]; then git fetch origin {$branch} && git reset --hard origin/{$branch}; else git clone --branch {$branch} {$authRepoUrl} .temp_git && cp -r .temp_git/. . && rm -rf .temp_git; fi";

        // Auto-install dependencies if detected
        if ($autoInstall) {
            $commands[] = "if [ -f package.json ]; then npm install --production; fi";
            $commands[] = "if [ -f requirements.txt ]; then pip install -r requirements.txt; fi";
            $commands[] = "if [ -f requirements.py ]; then pip install -r requirements.py; fi";
        }

        // Run custom build command if specified
        if (!empty($customCommand)) {
            $commands[] = $customCommand;
        }

        // Execute commands via console
        try {
            foreach ($commands as $cmd) {
                $this->commandRepository->setServer($server)->send($cmd);
            }

            if ($autoRestart) {
                // Short delay before restart to allow scripts to finish
                $this->powerRepository->setServer($server)->send('restart');
            }

            $config['last_deployed_at'] = now()->toIso8601String();
            $config['last_deploy_status'] = 'success';
            $this->saveConfig($server, $config);

            return new JsonResponse([
                'success' => true,
                'message' => 'Deployment initiated successfully! Commands sent to server console.',
                'deployed_at' => $config['last_deployed_at'],
            ]);
        } catch (\Exception $e) {
            $config['last_deployed_at'] = now()->toIso8601String();
            $config['last_deploy_status'] = 'failed';
            $this->saveConfig($server, $config);

            $isOffline = str_contains(strtolower($e->getMessage()), 'offline') || str_contains(strtolower($e->getMessage()), 'not running') || str_contains(strtolower($e->getMessage()), 'connection');
            $msg = $isOffline
                ? 'Server must be online and running to receive console deployment commands. Please start the server first.'
                : ('Deployment command failed: ' . $e->getMessage());

            return new JsonResponse([
                'success' => false,
                'message' => $msg,
            ], 400);
        }
    }

    /**
     * Webhook endpoint called by GitHub on push events.
     */
    public function webhook(Request $request, $server): JsonResponse
    {
        if (!$server instanceof Server) {
            $server = Server::where('uuid', (string) $server)->orWhere('id', (string) $server)->firstOrFail();
        }
        $config = $this->loadConfig($server);

        // Verify webhook secret
        $expectedSecret = $config['webhook_secret'] ?? '';
        $providedSecret = $request->query('secret') ?? $request->header('X-Webhook-Secret');

        if (!empty($expectedSecret)) {
            $hubSignature = $request->header('X-Hub-Signature-256');
            if (!empty($hubSignature)) {
                // GitHub sends X-Hub-Signature-256: sha256=<hmac>
                $computedSignature = 'sha256=' . hash_hmac('sha256', $request->getContent(), $expectedSecret);
                if (!hash_equals($computedSignature, $hubSignature)) {
                    return new JsonResponse(['error' => 'Invalid HMAC signature.'], 403);
                }
            } elseif (!empty($providedSecret)) {
                // Fall back to plain query-param secret
                if (!hash_equals($expectedSecret, (string) $providedSecret)) {
                    return new JsonResponse(['error' => 'Unauthorized webhook secret.'], 403);
                }
            } else {
                // Secret configured but no auth method provided — reject
                return new JsonResponse(['error' => 'Webhook authentication required.'], 403);
            }
        }
        // If no secret is configured, allow (user opted out of security)

        // Trigger deploy
        return $this->deploy(new Request(), $server);
    }

    /**
     * Load JSON configuration file for server.
     */
    private function loadConfig(Server $server): array
    {
        try {
            $content = $this->fileRepository->setServer($server)->getContent(self::CONFIG_FILE);
            return json_decode($content, true) ?? [];
        } catch (\Exception) {
            return [];
        }
    }

    /**
     * Save JSON configuration file for server.
     */
    private function saveConfig(Server $server, array $config): void
    {
        try {
            $this->fileRepository->setServer($server)->putContent(
                self::CONFIG_FILE,
                json_encode($config, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)
            );
        } catch (\Exception) {
            // Silently ignore if file write fails temporarily
        }
    }
}
