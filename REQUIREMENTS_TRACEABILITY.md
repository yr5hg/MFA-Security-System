# Requirements Traceability

**Phase:** Information Systems Security — Phase 2  
**Project:** Password + TOTP or Human Face Verification — Kali Linux

This matrix links each requirement in [PROJECT_REQUIREMENTS.md](PROJECT_REQUIREMENTS.md) to its accountable owner, implementation component and relevant acceptance tests in [test_cases.md](test_cases.md).

The test matrix contains T-01 through T-40. Actual test outcomes are maintained in the test cases and security evaluation documentation.

An associated test ID indicates relevance to a requirement, not automatic satisfaction of every acceptance condition.

Full requirement definitions and verification criteria are maintained in [PROJECT_REQUIREMENTS.md](PROJECT_REQUIREMENTS.md).

Detailed team responsibilities are maintained in [TEAM_RESPONSIBILITIES.md](TEAM_RESPONSIBILITIES.md).

## Functional Requirements

| Requirement ID | Description | Owner | Component | Acceptance Test IDs |
| --- | --- | --- | --- | --- |
| FR-01 | Create distinct demonstration accounts and assign application roles in Keycloak. | Omar Aljaouni | Keycloak and TOTP | T-17, T-40 |
| FR-02 | Enforce password policy and brute-force protection. | Omar Aljaouni | Keycloak and TOTP | T-28 (related lockout check; Keycloak-specific policy coverage requires separate evidence) |
| FR-03 | Require a fresh username/password login on both methods. | Omar Aljaouni | Keycloak and TOTP | T-01, T-02, T-08, T-09, T-31 |
| FR-04 | Validate and consistently map issuer, subject and application roles on both clients. | Omar Aljaouni | Keycloak and TOTP | T-11, T-16, T-17, T-40 |
| FR-05 | End an attempt on completion, cancellation, logout, expiry or invalidation. | Anas Musa | Gate and access control | T-12, T-22, T-27, T-34 |
| FR-06 | Capture a new webcam frame in the Kali browser for the selected face operation. | Sara Alqadi | Capture and enrollment UI | T-24, T-31 |
| FR-07 | Require supervised identity checking and single-use administrator approval for face enrollment. | Anas Musa | Gate and access control | T-18, T-19, T-38 |
| FR-08 | Bind the face reference to the verified issuer and subject on the server. | Anas Musa | Gate and access control | T-15, T-18, T-19, T-40 |
| FR-09 | Capture bounded JPEG input and require one adequately positioned face. | Sara Alqadi | Capture and enrollment UI | T-24, T-31 |
| FR-10 | Use trusted Node.js Human detection, descriptor extraction and 1:1 comparison. | Yousef Taha | Human verifier | T-10, T-23, T-24, T-31 |
| FR-11 | Calibrate and freeze face model, quality policy and similarity threshold before evaluation. | Yousef Taha | Human verifier | T-10, T-31 |
| FR-12 | Bind face evidence to the active session, attempt, method, subject, action and reference version. | Anas Musa | Gate and access control | T-15, T-20, T-22, T-27, T-32, T-33, T-34 |
| FR-13 | Reject mismatches, unusable captures, model errors and timeouts with bounded errors. | Yousef Taha | Human verifier | T-10, T-23, T-24, T-35 |
| FR-14 | Allow protected operations only after password and the selected second factor, token introspection and single-use authorization proof. | Anas Musa | Gate and access control | T-01, T-03, T-09, T-16, T-17, T-31, T-35, T-39 |
| FR-15 | Limit administrator-only operations to the administrator role after complete authentication. | Anas Musa | Gate and access control | T-16, T-17 |
| FR-16 | Enforce allowlisted operations and block unauthorized direct access to the protected resource. | Anas Musa | Gate and access control | T-13, T-14, T-15, T-27, T-36 |
| FR-17 | Perform supervised password recovery without losing roles or face enrollment; revoke affected sessions. | Omar Aljaouni | Keycloak and TOTP | T-21 |
| FR-18 | Require account-bound approval and owner password + TOTP for face replacement. | Anas Musa | Gate and access control | T-18, T-20, T-38 |
| FR-19 | Atomically replace the face reference and invalidate previous-version evidence. | Anas Musa | Gate and access control | T-20, T-27 |
| FR-20 | Record sanitized authentication, access, factor-change and recovery events. | Anas Musa | Gate and access control | T-21, T-29 |
| FR-21 | Evaluate genuine and different consenting people against the claimed account. | Hamzeh Abu Jumaa | Independent evaluation | T-10, T-31 |
| FR-22 | Evaluate printed, screen and optional video face presentations. | Hamzeh Abu Jumaa | Independent evaluation | T-25, T-26 |
| FR-23 | Execute the functional, recovery and denial matrix with sanitized evidence. | Hamzeh Abu Jumaa | Independent evaluation | T-01–T-40 |
| FR-24 | Report biometric error rates, calibration method, sample size and limitations. | Hamzeh Abu Jumaa | Independent evaluation | T-10, T-31 |
| FR-25 | Inspect local service exposure, transport and file permissions. | Hamzeh Abu Jumaa | Independent evaluation | T-13, T-29 |
| FR-26 | Compare a password-only baseline with both complete authentication routes. | Hamzeh Abu Jumaa | Independent evaluation | T-30 |
| FR-27 | Enroll eligible accounts in Keycloak TOTP on a separate authenticator device. | Omar Aljaouni | Keycloak and TOTP | T-01, T-07 |
| FR-28 | Deny missing, wrong, expired and reused TOTP; prevent skipped factors. | Omar Aljaouni | Keycloak and TOTP | T-03, T-04, T-05, T-06, T-07, T-08 |
| FR-29 | Recover lost TOTP through supervised verification and revoke affected sessions. | Omar Aljaouni | Keycloak and TOTP | T-21 |
| FR-30 | Offer both methods before login and bind the selected client and action to the attempt. | Anas Musa | Gate and access control | T-34, T-35, T-36 |
| FR-31 | Configure distinct trusted clients and verify method-specific authentication evidence. | Omar Aljaouni | Keycloak and TOTP | T-08, T-11, T-32, T-33, T-40 |
| FR-32 | Require active approved enrollment for the selected factor during ordinary access. | Anas Musa | Gate and access control | T-07, T-19, T-37, T-39 |

