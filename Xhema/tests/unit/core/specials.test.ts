import { describe, expect, it } from "vitest";
import { findCombinations } from "../../../src/core/links";
import { specialEffects } from "../../../src/core/specials";
import { boardFrom, cover } from "./fixtures";

const cellsOf = (effects: ReturnType<typeof specialEffects>) =>
  effects.extraClears.map((cell) => `${cell.row},${cell.column}`);

function effectsOfFirstGroup(
  rows: [string, string, string, string],
  covered: Array<[number, number]> = [],
) {
  const board = boardFrom(rows);
  cover(board, covered);
  const group = findCombinations(board)[0]!;
  return specialEffects(board, group.cells);
}

describe("bombs", () => {
  it("clear every active belt part in their 4 neighbouring cells, blockers included", () => {
    const effects = effectsOfFirstGroup([
      ". 3f B . . .",
      "02 0ab 08 . . .",
      ". 1f . . . .",
      ". . . . . .",
    ]);
    // Bomb at 1,1: neighbours 0,1 (other type) and 2,1; 1,0 and 1,2 are in the group. Blocker 0,2 touches 1,2.
    expect(cellsOf(effects)).toEqual(["0,1", "0,2", "2,1"]);
  });

  it("clear only neighbours that exist at the board edge", () => {
    const effects = effectsOfFirstGroup([
      "02b 0a 08 . . .",
      "1f . . . . .",
      ". . . . . .",
      ". . . . . .",
    ]);
    expect(cellsOf(effects)).toEqual(["1,0"]);
  });

  it("do not reach across the wrap seam", () => {
    const effects = effectsOfFirstGroup([
      "02b 0a 08 . . 1f",
      ". . . . . .",
      ". . . . . .",
      ". . . . . .",
    ]);
    expect(cellsOf(effects)).toEqual([]);
  });

  it("never touch covered cells", () => {
    const effects = effectsOfFirstGroup(
      ["02b 0a 08 . . .", "1f . . . . .", ". . . . . .", ". . . . . ."],
      [[1, 0]],
    );
    expect(cellsOf(effects)).toEqual([]);
  });

  it("do not set off a bomb they clear", () => {
    const effects = effectsOfFirstGroup([
      "02b 0a 08 . . .",
      "1fb . . . . .",
      "2f . . . . .",
      ". . . . . .",
    ]);
    expect(cellsOf(effects)).toEqual(["1,0"]);
  });
});

describe("blockers", () => {
  it("clear when next to a cleared cell, once even if next to several", () => {
    const effects = effectsOfFirstGroup([
      "02 0a 08 . . .",
      "B B . . . .",
      ". . . . . .",
      ". . . . . .",
    ]);
    expect(cellsOf(effects)).toEqual(["1,0", "1,1"]);
  });

  it("leave other neighbours alone without a bomb", () => {
    const effects = effectsOfFirstGroup([
      "02 0a 08 . . .",
      "1f . . . . .",
      ". . . . . .",
      ". . . . . .",
    ]);
    expect(cellsOf(effects)).toEqual([]);
  });
});

describe("multipliers", () => {
  it("are counted per part in the cleared cells", () => {
    expect(
      effectsOfFirstGroup(["02m 0am 08 . . .", ". . . . . .", ". . . . . .", ". . . . . ."])
        .multipliers,
    ).toBe(2);
    expect(
      effectsOfFirstGroup(["02 0a 08 . . .", ". . . . . .", ". . . . . .", ". . . . . ."])
        .multipliers,
    ).toBe(0);
  });
});
