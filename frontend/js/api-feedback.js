function getApiErrorMessage(statusCode) {
    const messages = {
        400: "Invalid request. Please try again.",
        401: "Authentication required. Please log in again.",
        403: "Access denied.",
        409: "Attempt or approval expired or invalid.",
        413: "Image exceeds the allowed size.",
        415: "Unsupported image format.",
        429: "Too many attempts. Please try again later.",
        503: "Service unavailable. Please try again later.",
        0: "Unable to connect to the server."
    };

    return messages[statusCode] ||
        "Request failed. Please try again.";
}

function getGateErrorMessage(statusCode, errorCode) {
    const messages = {
        invalid_session:
            "Session expired. Please authenticate again.",
        invalid_csrf_token:
            "Security token expired or invalid. Refresh status.",
        invalid_origin:
            "Request blocked by origin security policy.",
        incorrect_authentication_purpose:
            "Fresh authentication for this action is required.",
        authentication_incomplete:
            "Complete authentication first.",
        authorization_failed:
            "Authorization failed. Access denied.",
        face_attempt_unavailable:
            "Face authentication attempt is unavailable.",
        enrollment_attempt_unavailable:
            "Enrollment attempt is unavailable.",
        consent_required:
            "Explicit enrollment consent is required.",
        face_unavailable:
            "Face verification service is unavailable.",
        enrollment_unavailable:
            "Face enrollment service is unavailable.",
        reference_changed:
            "Face reference changed. Authenticate again.",
        no_available_proof:
            "No valid authentication proof is available.",
        proof_unavailable:
            "Authentication proof is no longer available.",
        proof_no_longer_valid:
            "Authentication proof expired or became invalid.",
        operation_unavailable:
            "Protected operation is unavailable."
    };

    return Object.hasOwn(messages, errorCode)
        ? messages[errorCode]
        : getApiErrorMessage(statusCode);
}
