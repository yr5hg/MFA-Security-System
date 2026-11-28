async function getCurrentAttempt(signal) {
    return fetch("/attempts/current", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
        redirect: "error",
        signal: signal
    });
}


async function sendFaceCapture(operation, body, headers, signal) {
    const endpoints = {
        verify: "/face/verify",
        enroll: "/face/enroll",
        replace: "/face/enroll"
    };

    if (!Object.hasOwn(endpoints, operation)) {
        throw new Error("Invalid face operation.");
    }

    return fetch(endpoints[operation], {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        redirect: "error",
        headers,
        body,
        signal
    });
}

async function sendGateJson(path, data, csrfToken, signal) {
    const allowedPaths = [
        "/factor/approvals",
        "/face/withdraw",
        "/operations/execute",
        "/attempts/cancel",
        "/logout"
    ];

    if (!allowedPaths.includes(path)) {
        throw new Error("Invalid API endpoint.");
    }

    if (typeof csrfToken !== "string" || !csrfToken.trim()) {
        throw new Error("Missing CSRF token.");
    }

    return fetch(path, {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        redirect: "error",
        headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": csrfToken
        },
        body: JSON.stringify(data),
        signal
    });
}

function startAuthentication(method, action, csrfToken, targetSubject = "") {
    const allowedMethods = ["totp", "face"];
    const ordinaryActions = ["view", "admin"];
    const approvalActions = ["approve_enroll", "approve_replace"];
    const ownerActions = ["face_enroll", "face_replace", "face_withdraw"];

    const allowedActions = [
        ...ordinaryActions,
        ...approvalActions,
        ...ownerActions
    ];

    if (!allowedMethods.includes(method) ||
        !allowedActions.includes(action)) {
        throw new Error("Invalid authentication request.");
    }

    if (!ordinaryActions.includes(action) && method !== "totp") {
        throw new Error("This action requires TOTP.");
    }

    if (typeof csrfToken !== "string" || !csrfToken.trim()) {
        throw new Error("Missing CSRF token.");
    }

    const fields = { method, action, csrfToken };

    if (approvalActions.includes(action)) {
        if (typeof targetSubject !== "string" || !targetSubject.trim()) {
            throw new Error("Target account ID is required.");
        }

        fields.targetSubject = targetSubject.trim();
    }

    const form = document.createElement("form");
    form.method = "POST";
    form.action = "/attempts";
    form.hidden = true;

    for (const [name, value] of Object.entries(fields)) {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = name;
        input.value = value;
        form.appendChild(input);
    }

    document.body.appendChild(form);
    form.submit();
}

async function submitFaceImage(operation, image, state, consent = false, signal) {
    if (!["verify", "enroll", "replace"].includes(operation)) {
        throw new Error("Invalid face operation.");
    }

    if (!(image instanceof Blob) ||
        image.type !== "image/jpeg" ||
        image.size === 0 ||
        image.size > 1048576) {
        throw new Error("Invalid JPEG image.");
    }

    if (!state ||
        typeof state.csrfToken !== "string" ||
        !state.csrfToken.trim() ||
        typeof state.captureChallenge !== "string" ||
        !state.captureChallenge.trim()) {
        throw new Error("Missing security information.");
    }

    const headers = {
        "Content-Type": "image/jpeg",
        "X-CSRF-Token": state.csrfToken,
        "X-Capture-Challenge": state.captureChallenge
    };

    if (operation === "verify") {
        if (state.status !== "pending_face" ||
            state.method !== "face") {
            throw new Error("Face authentication required.");
        }
    } else {
        const requiredAction = operation === "enroll"
            ? "face_enroll"
            : "face_replace";

        if (state.status !== "totp_verified" ||
            state.method !== "totp" ||
            state.action !== requiredAction) {
            throw new Error("Dedicated owner authentication required.");
        }

        if (consent !== true) {
            throw new Error("Enrollment consent required.");
        }

        headers["X-Enrollment-Consent"] = "true";
    }

    return sendFaceCapture(operation, image, headers, signal);
}
