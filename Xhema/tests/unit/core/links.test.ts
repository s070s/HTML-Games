import { describe, expect, it } from "vitest";
import { findCombinations } from "../../../src/core/links";
import { boardFrom, cover, describeGroups } from "./fixtures";

// Edge hex digits: 1 top, 2 right, 4 bottom, 8 left; a = left+right, 5 = top+bottom, f = all.

describe("findCombinations", () => {
  it("finds three parts linked along a belt", () => {
    const board = boardFrom(["02 0a 08 . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    expect(describeGroups(findCombinations(board))).toEqual(["0:0,0 0,1 0,2"]);
  });

  it("finds three parts linked across belts in one column", () => {
    const board = boardFrom([". . . 14 . .", ". . . 15 . .", ". . . 11 . .", ". . . . . ."]);
    expect(describeGroups(findCombinations(board))).toEqual(["1:0,3 1,3 2,3"]);
  });

  it("finds an L-shaped group using both directions", () => {
    const board = boardFrom(["06 08 . . . .", "01 . . . . .", ". . . . . .", ". . . . . ."]);
    expect(describeGroups(findCombinations(board))).toEqual(["0:0,0 0,1 1,0"]);
  });

  it("does not count a group of two", () => {
    const board = boardFrom(["02 08 . . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    expect(findCombinations(board)).toEqual([]);
  });

  it("does not link when only one facing edge is open", () => {
    const board = boardFrom(["02 0a 00 . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    expect(findCombinations(board)).toEqual([]);
  });

  it("does not link different types", () => {
    const board = boardFrom(["02 1a 08 . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    expect(findCombinations(board)).toEqual([]);
  });

  it("does not link across the wrap seam", () => {
    const board = boardFrom(["0a 08 . . . 02", ". . . . . .", ". . . . . .", ". . . . . ."]);
    expect(findCombinations(board)).toEqual([]);
  });

  it("ignores covered parts", () => {
    const board = boardFrom(["02 0a 08 . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    cover(board, [[0, 1]]);
    expect(findCombinations(board)).toEqual([]);
  });

  it("never links blockers", () => {
    const board = boardFrom(["02 B 08 . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    expect(findCombinations(board)).toEqual([]);
  });

  it("lets a wildcard complete a group", () => {
    const board = boardFrom(["22 W 28 . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    expect(describeGroups(findCombinations(board))).toEqual(["2:0,0 0,1 0,2"]);
  });

  it("gives a shared wildcard to the larger group only", () => {
    // Type 0 group: 0,0 0,1 + wildcard 0,2 (3). Type 1 group: wildcard 0,2 + 0,3 0,4 0,5 (4).
    const board = boardFrom(["02 0a W 1a 1a 18", ". . . . . .", ". . . . . .", ". . . . . ."]);
    expect(describeGroups(findCombinations(board))).toEqual(["1:0,2 0,3 0,4 0,5"]);
  });

  it("breaks a wildcard tie by reading order", () => {
    const board = boardFrom(["02 0a W 1a 18 .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    expect(describeGroups(findCombinations(board))).toEqual(["0:0,0 0,1 0,2"]);
  });

  it("counts a group of wildcards alone", () => {
    const board = boardFrom(["W W W . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    expect(describeGroups(findCombinations(board))).toEqual(["-1:0,0 0,1 0,2"]);
  });

  it("returns two separate groups of one type in reading order", () => {
    const board = boardFrom([". . . 02 0a 08", ". . . . . .", "02 0a 08 . . .", ". . . . . ."]);
    expect(describeGroups(findCombinations(board))).toEqual(["0:0,3 0,4 0,5", "0:2,0 2,1 2,2"]);
  });

  it("includes bombs and multipliers as ordinary members", () => {
    const board = boardFrom(["02b 0a 08m . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    expect(findCombinations(board)).toHaveLength(1);
  });
});
