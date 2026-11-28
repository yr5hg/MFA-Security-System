# Linux Security Evaluation

## 1. Environment

- Test date: November 28, 2026
- Operating system: Kali Linux
- Virtualization: VirtualBox
- Network evaluation tool: Nmap 7.95
- Service manager: systemd
- Gate service: mfa-gate.service

## 2. Service identity

The trusted gate runs under a dedicated non-root
Linux service account.

- User: mfa-gate
- Group: mfa-gate
- UID: 997
- GID: 986
- Login shell: /usr/sbin/nologin

The running service identity was verified.

Result: PASS

## 3. Filesystem security

| Resource | Mode | Ownership |
|---|---|---|
| Protected directory | 750 | root:mfa-gate |
| Protected resource | 640 | root:mfa-gate |
| Private state directory | 700 | mfa-gate:mfa-gate |
| Gate environment file | 600 | root:root |
| Biometric reference records | 600 | mfa-gate:mfa-gate |
| TOTP client secret | 640 | root:mfa-gate |
| Face client secret | 640 | root:mfa-gate |

Verified outcomes:

- Ordinary user cannot read protected resource.
- Ordinary user cannot modify protected resource.
- Trusted gate can read protected resource.
- Trusted gate cannot modify protected resource.
- Ordinary user cannot access private storage.
- Trusted gate can maintain private state.
- Ordinary user cannot read client secrets.
- Trusted gate can read its client secrets.
- Deployed application and model directories contain
  no writable entries for the gate service account.

Result: PASS

## 4. Systemd hardening

| Property | Observed value |
|---|---|
| NoNewPrivileges | yes |
| ProtectSystem | strict |
| ProtectHome | yes |
| PrivateTmp | yes |
| ReadWritePaths | /var/lib/mfa-lab |
| CapabilityBoundingSet | empty |
| UMask | 0077 |

All required service configuration settings
were verified.

Result: PASS

The systemd-analyze security tool reported:

    Overall exposure level: 5.8 MEDIUM

This score measures service sandboxing exposure.
It is not a complete application security assessment.

Additional sandboxing restrictions remain possible.
They require separate compatibility testing with
Node.js, WebAssembly and Keycloak communication.

## 5. Network exposure

The ss command confirmed:

- Gate: 127.0.0.1:8444
- Keycloak: IPv4-mapped loopback address on port 8443

Neither inspected service was bound to a wildcard
public-facing listening address.

Result: PASS

## 6. Nmap evaluation

Command:

    nmap -sT -p 8080,8443,8444 127.0.0.1

| Port | Observed state |
|---|---|
| 8080/tcp | closed |
| 8443/tcp | open |
| 8444/tcp | open |

The results match the intended local HTTPS
laboratory architecture.

Result: PASS

## 7. Unauthorized API access

An unauthenticated POST request was sent to:

    /operations/execute

Observed response:

    HTTP 401
    {"error":"invalid_session"}

The health endpoint subsequently returned a
successful response with authenticationReady=true.

Result: PASS

## 8. Conclusion

The evaluated security controls implement:

- Principle of least privilege
- Separation of privileges
- Filesystem access control
- Restricted service execution
- Protected credential storage
- Limited network exposure
- Default-deny application authorization

## 9. Limitations

- Root and authorized sudo administrators remain
  trusted operating-system administrators.
- The assessment is limited to the laboratory VM.
- The systemd exposure score remains medium.
- The selected port scan is not an exhaustive
  network vulnerability assessment.
- Independent security evaluation remains separate.
- Face verification does not provide liveness or
  presentation-attack detection.
- These results do not establish production readiness.

No secrets, biometric descriptors, authentication
tokens or private photographs are included.
