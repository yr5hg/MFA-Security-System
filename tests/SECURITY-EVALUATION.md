# MFA Security System — Security Evaluation

## 1. Evaluation Overview

This evaluation examines the effectiveness of the
proposed flexible two-factor authentication model
implemented in a controlled Kali Linux laboratory.

The system supports two authentication methods:

- Password + TOTP.
- Password + Face Verification.

The objective is to determine whether authentication,
authorization and operating-system security controls
prevent unauthorized protected resource access.

The evaluation consolidates previously executed
developer tests and additional live experiments
performed on November 29, 2026.

It does not represent an independent security
certification.

## 2. Experimental Environment

| Component | Technology |
|---|---|
| Operating system | Kali Linux |
| Virtualization | Oracle VirtualBox |
| Runtime | Node.js 24.22.2 |
| Identity provider | Keycloak 26.8.2 |
| Face verification | Human.js 3.3.6 |
| Inference backend | TensorFlow.js 4.22.0 / WASM |
| Browser | Firefox |
| Network evaluation | Nmap 7.95 |
| Transport security | HTTPS with private laboratory CA |
| Protected resource | Restricted Linux file |

## 3. Experimental Parameters

| Parameter | Value |
|---|---|
| Face similarity threshold | 0.66 |
| TOTP digits | 6 |
| TOTP period | 30 seconds |
| TOTP look-ahead window | 1 |
| TOTP reuse | Disabled |
| Authentication attempt lifetime | 300 seconds |
| Face capture challenge | 60 seconds |
| Administrator approval lifetime | 600 seconds |
| Maximum image size | 1 MiB |
| Face inference timeout | 10 seconds |
| Face failure threshold | 3 attempts |
| Face failure window | 5 minutes |
| Face cooldown | 5 minutes |

The face similarity threshold is experimental and
is not validated for production authentication.

## 4. Automated Testing

| Test suite | Passed | Failed |
|---|---:|---:|
| Trusted backend | 290 | 0 |
| Frontend | 70 | 0 |
| Combined | 360 | 0 |

The frontend suite includes eight legacy mock tests.
Mock code is not served by the deployed application.

Backend automated integration tests use simulated
dependencies to exercise authentication and security
failure conditions.

The automated results were recorded during the
implementation checkpoints and reused in this
evaluation rather than unnecessarily rerunning
the same test suites.

## 5. Additional Live Authentication Experiments

Date: November 29, 2026.

Operator: Anas Musa.

| Experiment | Observed result | Status |
|---|---|---|
| Incorrect password on TOTP path | Invalid username or password | PASS |
| Incorrect password on face path | Invalid username or password | PASS |
| Missing OTP | Authentication incomplete | PASS |
| Incorrect OTP | Invalid authenticator code | PASS |
| Expired OTP | Rejected | PASS |
| Previously consumed OTP | Rejected | PASS |
| Existing SSO session | Fresh authentication required | PASS |
| Account without OTP enrollment | Authenticator setup required; callback rejected | PASS |

Browser screenshots demonstrate password rejection,
OTP rejection and successful TOTP authentication.

The timing conditions for expired and reused OTP
experiments and the existing-session sequence are
supported by the developer's reported observations.

The account without OTP enrollment was required to
configure a mobile authenticator. A subsequent
callback returned authentication_failed.

The exact cause of that callback failure was not
separately established.

No successful password-only authentication was
observed during this experiment.

## 6. Biometric Accuracy Evaluation

The face verifier was previously evaluated using
a small calibration and held-out sample set.

### Calibration Results

| Comparison type | Trials | Errors |
|---|---:|---:|
| Genuine | 6 | 0 false rejections |
| Impostor | 12 | 0 false acceptances |

### Held-Out Results

| Comparison type | Trials | Errors |
|---|---:|---:|
| Genuine | 3 | 1 false rejection |
| Impostor | 6 | 0 false acceptances |

Held-out false acceptance rate:

FAR = 0 / 6 = 0%

Held-out false rejection rate:

FRR = 1 / 3 = 33.33%

Held-out observed accuracy:

Accuracy = 8 / 9 = 88.89%

The standalone verifier recorded a median
verification time of 563 milliseconds using
Node.js 24.22.2.

These measurements do not include the complete
browser authentication and protected-operation
execution time.

The sample size is insufficient to establish
population-level biometric accuracy.

## 7. Biometric Presentation Evaluation

Photograph and prerecorded video presentations
of the consenting enrolled participant were
evaluated using the laptop webcam.

| Presentation type | Observed result |
|---|---|
| Photograph | Rejected |
| Prerecorded video | Rejected, developer-reported |

The available screenshot shows:

    Access denied. (face_verification_failed)

The protected-operation button was disabled.

The developer reported difficulty presenting the
mobile phone screen to the laptop webcam.

Image quality, reflections, lighting and camera
focus may have affected verification.

The exact cause of rejection was not established.

The system does not implement dedicated liveness
or presentation-attack detection.

Consequently, these observations do not establish
reliable resistance to photograph or video attacks.

Further controlled experiments are required.

## 8. Authorization and Session Security

Previously recorded tests evaluated:

