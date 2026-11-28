const cameraController = (() => {
    const cameraSection = document.getElementById("camera-section");
    const cameraTitle = cameraSection.querySelector("h2");
    const consent = document.getElementById("consent");
    const enrollmentConsent = document.getElementById("enrollment-consent");
    const enrollmentSection = document.getElementById("enrollment-consent-section");
    const preview = document.getElementById("preview");
    const canvas = document.getElementById("canvas");
    const startBtn = document.getElementById("start-camera");
    const captureBtn = document.getElementById("capture-btn");
    const cancelBtn = document.getElementById("cancel-btn");
    const status = document.getElementById("status");

    const CAMERA_TIMEOUT_MS = 60000;
    const MAX_IMAGE_BYTES = 1048576;

    let stream = null;
    let generation = 0;
    let cameraTimer = null;
    let submission = null;
    let operation = null;
    let submitCapture = null;
    let ready = false;
    let busy = false;

    function requiresEnrollmentConsent() {
        return operation === "enroll" || operation === "replace";
    }

    function hasConsent() {
        return consent.checked &&
            (!requiresEnrollmentConsent() || enrollmentConsent.checked);
    }

    function updateControls() {
        startBtn.disabled =
            !operation || busy || !!stream || cameraTimer !== null;

        captureBtn.disabled =
            !operation || busy || !stream || !ready || !hasConsent();
    }

    function stopCamera() {
        generation++;

        clearTimeout(cameraTimer);
        cameraTimer = null;

        if (submission) {
            submission.abort();
            submission = null;
        }

        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            stream = null;
        }

        preview.srcObject = null;
        ready = false;
        busy = false;

        updateControls();
    }

    function clearConsent() {
        consent.checked = false;
        enrollmentConsent.checked = false;
        updateControls();
    }

    function reset() {
        stopCamera();

        operation = null;
        submitCapture = null;

        clearConsent();

        cameraSection.hidden = true;
        enrollmentSection.hidden = true;

        status.textContent = "";
        canvas.width = 0;
        canvas.height = 0;

        updateControls();
    }

    function configure(nextOperation, handler) {
        const titles = {
            verify: "Face Verification",
            enroll: "Face Enrollment",
            replace: "Face Replacement"
        };

        if (!Object.hasOwn(titles, nextOperation) ||
            typeof handler !== "function") {
            throw new Error("Invalid camera configuration.");
        }

        reset();

        operation = nextOperation;
        submitCapture = handler;

        cameraTitle.textContent = titles[operation];
        cameraSection.hidden = false;
        enrollmentSection.hidden = !requiresEnrollmentConsent();

        status.textContent =
            "Provide consent before starting the camera.";

        updateControls();
    }

    startBtn.addEventListener("click", async () => {
        if (!operation || busy) return;

        if (!hasConsent()) {
            status.textContent =
                "Please provide the required consent first.";
            return;
        }

        stopCamera();

        if (!window.isSecureContext ||
            !navigator.mediaDevices?.getUserMedia) {
            status.textContent =
                "Camera requires a secure browser context.";
            return;
        }

        const request = generation;

        cameraTimer = setTimeout(() => {
            stopCamera();
            clearConsent();

            status.textContent =
                "Camera session expired. Please provide consent and retry.";
        }, CAMERA_TIMEOUT_MS);

        updateControls();

        try {
            const newStream =
                await navigator.mediaDevices.getUserMedia({
                    video: true,
                    audio: false
                });

            if (request !== generation ||
                !operation || !hasConsent()) {
                newStream.getTracks().forEach(track => track.stop());
                return;
            }

            stream = newStream;
            preview.srcObject = stream;

            stream.getVideoTracks().forEach(track => {
                track.addEventListener("ended", () => {
                    if (request !== generation) return;

                    stopCamera();

                    status.textContent =
                        "Camera disconnected. Please reconnect and retry.";
                });
            });

            status.textContent = "Camera is starting.";
            updateControls();

        } catch (error) {
            if (request !== generation) return;

            stopCamera();

            const messages = {
                NotAllowedError:
                    "Camera permission denied. Please allow access.",
                NotFoundError:
                    "No camera detected. Please connect your camera.",
                NotReadableError:
                    "Camera is busy or unavailable.",
                OverconstrainedError:
                    "Camera settings are not supported.",
                SecurityError:
                    "Camera access is blocked for security reasons."
            };

            status.textContent =
                messages[error.name] ||
                "Camera startup failed. Please try again.";
        }
    });

    preview.addEventListener("playing", () => {
        if (stream && hasConsent()) {
            ready = true;
            status.textContent = "Camera is ready.";
            updateControls();
        }
    });

    captureBtn.addEventListener("click", () => {
        if (!operation || busy || !stream || !ready ||
            !hasConsent() ||
            !preview.videoWidth || !preview.videoHeight) {
            stopCamera();
            status.textContent = "Camera is not ready.";
            return;
        }

        try {
            const scale = Math.min(
                1,
                640 / Math.max(
                    preview.videoWidth,
                    preview.videoHeight
                )
            );

            canvas.width =
                Math.round(preview.videoWidth * scale);

            canvas.height =
                Math.round(preview.videoHeight * scale);

            const context = canvas.getContext("2d");

            context.drawImage(
                preview, 0, 0,
                canvas.width, canvas.height
            );

            const selectedOperation = operation;
            const handler = submitCapture;

            stopCamera();

            const request = generation;
            const controller = new AbortController();

            submission = controller;
            busy = true;

            updateControls();

            status.textContent = "Preparing image...";

            canvas.toBlob(async blob => {
                if (request !== generation ||
                    !hasConsent()) return;

                try {
                    if (!blob ||
                        blob.type !== "image/jpeg" ||
                        blob.size === 0) {
                        status.textContent =
                            "Image capture failed.";
                        return;
                    }

                    if (blob.size > MAX_IMAGE_BYTES) {
                        status.textContent =
                            "Image is too large. Please retry.";
                        return;
                    }

                    status.textContent =
                        "Submitting image securely...";

                    const message = await handler({
                        operation: selectedOperation,
                        image: blob,
                        enrollmentConsent:
                            enrollmentConsent.checked,
                        signal: controller.signal
                    });

                    if (request === generation) {
                        status.textContent =
                            message ||
                            "Request completed. Check the result.";
                    }

                } catch {
                    if (request === generation) {
                        status.textContent =
                            "Request failed. Check authentication status.";
                    }

                } finally {
                    if (request === generation) {
                        submission = null;
                        busy = false;
                        clearConsent();
                        updateControls();
                    }
                }

            }, "image/jpeg", 0.85);

        } catch {
            stopCamera();
            clearConsent();

            status.textContent =
                "Capture failed. Please retry.";

        } finally {
            canvas.width = 0;
            canvas.height = 0;
        }
    });

    cancelBtn.addEventListener("click", () => {
        stopCamera();
        clearConsent();

        status.textContent = "Camera stopped.";
    });

    function consentChanged() {
        if (!hasConsent()) {
            stopCamera();
            status.textContent = "Required consent withdrawn.";
        }

        updateControls();
    }

    consent.addEventListener("change", consentChanged);
    enrollmentConsent.addEventListener("change", consentChanged);

    window.addEventListener("pagehide", reset);

    reset();

    return {
        configure,
        reset
    };
})();
