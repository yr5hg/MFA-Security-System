
# Security Evaluation — Expected vs Observed Test Matrix

**Execution status: developer evidence consolidated.** Existing results are attributed to their original operators. Independent evaluation remains pending. A successful UI message alone does not prove that a protected operation was authorized.

All tests must be performed in the authorized Kali Linux lab. Record actual results and sanitized evidence after execution. Do not publish credentials, OTP secrets, face images, or biometric templates.

| ID | Case | Expected | Observed |
|---|---|---|---|
| T-01 | TOTP path: correct password, fresh TOTP, allowed role, no face check | Allow | PASS — Live. Correct password and TOTP authorized resource execution. [E1, E2] |
| T-02 | Incorrect password on either path | Keycloak rejects login; no protected access | PASS — Live. Incorrect passwords rejected on both TOTP and face authentication paths. Screenshot evidence and developer confirmation. [E7] |
| T-03 | TOTP path: correct password, missing TOTP | Deny | PASS — Live and automated. Missing OTP prevented authentication completion. [E5, E7] |
| T-04 | TOTP path: incorrect TOTP | Deny | PASS — Live. Incorrect OTP rejected with Invalid authenticator code. [E7] |
| T-05 | TOTP code outside configured valid window | Deny | PASS — Live, developer-reported. Expired OTP rejected after waiting beyond its configured acceptance window. [E7] |
| T-06 | Reuse previously accepted TOTP code | Deny if reuse prevention is configured; record actual policy | PASS — Live, developer-reported. Previously consumed OTP rejected within its acceptance window. [E7] |
| T-07 | TOTP not enrolled | No protected access before required enrollment and verification | PASS — Live. Keycloak required Mobile Authenticator enrollment. The subsequent callback returned authentication_failed. No successful authentication was observed. [E7] |
| T-08 | Existing browser SSO session or alternate login grant | Required factors cannot be bypassed | PARTIAL. Fresh authentication was required despite an existing SSO session during live testing. Alternative grants are disabled by configuration but were not separately exercised. [E5, E6, E7] |
| T-09 | Face path: correct password, face verification skipped | Protected operation denied | PASS — Automated and live-reported. Pending face authentication cannot release the protected resource. [E1, E5] |
| T-10 | Face path: face belongs to a different person | Expected deny; record any false acceptance | PASS — Live. Impostor verification rejected. Limited biometric trials only. [E1, E2, E4] |
| T-11 | Missing token or incorrect issuer/audience | Deny | PASS — Automated. Invalid issuer, audience, identity and missing authentication rejected. Unauthenticated API request returned HTTP 401 in the lab. [E3, E5] |
| T-12 | Expired or revoked session/token before protected action | Deny | PASS — Automated and live-reported. Expired proofs and revoked access tokens denied; live Keycloak session revocation prevented access. [E2, E5] |
| T-13 | Direct protected resource access by unauthorized OS account | Deny | PASS — Live. Ordinary Linux user denied direct protected file access. [E3] |
| T-14 | Unauthorized command, action, or resource request | Deny; resource unchanged | PASS — Automated. Unsupported operations, unexpected request fields and unauthorized resource actions rejected. [E5] |
| T-15 | Forged face-match flag or client-chosen identity, role, reference, or threshold | Deny; browser input cannot override trusted verification | PARTIAL. Automated tests reject browser-supplied authorization fields, altered roles and invalid biometric worker results. Full live manipulation matrix not separately recorded. [E5] |
| T-16 | Regular User requests an Administrator-only operation after either path | Deny | PASS — Automated role validation; regular-user administrator operation also denied in live TOTP integration. [E1, E5] |
| T-17 | Administrator requests an allowed operation after either completed path | Allow | PASS — Live TOTP administrator integrity inspection; face administrator operation passed automated integration testing. [E1, E5] |
| T-18 | Face enrollment without approval or for another account | Deny | PASS — Automated. Missing approval, wrong account and invalid enrollment purpose rejected. [E5] |
| T-19 | Approved face enrollment with one valid face | Store reference for verified user only; enrollment does not grant resource access | PASS — Live. Administrator approval and owner webcam enrollment succeeded. Enrollment did not grant ordinary resource access in automated tests. [E1, E5] |
| T-20 | Approved face reference replacement | Old reference and pending proofs invalidated | PASS — Automated and live-reported. Reference replacement invalidated previous reference and associated local sessions. [E1, E2, E5] |
| T-21 | Password reset or TOTP recovery | Revoke affected sessions; require fresh complete authentication | PASS — Live. Supervised password reset, TOTP recovery, session revocation and fresh authentication completed. [E2] |
| T-22 | Reuse previous face-verification proof in a new attempt | Deny until fresh verification | PASS — Automated. Consumed proofs, stale attempts and reused capture challenges rejected. Live face-proof replay also rejected. [E2, E5] |
| T-23 | Missing Human model, timeout, or malformed verification result | Deny | PARTIAL. Disabled verifier, worker exceptions and invalid similarity results denied by automated tests. Live missing-model and timeout cases not separately recorded. [E4, E5] |
| T-24 | Camera unavailable, no face, multiple faces, or invalid image | Deny face path; display appropriate error | PASS — Live-reported and automated. Camera permission denial, no face, multiple faces and invalid capture inputs rejected. [E1, E5] |
| T-25 | Consented printed-photo or screen-image presentation | Record actual result and spoofing limitation; do not assume detection | PASS — Experiment completed. Photograph presentation was rejected and protected execution remained disabled. This does not establish liveness protection. [E7] |
| T-26 | Consented prerecorded-video presentation (optional) | Record actual result; no guaranteed spoofing detection | PASS — Experiment completed, developer-reported. Prerecorded video presentation was rejected. This does not establish liveness protection. [E7] |
| T-27 | Concurrent requests, interrupted verification, or session reset | No stale authorization or duplicate protected operation | PASS — Automated. Concurrent requests, cancellation during inference and session invalidation prevented stale or duplicate authorization. [E5] |
| T-28 | Repeated incorrect login or face attempts | Enforce configured rate limiting; document actual behavior | PARTIAL. Automated face mismatch cooldown verified. Keycloak brute-force policy configured; live lockout behavior not separately recorded. [E5, E6] |
| T-29 | Scoped Nmap, traffic, and file-permission checks in Kali lab | Only intended exposure; no credentials or biometric templates leaked | PARTIAL. Local Nmap scan and filesystem permissions verified. Ports 8443 and 8444 open on loopback; 8080 closed. Packet-level traffic evaluation not separately recorded. [E3] |
| T-30 | Isolated password-only baseline vs password+TOTP vs password+face | Record actual authorization results and timing; baseline cannot access protected resource | PARTIAL. Both MFA paths succeeded and incomplete authentication was denied. Separate password-only baseline experiment and comparative timings not measured. [E1, E5] |
| T-31 | Face path: correct password, matching enrolled face, no TOTP | Allow when trusted verification passes and role permits | PASS — Live. Password plus matching enrolled face authorized the view operation without TOTP in the ordinary face path. [E1, E2] |
| T-32 | Face-path token or proof submitted to TOTP path | Deny | PASS — Automated. Cross-method authentication evidence and callback method substitution rejected. [E5] |
| T-33 | TOTP-path token or proof substituted into face path | Deny | PASS — Automated. TOTP client evidence cannot authorize a face proof. [E5] |
| T-34 | Switch authentication method mid-attempt and reuse old proof | Cancel old attempt; require fresh authentication | PASS — Automated. Method switching invalidates previous attempts and capture challenges. [E5] |
| T-35 | Failed TOTP or face verification triggers automatic fallback | No automatic fallback; selected attempt denied | PARTIAL. Incorrect factor evidence and failed face verification deny the selected attempt. TOTP remains independently available. Full live automatic-fallback scenario not separately recorded. [E5] |
| T-36 | Invalid or manipulated authentication method selection | Deny; no protected operation | PASS — Automated. Invalid methods, actions and unexpected authentication fields rejected. [E5] |
| T-37 | Face path with no approved active enrollment | Deny; supervised enrollment required | PASS — Live. Unenrolled and withdrawn accounts denied face authentication. [E1, E2] |
| T-38 | Face-verified Administrator attempts sensitive factor-change approval without required stronger verification | Deny sensitive approval under configured recovery policy | PASS — Automated. Face method cannot begin sensitive biometric operations; ordinary authentication proof cannot issue enrollment approval. [E5] |
| T-39 | TOTP login while camera or Human face-verification service is unavailable | Allow if TOTP and role checks succeed independently | PASS — Automated and developer-reported. TOTP remains available independently of face verification, including face-disabled recovery testing. [E2, E5] |
| T-40 | Both paths: identity and roles consistent; incorrect client/audience | Correct identity and role accepted only in authorized path; mismatched evidence denied | PASS — Automated. Verified identity, role, client, issuer and audience checked; invalid evidence rejected. Both ordinary authentication paths also developer-tested live. [E1, E5] |

