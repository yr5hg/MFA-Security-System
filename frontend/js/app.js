"use strict";

const gateUi = {
    action: document.getElementById("action-select"),
    totp: document.getElementById("totp-btn"),
    face: document.getElementById("face-btn"),
    sessionStatus: document.getElementById("session-status"),
    refresh: document.getElementById("refresh-status"),
    enroll: document.getElementById("enroll-btn"),
    replace: document.getElementById("replace-btn"),
    approvalAction: document.getElementById("approval-action"),
    target: document.getElementById("target-subject"),
    authenticateAdmin: document.getElementById("authenticate-admin-btn"),
    approvalConfirmation: document.getElementById("approval-confirmation"),
    identityChecked: document.getElementById("identity-checked"),
    approve: document.getElementById("approve-btn"),
    deleteFace: document.getElementById("delete-face-btn"),
    withdrawConfirmation: document.getElementById("withdraw-confirmation"),
    withdrawConfirmed: document.getElementById("withdraw-confirmed"),
    withdraw: document.getElementById("withdraw-btn"),
    execute: document.getElementById("execute-btn"),
    cancel: document.getElementById("cancel-attempt-btn"),
    logout: document.getElementById("logout-btn"),
    feedback: document.getElementById("gate-feedback"),
    result: document.getElementById("operation-result")
};

let gateState = null;
let gateBusy = false;
let gatePageActive = true;

function hasGateSession() {
    return !!gateState &&
        typeof gateState.csrfToken === "string" &&
        gateState.csrfToken.trim().length > 0;
}

function hasTotpProof(actions) {
    return hasGateSession() &&
        gateState.method === "totp" &&
        gateState.status === "totp_verified" &&
        actions.includes(gateState.action);
}

function canExecuteOperation() {
    if (!hasGateSession() ||
        !["view", "admin"].includes(gateState.action)) {
        return false;
    }

    return (
        gateState.method === "totp" &&
        gateState.status === "totp_verified"
    ) || (
        gateState.method === "face" &&
        gateState.status === "face_verified"
    );
}

function getCaptureOperation() {
    if (!hasGateSession() ||
        typeof gateState.captureChallenge !== "string" ||
        !gateState.captureChallenge.trim()) {
        return null;
    }

    if (gateState.method === "face" &&
        gateState.status === "pending_face" &&
        ["view", "admin"].includes(gateState.action)) {
        return "verify";
    }

    if (hasTotpProof(["face_enroll"])) {
        return "enroll";
    }

    if (hasTotpProof(["face_replace"])) {
        return "replace";
    }

    return null;
}

function renderGateControls() {
    const available = hasGateSession() && !gateBusy;

    const approvalReady = hasTotpProof([
        "approve_enroll",
        "approve_replace"
    ]);

    const withdrawalReady = hasTotpProof([
        "face_withdraw"
    ]);

    gateUi.action.disabled = !available;
    gateUi.totp.disabled = !available;
    gateUi.face.disabled = !available;

    gateUi.enroll.disabled = !available;
    gateUi.replace.disabled = !available;
    gateUi.deleteFace.disabled = !available;

    gateUi.approvalAction.disabled = !available;
    gateUi.target.disabled = !available;
    gateUi.authenticateAdmin.disabled = !available;

    gateUi.approvalConfirmation.hidden = !approvalReady;
    gateUi.identityChecked.disabled =
        !available || !approvalReady;

    gateUi.approve.disabled =
        !available ||
        !approvalReady ||
        !gateUi.identityChecked.checked ||
        !gateUi.target.value.trim();

    gateUi.withdrawConfirmation.hidden = !withdrawalReady;

    gateUi.withdrawConfirmed.disabled =
        !available || !withdrawalReady;

    gateUi.withdraw.disabled =
        !available ||
        !withdrawalReady ||
        !gateUi.withdrawConfirmed.checked;

    gateUi.execute.disabled =
        !available || !canExecuteOperation();

    gateUi.cancel.disabled =
        !available || gateState.status === "idle";

    gateUi.logout.disabled = !available;
    gateUi.refresh.disabled = gateBusy;
}

function describeGateError(response, data) {
    const message = getGateErrorMessage(response.status, data?.error);

    const code =
        typeof data?.error === "string" &&
        /^[a-z0-9_]{1,100}$/.test(data.error)
            ? data.error
            : "";

    return code ? message + " (" + code + ")" : message;
}

