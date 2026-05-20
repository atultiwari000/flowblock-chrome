export const BREAKS = {
  eyes: {
    id: "eyes",
    name: "20-20-20 Eyes",
    title: "20-20-20 Eye Break",
    instruction: "Look at something 20 feet away. Blink slowly for 20 seconds.",
    duration: 20,
    accent: "#6ee7b7",
    symbol: "FB",
    minGapSeconds: 30,
    thresholdSeconds: 20 * 60,
  },
  breathe: {
    id: "breathe",
    name: "4-7-8 Breathing",
    title: "Breathing Reset",
    instruction: "Breathe in for 4, hold for 7, breathe out for 8. Repeat twice.",
    duration: 60,
    accent: "#93c5fd",
    symbol: "BR",
    minGapSeconds: 90,
    thresholdSeconds: 30 * 60,
  },
  movement: {
    id: "movement",
    name: "Neck & Shoulders",
    title: "Quick Movement",
    instruction: "Stand, roll your shoulders back 5 times, then stretch your neck gently.",
    duration: 90,
    accent: "#fca5a5",
    symbol: "MV",
    minGapSeconds: 180,
    thresholdSeconds: 50 * 60,
  },
};

export const DEFAULT_SETTINGS = {
  enabled: true,
  minimumTaskDuration: 60,
  enabledBreaks: ["eyes", "breathe", "movement"],
  disabledSites: [],
  breakCooldownMinutes: 15,
  quietHoursEnabled: false,
  quietHoursStart: "22:00",
  quietHoursEnd: "08:00",
  desktopNotifications: true,
  waterNotifications: true,
  browserReminders: true,
  mediaReminders: true,
  toastPosition: "bottom-right",
};

export const DEFAULT_CLOCKS = {
  eyes: 0,
  water: 0,
  movement: 0,
  breathe: 0,
};

export const DEFAULT_STATS = {
  date: "",
  detectedSeconds: 0,
  browserActiveSeconds: 0,
  sessionsDetected: 0,
  breaksCompleted: 0,
  breaksSkipped: 0,
  breaksShown: 0,
};

export const WATER_THRESHOLD_SECONDS = 75 * 60;

export function todayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}
