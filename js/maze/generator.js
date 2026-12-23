import { createRng, pick, shuffle } from "../rng.js";
import { DIRS, DIR_LIST, analyzeMaze, isSolvable, mazeSignature, neighbors } from "./pathfinding.js";

function emptyGrid(width, height) {
  return Array.from({ length: height }, () => Array(width).fill(0));
}

function carve(cells, x, y, dir) {
  const d = DIRS[dir];
  cells[y][x] |= d.bit;
  cells[y + d.dy][x + d.dx] |= DIRS[d.opp].bit;
}

function unvisitedNeighbors(cells, width, height, x, y, visited) {
  const out = [];
  for (const dir of DIR_LIST) {
    const d = DIRS[dir];
    const nx = x + d.dx;
    const ny = y + d.dy;
    if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
    if (!visited[ny][nx]) out.push({ x: nx, y: ny, dir });
  }
  return out;
}

/** Randomized depth-first search (recursive backtracker). Produces a perfect maze. */
function carvePerfectMaze(width, height, rng) {
  const cells = emptyGrid(width, height);
  const visited = Array.from({ length: height }, () => Array(width).fill(false));
  const sx = Math.floor(rng() * width);
  const sy = Math.floor(rng() * height);
  const stack = [{ x: sx, y: sy }];
  visited[sy][sx] = true;

  while (stack.length) {
    const cur = stack[stack.length - 1];
    const opts = unvisitedNeighbors(cells, width, height, cur.x, cur.y, visited);
    if (!opts.length) {
      stack.pop();
      continue;
    }
    const next = pick(rng, opts);
    carve(cells, cur.x, cur.y, next.dir);
    visited[next.y][next.x] = true;
    stack.push({ x: next.x, y: next.y });
  }
  return cells;
}

function braidDeadEnds(maze, rng, braidChance) {
  if (braidChance <= 0) return;
  const dead = [];
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      if (neighbors(maze, x, y).length === 1) dead.push({ x, y });
    }
  }
  for (const cell of shuffle(rng, dead)) {
    if (rng() > braidChance) continue;
    const closed = [];
    for (const dir of DIR_LIST) {
      const d = DIRS[dir];
      const nx = cell.x + d.dx;
      const ny = cell.y + d.dy;
      if (nx < 0 || ny < 0 || nx >= maze.width || ny >= maze.height) continue;
      if ((maze.cells[cell.y][cell.x] & d.bit) === 0) closed.push(dir);
    }
    if (!closed.length) continue;
    carve(maze.cells, cell.x, cell.y, pick(rng, closed));
  }
}

function addExtraLoops(maze, rng, extraLoops) {
  for (let i = 0; i < extraLoops; i++) {
    const x = Math.floor(rng() * maze.width);
    const y = Math.floor(rng() * maze.height);
    const closed = [];
    for (const dir of DIR_LIST) {
      const d = DIRS[dir];
      const nx = x + d.dx;
      const ny = y + d.dy;
      if (nx < 0 || ny < 0 || nx >= maze.width || ny >= maze.height) continue;
      if ((maze.cells[y][x] & d.bit) === 0) closed.push(dir);
    }
    if (closed.length) carve(maze.cells, x, y, pick(rng, closed));
  }
}

function placeEndpoints(maze, rng, preferFar) {
  const candidates = [];
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      candidates.push({ x, y });
    }
  }
  const start = pick(rng, candidates);
  let best = null;
  let bestScore = -1;
  const samples = Math.min(candidates.length, 18 + maze.width);
  for (let i = 0; i < samples; i++) {
    const c = pick(rng, candidates);
    if (c.x === start.x && c.y === start.y) continue;
    const manh = Math.abs(c.x - start.x) + Math.abs(c.y - start.y);
    const edge = (c.x === 0 || c.y === 0 || c.x === maze.width - 1 || c.y === maze.height - 1) ? 2 : 0;
    const score = preferFar ? manh * 3 + edge + rng() : manh + rng() * 4;
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  maze.start = start;
  maze.target = best || { x: maze.width - 1, y: 0 };
  if (maze.start.x === maze.target.x && maze.start.y === maze.target.y) {
    maze.target = {
      x: maze.start.x === maze.width - 1 ? 0 : maze.width - 1,
      y: maze.start.y === maze.height - 1 ? 0 : maze.height - 1,
    };
  }
}

function addOneWays(maze, rng, count) {
  maze.oneWay = { blocked: new Set(), arrows: [] };
  if (count <= 0) return;
  const passages = [];
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      for (const dir of ["e", "s"]) {
        const d = DIRS[dir];
        const nx = x + d.dx;
        const ny = y + d.dy;
        if (nx >= maze.width || ny >= maze.height) continue;
        if (maze.cells[y][x] & d.bit) passages.push({ x, y, dir, nx, ny });
      }
    }
  }
  const chosen = shuffle(rng, passages).slice(0, count);
  for (const p of chosen) {
    const reverse = rng() < 0.5;
    if (reverse) {
      maze.oneWay.blocked.add(`${p.nx},${p.ny},${DIRS[p.dir].opp}`);
      maze.oneWay.arrows.push({ x: p.nx, y: p.ny, dir: p.dir });
    } else {
      maze.oneWay.blocked.add(`${p.x},${p.y},${p.dir}`);
      maze.oneWay.arrows.push({ x: p.x, y: p.y, dir: DIRS[p.dir].opp });
    }
    if (!isSolvable(maze)) {
      if (reverse) maze.oneWay.blocked.delete(`${p.nx},${p.ny},${DIRS[p.dir].opp}`);
      else maze.oneWay.blocked.delete(`${p.x},${p.y},${p.dir}`);
      maze.oneWay.arrows.pop();
    }
  }
}

export function generateMaze(options) {
  const {
    width,
    height,
    seed,
    braidChance = 0.25,
    extraLoops = 0,
    oneWayCount = 0,
    preferFar = true,
    recentSignatures = [],
  } = options;

  let attempt = 0;
  let maze;
  let usedSeed = seed >>> 0;

  while (attempt < 12) {
    const rng = createRng(usedSeed + attempt * 9973);
    const cells = carvePerfectMaze(width, height, rng);
    maze = {
      width,
      height,
      cells,
      start: { x: 0, y: 0 },
      target: { x: width - 1, y: height - 1 },
      seed: usedSeed,
      oneWay: { blocked: new Set(), arrows: [] },
    };
    braidDeadEnds(maze, rng, braidChance);
    addExtraLoops(maze, rng, extraLoops);
    placeEndpoints(maze, rng, preferFar);
    addOneWays(maze, rng, oneWayCount);
    const sig = mazeSignature(maze);
    maze.signature = sig;
    maze.metrics = analyzeMaze(maze);
    if (maze.metrics.solvable && !recentSignatures.includes(sig)) break;
    attempt++;
    usedSeed = (usedSeed + 0x9e3779b9) >>> 0;
  }

  if (!maze.metrics.solvable) {
    maze.oneWay = { blocked: new Set(), arrows: [] };
    maze.metrics = analyzeMaze(maze);
  }
  return maze;
}

export function cloneMaze(maze) {
  return {
    ...maze,
    cells: maze.cells.map((row) => row.slice()),
    start: { ...maze.start },
    target: { ...maze.target },
    oneWay: {
      blocked: new Set(maze.oneWay?.blocked || []),
      arrows: (maze.oneWay?.arrows || []).map((a) => ({ ...a })),
    },
    metrics: { ...maze.metrics },
  };
}
