# Temporary Laboratory Interfaces

The trusted gate provides two temporary testing pages:

- GET /lab/login
- GET /lab/biometrics

Both pages are disabled by default.

## Configuration

ENABLE_LAB_PAGES=false

Setting ENABLE_LAB_PAGES=true explicitly enables
the temporary pages for local laboratory testing.

Missing configuration disables the pages.
Invalid configuration prevents gate startup.

The configuration belongs in the private gate
environment file:

    /etc/mfa-lab/gate.env

The gate must be restarted after changing this setting.

## Security boundaries

Laboratory mode does not bypass:

- Password verification
- TOTP verification
- Face verification
- Administrator approval
- Role-based access control
- Session validation
- CSRF protection
- Same-origin restrictions
- Authentication proof consumption
- Token introspection

The authentication API remains available when
the temporary pages are disabled.

The temporary biometric interface accepts local JPEG
files for integration testing. It does not establish
biometric liveness.

Disabling the temporary pages does not itself remove
the biometric API's ability to accept JPEG submissions.

The final application uses the team frontend.
Laboratory mode should remain disabled during normal
operation unless explicitly required for testing.
