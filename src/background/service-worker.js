import {
  BREAKS,
  DEFAULT_CLOCKS,
  DEFAULT_SETTINGS,
  DEFAULT_STATS,
  WATER_THRESHOLD_SECONDS,
  todayKey,
} from "../shared/defaults";

const LOCAL_KEYS = {
  clocks: "flowblock:clocks",
  clockUpdatedAt: "flowblock:clockUpdatedAt",
  stats: "flowblock:stats",
  sessions: "flowblock:sessions",
  cooldownUntil: "flowblock:cooldownUntil",
  debugEvents: "flowblock:debugEvents",
};

const SETTINGS_KEY = "flowblock:settings";
const HEALTH_ALARM = "flowblock:healthTick";
const MAX_DEBUG_EVENTS = 100;
const ACTIVITY_STALE_MS = 2 * 60 * 1000;
const NOTIFICATION_PREFIX = "flowblock-break:";

const activityStates = {};

chrome.runtime.onInstalled.addListener(() => {
  initialize();
});

chrome.runtime.onStartup.addListener(() => {
  initialize();
});

chrome.alarms.create(HEALTH_ALARM, { periodInMinutes: 1 });

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === HEALTH_ALARM) {
    tickHealthClocks();
  }
});

chrome.notifications.onClicked.addListener((notificationId) => {
  if (!notificationId.startsWith(NOTIFICATION_PREFIX)) return;

  const tabId = Number(notificationId.split(":")[1]);
  if (Number.isFinite(tabId)) {
    chrome.tabs.update(tabId, { active: true });
  }
  chrome.notifications.clear(notificationId);
});

