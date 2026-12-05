# Security Configuration

## 1. Overview

Keycloak provides centralized security configuration for the `multi-factor-authentication` realm.

The configured security controls cover password requirements, TOTP verification, brute-force protection, session management, token security, role-based access control, and security event logging.

This document describes the recorded realm configuration for Keycloak 26.8.2 and its relationship to the integrated Phase 2 laboratory implementation.

Keycloak manages identity and credential security, while the trusted Node.js gate independently enforces authentication evidence, session binding, facial verification completion and protected-operation authorization.

Configured security policies must be distinguished from independently verified runtime behavior.

## 2. Password Policy

The password policy establishes credential requirements and password expiration rules.

| Policy | Configured Value |
|---|---|
| Minimum Password Length | 8 characters |
| Minimum Uppercase Characters | 1 |
| Minimum Numerical Digits | 1 |
| Minimum Special Characters | 1 |
| Not Username | Enabled |
| Password Expiration | 365 days |

Users must satisfy the configured password requirements when creating or updating their passwords.

Passwords expire after 365 days, requiring users to update their credentials.

The configured policy prevents users from selecting their username as their password.

Both ordinary authentication routes require fresh password authentication.

## 3. TOTP Policy

Time-Based One-Time Password authentication provides a possession-based second authentication factor.

| Setting | Configured Value |
|---|---|
| OTP Type | TOTP |
| OTP Algorithm | HmacSHA1 |
| Number of Digits | 6 |
| Token Period | 30 seconds |
| Look-Ahead Window | 1 |
| Reusable Code | Disabled |

The authenticator generates a six-digit code every 30 seconds.

The configured look-ahead window accommodates limited time differences between the authenticator and the identity provider.

Successfully consumed OTP codes cannot be reused under the configured policy.

The 30-second generation period does not necessarily represent an exact acceptance lifetime because the configured validation window also affects code acceptance.

Supported authenticator applications include:

- FreeOTP.
- Google Authenticator.
- Microsoft Authenticator.

OTP enrollment secrets must remain confidential and must not be included in repository configuration files.

TOTP authentication operates independently of webcam availability and the private facial verifier.

Biometric enrollment, replacement, administrator approval and withdrawal require dedicated password and TOTP authentication.

## 4. Brute-Force Protection

### 4.1 Configuration

Brute-force detection restricts repeated authentication failures through temporary account lockouts.

| Setting | Configured Value |
|---|---|
| Brute-Force Detection | Enabled |
| Brute Force Mode | Lockout temporarily |
| Permanent Lockout | Disabled |
| Maximum Login Failures | 6 |
| Maximum Secondary Authentication Failures | 0 |
| Wait Time Strategy | Linear |
| Wait Increment | 30 minutes |
| Maximum Wait | 60 minutes |
| Failure Reset Time | 60 minutes |
| Quick Login Check | 1000 milliseconds |
| Minimum Quick Login Wait | 1 minute |

### 4.2 Lockout Behavior

The configured policy applies temporary restrictions to repeated failed authentication attempts.

- The configured failure threshold is six attempts.
- The wait increment is 30 minutes.
- The maximum temporary waiting period is 60 minutes.
- The failure reset interval is 60 minutes.
- Rapid consecutive failures may trigger the minimum one-minute waiting period.
- Permanent account lockout is disabled.

The maximum secondary authentication failures setting is configured as zero.

The exact lockout behavior depends on the failure counter and timing of authentication attempts.

Keycloak brute-force protection applies to supported password and OTP authentication executions. External facial verification failures are controlled separately by the application.

Complete live verification of account-lockout behavior remains partially verified under security test case T-28.

### 4.3 External Face Verification Retry Policy

The trusted gate applies a separate retry policy to external facial verification.

| Parameter | Laboratory Configuration |
|---|---|
| Maximum Face Mismatches | 3 |
| Failure Observation Window | 5 minutes |
| Face Verification Cooldown | 5 minutes |

These settings belong to the application gate rather than the Keycloak realm.

Failed facial verification does not automatically authorize access through another authentication method.

## 5. Session Security

Session policies restrict the duration of authenticated sessions and incomplete authentication processes.

### 5.1 Standard Sessions

| Setting | Configured Value |
|---|---|
| SSO Session Idle | 15 minutes |
| SSO Session Max | 1 hour |
| Client Session Idle | 10 minutes |
| Client Session Max | 30 minutes |

