# Kali Linux Setup and Integrated System Guide

**Project:** Password + TOTP or Experimental Human Face Verification  
**Environment:** Kali Linux on Oracle VirtualBox  
**Technologies:** Keycloak, JavaScript/Node.js, Human, TensorFlow.js WASM and browser webcam; no Python.  
**Status:** Integrated laboratory implementation completed. Independent validation and fresh-VM reproduction remain pending.

## 1. Prepare Kali · All Members

Verify the Kali Linux virtual machine, webcam passthrough and installed software.

The documented laboratory environment uses:

| Component | Version |
|---|---|
| Kali Linux | Rolling |
| Node.js | 24.22.2 |
| npm | 12.2.0 |
| Keycloak | 26.8.2 |
| Java | OpenJDK 25 |
| Human | 3.3.6 |
| TensorFlow.js | 4.22.0 WASM |
| Nmap | 7.95 |
| Browser | Firefox |

Check the installed versions:

```bash
cat /etc/os-release
uname -m
node --version
npm --version
git --version
java -version
nmap --version
```

Install the laboratory utilities:

```bash
sudo apt update
sudo apt install -y git curl jq ca-certificates unzip openssl \
  guvcview v4l-utils nmap iproute2
```

For authorized packet inspection, install Wireshark if needed:

```bash
sudo apt install -y wireshark
```

If Node.js or npm is missing, check the available versions:

```bash
apt-cache policy nodejs npm
```

Install only if the available versions are compatible:

```bash
sudo apt install -y nodejs npm
```

Check OpenJDK 25 availability:

```bash
apt-cache policy openjdk-25-jdk
```

If the package is available:

```bash
sudo apt install -y openjdk-25-jdk
java -version
```

Do not replace working software without checking project compatibility. Use an ordinary user and an isolated laboratory environment. Do not run Keycloak or the application as root.

## 2. Verify the Webcam · Sara

Check camera availability:

```bash
ls -l /dev/video*
v4l2-ctl --list-devices
guvcview
```

If the camera is unavailable, check VirtualBox passthrough, host camera availability and Kali device permissions.

Close `guvcview` before browser testing.

Camera access requires explicit user consent. Missing devices, permission denial or cancelled capture must not produce successful face verification.

## 3. Human Browser Demo · Sara and Yousef

The Human browser demo is an optional diagnostic tool for testing camera access and local facial processing.

Use the existing Human clone. For a fresh diagnostic environment, download it outside the project repository:

```bash
cd ~
git clone https://github.com/vladmandic/human.git
cd human
git rev-parse HEAD
ls demo/faceid
ls dist models
```

If the required distribution files or models are missing, follow the corresponding upstream setup instructions.

Start the local demonstration server:

```bash
npx --yes http-server@14.1.1 . -a 127.0.0.1 -p 8081 -c-1
```

Open the following address in Firefox inside Kali:

```text
http://localhost:8081/demo/faceid/index.html
```

Confirm that the camera, JavaScript and model assets operate locally.

Stop the demonstration server after testing.

Port 8081 is used only for optional preliminary diagnostics and is not required by the integrated MFA system.

**Security limitation:** Browser-generated face matches are not trusted authorization evidence. The integrated system performs facial comparison through the private server-side verifier.

## 4. Private Human Face Verification · Yousef

The integrated verifier uses Human 3.3.6 and TensorFlow.js 4.22.0 with the WASM backend.

From the project repository root:

```bash
cd backend/face-verifier
```

Inspect the committed dependencies:

```bash
cat package.json
```

Install dependencies using the committed lockfile, when present:

```bash
npm ci
npm ls --depth=0
```

Use the existing WASM-based implementation rather than installing a separate native TensorFlow backend.

Provision the required local models according to the verifier documentation.

The example configuration uses:

```ini
HUMAN_MODEL_DIR=/opt/mfa-lab/models
```

For the documented integrated experiment:

```ini
FACE_SIMILARITY_THRESHOLD=0.66
```