- Role-based access control.
- Missing authentication evidence.
- Incorrect token issuer and audience.
- Expired and revoked authentication evidence.
- Cross-method authentication evidence.
- Unauthorized resource execution.
- Replay of consumed authentication proofs.
- Concurrent execution requests.
- Cross-origin requests.
- Invalid CSRF tokens.
- Authentication cancellation.
- Local logout.
- Keycloak unavailability.

Automated tests demonstrated that the gate denies
protected operations when required security
conditions are not satisfied.

Live integration demonstrated successful regular-user
resource access and administrator integrity inspection.

Regular users were denied administrator-only
operations.

## 9. Linux Security Evaluation

### Filesystem Permissions

| Resource | Mode | Ownership |
|---|---|---|
| Protected directory | 750 | root:mfa-gate |
| Protected resource | 640 | root:mfa-gate |
| Private state directory | 700 | mfa-gate:mfa-gate |
| Biometric reference records | 600 | mfa-gate:mfa-gate |
| Gate environment file | 600 | root:root |
| Client secret files | 640 | root:mfa-gate |

Ordinary operating-system users were denied direct
access to the protected resource and private state.

The dedicated gate service account could read
the protected resource but could not modify it.

### Network Evaluation

Tool: Nmap 7.95.

| Port | Observed state |
|---|---|
| 8080/tcp | Closed |
| 8443/tcp | Open |
| 8444/tcp | Open |

The selected ports were scanned on the loopback
interface.

The Keycloak and gate services were verified to
listen on loopback rather than wildcard addresses.

### Service Isolation

The gate runs under a dedicated non-root account
with systemd security restrictions.

The systemd-analyze security utility reported:

    5.8 MEDIUM

This represents service sandboxing exposure,
not overall application security or compliance.

## 10. Comparison with Password-Only Authentication

| Security property | Password-only model | Proposed model |
|---|---|---|
| Stolen password alone | Potential account access | Insufficient for protected access |
| Second authentication factor | Not required | Required |
| TOTP reuse protection | Not applicable | Configured and tested |
| Biometric verification | Not available | Supported |
| Selectable second factor | Not available | Supported |
| Protected resource authorization | Implementation dependent | Enforced by trusted gate |
| Role validation | Implementation dependent | Explicitly enforced |

This is a conceptual baseline comparison supported
by the proposed model's authentication tests.

A separate password-only application was not
implemented and benchmarked.

No numerical performance improvement over an
independent password-only baseline is claimed.

## 11. Consolidated Test Matrix

| Status | Number of scenarios |
|---|---:|
| PASS within recorded scope | 33 |
| PARTIAL | 7 |
| PENDING | 0 |
| FAIL recorded | 0 |
| Total | 40 |

The matrix scenarios are not additional automated
tests and must not be added to the 360-test total.

PASS applies only to the explicitly documented
scope of each experiment.

Presentation experiment completion does not
establish spoof resistance.

Seven scenarios remain partially verified:

- T-08: Alternative authentication grant testing.
- T-15: Full live client-manipulation evaluation.
- T-23: Live missing-model and timeout evaluation.
- T-28: Live Keycloak brute-force lockout evaluation.
- T-29: Packet-level traffic evaluation.
- T-30: Separate baseline experiment and timing.
- T-35: Full live automatic-fallback evaluation.

See ../test_cases.md for the detailed results.

## 12. Limitations

- Limited biometric dataset.
- Experimental similarity threshold.
- No dedicated liveness detection.
- No population-level biometric validation.
- Local logout does not terminate Keycloak SSO.
- Sessions and approvals are stored in memory.
- Logical biometric deletion is not forensic erasure.
- Systemd exposure remains medium.
- Network scanning was limited in scope.
- Deployment on another VM has not been verified.
- Independent evaluation remains unconfirmed.

## 13. Conclusion

The recorded developer experiments demonstrate
successful operation of both selectable
authentication methods.

The trusted gate enforces the required
authentication evidence and role restrictions
before allowing protected resource execution.

The observed negative tests support the
default-deny security architecture.

The biometric findings also demonstrate the
importance of distinguishing facial similarity
from reliable proof of liveness.

The proposed model is suitable as a controlled
academic demonstration, subject to its documented
limitations.

Further evaluation is required before considering
production deployment.

## 14. Evidence Attribution

- Anas Musa: Trusted gate, live integration,
  Linux security and additional authentication
  and presentation experiments.
- Omar Aljaouni: Keycloak configuration.
- Sara Alqadi: Frontend and component testing.
- Yousef Taha: Biometric calibration and
  runtime compatibility.
- Hamzeh Abu Jumaa: Assigned independent
  evaluation responsibility; separate execution
  or review is not yet confirmed.

No independent testing is attributed to a team
member without supporting evidence.

## 15. Supporting Evidence

- ../test_cases.md
- ../backend/gate/docs/final-integration-results.md
- ../backend/gate/docs/live-integration-results.md
- ../backend/gate/docs/linux-security-evaluation.md
- ../backend/face-verifier/PART7-HANDOFF.md
- ../keycloak/SECURITY_CONFIGURATION.md
- ../contracts/api.md

Raw credentials, OTP enrollment QR codes,
authorization tokens, photographs and biometric
descriptors are excluded from this document.
