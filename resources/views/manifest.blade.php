{{-- PWA Manifest --}}
{
    "name": "{{ $siteConfiguration['arix']['meta_title'] ?? 'Pterodactyl Panel' }}",
    "short_name": "Pterodactyl",
    "description": "{{ $siteConfiguration['arix']['meta_description'] ?? 'Game server management panel' }}",
    "start_url": "/",
    "display": "standalone",
    "background_color": "{{ $siteConfiguration['arix']['meta_color'] ?? '#0e0e1a' }}",
    "theme_color": "{{ $siteConfiguration['arix']['meta_color'] ?? '#0e0e1a' }}",
    "orientation": "portrait-primary",
    "icons": [
        @if(!empty($siteConfiguration['arix']['meta_favicon']) && !str_starts_with($siteConfiguration['arix']['meta_favicon'], 'http'))
        {
            "src": "{{ $siteConfiguration['arix']['meta_favicon'] }}",
            "sizes": "any"
        },
        @endif
        {
            "src": "/favicons/android-chrome-192x192.png",
            "sizes": "192x192",
            "type": "image/png"
        },
        {
            "src": "/favicons/android-chrome-512x512.png",
            "sizes": "512x512",
            "type": "image/png"
        }
    ]
}