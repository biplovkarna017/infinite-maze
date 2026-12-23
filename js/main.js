import { loadState, saveState } from "./storage.js?v=13";
import { createGame } from "./game.js?v=13";
import { createRenderer, paletteFor } from "./renderer.js?v=13";
import { createInput } from "./input.js?v=13";
import { MODES, modeById } from "./modes.js?v=13";
import { canUsePowerup, POWERUPS } from "./powerups.js?v=13";
import { ACHIEVEMENTS, THEMES } from "./achievements.js?v=13";
import { formatTime, starsGlyph } from "./scoring.js?v=13";
import { setMusic, sfx, unlockAudio } from "./audio.js?v=13";
import { todayKey } from "./rng.js?v=13";

const state = loadState();
const $ = (id) => document.getElementById(id);

const screens = {
  menu: $("screen-menu"),
  game: $("screen-game"),
  overlay: $("overlay"),
};

function showScreen(name) {
  screens.menu.classList.toggle("hidden", name !== "menu");
  screens.game.classList.toggle("hidden", name !== "game");
}

function applyTheme() {
  const params = new URLSearchParams(location.search);
  if (params.get("theme") === "light") state.settings.theme = "light";
  const visual = state.settings.visualTheme || (state.settings.theme === "light" ? "paper" : "midnight");
  document.documentElement.dataset.theme = state.settings.theme;
  document.documentElement.dataset.visual = visual;
}

applyTheme();

const canvas = $("maze");
const renderer = createRenderer(canvas);
let autoNextTimer = null;
let reviewing = false;

const api = createGame(state, {
  onHud: updateHud,
  onPhase: (phase) => {
    if (phase === "menu") {
      showScreen("menu");
      renderMenu();
    } else {
      showScreen("game");
      hideOverlay();
      $("playfield").dataset.phase = phase;
      $("screen-game").dataset.phase = phase;
      const veil = $("veil");
      if (phase === "play") {
        veil.classList.remove("hidden");
        clearTimeout(veil._t);
        veil._t = setTimeout(() => veil.classList.add("hidden"), 1700);
      } else {
        veil.classList.add("hidden");
      }
      requestAnimationFrame(() => {
        renderer.resize();
        requestAnimationFrame(() => renderer.resize());
      });
    }
    updateHud();
  },
  onComplete: (result, unlocked) => showComplete(result, unlocked),
  onFail: (reason, unlocked) => showFail(reason, unlocked),
});

const input = createInput($("playfield"), (dir) => api.tryMove(dir));

function hideOverlay() {
  screens.overlay.classList.add("hidden");
  screens.overlay.innerHTML = "";
}

function updateHud() {
  const h = api.hud();
  $("hud-level").textContent = String(h.level);
  $("hud-level-chip").title = `${modeById(h.mode).name} · Level ${h.level} · ${h.band}`;
  $("hud-moves").textContent = String(h.attempts);
  $("hud-score").textContent = String(h.score);
  $("hud-timer").textContent =
    h.mode === "time" ? formatTime(h.timeAttackLeft) : h.phase === "preview" ? formatTime(h.previewLeft) : formatTime(h.timer);

  const preview = $("preview-bar");
  if (h.phase === "preview") {
    preview.classList.remove("hidden");
    const total = api.game.diff.previewMs;
    preview.querySelector("span").style.width = `${Math.max(0, (h.previewLeft / total) * 100)}%`;
    $("preview-text").textContent = `Memorize · ${(h.previewLeft / 1000).toFixed(1)}s`;
  } else {
    preview.classList.add("hidden");
  }

  const mist = $("hud-mistakes");
  if (h.mistakesLeft !== null && h.mistakesLeft !== undefined) {
    mist.classList.remove("hidden");
    mist.querySelector("b").textContent = String(Math.max(0, h.mistakesLeft));
    mist.title = `Mistakes left: ${Math.max(0, h.mistakesLeft)}`;
  } else mist.classList.add("hidden");

  $("pause-icon").src = api.game.paused ? "./icons/hud-resume.jpg" : "./icons/hud-pause.jpg";
  $("btn-pause").setAttribute("aria-label", api.game.paused ? "Resume" : "Pause");

  renderPowerups();
}