async function readGateResponse(response) {
    let data = null;

    try {
        data = await response.json();
    } catch {
        if (response.ok) {
            throw new Error("Invalid server response.");
        }
    }

    if (!response.ok) {
        throw new Error(describeGateError(response, data));
    }

    if (!data || typeof data !== "object" ||
        Array.isArray(data)) {
        throw new Error("Invalid server response.");
    }

    return data;
}

function clearGateState() {
    gateState = null;

    cameraController.reset();

    gateUi.identityChecked.checked = false;
    gateUi.withdrawConfirmed.checked = false;
    gateUi.target.value = "";

    renderGateControls();
}

async function loadGateState() {
    if (!gatePageActive) return;
    clearGateState();

    gateUi.sessionStatus.textContent =
        "Retrieving authentication status...";

    const response = await getCurrentAttempt();
    const data = await readGateResponse(response);
    if (!gatePageActive) return;

    if (typeof data.csrfToken !== "string" ||
        !data.csrfToken.trim() ||
        typeof data.status !== "string") {
        throw new Error("Invalid authentication status.");
    }

    gateState = data;

    const descriptions = {
        idle: "Ready. Select an authentication method.",
        pending_face: "Password verified. Face verification required.",
        totp_verified: "Password and TOTP verified.",
        face_verified: "Password and face verified."
    };

    gateUi.sessionStatus.textContent =
        descriptions[data.status] ||
        "Current status: " + data.status;

    if (data.action) {
        gateUi.sessionStatus.textContent +=
            " Action: " + data.action + ".";
    }

    const operation = getCaptureOperation();

    if (operation) {
        const snapshot = gateState;

        cameraController.configure(
            operation,
            capture => handleFaceCapture(capture, snapshot)
        );
    } else if (data.faceError || data.enrollmentError) {
        gateUi.feedback.textContent =
            "Biometric capture is currently unavailable.";
    } else if (
        data.status === "pending_face" ||
        hasTotpProof(["face_enroll", "face_replace"])
    ) {
        gateUi.feedback.textContent =
            "No valid capture challenge. Refresh status.";
    }

    renderGateControls();
}

function showGateError(error) {
    gateUi.feedback.textContent =
        error instanceof Error
            ? error.message
            : "Request failed. Please check authentication status.";
}

async function runGateTask(task, keepCamera = false) {
    if (gateBusy || !gatePageActive) return;

    gateBusy = true;

    if (!keepCamera) {
        cameraController.reset();
    }

    gateUi.feedback.textContent = "";
    gateUi.result.textContent = "";

    renderGateControls();

    let message = "";

    try {
        message = await task();
    } catch (error) {
        message = error instanceof Error
            ? error.message
            : "Request failed.";
    } finally {
        if (!gatePageActive) return;
        try {
            await loadGateState();
            if (!gatePageActive) return;
        } catch {
            if (!gatePageActive) return;
            clearGateState();

            gateUi.sessionStatus.textContent =
                "Authentication status unavailable.";

            message +=
                " Unable to refresh status. Please refresh manually.";
        }

        gateBusy = false;
        renderGateControls();

        if (message) {
            gateUi.feedback.textContent = message;
        }
    }
}

async function handleFaceCapture(capture, snapshot) {
    if (gateBusy ||
        gateState !== snapshot ||
        getCaptureOperation() !== capture.operation ||
        capture.signal.aborted) {
        throw new Error("Capture is no longer authorized.");
    }

    await runGateTask(async () => {
        const response = await submitFaceImage(
            capture.operation,
            capture.image,
            snapshot,
            capture.enrollmentConsent,
            capture.signal
        );

        const data = await readGateResponse(response);

        if (capture.signal.aborted) {
            throw new Error(
                "Request interrupted. Check current authentication status."
            );
        }

        const outcomes = {
            verify: {
                status: "face_verified",
                message: "Face verification successful."
            },
            enroll: {
                status: "face_enrolled",
                message: "Face enrollment successful."
            },
            replace: {
                status: "face_replaced",
                message: "Face replacement successful."
            }
        };

        const expected = outcomes[capture.operation];

        if (data.status !== expected.status) {
            throw new Error("Unexpected biometric response.");
        }

        return expected.message;

    }, true);
}

async function submitGateAction(path, data, expectedStatus) {
    if (!hasGateSession()) {
        throw new Error("Authentication session unavailable.");
    }

    const response = await sendGateJson(
        path,
        data,
        gateState.csrfToken
    );

    const result = await readGateResponse(response);
    if (!gatePageActive) {
        throw new Error("Page is no longer active.");
    }

    if (result.status !== expectedStatus) {
        throw new Error("Unexpected server response.");
    }

    return result;
}

