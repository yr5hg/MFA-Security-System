const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

let request;

const context = vm.createContext({
    fetch: async (url, options) => {
        request = { url, options };
        return { status: 200, ok: true };
    }
});

vm.runInContext(
    fs.readFileSync(
        path.join(__dirname, "../js/api-client.js"),
        "utf8"
    ),
    context
);

test("Correct API endpoint", async () => {
    await context.getCurrentAttempt();
    assert.equal(request.url, "/attempts/current");
});

test("Correct HTTP method", async () => {
    await context.getCurrentAttempt();
    assert.equal(request.options.method, "GET");
});

test("Same-origin credentials", async () => {
    await context.getCurrentAttempt();
    assert.equal(request.options.credentials, "same-origin");
});

test("Response caching disabled", async () => {
    await context.getCurrentAttempt();
    assert.equal(request.options.cache, "no-store");
});

test("Unexpected redirects rejected", async () => {
    await context.getCurrentAttempt();
    assert.equal(request.options.redirect, "error");
});

test("Cancellation signal forwarded", async () => {
    const controller = new AbortController();
    await context.getCurrentAttempt(controller.signal);

    assert.equal(
        request.options.signal,
        controller.signal
    );
});



test("Face verification endpoint", async () => {
    await context.sendFaceCapture("verify");
    assert.equal(request.url, "/face/verify");
    assert.equal(request.options.method, "POST");
});

test("Face enrollment endpoint", async () => {
    await context.sendFaceCapture("enroll");
    assert.equal(request.url, "/face/enroll");
});

test("Face replacement endpoint", async () => {
    await context.sendFaceCapture("replace");
    assert.equal(request.url, "/face/enroll");
});

test("Invalid face operation rejected", async () => {
    request = null;
    await assert.rejects(
        context.sendFaceCapture("unknown"),
        /Invalid face operation/
    );
    assert.equal(request, null);
});

test("Face request options forwarded", async () => {
    const body = "test-data";
    const headers = { "Content-Type": "image/jpeg" };
    const controller = new AbortController();

    await context.sendFaceCapture(
        "verify", body, headers, controller.signal
    );

    assert.equal(request.options.body, body);
    assert.equal(request.options.headers, headers);
    assert.equal(request.options.signal, controller.signal);
    assert.equal(request.options.credentials, "same-origin");
    assert.equal(request.options.cache, "no-store");
    assert.equal(request.options.redirect, "error");
});

for (const endpoint of [
    "/factor/approvals",
    "/face/withdraw",
    "/operations/execute",
    "/attempts/cancel",
    "/logout"
]) {
    test("JSON request: " + endpoint, async () => {
        const controller = new AbortController();

        await context.sendGateJson(
            endpoint,
            {},
            "test-csrf",
            controller.signal
        );

        assert.equal(request.url, endpoint);
        assert.equal(request.options.method, "POST");
        assert.equal(request.options.credentials, "same-origin");
        assert.equal(request.options.cache, "no-store");
        assert.equal(request.options.redirect, "error");
        assert.equal(request.options.headers["Content-Type"], "application/json");
        assert.equal(request.options.headers["X-CSRF-Token"], "test-csrf");
        assert.equal(request.options.body, "{}");
        assert.equal(request.options.signal, controller.signal);
    });
}

test("Unapproved JSON endpoint rejected", async () => {
    request = null;

    await assert.rejects(
        context.sendGateJson("/unknown", {}, "test-csrf"),
        /Invalid API endpoint/
    );

    assert.equal(request, null);
});

test("Missing CSRF token rejected", async () => {
    request = null;

    await assert.rejects(
        context.sendGateJson("/logout", {}, ""),
        /Missing CSRF token/
    );

    assert.equal(request, null);
});

context.Blob = Blob;

const jpegImage = new Blob(["test-image"], {
    type: "image/jpeg"
});

const faceState = {
    status: "pending_face",
    method: "face",
    action: "view",
    csrfToken: "test-csrf",
    captureChallenge: "test-challenge"
};

test("Face verification JPEG request", async () => {
    await context.submitFaceImage(
        "verify", jpegImage, faceState
    );

    assert.equal(request.url, "/face/verify");
    assert.equal(request.options.body, jpegImage);
    assert.equal(request.options.headers["Content-Type"], "image/jpeg");
    assert.equal(request.options.headers["X-CSRF-Token"], "test-csrf");
    assert.equal(request.options.headers["X-Capture-Challenge"], "test-challenge");
    assert.equal(request.options.headers["X-Enrollment-Consent"], undefined);
});

