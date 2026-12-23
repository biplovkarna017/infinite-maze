import test from "node:test";
import assert from "node:assert/strict";
import { generateMaze } from "../js/maze/generator.js";
import { canMove, manhattan, shortestPath, analyzeMaze } from "../js/maze/pathfinding.js";
import { validateMaze } from "../js/maze/validator.js";
import { difficultyForLevel } from "../js/difficulty.js";
import { evaluatePerformance } from "../js/scoring.js";
import { dailySeed, createRng } from "../js/rng.js";

test("generated mazes are solvable across sizes and seeds", () => {
  for (let size = 5; size <= 15; size += 2) {
    for (let seed = 1; seed <= 12; seed++) {
      const maze = generateMaze({ width: size, height: size, seed: seed * 99, braidChance: 0.2, extraLoops: 1 });
      const v = validateMaze(maze);
      assert.equal(v.ok, true, v.errors.join(","));
      const path = shortestPath(maze, maze.start, maze.target);
      assert.ok(path && path.length >= 2);
    }
  }
});

test("manhattan distance ignores walls", () => {
  const maze = generateMaze({ width: 7, height: 7, seed: 42, braidChance: 0 });
  const d = manhattan(maze.start, maze.target);
  assert.equal(d, Math.abs(maze.start.x - maze.target.x) + Math.abs(maze.start.y - maze.target.y));
  const path = shortestPath(maze, maze.start, maze.target);
  assert.ok(path.length - 1 >= d);
});

test("blocked movement is detectable", () => {
  const maze = generateMaze({ width: 5, height: 5, seed: 7 });
  const { x, y } = maze.start;
  const dirs = ["n", "e", "s", "w"];
  const blocked = dirs.filter((dir) => !canMove(maze, x, y, dir));
  assert.ok(blocked.length >= 1);
});

test("difficulty scales dimensions and preview", () => {
  const a = difficultyForLevel(1, "classic");
  const b = difficultyForLevel(20, "classic");
  assert.ok(b.width >= a.width);
  assert.ok(b.previewMs <= a.previewMs);
  const blind = difficultyForLevel(4, "blind");
  assert.ok(blind.previewMs < 1000);
});

test("daily seed is stable for a given date", () => {
  const d = new Date("2026-12-23T12:00:00");
  assert.equal(dailySeed(d), dailySeed(d));
  const mazeA = generateMaze({ width: 9, height: 9, seed: dailySeed(d) });
  const mazeB = generateMaze({ width: 9, height: 9, seed: dailySeed(d) });
  assert.equal(mazeA.signature, mazeB.signature);
});

test("scoring never needs to expose path length to callers of evaluatePerformance return", () => {
  const maze = generateMaze({ width: 6, height: 6, seed: 3 });
  const metrics = analyzeMaze(maze);
  const result = evaluatePerformance({
    attempts: metrics.pathLength + 3,
    successful: metrics.pathLength,
    blocked: 3,
    elapsedMs: 12000,
    metrics,
    previewMs: 8000,
    usedPowerups: 0,
  });
  assert.ok(result.stars >= 1 && result.stars <= 3);
  assert.equal("pathLength" in result, false);
  assert.equal("optimal" in result, false);
});

test("seeded rng is deterministic", () => {
  const a = createRng(123);
  const b = createRng(123);
  assert.equal(a(), b());
  assert.equal(a(), b());
});

test("one-way mazes remain solvable", () => {
  const maze = generateMaze({ width: 11, height: 11, seed: 99, oneWayCount: 5, braidChance: 0.1 });
  assert.equal(validateMaze(maze).ok, true);
});
