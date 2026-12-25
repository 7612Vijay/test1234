const configuredApiUrl = (window.CLOUDLINE_CONFIG?.apiUrl || import.meta.env.VITEAPIURL || "").trim().replace(/\/+$/, "");
const API_URL = configuredApiUrl
  ? configuredApiUrl.endsWith("/upload_gcs")
    ? configuredApiUrl
    : `${configuredApiUrl}/upload_gcs`
  : "";
const API_KEY = (window.CLOUDLINE_CONFIG?.apiKey || import.meta.env.VITE_API_KEY || "").trim();

const form = document.querySelector("#upload-form");
const fileInput = document.querySelector("#file-input");
const destinationInput = document.querySelector("#destination-input");
const dropzone = document.querySelector("#dropzone");
const selectedFilePanel = document.querySelector("#selected-file");
const fileNameLabel = document.querySelector("#file-name");
const fileSizeLabel = document.querySelector("#file-size");
const fileHint = document.querySelector("#file-hint");
const transferPanel = document.querySelector("#transfer-panel");
const transferState = document.querySelector("#transfer-state");
const transferDetail = document.querySelector("#transfer-detail");
const transferPercent = document.querySelector("#transfer-percent");
const progressTrack = document.querySelector("#progress-track");
const progressFill = document.querySelector("#progress-fill");
const cancelButton = document.querySelector("#cancel-button");
const resultBox = document.querySelector("#result-box");
const submitButton = document.querySelector("#submit-button");
const submitLabel = document.querySelector("#submit-label");

let activeRequest = null;

function formatBytes(bytes) {
  if (bytes === 0) return "0 Bytes";
  const units = ["Bytes", "KB", "MB", "GB", "TB"];
  const unitIndex = Math.floor(Math.log(bytes) / Math.log(1024));
  const value = bytes / (1024 ** unitIndex);
  const precision = unitIndex === 0 ? 0 : 2;
  return `${value.toFixed(precision)} ${units[unitIndex]}`;
}

function setSelectedFile(file) {
  if (!file) return;
  const transferInProgress = activeRequest !== null;
  if (transferInProgress) return;

  const dataTransfer = new DataTransfer();
  dataTransfer.items.add(file);
  fileInput.files = dataTransfer.files;

  fileNameLabel.textContent = file.name;
  fileSizeLabel.textContent = formatBytes(file.size);
  selectedFilePanel.hidden = false;
  fileHint.textContent = "File selected and ready to upload";
  destinationInput.value = file.name;
  resultBox.hidden = true;
  transferPanel.hidden = true;
}

function resetProgress() {
  progressFill.style.width = "0%";
  progressTrack.setAttribute("aria-valuenow", "0");
  transferPercent.textContent = "0%";
}

function setBusy(isBusy) {
  submitButton.disabled = isBusy;
  fileInput.disabled = isBusy;
  destinationInput.disabled = isBusy;
  document.querySelector("#remove-file").disabled = isBusy;
  submitLabel.textContent = isBusy ? "Uploading…" : "Upload to GCS";
  cancelButton.hidden = !isBusy;
}

function showResult(message, isError) {
  resultBox.textContent = message;
  resultBox.classList.toggle("error", isError);
  resultBox.hidden = false;
}

function responseMessage(xhr) {
  const response = xhr.responseText;
  let message = "";
  if (response) {
    try {
      const body = JSON.parse(response);
      if (typeof body.detail === "string") message = body.detail;
      if (Array.isArray(body.detail)) {
        message = body.detail.map((item) => item.msg || JSON.stringify(item)).join("; ");
      }
      if (!message) message = JSON.stringify(body);
    } catch {
      message = response;
    }
  }

  if (xhr.status === 401) {
    return `Authentication failed (HTTP 401): ${message || "The API rejected this X-API-Key. Check the key and try again."}`;
  }
  if (xhr.status === 403) {
    if (/invalid api key/i.test(message)) {
      return "Invalid API key (HTTP 403). Check that the key is correct and active, then try again.";
    }
    return `Access denied (HTTP 403): ${message || "The API refused this request. Verify the API key and its permissions."}`;
  }
  return message || `Request failed with HTTP ${xhr.status}.`;
}

