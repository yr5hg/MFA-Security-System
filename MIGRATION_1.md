# Face Verification and TOTP Redesign — Migration Record

**Project:** MFA Security System  
**Phase:** Information Systems Security — Phase 2  
**Updated Phase 2 deadline:** 6 December 2026.   
**Status:** Documentation migration and integrated laboratory implementation completed. Developer-reported security tests are documented. Independent validation and fresh-VM reproduction remain pending.

## 1. Repository and Migration History

Current project repository:

https://github.com/yr5hg/MFA-Security-System

The documentation redesign was originally prepared on 25 November 2026 against the historical repository:

`yr5hg/Voice-Verification-Security-System`

Historical baseline commits:

- Previous migration baseline: `923d3fe5203586a7e322bf42b82b277cd4b8f8d1`
- Later inspected baseline: `dfcea59dccaf6ca18577d80bba4ff284d027872f`

These commit identifiers document the earlier migration history. They are not a claim about the latest commit in the current repository.

The previous repository name is retained for historical reference only.

No remote branch, commit or pull request was changed during the original documentation preparation.

Preserve the current implementation and relevant repository history. Do not restore obsolete voice verification components or overwrite newer implementation work.

## 2. Current Design

The project replaces experimental SpeechBrain voice verification with experimental face verification using the Human JavaScript library.

Each ordinary protected-operation authentication attempt requires:

1. Fresh password authentication through Keycloak.
2. One selected second factor:
   - TOTP verification, or
   - Server-side face verification.

The two authentication methods are separate. Ordinary authentication does not require TOTP and face verification together.

The system uses browser webcam capture, private Node.js face comparison, trusted sessions, role-based access control and single-use authorization proofs.

Biometric enrollment, replacement and withdrawal follow dedicated authentication and authorization procedures.

All computer-side components run locally inside Kali Linux without Python or cloud biometric services.

Voice verification is no longer part of the current implementation.

## 3. Current Keycloak Configuration

The documented integrated Kali laboratory uses:

- Keycloak version: `26.8.2`
- Java: `OpenJDK 25`
- Realm: `multi-factor-authentication`
- Application roles: `regular_user`, `administrator`
- TOTP client ID: `gate-totp`
- Face client ID: `gate-face`
- Resource audience: `lab-resource`

The previous HTTP development instance used:

`http://127.0.0.1:8080`

The integrated HTTPS endpoints are:

- Keycloak: `https://id.test:8443`
- Application gate: `https://gate.test:8444`

The documented redirect URIs are:

- TOTP: `https://gate.test:8444/oidc/totp/callback`
- Face: `https://gate.test:8444/oidc/face/callback`

The documented OTP configuration uses six digits, a 30-second period, a look-ahead window of one and disabled code reuse.

The documented Linux security evaluation recorded:

| Port | State | Purpose |
|---|---|---|
| 8080 | Closed | Previous HTTP development mode |
| 8443 | Open | Keycloak HTTPS |
| 8444 | Open | Trusted Gate HTTPS |

Both HTTPS services operate locally on the loopback interface.

The callback routes and integrated authentication workflows are implemented, with developer-reported integration results documented in the Phase 2 report.

## 4. Documentation Files

The migration covered the following project documentation and configuration files:

- `README.md`
- `PROJECT_REQUIREMENTS.md`
- `TEAM_RESPONSIBILITIES.md`
- `architecture.md`
- `contracts/api.md`
- `KALI_SETUP.md`
- `test_cases.md`
- `REQUIREMENTS_TRACEABILITY.md`
- `MIGRATION_1.md`
- `.env.example`

Additional documentation referenced during the original migration included:

- `FILE_MAPPING.md`
- `IMPLEMENTATION_STATUS.md`
- `REVIEW_CHECKLIST.md`

This list records the documentation scope of the migration. Refer to the current `main` branch for the latest available files.

Documentation changes must remain consistent with the current implementation, Keycloak configuration and documented laboratory results.

Do not overwrite newer implementation work from other team members.

## 5. Git Workflow for Future Changes

From the local repository root:

```bash
git status
git fetch origin
git switch main
git pull --ff-only origin main
git rev-parse HEAD
```

Before switching branches or making changes, ensure existing work is committed or safely stashed.

Create a new documentation branch with a unique name when necessary:

```bash
git switch -c docs/keycloak-config-alignment
```

After editing the required files:

```bash
git status --short
git diff --stat
git diff --check
```

Stage and review only the intended changes:

```bash
git add .env.example contracts/api.md KALI_SETUP.md MIGRATION_1.md
git diff --cached --stat
git diff --cached --check
git diff --cached --name-only
```

The files listed in the staging command are examples. Stage only the files that were intentionally reviewed and modified.

Confirm that no secrets, biometric data or unrelated implementation changes are staged.

Commit and push:

```bash
git commit -m "Align documentation with current implementation"
git push -u origin docs/keycloak-config-alignment
```

Open a pull request to `main` and review the intended changes before merging.

Do not recreate an existing branch or repeat the original migration unnecessarily.

## 6. Team Responsibilities

The five team members retain their assigned responsibilities.

See [Team Responsibilities](https://github.com/yr5hg/MFA-Security-System/blob/main/TEAM_RESPONSIBILITIES.md) for individual tasks, implementation boundaries and integration responsibilities.

## 7. Scope and Limits

This migration record documents the transition from experimental voice verification to experimental Human face verification while preserving the independent TOTP authentication route.

The integrated laboratory implementation includes:

- Keycloak password and TOTP authentication.
- OIDC callback handling.
- Private server-side face verification.
- Trusted session management.
- Role-based protected operations.
- Supervised biometric reference management.

The Phase 2 report documents automated regression testing, developer-reported live authentication results and Linux security evaluation.

The face verification mechanism remains experimental and does not implement dedicated liveness detection.

Independent validation and fresh-VM reproduction remain pending at the documented Phase 2 checkpoint.

Refer to the current project documentation and security evaluation records for detailed implementation and test results.

Do not commit passwords, client secrets, OTP seeds, private facial images, biometric descriptors or authentication tokens.
