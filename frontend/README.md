# MFA Security System - Frontend

## Component Owner
Sara Alqadi

## Environment

- Kali Linux on Oracle VirtualBox.
- Node.js v24.22.2.
- npm 12.2.0.
- Firefox.
- Webcam.
- HTML, CSS and JavaScript.

## Integration Status

The frontend implements the browser-side integration
specified in API contract revision 0.7.

The live interface no longer uses the mock API.

Frontend implementation and local component testing
are completed. Joint backend integration and
end-to-end authentication testing remain pending.

## Implemented Features

- Authentication method selection.
- Protected action selection.
- Browser navigation to Keycloak through the gate.
- Authentication status retrieval.
- Session-bound CSRF token handling.
- State-dependent interface controls.
- Camera consent and live preview.
- JPEG image capture.
- Maximum image size of 1 MiB.
- Automatic 60-second camera timeout.
- Camera cancellation and cleanup.
- Camera permission and disconnection handling.
- Secure browser context validation.
- Face verification API integration.
- Face enrollment and replacement API integration.
- Explicit enrollment consent.
- Administrator approval interface.
- Biometric withdrawal confirmation.
- Protected operation execution.
- Authentication attempt cancellation.
- Local logout.
- Backend error feedback.
- Page lifecycle privacy protection.

## API Interfaces

- POST /attempts
- GET /attempts/current
- POST /face/verify
- POST /face/enroll
- POST /factor/approvals
- POST /face/withdraw
- POST /operations/execute
- POST /attempts/cancel
- POST /logout

Authentication starts using same-origin HTML form
navigation.

JSON requests include X-CSRF-Token.

Biometric requests use a raw JPEG body with:

- Content-Type: image/jpeg
- X-CSRF-Token
- X-Capture-Challenge

Enrollment and replacement additionally require:

- X-Enrollment-Consent: true

## Security and Privacy

- No persistent browser biometric storage.
- No external biometric processing services.
- No client-side face matching or authorization.
- Temporary image capture in browser memory.
- Same-origin backend communication.
- Explicit consent for biometric capture and enrollment.
- Camera tracks stopped after capture or cancellation.
- Sensitive operations require dedicated TOTP authentication.
- Protected results are cleared when leaving the page.
- Late responses are ignored after page exit.
- Protected controls remain disabled when status is unavailable.

The backend remains responsible for authentication,
authorization, face matching, challenge validation,
approval validation and replay prevention.

## Local Interface Preview

Run from the repository root:

    npx --yes http-server@14.1.1 frontend -a 127.0.0.1 -p 8081 -c-1

Open http://localhost:8081 in Firefox.

This standalone server is for interface preview only.
Authentication controls remain disabled without
the actual backend API.

## Final Integrated Environment

Application origin:

    https://gate.test:8444

Secure frontend hosting, callback navigation and
backend deployment are handled by Anas.

The successful Keycloak callback must return the
browser to the frontend so that it can retrieve
the fresh authentication state and CSRF token.

Local logout is supported.
Keycloak SSO logout remains pending.

## Automated Tests

Run from the repository root:

    node --test frontend/tests/*.test.cjs

Observed results (28 November 2026):

- Legacy mock API tests: 8/8 passed.
- API feedback tests: 10/10 passed.
- API client tests: 39/39 passed.
- Application controller tests: 13/13 passed.
- Total: 70 passed, 0 failed.

These tests use simulated requests and browser
components. They do not prove successful real
authentication or complete system security.

The legacy mock API is retained for historical
component tests only and is not loaded by the UI.

## Observed Manual Tests

Previous standalone implementation
(27 November 2026):

- Camera preview: PASS.
- Consent check: PASS.
- JPEG capture: PASS.
- Cancellation: PASS.
- Permission denial: PASS.
- Camera unavailable and recovery: PASS.
- Camera disconnection: PASS.
- Camera timeout: PASS.
- Permission timeout: PASS.
- Consent withdrawal: PASS.
- Page refresh and closure cleanup: PASS.
- Secure localhost camera access: PASS.
- Insecure context rejection: PASS (simulated).

Updated frontend (28 November 2026):

- Browser interface rendering: PASS.
- New interface sections displayed: PASS.
- Authentication controls disabled without backend: PASS.
- Unavailable authentication status feedback: PASS.

Previous camera tests must be regression-tested
against the updated integrated implementation.

## Frontend Hosting Files

The backend should serve these six frontend files:

- frontend/index.html
- frontend/style.css
- frontend/js/api-client.js
- frontend/js/api-feedback.js
- frontend/js/camera.js
- frontend/js/app.js

Do not expose tests, README files, mock API files,
backend secrets or private biometric data.

## Requirements

FR-06, FR-07, FR-09, FR-18, FR-30,
NFR-02 and NFR-07.

Component tests provide partial acceptance evidence.
Full requirement verification remains pending.

## Pending Joint Integration Tests

- Actual HTTPS hosting.
- Keycloak authentication and callback navigation.
- Fresh CSRF token retrieval after authentication.
- Real face verification.
- Real enrollment and replacement.
- Administrator approval.
- Biometric withdrawal.
- Protected operation execution.
- Session cancellation and local logout.
- Updated camera regression testing.
- Negative authentication and authorization scenarios.

Final integrated results must be recorded only
after execution on Kali Linux.
