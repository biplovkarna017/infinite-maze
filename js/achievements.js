export const ACHIEVEMENTS = [
  { id: "first_clear", name: "First Steps", desc: "Complete your first maze.", reward: { flash: 1 } },
  { id: "streak_10", name: "In the Groove", desc: "Complete 10 levels consecutively.", reward: { vision: 1 } },
  { id: "no_wall", name: "Clean Line", desc: "Complete a level without hitting a wall.", reward: { undo: 1 } },
  { id: "no_power_5", name: "Pure Memory", desc: "Finish 5 levels without using power-ups.", reward: { memory: 1 } },
  { id: "level_10", name: "Getting Deeper", desc: "Reach level 10.", reward: { hint: 1 } },
  { id: "level_25", name: "Cartographer", desc: "Reach level 25.", reward: { flash: 1, vision: 1 } },
  { id: "level_50", name: "Labyrinthine", desc: "Reach level 50.", reward: { second: 1, flash: 1 } },
  { id: "blind_clear", name: "Lights Out", desc: "Complete a level in Blind Mode.", reward: { vision: 1 } },
  { id: "perfect_run", name: "Untouched", desc: "Complete a Perfect Run level.", reward: { undo: 1 } },
  { id: "zero_extra", name: "True Path", desc: "Complete a level with no wasted movement.", reward: { hint: 1 } },
  { id: "daily_3", name: "Ritual", desc: "Keep a 3-day daily challenge streak.", reward: { memory: 1 } },
  { id: "time_8", name: "Against the Clock", desc: "Clear 8 mazes in a single Time Attack.", reward: { flash: 1 } },
  { id: "memory_master", name: "Photographic", desc: "Clear a Memory Master level.", reward: { memory: 1 } },
  { id: "hundred", name: "Centurion", desc: "Complete 100 levels in total.", reward: { flash: 1, undo: 1, hint: 1 } },
];

export const THEMES = [
  { id: "midnight", name: "Midnight", unlock: 0 },
  { id: "paper", name: "Paper", unlock: 0 },
  { id: "ember", name: "Ember", unlock: 10 },
  { id: "tide", name: "Tide", unlock: 25 },
  { id: "orchid", name: "Orchid", unlock: 50 },
];

export function evaluateAchievements(state, event) {
  const unlocked = [];
  const has = (id) => state.achievements.includes(id);
  const grant = (id) => {
    if (has(id)) return;
    state.achievements.push(id);
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (def?.reward) {
      for (const [k, v] of Object.entries(def.reward)) {
        state.powerups[k] = (state.powerups[k] || 0) + v;
      }
    }
    unlocked.push(def);
  };

  if (event.type === "level_complete") {
    grant("first_clear");
    if (state.stats.currentStreak >= 10) grant("streak_10");
    if (event.blocked === 0) grant("no_wall");
    if (event.level >= 10) grant("level_10");
    if (event.level >= 25) grant("level_25");
    if (event.level >= 50) grant("level_50");
    if (event.mode === "blind") grant("blind_clear");
    if (event.mode === "perfect") grant("perfect_run");
    if (event.mode === "memory") grant("memory_master");
    if (event.attempts === event.successful && event.blocked === 0 && event.successful <= (event.internalPath || 0) + 0) {
      grant("zero_extra");
    }
    if (state.stats.noPowerClears >= 5) grant("no_power_5");
    if (state.stats.levelsCompleted >= 100) grant("hundred");
    if (state.stats.dailyStreak >= 3) grant("daily_3");
  }
  if (event.type === "time_attack_end" && event.cleared >= 8) grant("time_8");
  return unlocked.filter(Boolean);
}
