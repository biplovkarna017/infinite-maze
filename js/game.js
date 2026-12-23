import { generateMaze } from "./maze/generator.js";
import { canMove, DIRS, manhattan, shortestPath } from "./maze/pathfinding.js";
import { validateMaze } from "./maze/validator.js";
import { adaptiveNudge, difficultyForLevel } from "./difficulty.js";
import { evaluatePerformance } from "./scoring.js";
import { dailySeed, randomSeed, todayKey, weeklySeed } from "./rng.js";
import { haptic, sfx } from "./audio.js";
import { canUsePowerup, POWERUPS } from "./powerups.js";
import { evaluateAchievements } from "./achievements.js";
import { pushHistory, saveState } from "./storage.js";

export function createGame(state, hooks) {
  const game = {
    state,
    mode: "classic",
    level: 1,
    phase: "menu",
    maze: null,
    player: { x: 0, y: 0 },
    drawPos: { x: 0, y: 0 },
    attempts: 0,
    successful: 0,
    blocked: 0,
    startedAt: 0,
    previewEndsAt: 0,
    playStartedAt: 0,
    visibility: { mode: "full" },
    lastMove: null,
    lastDist: 0,
    startDist: 0,
    bump: null,
    trail: [],
    showTrail: false,
    hintUntil: 0,
    flashUntil: 0,
    visionUntil: 0,
    usedPowerups: 0,
    mistakesLeft: null,
    recentSignatures: [],
    recentStars: [],
    sessionScore: 0,
    sessionClears: 0,
    timeAttackEndsAt: 0,
    lastResult: null,
    paused: false,
    animating: false,
  };

  function persist() {
    saveState(state);
  }

  function currentPreviewMs() {
    return game.diff.previewMs;
  }

  function setVisibility() {
    const now = performance.now();
    if (game.phase === "preview") {
      game.visibility = { mode: "full" };
      return;
    }
    if (now < game.flashUntil) {
      game.visibility = { mode: "full" };
      return;
    }
    if (now < game.visionUntil) {
      game.visibility = { mode: "nearby" };
      return;
    }
    game.visibility = { mode: "hidden" };
  }

  function beginLevel(level, mode) {
    game.mode = mode;
    game.level = level;
    let diff = difficultyForLevel(level, mode);
    if (mode === "endless") diff = adaptiveNudge(diff, game.recentStars.slice(-4));
    game.diff = diff;

    let seed = randomSeed();
    if (mode === "daily") seed = dailySeed();
    if (mode === "weekly") seed = weeklySeed();
    if (mode === "daily" || mode === "weekly") {
      diff = difficultyForLevel(mode === "daily" ? 12 : 18, mode);
      game.diff = diff;
    }

    let maze = generateMaze({
      width: diff.width,
      height: diff.height,
      seed,
      braidChance: diff.braidChance,
      extraLoops: diff.extraLoops,
      oneWayCount: diff.oneWayCount,
      preferFar: diff.preferFar,
      recentSignatures: game.recentSignatures,
    });
    let guard = 0;
    while (!validateMaze(maze).ok && guard < 8) {
      maze = generateMaze({
        width: diff.width,
        height: diff.height,
        seed: (seed + guard * 7919) >>> 0,
        braidChance: diff.braidChance,
        extraLoops: diff.extraLoops,
        oneWayCount: 0,
        preferFar: diff.preferFar,
      });
      guard++;
    }

    game.maze = maze;
    game.recentSignatures.push(maze.signature);
    if (game.recentSignatures.length > 16) game.recentSignatures.shift();
    game.player = { ...maze.start };
    game.drawPos = { ...maze.start };
    game.attempts = 0;
    game.successful = 0;
    game.blocked = 0;
    game.lastMove = null;
    game.trail = [{ ...maze.start }];
    game.showTrail = !!state.settings.showTrail;
    game.usedPowerups = 0;
    game.mistakesLeft = diff.mistakeLimit;
    game.hintUntil = 0;
    game.flashUntil = 0;
    game.visionUntil = 0;
    game.startDist = manhattan(game.player, maze.target);
    game.lastDist = game.startDist;
    game.phase = "preview";
    game.paused = false;
    game.startedAt = performance.now();
    game.previewEndsAt = game.startedAt + diff.previewMs;
    game.playStartedAt = 0;
    game.lastResult = null;
    setVisibility();
    sfx("preview", state.settings.sound);
    hooks.onHud();
    hooks.onPhase("preview");
  }

  function startMode(mode) {
    game.sessionScore = 0;
    game.sessionClears = 0;
    game.recentStars = [];
    state.stats.gamesPlayed += 1;
    persist();
    let level = 1;
    if (mode === "classic") level = state.progress.classicLevel;
    if (mode === "endless") level = state.progress.endlessLevel;
    if (mode === "memory") level = state.progress.memoryLevel;
    if (mode === "blind") level = state.progress.blindLevel;
    if (mode === "mistakes") level = state.progress.mistakesLevel;
    if (mode === "perfect") level = state.progress.perfectLevel;
    if (mode === "time") {
      level = 1;
      game.timeAttackEndsAt = performance.now() + 180000;
    }
    beginLevel(level, mode);
  }

  function finishPreview() {
    if (game.phase !== "preview") return;
    game.phase = "play";
    game.playStartedAt = performance.now();
    setVisibility();
    sfx("hide", state.settings.sound);
    hooks.onPhase("play");
    hooks.onHud();
  }

  function fail(reason) {
    game.phase = "failed";
    state.stats.currentStreak = 0;
    persist();
    sfx("fail", state.settings.sound);
    haptic("fail", state.settings.haptics);
    hooks.onFail(reason);
  }

  function completeLevel() {
    const elapsedMs = performance.now() - game.playStartedAt;
    const metrics = game.maze.metrics;
    const result = evaluatePerformance({
      attempts: game.attempts,
      successful: game.successful,
      blocked: game.blocked,
      elapsedMs,
      metrics,
      previewMs: game.diff.previewMs,
      usedPowerups: game.usedPowerups,
    });
    result.level = game.level;
    result.mode = game.mode;
    result.manhattan = manhattan(game.maze.start, game.maze.target);
    game.lastResult = result;
    game.phase = "complete";
    game.sessionScore += result.score;
    game.sessionClears += 1;
    game.recentStars.push(result.stars);

    state.stats.levelsCompleted += 1;
    state.stats.totalAttempts += game.attempts;
    state.stats.totalBlocked += game.blocked;
    state.stats.totalSuccessful += game.successful;
    state.stats.totalTimeMs += elapsedMs;
    state.stats.currentStreak += 1;
    state.records.bestStreak = Math.max(state.records.bestStreak, state.stats.currentStreak);
    state.records.bestScore = Math.max(state.records.bestScore, game.sessionScore);
    state.records.highestLevel = Math.max(state.records.highestLevel, game.level);
    if (game.blocked === 0) state.stats.perfectClears += 1;
    if (game.usedPowerups === 0) state.stats.noPowerClears = (state.stats.noPowerClears || 0) + 1;
    else state.stats.noPowerClears = 0;

    const progressKey = {
      classic: "classicLevel",
      endless: "endlessLevel",
      memory: "memoryLevel",
      blind: "blindLevel",
      mistakes: "mistakesLevel",
      perfect: "perfectLevel",
    }[game.mode];
    if (progressKey) state.progress[progressKey] = Math.max(state.progress[progressKey], game.level + 1);

    if (game.level % 3 === 0) {
      const keys = ["flash", "vision", "undo", "hint", "memory"];
      const k = keys[game.level % keys.length];
      state.powerups[k] = (state.powerups[k] || 0) + 1;
    }

    if (game.mode === "daily") {
      const key = todayKey();
      const prev = state.stats.lastDailyDate;
      if (prev !== key) {
        const yest = new Date();
        yest.setDate(yest.getDate() - 1);
        state.stats.dailyStreak = prev === todayKey(yest) ? state.stats.dailyStreak + 1 : 1;
        state.stats.lastDailyDate = key;
      }
      state.records.dailyBest[key] = Math.max(state.records.dailyBest[key] || 0, result.score);
    }
    if (game.mode === "time") {
      state.records.timeAttackBest = Math.max(state.records.timeAttackBest, game.sessionClears);
    }

    const path = shortestPath(game.maze, game.maze.start, game.maze.target);
    const unlocked = evaluateAchievements(state, {
      type: "level_complete",
      blocked: game.blocked,
      attempts: game.attempts,
      successful: game.successful,
      level: game.level,
      mode: game.mode,
      internalPath: path ? path.length - 1 : 0,
    });

    pushHistory(state, {
      at: Date.now(),
      mode: game.mode,
      level: game.level,
      stars: result.stars,
      score: result.score,
      attempts: game.attempts,
      blocked: game.blocked,
    });
    persist();
    sfx("complete", state.settings.sound);
    haptic("complete", state.settings.haptics);
    hooks.onComplete(result, unlocked);
  }

  function tryMove(dir) {
    if (game.paused) return;
    if (game.phase === "preview") return;
    if (game.phase !== "play") return;
    if (game.mode === "time" && performance.now() >= game.timeAttackEndsAt) {
      endTimeAttack();
      return;
    }

    game.attempts += 1;
    const { x, y } = game.player;
    if (!canMove(game.maze, x, y, dir)) {
      game.blocked += 1;
      const d = DIRS[dir];
      game.bump = { dx: d.dx, dy: d.dy, until: performance.now() + 140 };
      sfx("bump", state.settings.sound);
      haptic("bump", state.settings.haptics);
      if (game.diff.perfectRequired) {
        hooks.onHud();
        fail("A wall ended the perfect run.");
        return;
      }
      if (game.mistakesLeft !== null) {
        game.mistakesLeft -= 1;
        if (game.mistakesLeft <= 0) {
          hooks.onHud();
          fail("No mistakes remaining.");
          return;
        }
      }
      hooks.onHud();
      return;
    }

    const d = DIRS[dir];
    game.lastMove = { from: { x, y }, to: { x: x + d.dx, y: y + d.dy }, moved: true, dir };
    game.player = { x: x + d.dx, y: y + d.dy };
    game.successful += 1;
    game.trail.push({ ...game.player });
    const dist = manhattan(game.player, game.maze.target);
    if (dist < game.lastDist) sfx("near", state.settings.sound);
    game.lastDist = dist;
    sfx("move", state.settings.sound);
    haptic("move", state.settings.haptics);
    hooks.onHud();

    if (game.player.x === game.maze.target.x && game.player.y === game.maze.target.y) {
      completeLevel();
    }
  }

  function usePowerup(id) {
    if (!canUsePowerup(id, game)) return false;
    state.powerups[id] -= 1;
    game.usedPowerups += 1;
    state.stats.powerupsUsed += 1;
    const now = performance.now();
    if (id === "flash") game.flashUntil = now + POWERUPS.flash.durationMs;
    if (id === "vision") game.visionUntil = now + POWERUPS.vision.durationMs;
    if (id === "hint") game.hintUntil = now + POWERUPS.hint.durationMs;
    if (id === "memory") game.previewEndsAt += 3000;
    if (id === "undo" && game.lastMove?.moved) {
      game.player = { ...game.lastMove.from };
      game.drawPos = { ...game.player };
      game.lastMove = null;
      game.lastDist = manhattan(game.player, game.maze.target);
    }
    if (id === "second") game.mistakesLeft = (game.mistakesLeft || 0) + 1;
    persist();
    sfx("power", state.settings.sound);
    setVisibility();
    hooks.onHud();
    return true;
  }

  function nextLevel() {
    if (game.mode === "daily" || game.mode === "weekly") {
      game.phase = "menu";
      hooks.onPhase("menu");
      return;
    }
    if (game.mode === "time" && performance.now() >= game.timeAttackEndsAt) {
      endTimeAttack();
      return;
    }
    beginLevel(game.level + 1, game.mode);
  }

  function endTimeAttack() {
    const unlocked = evaluateAchievements(state, {
      type: "time_attack_end",
      cleared: game.sessionClears,
    });
    persist();
    game.phase = "failed";
    hooks.onFail(`Time is up. Cleared ${game.sessionClears} mazes.`, unlocked);
  }

  function tick(now) {
    const t = performance.now();
    if (game.phase === "preview" && t >= game.previewEndsAt) finishPreview();
    if (game.phase === "play" || game.phase === "preview" || game.phase === "complete") {
      const lerp = 0.28;
      game.drawPos.x += (game.player.x - game.drawPos.x) * lerp;
      game.drawPos.y += (game.player.y - game.drawPos.y) * lerp;
    }
    setVisibility();
    if (game.mode === "time" && game.phase === "play" && t >= game.timeAttackEndsAt) {
      endTimeAttack();
    }
  }

  function hud() {
    const dist = game.maze ? manhattan(game.player, game.maze.target) : 0;
    const now = performance.now();
    let previewLeft = 0;
    if (game.phase === "preview") previewLeft = Math.max(0, game.previewEndsAt - now);
    let timer = 0;
    if (game.phase === "play") timer = now - game.playStartedAt;
    if (game.phase === "complete" && game.lastResult) timer = game.lastResult.elapsedMs;
    let timeAttackLeft = 0;
    if (game.mode === "time") timeAttackLeft = Math.max(0, game.timeAttackEndsAt - now);
    const closer = dist < game.lastDist ? "closer" : dist > game.startDist ? "far" : "same";
    return {
      level: game.level,
      mode: game.mode,
      band: game.diff?.bandLabel || "",
      dist,
      startDist: game.startDist,
      attempts: game.attempts,
      successful: game.successful,
      blocked: game.blocked,
      previewLeft,
      timer,
      timeAttackLeft,
      score: game.sessionScore,
      phase: game.phase,
      mistakesLeft: game.mistakesLeft,
      closer,
      powerups: state.powerups,
    };
  }

  return {
    game,
    startMode,
    beginLevel,
    tryMove,
    usePowerup,
    nextLevel,
    finishPreview,
    tick,
    hud,
    fail,
    persist,
  };
}
