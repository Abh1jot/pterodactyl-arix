<?php

namespace Pterodactyl\Http\Controllers\Auth;

use Exception;
use Ramsey\Uuid\Uuid;
use Illuminate\Support\Str;
use Illuminate\Http\Request;
use Pterodactyl\Models\User;
use GuzzleHttp\Client as GuzzleClient;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Event;
use Pterodactyl\Events\Auth\DirectLogin;
use Pterodactyl\Http\Controllers\Controller;
use Pterodactyl\Contracts\Repository\SettingsRepositoryInterface;

class SocialAuthController extends Controller
{
    private GuzzleClient $http;

    public function __construct(
        private SettingsRepositoryInterface $settings,
    ) {
        $this->http = new GuzzleClient(['timeout' => 15]);
    }

    /**
     * Redirect to the external OAuth provider.
     */
    public function redirect(Request $request, string $provider): RedirectResponse
    {
        $state = Str::random(40);
        $request->session()->put('oauth_state', $state);
        $request->session()->put('oauth_provider', $provider);

        $redirectUri = route('auth.social.callback', ['provider' => $provider]);

        switch ($provider) {
            case 'discord':
                $clientId = $this->settings->get('settings::arix:discord_client_id', '');
                if (empty($clientId)) {
                    return redirect('/auth/login')->withErrors(['Discord login is not configured by the administrator.']);
                }

                $query = http_build_query([
                    'client_id' => $clientId,
                    'redirect_uri' => $redirectUri,
                    'response_type' => 'code',
                    'scope' => 'identify email',
                    'state' => $state,
                    'prompt' => 'consent',
                ]);

                return redirect('https://discord.com/api/oauth2/authorize?' . $query);

            case 'google':
                $clientId = $this->settings->get('settings::arix:google_client_id', '');
                if (empty($clientId)) {
                    return redirect('/auth/login')->withErrors(['Google login is not configured by the administrator.']);
                }

                $query = http_build_query([
                    'client_id' => $clientId,
                    'redirect_uri' => $redirectUri,
                    'response_type' => 'code',
                    'scope' => 'openid profile email',
                    'state' => $state,
                    'access_type' => 'online',
                ]);

                return redirect('https://accounts.google.com/o/oauth2/v2/auth?' . $query);

            case 'github':
                $clientId = $this->settings->get('settings::arix:github_client_id', '');
                if (empty($clientId)) {
                    return redirect('/auth/login')->withErrors(['GitHub login is not configured by the administrator.']);
                }

                $query = http_build_query([
                    'client_id' => $clientId,
                    'redirect_uri' => $redirectUri,
                    'scope' => 'read:user user:email',
                    'state' => $state,
                ]);

                return redirect('https://github.com/login/oauth/authorize?' . $query);

            default:
                return redirect('/auth/login')->withErrors(['Unsupported login provider.']);
        }
    }

    /**
     * Handle the OAuth provider callback and authenticate or create user.
     */
    public function callback(Request $request, string $provider): RedirectResponse
    {
        $storedState = $request->session()->pull('oauth_state');
        if (empty($storedState) || $storedState !== $request->query('state')) {
            return redirect('/auth/login')->withErrors(['Invalid OAuth state. Please try again.']);
        }

        $code = $request->query('code');
        if (empty($code)) {
            return redirect('/auth/login')->withErrors(['OAuth authorization was cancelled or failed.']);
        }

        $redirectUri = route('auth.social.callback', ['provider' => $provider]);

        try {
            $userData = match ($provider) {
                'discord' => $this->handleDiscord($code, $redirectUri),
                'google' => $this->handleGoogle($code, $redirectUri),
                'github' => $this->handleGitHub($code, $redirectUri),
                default => null,
            };

            if (!$userData || empty($userData['email'])) {
                return redirect('/auth/login')->withErrors(['Unable to obtain your verified email address from the social provider.']);
            }

            // Find existing user by email or external identifier
            $user = User::query()
                ->where('email', $userData['email'])
                ->orWhere('external_id', $userData['external_id'])
                ->first();

            if (!$user) {
                // Determine a unique username
                $baseUsername = preg_replace('/[^a-zA-Z0-9_-]/', '', $userData['username']) ?: 'user';
                $username = $baseUsername;
                $counter = 1;
                while (User::query()->where('username', $username)->exists()) {
                    $username = $baseUsername . $counter;
                    $counter++;
                }

                // Create user automatically
                $user = User::create([
                    'external_id' => $userData['external_id'],
                    'uuid' => Uuid::uuid4()->toString(),
                    'username' => $username,
                    'email' => $userData['email'],
                    'name_first' => $userData['name_first'] ?: 'Social',
                    'name_last' => $userData['name_last'] ?: 'User',
                    'password' => Hash::make(Str::random(32)),
                    'language' => 'en',
                    'root_admin' => false,
                    'use_totp' => false,
                    'gravatar' => true,
                ]);
            } else {
                // Link external ID if not set
                if (empty($user->external_id)) {
                    $user->update(['external_id' => $userData['external_id']]);
                }
            }

            // Log user in
            $request->session()->regenerate();
            Auth::guard()->login($user, true);
            Event::dispatch(new DirectLogin($user, true));

            return redirect('/');
        } catch (Exception $e) {
            return redirect('/auth/login')->withErrors(['Social login failed: ' . $e->getMessage()]);
        }
    }

