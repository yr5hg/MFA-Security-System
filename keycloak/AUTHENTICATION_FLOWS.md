# Authentication Flows

## 1. Overview

The MFA Security System uses two dedicated Keycloak authentication flows:

- **Password + TOTP:** Both factors are verified by Keycloak.
- **Password + Face Verification:** Keycloak verifies the password, while a private local Human.js verifier performs facial verification before protected access is granted.

The user selects one second-factor method and a protected operation before authentication begins. Both ordinary authentication routes require fresh password authentication.

The trusted gate validates authentication evidence, session state, the selected method, the requested operation and role-based permissions before authorizing protected access.

Sensitive biometric management operations require dedicated password and TOTP authentication.

## 2. Client and Flow Configuration

| Configuration | TOTP | Face |
|---|---|---|
| Client ID | `gate-totp` | `gate-face` |
| Browser Flow | `mfa-totp-browser` | `mfa-face-browser` |
| Protocol | OpenID Connect | OpenID Connect |
| Client Type | Confidential | Confidential |
| Standard Flow | Enabled | Enabled |
| PKCE | S256 | S256 |

Each client is assigned its corresponding browser flow through **Authentication Flow Overrides**.

The integrated system uses Keycloak 26.8.2 and the OpenID Connect Authorization Code Flow with PKCE S256.

Authentication attempts are bound to the originating session, selected client, requested operation, state, nonce and expiration.

## 3. Password + TOTP Flow

**Flow:** `mfa-totp-browser`

| Execution | Requirement |
|---|---|
| Username Password Form | Required |
| OTP Form | Required |

```mermaid
flowchart TD
    A[Username and Password] --> B{Valid Credentials?}
    B -->|No| C[Authentication Failed]
    B -->|Yes| D[Enter TOTP]
    D --> E{Valid TOTP?}
    E -->|No| C
    E -->|Yes| F[Keycloak Authentication Successful]
    F --> G[Authorization Code]
    G --> H[Trusted Gate Validates Identity and AMR]
    H --> I{Valid Authentication Evidence?}
    I -->|No| J[Access Denied]
    I -->|Yes| K[TOTP Proof Complete]
```

Both factors must be successfully verified before Keycloak completes the TOTP authentication flow.

The trusted gate validates the returned identity, expected client, authentication method references, token audience, session binding and application role.

A completed TOTP proof does not automatically authorize every operation. Protected execution requires a separate authorization decision.

The configured TOTP policy uses:

- Six-digit codes.
- A 30-second generation period.
- A look-ahead window of one.
- Disabled OTP reuse.

The TOTP route operates independently of webcam availability and facial verification.

## 4. Password + Face Verification Flow

**Flow:** `mfa-face-browser`

| Execution | Requirement |
|---|---|
| Username Password Form | Required |
| OTP Form | Not Included |
| Face Verification | External to Keycloak |

```mermaid
flowchart TD
    A[Username and Password] --> B{Valid Credentials?}
    B -->|No| C[Authentication Failed]
    B -->|Yes| D[Keycloak Authentication Successful]
    D --> E[Authorization Code]
    E --> F[Trusted Gate Validates Identity and AMR]
    F --> G{Valid Authentication Evidence?}
    G -->|No| H[Access Denied]
    G -->|Yes| I[Pending Face Verification]
    I --> J[Consent and One-Use Capture Challenge]
    J --> K[Private Human.js Face Comparison]
    K --> L{Face Verified?}
    L -->|No| H
    L -->|Yes| M[Revalidate Session and Reference Version]
    M --> N{Valid Current State?}
    N -->|No| H
    N -->|Yes| O[Face Proof Complete]
```

Successful Keycloak authentication completes only the first factor.

The trusted gate places the authentication attempt in `pending_face` status until the additional facial evidence is validated.

The browser captures a bounded JPEG with user consent and submits it with the current CSRF token and one-use capture challenge.

The private Human.js verifier compares the captured face against the active reference associated with the authenticated account.

The experimental facial verification policy uses:

- Human version 3.3.6.
- TensorFlow.js version 4.22.0 with WASM.
- Similarity threshold of 0.66.
- Maximum JPEG size of 1 MiB.
- Capture challenge lifetime of 60 seconds.
- Worker timeout of 10 seconds.

A finite similarity score at or above 0.66 is necessary for a successful match under the frozen experimental policy.

After successful comparison, the trusted gate revalidates the session, account, role and reference version before marking the attempt `face_verified`.

Missing enrollment, invalid images, mismatches, expired challenges and verifier failures cannot authorize protected access.

