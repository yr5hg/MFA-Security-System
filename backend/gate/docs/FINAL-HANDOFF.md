# Trusted MFA Gate - Final Handoff

## Owner

Anas Musa

## Implementation Status

The trusted gate and integrated frontend have
completed developer implementation and testing.

Independent security evaluation and team review
remain separate acceptance activities.

## Application Architecture

Browser frontend
    -> Trusted Node.js HTTPS gate
        -> Keycloak identity provider
        -> Private Human.js face verifier
        -> Protected Linux resource

The system provides flexible two-factor
authentication:

- Password + TOTP
- Password + Face Verification

Exactly one selected second factor is required
for an ordinary protected operation.

Sensitive biometric management operations require
fresh password and TOTP authentication.

## Repository Locations

| Location | Purpose |
|---|---|
| backend/gate/src | Trusted backend implementation |
| backend/gate/test | Automated backend tests |
| backend/gate/deploy | Linux deployment scripts |
| backend/gate/docs | Backend documentation |
| backend/face-verifier | Private biometric worker |
| frontend | Integrated browser interface |
| keycloak | Identity provider configuration |
| contracts/api.md | Integration contract |

## Runtime Locations

| Location | Purpose |
|---|---|
| /opt/mfa-lab/gate | Trusted backend |
| /opt/mfa-lab/gate/frontend | Approved frontend assets |
| /opt/mfa-lab/face-verifier | Private biometric verifier |
| /opt/mfa-lab/models | Human model assets |
| /etc/mfa-lab | Private gate configuration |
| /var/lib/mfa-lab | Private persistent state |
| /srv/mfa-lab/protected | Protected resource |

The gate runs under the dedicated non-root
mfa-gate service account.

## Prerequisites

- Kali Linux laboratory VM.
- Compatible Node.js runtime.
- Keycloak configured with the required realm,
  clients, authentication flows and role mappers.
- Local HTTPS certificates and trusted laboratory CA.
- Local hostname mappings for gate.test and id.test.
- Private client credentials.
- Installed Human models and face verifier.
- Configured systemd gate service.
- Working browser webcam access.

Fresh installations must provision these
prerequisites before starting the gate.

The update script is not a complete fresh-machine
installer. The setup-lab script prepares the initial
laboratory environment but does not replace the
final HTTPS and Keycloak configuration.

## Configuration

Private environment file:

    /etc/mfa-lab/gate.env

Required integration settings:

    ENABLE_LAB_PAGES=false
    FACE_SIMILARITY_THRESHOLD=0.66
    FRONTEND_DIR=/opt/mfa-lab/gate/frontend

Other required configuration is described in
.env.example. Real credentials and private TLS
keys must be provisioned locally.

Never commit the actual environment file.

## Update an Existing Configured VM

From backend/gate:

    sudo systemctl stop mfa-gate
    sudo bash deploy/update-gate.sh
    sudo systemctl start mfa-gate
    systemctl is-active mfa-gate

Keep Keycloak running during the gate update.

The deployment script installs approved files
under root ownership and retains a previous
deployment backup.

Install or update the private face verifier
separately when its reviewed implementation
or model assets change.

## Application URL

    https://gate.test:8444/

Keycloak issuer:

    https://id.test:8443/realms/multi-factor-authentication

## Automated Testing

Backend:

    cd backend/gate
    npm test

Expected at the integrated checkpoint:

    290 passed, 0 failed

Frontend, from repository root:

    node --test frontend/tests/*.test.cjs

Expected:

    70 passed, 0 failed

## Demonstration

1. Start Keycloak and the trusted gate.
2. Open the integrated frontend in Firefox.
3. Authenticate a regular user using password + TOTP.
4. Execute the protected view operation.
5. Demonstrate that execution cannot be repeated
   using the consumed proof.
6. Demonstrate administrator role enforcement.
7. Issue supervised enrollment approval.
8. Enroll a consenting participant's face.
9. Authenticate using password + face.
10. Execute the protected operation.
11. Demonstrate negative authentication cases.
12. Withdraw the reference when no longer required.

Use separate browser sessions for administrator
and regular-user demonstrations.

## Operational Restrictions

- Keep all computer-side components on Kali Linux.
- Keep temporary laboratory pages disabled normally.
- Do not use mock verification for authentication.
- Do not expose private storage or the face worker.
- Do not store credentials or biometrics in Git.
- Do not weaken factor, session or role validation.
- Do not claim production-grade biometric security.

## Outstanding Team Activities

- Independent security evaluation by Hamzeh.
- Reproduction of deployment on another team VM.
- Team review and merge approval.
- Final report and evidence collection.
- Decision on implementing full Keycloak SSO logout.

Local logout is implemented. Full Keycloak SSO
logout is not included in this checkpoint.

See final-integration-results.md, account-recovery.md
and linux-security-evaluation.md for more details.
