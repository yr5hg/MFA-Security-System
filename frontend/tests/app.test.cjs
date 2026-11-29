const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const source = fs.readFileSync(
    path.join(__dirname, "../js/app.js"), "utf8"
);

const html = fs.readFileSync(
    path.join(__dirname, "../index.html"), "utf8"
);

const settle = () => new Promise(resolve => setImmediate(resolve));

async function setup(initialState, options = {}) {
    const windowEvents = {};
    let state = initialState;
    let camera = null;
    const requests = [];

    const elements = Object.fromEntries(
        [...html.matchAll(/id="([^"]+)"/g)].map(match => [
            match[1],
            {
                disabled: false,
                hidden: false,
                checked: false,
                value: "",
                textContent: "",
                listeners: {},
                addEventListener(event, handler) {
                    this.listeners[event] = handler;
                }
            }
        ])
    );

    const response = data => ({
        ok: true,
        status: 200,
        json: async () => data
    });

    const context = vm.createContext({
        document: {
            getElementById: id => elements[id]
        },
        window: {
            addEventListener(event, handler) {
                windowEvents[event] = handler;
            }
        },
        cameraController: {
            reset() {
                camera = null;
            },
            configure(operation, handler) {
                camera = { operation, handler };
            }
        },
        getCurrentAttempt: async () => {
            if (options.waitStatus) await options.waitStatus;
            if (!state) throw new Error("Offline");
            return response(state);
        },
        getGateErrorMessage: () => "Request rejected.",
        sendGateJson: async (endpoint, body, csrfToken) => {
            requests.push({ endpoint, body, csrfToken });
            if (options.waitOperation) await options.waitOperation;

            const outcomes = {
                "/factor/approvals": "approval_created",
                "/face/withdraw": "face_withdrawn",
                "/operations/execute": "executed",
                "/attempts/cancel": "cancelled",
                "/logout": "logged_out"
            };

            state = { status: "idle", csrfToken: "new-csrf" };

            return response({
                status: outcomes[endpoint],
                action: "view",
                content: "Protected resource"
            });
        },
        startAuthentication() {}
    });

    vm.runInContext(source, context);
    await settle();

    return {
        elements,
        requests,
        hide() { windowEvents.pagehide(); },
        get camera() {
            return camera;
        },
        async click(id) {
            assert.equal(elements[id].disabled, false);
            elements[id].listeners.click();
            await settle();
        }
    };
}

const csrfToken = "test-csrf";

test("Idle session cannot execute protected operations", async () => {
    const ui = await setup({ status: "idle", csrfToken });

    assert.equal(ui.elements["execute-btn"].disabled, true);
    assert.equal(ui.elements["totp-btn"].disabled, false);
    assert.equal(ui.camera, null);
});

test("Pending face authentication enables camera", async () => {
    const ui = await setup({
        status: "pending_face",
        method: "face",
        action: "view",
        csrfToken,
        captureChallenge: "challenge"
    });

    assert.equal(ui.camera.operation, "verify");
    assert.equal(ui.elements["execute-btn"].disabled, true);
});

test("Missing challenge prevents camera access", async () => {
    const ui = await setup({
        status: "pending_face",
        method: "face",
        action: "view",
        csrfToken
    });

    assert.equal(ui.camera, null);
});

for (const [action, operation] of [
    ["face_enroll", "enroll"],
    ["face_replace", "replace"]
]) {
    test("Dedicated authentication: " + action, async () => {
        const ui = await setup({
            status: "totp_verified",
            method: "totp",
            action,
            csrfToken,
            captureChallenge: "challenge"
        });

        assert.equal(ui.camera.operation, operation);
        assert.equal(ui.elements["execute-btn"].disabled, true);
    });
}

test("Administrator approval requires identity confirmation", async () => {
    const ui = await setup({
        status: "totp_verified",
        method: "totp",
        action: "approve_enroll",
        csrfToken
    });

    assert.equal(ui.elements["approve-btn"].disabled, true);

    ui.elements["target-subject"].value = "test-account";
    ui.elements["identity-checked"].checked = true;
    ui.elements["identity-checked"].listeners.change();

    await ui.click("approve-btn");

    assert.equal(ui.requests[0].endpoint, "/factor/approvals");
    assert.equal(ui.requests[0].body.identityChecked, true);
    assert.equal(ui.requests[0].body.targetSubject, "test-account");
});

test("Withdrawal requires explicit confirmation", async () => {
    const ui = await setup({
        status: "totp_verified",
        method: "totp",
        action: "face_withdraw",
        csrfToken
    });

    assert.equal(ui.elements["withdraw-btn"].disabled, true);

    ui.elements["withdraw-confirmed"].checked = true;
    ui.elements["withdraw-confirmed"].listeners.change();

    await ui.click("withdraw-btn");

    assert.equal(ui.requests[0].endpoint, "/face/withdraw");
    assert.equal(ui.requests[0].body.confirmWithdrawal, true);
});

test("Completed authentication permits protected operation", async () => {
    const ui = await setup({
        status: "totp_verified",
        method: "totp",
        action: "view",
        csrfToken
    });

    await ui.click("execute-btn");

    assert.equal(ui.requests[0].endpoint, "/operations/execute");
    assert.equal(ui.requests[0].csrfToken, csrfToken);
    assert.equal(
        ui.elements["operation-result"].textContent,
        "Protected resource"
    );
    assert.equal(ui.elements["execute-btn"].disabled, true);
});

for (const [button, endpoint] of [
    ["cancel-attempt-btn", "/attempts/cancel"],
    ["logout-btn", "/logout"]
]) {
    test("Session control: " + endpoint, async () => {
        const ui = await setup({
            status: "totp_verified",
            method: "totp",
            action: "view",
            csrfToken
        });

        await ui.click(button);

        assert.equal(ui.requests[0].endpoint, endpoint);
        assert.equal(ui.elements["execute-btn"].disabled, true);
    });
}

test("Unavailable backend keeps protected controls disabled", async () => {
    const ui = await setup(null);

    assert.equal(ui.elements["totp-btn"].disabled, true);
    assert.equal(ui.elements["execute-btn"].disabled, true);
    assert.equal(ui.elements["approve-btn"].disabled, true);
    assert.equal(ui.camera, null);
});

test("Late status response ignored after page exit", async () => {
    let release;
    const pending = new Promise(resolve => {
        release = resolve;
    });

    const ui = await setup({
        status: "totp_verified",
        method: "totp",
        action: "view",
        csrfToken
    }, { waitStatus: pending });

    ui.hide();
    release();
    await settle();

    assert.equal(ui.elements["execute-btn"].disabled, true);
    assert.equal(ui.elements["session-status"].textContent, "");
    assert.equal(ui.camera, null);
});

test("Late protected result ignored after page exit", async () => {
    let release;
    const pending = new Promise(resolve => {
        release = resolve;
    });

    const ui = await setup({
        status: "totp_verified",
        method: "totp",
        action: "view",
        csrfToken
    }, { waitOperation: pending });

    ui.elements["execute-btn"].listeners.click();

    ui.hide();
    release();
    await settle();

    assert.equal(ui.elements["operation-result"].textContent, "");
    assert.equal(ui.elements["execute-btn"].disabled, true);
});