## Nonfunctional Requirements

| Requirement ID | Description | Owner | Component | Acceptance Test IDs |
| --- | --- | --- | --- | --- |
| NFR-01 | Deny by default and apply least privilege to protected operations. | Anas Musa | Gate and access control | T-13, T-14, T-15, T-16, T-35, T-36 |
| NFR-02 | Obtain consent, minimize biometric storage and support owner-authorized face reference withdrawal. | Sara Alqadi | Capture and enrollment UI | T-19, T-20, T-29 |
| NFR-03 | Keep passwords, secrets, tokens and private face data out of Git and shared evidence. | Hamzeh Abu Jumaa | Independent evaluation | T-29 |
| NFR-04 | Apply consistent preprocessing and finite descriptor/score rules. | Yousef Taha | Human verifier | T-10, T-23, T-24, T-31 |
| NFR-05 | Fail closed when identity or selected-factor dependencies fail. | Anas Musa | Gate and access control | T-11, T-23, T-24, T-35, T-39 |
| NFR-06 | Reproduce local operation on a pinned Kali environment. | Yousef Taha | Human verifier | T-23, T-29, T-39 |
| NFR-07 | Provide clear prompts for selection, capture, cancellation and failure. | Sara Alqadi | Capture and enrollment UI | T-24, T-34, T-35, T-36 |
| NFR-08 | Measure full authentication time and face inference time separately. | Hamzeh Abu Jumaa | Independent evaluation | T-30 |
| NFR-09 | Restrict deployment, templates and resources to the local laboratory. | Anas Musa | Gate and access control | T-13, T-29 |
| NFR-10 | Protect TLS, verified identity, private tokens, secrets and session cookies. | Anas Musa | Gate and access control | T-11, T-12, T-29, T-40 |

## Coverage Notes

The traceability matrix maintains all 32 functional requirements and 10 nonfunctional requirements.

The listed test IDs identify related acceptance checks. Additional evidence may be required for specific conditions, including password policy, approval expiry, owner TOTP authentication, explicit logout, calibration boundaries, reference replacement atomicity, audit records, face withdrawal, token introspection, single-use proof consumption, offline reproduction and separate performance measurements.

Detailed implementation behavior is maintained in the [Integration Contract](contracts/api.md).

Actual test outcomes and supporting evidence are maintained in:

- [Test Cases](test_cases.md)
- [Security Evaluation](tests/SECURITY-EVALUATION.md)

Maintain consistent requirement identifiers, ownership and test references when updating project documentation.
