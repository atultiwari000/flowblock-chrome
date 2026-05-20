const STOP_GRACE_MS = 2200;
const EVALUATION_DEBOUNCE_MS = 200;

const TOOL_DETECTORS = [
  {
    host: "claude.ai",
    tool: "Claude",
    isWorking: isClaudeWorking,
  },
  {
    host: "chatgpt.com",
    tool: "ChatGPT",
    isWorking: isChatGPTWorking,
  },
  {
    host: "chat.openai.com",
    tool: "ChatGPT",
    isWorking: isChatGPTWorking,
  },
];

const detector = TOOL_DETECTORS.find((item) => window.location.hostname.includes(item.host));

let observer = null;
let isTracking = false;
let stopTimer = null;
let evaluationTimer = null;
let lastSignature = "";

if (detector) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startDetector, { once: true });
  } else {
    startDetector();
  }
}

function startDetector() {
  console.info(`[FlowBlock] Watching ${detector.tool} activity`);

  observer = new MutationObserver((mutations) => {
    if (!hasMeaningfulMutation(mutations)) return;
    scheduleEvaluation();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["aria-label", "disabled", "data-testid", "data-is-streaming"],
  });

  document.addEventListener("visibilitychange", () => {
    if (isTracking) {
      sendRuntimeMessage({
        type: "PAGE_VISIBILITY",
        hidden: document.hidden,
      });
    }
  });

  scheduleEvaluation();
}

function scheduleEvaluation() {
  clearTimeout(evaluationTimer);
  evaluationTimer = setTimeout(evaluateActivity, EVALUATION_DEBOUNCE_MS);
}

function evaluateActivity() {
  const working = detector.isWorking();

  if (working) {
    lastSignature = getPageSignature();
    startTracking();
    clearTimeout(stopTimer);
    return;
  }

  if (!isTracking) return;

  clearTimeout(stopTimer);
  stopTimer = setTimeout(() => {
    if (!detector.isWorking() && getPageSignature() === lastSignature) {
      stopTracking();
    } else {
      scheduleEvaluation();
    }
  }, STOP_GRACE_MS);
}

function startTracking() {
  if (isTracking) return;

  isTracking = true;
  sendRuntimeMessage({
    type: "AI_STARTED",
    tool: detector.tool,
    hidden: document.hidden,
  });
}

function stopTracking() {
  if (!isTracking) return;

  isTracking = false;
  clearTimeout(stopTimer);
  sendRuntimeMessage({
    type: "AI_STOPPED",
    tool: detector.tool,
  });
}

function isChatGPTWorking() {
  return (
    hasButtonMatching(/stop generating|stop streaming|stop responding/i) ||
    Boolean(document.querySelector('[data-testid="stop-button"], [aria-label*="Stop"]')) ||
    hasLiveBusyRegion()
  );
}

function isClaudeWorking() {
  return (
    hasButtonMatching(/stop response|stop generating|interrupt/i) ||
    Boolean(document.querySelector('[data-is-streaming="true"], [aria-busy="true"]')) ||
    hasLiveBusyRegion()
  );
}

function hasButtonMatching(pattern) {
  return Array.from(document.querySelectorAll("button")).some((button) => {
    const label = [button.getAttribute("aria-label"), button.title, button.textContent]
      .filter(Boolean)
      .join(" ");
    return pattern.test(label);
  });
}

function hasLiveBusyRegion() {
  return Array.from(document.querySelectorAll('[aria-live], [role="status"], [role="progressbar"]')).some(
    (element) => {
      const label = [
        element.getAttribute("aria-label"),
        element.getAttribute("aria-busy"),
        element.textContent,
      ]
        .filter(Boolean)
        .join(" ");
      return /true|generating|thinking|responding|loading|working/i.test(label);
    }
  );
}

function getPageSignature() {
  const main = document.querySelector("main") ?? document.body;
  const text = main.innerText ?? "";
  return `${text.length}:${text.slice(-120)}`;
}

function hasMeaningfulMutation(mutations) {
  return mutations.some((mutation) => {
    if (mutation.type === "characterData") return true;
    if (mutation.type === "attributes") return true;
    return Array.from(mutation.addedNodes).some((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        return Boolean(node.textContent?.trim());
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return false;

      const element = node;
      if (element.id?.startsWith("flowblock-")) return false;
      return Boolean(element.textContent?.trim() || element.querySelector?.("button, [aria-live], [role]"));
    });
  });
}

function sendRuntimeMessage(message) {
  try {
    chrome.runtime.sendMessage(message);
  } catch (error) {
    console.debug("[FlowBlock] Could not send runtime message", error);
  }
}
