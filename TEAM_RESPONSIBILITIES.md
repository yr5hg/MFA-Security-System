# Team Responsibilities and Phase 2 Roadmap

**Information Systems Security · Group 1 · Phase 2**

Each member owns one component and its acceptance evidence. The entire team contributes to all three phases.

This document defines the responsibilities, implementation tasks, component handoffs and integration checkpoints for the Password + TOTP or Face Verification project.

## Team Distribution

| Owner | Component | Implementation Location |
| --- | --- | --- |
| Omar Aljaouni | Keycloak identity, authentication configuration and TOTP | [keycloak/](keycloak/) |
| Sara Alqadi | Browser camera capture, face enrollment, replacement and withdrawal interface | [frontend/](frontend/) |
| Yousef Taha | Private Human face recognition and matching | [backend/face-verifier/](backend/face-verifier/) |
| Anas Musa | Authentication integration, protected operations and recovery enforcement | [backend/gate/](backend/gate/) |
| Hamzeh Abu Jumaa | Independent security testing and evaluation | [tests/](tests/), [test_cases.md](test_cases.md) |

## Shared Implementation Decisions

- All computer-side project components run locally on Kali Linux inside the approved laboratory environment.
- Keycloak manages user accounts, password authentication, TOTP and role information.
- The Human JavaScript library is used for experimental face detection and verification.
- JavaScript and Node.js are used for the local application and private face-verification backend.
- Python, SpeechBrain and voice authentication are not part of the current implementation.
- Each ordinary authentication attempt requires a valid password and one selected second factor: TOTP or Face Verification.
- Users are not required to complete both TOTP and Face Verification during the same ordinary authentication attempt.
- The selected authentication method remains fixed throughout the attempt.
- A successful browser-side face detection or matching message alone cannot authorize access.
- The trusted backend enforces authentication, session validity, second-factor completion and RBAC.
- Face verification is experimental and does not provide certified biometric authentication or guaranteed liveness detection.
- Credentials, authentication tokens, OTP secrets, private facial images and biometric templates must not be committed to GitHub.
- Existing team work and Git history must be preserved. Changes should be reviewed before merging.
- Test results must be supported by actual execution evidence.

## Omar Aljaouni · Identity and TOTP

- Configure the pinned Keycloak release, TLS settings, realm, two confidential clients, exact redirect URIs, password policy, role mapping, brute-force protection and TOTP settings.
- Disable unused authentication grants and prevent unintended SSO shortcuts.
- Configure the authentication flows so the TOTP route requires password and OTP, while the Face Verification route provides trusted password authentication before the separate face check.
- Arrange supervised TOTP enrollment using an authenticator application on a separate device.
- Confirm that both routes enforce fresh password authentication and that the TOTP route enforces the required OTP verification.
- Verify signed authentication claims and the required factor evidence. Client separation alone must not be treated as proof of completed authentication factors.
- Test incorrect passwords, missing or invalid TOTP, unenrolled accounts, existing SSO sessions, account changes and recovery behavior.
- Coordinate password reset, TOTP replacement, session revocation and account eligibility changes with Anas.

**Handoff to Anas:** Trusted issuer, allowed clients and audiences, sanitized token claims, verified factor evidence, role mapping, account eligibility and reset/revocation notifications. Share secrets privately.

**Done when:** The required Keycloak authentication flows and negative cases can be reproduced. Recovery invalidates affected credentials and sessions. Sanitized configuration and evidence are available for Preliminary Knowledge.

**Accountable requirements:** FR-01, FR-02, FR-03, FR-04, FR-17, FR-27, FR-28, FR-29, FR-31.

## Sara Alqadi · Face Capture and Enrollment

- Verify VirtualBox webcam access and browser camera permissions on Kali Linux.
- Build the browser interface for camera preview, consent, face capture, positioning instructions and retry guidance.
- Handle denied camera permission, unavailable or busy camera, cancellation, poor lighting, missing faces and multiple-face error responses.
- Release camera resources when the interaction ends.
- Support face capture for login verification, initial enrollment and supervised reference replacement.
- Support the user interface for owner-authorized face reference withdrawal and explicit confirmation.
- Capture a fresh facial sample only for the operation requested by the trusted application.
- Submit a bounded JPEG image using the agreed request contract and server-issued transaction context.
- Display trusted server responses without making client-side authorization decisions.
- Avoid persistent browser storage of facial images or descriptors.
- Coordinate consent withdrawal and reference deletion with Anas.
- Coordinate the input image format, quality rules and error responses with Yousef.

**Handoff to Yousef and Anas:** Documented image format, capture interface, quality/error behavior and consenting private test samples. Anas manages account association, enrollment approval and reference withdrawal enforcement. Yousef manages facial descriptor extraction and similarity decisions.

**Done when:** The Kali browser can capture a fresh facial sample and deliver it to the trusted gate. Enrollment, replacement and withdrawal interfaces follow the agreed contract. Error and cancellation cases end safely without granting protected access.

