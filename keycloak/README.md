# Keycloak — Identity and Authentication

## 1. Overview

Keycloak serves as the centralized identity provider for the MFA Security System. It manages user identities, credentials, authentication flows, TOTP verification, roles, sessions, tokens, and authentication security policies.

The integrated Phase 2 laboratory implementation uses Keycloak together with a trusted Node.js gate and a private Human.js facial verifier.

Keycloak provides trusted identity and authentication evidence, while the gate independently enforces second-factor completion, session validity, role-based authorization and protected-operation access.

## 2. Environment

| Component | Configuration |
|---|---|
| Operating System | Kali Linux |
| Virtual Machine | Oracle VirtualBox |
| Keycloak Version | 26.8.2 |
| Installed Java Version | OpenJDK 25.0.4 |
| Realm | `multi-factor-authentication` |
| Authentication Protocol | OpenID Connect (OIDC) |
| Authorization Flow | Authorization Code |
| PKCE Method | S256 |
| Keycloak HTTPS Origin | `https://id.test:8443` |
| Trusted Gate HTTPS Origin | `https://gate.test:8444` |
| Resource Audience | `lab-resource` |

The reported integrated deployment operates locally within the Kali Linux virtual machine using trusted HTTPS certificates.

## 3. Authentication Methods

The realm uses two dedicated confidential clients with separate authentication flows.

| Configuration | TOTP | Face Verification |
|---|---|---|
| Client ID | `gate-totp` | `gate-face` |
| Browser Flow | `mfa-totp-browser` | `mfa-face-browser` |
| First Factor | Password | Password |
| Second Factor | TOTP | Face Verification |
| Verification Location | Keycloak | Keycloak and External Verifier |
| Expected AMR | `pwd`, `otp` | `pwd` |
| Fresh Authentication | Required | Required |

Keycloak verifies both authentication factors in the TOTP flow. In the face authentication flow, Keycloak verifies the password, while facial verification is performed externally by the private Human.js verifier.

Authentication Method Reference (AMR) mappers communicate the completed Keycloak authentication methods through issued tokens.

The face client provides password authentication evidence only. Successful Keycloak authentication does not complete the face route or independently authorize protected access.

The trusted gate validates the selected client, signed identity, authentication evidence, session binding, token audience and application role.

Ordinary protected operations require password authentication and exactly one selected second factor.

Sensitive biometric management operations require dedicated password and TOTP authentication.

For detailed authentication workflows, see [AUTHENTICATION_FLOWS.md](AUTHENTICATION_FLOWS.md).

## 4. Security Controls

| Security Control | Purpose |
|---|---|
| Password Policy | Enforces password requirements |
| TOTP Policy | Controls OTP generation and reuse |
| Brute-Force Detection | Restricts repeated authentication failures |
| Role Mapping | Associates users with application roles |
| Session Management | Restricts session duration and inactivity |
| Token Security | Controls token lifetime and refresh behavior |
| User Event Logging | Records authentication-related events |
| Admin Event Logging | Records administrative configuration changes |
| HTTPS | Protects authentication traffic in transit |
| Separate Confidential Clients | Separates password-and-TOTP evidence from password-only identity evidence |
| PKCE S256 | Protects the authorization-code exchange |
| Fresh Authentication | Prevents ordinary authentication attempts from relying solely on an existing SSO session |

### TOTP Policy

| Parameter | Configuration |
|---|---|
| OTP Type | Time-based OTP (TOTP) |
| Number of Digits | 6 |
| Generation Period | 30 seconds |
| Look-Ahead Window | 1 |
| OTP Reuse | Disabled |

The TOTP route operates independently of the webcam and facial verification component.

A valid password alone is insufficient to authorize protected operations through either authentication route.

The local gate maintains its own session and purpose-bound authentication attempts independently of Keycloak session management.

Local gate logout invalidates the relevant local authorization state but does not terminate the Keycloak SSO session.

The gate checks token activity through introspection before protected execution. Completed authentication evidence is consumed once for the authorized operation.

Detailed security policy values are documented in [SECURITY_CONFIGURATION.md](SECURITY_CONFIGURATION.md).

## 5. Realm Roles

| Role | Purpose |
|---|---|
| `regular_user` | Standard application access |
| `administrator` | Administrator-level application access |

Keycloak manages role assignments and communicates role information through tokens. Application-level permissions are enforced by the trusted gate.

The integrated laboratory system defines two ordinary protected operations:

