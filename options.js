(() => {
  // src/options.js
  document.addEventListener("DOMContentLoaded", () => {
    const apiKeyInput = document.getElementById("api-key");
    const saveButton = document.getElementById("save");
    const statusDiv = document.getElementById("status");
    chrome.storage.local.get("apiKey", (data) => {
      if (data.apiKey) {
        apiKeyInput.value = data.apiKey;
      }
    });
    saveButton.addEventListener("click", () => {
      const apiKey = apiKeyInput.value;
      chrome.storage.local.set({ apiKey }, () => {
        statusDiv.textContent = "API key saved.";
        setTimeout(() => {
          statusDiv.textContent = "";
        }, 2e3);
      });
    });
  });
})();
