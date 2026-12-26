import { describe, expect, it } from "vitest";
import {
  basePoints,
  createScore,
  scoreBigClear,
  scoreClear,
  updateScore,
} from "../../../src/core/scoring";

const combo = (parts: number, multipliers = 0) => ({ parts, isChain: false, multipliers });
const chain = (parts: number) => ({ parts, isChain: true, multipliers: 0 });

describe("basePoints", () => {
  it.each([
    [3, 30],
    [4, 60],
    [5, 100],
    [6, 150],
    [7, 210],
  ])("%i parts score %i", (parts, points) => {
    expect(basePoints(parts)).toBe(points);
  });
});

describe("scoreClear", () => {
  it("scores a single combination at x1", () => {
    const state = createScore();
    expect(scoreClear(state, combo(3)).points).toBe(30);
    expect(state.score).toBe(30);
  });

  it("never scores a combination below 3 parts", () => {
    expect(scoreClear(createScore(), combo(2)).points).toBe(0);
  });

  it("scores a chain of a 3-part piece and 1 belt part as 4 parts at x2", () => {
    expect(scoreClear(createScore(), chain(4)).points).toBe(120);
  });

  it("raises the chain multiplier per chain in a run and resets after 2.0 s", () => {
    const state = createScore();
    expect(scoreClear(state, chain(4)).chainMultiplier).toBe(2);
    updateScore(state, 1.9);
    expect(scoreClear(state, chain(4)).chainMultiplier).toBe(3);
    updateScore(state, 2.0);
    expect(scoreClear(state, chain(4)).chainMultiplier).toBe(2);
  });

  it("adds +0.25 per clear within 2.0 s, capped at x2.0, and resets after the window", () => {
    const state = createScore();
    const multipliers: number[] = [];
    for (let index = 0; index < 7; index++) {
      multipliers.push(scoreClear(state, combo(3)).streakMultiplier);
      updateScore(state, 0.5);
    }
    expect(multipliers).toEqual([1, 1.25, 1.5, 1.75, 2, 2, 2]);
    updateScore(state, 2);
    expect(scoreClear(state, combo(3)).streakMultiplier).toBe(1);
  });

  it("counts two clears in the same tick for the streak", () => {
    const state = createScore();
    scoreClear(state, combo(3));
    expect(scoreClear(state, combo(3)).streakMultiplier).toBe(1.25);
  });

  it("doubles per multiplier part", () => {
    expect(scoreClear(createScore(), combo(3, 1)).points).toBe(60);
    expect(scoreClear(createScore(), combo(3, 2)).points).toBe(120);
  });

  it("rounds down to whole points", () => {
    const state = createScore();
    scoreClear(state, combo(3));
    // 30 x 1.25 = 37.5
    expect(scoreClear(state, combo(3)).points).toBe(37);
  });
});

describe("scoreBigClear", () => {
  it("scores 5 points per cell with no multipliers", () => {
    const state = createScore();
    scoreClear(state, chain(4));
    expect(scoreBigClear(state, 14)).toBe(70);
  });
});
