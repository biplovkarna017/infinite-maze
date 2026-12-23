import { DIRS } from "./maze/pathfinding.js";

const PALETTES = {
  midnight: {
    bg: "#07090f",
    bg2: "#121826",
    wall: "#f0d59a",
    wallCore: "#fff4d2",
    wallGlow: "rgba(232, 195, 106, 0.55)",
    floor: "rgba(255, 236, 190, 0.035)",
    player: "#8be0ff",
    playerCore: "#f4fdff",
    playerGlow: "rgba(125, 211, 252, 0.55)",
    target: "#ffd36a",
    targetGlow: "rgba(255, 196, 84, 0.55)",
    trail: "rgba(125,211,252,0.2)",
    bound: "rgba(240, 213, 154, 0.28)",
    arrow: "#ffd36a",
    dust: "rgba(246, 237, 216, 0.35)",
    vignette: "rgba(0,0,0,0.42)",
    frame: "rgba(240, 213, 154, 0.55)",
  },
  paper: {
    bg: "#e7d7b8",
    bg2: "#f3e6cc",
    wall: "#2a2318",
    wallCore: "#1a150f",
    wallGlow: "rgba(42, 35, 24, 0.18)",
    floor: "rgba(42, 35, 24, 0.05)",
    player: "#0b5f7a",
    playerCore: "#f4fdff",
    playerGlow: "rgba(15, 110, 140, 0.38)",
    target: "#9a3f08",
    targetGlow: "rgba(180, 83, 9, 0.38)",
    trail: "rgba(15,110,140,0.16)",
    bound: "rgba(42, 35, 24, 0.38)",
    arrow: "#9a3f08",
    dust: "rgba(72, 52, 28, 0.16)",
    vignette: "rgba(92, 64, 28, 0.16)",
    frame: "rgba(42, 35, 24, 0.55)",
  },
  ember: {
    bg: "#120b09",
    bg2: "#221512",
    wall: "#f0b089",
    wallCore: "#ffe1cc",
    wallGlow: "rgba(240, 176, 137, 0.5)",
    floor: "rgba(255, 220, 190, 0.04)",
    player: "#fb7185",
    playerCore: "#fff1f3",
    playerGlow: "rgba(251, 113, 133, 0.5)",
    target: "#fde68a",
    targetGlow: "rgba(253, 230, 138, 0.5)",
    trail: "rgba(251,113,133,0.2)",
    bound: "rgba(240,176,137,0.28)",
    arrow: "#fde68a",
    dust: "rgba(248, 230, 216, 0.32)",
    vignette: "rgba(0,0,0,0.42)",
    frame: "rgba(240, 176, 137, 0.55)",
  },
  tide: {
    bg: "#061116",
    bg2: "#0d222b",
    wall: "#9ad7d0",
    wallCore: "#e7fffb",
    wallGlow: "rgba(154, 215, 208, 0.5)",
    floor: "rgba(180, 255, 245, 0.04)",
    player: "#5eead4",
    playerCore: "#f0fffc",
    playerGlow: "rgba(94, 234, 212, 0.5)",
    target: "#fcd34d",
    targetGlow: "rgba(252, 211, 77, 0.5)",
    trail: "rgba(94,234,212,0.2)",
    bound: "rgba(154,215,208,0.28)",
    arrow: "#fcd34d",
    dust: "rgba(230, 247, 244, 0.32)",
    vignette: "rgba(0,0,0,0.42)",
    frame: "rgba(154, 215, 208, 0.55)",
  },
  orchid: {
    bg: "#0e0b14",
    bg2: "#1c1626",
    wall: "#d8b4fe",
    wallCore: "#f6e9ff",
    wallGlow: "rgba(216, 180, 254, 0.5)",
    floor: "rgba(230, 210, 255, 0.04)",
    player: "#c4b5fd",
    playerCore: "#f7f3ff",
    playerGlow: "rgba(196, 181, 253, 0.5)",
    target: "#f9a8d4",
    targetGlow: "rgba(249, 168, 212, 0.5)",
    trail: "rgba(196,181,253,0.2)",
    bound: "rgba(216,180,254,0.28)",
    arrow: "#f9a8d4",
    dust: "rgba(243, 232, 255, 0.32)",
    vignette: "rgba(0,0,0,0.42)",
    frame: "rgba(216, 180, 254, 0.55)",
  },
};