let powerSig = "";

function renderPowerups() {
  const box = $("powerups");
  const ids = Object.keys(POWERUPS);
  const sig = ids
    .map((id) => `${id}:${state.powerups[id] || 0}:${canUsePowerup(id, api.game) ? 1 : 0}`)
    .join("|");
  if (sig === powerSig && box.childElementCount) return;
  powerSig = sig;
  box.innerHTML = "";
  const left = document.createElement("div");
  const right = document.createElement("div");
  left.className = "pow-rail";
  right.className = "pow-rail";
  ids.forEach((id, index) => {
    const def = POWERUPS[id];
    const n = state.powerups[id] || 0;
    const btn = document.createElement("button");
    btn.className = "pow";
    btn.disabled = !canUsePowerup(id, api.game);
    btn.title = def.desc;
    btn.setAttribute("aria-label", `${def.name}, ${n} left`);
    btn.innerHTML = `<img src="./icons/pow-${id}.jpg" alt="" /><i>${n}</i>`;
    btn.addEventListener("click", () => {
      unlockAudio();
      api.usePowerup(id);
    });
    (index < 3 ? left : right).appendChild(btn);
  });
  box.append(left, right);
}

function showComplete(result, unlocked) {
  reviewing = false;
  const overlay = screens.overlay;
  overlay.classList.remove("hidden");
  overlay.innerHTML = `
    <div class="card">
      <p class="eyebrow">Level ${result.level} clear</p>
      <h2>${starsGlyph(result.stars)}</h2>
      <ul class="stats">
        <li><span>Score</span><b>${result.score}</b></li>
        <li><span>Moves</span><b>${result.attempts}</b></li>
        <li><span>Blocked</span><b>${result.blocked}</b></li>
        <li><span>Accuracy</span><b>${result.accuracy}%</b></li>
        <li><span>Time</span><b>${formatTime(result.elapsedMs)}</b></li>
      </ul>
      ${unlocked?.length ? `<p class="unlock">Unlocked: ${unlocked.map((a) => a.name).join(", ")}</p>` : ""}
      <div class="row">
        <button id="btn-review" class="ghost">Review</button>
        <button id="btn-share" class="ghost">Share</button>
        <button id="btn-next" class="primary">Next</button>
      </div>
      <p class="hint" id="auto-hint">Next maze in a moment…</p>
    </div>`;
  $("btn-next").onclick = () => {
    clearTimeout(autoNextTimer);
    api.nextLevel();
  };
  $("btn-review").onclick = () => {
    reviewing = true;
    clearTimeout(autoNextTimer);
    $("auto-hint").textContent = "Reviewing performance. Continue when ready.";
  };
  $("btn-share").onclick = () => shareResult(result);
  if (result.mode !== "daily" && result.mode !== "weekly") {
    autoNextTimer = setTimeout(() => {
      if (!reviewing) api.nextLevel();
    }, 4200);
  } else {
    $("auto-hint").textContent = "Challenge complete.";
    $("btn-next").textContent = "Menu";
  }
}

function showFail(reason, unlocked) {
  clearTimeout(autoNextTimer);
  const overlay = screens.overlay;
  overlay.classList.remove("hidden");
  overlay.innerHTML = `
    <div class="card">
      <p class="eyebrow">Run ended</p>
      <h2>${reason}</h2>
      <p>Score ${api.game.sessionScore} · Cleared ${api.game.sessionClears}</p>
      ${unlocked?.length ? `<p class="unlock">Unlocked: ${unlocked.map((a) => a.name).join(", ")}</p>` : ""}
      <div class="row">
        <button id="btn-retry" class="primary">Try again</button>
        <button id="btn-menu" class="ghost">Menu</button>
      </div>
    </div>`;
  $("btn-retry").onclick = () => api.startMode(api.game.mode);
  $("btn-menu").onclick = () => {
    api.game.phase = "menu";
    showScreen("menu");
    hideOverlay();
    renderMenu();
  };
}

