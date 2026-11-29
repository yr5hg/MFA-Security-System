# Final Application Integration Results

## 1. Environment

- Operating system: Kali Linux
- Virtualization: Oracle VirtualBox
- Runtime: Node.js
- Identity provider: Keycloak
- Biometric verifier: Human.js
- Browser: Firefox
- Transport: HTTPS with a private laboratory CA
- Experimental face similarity threshold: 0.66

## 2. Integrated Components

| Component | Owner |
|---|---|
| Keycloak authentication | Omar Aljaouni |
| Browser frontend | Sara Alqadi |
| Face verification | Yousef Taha |
| Trusted gate and system integration | Anas Musa |
| Independent security evaluation | Hamzeh Abu Jumaa |

The integrated frontend is based on Sara's commit
2e7b5ca6d4355f153984d59263ff29629bcb393f.

## 3. Automated Regression Results

| Test suite | Passed | Failed |
|---|---:|---:|
| Trusted backend gate | 290 | 0 |
| Frontend components | 70 | 0 |
| Combined total | 360 | 0 |

The frontend total includes eight legacy mock
component tests. Mock code is not served by the
integrated application.

The automated integration tests use simulated
authentication dependencies. Live tests are recorded
separately below.

## 4. Live Deployment

The following outcomes were reported by the
developer following execution on Kali Linux.

| Test | Reported result |
|---|---|
| Integrated frontend initialization | PASS |
| HTTPS application hosting | PASS |
| Approved public assets available | PASS |
| Restricted files unavailable | PASS |
| Temporary laboratory pages disabled | PASS |
| Gate health endpoint | PASS |
| Read-only deployed frontend | PASS |

## 5. Authentication and Authorization

| Test | Reported result |
|---|---|
| Regular-user password and TOTP | PASS |
| Successful Keycloak callback navigation | PASS |
| Protected resource execution | PASS |
| Execution disabled after proof consumption | PASS |
| Regular user denied administrator operation | PASS |
| Administrator integrity inspection | PASS |
| Authentication cancellation | PASS |
| Local logout | PASS |

## 6. Biometric Integration

| Test | Reported result |
|---|---|
| Unenrolled account denied face access | PASS |
| Administrator enrollment approval | PASS |
| Owner enrollment using webcam | PASS |
| Private reference storage permissions | PASS |
| Genuine face verification | PASS |
| Protected operation using face authentication | PASS |
| Impostor rejected | PASS |
| No-face capture rejected | PASS |
| Multiple-face capture rejected | PASS |
| Camera consent withdrawal | PASS |
| Camera cancellation | PASS |
| Camera permission denial | PASS |
| Challenge expiration | PASS |
| Authentication cancellation | PASS |
| Administrator replacement approval | PASS |
| Reference replacement | PASS |
| Authentication using replacement reference | PASS |
| Biometric withdrawal | PASS |
| Face authentication denied after withdrawal | PASS |
| TOTP remains operational | PASS |

## 7. Security Controls

The integrated application preserves:

- Server-side authentication decisions.
- OIDC Authorization Code Flow with PKCE.
- Session rotation following successful authentication.
- Secure and HttpOnly session cookies.
- Same-origin restrictions and CSRF validation.
- One-use authorization proofs.
- One-use biometric capture challenges.
- Role-based access control.
- Token introspection before protected execution.
- Versioned and privately stored biometric references.
- Least-privilege Linux service execution.
- Explicit frontend asset allowlisting.
- Content Security Policy.
- Default-deny protected resource authorization.

## 8. Known Limitations

- Face verification does not provide liveness or
  presentation-attack detection.
- The face threshold remains experimental.
- Limited biometric samples do not establish
  population-level accuracy.
- Local logout does not terminate Keycloak SSO.
- Failed OIDC callbacks may display a JSON error
  instead of returning to the frontend.
- The administrator may need to reenter the target
  account ID following callback navigation.
- Sessions and approvals are maintained in memory.
- External account changes require coordinated
  session invalidation.
- Biometric withdrawal is not guaranteed forensic
  erasure.
- Systemd sandboxing exposure remains medium.
- Independent security evaluation is separate.
- Reproduction on a second team VM remains to
  be independently verified.

## 9. Conclusion

Both selectable authentication methods were
reported successful through the integrated
application on the developer's Kali Linux VM.

A valid password alone does not authorize a
protected operation.

The results document developer testing, not an
independent security certification or production
readiness assessment.

No passwords, OTP codes, session secrets, tokens,
private photographs or biometric descriptors
are included.