export function paletteFor(theme, visualTheme) {
  if (visualTheme && PALETTES[visualTheme]) return PALETTES[visualTheme];
  return theme === "light" ? PALETTES.paper : PALETTES.midnight;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext("2d");
  let cssW = 0;
  let cssH = 0;
  let dpr = 1;
  let wallAlpha = 1;
  let hideAt = 0;
  const dust = Array.from({ length: 46 }, (_, i) => ({
    x: (i * 97) % 1000,
    y: (i * 53) % 1000,
    r: 0.6 + (i % 5) * 0.25,
    s: 0.08 + (i % 7) * 0.02,
  }));

  function resize() {
    const host = canvas.parentElement || canvas;
    const rect = host.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const nextW = Math.floor(rect.width);
    const nextH = Math.floor(rect.height);
    if (nextW < 8 || nextH < 8) return false;
    if (nextW === cssW && nextH === cssH && canvas.width === Math.floor(nextW * dpr)) return true;
    cssW = nextW;
    cssH = nextH;
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }

  function layout(maze) {
    const mobile = cssW < 520;
    const padX = mobile ? 62 : 68;
    const padTop = mobile ? 70 : 78;
    const padBot = mobile ? 132 : 96;
    const cell = Math.max(
      8,
      Math.floor(Math.min((cssW - padX * 2) / maze.width, (cssH - padTop - padBot) / maze.height))
    );
    const ox = Math.floor((cssW - cell * maze.width) / 2);
    const oy = Math.floor(padTop + (cssH - padTop - padBot - cell * maze.height) / 2);
    return { cell, ox, oy };
  }

  function drawAtmosphere(pal, now, hidden) {
    const g = ctx.createRadialGradient(cssW * 0.5, cssH * 0.42, 20, cssW * 0.5, cssH * 0.5, Math.max(cssW, cssH) * 0.72);
    g.addColorStop(0, pal.bg2);
    g.addColorStop(1, pal.bg);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cssW, cssH);

    ctx.fillStyle = pal.dust;
    for (const p of dust) {
      const x = ((p.x + now * p.s) % (cssW + 20)) - 10;
      const y = ((p.y + now * p.s * 0.35) % (cssH + 20)) - 10;
      ctx.globalAlpha = hidden ? 0.55 : 0.28;
      ctx.beginPath();
      ctx.arc(x, y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const vig = ctx.createRadialGradient(cssW / 2, cssH / 2, Math.min(cssW, cssH) * 0.18, cssW / 2, cssH / 2, Math.max(cssW, cssH) * 0.74);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, hidden ? pal.vignette : pal.vignette.replace("0.42", "0.22").replace("0.16", "0.1"));
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, cssW, cssH);
  }

  function drawFrame(ox, oy, w, h, pal, hidden) {
    ctx.strokeStyle = hidden ? pal.frame : pal.bound;
    ctx.lineWidth = hidden ? 2.2 : 1.5;
    ctx.strokeRect(ox - 3, oy - 3, w + 6, h + 6);
    const arm = Math.min(18, Math.max(10, w * 0.08));
    ctx.lineWidth = 2.4;
    const corners = [
      [ox - 3, oy - 3, 1, 1],
      [ox + w + 3, oy - 3, -1, 1],
      [ox - 3, oy + h + 3, 1, -1],
      [ox + w + 3, oy + h + 3, -1, -1],
    ];
    for (const [x, y, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(x, y + sy * arm);
      ctx.lineTo(x, y);
      ctx.lineTo(x + sx * arm, y);
      ctx.stroke();
    }
  }

  function drawFloor(maze, pal, ox, oy, cell) {
    ctx.fillStyle = pal.floor;
    for (let y = 0; y < maze.height; y++) {
      for (let x = 0; x < maze.width; x++) {
        if ((x + y) % 2 === 0) ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell);
      }
    }
  }

  function drawWalls(maze, pal, vis, player, alpha) {
    const { cell, ox, oy } = layout(maze);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.shadowColor = pal.wallGlow;
    ctx.shadowBlur = vis.mode === "full" ? 10 : 6;

    const showAll = vis.mode === "full" || alpha > 0.02;
    const nearby = vis.mode === "nearby";

    for (let y = 0; y < maze.height; y++) {
      for (let x = 0; x < maze.width; x++) {
        const near = nearby && Math.abs(x - player.x) <= 1 && Math.abs(y - player.y) <= 1;
        if (!showAll && !near) continue;
        if (nearby && !near && vis.mode !== "full") continue;
        const px = ox + x * cell;
        const py = oy + y * cell;
        const bits = maze.cells[y][x];
        ctx.strokeStyle = pal.wall;
        ctx.lineWidth = Math.max(2.4, cell * 0.11);
        ctx.beginPath();
        if ((bits & 1) === 0) {
          ctx.moveTo(px, py);
          ctx.lineTo(px + cell, py);
        }
        if ((bits & 8) === 0) {
          ctx.moveTo(px, py);
          ctx.lineTo(px, py + cell);
        }
        if (x === maze.width - 1 && (bits & 2) === 0) {
          ctx.moveTo(px + cell, py);
          ctx.lineTo(px + cell, py + cell);
        }
        if (y === maze.height - 1 && (bits & 4) === 0) {
          ctx.moveTo(px, py + cell);
          ctx.lineTo(px + cell, py + cell);
        }
        ctx.stroke();
      }
    }

    ctx.shadowBlur = 0;
    ctx.strokeStyle = pal.wallCore;
    ctx.lineWidth = Math.max(1, cell * 0.035);
    ctx.globalAlpha = alpha * 0.55;
    for (let y = 0; y < maze.height; y++) {
      for (let x = 0; x < maze.width; x++) {
        const near = nearby && Math.abs(x - player.x) <= 1 && Math.abs(y - player.y) <= 1;
        if (vis.mode === "nearby" && !near) continue;
        if (vis.mode === "hidden" && alpha <= 0.02) continue;
        const px = ox + x * cell;
        const py = oy + y * cell;
        const bits = maze.cells[y][x];
        ctx.beginPath();
        if ((bits & 1) === 0) {
          ctx.moveTo(px, py);
          ctx.lineTo(px + cell, py);
        }
        if ((bits & 8) === 0) {
          ctx.moveTo(px, py);
          ctx.lineTo(px, py + cell);
        }
        if (x === maze.width - 1 && (bits & 2) === 0) {
          ctx.moveTo(px + cell, py);
          ctx.lineTo(px + cell, py + cell);
        }
        if (y === maze.height - 1 && (bits & 4) === 0) {
          ctx.moveTo(px, py + cell);
          ctx.lineTo(px + cell, py + cell);
        }
        ctx.stroke();
      }
    }

    if ((vis.mode === "full" || alpha > 0.4) && maze.oneWay?.arrows?.length) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pal.arrow;
      for (const a of maze.oneWay.arrows) {
        const cx = ox + a.x * cell + cell / 2;
        const cy = oy + a.y * cell + cell / 2;
        const d = DIRS[a.dir];
        ctx.beginPath();
        ctx.moveTo(cx + d.dx * cell * 0.22, cy + d.dy * cell * 0.22);
        ctx.lineTo(cx - d.dx * cell * 0.12 - d.dy * cell * 0.1, cy - d.dy * cell * 0.12 + d.dx * cell * 0.1);
        ctx.lineTo(cx - d.dx * cell * 0.12 + d.dy * cell * 0.1, cy - d.dy * cell * 0.12 - d.dx * cell * 0.1);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function markerUnit(cell, hidden) {
    return hidden ? Math.max(cell, 30) : Math.max(cell, 22);
  }

  function drawBeacon(x, y, cell, pal, now, close, hidden) {
    const unit = markerUnit(cell, hidden);
    const speed = close ? 180 : 280;
    const pulse = 0.5 + 0.5 * Math.sin(now / speed);
    for (let i = 0; i < 3; i++) {
      const t = ((now / 900) + i / 3) % 1;
      ctx.beginPath();
      ctx.strokeStyle = pal.target;
      ctx.globalAlpha = (1 - t) * 0.5;
      ctx.lineWidth = 1.8;
      ctx.arc(x, y, unit * (0.22 + t * 0.48), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, unit * 0.7);
    glow.addColorStop(0, pal.targetGlow);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, unit * (0.5 + pulse * 0.08), 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.strokeStyle = pal.target;
    ctx.lineWidth = Math.max(2.4, unit * 0.08);
    ctx.arc(x, y, unit * 0.24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.fillStyle = pal.target;
    ctx.arc(x, y, unit * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  function hexRgb(hex) {
    const n = hex.replace("#", "");
    return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
  }

  function mixRgb(a, b, t) {
    return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;
  }

  function drawSpark(x, y, cell, pal, now, hidden, heat) {
    const unit = markerUnit(cell, hidden);
    const pulse = 0.5 + 0.5 * Math.sin(now / 240);
    const body = mixRgb(hexRgb(pal.player), [220, 48, 58], heat);
    const glowCol = mixRgb(hexRgb(pal.player), [255, 72, 72], heat);
    const glowRgba = `rgba(${glowCol.slice(4, -1)}, ${0.42 + heat * 0.28})`;
    if (hidden) {
      const spot = ctx.createRadialGradient(x, y, unit * 0.2, x, y, unit * 2.4);
      spot.addColorStop(0, glowRgba);
      spot.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = spot;
      ctx.beginPath();
      ctx.arc(x, y, unit * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    const glow = ctx.createRadialGradient(x, y, 2, x, y, unit * 0.8);
    glow.addColorStop(0, glowRgba);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, unit * (0.56 + pulse * 0.06), 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.fillStyle = body;
    ctx.arc(x, y, unit * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.fillStyle = pal.playerCore;
    ctx.arc(x - unit * 0.05, y - unit * 0.05, unit * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  function draw(game, pal, now) {
    if (!resize()) return;
    const vis = game.visibility || { mode: "hidden" };
    const hidden = vis.mode === "hidden" && game.phase !== "preview";
    const clock = performance.now();
    if (vis.mode === "full" || game.phase === "preview" || vis.mode === "nearby") {
      hideAt = 0;
      wallAlpha = 1;
    } else {
      if (!hideAt) hideAt = clock;
      wallAlpha = Math.max(0, 1 - (clock - hideAt) / 420);
    }

    drawAtmosphere(pal, now, hidden);
    if (!game.maze) return;

    const maze = game.maze;
    const { cell, ox, oy } = layout(maze);

    if (wallAlpha > 0.05) drawFloor(maze, pal, ox, oy, cell);

    drawFrame(ox, oy, maze.width * cell, maze.height * cell, pal, hidden && wallAlpha < 0.2);

    if (game.showTrail && game.trail?.length) {
      ctx.fillStyle = pal.trail;
      for (const p of game.trail) {
        ctx.beginPath();
        ctx.arc(ox + p.x * cell + cell / 2, oy + p.y * cell + cell / 2, cell * 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (wallAlpha > 0.02 || vis.mode === "nearby") {
      drawWalls(maze, pal, vis.mode === "nearby" ? vis : { mode: wallAlpha > 0.02 ? "full" : vis.mode }, game.player, vis.mode === "nearby" ? 1 : wallAlpha);
    }

    const tx = ox + maze.target.x * cell + cell / 2;
    const ty = oy + maze.target.y * cell + cell / 2;
    const dist = Math.abs(game.player.x - maze.target.x) + Math.abs(game.player.y - maze.target.y);
    const showTarget = game.phase === "preview" || game.phase === "complete";
    if (showTarget) drawBeacon(tx, ty, cell, pal, now, dist <= 2, hidden && wallAlpha < 0.2);

    const px = ox + game.drawPos.x * cell + cell / 2;
    const py = oy + game.drawPos.y * cell + cell / 2;
    const bump = game.bump;
    let bx = px;
    let by = py;
    if (bump && now < bump.until) {
      const t = 1 - (bump.until - now) / 140;
      const mag = Math.sin(t * Math.PI) * cell * 0.18;
      bx += bump.dx * mag;
      by += bump.dy * mag;
    }
    const span = Math.max(game.startDist || dist, 1);
    const heat = game.phase === "play" ? Math.max(0, Math.min(1, 1 - dist / span)) : 0;
    drawSpark(bx, by, cell, pal, now, hidden && wallAlpha < 0.2, heat);

    if (game.hintUntil && now < game.hintUntil) {
      const dx = Math.sign(maze.target.x - game.player.x);
      const dy = Math.sign(maze.target.y - game.player.y);
      ctx.strokeStyle = pal.target;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + dx * cell * 0.7, by + dy * cell * 0.7);
      ctx.stroke();
    }

  }

  resize();
  if (typeof ResizeObserver !== "undefined") {
    const ro = new ResizeObserver(() => resize());
    ro.observe(canvas.parentElement || canvas);
  }
  return { resize, draw, layout };
}
