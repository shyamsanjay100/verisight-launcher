const RAILWAY_URL = "https://" + "verisight-ai-production-f6227457.up.railway.app";

const connectionIndicator = document.getElementById("connectionIndicator");
const connectionState = document.getElementById("connectionState");
const progressBar = document.getElementById("progressBar");
const statusMessage = document.getElementById("statusMessage");
const statusDetail = document.getElementById("statusDetail");
const retryContainer = document.getElementById("retryContainer");
const retryButton = document.getElementById("retryButton");

let attempts = 0;
const MAX_ATTEMPTS = 12;
let pollTimer = null;

function updateProgress(percent) {
  if (progressBar) {
    progressBar.style.width = `${Math.min(percent, 100)}%`;
  }
}

function redirectToApp() {
  updateProgress(100);
  connectionState.textContent = "ONLINE";
  if (connectionIndicator) connectionIndicator.classList.add("connected");
  statusMessage.textContent = "Detection Engine Ready!";
  statusDetail.textContent = "Redirecting to VeriSight AI...";

  setTimeout(() => {
    window.location.replace(RAILWAY_URL);
  }, 600);
}

function checkServer() {
  attempts++;
  updateProgress(20 + attempts * 7);

  if (attempts === 2) {
    statusMessage.textContent = "Loading EfficientNet-B0 AI model...";
    statusDetail.textContent = "Initializing face-crop detection pipeline.";
  }

  const startTime = Date.now();
  const ping = new Image();

  // When Railway responds (even with 404 for a fake image path, it proves Flask is awake!)
  const handleWake = () => {
    const elapsed = Date.now() - startTime;
    // If server responded quickly (< 3500ms), Flask is warm and ready
    if (elapsed < 3500 || attempts >= 2) {
      redirectToApp();
    } else {
      pollTimer = setTimeout(checkServer, 3000);
    }
  };

  ping.onload = handleWake;
  ping.onerror = () => {
    const elapsed = Date.now() - startTime;
    // A fast 404 from Flask (< 2500ms) means the server IS awake and serving routes!
    if (elapsed < 2500 && attempts >= 2) {
      redirectToApp();
      return;
    }

    if (attempts >= MAX_ATTEMPTS) {
      connectionState.textContent = "TIMEOUT";
      statusMessage.textContent = "Server wake-up timed out.";
      statusDetail.textContent = "Click retry below to reconnect.";
      if (retryContainer) retryContainer.hidden = false;
      return;
    }

    pollTimer = setTimeout(checkServer, 4000);
  };

  // Cache-busted ping to Railway
  ping.src = `${RAILWAY_URL}/favicon.ico?ping=${Date.now()}`;
}

if (retryButton) {
  retryButton.addEventListener("click", () => {
    clearTimeout(pollTimer);
    attempts = 0;
    if (retryContainer) retryContainer.hidden = true;
    connectionState.textContent = "CONNECTING";
    statusMessage.textContent = "Waking up secure detection server...";
    statusDetail.textContent = "This may take a few moments.";
    updateProgress(10);
    checkServer();
  });
}

updateProgress(10);
checkServer();
