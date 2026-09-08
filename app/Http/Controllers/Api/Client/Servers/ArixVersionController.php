<?php

namespace Pterodactyl\Http\Controllers\Api\Client\Servers;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Pterodactyl\Models\Server;
use Pterodactyl\Http\Controllers\Api\Client\ClientApiController;
use Pterodactyl\Http\Requests\Api\Client\Servers\GetServerRequest;
use Symfony\Component\HttpKernel\Exception\HttpException;

class ArixVersionController extends ClientApiController
{
    /**
     * Generate a signed proxy URL for downloading Bedrock Dedicated Server.
     */
    public function getBedrockUrl(GetServerRequest $request, Server $server): JsonResponse
    {
        $version = $request->query('version', 'latest');
        $isDev = (bool) $request->query('dev', false);

        $token = hash_hmac('sha256', $server->uuid . $version . ($isDev ? 'dev' : 'stable'), config('app.key'));
        $downloadUrl = url("/api/client/servers/{$server->uuid}/versions/bedrock-download?version={$version}&dev=" . ($isDev ? '1' : '0') . "&token={$token}");

        return new JsonResponse([
            'url' => $downloadUrl,
            'version' => $version,
        ]);
    }

    /**
     * Stream official Bedrock Dedicated Server binary directly to Wings with browser headers.
     */
    public function downloadBedrock(Request $request, string $serverUuid): StreamedResponse
    {
        $server = Server::where('uuid', $serverUuid)->orWhere('id', $serverUuid)->firstOrFail();

        $version = $request->query('version');
        $isDev = (bool) $request->query('dev', false);
        $token = (string) $request->query('token');

        if (empty($version)) {
            throw new HttpException(400, 'Version parameter is required.');
        }

        $expectedToken = hash_hmac('sha256', $server->uuid . $version . ($isDev ? 'dev' : 'stable'), config('app.key'));
        if (!hash_equals($expectedToken, $token)) {
            throw new HttpException(403, 'Invalid or expired download token.');
        }

        $remoteUrl = $isDev
            ? "https://www.minecraft.net/bedrockdedicatedserver/bin-linux-preview/bedrock-server-{$version}.zip"
            : "https://www.minecraft.net/bedrockdedicatedserver/bin-linux/bedrock-server-{$version}.zip";

        $ch = curl_init($remoteUrl);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true); // Capture response first to check status
        curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
        curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, true);
        curl_setopt($ch, CURLOPT_TIMEOUT, 600);
        curl_setopt($ch, CURLOPT_USERAGENT, 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36');
        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Accept: text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
            'Accept-Language: en-US,en;q=0.9',
            'Accept-Encoding: identity',
            'Referer: https://www.minecraft.net/en-us/download/server/bedrock',
            'Origin: https://www.minecraft.net',
            'DNT: 1',
            'Upgrade-Insecure-Requests: 1',
        ]);

        $body = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlError = curl_error($ch);
        curl_close($ch);

        if ($curlError || $httpCode !== 200 || empty($body)) {
            $reason = $curlError ?: "Mojang CDN returned HTTP {$httpCode}";
            throw new HttpException(502, "Failed to download Bedrock server from Mojang CDN: {$reason}. The CDN may have bot-protection active — use the Wings egg reinstall option instead.");
        }

        $bodyContent = $body;

        return response()->stream(function () use ($bodyContent) {
            echo $bodyContent;
        }, 200, [
            'Content-Type' => 'application/zip',
            'Content-Length' => strlen($bodyContent),
            'Content-Disposition' => "attachment; filename=\"bedrock-server-{$version}.zip\"",
            'Cache-Control' => 'no-cache, no-store, must-revalidate',
        ]);
    }
}
