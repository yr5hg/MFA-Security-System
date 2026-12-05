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

The frontend is integrated with the trusted MFA
gate under API contract implementation revision 0.8.

The live interface does not use the mock API.

The frontend implementation from commit `2e7b5ca`
was merged into the integration branch, which was
subsequently merged into main.

Secure frontend hosting, Keycloak callback navigation
and backend API integration were completed for the
reported Phase 2 laboratory checkpoint.

Both ordinary authentication routes and the biometric
management workflows were reported operational by
the developer.

Independent security evaluation and reproduction on
a second virtual machine remain outstanding.

## Implemented Features

- Authentication method selection.
- Protected action selection.
- Browser navigation to Keycloak through the gate.
- Authentication status retrieval.
- Session-bound CSRF token handling.
- Fresh status and CSRF retrieval after callback navigation.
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

## Authentication Workflows

The user selects one authentication method and the
requested protected operation before authentication.

The two supported ordinary authentication routes are:

- Password + TOTP.
- Password + Face Verification.

Keycloak verifies the password in both routes and
additionally verifies the OTP in the TOTP route.

On the face route, successful password authentication
creates a `pending_face` authentication state.

The browser obtains the current capture challenge
and requires explicit consent before capturing
a JPEG image.

The private Human.js verifier performs facial
comparison on the server. The frontend does not
perform face matching or make authorization decisions.

Successful facial comparison is followed by server-side
validation of the current session, account, role and
biometric reference version.

A completed authentication proof is required before
a protected operation can be authorized.

Each completed proof can authorize at most one
protected operation.

Failed facial verification does not automatically
switch the user to another authentication method.

## API Interfaces

The frontend communicates with the trusted gate
through the following same-origin endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/attempts` | Start an authentication attempt |
| GET | `/attempts/current` | Retrieve current status and CSRF information |
| POST | `/face/verify` | Submit a facial verification capture |
| POST | `/face/enroll` | Enroll or replace a biometric reference |
| POST | `/factor/approvals` | Submit an administrator approval |
| POST | `/face/withdraw` | Withdraw the active biometric reference |
| POST | `/operations/execute` | Execute the authorized protected operation |
| POST | `/attempts/cancel` | Cancel the current authentication attempt |
| POST | `/logout` | Terminate local authentication state |

Keycloak authentication callbacks are handled by
the trusted gate:

| Method | Endpoint |
|---|---|
| GET | `/oidc/totp/callback` |
| GET | `/oidc/face/callback` |

Authentication starts using same-origin HTML form
navigation.

Applicable JSON requests include `X-CSRF-Token`.

Biometric requests use a raw JPEG body with:

- `Content-Type: image/jpeg`
- `X-CSRF-Token`
- `X-Capture-Challenge`

Enrollment and replacement additionally require:

- `X-Enrollment-Consent: true`

The frontend retrieves fresh authentication status
and CSRF information after successful callback
navigation because the gate rotates the local session.

See the [Integration Contract](../contracts/api.md)
for the detailed API specification.

## Laboratory Parameters

| Parameter | Configuration |
|---|---|
| Maximum JPEG Size | 1 MiB |
| Frontend Camera Timeout | 60 seconds |
| Server Capture Challenge Lifetime | 60 seconds |
| Maximum Authentication Attempt Lifetime | 5 minutes |
| Local Gate Session Lifetime | 15 minutes |
| Administrator Approval Lifetime | 10 minutes |
| Face Similarity Threshold | 0.66 |
| Face Worker Timeout | 10 seconds |
| Face Mismatch Limit | 3 within 5 minutes |
| Face Verification Cooldown | 5 minutes |

Camera interaction and cleanup are frontend
responsibilities.

Challenge validation, similarity comparison, session
expiration, retry enforcement and approval expiration
are controlled by the trusted gate and private
facial verifier.

These parameters describe the experimental
laboratory implementation rather than universally
optimal security settings.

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
- Failed or incomplete authentication cannot authorize protected operations.
- No identity-provider tokens are exposed to frontend JavaScript.

The backend remains responsible for authentication,
authorization, face matching, challenge validation,
approval validation and replay prevention.

The integrated application uses the following
server-managed browser security controls:

- Content Security Policy.
- No-store responses.
- Origin validation.
- CSRF protection.
- Secure session cookies.
- HttpOnly session cookies.
- SameSite=Lax session cookies.
- Restricted public frontend assets.

The session cookie contains an opaque session
identifier.

Raw facial images are processed temporarily rather
than retained as enrollment photographs.

The facial verification mechanism is experimental.
It does not implement dedicated liveness detection
or guaranteed presentation-attack resistance.

## Biometric Management

Biometric management operations are separate from
ordinary protected-resource authentication.

Initial enrollment and replacement require:

- Dedicated administrator password and TOTP authentication.
- Supervised identity checking for the target account.
- A target-bound, single-use administrator approval.
- Dedicated owner password and TOTP authentication.
- Explicit enrollment consent.
- A valid capture challenge.
- A bounded JPEG capture.

Administrator approval is bound to the operation,
target account and current reference version.

The approval expires after 10 minutes and can
be used only once.

Replacement advances the biometric reference version
and invalidates affected local authorization.

Biometric withdrawal requires dedicated owner
password and TOTP authentication and explicit
confirmation.

Withdrawal removes the active descriptor logically.
It does not guarantee forensic erasure.

TOTP remains available after biometric withdrawal.

Biometric management authentication does not
authorize ordinary protected-resource operations.

## Protected Operations

The frontend supports two ordinary protected actions:

| Action | Required Application Role | Result |
|---|---|---|
| `view` | Regular user or administrator | Protected file contents |
| `admin` | Administrator | SHA-256 digest and file size |

The backend determines whether the requested
operation is authorized.

Frontend controls provide interaction guidance but
are not an independent security boundary.

The trusted gate validates the completed authentication
proof, selected method, requested action, current
session and required application role before execution.

The authentication proof is consumed once before the
protected effect.

## Local Interface Preview

Run from the repository root:

```bash
npx --yes http-server@14.1.1 frontend -a 127.0.0.1 -p 8081 -c-1
```

Open `http://localhost:8081` in Firefox.

