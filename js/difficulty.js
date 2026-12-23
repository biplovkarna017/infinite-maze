export const DIFFICULTY_BANDS = [
  { id: "beginner", label: "Beginner", min: 1, max: 5 },
  { id: "intermediate", label: "Intermediate", min: 6, max: 15 },
  { id: "advanced", label: "Advanced", min: 16, max: 30 },
  { id: "expert", label: "Expert", min: 31, max: 50 },
  { id: "endless", label: "Endless", min: 51, max: Infinity },
];

export function bandForLevel(level) {
  return DIFFICULTY_BANDS.find((b) => level >= b.min && level <= b.max) || DIFFICULTY_BANDS.at(-1);
}

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

/**
 * Multi-parameter difficulty. Dimensions grow slowly; preview, dead ends,
 * intersections, loops, and one-way passages scale independently.
 */
export function difficultyForLevel(level, mode = "classic") {
  const lv = Math.max(1, level | 0);
  const size = clamp(5 + Math.floor((lv - 1) / 2), 5, 21);
  const width = size;
  const height = size + (lv >= 12 && lv % 3 === 0 ? 1 : 0);

  let previewMs = clamp(9500 - (lv - 1) * 180, 2200, 9500);
  let braidChance = clamp(0.42 - lv * 0.008, 0.06, 0.42);
  let extraLoops = lv < 4 ? 0 : Math.min(6, Math.floor((lv - 3) / 5));
  let oneWayCount = lv < 18 ? 0 : Math.min(8, Math.floor((lv - 16) / 4));
  let mistakeLimit = null;
  let timeLimitMs = null;
  let perfectRequired = false;

  if (mode === "memory") {
    previewMs = clamp(Math.round(previewMs * 0.42), 900, 3800);
  } else if (mode === "blind") {
    previewMs = 450;
  } else if (mode === "mistakes") {
    mistakeLimit = clamp(8 - Math.floor(lv / 8), 3, 8);
  } else if (mode === "time") {
    timeLimitMs = 180000;
    previewMs = clamp(previewMs, 1800, 7000);
  } else if (mode === "perfect") {
    perfectRequired = true;
    mistakeLimit = 0;
  } else if (mode === "daily") {
    previewMs = 6000;
  } else if (mode === "weekly") {
    previewMs = 5000;
    extraLoops += 1;
  } else if (mode === "endless") {
    previewMs = clamp(previewMs - 400, 1600, 8000);
  }

  const band = bandForLevel(lv);
  return {
    level: lv,
    width,
    height: Math.min(height, 22),
    previewMs,
    braidChance,
    extraLoops,
    oneWayCount,
    mistakeLimit,
    timeLimitMs,
    perfectRequired,
    preferFar: lv > 2,
    band: band.id,
    bandLabel: band.label,
  };
}

export function adaptiveNudge(base, recentStars) {
  if (!recentStars.length) return base;
  const avg = recentStars.reduce((a, b) => a + b, 0) / recentStars.length;
  const next = { ...base };
  if (avg >= 2.7) {
    next.previewMs = Math.max(1400, next.previewMs - 400);
    next.braidChance = Math.max(0.04, next.braidChance - 0.04);
    next.extraLoops += 1;
  } else if (avg <= 1.3) {
    next.previewMs = Math.min(10000, next.previewMs + 800);
    next.braidChance = Math.min(0.5, next.braidChance + 0.08);
    next.oneWayCount = Math.max(0, next.oneWayCount - 1);
  }
  return next;
}
