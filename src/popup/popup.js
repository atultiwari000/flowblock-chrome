let state = null;
let activeHost = "";

document.addEventListener("DOMContentLoaded", async () => {
  activeHost = await getActiveHost();
  await loadState();
  bindEvents();
});

async function loadState() {
  state = await chrome.runtime.sendMessage({ type: "GET_STATE" });
  render();
}

function bindEvents() {
  document.getElementById("enabled").addEventListener("change", (event) => {
    saveSettings({ enabled: event.target.checked });
  });

  document.getElementById("siteEnabled").addEventListener("change", (event) => {
    const disabledSites = new Set(state.settings.disabledSites ?? []);
    if (activeHost) {
      if (event.target.checked) {
        disabledSites.delete(activeHost);
      } else {
        disabledSites.add(activeHost);
      }
      saveSettings({ disabledSites: Array.from(disabledSites) });
    }
  });

  document.querySelectorAll('[name="breakType"]').forEach((input) => {
    input.addEventListener("change", () => {
      const enabledBreaks = Array.from(document.querySelectorAll('[name="breakType"]:checked')).map(
        (item) => item.value
      );
      saveSettings({ enabledBreaks });
    });
  });

  document.getElementById("minimumTaskDuration").addEventListener("change", (event) => {
    saveSettings({ minimumTaskDuration: Number(event.target.value) });
  });

  document.getElementById("openOptions").addEventListener("click", () => {
    chrome.runtime.openOptionsPage();
  });
}

function render() {
  if (!state?.ok) return;

  const settings = state.settings;
  document.getElementById("enabled").checked = Boolean(settings.enabled);
  document.getElementById("minimumTaskDuration").value = String(settings.minimumTaskDuration);

  const siteKnown = Boolean(activeHost);
  document.getElementById("siteHost").textContent = siteKnown ? activeHost : "No web page active";
  document.getElementById("siteEnabled").disabled = !siteKnown;
  document.getElementById("siteEnabled").checked = siteKnown && !settings.disabledSites.includes(activeHost);

  document.querySelectorAll('[name="breakType"]').forEach((input) => {
    input.checked = settings.enabledBreaks.includes(input.value);
  });

  document.getElementById("activeTime").textContent = formatMinutes(state.stats.browserActiveSeconds);
  document.getElementById("breaksTaken").textContent = state.stats.breaksCompleted;
  document.getElementById("breaksSkipped").textContent = state.stats.breaksSkipped;
  document.getElementById("nextEyes").textContent = formatClock(state.nextReminders.eyes);
  document.getElementById("nextBreathe").textContent = formatClock(state.nextReminders.breathe);
  document.getElementById("nextMovement").textContent = formatClock(state.nextReminders.movement);
  document.getElementById("nextWater").textContent = formatClock(state.nextReminders.water);
}

async function saveSettings(settings) {
  const response = await chrome.runtime.sendMessage({ type: "SAVE_SETTINGS", settings });
  if (response.ok) {
    state.settings = response.settings;
    render();
    flashStatus("Saved");
  } else {
    flashStatus("Could not save");
  }
}

async function getActiveHost() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    return new URL(tab?.url ?? "").hostname;
  } catch {
    return "";
  }
}

function formatMinutes(seconds) {
  if (!seconds) return "0m";
  return `${Math.round(seconds / 60)}m`;
}

function formatClock(seconds) {
  if (seconds <= 0) return "due";
  return `${Math.ceil(seconds / 60)}m`;
}

function flashStatus(text) {
  const status = document.getElementById("status");
  status.textContent = text;
  window.setTimeout(() => {
    status.textContent = "";
  }, 1400);
}