for (const operation of ["enroll", "replace"]) {
    test("Authorized JPEG " + operation, async () => {
        const state = {
            ...faceState,
            method: "totp",
            status: "totp_verified",
            action: operation === "enroll"
                ? "face_enroll"
                : "face_replace"
        };

        await context.submitFaceImage(
            operation, jpegImage, state, true
        );

        assert.equal(request.url, "/face/enroll");
        assert.equal(request.options.body, jpegImage);
        assert.equal(request.options.headers["X-Enrollment-Consent"], "true");
    });
}

test("Missing enrollment consent rejected", async () => {
    request = null;

    await assert.rejects(
        context.submitFaceImage("enroll", jpegImage, {
            ...faceState,
            method: "totp",
            status: "totp_verified",
            action: "face_enroll"
        }, false),
        /Enrollment consent required/
    );

    assert.equal(request, null);
});

test("Missing capture challenge rejected", async () => {
    request = null;

    await assert.rejects(
        context.submitFaceImage("verify", jpegImage, {
            ...faceState,
            captureChallenge: ""
        }),
        /Missing security information/
    );

    assert.equal(request, null);
});

test("Incorrect authentication purpose rejected", async () => {
    request = null;

    await assert.rejects(
        context.submitFaceImage(
            "enroll", jpegImage, faceState, true
        ),
        /Dedicated owner authentication required/
    );

    assert.equal(request, null);
});

test("Oversized JPEG rejected before upload", async () => {
    request = null;

    const oversized = new Blob([
        new Uint8Array(1048577)
    ], { type: "image/jpeg" });

    await assert.rejects(
        context.submitFaceImage("verify", oversized, faceState),
        /Invalid JPEG image/
    );

    assert.equal(request, null);
});

let submittedForm;

context.document = {
    createElement(tag) {
        return {
            tag,
            children: [],
            appendChild(child) {
                this.children.push(child);
            },
            submit() {
                submittedForm = this;
            }
        };
    },
    body: {
        appendChild() {}
    }
};

for (const [method, action] of [
    ["totp", "view"],
    ["face", "view"],
    ["totp", "admin"],
    ["face", "admin"],
    ["totp", "face_enroll"],
    ["totp", "face_replace"],
    ["totp", "face_withdraw"]
]) {
    test("Authentication: " + method + " / " + action, () => {
        submittedForm = null;

        context.startAuthentication(
            method, action, "test-csrf"
        );

        assert.equal(submittedForm.method, "POST");
        assert.equal(submittedForm.action, "/attempts");

        const fields = Object.fromEntries(
            submittedForm.children.map(
                input => [input.name, input.value]
            )
        );

        assert.equal(fields.method, method);
        assert.equal(fields.action, action);
        assert.equal(fields.csrfToken, "test-csrf");
        assert.equal(fields.targetSubject, undefined);
    });
}

for (const action of ["approve_enroll", "approve_replace"]) {
    test("Administrator authentication: " + action, () => {
        submittedForm = null;

        context.startAuthentication(
            "totp", action, "test-csrf", "test-account"
        );

        const fields = Object.fromEntries(
            submittedForm.children.map(
                input => [input.name, input.value]
            )
        );

        assert.equal(fields.method, "totp");
        assert.equal(fields.action, action);
        assert.equal(fields.csrfToken, "test-csrf");
        assert.equal(fields.targetSubject, "test-account");
    });
}

for (const [method, action, token, target, expected] of [
    ["unknown", "view", "csrf", "", /Invalid authentication/],
    ["totp", "unknown", "csrf", "", /Invalid authentication/],
    ["face", "face_enroll", "csrf", "", /requires TOTP/],
    ["totp", "view", "", "", /Missing CSRF/],
    ["totp", "approve_enroll", "csrf", "", /Target account ID/]
]) {
    test("Reject invalid authentication: " + expected, () => {
        submittedForm = null;

        assert.throws(
            () => context.startAuthentication(
                method, action, token, target
            ),
            expected
        );

        assert.equal(submittedForm, null);
    });
}
