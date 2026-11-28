import { randomBytes } from 'node:crypto';
import { createServer as createHttpServer } from 'node:http';
import { createServer as createHttpsServer } from 'node:https';

import {
    createSessionStore,
    buildSessionCookie,
    clearSessionCookie,
    readSessionCookie,
    verifyCsrf,
    verifySameOrigin
} from './session.js';

import { createAttemptStore } from './attempt.js';
import { createProofStore } from './proof.js';
import { createApprovalStore } from './approval-store.js';
import { createFactorApproval } from './approval-flow.js';
import { createEnrollmentFlow } from './enrollment-flow.js';
import { withdrawFaceReference } from './withdrawal-flow.js';
import { isEnrollmentAction } from './purpose.js';
import {
    createFaceFlow,
    readFaceJpeg
} from './face-flow.js';
import { createProtectedOperations } from './resource.js';
import { executeProtectedOperation } from './execution.js';
import { buildLoginUrl } from './oidc.js';
import { handleOidcCallback } from './callback.js';

import {
    validateAuthenticationEvidence
} from './evidence.js';

const SECURITY_HEADERS = {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'DENY'
};

function sendJson(res, status, body, headers = {}) {
    res.writeHead(status, {
        ...SECURITY_HEADERS,
        'Content-Type': 'application/json',
        ...headers
    });

    res.end(JSON.stringify(body));
}

function redirect(res, location, headers = {}) {
    res.writeHead(303, {
        ...SECURITY_HEADERS,
        Location: location,
        ...headers
    });

    res.end();
}

async function readRequestBody(req) {
    const chunks = [];
    let size = 0;

    for await (const chunk of req) {
        size += chunk.length;

        if (size > 4096) {
            throw new Error('Request body too large');
        }

        chunks.push(chunk);
    }

    const body = Buffer.concat(chunks).toString('utf8');

    const type = (req.headers['content-type'] ?? '')
        .split(';')[0]
        .trim();

    if (type === 'application/json') {
        const parsed = JSON.parse(body);

        if (
            !parsed ||
            typeof parsed !== 'object' ||
            Array.isArray(parsed)
        ) {
            throw new Error('Invalid JSON body');
        }

        return parsed;
    }

    if (type === 'application/x-www-form-urlencoded') {
        const params = new URLSearchParams(body);
        const result = Object.create(null);

        for (const [key, value] of params) {
            if (Object.hasOwn(result, key)) {
                throw new Error('Duplicate form parameter');
            }

            result[key] = value;
        }

        return result;
    }

    throw new Error('Unsupported content type');
}

