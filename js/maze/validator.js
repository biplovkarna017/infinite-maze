import { analyzeMaze, isSolvable, manhattan } from "./pathfinding.js";

export function validateMaze(maze) {
  const errors = [];
  if (!maze || !maze.cells) errors.push("missing maze");
  if (maze.width < 3 || maze.height < 3) errors.push("maze too small");
  if (!isSolvable(maze)) errors.push("unsolvable");
  const m = analyzeMaze(maze);
  if (m.manhattan !== manhattan(maze.start, maze.target)) errors.push("manhattan mismatch");
  if (maze.start.x === maze.target.x && maze.start.y === maze.target.y) {
    errors.push("start equals target");
  }
  return { ok: errors.length === 0, errors, metrics: m };
}

export function difficultyFairness(maze, level) {
  const m = maze.metrics || analyzeMaze(maze);
  const area = maze.width * maze.height;
  const tooLong = m.pathLength > area * 1.8;
  const tooShort = level > 3 && m.pathLength < Math.max(3, Math.floor(Math.min(maze.width, maze.height) * 0.6));
  return { fair: !tooLong && m.solvable, tooLong, tooShort, metrics: m };
}