async function shareResult(result) {
  const text = `INFINITE MAZE · ${modeById(result.mode).name} L${result.level} · ${starsGlyph(result.stars)} · ${result.score} pts · ${result.attempts} moves`;
  try {
    if (navigator.share) await navigator.share({ title: "INFINITE MAZE", text });
    else {
      await navigator.clipboard.writeText(text);
      $("auto-hint").textContent = "Result copied.";
    }
  } catch {
    /* cancelled */
  }
}

function renderMenu() {
  $("stat-best").textContent = String(state.records.bestScore);
  $("stat-level").textContent = String(state.records.highestLevel);
  $("stat-streak").textContent = String(state.records.bestStreak);
  const dailyDone = state.stats.lastDailyDate === todayKey();
  $("daily-status").title = dailyDone ? "Daily complete" : "Daily ready";
  $("daily-status").classList.toggle("done", dailyDone);

  const grid = $("mode-grid");
  grid.innerHTML = "";
  for (const mode of MODES) {
    const btn = document.createElement("button");
    btn.className = `mode mode-${mode.id}`;
    btn.title = `${mode.name}. ${mode.blurb}`;
    btn.setAttribute("aria-label", `${mode.name}. ${mode.blurb}`);
    btn.innerHTML = `<img src="${mode.icon}" alt="" /><strong>${mode.short}</strong>`;
    btn.onclick = () => {
      unlockAudio();
      sfx("click", state.settings.sound);
      if (!state.seenTutorial) {
        showTutorial(() => api.startMode(mode.id));
      } else api.startMode(mode.id);
    };
    grid.appendChild(btn);
  }
}

function showTutorial(done) {
  screens.overlay.classList.remove("hidden");
  screens.overlay.innerHTML = `
    <div class="card">
      <p class="eyebrow">How to play</p>
      <h2>Memorize. Then walk blind.</h2>
      <p>Study the maze while it is visible. When it vanishes, the target vanishes too. Walk from memory. The player turns red as you get closer. Every step counts, even bumps.</p>
      <div class="row">
        <button id="btn-go" class="primary">Start</button>
      </div>
    </div>`;
  $("btn-go").onclick = () => {
    state.seenTutorial = true;
    saveState(state);
    hideOverlay();
    done();
  };
}

function renderStats() {
  const s = state.stats;
  screens.overlay.classList.remove("hidden");
  screens.overlay.innerHTML = `
    <div class="card wide">
      <p class="eyebrow">Records</p>
      <h2>Your memory trail</h2>
      <ul class="stats">
        <li><span>Levels cleared</span><b>${s.levelsCompleted}</b></li>
        <li><span>Best score</span><b>${state.records.bestScore}</b></li>
        <li><span>Highest level</span><b>${state.records.highestLevel}</b></li>
        <li><span>Best streak</span><b>${state.records.bestStreak}</b></li>
        <li><span>Daily streak</span><b>${s.dailyStreak}</b></li>
        <li><span>Accuracy</span><b>${s.totalAttempts ? Math.round((s.totalSuccessful / s.totalAttempts) * 1000) / 10 : 0}%</b></li>
        <li><span>Time Attack best</span><b>${state.records.timeAttackBest}</b></li>
      </ul>
      <div class="row"><button id="btn-close" class="primary">Close</button></div>
    </div>`;
  $("btn-close").onclick = hideOverlay;
}

function renderAchievements() {
  screens.overlay.classList.remove("hidden");
  const items = ACHIEVEMENTS.map((a) => {
    const got = state.achievements.includes(a.id);
    return `<li class="${got ? "got" : ""}"><b>${a.name}</b><span>${a.desc}</span></li>`;
  }).join("");
  screens.overlay.innerHTML = `
    <div class="card wide">
      <p class="eyebrow">Milestones</p>
      <h2>Achievements</h2>
      <ul class="achs">${items}</ul>
      <div class="row"><button id="btn-close" class="primary">Close</button></div>
    </div>`;
  $("btn-close").onclick = hideOverlay;
}