The verifier must reject invalid images, multiple faces, missing models, timeouts and failed comparisons.

Keep biometric references and private camera captures outside Git.

The verifier performs experimental one-to-one facial comparison. Dedicated liveness detection is not implemented.

For detailed setup and model requirements, refer to:

[Private Face Verifier Handoff](https://github.com/yr5hg/MFA-Security-System/blob/main/backend/face-verifier/PART7-HANDOFF.md)

## 5. Install and Configure Keycloak · Omar

The project uses Keycloak 26.8.2 with OpenJDK 25.

The existing installation on Omar's Kali VM is located at:

```text
~/security-project/keycloak-26.8.2
```

Do not repeat installation on an already configured VM.

### Fresh Installation

For a fresh installation only:

```bash
mkdir -p ~/lab-tools
cd ~/lab-tools

curl -fL -o keycloak-26.8.2.zip \
  https://github.com/keycloak/keycloak/releases/download/26.8.2/keycloak-26.8.2.zip
```

Verify the archive against the official release checksum before extraction:

```bash
echo "321ffee62ec28fab18fe885d8cd62cc814edce72a35cd062dc81b504c1a406b3  keycloak-26.8.2.zip" | sha256sum -c -
```

Continue only if checksum verification succeeds:

```bash
unzip keycloak-26.8.2.zip
cd keycloak-26.8.2
```

### Optional Development Mode

For temporary development diagnostics only:

```bash
cd ~/security-project/keycloak-26.8.2
bin/kc.sh start-dev --http-host=127.0.0.1
```

Development administration console:

```text
http://127.0.0.1:8080/admin/
```

Stop the HTTP development instance before starting the integrated HTTPS environment.

### Integrated HTTPS Configuration

The integrated laboratory uses the following local addresses:

| Component | Address |
|---|---|
| Keycloak | https://id.test:8443 |
| Trusted Gate | https://gate.test:8444 |

Configure the local hostname mappings in `/etc/hosts`:

```text
127.0.0.1 id.test
127.0.0.1 gate.test
```

Provision the laboratory CA, matching TLS certificates, protected private keys and required database configuration.

Trust the laboratory CA in Firefox and the relevant runtime components.

Example Keycloak HTTPS startup:

```bash
bin/kc.sh start \
  --hostname=https://id.test:8443 \
  --http-host=127.0.0.1 \
  --http-enabled=false \
  --https-port=8443 \
  --https-certificate-file=/secure/lab/id.test.crt \
  --https-certificate-key-file=/secure/lab/id.test.key
```

Replace the example certificate paths with the actual protected files. The existing database and other required settings must also be configured.

Do not disable TLS certificate verification.

### Realm and Authentication Configuration

Use the existing realm:

```text
multi-factor-authentication
```

Configure the application roles:

```text
regular_user
administrator
```

Maintain the configured password policy, brute-force protection and supervised account recovery.

The documented OTP settings are:

| Setting | Value |
|---|---|
| OTP Type | TOTP |
| Digits | 6 |
| Period | 30 seconds |
| Look-ahead Window | 1 |
| Code Reuse | Disabled |

Ensure that Kali Linux and the authenticator device have synchronized clocks.

Configure the two confidential OIDC clients:

| Client | Purpose |
|---|---|
| gate-totp | Password + TOTP |
| gate-face | Password followed by private face verification |

Resource audience:

```text
lab-resource
```

Use the exact callback routes:

```text
https://gate.test:8444/oidc/totp/callback
https://gate.test:8444/oidc/face/callback
```

Maintain Authorization Code Flow, PKCE S256, fresh authentication and the required factor evidence.

Verify the HTTPS discovery endpoint:

```bash
curl --fail --silent --show-error \
  https://id.test:8443/realms/multi-factor-authentication/.well-known/openid-configuration \
  | jq '{issuer, authorization_endpoint, token_endpoint, introspection_endpoint}'
```

Successful discovery alone does not prove correct authentication enforcement.

## 6. Configure the Protected Application · Anas

The trusted Node.js gate is implemented in:

```text
backend/gate/
```

From the project repository root:

```bash
cd backend/gate
```

Inspect the package manifest and install dependencies using the committed lockfile, when present:

```bash
cat package.json
npm ci
```

Run the backend tests:

```bash
npm test
```

Use `.env.example` as the basis for the private deployment configuration.

For integrated operation, configure the required frontend directory and calibrated face similarity threshold:

```ini
FRONTEND_DIR=/opt/mfa-lab/gate/frontend
FACE_SIMILARITY_THRESHOLD=0.66
```

Provision the required client secret files, TLS certificates, local models and private state directory before starting the gate.

Follow the committed deployment documentation to install and start the service.

The gate must run under the dedicated non-root service account:

```text
mfa-gate
```

Keep private configuration, secrets, biometric references and protected resources outside Git.

Open the integrated application in Firefox:

```text
https://gate.test:8444
```

Verify both authentication routes, role-based access, single-use protected operations and secure session handling.

The TOTP route must remain available independently of the face verifier.

Refer to:

- [Integration Contract](https://github.com/yr5hg/MFA-Security-System/blob/main/contracts/api.md)
- [Final Gate Handoff](https://github.com/yr5hg/MFA-Security-System/blob/main/backend/gate/docs/FINAL-HANDOFF.md)

## 7. Security Testing · Hamzeh

Use the project test cases and security evaluation documentation to verify the integrated environment.

Check both authentication routes, incorrect credentials, password-only access, unauthorized roles, expired attempts, face verification failures and direct resource access.

Inspect local network listeners:

```bash
ss -lntp
```

Perform the authorized local port scan:

```bash
nmap -sT -p 8080,8443,8444 127.0.0.1
```

Expected integrated configuration, consistent with the documented laboratory evaluation:

| Port | Expected State | Purpose |
|---|---|---|
| 8080 | Closed | Previous HTTP development mode |
| 8443 | Open | Keycloak HTTPS |
| 8444 | Open | Trusted Gate HTTPS |

Port 8081 may also be checked if the optional Human browser demo was used:

```bash
nmap -sT -p 8081 127.0.0.1
```

Record actual results and sanitized evidence. Do not mark unexecuted tests as passed.

Independent validation and fresh-VM reproduction remain pending at the documented Phase 2 checkpoint.

Refer to:

- [Test Cases](https://github.com/yr5hg/MFA-Security-System/blob/main/test_cases.md)
- [Linux Security Evaluation](https://github.com/yr5hg/MFA-Security-System/blob/main/backend/gate/docs/linux-security-evaluation.md)

## 8. Troubleshooting and Completion Condition

| Problem | What to Check | Expected Security Behavior |
|---|---|---|
| Camera unavailable | VirtualBox passthrough and permissions | No face proof |
| Human models missing | Model paths and integrity | Face route unavailable |
| WASM backend incompatible | Node.js and committed dependencies | Reject face operation |
| Multiple faces | Server-side face detection | Reject capture |
| Keycloak fails to start | Java, database and TLS settings | No authentication |
| Invalid OTP | OTP policy and clock synchronization | Deny authentication |
| Port 8080 listening | Previous development instance | Stop unintended HTTP listener |
| Invalid callback or TLS | Redirect URI, hostname and CA trust | Reject authentication |
| Direct resource or wrong-role access | Linux permissions and gate enforcement | Deny operation |

The integrated setup must support both authentication routes over local HTTPS and enforce server-side authorization before protected operations.

Record any deployment failures or incomplete validation without claiming unsupported results.

## References

- [Human Installation](https://github.com/vladmandic/human/wiki/Install)
- [Keycloak ZIP Setup](https://www.keycloak.org/getting-started/getting-started-zip)
- [Keycloak TLS Configuration](https://www.keycloak.org/server/enabletls)
- [Project Repository](https://github.com/yr5hg/MFA-Security-System)
