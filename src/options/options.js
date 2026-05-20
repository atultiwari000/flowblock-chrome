let state = null;

document.addEventListener("DOMContentLoaded", async () => {
  await loadState();
  bindEvents();
});

async function loadState() {
  state = await chrome.runtime.sendMessage({ type: "GET_STATE" });
  render();
}

function bindEvents() {
  document.getElementById("save").addEventListener("click", saveFromForm);

  document.getElementById("testNotification").addEventListener("click", async () => {
    const response = await chrome.runtime.sendMessage({ type: "TEST_NOTIFICATION" });
    flashStatus(response.ok ? "Notification sent" : "Could not notify");
  });

  document.getElementById("export").addEventListener("click", async () => {
    const response = await chrome.runtime.sendMessage({ type: "EXPORT_STATS" });
    if (response.ok) {
      downloadCsv(response.csv);
      flashStatus("Exported");
    }
  });

  document.getElementById("reset").addEventListener("click", async () => {
    const response = await chrome.runtime.sendMessage({ type: "RESET_STATS" });
    if (response.ok) {
      await loadState();
      flashStatus("Stats reset");
    }
  });
}

function render() {
  const settings = state.settings;

  document.getElementById("enabled").checked = settings.enabled;
  document.getElementById("browserReminders").checked = settings.browserReminders;
  document.getElementById("mediaReminders").checked = settings.mediaReminders;
  document.getElementById("minimumTaskDuration").value = String(settings.minimumTaskDuration);
  document.getElementById("breakCooldownMinutes").value = String(settings.breakCooldownMinutes);
  document.getElementById("toastPosition").value = settings.toastPosition;
  document.getElementById("quietHoursEnabled").checked = settings.quietHoursEnabled;
  document.getElementById("quietHoursStart").value = settings.quietHoursStart;
  document.getElementById("quietHoursEnd").value = settings.quietHoursEnd;
  document.getElementById("disabledSites").value = settings.disabledSites.join("\n");
  document.getElementById("desktopNotifications").checked = settings.desktopNotifications;
  document.getElementById("waterNotifications").checked = settings.waterNotifications;

  document.querySelectorAll('[name="breakType"]').forEach((input) => {
    input.checked = settings.enabledBreaks.includes(input.value);
  });

  document.getElementById("statsSummary").textContent =
    `Today: ${formatMinutes(state.stats.browserActiveSeconds)} browser active, ` +
    `${formatMinutes(state.stats.detectedSeconds)} AI idle, ` +
    `${state.stats.sessionsDetected} sessions, ` +
    `${state.stats.breaksCompleted} completed, ` +
    `${state.stats.breaksSkipped} skipped.`;
  document.getElementById("clockSummary").textContent =
    `Next reminders: eyes ${formatClock(state.nextReminders.eyes)}, ` +
    `breathe ${formatClock(state.nextReminders.breathe)}, ` +
    `move ${formatClock(state.nextReminders.movement)}, ` +
    `water ${formatClock(state.nextReminders.water)}.`;
}

async function saveFromForm() {
  const enabledBreaks = Array.from(document.querySelectorAll('[name="breakType"]:checked')).map(
    (input) => input.value
  );

  const disabledSites = document
    .getElementById("disabledSites")
    .value.split(/\s+/)
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);

  const settings = {
    enabled: document.getElementById("enabled").checked,
    browserReminders: document.getElementById("browserReminders").checked,
    mediaReminders: document.getElementById("mediaReminders").checked,
    minimumTaskDuration: Number(document.getElementById("minimumTaskDuration").value),
    breakCooldownMinutes: Number(document.getElementById("breakCooldownMinutes").value),
    toastPosition: document.getElementById("toastPosition").value,
    quietHoursEnabled: document.getElementById("quietHoursEnabled").checked,
    quietHoursStart: document.getElementById("quietHoursStart").value,
    quietHoursEnd: document.getElementById("quietHoursEnd").value,
    disabledSites,
    desktopNotifications: document.getElementById("desktopNotifications").checked,
    waterNotifications: document.getElementById("waterNotifications").checked,
    enabledBreaks: enabledBreaks.length ? enabledBreaks : ["eyes"],
  };

  const response = await chrome.runtime.sendMessage({ type: "SAVE_SETTINGS", settings });
  if (response.ok) {
    state.settings = response.settings;
    render();
    flashStatus("Saved");
  } else {
    flashStatus("Could not save");
  }
}

function downloadCsv(csv) {
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `flowblock-stats-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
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
  }, 1600);
}
