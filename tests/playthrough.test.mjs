import test from "node:test";
import assert from "node:assert/strict";
import { generateMaze } from "../js/maze/generator.js";
import { canMove, manhattan, shortestPath, DIRS } from "../js/maze/pathfinding.js";
import { difficultyForLevel } from "../js/difficulty.js";

function dirBetween(a, b) {
  if (b.y < a.y) return "n";
  if (b.y > a.y) return "s";
  if (b.x > a.x) return "e";
  return "w";
}

test("walking the internal path reaches the target and counts every attempt", () => {
  const maze = generateMaze({ width: 8, height: 8, seed: 2026, braidChance: 0.15 });
  const path = shortestPath(maze, maze.start, maze.target);
  let player = { ...maze.start };
  let attempts = 0;
  let blocked = 0;
  let successful = 0;

  const bumpDir = ["n", "e", "s", "w"].find((dir) => !canMove(maze, player.x, player.y, dir));
  if (bumpDir) {
    attempts++;
    blocked++;
  }

  for (let i = 1; i < path.length; i++) {
    const dir = dirBetween(path[i - 1], path[i]);
    attempts++;
    assert.equal(canMove(maze, player.x, player.y, dir), true);
    player = { x: player.x + DIRS[dir].dx, y: player.y + DIRS[dir].dy };
    successful++;
    const dist = manhattan(player, maze.target);
    assert.equal(dist, Math.abs(player.x - maze.target.x) + Math.abs(player.y - maze.target.y));
  }

  assert.equal(player.x, maze.target.x);
  assert.equal(player.y, maze.target.y);
  assert.equal(attempts, successful + blocked);
  assert.ok(manhattan(maze.start, maze.target) <= successful);
});

test("infinite level generation stays solvable through level 60", () => {
  for (let level = 1; level <= 60; level++) {
    const diff = difficultyForLevel(level, "endless");
    const maze = generateMaze({
      width: diff.width,
      height: diff.height,
      seed: 1000 + level * 17,
      braidChance: diff.braidChance,
      extraLoops: diff.extraLoops,
      oneWayCount: diff.oneWayCount,
    });
    const path = shortestPath(maze, maze.start, maze.target);
    assert.ok(path, `level ${level} unsolvable`);
    assert.ok(diff.width <= 21);
    assert.ok(diff.previewMs >= 1400 || level < 1);
  }
});

test("manhattan can be smaller than the walk even when a wall sits between", () => {
  const maze = generateMaze({ width: 9, height: 9, seed: 5, braidChance: 0 });
  const manh = manhattan(maze.start, maze.target);
  const walk = shortestPath(maze, maze.start, maze.target).length - 1;
  assert.ok(walk >= manh);
});
