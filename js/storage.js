const KEY = "infinite-maze-v1";

export const DEFAULT_STATE = {
  settings: {
    theme: "dark",
    sound: true,
    music: false,
    haptics: true,
    showTrail: false,
  },
  progress: {
    classicLevel: 1,
    endlessLevel: 1,
    memoryLevel: 1,
    blindLevel: 1,
    mistakesLevel: 1,
    perfectLevel: 1,
  },
  records: {
    bestScore: 0,
    bestStreak: 0,
    highestLevel: 1,
    dailyBest: {},
    weeklyBest: {},
    timeAttackBest: 0,
  },
  stats: {
    gamesPlayed: 0,
    levelsCompleted: 0,
    totalAttempts: 0,
    totalBlocked: 0,
    totalSuccessful: 0,
    totalTimeMs: 0,
    perfectClears: 0,
    powerupsUsed: 0,
    currentStreak: 0,
    dailyStreak: 0,
    lastDailyDate: null,
    lastPlayDate: null,
  },
  achievements: [],
  powerups: {
    flash: 1,
    vision: 1,
    undo: 1,
    hint: 1,
    memory: 1,
    second: 1,
  },
  history: [],
  seenTutorial: false,
};

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return clone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      ...clone(DEFAULT_STATE),
      ...parsed,
      settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) },
      progress: { ...DEFAULT_STATE.progress, ...(parsed.progress || {}) },
      records: { ...DEFAULT_STATE.records, ...(parsed.records || {}) },
      stats: { ...DEFAULT_STATE.stats, ...(parsed.stats || {}) },
      powerups: { ...DEFAULT_STATE.powerups, ...(parsed.powerups || {}) },
      achievements: parsed.achievements || [],
      history: parsed.history || [],
    };
  } catch {
    return clone(DEFAULT_STATE);
  }
}

export function saveState(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function pushHistory(state, entry) {
  state.history.unshift(entry);
  if (state.history.length > 80) state.history.length = 80;
}