Facial verification does not provide certified liveness detection or guaranteed presentation-attack resistance.

## 5. Authentication Method Reference (AMR)

### Authenticator References

| Authentication Method | Reference |
|---|---|
| Password | `pwd` |
| TOTP | `otp` |

### Protocol Mapper Configuration

| Setting | TOTP Client | Face Client |
|---|---|---|
| Dedicated Scope | `gate-totp-dedicated` | `gate-face-dedicated` |
| Mapper Name | `totp-amr-mapper` | `face-amr-mapper` |
| Mapper Type | Authentication Method Reference | Authentication Method Reference |
| Add to ID Token | ON | ON |
| Add to Access Token | ON | ON |
| Add to Lightweight Access Token | OFF | OFF |

### Expected AMR Claims

**TOTP route:**

```json
{
  "amr": ["pwd", "otp"]
}
```

**Face route — Keycloak authentication stage:**

```json
{
  "amr": ["pwd"]
}
```

Face verification is not represented as a completed authentication factor by Keycloak. It must be verified separately by the trusted gate and private facial verifier.

The trusted gate checks the authentication method references associated with the selected client and rejects insufficient or inconsistent authentication evidence.

An active token alone is not sufficient proof of completed multi-factor authentication.

## 6. Integration Parameters

| Parameter | Configured Value |
|---|---|
| Keycloak HTTPS Origin | `https://id.test:8443` |
| Trusted Gate HTTPS Origin | `https://gate.test:8444` |
| TOTP Callback URL | `https://gate.test:8444/oidc/totp/callback` |
| Face Callback URL | `https://gate.test:8444/oidc/face/callback` |
| Resource Audience | `lab-resource` |
| Maximum Authentication Attempt Lifetime | 5 minutes |
| Local Gate Session Lifetime | 15 minutes |
| Capture Challenge Lifetime | 60 seconds |
| Administrator Approval Lifetime | 10 minutes |

The integrated gate performs server-side authorization-code exchange, signed identity validation, session binding, AMR validation, audience validation and application-role checks.

The local session identifier is rotated following successful identity verification.

Before executing a protected operation, the gate revalidates the authentication evidence, session state, requested action, required role and token activity through introspection.

For facial authentication, the active biometric reference version is checked again.

A completed authentication proof is consumed once before the protected operation is executed.

See the [Integration Contract](../contracts/api.md) for the detailed communication interface.

## 7. Authentication Requirements

- Both clients use their designated authentication flows.
- Fresh authentication is required for the selected route.
- Required authentication factors must not be bypassed through existing SSO sessions.
- Issued tokens must be validated before granting protected access.
- Password authentication alone is insufficient to complete the face authentication route.
- Successful MFA does not replace role-based authorization.
- Authentication evidence cannot be reused across different methods, sessions or purposes.
- Completed proofs authorize at most one protected operation.
- Cancellation, expiration and local logout invalidate the relevant authorization state.
- Local logout does not terminate the Keycloak SSO session.
- Facial verification failure must not trigger an automatic fallback to password-only authentication.
- Biometric enrollment and replacement require dedicated owner password and TOTP authentication, consent and supervised administrator approval.
- Biometric withdrawal requires dedicated owner password and TOTP authentication and explicit confirmation.
- Biometric management evidence cannot authorize ordinary protected-resource operations.

## 8. Integration and Verification Status

The Phase 2 report records an integrated laboratory implementation of both authentication routes within Kali Linux.

The developer reported successful TOTP authentication, facial verification and protected-resource authorization.

Additional live authentication experiments conducted on 29 November 2026 recorded:

- Rejection of incorrect passwords.
- Incomplete authentication when OTP was missing.
- Rejection of incorrect OTP codes.
- Reported rejection of expired and reused OTP codes.
- Required authenticator enrollment for an unenrolled account, followed by callback denial.
- Fresh authentication requirements when an existing SSO session was present.

Expiration and reuse timing were operator-reported. The exact cause of the unenrolled-account callback failure was not established.

Testing of alternative grants remains partially verified. The recorded results do not establish exhaustive protection against every possible Keycloak authentication bypass.

Independent security evaluation and deployment reproduction on a second virtual machine remain outstanding.

Additional security policies are documented in [SECURITY_CONFIGURATION.md](SECURITY_CONFIGURATION.md).

Supporting evidence is available in:

- [Final Integration Results](../backend/gate/docs/final-integration-results.md)
- [Security Evaluation](../tests/SECURITY-EVALUATION.md)
- [Test Cases](../test_cases.md)
- [Face Verifier Handoff](../backend/face-verifier/PART7-HANDOFF.md)