This standalone server is for interface preview only.

Authentication controls remain disabled without
the actual backend API.

The preview server does not represent the final
integrated HTTPS deployment and must not be used
as evidence of successful end-to-end authentication.

## Final Integrated Environment

Application origin:

```text
https://gate.test:8444
```

Keycloak origin:

```text
https://id.test:8443
```

The integrated interface is hosted from the same
HTTPS origin as the trusted gate.

Secure frontend hosting, callback navigation and
backend deployment were integrated by Anas.

The private laboratory certificate authority is
trusted by Firefox and the participating runtime.

The successful Keycloak callback returns the browser
to the frontend so that it can retrieve the fresh
authentication state and CSRF token.

Local logout is supported and invalidates the relevant
application authorization state.

Local logout does not terminate the Keycloak SSO
session.

New authentication attempts require fresh
authentication through the selected route.

## Automated Tests

Run from the repository root:

```bash
node --test frontend/tests/*.test.cjs
```

### Frontend Component Results

Observed results on 28 November 2026:

| Test Suite | Passed |
|---|---:|
| Legacy Mock API Tests | 8 |
| API Feedback Tests | 10 |
| API Client Tests | 39 |
| Application Controller Tests | 13 |
| Total | 70 |

Total: 70 passed, 0 failed.

These tests use simulated requests and browser
components. They do not independently prove
successful real authentication or complete system
security.

The legacy mock API is retained for historical
component tests only and is not loaded by the UI.

### Integrated Regression Results

The Phase 2 integrated checkpoint recorded:

| Regression Suite | Passed | Failed |
|---|---:|---:|
| Trusted Backend Gate | 290 | 0 |
| Frontend Components | 70 | 0 |
| Combined | 360 | 0 |

Seven additional integration regression tests cover
frontend configuration, restricted asset hosting
and callback integration.

The seven tests are included in the recorded
backend regression total, rather than added to
the 360 combined total.

The backend regression suite includes simulated
OIDC and verifier dependencies.

The results describe observed test outcomes, not
a probability of security success.

These totals are separate from the standalone
face-verifier tests and the consolidated security
evaluation matrix.

## Observed Manual Tests

### Previous Standalone Implementation

Observed on 27 November 2026:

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

These observations describe the previous standalone
camera implementation.

They do not establish that every camera edge case
was repeated in the final integrated environment.

### Updated Frontend

Observed on 28 November 2026:

