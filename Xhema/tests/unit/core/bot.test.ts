import { describe, expect, it } from "vitest";
import {
  BOT_TAPS_PER_SECOND,
  bestLinkTurn,
  botWinRate,
  linkCount,
  playWithBot,
} from "../../../src/core/bot";
import { boardFrom } from "./fixtures";
import { layoutOf, testLevel } from "./levelFixture";

const EMPTY = ". . . . . .";
const CLOSED = "30 30 30 30 30 30";

// Two turns of the end at column 2 close the pipe "02 0a 02" -> "02 0a 08" (right, bottom, left).
const TWO_TURNS = testLevel({
  timeLimit: 30,
  speedStart: 0.2,
  speedEnd: 0.2,
  capacity: 24,
  layout: layoutOf(["02 0a 02 . . .", EMPTY, EMPTY, EMPTY]),
  goals: [{ kind: "combos", count: 1 }],
});

// One turn of the end at column 2 closes the pipe "02 0a 04" -> "02 0a 08".
const ONE_TURN = testLevel({
  ...TWO_TURNS,
  layout: layoutOf(["02 0a 04 . . .", EMPTY, EMPTY, EMPTY]),
});

// Closed parts never link: no turn can ever make a combination.
const IMPOSSIBLE = testLevel({
  timeLimit: 20,
  layout: layoutOf([CLOSED, CLOSED, CLOSED, CLOSED]),
  goals: [{ kind: "combos", count: 1 }],
});

// Straights of alternating types: no turn links two parts of one type, so only random taps happen.
const STIRRED = testLevel({
  timeLimit: 20,
  layout: layoutOf([
    "05 15 05 15 05 15",
    "15 05 15 05 15 05",
    "05 15 05 15 05 15",
    "15 05 15 05 15 05",
  ]),
  goals: [{ kind: "combos", count: 1 }],
});

describe("playWithBot", () => {
  it("wins a level that one turn solves with a single tap", () => {
    const result = playWithBot(ONE_TURN, 1);
    expect(result.won).toBe(true);
    expect(result.taps).toBe(1);
    expect(result.combos).toBe(1);
    expect(result.seconds).toBeLessThan(5);
  });

  it("taps once per decision, so a 2-turn target takes two taps", () => {
    const result = playWithBot(TWO_TURNS, 1);
    expect(result.won).toBe(true);
    expect(result.taps).toBe(2);
    expect(result.seconds).toBeLessThan(5);
  });

  it("fails a level no turn can solve, by time, without a tap", () => {
    const result = playWithBot(IMPOSSIBLE, 1);
    expect(result).toMatchObject({ won: false, reason: "time", taps: 0 });
  });

  it("taps at most BOT_TAPS_PER_SECOND times per second", () => {
    expect(BOT_TAPS_PER_SECOND).toBe(3);
    const result = playWithBot(STIRRED, 3);
    expect(result.taps).toBeGreaterThan(0);
    expect(result.taps).toBeLessThanOrEqual(BOT_TAPS_PER_SECOND * 20);
  });

  it("is repeatable for the same seed", () => {
    expect(playWithBot(IMPOSSIBLE, 5)).toEqual(playWithBot(IMPOSSIBLE, 5));
    expect(playWithBot(STIRRED, 5)).toEqual(playWithBot(STIRRED, 5));
  });
});

describe("bestLinkTurn", () => {
  it("picks the cell and turns that add the most pipe links", () => {
    // 0,1 opens bottom: one turn gives it a left edge that meets the right edge of 0,0.
    const board = boardFrom(["02 04 . . . .", EMPTY, EMPTY, EMPTY]);
    expect(linkCount(board)).toBe(0);
    expect(bestLinkTurn(board)).toEqual({ row: 0, column: 1, turns: 1 });
  });

  it("reports 2 turns when the link needs two", () => {
    const board = boardFrom(["02 02 . . . .", EMPTY, EMPTY, EMPTY]);
    expect(bestLinkTurn(board)).toEqual({ row: 0, column: 1, turns: 2 });
  });

  it("returns null when no turn adds a link, and leaves the board as it was", () => {
    const board = boardFrom(["30 30 . . . .", "02 18 . . . .", EMPTY, EMPTY]);
    expect(bestLinkTurn(board)).toBeNull();
    expect(linkCount(board)).toBe(0);
  });
});

describe("botWinRate", () => {
  it("counts wins over the given seeds", () => {
    expect(botWinRate(TWO_TURNS, [1, 2, 3]).winRate).toBe(1);
    expect(botWinRate(IMPOSSIBLE, [1, 2]).winRate).toBe(0);
  });
});