Idle timeouts restrict the permitted period of inactivity.

Maximum session lifetimes restrict the total duration of a session regardless of continued activity.

Client session restrictions provide shorter application-specific session lifetimes.

### 5.2 Offline Sessions

| Setting | Configured Value |
|---|---|
| Offline Session Idle | 30 days |
| Client Offline Session Idle | 0 |
| Offline Session Max Limited | Enabled |
| Offline Session Max | 30 days |
| Client Offline Session Max | 0 |

A zero client-specific timeout indicates that the corresponding realm-level offline session setting applies.

Offline access should only be requested when required by the application.

### 5.3 Authentication Time Limits

| Setting | Configured Value |
|---|---|
| Login Timeout | 5 minutes |
| Login Action Timeout | 2 minutes |
| Client Login Timeout | 1 minute |

These time limits restrict the validity of incomplete authentication processes, individual authentication actions, and authorization code exchanges.

### 5.4 Trusted Gate Session Policies

The integrated application maintains its own session and authentication-attempt state independently of the Keycloak realm session settings.

| Parameter | Laboratory Configuration |
|---|---|
| Local Gate Session Lifetime | 15 minutes |
| Maximum Authentication Attempt Lifetime | 5 minutes |
| Capture Challenge Lifetime | 60 seconds |
| Administrator Approval Lifetime | 10 minutes |
| Protected Operation Proof | Single-use |

The gate binds authentication attempts to the originating session, selected method, verified identity and requested operation.

The local session identifier is rotated following successful identity verification.

Cancellation, expiration, logout and relevant biometric reference changes invalidate dependent authorization state.

Local application logout does not terminate the Keycloak SSO session.

The application requires fresh authentication for new protected-operation attempts.

Local sessions and administrator approvals are maintained in memory. External credential changes require coordinated session invalidation.

## 6. Token Security

### 6.1 Token Configuration

| Setting | Configured Value |
|---|---|
| Default Signature Algorithm | RS256 |
| Access Token Lifespan | 5 minutes |
| Revoke Refresh Token | Enabled |
| Refresh Token Max Reuse | 0 |

RS256 provides digitally signed tokens whose authenticity and integrity can be verified using the identity provider's public signing keys.

The five-minute access token lifetime reduces the exposure period of compromised access tokens.

Refresh token rotation is enabled, with a maximum reuse value of zero. Applications must retain the latest refresh token returned after a successful refresh operation when refresh functionality is used.

### 6.2 Client-Level Token Security

Both `gate-totp` and `gate-face` use the following configuration:

| Setting | Configured Value |
|---|---|
| Client Authentication | Enabled |
| Client Authenticator | Client Secret |
| Standard Flow | Enabled |
| PKCE | S256 |
| Implicit Flow | Disabled |
| Direct Access Grants | Disabled |
| Service Accounts | Disabled |
| Refresh Tokens | Enabled |
| Lightweight Access Tokens | Disabled |

The Authorization Code Flow and PKCE protect the authorization code exchange.

Disabling unused authentication grants reduces unnecessary authentication paths for the two application clients.

Authentication Method Reference (AMR) mappers provide information about the authentication methods completed within Keycloak.

Detailed authentication flows and AMR configuration are documented in [AUTHENTICATION_FLOWS.md](AUTHENTICATION_FLOWS.md).

Although unused grants are disabled in the documented configuration, exhaustive live verification of alternative authentication grants remains incomplete under security test case T-08.

### 6.3 Token Validation Requirements

Issued tokens must be validated by the application before protected access is authorized.

Required validation includes:

- Signed identity token verification.
- Trusted issuer.
- Verified subject.
- Token expiration.
- Intended audience.
- Applicable client identity.
- Required authentication evidence.
- Assigned application roles.
- Authentication-attempt and session binding.

The integrated application uses `lab-resource` as its resource audience.

The gate validates the authorization response and relevant authentication method references before accepting identity evidence.

Successful token validation alone does not establish completion of external face verification.

Before executing a protected operation, the gate checks token activity through introspection and revalidates the selected authentication method, session state, required role and requested operation.

For the face route, the current biometric reference version is also checked.

The completed authentication proof is consumed once before the protected operation is executed.

## 7. Role-Based Access Control

Keycloak manages application role definitions and user role assignments.