| Operation | Required Application Role | Result |
|---|---|---|
| `view` | Regular user or administrator | Returns the protected file contents |
| `admin` | Administrator | Returns the protected file's SHA-256 digest and size |

Both ordinary operations require completed authentication through the selected route.

Successful authentication does not automatically grant administrator privileges.

Biometric enrollment and replacement require supervised administrator approval, dedicated owner password and TOTP authentication, and explicit consent.

Biometric withdrawal requires dedicated owner password and TOTP authentication and explicit confirmation.

Application administrator privileges must not be confused with Keycloak administration privileges.

## 6. Directory Structure

| File | Description |
|---|---|
| [README.md](README.md) | Keycloak component overview |
| [AUTHENTICATION_FLOWS.md](AUTHENTICATION_FLOWS.md) | Authentication flows, client configuration, and AMR mappings |
| [SECURITY_CONFIGURATION.md](SECURITY_CONFIGURATION.md) | Security policies and detailed configuration values |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Realm import, HTTPS configuration, and integration parameters |
| [realm-export.json](realm-export.json) | Exported realm configuration for identity provider setup |

## 7. Realm Configuration

The realm configuration can be exported and imported to reproduce the identity provider setup across compatible Kali Linux environments.

The repository contains the realm configuration export in `realm-export.json`.

Only reviewed and sanitized configuration artifacts are suitable for publication.

Actual client credentials, user accounts, TOTP enrollment, TLS certificates, private keys and other sensitive deployment material require separate local provisioning.

Importing the realm configuration alone does not reproduce the complete integrated authentication system.

Independent reproduction of the complete deployment on a second virtual machine remains outstanding.

For deployment instructions, see [DEPLOYMENT.md](DEPLOYMENT.md).

## 8. Security and Confidentiality

The following sensitive information must not be committed to the repository:

- User credentials.
- Client secrets.
- TOTP enrollment secrets.
- Access and refresh tokens.
- TLS private keys.
- Keycloak runtime databases.
- Raw facial images.
- Biometric reference descriptors.
- Private participant biometric data.

Only reviewed, non-sensitive documentation and sanitized configuration artifacts are suitable for publication.

Testing must use authorized laboratory accounts and consenting participants.

Facial verification is experimental and does not provide certified liveness detection or guaranteed presentation-attack resistance.

The trusted gate must reject incomplete, invalid, expired or inconsistent authentication evidence.

No failed facial verification may result in automatic authorization through password-only authentication.

## 9. Integration and Verification Status

The Phase 2 report documents an integrated laboratory implementation of Keycloak, the trusted Node.js gate, the browser interface and the private Human.js verifier.

The confidential-client setup test recorded successful client authentication and rejection of an invalid token for both `gate-totp` and `gate-face`.

Both ordinary authentication routes and protected-resource authorization were reported operational by the developer.

### Recorded Authentication Experiments

Additional experiments conducted on 29 November 2026 recorded:

- Rejection of incorrect passwords.
- Incomplete authentication when OTP was missing.
- Rejection of incorrect OTP codes.
- Reported rejection of expired OTP codes.
- Reported rejection of reused OTP codes.
- Required authenticator enrollment for an unenrolled account, followed by callback denial.
- Fresh authentication requirements when an existing SSO session was present.

Expiration and reuse timing were operator-reported. The exact cause of the unenrolled-account callback failure was not established.

Alternative-grant testing and complete live account-lockout verification remain partially verified.

### Recorded Project Regression Results

| Regression Suite | Passed | Failed |
|---|---:|---:|
| Trusted Backend Gate | 290 | 0 |
| Frontend | 70 | 0 |
| Combined | 360 | 0 |

These totals describe the recorded project-wide integration checkpoint, not a standalone Keycloak test suite.

The results do not establish exhaustive security validation.

Independent security evaluation and deployment reproduction on a second virtual machine remain outstanding.

## 10. References

- [Authentication Flows](AUTHENTICATION_FLOWS.md)
- [Security Configuration](SECURITY_CONFIGURATION.md)
- [Deployment Guide](DEPLOYMENT.md)
- [Integration Contract](../contracts/api.md)
- [Final Integration Results](../backend/gate/docs/final-integration-results.md)
- [Security Evaluation](../tests/SECURITY-EVALUATION.md)
- [Linux Security Evaluation](../backend/gate/docs/linux-security-evaluation.md)
- [Test Cases](../test_cases.md)
- [Official Keycloak Documentation](https://www.keycloak.org/documentation)
