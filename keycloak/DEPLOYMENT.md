# Keycloak Deployment

## 1. Environment

| Component | Configuration |
|---|---|
| Operating System | Kali Linux |
| Virtual Machine | Oracle VirtualBox |
| Keycloak Version | 26.8.2 |
| Installed Java Version | OpenJDK 25.0.4 |
| Realm | `multi-factor-authentication` |

The Phase 2 integrated laboratory implementation operates locally inside the Kali Linux virtual machine.

Verify the installed software versions:

```bash
java -version
bin/kc.sh --version
```

Installation instructions are documented in [KALI_SETUP.md](../KALI_SETUP.md).

## 2. Service Configuration

| Component | Address |
|---|---|
| Local Development (initial setup only) | `http://127.0.0.1:8080` |
| Keycloak HTTPS | `https://id.test:8443` |
| Application Gate | `https://gate.test:8444` |
| Local Listen Address | `127.0.0.1` |

The HTTPS addresses were used in the reported integrated Phase 2 laboratory deployment.

The final laboratory configuration uses loopback HTTPS rather than development-mode HTTP.

For a single-VM deployment, configure the following hostname mappings in `/etc/hosts`:

```text
127.0.0.1 id.test
127.0.0.1 gate.test
```

The identity provider and trusted gate are intended to remain accessible only within the authorized local laboratory environment.

## 3. Realm Configuration

The realm configuration contains:

- Authentication clients and browser flow bindings.
- Authentication executions and authenticator references.
- Protocol mappers.
- Realm roles.
- Password and OTP policies.
- Brute-force protection.
- Session and token settings.
- Security event configuration.

### Realm Export

Navigate to:

`Realm settings → Action → Partial export`

Enable the export of clients, groups and roles.

Save the configuration as `realm-export.json`.

Only sanitized configuration may be committed to the public repository. Actual client credentials, private keys and sensitive deployment material must be provisioned separately.

### Realm Import

1. Open the Keycloak administration console.
2. Select **Create realm**.
3. Upload the exported JSON configuration.
4. Review and import the configuration.
5. Provision the required test accounts and client credentials.
6. Verify authentication flow bindings, protocol mappers, roles and security policies.

A partial realm export does not include user accounts, runtime sessions, historical event logs or TLS private keys. Client secrets require separate configuration.

Existing realm configurations must be backed up before replacement.

Importing the realm configuration alone does not reproduce the complete integrated deployment. Certificates, client credentials, application configuration, private biometric state and protected Linux resources require separate provisioning.

## 4. HTTPS Configuration

The integrated deployment requires trusted HTTPS certificates for the identity provider and application gate.

| Requirement | Configuration |
|---|---|
| Identity Provider Hostname | `id.test` |
| Application Hostname | `gate.test` |
| Keycloak HTTPS Port | 8443 |
| Gate HTTPS Port | 8444 |
| Certificate Validation | Enabled |
| Private Key Storage | Outside the repository |

Certificates must contain the corresponding hostnames in their subject alternative names.

The laboratory certificate authority must be trusted by the browser and participating services.

The reported Phase 2 deployment used a private laboratory certificate authority trusted by Firefox and the participating runtime.

### Keycloak Startup

From the Keycloak installation directory:

```bash
bin/kc.sh start \
  --hostname=https://id.test:8443 \
  --http-host=127.0.0.1 \
  --http-enabled=false \
  --https-port=8443 \
  --https-certificate-file=/secure/lab/id.test.crt \
  --https-certificate-key-file=/secure/lab/id.test.key
```

This command illustrates the intended local HTTPS configuration.

The certificate paths follow the examples in `KALI_SETUP.md` and must be replaced with the actual provisioned paths when necessary.

This command requires a compatible database configuration, valid certificates, administrator provisioning and appropriate file permissions.

Development-mode HTTP must not be used for the final integrated security tests.

The actual listener configuration must be verified after startup.

## 5. OpenID Connect Configuration

### Realm Endpoints

| Parameter | Value |
|---|---|
| Realm | `multi-factor-authentication` |
| Issuer | `https://id.test:8443/realms/multi-factor-authentication` |
| Resource Audience | `lab-resource` |

### Discovery Endpoint

```text
https://id.test:8443/realms/multi-factor-authentication/.well-known/openid-configuration
```

### Client Configuration

| Setting | TOTP Client | Face Client |
|---|---|---|
| Client ID | `gate-totp` | `gate-face` |
| Protocol | OpenID Connect | OpenID Connect |
| Client Type | Confidential | Confidential |
| Client Authentication | Enabled | Enabled |
| Standard Flow | Enabled | Enabled |
| PKCE | S256 | S256 |
| Browser Flow | `mfa-totp-browser` | `mfa-face-browser` |

The trusted gate uses separate confidential clients for the two ordinary authentication routes.

Both routes require fresh password authentication. Keycloak additionally verifies TOTP on the TOTP route, while facial verification is performed externally by the private Human.js verifier.

### Valid Redirect URIs

