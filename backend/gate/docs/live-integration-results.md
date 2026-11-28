# Live MFA Integration Results

## Test environment

- Date: November 28, 2026
- Operating system: Kali Linux
- Virtualization: VirtualBox
- Identity provider: Keycloak
- Trusted access-control gate: Node.js
- Biometric verifier: Human.js
- Experimental face similarity threshold: 0.66
- Transport: HTTPS with a private laboratory CA
- Authentication methods: password + TOTP or password + face

## 1. Deployment

| Test | Reported result |
|---|---|
| Keycloak discovery endpoint | PASS |
| Gate health endpoint | PASS |
| TOTP OIDC initialization | PASS |
| Face OIDC initialization | PASS |
| Private reference store initialization | PASS |
| Face verifier initialization | PASS |

## 2. TOTP authentication

| Test | Reported result |
|---|---|
| Regular-user authentication and resource access | PASS |
| Reuse of consumed authentication proof rejected | PASS |
| Administrator protected operation | PASS |
| Disabled face authentication fails closed | PASS |

## 3. Biometric integration

| Test | Reported result |
|---|---|
| Unenrolled account denied face access | PASS |
| Administrator enrollment approval | PASS |
| Owner enrollment using password and TOTP | PASS |
| Genuine face verification | PASS |
| Protected operation using face authentication | PASS |
| Authentication proof replay rejected | PASS |
| Impostor photograph rejected | PASS |

## 4. Biometric lifecycle

| Test | Reported result |
|---|---|
| Duplicate initial enrollment rejected | Live result not separately confirmed |
| Administrator replacement approval | PASS |
| Reference replacement | PASS |
| Previous session invalidation | PASS |
| Authentication using replacement reference | PASS |
| Owner biometric withdrawal | PASS |
| Face authentication denied after withdrawal | PASS |
| TOTP remains available after withdrawal | PASS |

## 5. Supervised account recovery

| Test | Reported result |
|---|---|
| Authorization rejected after Keycloak session revocation | PASS |
| Gate shutdown during credential maintenance | PASS |
| Password reset | PASS |
| New TOTP credential configuration | PASS |
| Fresh authentication with recovered credentials | PASS |
| Protected operation after recovery | PASS |
| Old password rejected | PASS |
| Withdrawal request with face inference disabled | PASS; reference was already withdrawn |
| Face verifier restoration | PASS |
| Withdrawn reference remains unavailable | PASS |

Active reference withdrawal while face inference is
disabled is covered by automated integration testing.

## 6. Observed integration issues

### Keycloak browser session isolation

Switching between regular-user and administrator
accounts within the same browser session caused
an authentication conflict.

Separate normal and private browser sessions
resolved the conflict.

### OTP configuration callback

The initial callback following OTP reconfiguration
was rejected by the gate.

After revoking the setup session and performing
fresh password and TOTP authentication, access
was successfully restored.

The precise cause of the initial callback rejection
was not independently established.

No authentication validation was weakened.

### Image input dimensions

The original impostor photograph exceeded the
maximum permitted image dimensions.

It was resized to 1280 by 720 pixels before testing.

## 7. Limitations

- These are developer-performed laboratory tests.
- Independent evaluation remains pending.
- The biometric threshold is experimental.
- The limited image samples do not establish
  population-level biometric accuracy.
- Face verification does not provide liveness
  or presentation-attack detection.
- Recovery requires supervised Keycloak administration.
- Gate sessions and approvals are maintained in memory.
- External credential changes are not automatically
  synchronized with every gate session.
- Biometric withdrawal is logical deletion rather
  than guaranteed forensic erasure.
- The temporary biometric testing interface is not
  the final application frontend.

No passwords, OTP codes, access tokens, photographs,
biometric descriptors or session secrets are included
in this document.
