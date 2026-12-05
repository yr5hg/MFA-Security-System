# System Architecture

**Project:** MFA Security System — Phase 2  
**Environment:** Kali Linux

The browser handles user interaction and camera capture. Keycloak validates account credentials. A trusted local Node.js application manages authentication attempts, session state, private Human verification and access to the protected resource.

Each completed authentication proof authorizes only one associated protected operation.

The [Integration Contract](contracts/api.md) defines the exact interfaces and component handoffs.

## Components and Data Boundaries

```mermaid
flowchart TD
    subgraph KALI["Kali Linux Virtual Machine"]
        B["Firefox Browser"]
        I["Keycloak"]
        G["Trusted Node.js Gate"]
        H["Private Human Worker"]
        S["Private State and Face References"]
        R["Protected Linux Resource"]

        B -->|"Credentials over HTTPS"| I
        B <-->|"Application requests over HTTPS"| G
        G <-->|"OIDC code exchange and introspection"| I
        G -->|"Bounded JPEG and account reference"| H
        H -->|"Comparison result or error"| G
        G <-->|"Restricted state access"| S
        G -->|"Authorized operation only"| R
        R -->|"Operation result"| G
    end

    T["Separate Authenticator Device"]
    T -.->|"User enters generated TOTP code"| B
```

All computer-side components run locally inside the Kali Linux guest. The separate authenticator device generates TOTP codes.

Keycloak and the trusted gate operate over local HTTPS.

The trusted gate is the principal application security boundary. Browser input is untrusted, including requested operations, camera frames and apparent verification results.

Human operates as a private worker with a bounded inference timeout. Failure of the face verifier must not prevent independent TOTP authentication.

Session and approval state are maintained in memory. Persistent face references are stored privately outside the repository and static frontend directory.

The gate runs under a dedicated non-root service account. Ordinary unauthorized Linux users cannot modify service code, configuration or reference records, or directly access the protected resource.

The operating-system administrator remains outside the application's protection boundary.

## Password plus TOTP

```mermaid
sequenceDiagram
    actor U as User / Browser
    participant G as Trusted Gate
    participant K as Keycloak
    participant R as Protected Resource

    U->>G: Select TOTP and requested action
    G->>G: Create bound authentication attempt
    G-->>U: Redirect to TOTP client
    U->>K: Fresh password and authenticator code
    K-->>U: Redirect with authorization code
    U->>G: Return on TOTP callback
    G->>K: Exchange authorization code
    K-->>G: Signed identity evidence
    G->>G: Validate identity, client and factors

    alt Valid password and OTP evidence
        G->>G: Rotate session and complete TOTP proof
        G-->>U: Authentication status and frontend redirect
        U->>G: Retrieve current status and CSRF token
        U->>G: Request protected operation
        G->>G: Atomically claim completed proof
        G->>K: Introspect access token
        K-->>G: Token activity result
        G->>G: Recheck session, role, method and action

        alt All authorization checks pass
            G->>G: Consume proof before execution
            G->>R: Perform authorized operation
            R-->>G: Authorized result
            G-->>U: Return result
        else Authorization check fails
            G-->>U: Deny operation
        end
    else Invalid or incomplete authentication
        G-->>U: Deny authentication
    end
```

The gate validates trusted evidence of the executed password and OTP steps. Client identity or token activity alone is insufficient to establish TOTP completion.

Successful authentication does not automatically execute the protected operation.

The user must submit a separate operation request. The gate revalidates authorization and consumes the proof before performing the associated operation.

The camera and Human worker are not required by this route.

## Password plus Face Verification

```mermaid
sequenceDiagram
    actor U as User / Browser
    participant G as Trusted Gate
    participant K as Keycloak
    participant H as Private Human Worker
    participant R as Protected Resource

    U->>G: Select face and requested action
    G->>G: Create bound authentication attempt
    G-->>U: Redirect to face client
    U->>K: Fresh password
    K-->>U: Redirect with authorization code
    U->>G: Return on face callback
    G->>K: Exchange authorization code
    K-->>G: Signed identity evidence
    G->>G: Validate identity and password evidence

    alt Valid password and eligible active reference
        G->>G: Rotate session and set pending_face
        G-->>U: Redirect to frontend
        U->>G: Retrieve current status
        G-->>U: CSRF token and capture challenge
        U->>U: Consent and capture webcam frame
        U->>G: Submit bounded JPEG and challenge
        G->>G: Validate session, CSRF and challenge

        alt Valid capture request
            G->>H: Compare with current account reference
            H-->>G: Comparison result or error
            G->>G: Recheck attempt and reference version

            alt Valid match and current authorization state
                G->>G: Set face_verified
                G-->>U: Face verification successful
                U->>G: Request protected operation
                G->>G: Atomically claim completed proof
                G->>K: Introspect access token
                K-->>G: Token activity result
                G->>G: Recheck role, action and reference version

                alt All authorization checks pass
                    G->>G: Consume proof before execution
                    G->>R: Perform authorized operation
                    R-->>G: Authorized result
                    G-->>U: Return result
                else Authorization check fails
                    G-->>U: Deny operation
                end
            else Mismatch, invalid result or stale state
                G-->>U: Deny face verification
            end
        else Invalid capture request
            G-->>U: Reject capture
        end
    else Invalid identity or missing enrollment
        G-->>U: Deny face authentication
    end
```

Password authentication through the face client does not complete the selected authentication method.

