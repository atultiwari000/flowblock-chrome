const DEFAULT_BREAK = {
  id: "eyes",
  title: "20-20-20 Eye Break",
  instruction: "Look at something 20 feet away. Blink slowly for 20 seconds.",
  accent: "#6ee7b7",
  symbol: "FB",
};

chrome.runtime.onMessage.addListener((message) => {
  if (message.type === "SHOW_BREAK") {
    showReminderToast({
      breakId: message.breakId,
      breakInfo: message.breakInfo ?? DEFAULT_BREAK,
      gapSeconds: message.gapSeconds ?? 0,
      tool: message.tool ?? "FlowBlock",
      reminderMode: message.reminderMode ?? "gentle",
      position: message.position ?? "bottom-right",
    });
  }
});

function showReminderToast({ breakId, breakInfo, gapSeconds, tool, reminderMode, position }) {
  removeElement("flowblock-toast");

  const toast = document.createElement("div");
  toast.id = "flowblock-toast";
  toast.appendChild(createToastContent({ breakInfo, gapSeconds, tool, reminderMode, position }));
  document.documentElement.appendChild(toast);

  const dismiss = () => {
    removeElement("flowblock-toast");
    chrome.runtime.sendMessage({ type: "REMINDER_DISMISSED", breakId });
  };

  const autoDismiss = window.setTimeout(dismiss, reminderMode === "media" ? 9000 : 7000);

  toast.querySelector("[data-flowblock-close]").addEventListener("click", () => {
    window.clearTimeout(autoDismiss);
    dismiss();
  });
}

function createToastContent({ breakInfo, gapSeconds, tool, reminderMode, position }) {
  const root = document.createElement("div");
  root.className = `flowblock-surface flowblock-toast flowblock-${position} flowblock-mode-${reminderMode}`;

  const copy = getReminderCopy({ breakInfo, tool, reminderMode });
  root.innerHTML = `
    ${styles(breakInfo.accent)}
    <div class="flowblock-toast-shell">
      <div class="flowblock-header">
        <div class="flowblock-mark" aria-hidden="true">${escapeHtml(breakInfo.symbol ?? "FB")}</div>
        <div class="flowblock-copy">
          <div class="flowblock-kicker">${escapeHtml(copy.kicker)}</div>
          <div class="flowblock-title">${escapeHtml(copy.title)}</div>
        </div>
        <button class="flowblock-icon-button" type="button" aria-label="Dismiss" data-flowblock-close>&times;</button>
      </div>
      <div class="flowblock-instruction">${escapeHtml(copy.instruction)}</div>
    </div>
  `;

  return root;
}

function getReminderCopy({ breakInfo, tool, reminderMode }) {
  if (reminderMode === "media") {
    return {
      kicker: "Gentle screen-time nudge",
      title: breakInfo.title,
      instruction: `When there is a quiet moment, ${breakInfo.instruction.toLowerCase()}`,
    };
  }

  if (reminderMode === "ai") {
    return {
      kicker: `${tool} paused`,
      title: breakInfo.title,
      instruction: breakInfo.instruction,
    };
  }

  return {
    kicker: "Gentle health nudge",
    title: breakInfo.title,
    instruction: breakInfo.instruction,
  };
}

function styles(accent) {
  return `
    <style>
      .flowblock-surface {
        all: initial;
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        position: fixed;
        z-index: 2147483647;
        color: #f8fafc;
      }

      .flowblock-toast {
        width: min(280px, calc(100vw - 32px));
        animation: flowblock-slide-in 180ms ease-out;
      }

      .flowblock-bottom-right { right: 20px; bottom: 20px; }
      .flowblock-bottom-left { left: 20px; bottom: 20px; }
      .flowblock-top-right { right: 20px; top: 20px; }

      .flowblock-toast-shell {
        box-sizing: border-box;
        border: 1px solid color-mix(in srgb, ${accent} 34%, transparent);
        border-left: 4px solid ${accent};
        border-radius: 8px;
        background: rgba(15, 23, 42, 0.94);
        box-shadow: 0 12px 28px rgba(2, 6, 23, 0.24);
        padding: 12px;
        overflow: hidden;
      }

      .flowblock-mode-media .flowblock-toast-shell {
        opacity: 0.92;
      }

      .flowblock-header {
        display: grid;
        grid-template-columns: 30px 1fr 22px;
        gap: 8px;
        align-items: start;
      }

      .flowblock-mark {
        display: grid;
        place-items: center;
        width: 28px;
        height: 28px;
        border-radius: 8px;
        background: color-mix(in srgb, ${accent} 18%, transparent);
        color: ${accent};
        font: 700 11px/1 Inter, ui-sans-serif, system-ui;
        letter-spacing: 0;
      }

      .flowblock-kicker {
        color: #94a3b8;
        font: 600 12px/1.3 Inter, ui-sans-serif, system-ui;
        margin-bottom: 3px;
      }

      .flowblock-title {
        color: #f8fafc;
        font: 750 15px/1.25 Inter, ui-sans-serif, system-ui;
      }

      .flowblock-instruction {
        margin: 8px 0 0 38px;
        color: #cbd5e1;
        font: 400 12px/1.4 Inter, ui-sans-serif, system-ui;
      }

      .flowblock-icon-button {
        appearance: none;
        box-sizing: border-box;
        border-radius: 8px;
        cursor: pointer;
        font-family: Inter, ui-sans-serif, system-ui;
        width: 24px;
        height: 24px;
        border: 0;
        background: transparent;
        color: #94a3b8;
        font-size: 20px;
        line-height: 20px;
      }

      @keyframes flowblock-slide-in {
        from { opacity: 0; transform: translateX(18px); }
        to { opacity: 1; transform: translateX(0); }
      }

    </style>
  `;
}

function removeElement(id) {
  document.getElementById(id)?.remove();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "\"": "&quot;",
      "'": "&#39;",
    };
    return entities[char];
  });
}