function beginGateLogin(method, action, targetSubject = "") {
    if (gateBusy || !hasGateSession()) return;

    gateBusy = true;

    cameraController.reset();

    gateUi.feedback.textContent = "";
    gateUi.result.textContent = "";

    renderGateControls();

    try {
        startAuthentication(
            method,
            action,
            gateState.csrfToken,
            targetSubject
        );
    } catch (error) {
        gateBusy = false;
        showGateError(error);
        renderGateControls();
    }
}

gateUi.totp.addEventListener("click", () => {
    beginGateLogin("totp", gateUi.action.value);
});

gateUi.face.addEventListener("click", () => {
    beginGateLogin("face", gateUi.action.value);
});

gateUi.enroll.addEventListener("click", () => {
    beginGateLogin("totp", "face_enroll");
});

gateUi.replace.addEventListener("click", () => {
    beginGateLogin("totp", "face_replace");
});

gateUi.deleteFace.addEventListener("click", () => {
    beginGateLogin("totp", "face_withdraw");
});

gateUi.authenticateAdmin.addEventListener("click", () => {
    beginGateLogin(
        "totp",
        gateUi.approvalAction.value,
        gateUi.target.value.trim()
    );
});

gateUi.identityChecked.addEventListener("change", renderGateControls);
gateUi.withdrawConfirmed.addEventListener("change", renderGateControls);
gateUi.target.addEventListener("input", renderGateControls);

gateUi.approve.addEventListener("click", () => {
    if (gateBusy ||
        !hasTotpProof(["approve_enroll", "approve_replace"]) ||
        !gateUi.identityChecked.checked ||
        !gateUi.target.value.trim()) return;

    const targetSubject = gateUi.target.value.trim();

    const operation = gateState.action === "approve_replace"
        ? "replace"
        : "enroll";

    runGateTask(async () => {
        await submitGateAction(
            "/factor/approvals",
            {
                targetSubject,
                operation,
                identityChecked: true
            },
            "approval_created"
        );

        return "Administrator approval created successfully.";
    });
});

gateUi.withdraw.addEventListener("click", () => {
    if (gateBusy ||
        !hasTotpProof(["face_withdraw"]) ||
        !gateUi.withdrawConfirmed.checked) return;

    runGateTask(async () => {
        await submitGateAction(
            "/face/withdraw",
            { confirmWithdrawal: true },
            "face_withdrawn"
        );

        return "Biometric reference removed successfully.";
    });
});

gateUi.execute.addEventListener("click", () => {
    if (gateBusy || !canExecuteOperation()) return;

    const expectedAction = gateState.action;

    runGateTask(async () => {
        const result = await submitGateAction(
            "/operations/execute",
            {},
            "executed"
        );

        if (result.action !== expectedAction) {
            throw new Error("Unexpected operation response.");
        }

        if (result.action === "view" &&
            typeof result.content === "string") {
            gateUi.result.textContent = result.content;
        } else if (result.action === "admin" &&
                   result.resourceIntegrity) {
            gateUi.result.textContent = JSON.stringify(
                result.resourceIntegrity, null, 2
            );
        } else {
            throw new Error("Invalid operation result.");
        }

        return "Protected operation executed successfully.";
    });
});

gateUi.cancel.addEventListener("click", () => {
    if (gateBusy || !hasGateSession()) return;

    runGateTask(async () => {
        await submitGateAction(
            "/attempts/cancel",
            {},
            "cancelled"
        );

        return "Authentication attempt cancelled.";
    });
});

gateUi.logout.addEventListener("click", () => {
    if (gateBusy || !hasGateSession()) return;

    runGateTask(async () => {
        await submitGateAction(
            "/logout",
            {},
            "logged_out"
        );

        return "Local logout successful.";
    });
});

gateUi.refresh.addEventListener("click", () => {
    runGateTask(async () => "");
});

renderGateControls();
runGateTask(async () => "");

window.addEventListener("pagehide", () => {
    gatePageActive = false;
    gateBusy = true;

    clearGateState();

    gateUi.result.textContent = "";
    gateUi.feedback.textContent = "";
    gateUi.sessionStatus.textContent = "";
});

window.addEventListener("pageshow", event => {
    if (event.persisted) {
        window.location.reload();
    }
});