For each completed case, record the date, operator, software versions, actual outcome, Pass/Fail status, and sanitized evidence reference.

For face-verification evaluation, record genuine and impostor trial counts, the Human model version, and the matching threshold used. Do not present expected results as actual test results.

Unverified scenarios remain pending. Automated evidence and live developer-reported evidence must not be represented as independent testing.


## Evidence References

The following evidence was produced during the Phase 2
development and integration checkpoints.

| Reference | Evidence |
|---|---|
| E1 | [Final application integration](backend/gate/docs/final-integration-results.md) |
| E2 | [Earlier live integration and recovery](backend/gate/docs/live-integration-results.md) |
| E3 | [Linux security evaluation](backend/gate/docs/linux-security-evaluation.md) |
| E4 | [Face verifier calibration and runtime compatibility](backend/face-verifier/PART7-HANDOFF.md) |
| E5 | [Backend automated test suite](backend/gate/test/) |
| E6 | [Keycloak security configuration](keycloak/SECURITY_CONFIGURATION.md) |
| E7 | [Consolidated security evaluation](tests/SECURITY-EVALUATION.md) |

## Evidence Attribution

- Backend development and live integration: Anas Musa.
- Keycloak configuration: Omar Aljaouni.
- Frontend development and component tests: Sara Alqadi.
- Face verifier calibration and compatibility: Yousef Taha.
- Independent evaluation: not yet separately confirmed.

Existing evidence is consolidated from the late-November
2026 Phase 2 checkpoints. Exact execution dates for
individual tests were not always separately recorded.

The integrated developer test checkpoint recorded:

- Backend: 290 passed, 0 failed.
- Frontend: 70 passed, 0 failed.
- Combined: 360 passed, 0 failed.

The backend automated tests include simulated dependencies.
The frontend suite includes eight legacy mock tests.

A PASS result applies only to the evidence and scope
described in its row. It is not a claim of comprehensive
security or independent certification.

## Evaluation Environment

- Kali Linux on Oracle VirtualBox.
- Node.js 24.22.2.
- Keycloak 26.8.2.
- Human.js 3.3.6 with TensorFlow.js 4.22.0 and WASM.
- Firefox browser.
- Nmap 7.95.
- Experimental face threshold: 0.66.
- Local HTTPS protected by the laboratory CA.
