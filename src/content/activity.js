const HEARTBEAT_MS = 30000;
const IDLE_AFTER_MS = 90000;
const RECENT_INPUT_MS = 15000;
const RECENT_SCROLL_MS = 60000;

let lastPointerAt = Date.now();
let lastKeyboardAt = 0;
let lastScrollAt = 0;
let lastTypingAt = 0;
let lastState = "";

["pointermove", "pointerdown", "mousemove", "click"].forEach((eventName) => {
  window.addEventListener(
    eventName,
    () => {
      lastPointerAt = Date.now();
      scheduleReport();
    },
    { passive: true }
  );
});

window.addEventListener(
  "keydown",
  () => {
    lastKeyboardAt = Date.now();
    if (isEditableElement(document.activeElement)) {
      lastTypingAt = Date.now();
    }
    scheduleReport();
  },
  { passive: true }
);

window.addEventListener(
  "scroll",
  () => {
    lastScrollAt = Date.now();
    scheduleReport();
  },
  { passive: true }
);

document.addEventListener("focusin", scheduleReport, true);
document.addEventListener("visibilitychange", reportActivityState);
document.addEventListener("play", scheduleReport, true);
document.addEventListener("pause", scheduleReport, true);

window.setInterval(reportActivityState, HEARTBEAT_MS);
reportActivityState();

let reportTimer = null;

function scheduleReport() {
  window.clearTimeout(reportTimer);
  reportTimer = window.setTimeout(reportActivityState, 250);
}

function reportActivityState() {
  const state = getActivityState();
  const signature = `${state.state}:${state.hidden}:${state.mediaPlaying}:${state.editing}`;

  if (signature === lastState && Date.now() - state.lastInteractionAt < HEARTBEAT_MS) {
    return;
  }

  lastState = signature;

  try {
    chrome.runtime.sendMessage({
      type: "ACTIVITY_STATE",
      ...state,
    });
  } catch (error) {
    console.debug("[FlowBlock] Could not report activity state", error);
  }
}

function getActivityState() {
  const now = Date.now();
  const hidden = document.hidden;
  const editing = isEditableElement(document.activeElement);
  const mediaPlaying = isMediaPlaying();
  const lastInteractionAt = Math.max(lastPointerAt, lastKeyboardAt, lastScrollAt);
  const recentlyTyping = editing || now - lastTypingAt < RECENT_INPUT_MS;
  const recentlyScrolling = now - lastScrollAt < RECENT_SCROLL_MS;

  let state = "reading";

  if (hidden || now - lastInteractionAt > IDLE_AFTER_MS) {
    state = "idle";
  } else if (recentlyTyping) {
    state = "typing";
  } else if (mediaPlaying) {
    state = "media";
  } else if (recentlyScrolling || lastInteractionAt > 0) {
    state = "reading";
  }

  return {
    state,
    hidden,
    editing,
    mediaPlaying,
    lastInteractionAt,
    url: location.href,
  };
}

function isEditableElement(element) {
  if (!element) return false;
  const tagName = element.tagName?.toLowerCase();
  return (
    tagName === "textarea" ||
    tagName === "select" ||
    (tagName === "input" && !["button", "checkbox", "radio", "submit"].includes(element.type)) ||
    element.isContentEditable
  );
}

function isMediaPlaying() {
  return Array.from(document.querySelectorAll("video, audio")).some((media) => {
    return !media.paused && !media.ended && media.readyState > 2;
  });
}