    private function handleDiscord(string $code, string $redirectUri): array
    {
        $clientId = $this->settings->get('settings::arix:discord_client_id', '');
        $clientSecret = $this->settings->get('settings::arix:discord_client_secret', '');

        $tokenResponse = $this->http->post('https://discord.com/api/oauth2/token', [
            'form_params' => [
                'client_id' => $clientId,
                'client_secret' => $clientSecret,
                'grant_type' => 'authorization_code',
                'code' => $code,
                'redirect_uri' => $redirectUri,
            ],
        ]);

        $tokenData = json_decode((string) $tokenResponse->getBody(), true);
        $accessToken = $tokenData['access_token'] ?? null;

        $userResponse = $this->http->get('https://discord.com/api/users/@me', [
            'headers' => [
                'Authorization' => 'Bearer ' . $accessToken,
            ],
        ]);

        $profile = json_decode((string) $userResponse->getBody(), true);

        return [
            'external_id' => 'discord_' . ($profile['id'] ?? ''),
            'email' => $profile['email'] ?? null,
            'username' => $profile['username'] ?? 'discord_user',
            'name_first' => $profile['global_name'] ?? $profile['username'] ?? 'Discord',
            'name_last' => 'User',
        ];
    }

    private function handleGoogle(string $code, string $redirectUri): array
    {
        $clientId = $this->settings->get('settings::arix:google_client_id', '');
        $clientSecret = $this->settings->get('settings::arix:google_client_secret', '');

        $tokenResponse = $this->http->post('https://oauth2.googleapis.com/token', [
            'form_params' => [
                'client_id' => $clientId,
                'client_secret' => $clientSecret,
                'grant_type' => 'authorization_code',
                'code' => $code,
                'redirect_uri' => $redirectUri,
            ],
        ]);

        $tokenData = json_decode((string) $tokenResponse->getBody(), true);
        $accessToken = $tokenData['access_token'] ?? null;

        $userResponse = $this->http->get('https://www.googleapis.com/oauth2/v3/userinfo', [
            'headers' => [
                'Authorization' => 'Bearer ' . $accessToken,
            ],
        ]);

        $profile = json_decode((string) $userResponse->getBody(), true);

        return [
            'external_id' => 'google_' . ($profile['sub'] ?? ''),
            'email' => $profile['email'] ?? null,
            'username' => strtolower(preg_replace('/[^a-zA-Z0-9_]/', '', $profile['given_name'] ?? 'google_user')),
            'name_first' => $profile['given_name'] ?? 'Google',
            'name_last' => $profile['family_name'] ?? 'User',
        ];
    }

    private function handleGitHub(string $code, string $redirectUri): array
    {
        $clientId = $this->settings->get('settings::arix:github_client_id', '');
        $clientSecret = $this->settings->get('settings::arix:github_client_secret', '');

        $tokenResponse = $this->http->post('https://github.com/login/oauth/access_token', [
            'headers' => ['Accept' => 'application/json'],
            'form_params' => [
                'client_id' => $clientId,
                'client_secret' => $clientSecret,
                'code' => $code,
                'redirect_uri' => $redirectUri,
            ],
        ]);

        $tokenData = json_decode((string) $tokenResponse->getBody(), true);
        $accessToken = $tokenData['access_token'] ?? null;

        $userResponse = $this->http->get('https://api.github.com/user', [
            'headers' => [
                'Authorization' => 'Bearer ' . $accessToken,
                'User-Agent' => 'Pterodactyl-Arix-SocialAuth',
            ],
        ]);

        $profile = json_decode((string) $userResponse->getBody(), true);
        $email = $profile['email'] ?? null;

        // If email is private on GitHub profile, query user/emails endpoint
        if (empty($email)) {
            $emailResponse = $this->http->get('https://api.github.com/user/emails', [
                'headers' => [
                    'Authorization' => 'Bearer ' . $accessToken,
                    'User-Agent' => 'Pterodactyl-Arix-SocialAuth',
                ],
            ]);
            $emails = json_decode((string) $emailResponse->getBody(), true);
            foreach ($emails as $emailItem) {
                if (!empty($emailItem['primary']) && !empty($emailItem['verified'])) {
                    $email = $emailItem['email'];
                    break;
                }
            }
        }

        return [
            'external_id' => 'github_' . ($profile['id'] ?? ''),
            'email' => $email,
            'username' => $profile['login'] ?? 'github_user',
            'name_first' => $profile['name'] ?? $profile['login'] ?? 'GitHub',
            'name_last' => 'User',
        ];
    }
}
