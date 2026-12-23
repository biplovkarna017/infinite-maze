/**
 * Performance scoring. Uses internal path metrics for star thresholds
 * but never returns those metrics to the UI layer.
 */
export function evaluatePerformance({
  attempts,
  successful,
  blocked,
  elapsedMs,
  metrics,
  previewMs,
  usedPowerups,
}) {
  const pathLen = Math.max(1, metrics.pathLength);
  const extra = Math.max(0, attempts - pathLen);
  const efficiency = pathLen / Math.max(pathLen, attempts);
  const accuracy = successful / Math.max(1, attempts);
  const complexity = metrics.complexity;

  const threeStarAttempts = Math.ceil(pathLen * 1.35 + metrics.deadEnds * 0.15);
  const twoStarAttempts = Math.ceil(pathLen * 2.1 + 4);

  let stars = 1;
  if (attempts <= twoStarAttempts && blocked <= Math.max(3, Math.ceil(pathLen * 0.35))) stars = 2;
  if (attempts <= threeStarAttempts && blocked <= Math.max(1, Math.ceil(pathLen * 0.12))) stars = 3;
  if (blocked === 0 && attempts <= pathLen + 2) stars = 3;

  const timeFactor = Math.max(0.55, 1.15 - elapsedMs / Math.max(20000, pathLen * 1800));
  const previewFactor = previewMs <= 1000 ? 1.25 : previewMs <= 3500 ? 1.1 : 1;
  const powerPenalty = 1 - Math.min(0.25, usedPowerups * 0.06);

  const raw =
    400 +
    complexity * 18 +
    stars * 220 +
    accuracy * 180 +
    efficiency * 260 -
    extra * 8 -
    blocked * 14;
  const score = Math.max(50, Math.round(raw * timeFactor * previewFactor * powerPenalty));

  return {
    stars,
    score,
    accuracy: Math.round(accuracy * 1000) / 10,
    efficiency: Math.round(efficiency * 1000) / 10,
    extraAttempts: extra,
    blocked,
    successful,
    attempts,
    elapsedMs,
  };
}

export function formatTime(ms) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(t / 60);
  const s = t % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function starsGlyph(n) {
  return "★".repeat(n) + "☆".repeat(3 - n);
}