The capture challenge binds a submission to the current authentication attempt. It does not certify when or how the submitted pixels were captured.

The private Human worker performs one-to-one comparison against the active reference selected by the trusted gate.

The gate owns the final authentication and authorization decisions.

Successful facial comparison does not automatically execute a protected operation.

Similar-looking people, poor lighting, camera resolution, photographs and recorded videos can affect comparison outcomes.

Dedicated liveness detection is not implemented. Server-side comparison and capture challenges do not establish guaranteed presentation-attack resistance.

## Face Enrollment and Replacement

```mermaid
flowchart TD
    A["Administrator completes dedicated password and TOTP"]
    I{"Authorized administrator and supervised identity check?"}
    P["Issue short-lived, target-bound, single-use approval"]
    U["Owner completes dedicated password and TOTP"]
    C{"Explicit consent and valid capture?"}
    H["Private Human descriptor extraction"]
    V{"Valid descriptor, approval, purpose and reference version?"}
    S["Store reference and consume approval"]
    E["Update reference version and invalidate affected evidence"]
    F["End biometric management operation"]
    D["Deny"]

    A --> I
    I -->|"Yes"| P
    I -->|"No"| D
    P --> U
    U --> C
    C -->|"No"| D
    C -->|"Yes"| H
    H --> V
    V -->|"No"| D
    V -->|"Yes"| S
    S --> E
    E --> F
```

Initial enrollment and reference replacement require supervised administrator approval and separate owner authentication using password and TOTP.

The approval is bound to the target account, requested operation and reference version. It expires and can be used only once.

The owner must explicitly consent to biometric reference storage.

The trusted gate associates the stored descriptor with the validated issuer and subject.

Reference replacement advances the reference version and invalidates affected authorization evidence.

Concurrent operations must not authorize access using an invalidated reference or previously consumed approval.

First-administrator bootstrap follows supervised account-management procedures.

Enrollment and replacement do not authorize ordinary protected resource access.

## Face Reference Withdrawal

```mermaid
flowchart TD
    A["Owner requests face reference withdrawal"]
    T["Dedicated password and TOTP authentication"]
    C{"Valid owner proof and explicit confirmation?"}
    V{"Current active reference?"}
    W["Remove active face descriptor"]
    R["Retain reference-version tombstone"]
    I["Invalidate dependent authorization evidence"]
    E["Face route unavailable until approved reenrollment"]
    O["TOTP remains independently available"]
    D["Deny withdrawal"]

    A --> T
    T --> C
    C -->|"No"| D
    C -->|"Yes"| V
    V -->|"No"| D
    V -->|"Yes"| W
    W --> R
    R --> I
    I --> E
    I --> O
```

The owner can withdraw the active face reference after dedicated password and TOTP authentication and explicit confirmation.

Withdrawal removes the active descriptor, retains the necessary reference-version tombstone and invalidates affected authorization evidence.

Subsequent face authentication requires a new approved enrollment. TOTP remains independently available.

Withdrawal does not authorize protected resource access and does not guarantee forensic erasure.

## Protected Access and Failure Handling

```mermaid
flowchart TD
    A["Receive protected operation request"]
    S{"Valid session, CSRF and associated attempt?"}
    M{"Selected authentication method"}
    T{"Complete password and OTP evidence?"}
    F{"Complete password and bound face evidence?"}
    C{"Unused proof and matching action?"}
    L["Atomically claim proof"]
    K{"Active token after introspection?"}
    V{"Current state, allowed role, action and applicable reference version?"}
    P["Consume authorization proof"]
    R["Execute allowlisted protected operation"]
    E["Return authorized result"]
    X["Deny operation"]

    A --> S
    S -->|"No"| X
    S -->|"Yes"| M
    M -->|"TOTP"| T
    M -->|"Face"| F
    M -->|"Unknown"| X
    T -->|"No"| X
    F -->|"No"| X
    T -->|"Yes"| C
    F -->|"Yes"| C
    C -->|"No"| X
    C -->|"Yes"| L
    L --> K
    K -->|"No"| X
    K -->|"Yes"| V
    V -->|"No"| X
    V -->|"Yes"| P
    P --> R
    R --> E
```

The protected resource is a fixed root-owned Linux file.

The application supports two allowlisted operations:

| Operation | Authorized Roles | Result |
| --- | --- | --- |
| view | regular_user, administrator | Protected file contents |
| admin | administrator | File size and SHA-256 digest |

The gate does not accept arbitrary file paths or shell commands from the browser.

The protected resource module independently checks the required authorization conditions before accessing the file.

A completed proof is consumed before the protected effect. Repeated or concurrent requests cannot reuse the same proof for another execution.

Mismatch, unknown authentication method, identity-provider outage, missing role, inactive token, stale callback, malformed input or verifier timeout produces a controlled failure for the affected path.

Cancellation, a method switch or local logout invalidates the relevant local authorization evidence. A method switch requires a fresh authentication attempt.

Local logout does not terminate the Keycloak SSO session.

Password and TOTP recovery follow supervised Keycloak administration procedures with coordinated session and authorization invalidation.

Authentication failures and protected-operation outcomes must be recorded using sanitized audit information.

## Related Documentation

- [Project Requirements](PROJECT_REQUIREMENTS.md)
- [Integration Contract](contracts/api.md)
- [Kali Linux Setup](KALI_SETUP.md)
- [Requirements Traceability](REQUIREMENTS_TRACEABILITY.md)
- [Test Cases](test_cases.md)
