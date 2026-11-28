import { readFileSync } from 'node:fs';

import { createApp } from './app.js';
import { loadFrontend } from './frontend.js';
import { loadConfig } from './config.js';
import { loadOidcClients } from './oidc.js';
import {
    createReferenceStore
} from './reference-store.js';

try {
    const config = loadConfig();
    const origin = new URL(config.gateOrigin);

    const tls = {
        cert: readFileSync(config.gateTlsCertFile),
        key: readFileSync(config.gateTlsKeyFile),
        minVersion: 'TLSv1.2'
    };

    console.log('Initializing Keycloak OIDC clients...');

    const clients = await loadOidcClients(config);

    console.log('TOTP OIDC client initialized');
    console.log('Face OIDC client initialized');

    let faceDependencies = null;
    let referenceStore = null;
    let facePolicy = null;

    // Reference management remains independent
    // of the face inference worker.
    try {
        const { default: policy } = await import(
            '../../face-verifier/src/verification-policy.js'
        );

        referenceStore = createReferenceStore({
            privateStateDir: config.privateStateDir,
            issuer: config.keycloakIssuer,
            policyVersion: policy.POLICY.version,
            validateReference: policy.validReference
        });

        facePolicy = policy;

        console.log('Private reference store initialized');

    } catch {
        console.warn('Private reference store unavailable');
    }

    if (
        referenceStore &&
        facePolicy &&
        config.faceSimilarityThreshold !== null
    ) {
        try {
            const { default: faceModule } = await import(
                '../../face-verifier/index.js'
            );

            const verifier = faceModule.createFaceVerifier({
                threshold: config.faceSimilarityThreshold,
                timeoutMs: config.inferenceTimeoutMs,
                modelDir: config.humanModelDir
            });

            faceDependencies = {
                verifier,
                references: referenceStore,
                policyVersion: facePolicy.POLICY.version
            };

            console.log('Private face verifier initialized');

        } catch {
            console.warn(
                'Face verification unavailable; TOTP remains independent'
            );
        }
    }

    const frontend = config.frontendDir
        ? loadFrontend(
            config.frontendDir,
            config.keycloakIssuer
        )
        : null;

    if (frontend) {
        console.log('Integrated frontend initialized');
    }

    const server = createApp({
        frontend,
        tls,
        config,
        clients,
        faceDependencies,
        referenceStore
    });

    server.requestTimeout = 15000;
    server.headersTimeout = 10000;
    server.keepAliveTimeout = 5000;
    server.maxHeadersCount = 100;

    server.on('error', error => {
        console.error('Gate server error:', error.code);
        process.exitCode = 1;
    });

    server.listen(
        Number(origin.port || 443),
        config.gateListenHost,
        () => {
            console.log('MFA gate started successfully');
            console.log(`Origin: ${config.gateOrigin}`);
            console.log(`Process UID: ${process.getuid()}`);
            console.log('OIDC authentication initialized');
            console.log('Protected operations enabled for verified TOTP');
            console.log(
                faceDependencies
                    ? 'Face-based execution available for enrolled accounts'
                    : 'Face-based protected execution remains disabled'
            );
        }
    );

} catch (error) {
    console.error(
        'Gate startup failed:',
        error.cause?.code ?? error.code ?? error.name
    );

    process.exitCode = 1;
}