| Realm Role | Purpose |
|---|---|
| `regular_user` | Standard application permissions |
| `administrator` | Administrator-level application permissions |

Realm role information is included in the access token under the `realm_access.roles` claim.

The trusted gate uses verified role information to enforce its authorization requirements.

The application administrator role is separate from Keycloak's built-in realm administration privileges.

The integrated laboratory system defines two ordinary protected operations:

| Operation | Required Role | Result |
|---|---|---|
| `view` | Regular user or administrator | Returns the protected file contents |
| `admin` | Administrator | Returns the protected file's SHA-256 digest and size |

Both operations require a completed, current authentication proof for the selected method and requested action.

Authentication success alone does not grant administrator privileges.

The protected resource is a fixed root-owned Linux file. Arbitrary file paths or shell commands are not accepted from the browser.

Biometric management authentication is purpose-bound and cannot be reused to authorize ordinary protected-resource operations.

## 8. Realm Account Settings

| Setting | Configured Value |
|---|---|
| User Registration | Disabled |
| Login with Email | Enabled |
| Duplicate Emails | Disabled |
| Remember Me | Disabled |
| Email Verification Requirement | Disabled |
| Self-Service Forgotten Password Reset | Disabled |
| Username Editing | Disabled |

Account creation and forgotten-password recovery are not exposed through the corresponding public Keycloak login options.

The disabled forgotten-password reset option does not prevent administrator-managed credential updates or other authorized credential-management operations.

Credential recovery follows supervised identity verification through authorized Keycloak administration.

Affected application authorization must be invalidated through coordinated session management.

## 9. Security Event Logging

### 9.1 User Events

| Setting | Configured Value |
|---|---|
| Save User Events | Enabled |
| Event Retention | 30 days |
| Event Listener | `jboss-logging` |

Keycloak records authentication-related events to support security monitoring and investigation.

Relevant configured events include:

| Event | Description |
|---|---|
| `LOGIN` | Successful authentication |
| `LOGIN_ERROR` | Failed authentication |
| `LOGOUT` | Successful logout |
| `LOGOUT_ERROR` | Failed logout |
| `CODE_TO_TOKEN` | Successful authorization code exchange |
| `CODE_TO_TOKEN_ERROR` | Failed authorization code exchange |
| `CLIENT_LOGIN` | Successful client authentication |
| `CLIENT_LOGIN_ERROR` | Failed client authentication |
| `REFRESH_TOKEN` | Successful token refresh |
| `REFRESH_TOKEN_ERROR` | Failed token refresh |
| `UPDATE_PASSWORD` | Password update |
| `UPDATE_PASSWORD_ERROR` | Failed password update |
| `UPDATE_CREDENTIAL` | Credential update |
| `UPDATE_CREDENTIAL_ERROR` | Failed credential update |
| `UPDATE_TOTP` | TOTP credential update |
| `UPDATE_TOTP_ERROR` | Failed TOTP credential update |
| `REMOVE_TOTP` | TOTP credential removal |
| `REMOVE_TOTP_ERROR` | Failed TOTP credential removal |
| `RESET_PASSWORD` | Password reset |
| `RESET_PASSWORD_ERROR` | Failed password reset |
| `USER_DISABLED_BY_TEMPORARY_LOCKOUT` | Temporary account lockout |

The table highlights security-relevant events from the enabled event configuration rather than listing every supported event.

External face verification events are managed separately by the application.

A successful Keycloak login event does not independently establish that the external face factor was completed or that a protected operation was authorized.

### 9.2 Administrator Events

| Setting | Configured Value |
|---|---|
| Save Admin Events | Enabled |
| Include Representation | Disabled |
| Event Retention | 30 hours |

Administrator events provide an audit trail for administrative operations affecting realm configuration, users, roles, clients, and authentication settings.

Detailed operation representations are excluded to reduce unnecessary exposure of configuration data.

## 10. Browser and Transport Security

### 10.1 Transport Security

| Setting | Configured Value |
|---|---|
| Realm SSL Requirement | External Requests |

The final integrated deployment uses HTTPS for communication between the identity provider and the application.

| Component | Laboratory Address |
|---|---|
| Keycloak | `https://id.test:8443` |
| Trusted Gate | `https://gate.test:8444` |
| Local Listen Address | `127.0.0.1` |

The private laboratory certificate authority is trusted by the browser and participating runtime.

