import test from 'node:test';
import assert from 'node:assert/strict';

import {
    mkdtempSync,
    rmSync
} from 'node:fs';

import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadFrontend } from '../src/frontend.js';

const issuer =
    'https://id.test:8443/realms/multi-factor-authentication';

const directory = fileURLToPath(
    new URL('../../../frontend/', import.meta.url)
);

test('frontend rejects relative directories', () => {
    assert.throws(
        () => loadFrontend('./frontend', issuer),
        /absolute frontend directory/
    );
});

test('frontend fails closed when required assets are missing', () => {
    const empty = mkdtempSync(
        join(tmpdir(), 'mfa-empty-frontend-')
    );

    try {
        assert.throws(
            () => loadFrontend(empty, issuer),
            /ENOENT/
        );
    } finally {
        rmSync(empty, {
            recursive: true,
            force: true
        });
    }
});

test('frontend serves only exact approved GET routes', () => {
    const frontend = loadFrontend(directory, issuer);

    const res = {
        writeHead() {
            assert.fail('Unexpected response');
        },
        end() {
            assert.fail('Unexpected response');
        }
    };

    for (const url of [
        '/js/mock-api.js',
        '/README.md',
        '/.env',
        '/src/app.js',
        '/js/../README.md',
        '/?unexpected=true',
        '/attempts/current'
    ]) {
        assert.equal(
            frontend.serve({ method: 'GET', url }, res),
            false
        );
    }

    assert.equal(
        frontend.serve({
            method: 'POST',
            url: '/'
        }, res),
        false
    );
});