export function createApp({
    tls = null,
    config = null,
    clients = null,
    exchangeCode,
    introspect,
    frontend = null,
    faceDependencies = null,
    referenceStore = faceDependencies?.references ?? null
} = {}) {
    const sessions = createSessionStore();

    const attempts = createAttemptStore({
        ttlSeconds: config?.attemptTtlSeconds ?? 300
    });

    // Sensitive authentication results remain server-side.
    const authentication = createProofStore();

    const faceFlow = faceDependencies
        ? createFaceFlow({
            config,
            clients,
            sessions,
            proofs: authentication,
            references: faceDependencies.references,
            verifier: faceDependencies.verifier,
            policyVersion: faceDependencies.policyVersion,
            now: faceDependencies.now,
            introspect
        })
        : null;

    const approvals = faceFlow
        ? createApprovalStore({
            issuer: config.keycloakIssuer,
            ttlSeconds: config.approvalTtlSeconds ?? 600
        })
        : null;

    const enrollmentFlow =
        approvals &&
        typeof faceDependencies?.verifier?.enroll === 'function' &&
        typeof faceDependencies?.references?.save === 'function'
            ? createEnrollmentFlow({
                config,
                clients,
                sessions,
                attempts,
                proofs: authentication,
                approvals,
                references: faceDependencies.references,
                verifier: faceDependencies.verifier,
                policyVersion: faceDependencies.policyVersion,
                introspect
            })
            : null;

    const operations = config?.protectedResourceFile
        ? createProtectedOperations({
            resourceFile: config.protectedResourceFile
        })
        : null;

    const authenticationReady = Boolean(
        config && clients?.totp && clients?.face
    );

    function purgeAuthentication() {
        authentication.purgeExpired();
        approvals?.purgeExpired();
    }

    function clearAuthentication(session) {
        attempts.cancel(session.id);
        authentication.revoke(session.id);
    }

    function currentStatus(session) {
        const record = authentication.get(session);

        if (record) {
            return {
                status: record.evidence.status,
                method: record.evidence.method,
                action: record.evidence.action,
                expiresAt: record.evidence.expiresAt,

                ...(isEnrollmentAction(record.evidence.action)
                    ? enrollmentFlow
                        ? enrollmentFlow.issueChallenge(
                            session,
                            record
                        )
                        : { enrollmentError: 'enrollment_unavailable' }
                    : {}),

                ...(record.evidence.status === 'pending_face'
                    ? faceFlow
                        ? faceFlow.issueChallenge(session, record)
                        : { faceError: 'face_unavailable' }
                    : {})
            };
        }

        return attempts.getStatus(session.id) ?? {
            status: 'idle'
        };
    }

    async function handler(req, res) {
        if (req.method === 'GET' && req.url === '/health') {
            return sendJson(res, 200, {
                status: 'ok',
                service: 'mfa-gate',
                authenticationReady
            });
        }

        // Fail closed when execution is not configured.
        if (
            req.method === 'POST' &&
            req.url === '/operations/execute' &&
            (!authenticationReady || !operations)
        ) {
            return sendJson(res, 503, {
                error: 'authentication_not_available'
            });
        }

        if (!authenticationReady) {
            return sendJson(res, 404, {
                error: 'not_found'
            });
        }

        const origin = new URL(config.gateOrigin);

        if (
            req.headers.host !== origin.host ||
            !req.url.startsWith('/') ||
            req.url.startsWith('//')
        ) {
            return sendJson(res, 400, {
                error: 'invalid_request'
            });
        }

        const url = new URL(req.url, origin);

        if (url.origin !== origin.origin) {
            return sendJson(res, 400, {
                error: 'invalid_request'
            });
        }

        if (frontend?.serve(req, res)) {
            return;
        }

        purgeAuthentication();

        let sessionToken = readSessionCookie(
            req.headers.cookie
        );

        let session = sessions.get(sessionToken);



        // Temporary local biometric integration interface.
        if (
            config.enableLabPages === true &&
            req.method === 'GET' &&
            url.pathname === '/lab/biometrics'
        ) {
            const headers = {};

            if (!session) {
                const created = sessions.create();

                session = created.session;

                headers['Set-Cookie'] =
                    buildSessionCookie(created.token);
            }

            const nonce = randomBytes(24)
                .toString('base64url');

            res.writeHead(200, {
                ...SECURITY_HEADERS,
                'Content-Type': 'text/html; charset=utf-8',
                'Referrer-Policy': 'same-origin',
                'Content-Security-Policy':
                    "default-src 'none'; base-uri 'none'; " +
                    "frame-ancestors 'none'; connect-src 'self'; " +
                    "script-src 'nonce-" + nonce + "'; " +
                    "form-action 'self' https://id.test:8443",
                ...headers
            });

            return res.end(
                "\n<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n    <meta charset=\"UTF-8\">\n    <title>MFA Biometric Lab</title>\n</head>\n<body>\n    <h1>MFA Biometric Integration Lab</h1>\n    <p>Temporary local testing interface.</p>\n\n    <h2>1. Administrator Approval</h2>\n\n    <form method=\"POST\" action=\"/attempts\">\n        <input type=\"hidden\" name=\"csrfToken\"\n               value=\"__CSRF__\">\n        <input type=\"hidden\" name=\"method\" value=\"totp\">\n\n        <select name=\"action\">\n            <option value=\"approve_enroll\">\n                Approve enrollment\n            </option>\n            <option value=\"approve_replace\">\n                Approve replacement\n            </option>\n        </select>\n\n        <p>\n            <label for=\"target\">\n                Target Keycloak account ID:\n            </label>\n            <input id=\"target\" name=\"targetSubject\" required>\n        </p>\n\n        <button type=\"submit\">\n            Authenticate Administrator\n        </button>\n    </form>\n\n    <p>\n        <label>\n            <input type=\"checkbox\" id=\"identityChecked\">\n            I verified the participant's identity in person.\n        </label>\n    </p>\n\n    <button id=\"approve\">Issue Approval</button>\n\n    <hr>\n\n    <h2>2. Owner Authentication</h2>\n\n    <form method=\"POST\" action=\"/attempts\">\n        <input type=\"hidden\" name=\"csrfToken\"\n               value=\"__CSRF__\">\n\n        <select name=\"action\">\n            <option value=\"face_enroll\">Enroll Face</option>\n            <option value=\"face_replace\">Replace Face</option>\n            <option value=\"face_withdraw\">Withdraw Face</option>\n            <option value=\"view\">View Resource</option>\n            <option value=\"admin\">Admin Operation</option>\n        </select>\n\n        <button name=\"method\" value=\"totp\">\n            Password + TOTP\n        </button>\n\n        <button name=\"method\" value=\"face\">\n            Password + Face\n        </button>\n    </form>\n\n    <hr>\n\n    <h2>3. Biometric Capture</h2>\n\n    <p>\n        <input type=\"file\" id=\"image\" accept=\"image/jpeg\">\n    </p>\n\n    <p>\n        <label>\n            <input type=\"checkbox\" id=\"consent\">\n            I consent to storing or replacing my facial reference.\n        </label>\n    </p>\n\n    <button id=\"enroll\">Submit Enrollment / Replacement</button>\n    <button id=\"verify\">Verify Face</button>\n\n    <hr>\n\n    <h2>4. Protected Operations</h2>\n\n    <button id=\"execute\">Execute Protected Operation</button>\n    <button id=\"status\">Check Current Status</button>\n    <button id=\"cancel\">Cancel Attempt</button>\n    <button id=\"logout\">Local Logout</button>\n\n    <hr>\n\n    <h2>5. Withdrawal</h2>\n\n    <p>\n        <label>\n            <input type=\"checkbox\" id=\"withdrawConfirmed\">\n            I confirm removal of my biometric reference.\n        </label>\n    </p>\n\n    <button id=\"withdraw\">Withdraw Reference</button>\n\n    <h2>Result</h2>\n\n    <pre id=\"output\">Ready.</pre>\n\n    <script nonce=\"__NONCE__\">\n    'use strict';\n\n    const byId = id => document.getElementById(id);\n    const output = byId('output');\n\n    async function current() {\n        const response = await fetch('/attempts/current', {\n            cache: 'no-store',\n            credentials: 'same-origin'\n        });\n\n        if (!response.ok) {\n            throw new Error('Cannot retrieve session status');\n        }\n\n        return response.json();\n    }\n\n    function display(status, data) {\n        output.textContent =\n            'HTTP ' + status + '\\n\\n' +\n            JSON.stringify(data, null, 2);\n    }\n\n    async function post(path, data, extra = {}) {\n        const state = await current();\n\n        const response = await fetch(path, {\n            method: 'POST',\n            credentials: 'same-origin',\n            cache: 'no-store',\n            headers: {\n                'Content-Type': 'application/json',\n                'X-CSRF-Token': state.csrfToken\n            },\n            body: JSON.stringify(data),\n            ...extra\n        });\n\n        display(response.status, await response.json());\n    }\n\n    function bind(id, handler) {\n        byId(id).addEventListener('click', async () => {\n            const buttons = document.querySelectorAll('button');\n\n            buttons.forEach(button => {\n                button.disabled = true;\n            });\n\n            output.textContent = 'Processing...';\n\n            try {\n                await handler();\n            } catch (error) {\n                output.textContent = error.message;\n            } finally {\n                buttons.forEach(button => {\n                    button.disabled = false;\n                });\n            }\n        });\n    }\n\n    bind('status', async () => {\n        const state = await current();\n\n        delete state.csrfToken;\n        delete state.captureChallenge;\n\n        display(200, state);\n    });\n\n    bind('approve', async () => {\n        const state = await current();\n\n        if (\n            state.status !== 'totp_verified' ||\n            !['approve_enroll', 'approve_replace']\n                .includes(state.action)\n        ) {\n            throw new Error(\n                'Dedicated administrator authentication required'\n            );\n        }\n\n        if (!byId('identityChecked').checked) {\n            throw new Error('Identity verification required');\n        }\n\n        const targetSubject = byId('target').value.trim();\n\n        if (!targetSubject) {\n            throw new Error('Enter the target account ID');\n        }\n\n        await post('/factor/approvals', {\n            targetSubject,\n            operation: state.action === 'approve_replace'\n                ? 'replace'\n                : 'enroll',\n            identityChecked: true\n        });\n    });\n\n    async function capture(path) {\n        const state = await current();\n\n        const enrollment = path === '/face/enroll';\n\n        if (enrollment) {\n            if (\n                state.status !== 'totp_verified' ||\n                !['face_enroll', 'face_replace']\n                    .includes(state.action)\n            ) {\n                throw new Error(\n                    'Dedicated owner authentication required'\n                );\n            }\n\n            if (!byId('consent').checked) {\n                throw new Error('Explicit consent required');\n            }\n        } else if (state.status !== 'pending_face') {\n            throw new Error(\n                'A pending face authentication is required'\n            );\n        }\n\n        if (!state.captureChallenge) {\n            throw new Error(\n                state.enrollmentError ||\n                state.faceError ||\n                'No capture challenge available'\n            );\n        }\n\n        const image = byId('image').files[0];\n\n        if (\n            !image ||\n            image.type !== 'image/jpeg' ||\n            image.size === 0 ||\n            image.size > 1048576\n        ) {\n            throw new Error(\n                'Select a JPEG image no larger than 1 MiB'\n            );\n        }\n\n        const headers = {\n            'Content-Type': 'image/jpeg',\n            'X-CSRF-Token': state.csrfToken,\n            'X-Capture-Challenge': state.captureChallenge\n        };\n\n        if (enrollment) {\n            headers['X-Enrollment-Consent'] = 'true';\n        }\n\n        const response = await fetch(path, {\n            method: 'POST',\n            credentials: 'same-origin',\n            cache: 'no-store',\n            headers,\n            body: image\n        });\n\n        display(response.status, await response.json());\n\n        byId('image').value = '';\n        byId('consent').checked = false;\n    }\n\n    bind('enroll', () => capture('/face/enroll'));\n    bind('verify', () => capture('/face/verify'));\n\n    bind('execute', () => post('/operations/execute', {}));\n    bind('cancel', () => post('/attempts/cancel', {}));\n    bind('logout', () => post('/logout', {}));\n\n    bind('withdraw', async () => {\n        if (!byId('withdrawConfirmed').checked) {\n            throw new Error('Confirm withdrawal first');\n        }\n\n        await post('/face/withdraw', {\n            confirmWithdrawal: true\n        });\n    });\n    </script>\n</body>\n</html>\n"
                    .replaceAll('__CSRF__', session.csrfToken)
                    .replace('__NONCE__', nonce)
            );
        }

        // Temporary lab authentication testing interface.
        if (
            config.enableLabPages === true &&
            req.method === 'GET' &&
            url.pathname === '/lab/login'
        ) {
            const headers = {};

            if (!session) {
                const created = sessions.create();

                session = created.session;

                headers['Set-Cookie'] =
                    buildSessionCookie(created.token);
            }

            res.writeHead(200, {
                ...SECURITY_HEADERS,
                'Content-Type': 'text/html; charset=utf-8',
                'Referrer-Policy': 'same-origin',
                'Content-Security-Policy':
                    "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self' https://id.test:8443",
                ...headers
            });

            return res.end(`
                <!DOCTYPE html>
                <html lang="en">
                <head>
                    <meta charset="UTF-8">
                    <title>MFA Lab Test</title>
                </head>
                <body>
                    <h1>MFA Authentication Test</h1>
                    <p>Temporary integration testing interface.</p>

                    <form method="POST" action="/attempts">
                        <input
                            type="hidden"
                            name="csrfToken"
                            value="${session.csrfToken}"
                        >

                        <label for="action">Requested action:</label>

                        <select id="action" name="action">
                            <option value="view">View</option>
                            <option value="admin">Admin</option>
                        </select>

                        <br><br>

                        <button name="method" value="totp">
                            Password + TOTP
                        </button>

                        <button name="method" value="face">
                            Password + Face
                        </button>
                    </form>

                    <hr>

                    <h2>Protected Operation Testing</h2>

                    <form method="POST" action="/operations/execute">
                        <input type="hidden" name="csrfToken"
                            value="${session.csrfToken}">
                        <button type="submit">
                            Execute Protected Operation
                        </button>
                    </form>

                    <br>

                    <form method="POST" action="/attempts/cancel">
                        <input type="hidden" name="csrfToken"
                            value="${session.csrfToken}">
                        <button type="submit">
                            Cancel Attempt
                        </button>
                    </form>

                    <br>

                    <form method="POST" action="/logout">
                        <input type="hidden" name="csrfToken"
                            value="${session.csrfToken}">
                        <button type="submit">
                            Logout
                        </button>
                    </form>

                    <p>
                        <a href="/attempts/current">
                            Current authentication status
                        </a>
                    </p>
                </body>
                </html>
            `);
        }

        // Initialize an anonymous browser session if needed.
        if (
            req.method === 'GET' &&
            url.pathname === '/attempts/current'
        ) {
            const headers = {};

            if (!session) {
                const created = sessions.create();

                session = created.session;
                sessionToken = created.token;

                headers['Set-Cookie'] =
                    buildSessionCookie(sessionToken);
            }

            return sendJson(res, 200, {
                ...currentStatus(session),
                csrfToken: session.csrfToken
            }, headers);
        }

        // Keycloak callbacks use OIDC state validation.
        if (
            req.method === 'GET' &&
            [
                '/oidc/totp/callback',
                '/oidc/face/callback'
            ].includes(url.pathname)
        ) {
            if (!session) {
                return sendJson(res, 401, {
                    error: 'invalid_session'
                });
            }

            const method =
                url.pathname === '/oidc/totp/callback'
                    ? 'totp'
                    : 'face';

            try {
                const result = await handleOidcCallback({
                    config,
                    clients,
                    sessions,
                    attempts,
                    sessionToken,
                    method,
                    callbackUrl: url,
                    exchangeCode,

                    verifyEvidence: callbackResult =>
                        validateAuthenticationEvidence({
                            config,
                            clients,
                            callbackResult,
                            introspect
                        })
                });

                authentication.revoke(session.id);

                authentication.save(
                    result.session,
                    result
                );

                return redirect(
                    res,
                    frontend ? '/' : '/attempts/current',
                    {
                        'Set-Cookie': buildSessionCookie(
                            result.sessionToken
                        )
                    }
                );

            } catch (error) {
                const safeReasons = [
                    'Invalid or expired session',
                    'Invalid callback URL',
                    'Duplicate callback parameter',
                    'Invalid callback issuer',
                    'Invalid authentication callback'
                ];

                if (safeReasons.includes(error?.message)) {
                    console.warn(
                        '[OIDC diagnostic]',
                        error.message
                    );
                }

                return sendJson(res, 401, {
                    error: 'authentication_failed'
                });
            }
        }

        if (
            req.method === 'POST' &&
            url.pathname === '/face/verify'
        ) {
            if (!session) {
                return sendJson(res, 401, {
                    error: 'invalid_session'
                });
            }

            if (!verifySameOrigin(
                req.headers.origin,
                config.gateOrigin
            )) {
                return sendJson(res, 403, {
                    error: 'invalid_origin'
                });
            }

            if (!verifyCsrf(
                session,
                req.headers['x-csrf-token']
            )) {
                return sendJson(res, 403, {
                    error: 'invalid_csrf_token'
                });
            }

            if (url.search) {
                return sendJson(res, 400, {
                    error: 'invalid_request'
                });
            }

            if (!faceFlow) {
                return sendJson(res, 503, {
                    error: 'face_unavailable'
                });
            }

            const record = authentication.get(session);

            if (
                !record ||
                record.evidence.status !== 'pending_face'
            ) {
                return sendJson(res, 409, {
                    error: 'face_attempt_unavailable'
                });
            }

            const capture = await readFaceJpeg(
                req,
                config.captureMaxBytes
            );

            if (!capture.image) {
                return sendJson(
                    res,
                    capture.httpStatus,
                    capture.body
                );
            }

            try {
                const result = await faceFlow.verifyCapture({
                    sessionToken,
                    record,
                    challengeToken:
                        req.headers['x-capture-challenge'],
                    image: capture.image
                });

                const headers =
                    result.httpStatus === 429
                        ? {
                            'Retry-After': String(
                                result.body.retryAfterSeconds
                            )
                        }
                        : {};

                return sendJson(
                    res,
                    result.httpStatus,
                    result.body,
                    headers
                );

            } finally {
                capture.image.fill(0);
            }
        }

        if (
            req.method === 'POST' &&
            url.pathname === '/face/enroll'
        ) {
            function reject(status, error) {
                req.resume();

                return sendJson(res, status, {
                    error
                });
            }

            if (!session) {
                return reject(401, 'invalid_session');
            }

            if (!verifySameOrigin(
                req.headers.origin,
                config.gateOrigin
            )) {
                return reject(403, 'invalid_origin');
            }

            if (!verifyCsrf(
                session,
                req.headers['x-csrf-token']
            )) {
                return reject(403, 'invalid_csrf_token');
            }

            if (url.search) {
                return reject(400, 'invalid_request');
            }

            if (!enrollmentFlow) {
                return reject(
                    503,
                    'enrollment_unavailable'
                );
            }

            const record = authentication.get(session);

            if (!record) {
                return reject(
                    409,
                    'enrollment_attempt_unavailable'
                );
            }

            if (
                record.evidence.method !== 'totp' ||
                record.evidence.status !== 'totp_verified' ||
                !isEnrollmentAction(record.evidence.action)
            ) {
                return reject(
                    403,
                    'incorrect_authentication_purpose'
                );
            }

            if (
                req.headers['x-enrollment-consent'] !== 'true'
            ) {
                return reject(400, 'consent_required');
            }

            const capture = await readFaceJpeg(
                req,
                config.captureMaxBytes
            );

            if (!capture.image) {
                return sendJson(
                    res,
                    capture.httpStatus,
                    capture.body
                );
            }

            try {
                const result = await enrollmentFlow.enroll({
                    sessionToken,
                    record,
                    challengeToken:
                        req.headers['x-capture-challenge'],
                    consent: true,
                    image: capture.image
                });

                return sendJson(
                    res,
                    result.httpStatus,
                    result.body
                );

            } finally {
                capture.image.fill(0);
            }
        }

        const protectedPostRoutes = [
            '/face/withdraw',
            '/factor/approvals',
            '/operations/execute',
            '/attempts',
            '/attempts/cancel',
            '/logout'
        ];

        if (
            req.method === 'POST' &&
            protectedPostRoutes.includes(url.pathname)
        ) {
            if (!session) {
                return sendJson(res, 401, {
                    error: 'invalid_session'
                });
            }

            if (!verifySameOrigin(
                req.headers.origin,
                config.gateOrigin
            )) {
                return sendJson(res, 403, {
                    error: 'invalid_origin'
                });
            }

            let body;

            try {
                body = await readRequestBody(req);
            } catch {
                return sendJson(res, 400, {
                    error: 'invalid_request_body'
                });
            }

            // Recheck session validity after reading the body.
            session = sessions.get(sessionToken);

            if (!session) {
                return sendJson(res, 401, {
                    error: 'invalid_session'
                });
            }

            const csrfToken =
                req.headers['x-csrf-token'] ??
                body.csrfToken;

            if (!verifyCsrf(session, csrfToken)) {
                return sendJson(res, 403, {
                    error: 'invalid_csrf_token'
                });
            }

            if (url.pathname === '/face/withdraw') {
                if (url.search) {
                    return sendJson(res, 400, {
                        error: 'invalid_withdrawal_request'
                    });
                }

                const result = await withdrawFaceReference({
                    config,
                    clients,
                    sessions,
                    attempts,
                    proofs: authentication,
                    approvals,
                    references: referenceStore,
                    sessionToken,
                    body,
                    introspect
                });

                return sendJson(
                    res,
                    result.httpStatus,
                    result.body
                );
            }

            if (url.pathname === '/factor/approvals') {
                if (url.search) {
                    return sendJson(res, 400, {
                        error: 'invalid_approval_request'
                    });
                }

                const result = await createFactorApproval({
                    config,
                    clients,
                    sessions,
                    proofs: authentication,
                    approvals,
                    references:
                        faceDependencies?.references ?? null,
                    sessionToken,
                    body,
                    introspect
                });

                return sendJson(
                    res,
                    result.httpStatus,
                    result.body
                );
            }

            if (url.pathname === '/operations/execute') {
                if (!operations) {
                    return sendJson(res, 503, {
                        error: 'operation_unavailable'
                    });
                }

                // The browser cannot override the stored action.
                if (
                    url.search ||
                    Object.keys(body).some(
                        key => key !== 'csrfToken'
                    )
                ) {
                    return sendJson(res, 400, {
                        error: 'invalid_operation_request'
                    });
                }

                const result = await executeProtectedOperation({
                    config,
                    clients,
                    sessions,
                    proofs: authentication,
                    operations,
                    sessionToken,
                    introspect,
                    references:
                        faceDependencies?.references ?? null
                });

                return sendJson(
                    res,
                    result.httpStatus,
                    result.body
                );
            }

            if (url.pathname === '/attempts') {
                try {
                    clearAuthentication(session);

                    if (
                        url.search ||
                        Object.keys(body).some(key => ![
                            'method',
                            'action',
                            'targetSubject',
                            'csrfToken'
                        ].includes(key))
                    ) {
                        throw new Error(
                            'Invalid authentication request'
                        );
                    }

                    const attempt = attempts.create(
                        session,
                        body.method,
                        body.action,
                        body.targetSubject
                    );

                    const loginUrl = buildLoginUrl(
                        config,
                        clients[attempt.method],
                        attempt
                    );

                    return redirect(
                        res,
                        loginUrl.href
                    );

                } catch {
                    attempts.cancel(session.id);

                    return sendJson(res, 400, {
                        error: 'invalid_authentication_attempt'
                    });
                }
            }

            if (url.pathname === '/attempts/cancel') {
                if (
                    url.search ||
                    Object.keys(body).some(
                        key => key !== 'csrfToken'
                    )
                ) {
                    return sendJson(res, 400, {
                        error: 'invalid_request'
                    });
                }

                clearAuthentication(session);

                return sendJson(res, 200, {
                    status: 'cancelled'
                });
            }

            if (url.pathname === '/logout') {
                if (
                    url.search ||
                    Object.keys(body).some(
                        key => key !== 'csrfToken'
                    )
                ) {
                    return sendJson(res, 400, {
                        error: 'invalid_request'
                    });
                }

                clearAuthentication(session);
                sessions.revoke(sessionToken);

                return sendJson(res, 200, {
                    status: 'logged_out'
                }, {
                    'Set-Cookie': clearSessionCookie()
                });
            }
        }

        return sendJson(res, 404, {
            error: 'not_found'
        });
    }

    function safeHandler(req, res) {
        handler(req, res).catch(() => {
            if (!res.headersSent) {
                sendJson(res, 503, {
                    error: 'service_unavailable'
                });
            } else {
                res.destroy();
            }
        });
    }

    return tls
        ? createHttpsServer(tls, safeHandler)
        : createHttpServer(safeHandler);
}