The recorded Linux security evaluation observed port 8080 closed and HTTPS ports 8443 and 8444 open on loopback.

Certificate configuration and deployment requirements are documented in [DEPLOYMENT.md](DEPLOYMENT.md).

### 10.2 Keycloak Browser Security Headers

| Security Header | Configured Value |
|---|---|
| X-Content-Type-Options | `nosniff` |
| X-Frame-Options | `SAMEORIGIN` |
| Referrer-Policy | `no-referrer` |
| Strict-Transport-Security | `max-age=31536000; includeSubDomains` |
| Content-Security-Policy | `frame-src 'self'; frame-ancestors 'self'; object-src 'none';` |

These headers restrict unauthorized framing, MIME-type sniffing, referrer information disclosure, and insecure browser connections.

### 10.3 Trusted Gate Browser Security

The browser interface is served from the same HTTPS origin as the trusted gate.

The integrated application uses:

- Content Security Policy.
- No-store responses.
- Origin validation.
- CSRF protection for applicable state-changing requests.
- Secure session cookies.
- HttpOnly session cookies.
- SameSite=Lax session cookies.
- Restricted public frontend assets.

The session cookie carries an opaque session identifier rather than exposing identity-provider tokens to the browser.

Client secrets, private keys, biometric reference descriptors and private model files are not exposed through public web routes.

These application-level controls are separate from the Keycloak realm browser security settings.

## 11. Configuration Confidentiality

The repository contains configuration artifacts and technical documentation intended for sanitized publication.

The following sensitive information must remain outside version control:

- User passwords and credentials.
- Client secrets.
- TOTP enrollment secrets.
- Access and refresh tokens.
- Private signing and TLS keys.
- Private user data and runtime security records.
- Raw facial images.
- Biometric reference descriptors.
- Private participant biometric data.

Sensitive configuration must be provisioned privately when importing or deploying the realm.

Raw webcam images are processed temporarily rather than routinely retained as enrollment photographs.

Biometric reference withdrawal removes the active descriptor logically but does not guarantee forensic erasure.

## 12. Configuration References

- [Keycloak Overview](README.md)
- [Authentication Flows](AUTHENTICATION_FLOWS.md)
- [Deployment Guide](DEPLOYMENT.md)
- [Realm Configuration](realm-export.json)
- [Integration Contract](../contracts/api.md)
- [Final Integration Results](../backend/gate/docs/final-integration-results.md)
- [Linux Security Evaluation](../backend/gate/docs/linux-security-evaluation.md)
- [Security Evaluation](../tests/SECURITY-EVALUATION.md)
- [Keycloak Server Administration Guide](https://www.keycloak.org/docs/latest/server_admin/)

## 13. Recorded Security Evaluation

The Phase 2 report documents the integrated authentication and authorization system in the existing Kali Linux laboratory.

Additional authentication experiments conducted on 29 November 2026 recorded the following outcomes:

| Scenario | Recorded Result |
|---|---|
| Incorrect password | Pass within recorded scope |
| Missing OTP | Pass within recorded scope |
| Incorrect OTP | Pass within recorded scope |
| Expired OTP | Pass; timing operator-reported |
| Reused OTP | Pass; timing operator-reported |
| Unenrolled OTP account | Pass within tested attempt |
| Existing SSO session and alternative grants | Partial |
| Complete live account-lockout verification | Partial |

The exact cause of the callback failure following authenticator enrollment was not established.

The OTP rejection evidence does not independently establish the expiration or reuse timing.

The integrated project regression checkpoint recorded:

| Suite | Passed | Failed |
|---|---:|---:|
| Backend Gate | 290 | 0 |
| Frontend | 70 | 0 |
| Combined | 360 | 0 |

These are project-wide recorded regression results, not standalone Keycloak test results.

The consolidated security evaluation matrix contains:

| Status | Scenarios |
|---|---:|
| Pass within recorded scope | 33 |
| Partial | 7 |
| Pending | 0 |
| Failed recorded | 0 |
| Total | 40 |

The security evaluation matrix is separate from the automated regression suites.

The recorded results represent developer evaluation and do not establish exhaustive protection against all authentication bypasses.

Independent security evaluation and reproduction on a second virtual machine remain outstanding.

External facial verification remains experimental. No dedicated liveness detection is implemented, and reliable presentation-attack resistance has not been established.

The realm configuration values and the observed runtime security behavior must be interpreted separately.