**Accountable requirements:** FR-06, FR-09, NFR-02, NFR-07.

## Yousef Taha · Human Recognition and Verification

- Integrate the Human JavaScript library for facial detection, descriptor extraction and comparison.
- Verify compatibility between Human, Node.js, the TensorFlow.js WASM backend and local model assets.
- Pin relevant library versions, model assets and configuration.
- Support local operation without depending on an external biometric service.
- Use consistent preprocessing during enrollment and verification.
- Validate image dimensions, input quality, the presence of exactly one usable face and the extracted descriptor.
- Compare the new facial descriptor against the trusted enrolled reference associated with the authenticated user.
- Define the similarity decision rule and calibrated matching threshold.
- Reject malformed, missing, incompatible or invalid comparison results.
- Use separate consenting genuine/impostor samples for calibration and evaluation.
- Freeze the threshold before conducting the final evaluation.
- Test genuine matches, different people, missing faces, multiple faces, invalid input, model failures and comparison timeouts.
- Document false acceptance, false rejection, performance and limitations involving photographs or prerecorded videos.

**Handoff to Anas and Hamzeh:** Private verification interface, model/configuration versions, frozen comparison rule, threshold and sanitized test results. Sara supplies the capture format; Hamzeh evaluates the matching policy.

**Done when:** Human-based comparisons operate locally on Kali Linux for consenting subjects, with documented positive and negative results. Failures return safe outcomes, and the comparison interface integrates with the trusted gate.

**Accountable requirements:** FR-10, FR-11, FR-13, NFR-04, NFR-06.

## Anas Musa · Integration and Access Control

- Prepare a least-privileged service identity and a protected laboratory resource that ordinary unauthorized users cannot access directly.
- Implement authentication method selection between TOTP and Face Verification before starting the corresponding authentication attempt.
- Bind each attempt to the selected method, authenticated user, expected client, protected action, session and expiration time.
- Integrate Omar's Keycloak authentication evidence and Yousef's private Human verification component.
- Validate relevant token claims, authentication state, selected method and role before allowing protected operations.
- For the Face Verification path, select the enrolled reference using the authenticated user's trusted identity rather than caller-supplied identifiers.
- Bind a successful face-verification result to the current session, attempt, selected action and active reference version.
- Reject forged browser success flags, stale results and cross-account evidence.
- Implement cancellation, session expiration, attempt cleanup, face-verification throttling and protection against unauthorized method switching or token substitution.
- Enforce role-based access control and recheck the required authorization conditions immediately before executing a protected operation.
- Verify token activity through introspection before protected execution.
- Consume the single-use authorization proof before the protected operation to prevent repeated or concurrent execution.
- Enforce supervised face enrollment and replacement approvals, secure reference storage and reference-version invalidation.
- Enforce owner-authorized face withdrawal through dedicated password and TOTP authentication with explicit confirmation.
- Maintain privacy-safe audit records.
- Work with Omar on credential recovery and session revocation, with Sara on biometric management interfaces, and with Yousef on trusted comparison results.

**Handoff to Hamzeh:** Authentication endpoints, supported actions, two test roles, protected resource, expected outcomes, recovery procedures, negative test inputs and reproducible service configuration. Integrate the Proposed Model report section.

**Done when:** Password + TOTP and Password + Face Verification independently permit authorized operations, while password-only access, invalid sessions, insufficient roles, wrong authentication paths, reused proofs and stale biometric evidence are denied at the protected resource boundary.

**Accountable requirements:** FR-05, FR-07, FR-08, FR-12, FR-14, FR-15, FR-16, FR-18, FR-19, FR-20, FR-30, FR-32, NFR-01, NFR-05, NFR-09, NFR-10.

## Hamzeh Abu Jumaa · Independent Evaluation

- Prepare the authorized Kali Linux test environment, laboratory scope, designated test accounts and consented biometric test materials.
- Maintain the [Test Matrix](test_cases.md), recording expected results separately from actual observations.
- Test both authentication paths, password failures, missing or invalid TOTP, face matches and mismatches, missing enrollment and camera failures.
- Verify that password-only authentication, forged face results, expired sessions, cross-method token substitution and incorrect roles cannot access protected operations.
- Test enrollment and recovery controls, reference replacement, withdrawal, interrupted attempts, reused authorization proofs, unauthorized administrative actions and direct resource access restrictions.
- Inspect authorized service exposure, network traffic and file permissions using suitable Kali Linux security tools.
- Conduct consenting genuine/impostor comparisons and limited photograph or video presentation trials.
- Report actual outcomes and limitations without assuming spoofing detection.
- Calculate matching metrics using recorded trial counts.
- Keep calibration and evaluation samples separate and document matching thresholds and observed timing.
- Evaluate the password-only baseline comparison without exposing a bypass to the actual protected resource.
- Keep evidence sanitized, document security findings and independently reproduce critical security results.