chrome.notifications.onClosed.addListener((notificationId) => {
  const breakId = getBreakIdFromNotification(notificationId);
  if (breakId) {
    resetReminderClock(breakId);
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleMessage(message, sender)
    .then((response) => sendResponse(response ?? { ok: true }))
    .catch((error) => {
      console.error("[FlowBlock]", error);
      sendResponse({ ok: false, error: error.message });
    });

  return true;
});

async function initialize() {
  const settings = await getSettings();
  await chrome.storage.sync.set({ [SETTINGS_KEY]: settings });

  const local = await chrome.storage.local.get([
    LOCAL_KEYS.clocks,
    LOCAL_KEYS.clockUpdatedAt,
    LOCAL_KEYS.stats,
    LOCAL_KEYS.sessions,
    LOCAL_KEYS.cooldownUntil,
  ]);

  const now = Date.now();
  await chrome.storage.local.set({
    [LOCAL_KEYS.clocks]: { ...DEFAULT_CLOCKS, ...(local[LOCAL_KEYS.clocks] ?? {}) },
    [LOCAL_KEYS.clockUpdatedAt]: local[LOCAL_KEYS.clockUpdatedAt] ?? now,
    [LOCAL_KEYS.stats]: normalizeStats(local[LOCAL_KEYS.stats]),
    [LOCAL_KEYS.sessions]: local[LOCAL_KEYS.sessions] ?? {},
    [LOCAL_KEYS.cooldownUntil]: local[LOCAL_KEYS.cooldownUntil] ?? 0,
  });
}

async function handleMessage(message, sender) {
  switch (message?.type) {
    case "GET_STATE":
      return getPublicState(sender);
    case "SAVE_SETTINGS":
      return saveSettings(message.settings);
    case "RESET_STATS":
      return resetStats();
    case "EXPORT_STATS":
      return exportStats();
    case "TEST_NOTIFICATION":
      return testNotification();
    case "ACTIVITY_STATE":
      return recordActivityState(message, sender);
    case "AI_STARTED":
      return startSession(message, sender);
    case "AI_STOPPED":
      return stopSession(message, sender);
    case "PAGE_VISIBILITY":
      return updateSessionVisibility(message, sender);
    case "REMINDER_DISMISSED":
      return dismissReminder(message.breakId);
    case "BREAK_COMPLETED":
      return recordBreakResult(message.breakId, "completed");
    case "BREAK_SKIPPED":
      return recordBreakResult(message.breakId, "skipped");
    default:
      return { ok: true };
  }
}

async function getSettings() {
  const stored = await chrome.storage.sync.get(SETTINGS_KEY);
  return {
    ...DEFAULT_SETTINGS,
    ...(stored[SETTINGS_KEY] ?? {}),
  };
}

async function saveSettings(partialSettings) {
  const settings = {
    ...(await getSettings()),
    ...(partialSettings ?? {}),
  };

  settings.minimumTaskDuration = Number(settings.minimumTaskDuration) || DEFAULT_SETTINGS.minimumTaskDuration;
  settings.breakCooldownMinutes = Number(settings.breakCooldownMinutes) || DEFAULT_SETTINGS.breakCooldownMinutes;
  settings.enabledBreaks = Array.isArray(settings.enabledBreaks)
    ? settings.enabledBreaks.filter((id) => BREAKS[id])
    : DEFAULT_SETTINGS.enabledBreaks;
  settings.disabledSites = Array.isArray(settings.disabledSites) ? settings.disabledSites : [];
  settings.browserReminders = settings.browserReminders !== false;
  settings.mediaReminders = settings.mediaReminders !== false;
  settings.desktopNotifications = settings.desktopNotifications !== false;
  settings.waterNotifications = settings.waterNotifications !== false;

  await chrome.storage.sync.set({ [SETTINGS_KEY]: settings });
  return { ok: true, settings };
}

async function getPublicState(sender) {
  await tickHealthClocks();

  const [settings, local] = await Promise.all([
    getSettings(),
    chrome.storage.local.get([LOCAL_KEYS.clocks, LOCAL_KEYS.stats, LOCAL_KEYS.cooldownUntil]),
  ]);
  const clocks = { ...DEFAULT_CLOCKS, ...(local[LOCAL_KEYS.clocks] ?? {}) };

  return {
    ok: true,
    settings,
    clocks,
    nextReminders: getNextReminderSummaries(clocks),
    stats: normalizeStats(local[LOCAL_KEYS.stats]),
    cooldownUntil: local[LOCAL_KEYS.cooldownUntil] ?? 0,
    siteHost: getHost(sender?.url),
  };
}

async function resetStats() {
  const stats = { ...DEFAULT_STATS, date: todayKey() };
  await chrome.storage.local.set({
    [LOCAL_KEYS.stats]: stats,
    [LOCAL_KEYS.clocks]: { ...DEFAULT_CLOCKS },
    [LOCAL_KEYS.clockUpdatedAt]: Date.now(),
    [LOCAL_KEYS.cooldownUntil]: 0,
    [LOCAL_KEYS.debugEvents]: [],
  });
  return { ok: true, stats };
}

async function exportStats() {
  const local = await chrome.storage.local.get([LOCAL_KEYS.stats, LOCAL_KEYS.debugEvents]);
  const stats = normalizeStats(local[LOCAL_KEYS.stats]);
  const rows = [
    [
      "date",
      "browser_active_seconds",
      "ai_detected_seconds",
      "sessions_detected",
      "breaks_shown",
      "breaks_completed",
      "breaks_skipped",
    ],
    [
      stats.date,
      stats.browserActiveSeconds,
      stats.detectedSeconds,
      stats.sessionsDetected,
      stats.breaksShown,
      stats.breaksCompleted,
      stats.breaksSkipped,
    ],
  ];

  return {
    ok: true,
    csv: rows.map((row) => row.map(csvCell).join(",")).join("\n"),
    debugEvents: local[LOCAL_KEYS.debugEvents] ?? [],
  };
}

async function testNotification() {
  await chrome.notifications.create(`flowblock-test-${Date.now()}`, {
    type: "basic",
    iconUrl: getRuntimeAssetUrl("assets/icons/icon48.png"),
    title: "FlowBlock test",
    message: "Notifications are working.",
    priority: 0,
  });
  return { ok: true };
}

async function recordActivityState(message, sender) {
  const tabId = sender?.tab?.id;
  if (tabId == null) return { ok: true };

  activityStates[tabId] = {
    tabId,
    host: getHost(sender.url),
    state: message.state ?? "reading",
    hidden: Boolean(message.hidden),
    editing: Boolean(message.editing),
    mediaPlaying: Boolean(message.mediaPlaying),
    at: Date.now(),
  };

  return { ok: true };
}

async function startSession(message, sender) {
  const settings = await getSettings();
  const host = getHost(sender?.url);

  if (!isSiteEnabled(settings, host)) {
    return { ok: true, ignored: "disabled" };
  }

  const tabId = sender?.tab?.id;
  if (tabId == null) return { ok: true, ignored: "no-tab" };

  const local = await chrome.storage.local.get(LOCAL_KEYS.sessions);
  const sessions = local[LOCAL_KEYS.sessions] ?? {};
  const now = Date.now();

  sessions[tabId] = {
    tabId,
    tool: message.tool ?? host,
    host,
    startedAt: now,
    hiddenStartedAt: message.hidden ? now : null,
    hiddenMs: 0,
  };

  await chrome.storage.local.set({ [LOCAL_KEYS.sessions]: sessions });
  await appendDebugEvent({ type: "AI_STARTED", tabId, tool: sessions[tabId].tool, host });

  return { ok: true };
}

async function updateSessionVisibility(message, sender) {
  const tabId = sender?.tab?.id;
  if (tabId == null) return { ok: true };

  const local = await chrome.storage.local.get(LOCAL_KEYS.sessions);
  const sessions = local[LOCAL_KEYS.sessions] ?? {};
  const session = sessions[tabId];
  if (!session) return { ok: true };

  const now = Date.now();
  if (message.hidden && !session.hiddenStartedAt) {
    session.hiddenStartedAt = now;
  }

  if (!message.hidden && session.hiddenStartedAt) {
    session.hiddenMs += now - session.hiddenStartedAt;
    session.hiddenStartedAt = null;
  }

  sessions[tabId] = session;
  await chrome.storage.local.set({ [LOCAL_KEYS.sessions]: sessions });
  return { ok: true };
}

async function stopSession(message, sender) {
  const tabId = sender?.tab?.id;
  if (tabId == null) return { ok: true, ignored: "no-tab" };

  await tickHealthClocks();

  const [settings, local] = await Promise.all([
    getSettings(),
    chrome.storage.local.get([
      LOCAL_KEYS.sessions,
      LOCAL_KEYS.clocks,
      LOCAL_KEYS.stats,
      LOCAL_KEYS.cooldownUntil,
    ]),
  ]);

  const sessions = local[LOCAL_KEYS.sessions] ?? {};
  const session = sessions[tabId];
  if (!session) return { ok: true, ignored: "missing-session" };

  delete sessions[tabId];

  const now = Date.now();
  const hiddenMs = session.hiddenStartedAt ? session.hiddenMs + (now - session.hiddenStartedAt) : session.hiddenMs;
  const durationSeconds = Math.max(0, Math.round((now - session.startedAt - hiddenMs) / 1000));
  const stats = normalizeStats(local[LOCAL_KEYS.stats]);
  stats.detectedSeconds += durationSeconds;
  stats.sessionsDetected += 1;

  let breakId = null;
  let reason = "";

  if (durationSeconds < settings.minimumTaskDuration) {
    reason = "under-minimum-duration";
  } else if (isQuietHours(settings)) {
    reason = "quiet-hours";
  } else if ((local[LOCAL_KEYS.cooldownUntil] ?? 0) > now) {
    reason = "cooldown";
  } else if (!isSiteEnabled(settings, session.host)) {
    reason = "disabled-site";
  } else {
    breakId = pickBreak(durationSeconds, local[LOCAL_KEYS.clocks] ?? DEFAULT_CLOCKS, settings);
    reason = breakId ? "shown" : "no-eligible-break";
  }

  if (breakId && sender.tab?.id != null) {
    stats.breaksShown += 1;
    const shownInPage = await sendBreakMessage(sender.tab.id, {
      breakId,
      breakInfo: BREAKS[breakId],
      gapSeconds: durationSeconds,
      tool: session.tool,
      reminderMode: "ai",
      position: settings.toastPosition,
    });

    if (settings.desktopNotifications) {
      await showBreakNotification({
        tabId: sender.tab.id,
        breakInfo: BREAKS[breakId],
        mode: "ai",
        seconds: durationSeconds,
      });
    }

    await resetReminderClock(breakId);

    await chrome.storage.local.set({
      [LOCAL_KEYS.cooldownUntil]: now + settings.breakCooldownMinutes * 60 * 1000,
    });
  }

  await chrome.storage.local.set({
    [LOCAL_KEYS.sessions]: sessions,
    [LOCAL_KEYS.stats]: stats,
  });

  await appendDebugEvent({
    type: "AI_STOPPED",
    tabId,
    tool: session.tool,
    host: session.host,
    durationSeconds,
    breakId,
    reason,
  });

  return { ok: true, durationSeconds, breakId, reason };
}

async function dismissReminder(breakId) {
  await resetReminderClock(breakId);
  await appendDebugEvent({ type: "REMINDER_DISMISSED", breakId });
  return { ok: true };
}

async function recordBreakResult(breakId, result) {
  const local = await chrome.storage.local.get([LOCAL_KEYS.stats, LOCAL_KEYS.clocks]);
  const stats = normalizeStats(local[LOCAL_KEYS.stats]);
  const clocks = {
    ...DEFAULT_CLOCKS,
    ...(local[LOCAL_KEYS.clocks] ?? {}),
  };

  if (result === "completed") {
    stats.breaksCompleted += 1;
    if (BREAKS[breakId]) clocks[breakId] = 0;
  }

  if (result === "skipped") {
    stats.breaksSkipped += 1;
  }

  await chrome.storage.local.set({
    [LOCAL_KEYS.stats]: stats,
    [LOCAL_KEYS.clocks]: clocks,
  });

  await appendDebugEvent({ type: `BREAK_${result.toUpperCase()}`, breakId });
  return { ok: true, stats, clocks };
}

async function tickHealthClocks() {
  const now = Date.now();
  const local = await chrome.storage.local.get([
    LOCAL_KEYS.clocks,
    LOCAL_KEYS.clockUpdatedAt,
    LOCAL_KEYS.stats,
    LOCAL_KEYS.cooldownUntil,
  ]);
  const lastUpdated = local[LOCAL_KEYS.clockUpdatedAt] ?? now;
  const elapsedSeconds = Math.max(0, Math.min(6 * 60 * 60, Math.floor((now - lastUpdated) / 1000)));

  if (elapsedSeconds < 1) return;

  const settings = await getSettings();
  const context = await getActiveBrowserContext(now);
  const clocks = {
    ...DEFAULT_CLOCKS,
    ...(local[LOCAL_KEYS.clocks] ?? {}),
  };
  const stats = normalizeStats(local[LOCAL_KEYS.stats]);

  if (context.countsAsScreenTime) {
    Object.keys(clocks).forEach((key) => {
      clocks[key] += elapsedSeconds;
    });
    stats.browserActiveSeconds += elapsedSeconds;
  }

  if (clocks.water >= WATER_THRESHOLD_SECONDS && settings.waterNotifications) {
    chrome.notifications.create(`flowblock-water-${now}`, {
      type: "basic",
      iconUrl: getNotificationIcon("water"),
      title: "Water reminder",
      message: "Quick sip when you can.",
      priority: -1,
      requireInteraction: false,
    });
    clocks.water = 0;
  }

  await chrome.storage.local.set({
    [LOCAL_KEYS.clocks]: clocks,
    [LOCAL_KEYS.clockUpdatedAt]: now,
    [LOCAL_KEYS.stats]: stats,
  });

  await maybeShowBrowserReminder({
    clocks,
    context,
    cooldownUntil: local[LOCAL_KEYS.cooldownUntil] ?? 0,
    settings,
    stats,
  });
}

async function maybeShowBrowserReminder({ clocks, context, cooldownUntil, settings, stats }) {
  const now = Date.now();

  if (!settings.enabled || !settings.browserReminders) return;
  if (!context.tabId || !context.countsAsScreenTime) return;
  if (context.mode === "typing" || context.mode === "idle") return;
  if (context.mode === "media" && !settings.mediaReminders) return;
  if (isQuietHours(settings)) return;
  if (cooldownUntil > now) return;
  if (!isSiteEnabled(settings, context.host)) return;

  const breakId = pickOverdueBreak(clocks, settings, context.mode);
  if (!breakId) return;

  const shownInPage = await sendBreakMessage(context.tabId, {
    breakId,
    breakInfo: BREAKS[breakId],
    gapSeconds: clocks[breakId],
    tool: context.mode === "media" ? "Screen time" : "Browser time",
    reminderMode: context.mode === "media" ? "media" : "gentle",
    position: settings.toastPosition,
  });

  if (settings.desktopNotifications) {
    await showBreakNotification({
      tabId: context.tabId,
      breakInfo: BREAKS[breakId],
      mode: context.mode,
      seconds: clocks[breakId],
    });
  }

  stats.breaksShown += 1;
  clocks[breakId] = 0;

  await chrome.storage.local.set({
    [LOCAL_KEYS.stats]: stats,
    [LOCAL_KEYS.clocks]: clocks,
    [LOCAL_KEYS.cooldownUntil]: now + settings.breakCooldownMinutes * 60 * 1000,
  });

  await appendDebugEvent({
    type: "BROWSER_REMINDER_SHOWN",
    tabId: context.tabId,
    host: context.host,
    mode: context.mode,
    breakId,
    shownInPage,
  });
}

function pickBreak(gapSeconds, clocks, settings) {
  const enabledBreaks = settings.enabledBreaks.filter((id) => BREAKS[id]);
  const byGap = enabledBreaks.filter((id) => gapSeconds >= BREAKS[id].minGapSeconds);
  if (!byGap.length) return null;

  const overdue = byGap
    .map((id) => ({
      id,
      ratio: (clocks[id] ?? 0) / BREAKS[id].thresholdSeconds,
    }))
    .filter((item) => item.ratio >= 1)
    .sort((a, b) => b.ratio - a.ratio);

  if (overdue.length) return overdue[0].id;

  if (gapSeconds >= 6 * 60 && byGap.includes("movement")) return "movement";
  if (gapSeconds >= 90 && byGap.includes("eyes")) return "eyes";
  return null;
}

function pickOverdueBreak(clocks, settings, mode) {
  const enabledBreaks = settings.enabledBreaks.filter((id) => BREAKS[id]);
  const candidates = enabledBreaks
    .map((id) => ({
      id,
      ratio: (clocks[id] ?? 0) / BREAKS[id].thresholdSeconds,
    }))
    .filter((item) => item.ratio >= 1);

  if (!candidates.length) return null;

  if (mode === "media") {
    const eyes = candidates.find((item) => item.id === "eyes");
    if (eyes) return eyes.id;

    const movement = candidates.find((item) => item.id === "movement" && item.ratio >= 1.25);
    return movement?.id ?? null;
  }

  candidates.sort((a, b) => b.ratio - a.ratio);
  return candidates[0].id;
}

async function getActiveBrowserContext(now) {
  const idleState = await chrome.idle.queryState(60);
  if (idleState !== "active") {
    return { countsAsScreenTime: false, mode: "idle" };
  }

  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (!tab?.id || !isWebUrl(tab.url)) {
    return { countsAsScreenTime: false, mode: "idle" };
  }

  const activity = activityStates[tab.id];
  const stale = !activity || now - activity.at > ACTIVITY_STALE_MS;
  const mode = stale ? "reading" : activity.state;
  const hidden = stale ? false : activity.hidden;

  return {
    tabId: tab.id,
    host: getHost(tab.url),
    mode,
    countsAsScreenTime: !hidden && mode !== "idle",
  };
}

async function sendBreakMessage(tabId, payload) {
  try {
    await chrome.tabs.sendMessage(tabId, {
      type: "SHOW_BREAK",
      ...payload,
    });
    return true;
  } catch (error) {
    await appendDebugEvent({
      type: "SHOW_BREAK_FAILED",
      tabId,
      error: error.message,
    });
    return false;
  }
}

async function showBreakNotification({ tabId, breakInfo, mode, seconds }) {
  const prefix = mode === "ai" ? "AI paused" : "Gentle reminder";
  const notificationId = `${NOTIFICATION_PREFIX}${tabId}:${breakInfo.id}:${Date.now()}`;
  await chrome.notifications.create(notificationId, {
    type: "basic",
    iconUrl: getNotificationIcon(breakInfo.id),
    title: `${prefix}: ${breakInfo.name}`,
    message: getNotificationMessage(breakInfo.id, breakInfo.instruction),
    priority: -1,
    requireInteraction: false,
  });
  setTimeout(() => {
    chrome.notifications.clear(notificationId);
  }, mode === "media" ? 9000 : 7000);
}

function getNotificationMessage(breakId, instruction) {
  const messages = {
    eyes: "Rest your eyes for a moment.",
    breathe: "Take a few calm breaths.",
    movement: "Stand or stretch when you can.",
  };
  return messages[breakId] ?? instruction;
}

async function resetReminderClock(breakId) {
  if (!BREAKS[breakId]) return;
  const local = await chrome.storage.local.get(LOCAL_KEYS.clocks);
  const clocks = {
    ...DEFAULT_CLOCKS,
    ...(local[LOCAL_KEYS.clocks] ?? {}),
  };
  clocks[breakId] = 0;
  await chrome.storage.local.set({ [LOCAL_KEYS.clocks]: clocks });
}

function getBreakIdFromNotification(notificationId) {
  if (!notificationId.startsWith(NOTIFICATION_PREFIX)) return "";
  return notificationId.split(":")[2] ?? "";
}

function getNotificationIcon(breakId) {
  const icons = {
    eyes: "assets/reminders/eyes48.png",
    water: "assets/reminders/water48.png",
    breathe: "assets/reminders/breathe48.png",
    movement: "assets/reminders/movement48.png",
  };
  return getRuntimeAssetUrl(icons[breakId] ?? "assets/icons/icon48.png");
}

function getRuntimeAssetUrl(path) {
  return chrome.runtime.getURL(path);
}

function getNextReminderSummaries(clocks) {
  return {
    eyes: Math.max(0, BREAKS.eyes.thresholdSeconds - (clocks.eyes ?? 0)),
    breathe: Math.max(0, BREAKS.breathe.thresholdSeconds - (clocks.breathe ?? 0)),
    movement: Math.max(0, BREAKS.movement.thresholdSeconds - (clocks.movement ?? 0)),
    water: Math.max(0, WATER_THRESHOLD_SECONDS - (clocks.water ?? 0)),
  };
}

function normalizeStats(stats) {
  const today = todayKey();
  if (!stats || stats.date !== today) {
    return { ...DEFAULT_STATS, date: today };
  }

  return {
    ...DEFAULT_STATS,
    ...stats,
    date: today,
  };
}

function isSiteEnabled(settings, host) {
  if (!settings.enabled) return false;
  if (!host) return true;
  return !settings.disabledSites.some((site) => host === site || host.endsWith(`.${site}`));
}

function isQuietHours(settings) {
  if (!settings.quietHoursEnabled) return false;

  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const start = parseTime(settings.quietHoursStart);
  const end = parseTime(settings.quietHoursEnd);

  if (start === end) return false;
  if (start < end) return minutes >= start && minutes < end;
  return minutes >= start || minutes < end;
}

function parseTime(value) {
  const [hours, minutes] = String(value).split(":").map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

function getHost(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

function isWebUrl(url) {
  return /^https?:\/\//.test(url ?? "");
}

async function appendDebugEvent(event) {
  const local = await chrome.storage.local.get(LOCAL_KEYS.debugEvents);
  const events = local[LOCAL_KEYS.debugEvents] ?? [];
  events.unshift({
    at: new Date().toISOString(),
    ...event,
  });

  await chrome.storage.local.set({
    [LOCAL_KEYS.debugEvents]: events.slice(0, MAX_DEBUG_EVENTS),
  });
}

function csvCell(value) {
  return `"${String(value).replaceAll('"', '""')}"`;
}
