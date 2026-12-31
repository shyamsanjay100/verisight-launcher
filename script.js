const CONFIG = {
    backendUrl: "https://verisight-ai-production-f6227457.up.railway.app",
    healthEndpoint: "/health",

    checkInterval: 10000,
    requestTimeout: 15000,
    maximumWaitTime: 180000
};

const elements = {
    progressBar: document.getElementById("progressBar"),
    statusMessage: document.getElementById("statusMessage"),
    statusDetail: document.getElementById("statusDetail"),
    connectionState: document.getElementById("connectionState"),
    connectionIndicator: document.getElementById("connectionIndicator"),
    retryContainer: document.getElementById("retryContainer"),
    retryButton: document.getElementById("retryButton")
};

let startTime;
let timer = null;
let isChecking = false;

const messages = [
    "Waking up secure detection server...",
    "Establishing secure connection...",
    "Initializing AI detection services...",
    "Preparing the analysis environment...",
    "Almost ready..."
];

function updateProgress() {
    const elapsed = Date.now() - startTime;

    const progress = Math.min(
        90,
        10 + (elapsed / CONFIG.maximumWaitTime) * 80
    );

    elements.progressBar.style.width = `${progress}%`;

    const messageIndex = Math.min(
        Math.floor(elapsed / 12000),
        messages.length - 1
    );

    elements.statusMessage.textContent = messages[messageIndex];

    elements.statusDetail.textContent =
        "Please wait while we establish a connection.";
}

function setConnectionState(state) {
    elements.connectionState.textContent = state;

    if (state === "CONNECTING") {
        elements.connectionIndicator.style.color = "#65d8ff";
    }

    if (state === "READY") {
        elements.connectionIndicator.style.color = "#65e6a5";
    }

    if (state === "RETRY") {
        elements.connectionIndicator.style.color = "#ffbd69";
    }
}

async function checkServer() {
    const controller = new AbortController();

    const timeout = setTimeout(
        () => controller.abort(),
        CONFIG.requestTimeout
    );

    try {
        const response = await fetch(
            `${CONFIG.backendUrl}${CONFIG.healthEndpoint}`,
            {
                method: "GET",
                cache: "no-store",
                signal: controller.signal
            }
        );

        if (!response.ok) {
            throw new Error("Server is not ready");
        }

        const data = await response.json();

        if (data.status !== "ready") {
            throw new Error("Detection service is initializing");
        }

        return true;

    } finally {
        clearTimeout(timeout);
    }
}

function redirectToWebsite() {
    elements.progressBar.style.width = "100%";

    setConnectionState("READY");

    elements.statusMessage.textContent =
        "VeriSight AI is ready!";

    elements.statusDetail.textContent =
        "Redirecting you to the detection platform...";

    setTimeout(() => {
        window.location.replace(CONFIG.backendUrl);
    }, 1200);
}

function showRetry() {
    isChecking = false;

    clearInterval(timer);

    setConnectionState("RETRY");

    elements.statusMessage.textContent =
        "Connection is taking longer than expected.";

    elements.statusDetail.textContent =
        "The server may still be starting. You can retry.";

    elements.retryContainer.hidden = false;
}

async function startConnection() {
    if (isChecking) return;

    isChecking = true;

    clearInterval(timer);

    elements.retryContainer.hidden = true;

    startTime = Date.now();

    elements.progressBar.style.width = "10%";

    setConnectionState("CONNECTING");

    elements.statusMessage.textContent =
        "Waking up secure detection server...";

    elements.statusDetail.textContent =
        "This may take a few moments.";

    timer = setInterval(updateProgress, 1000);

    while (Date.now() - startTime < CONFIG.maximumWaitTime) {

        try {
            const ready = await checkServer();

            if (ready) {
                clearInterval(timer);
                isChecking = false;
                redirectToWebsite();
                return;
            }

        } catch (error) {
            console.log("Waiting for server:", error.message);
        }

        await new Promise(resolve =>
            setTimeout(resolve, CONFIG.checkInterval)
        );
    }

    showRetry();
}

elements.retryButton.addEventListener("click", () => {
    startConnection();
});

startConnection();