**Handoff to all owners:** Dated test outcomes, evidence identifiers, defects linked to requirements and evaluation findings. Compile Simulation Results using documented observations and measurements.

**Done when:** Each claimed result can be traced to executed tests and sanitized evidence. Security findings are reported to the responsible component owner.

**Accountable requirements:** FR-21, FR-22, FR-23, FR-24, FR-25, FR-26, NFR-03, NFR-08.

## Component Handoffs and Integration Order

| Producer | Consumer | Required Handoff |
| --- | --- | --- |
| Omar | Anas, Hamzeh | Keycloak configuration, verified authentication evidence, client settings, role mappings and recovery rules |
| Sara | Yousef, Anas | Camera capture interface, bounded image format, biometric management interface and error handling |
| Yousef | Anas, Hamzeh | Human verifier interface, model versions, matching threshold, decision rules and comparison results |
| Anas | Sara, Hamzeh | Authentication routes, protected operations, session rules, biometric management and recovery policy |
| All members | Hamzeh | Component versions, expected behavior and sanitized implementation evidence |
| Hamzeh | All members | Actual test outcomes, identified defects, evaluation findings and Simulation Results evidence |

### Integration Order

1. Omar verifies Keycloak authentication, TOTP and account roles.
2. Sara demonstrates webcam capture and the enrollment interface on Kali Linux.
3. Yousef demonstrates local face verification using Human.
4. Anas demonstrates that the protected resource cannot be accessed directly by unauthorized users.
5. Integrate the complete Password + TOTP authentication path.
6. Integrate supervised facial enrollment and the Password + Face Verification path.
7. Verify session binding, method isolation, authorization, biometric management and recovery behavior.
8. Hamzeh evaluates both paths and the protected resource boundary.
9. All members contribute documented results and evidence to the Phase 2 report.

## Phase 2 Integration Checkpoints

The following table preserves the original Phase 2 work schedule.

| Target Date, 2026 | Parallel Work and Dependency | Expected Evidence |
| --- | --- | --- |
| 25 Nov | Review the integration contract, confirm camera readiness, select compatible technologies, define resource permissions and prepare the test scope. | Configuration snapshot, component responsibilities and test owners |
| 26 Nov | Demonstrate authentication evidence, bounded camera capture, local face comparison and direct resource denial. | Sanitized token claims, capture-format record, comparison result and permission evidence |
| 27 Nov | Integrate the TOTP path, followed by supervised facial enrollment and face verification. Confirm consistent account identity. | Authorized and denied protected operations on both authentication paths |
| 28 Nov | Test recovery, expiration, method isolation, concurrent attempts, roles and biometric behavior. | Actual outcomes, trial counts, security observations and documented limitations |
| 29 Nov | Prepare Preliminary Knowledge, Proposed Model and Simulation Results with contributions from all members. | Reviewed cumulative report with labeled figures, references and findings |
| 30 Nov | Reproduce the final demonstration and submit the cumulative Word report. | Demonstration record and submission confirmation |

**Original Phase 2 deadline:** 30 November 2026.

## Phase 2 Reporting and Shared Definition of Done

- **Omar:** Coordinates Preliminary Knowledge and supplies Keycloak, password, TOTP and role-configuration evidence.
- **Sara:** Supplies camera capture, biometric management interface, usability and privacy-related evidence.
- **Yousef:** Supplies Human integration, facial comparison, model configuration, threshold and evaluation evidence.
- **Anas:** Integrates the Proposed Model, system architecture, authentication flows, protected resource design and recovery controls.
- **Hamzeh:** Compiles Simulation Results, including actual test outcomes, comparisons, security observations and limitations.

Every team member contributes to the cumulative report and reviews the technical claims related to their component.

A component is ready for integration when it has documented dependencies, reproducible Kali Linux setup, valid positive and negative results, a clear interface and sanitized evidence.

The integrated demonstration must show that:

- Password + TOTP works without facial verification.
- Password + Face Verification works without requiring TOTP during that ordinary authentication attempt.
- Password-only authentication cannot access protected resources.
- A browser-controlled success flag cannot bypass trusted verification.
- Cross-method evidence and stale verification results are rejected.
- Unauthorized roles cannot perform administrator-only operations.
- Completed authorization proofs cannot be reused.
- Face withdrawal invalidates dependent authorization without disabling TOTP.
- Failed or incomplete authentication does not authorize access.

## Related Documentation

- [Project Requirements](PROJECT_REQUIREMENTS.md)
- [Requirements Traceability](REQUIREMENTS_TRACEABILITY.md)
- [Integration Contract](contracts/api.md)
- [Kali Linux Setup](KALI_SETUP.md)
- [Test Cases](test_cases.md)
- [Security Evaluation](tests/SECURITY-EVALUATION.md)
