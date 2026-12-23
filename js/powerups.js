export const POWERUPS = {
  flash: {
    id: "flash",
    name: "Flash Reveal",
    short: "Flash",
    desc: "Reveal the full maze for 1.4 seconds.",
    durationMs: 1400,
  },
  vision: {
    id: "vision",
    name: "Nearby Vision",
    short: "Vision",
    desc: "Reveal walls around you for 3 seconds.",
    durationMs: 3000,
  },
  undo: {
    id: "undo",
    name: "Undo",
    short: "Undo",
    desc: "Reverse your last successful step.",
  },
  hint: {
    id: "hint",
    name: "Directional Hint",
    short: "Hint",
    desc: "Show the geometric direction of the target.",
    durationMs: 2200,
  },
  memory: {
    id: "memory",
    name: "Extra Memory",
    short: "Memory",
    desc: "Add 3 seconds to the current preview.",
  },
  second: {
    id: "second",
    name: "Second Chance",
    short: "Second",
    desc: "Restore one mistake in Limited Mistakes mode.",
  },
};

export function canUsePowerup(id, game) {
  if ((game.state.powerups[id] || 0) <= 0) return false;
  if (game.phase !== "preview" && game.phase !== "play") return false;
  if (id === "memory") return game.phase === "preview";
  if (id === "second") return game.mode === "mistakes" && game.mistakesLeft <= 1;
  if (id === "undo") return game.phase === "play" && game.lastMove && game.lastMove.moved;
  if (["flash", "vision", "hint", "undo"].includes(id)) return game.phase === "play";
  return true;
}
