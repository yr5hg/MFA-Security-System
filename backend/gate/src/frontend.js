import { readFileSync } from 'node:fs';
import { join, isAbsolute } from 'node:path';

const ASSETS = Object.freeze([
    ['/', 'index.html', 'text/html; charset=utf-8'],
    ['/style.css', 'style.css', 'text/css; charset=utf-8'],
    [
        '/js/api-client.js',
        'js/api-client.js',
        'text/javascript; charset=utf-8'
    ],
    [
        '/js/api-feedback.js',
        'js/api-feedback.js',
        'text/javascript; charset=utf-8'
    ],
    [
        '/js/camera.js',
        'js/camera.js',
        'text/javascript; charset=utf-8'
    ],
    [
        '/js/app.js',
        'js/app.js',
        'text/javascript; charset=utf-8'
    ]
]);

export function loadFrontend(directory, keycloakIssuer) {
    if (!isAbsolute(directory)) {
        throw new Error(
            'Expected absolute frontend directory'
        );
    }

    const issuerOrigin = new URL(keycloakIssuer).origin;
    const assets = new Map();

    for (const [route, filename, contentType] of ASSETS) {
        const content = readFileSync(
            join(directory, filename)
        );

        if (!content.length || content.length > 1048576) {
            throw new Error('Invalid frontend asset size');
        }

        assets.set(route, {
            content,
            contentType
        });
    }

    const csp = [
        "default-src 'none'",
        "script-src 'self'",
        "style-src 'self'",
        "connect-src 'self'",
        "img-src 'self' blob: data:",
        "media-src 'self' blob:",
        "object-src 'none'",
        "base-uri 'none'",
        "frame-ancestors 'none'",
        `form-action 'self' ${issuerOrigin}`
    ].join('; ');

    return Object.freeze({
        serve(req, res) {
            if (req.method !== 'GET') {
                return false;
            }

            const asset = assets.get(req.url);

            if (!asset) {
                return false;
            }

            res.writeHead(200, {
                'Content-Type': asset.contentType,
                'Content-Length': asset.content.length,
                'Cache-Control': 'no-store',
                'X-Content-Type-Options': 'nosniff',
                'Referrer-Policy': 'same-origin',
                'X-Frame-Options': 'DENY',
                'Content-Security-Policy': csp,
                'Permissions-Policy':
                    'camera=(self), microphone=(), geolocation=()'
            });

            res.end(asset.content);

            return true;
        }
    });
}
