export const DIRS = {
  n: { dx: 0, dy: -1, bit: 1, opp: "s" },
  e: { dx: 1, dy: 0, bit: 2, opp: "w" },
  s: { dx: 0, dy: 1, bit: 4, opp: "n" },
  w: { dx: -1, dy: 0, bit: 8, opp: "e" },
};

export const DIR_LIST = ["n", "e", "s", "w"];

export function inBounds(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.width && y < maze.height;
}

export function canMove(maze, x, y, dir) {
  const d = DIRS[dir];
  const nx = x + d.dx;
  const ny = y + d.dy;
  if (!inBounds(maze, nx, ny)) return false;
  const cell = maze.cells[y][x];
  if ((cell & d.bit) === 0) return false;
  if (maze.oneWay) {
    const key = `${x},${y},${dir}`;
    if (maze.oneWay.blocked && maze.oneWay.blocked.has(key)) return false;
  }
  return true;
}

export function neighbors(maze, x, y) {
  const out = [];
  for (const dir of DIR_LIST) {
    if (canMove(maze, x, y, dir)) {
      const d = DIRS[dir];
      out.push({ x: x + d.dx, y: y + d.dy, dir });
    }
  }
  return out;
}

/** BFS shortest path. Used internally for validation and scoring only. */
export function shortestPath(maze, start, goal) {
  const key = (x, y) => y * maze.width + x;
  const prev = new Int32Array(maze.width * maze.height).fill(-1);
  const seen = new Uint8Array(maze.width * maze.height);
  const qx = [start.x];
  const qy = [start.y];
  seen[key(start.x, start.y)] = 1;
  let qi = 0;
  while (qi < qx.length) {
    const x = qx[qi];
    const y = qy[qi];
    qi++;
    if (x === goal.x && y === goal.y) break;
    for (const n of neighbors(maze, x, y)) {
      const k = key(n.x, n.y);
      if (seen[k]) continue;
      seen[k] = 1;
      prev[k] = key(x, y);
      qx.push(n.x);
      qy.push(n.y);
    }
  }
  const gk = key(goal.x, goal.y);
  if (!seen[gk]) return null;
  const path = [];
  let cur = gk;
  while (cur !== -1) {
    const x = cur % maze.width;
    const y = Math.floor(cur / maze.width);
    path.push({ x, y });
    if (x === start.x && y === start.y) break;
    cur = prev[cur];
  }
  path.reverse();
  return path;
}

export function isSolvable(maze) {
  return shortestPath(maze, maze.start, maze.target) !== null;
}

export function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

export function analyzeMaze(maze) {
  const path = shortestPath(maze, maze.start, maze.target);
  let deadEnds = 0;
  let intersections = 0;
  let corridors = 0;
  let openPassages = 0;
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      const deg = neighbors(maze, x, y).length;
      if (deg === 1) deadEnds++;
      else if (deg >= 3) intersections++;
      else if (deg === 2) corridors++;
      openPassages += deg;
    }
  }
  openPassages /= 2;
  let turns = 0;
  if (path && path.length >= 3) {
    for (let i = 2; i < path.length; i++) {
      const a = path[i - 2];
      const b = path[i - 1];
      const c = path[i];
      if (a.x !== c.x && a.y !== c.y) turns++;
      else if ((b.x - a.x !== c.x - b.x) || (b.y - a.y !== c.y - b.y)) turns++;
    }
  }
  const complexity =
    (path ? path.length : 0) * 1.4 +
    deadEnds * 1.1 +
    intersections * 1.6 +
    turns * 1.8 +
    maze.width * maze.height * 0.15;
  return {
    solvable: !!path,
    pathLength: path ? path.length - 1 : Infinity,
    deadEnds,
    intersections,
    corridors,
    openPassages,
    turns,
    complexity,
    manhattan: manhattan(maze.start, maze.target),
  };
}

export function mazeSignature(maze) {
  let s = `${maze.width}x${maze.height}|${maze.start.x},${maze.start.y}|${maze.target.x},${maze.target.y}|`;
  for (let y = 0; y < maze.height; y++) {
    for (let x = 0; x < maze.width; x++) {
      s += maze.cells[y][x].toString(16);
    }
  }
  return s;
}