- Browser interface rendering: PASS.
- New interface sections displayed: PASS.
- Authentication controls disabled without backend: PASS.
- Unavailable authentication status feedback: PASS.

### Integrated Live Results

The Phase 2 report records the following
developer-reported integrated outcomes:

| Scenario | Reported Result |
|---|---|
| Correct password and TOTP; regular view | PASS |
| Correct password and enrolled genuine face | PASS |
| Password only or no active face reference | PASS - protected access blocked |
| Regular user requests administrator action | PASS - denied |
| Administrator inspection | PASS |
| Consumed proof, cancellation and logout | PASS |
| Enrollment and replacement approval | PASS |
| Impostor, no face or multiple faces | PASS - rejected |
| Permission denial or consent withdrawal | PASS |
| Expired capture challenge | PASS - denied |
| Withdrawal followed by face attempt | PASS - face denied; TOTP remains available |

These are developer-reported live outcomes and
have not been independently verified at the
recorded checkpoint.

### Presentation Experiments

On 29 November 2026, a photograph and prerecorded
video of the enrolled participant were presented
to the webcam in the controlled laboratory.

Both presentations were reported rejected.

The Phase 2 report includes observed evidence of
one facial verification rejection with protected
execution disabled.

The separate video result is operator-reported.

These limited experiments do not establish reliable
presentation-attack resistance.

## Frontend Hosting Files

The integrated trusted gate serves only the six
approved frontend assets:

- `frontend/index.html`
- `frontend/style.css`
- `frontend/js/api-client.js`
- `frontend/js/api-feedback.js`
- `frontend/js/camera.js`
- `frontend/js/app.js`

Tests, README files, legacy mock API files,
backend secrets, private model files and biometric
reference data must not be exposed through public
web routes.

The restricted hosting configuration forms part
of the recorded integration regression testing.

## Requirements

The frontend contributes to the following
established requirements:

| Requirement | Frontend Contribution |
|---|---|
| FR-06 | Webcam capture and cancellation |
| FR-07 | Supervised enrollment interaction |
| FR-09 | Bounded JPEG capture and user guidance |
| FR-18 | Face replacement interaction |
| FR-30 | Authentication method selection |
| NFR-02 | Consent and biometric privacy |
| NFR-07 | Browser interaction and actionable feedback |

Component tests and integrated observations provide
acceptance evidence within their recorded scope.

Complete independent requirement verification
remains outstanding.

See [Project Requirements](../PROJECT_REQUIREMENTS.md)
and [Requirements Traceability](../REQUIREMENTS_TRACEABILITY.md)
for the complete project requirements.

## Remaining Evaluation and Known Limitations

The frontend integration is completed within the
reported Phase 2 laboratory checkpoint.

The following limitations and evaluation gaps remain:

- Independent end-to-end security evaluation.
- Reproduction on a second virtual machine.
- Complete live client-manipulation testing.
- Complete live model-failure and timeout testing.
- Complete live automatic-fallback testing.
- Comprehensive integrated camera edge-case regression.
- Complete end-to-end authentication timing measurements.
- Reliable presentation-attack resistance is not established.
- No dedicated liveness detection is implemented.
- Local logout does not terminate Keycloak SSO.
- Failed authentication callbacks may display a JSON error.
- Administrators may need to reenter the original
  target account ID after callback navigation.

The Phase 2 report records 33 of 40 consolidated
security scenarios as passing within their recorded
scope, with seven remaining partially verified.

The consolidated matrix totals are separate from
the 360 automated regression tests and must be
checked against the committed evaluation files.

Recorded developer outcomes must not be presented
as independent security certification.

## References

- [Integration Contract](../contracts/api.md)
- [Project Requirements](../PROJECT_REQUIREMENTS.md)
- [Requirements Traceability](../REQUIREMENTS_TRACEABILITY.md)
- [Keycloak Documentation](../keycloak/README.md)
- [Final Integration Results](../backend/gate/docs/final-integration-results.md)
- [Final Backend Handoff](../backend/gate/docs/FINAL-HANDOFF.md)
- [Face Verifier Handoff](../backend/face-verifier/PART7-HANDOFF.md)
- [Linux Security Evaluation](../backend/gate/docs/linux-security-evaluation.md)
- [Security Evaluation](../tests/SECURITY-EVALUATION.md)
- [Test Cases](../test_cases.md)