fileInput.addEventListener("change", () => {
  setSelectedFile(fileInput.files[0]);
});

document.querySelector("#remove-file").addEventListener("click", () => {
  if (activeRequest) return;
  fileInput.value = "";
  selectedFilePanel.hidden = true;
  fileHint.textContent = "Any file type · Large files supported";
  destinationInput.value = "";
  transferPanel.hidden = true;
  resultBox.hidden = true;
});

dropzone.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    fileInput.click();
  }
});

dropzone.addEventListener("dragover", (event) => {
  event.preventDefault();
  if (!activeRequest) dropzone.classList.add("drag-over");
});

dropzone.addEventListener("dragleave", () => {
  dropzone.classList.remove("drag-over");
});

dropzone.addEventListener("drop", (event) => {
  event.preventDefault();
  dropzone.classList.remove("drag-over");
  if (!activeRequest && event.dataTransfer.files.length) {
    setSelectedFile(event.dataTransfer.files[0]);
  }
});

cancelButton.addEventListener("click", () => {
  if (activeRequest) activeRequest.abort();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const file = fileInput.files[0];
  const destination = destinationInput.value.trim();

  if (!file || !destination || activeRequest) return;

  if (!API_URL || !API_KEY) {
    transferPanel.hidden = false;
    transferState.textContent = "API not configured";
    transferDetail.textContent = "Set the API URL and API key in the environment.";
    showResult(
      `Missing ${!API_URL ? "VITEAPIURL" : "VITE_API_KEY"}. Configure it in the environment and restart or redeploy the app.`,
      true,
    );
    return;
  }

  resultBox.hidden = true;
  transferPanel.hidden = false;
  transferState.textContent = "Uploading file";
  transferDetail.textContent = `Preparing ${formatBytes(file.size)} transfer…`;
  resetProgress();
  setBusy(true);

  const body = new FormData();
  body.append("file", file, file.name);
  body.append("destination_blob_name", destination);

  const request = new XMLHttpRequest();
  activeRequest = request;
  request.open("POST", API_URL);
  request.setRequestHeader("X-API-Key", API_KEY);
  request.timeout = 0;

  request.upload.addEventListener("progress", (progressEvent) => {
    if (!progressEvent.lengthComputable) {
      transferDetail.textContent = `${formatBytes(progressEvent.loaded)} sent`;
      return;
    }
    const percent = Math.min(100, Math.round((progressEvent.loaded / progressEvent.total) * 100));
    progressFill.style.width = `${percent}%`;
    progressTrack.setAttribute("aria-valuenow", String(percent));
    transferPercent.textContent = `${percent}%`;
    transferDetail.textContent = `${formatBytes(progressEvent.loaded)} of ${formatBytes(progressEvent.total)} sent`;
  });

  request.addEventListener("load", () => {
    if (request.status >= 200 && request.status < 300) {
      progressFill.style.width = "100%";
      progressTrack.setAttribute("aria-valuenow", "100");
      transferPercent.textContent = "100%";
      transferState.textContent = "Upload complete";
      transferDetail.textContent = file.name;
      let responseText = request.responseText;
      try {
        responseText = JSON.stringify(JSON.parse(request.responseText), null, 2);
      } catch {
        // Keep a successful plain-text response as-is.
      }
      showResult(responseText || "The file was uploaded successfully.", false);
    } else {
      transferState.textContent = "Upload failed";
      transferDetail.textContent = file.name;
      showResult(responseMessage(request), true);
    }
  });

  request.addEventListener("error", () => {
    transferState.textContent = "Connection error";
    transferDetail.textContent = "The API could not be reached. Check the connection and API CORS settings.";
    showResult("The API could not be reached. HTTPS pages cannot send uploads to an HTTP API; use an HTTPS API URL and allow this app's origin through CORS.", true);
  });

  request.addEventListener("abort", () => {
    transferState.textContent = "Upload cancelled";
    transferDetail.textContent = "The request was stopped. A partial upload may still need cleanup on the server.";
    showResult("The browser stopped sending the request. The API does not guarantee cleanup of a partially received file.", true);
  });

  request.addEventListener("loadend", () => {
    activeRequest = null;
    setBusy(false);
  });

  request.send(body);
});