| Client | Redirect URI |
|---|---|
| `gate-totp` | `https://gate.test:8444/oidc/totp/callback` |
| `gate-face` | `https://gate.test:8444/oidc/face/callback` |

Redirect URIs must match the corresponding application endpoints exactly.

### Audience Mapping

The audience configuration for both clients is:

| Setting | Value |
|---|---|
| Mapper Type | Audience |
| Included Custom Audience | `lab-resource` |
| Add to Access Token | ON |
| Add to ID Token | OFF |

### Realm Roles

| Role |
|---|
| `regular_user` |
| `administrator` |

Role names must match the application authorization configuration.

Successful Keycloak authentication does not automatically authorize a protected operation.

The trusted gate validates the signed identity, expected client, authentication method references, token audience, current session and application role.

Before protected execution, the gate also checks token activity through introspection and consumes the completed authentication proof once.

For the face route, successful Keycloak password authentication establishes only the first factor. The gate must independently validate the facial evidence before protected access can be authorized.

## 6. Integration Environment

The following parameters describe the laboratory integration environment:

```env
GATE_ORIGIN=https://gate.test:8444
GATE_LISTEN_HOST=127.0.0.1

KEYCLOAK_ISSUER=https://id.test:8443/realms/multi-factor-authentication
KEYCLOAK_TOTP_CLIENT_ID=gate-totp
KEYCLOAK_FACE_CLIENT_ID=gate-face
RESOURCE_AUDIENCE=lab-resource

TOTP_CLIENT_SECRET_FILE=/etc/mfa-lab/totp-client.secret
FACE_CLIENT_SECRET_FILE=/etc/mfa-lab/face-client.secret

LAB_CA_FILE=/etc/mfa-lab/lab-ca.crt
GATE_TLS_CERT_FILE=/etc/mfa-lab/gate.crt
GATE_TLS_KEY_FILE=/etc/mfa-lab/gate.key
```

See the repository's [`.env.example`](../.env.example) for the complete application environment configuration.

Actual client secrets and private keys must be provisioned locally and excluded from version control.

The reported integrated Linux deployment uses a dedicated non-root `mfa-gate` service account.

The following access-control settings were recorded during the Linux security evaluation:

| Resource | Mode | Ownership |
|---|---|---|
| Gate environment | `0600` | `root:root` |
| Client secret files | `0640` | `root:mfa-gate` |
| Protected directory | `0750` | `root:mfa-gate` |
| Protected file | `0640` | `root:mfa-gate` |
| Private state directory | `0700` | `mfa-gate:mfa-gate` |
| Reference records | `0600` | `mfa-gate:mfa-gate` |

These settings restrict access to deployment secrets, biometric references and protected resources.

## 7. Deployment Verification

Verify the following before integrated testing:

- Keycloak HTTPS availability.
- Certificate and hostname validation.
- Realm configuration and client flow bindings.
- Client authentication and PKCE.
- Exact callback URLs.
- Expected AMR, audience and role claims.
- Loopback-only service exposure.
- Disabled development-mode HTTP.
- Appropriate permissions for client secrets and private keys.
- Server-side validation of the selected authentication route.

Detailed security test cases are maintained in [test_cases.md](../test_cases.md).

### Recorded Phase 2 Deployment Results

The Phase 2 report records successful integrated HTTPS initialization and developer-reported operation of both authentication routes.

The scoped Linux security evaluation recorded the following TCP port states on `127.0.0.1`:

| Port | Observed State | Service |
|---|---|---|
| 8080 | Closed | Development HTTP not listening |
| 8443 | Open | Keycloak HTTPS |
| 8444 | Open | Trusted Gate HTTPS |

The evaluation used Nmap and `ss` to inspect the selected laboratory listeners.

An unauthenticated request to `/operations/execute` returned HTTP 401 with `invalid_session`, followed by a successful health response.

The confidential-client setup test recorded successful client authentication and rejection of an invalid token for both `gate-totp` and `gate-face`.

These observations support the recorded deployment configuration but do not establish the absence of all vulnerabilities.

The port scan was limited to the three selected local ports.

### Integration and Reproduction Status

The integrated Phase 2 deployment was demonstrated within the existing Kali Linux laboratory environment.

Both ordinary authentication routes and protected-resource authorization were reported operational by the developer.

Independent security evaluation and reproduction on a second virtual machine remain outstanding.

The laboratory certificate authority, client secrets, private keys, environment configuration and required local resources must be provisioned separately when reproducing the deployment.

## References

- [Authentication Flows](AUTHENTICATION_FLOWS.md)
- [Security Configuration](SECURITY_CONFIGURATION.md)
- [Kali Setup](../KALI_SETUP.md)
- [Integration Contract](../contracts/api.md)
- [Final Integration Results](../backend/gate/docs/final-integration-results.md)
- [Linux Security Evaluation](../backend/gate/docs/linux-security-evaluation.md)
- [Security Evaluation](../tests/SECURITY-EVALUATION.md)
- [Keycloak TLS Documentation](https://www.keycloak.org/server/enabletls)
- [Keycloak Import and Export](https://www.keycloak.org/server/importExport)