function renderSettings() {
  screens.overlay.classList.remove("hidden");
  const unlocked = THEMES.filter((t) => state.records.highestLevel >= t.unlock || t.unlock === 0);
  screens.overlay.innerHTML = `
    <div class="card wide">
      <p class="eyebrow">Settings</p>
      <h2>Comfort</h2>
      <label class="toggle"><input type="checkbox" id="set-sound" ${state.settings.sound ? "checked" : ""}/> Sound</label>
      <label class="toggle"><input type="checkbox" id="set-music" ${state.settings.music ? "checked" : ""}/> Music</label>
      <label class="toggle"><input type="checkbox" id="set-haptics" ${state.settings.haptics ? "checked" : ""}/> Haptics</label>
      <label class="toggle"><input type="checkbox" id="set-trail" ${state.settings.showTrail ? "checked" : ""}/> Show faint trail</label>
      <label class="toggle"><input type="checkbox" id="set-light" ${state.settings.theme === "light" ? "checked" : ""}/> Light theme</label>
      <p class="hint">Visual themes unlock as you climb.</p>
      <div class="themes" id="theme-row"></div>
      <div class="row"><button id="btn-close" class="primary">Close</button></div>
    </div>`;
  const row = $("theme-row");
  for (const t of THEMES) {
    const b = document.createElement("button");
    b.className = "ghost";
    b.disabled = !unlocked.includes(t);
    b.textContent = t.unlock ? `${t.name} · L${t.unlock}` : t.name;
    b.onclick = () => {
      state.settings.visualTheme = t.id;
      state.settings.theme = t.id === "paper" ? "light" : "dark";
      applyTheme();
      saveState(state);
    };
    row.appendChild(b);
  }
  $("set-sound").onchange = (e) => {
    state.settings.sound = e.target.checked;
    saveState(state);
  };
  $("set-music").onchange = (e) => {
    state.settings.music = e.target.checked;
    setMusic(state.settings.music);
    saveState(state);
  };
  $("set-haptics").onchange = (e) => {
    state.settings.haptics = e.target.checked;
    saveState(state);
  };
  $("set-trail").onchange = (e) => {
    state.settings.showTrail = e.target.checked;
    api.game.showTrail = e.target.checked;
    saveState(state);
  };
  $("set-light").onchange = (e) => {
    state.settings.theme = e.target.checked ? "light" : "dark";
    if (!state.settings.visualTheme || state.settings.visualTheme === "midnight" || state.settings.visualTheme === "paper") {
      state.settings.visualTheme = e.target.checked ? "paper" : "midnight";
    }
    applyTheme();
    saveState(state);
  };
  $("btn-close").onclick = hideOverlay;
}

$("btn-stats").onclick = renderStats;
$("btn-achs").onclick = renderAchievements;
$("btn-settings").onclick = renderSettings;
$("btn-pause").onclick = () => {
  if (api.game.phase !== "play" && api.game.phase !== "preview") return;
  api.game.paused = !api.game.paused;
  updateHud();
};
$("btn-quit").onclick = () => {
  clearTimeout(autoNextTimer);
  api.game.phase = "menu";
  showScreen("menu");
  hideOverlay();
  renderMenu();
};

document.querySelectorAll("[data-dir]").forEach((btn) => {
  const fire = (e) => {
    e.preventDefault();
    unlockAudio();
    input.emit(btn.dataset.dir);
  };
  btn.addEventListener("pointerdown", fire);
});

window.addEventListener("resize", () => renderer.resize());

function loop(now) {
  api.tick(now);
  if (!screens.game.classList.contains("hidden")) {
    try {
      const pal = paletteFor(state.settings.theme, state.settings.visualTheme);
      renderer.draw(api.game, pal, now);
    } catch (err) {
      console.error(err);
    }
    if (api.game.phase === "preview" || api.game.mode === "time") updateHud();
    else if (api.game.phase === "play") {
      const h = api.hud();
      $("hud-timer").textContent = formatTime(h.timer);
    }
  }
  requestAnimationFrame(loop);
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

renderMenu();
setMusic(state.settings.music);
requestAnimationFrame(loop);

const boot = new URLSearchParams(location.search).get("play");
if (boot) {
  state.seenTutorial = true;
  api.startMode(boot);
}
if (new URLSearchParams(location.search).has("debug")) {
  window.__INFINITE_MAZE__ = api;
}
