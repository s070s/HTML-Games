import { describe, expect, it } from "vitest";
import { isActive, partAt, setPartAt, type Board } from "../../../src/core/board";
import { applyChains, findChains } from "../../../src/core/chain";
import { coverage, createFixedLayer, raise, type FixedLayer } from "../../../src/core/fixedLayer";
import { findCombinations } from "../../../src/core/links";
import { makeBlocker, makePart, makeWildcard } from "../../../src/core/part";
import { boardFrom } from "./fixtures";

/** Raises every combination currently on the board. */
function raiseAll(board: Board): FixedLayer {
  const fixed = createFixedLayer();
  for (const group of findCombinations(board)) raise(board, fixed, group);
  return fixed;
}

const describeChain = (board: Board, fixed: FixedLayer) =>
  findChains(board, fixed).map((chain) => ({
    beltCells: chain.beltCells.map((cell) => `${cell.row},${cell.column}`),
    partCount: chain.partCount,
  }));

describe("findChains", () => {
  it("chains a belt part below a piece when both facing edges are open", () => {
    // Piece on row 0 columns 0-2; 0,1 opens down (0e = right+bottom+left).
    const board = boardFrom(["02 0e 08 . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    const fixed = raiseAll(board);
    setPartAt(board, 1, 1, makePart(900, 0, 1)); // opens up
    expect(describeChain(board, fixed)).toEqual([{ beltCells: ["1,1"], partCount: 4 }]);
  });

  it("includes every belt part linked to the touching part", () => {
    const board = boardFrom(["02 0e 08 . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    const fixed = raiseAll(board);
    setPartAt(board, 1, 1, makePart(900, 0, 1 | 2)); // up + right
    setPartAt(board, 1, 2, makePart(901, 0, 8)); // left
    expect(describeChain(board, fixed)).toEqual([{ beltCells: ["1,1", "1,2"], partCount: 5 }]);
  });

  it("does not chain when only one side is open", () => {
    const board = boardFrom(["02 0e 08 . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    const fixed = raiseAll(board);
    setPartAt(board, 1, 1, makePart(900, 0, 4)); // opens down, not up
    expect(findChains(board, fixed)).toEqual([]);
  });

  it("does not chain a different type, diagonals or blockers", () => {
    const board = boardFrom(["02 0e 08 . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    const fixed = raiseAll(board);
    setPartAt(board, 1, 1, makePart(900, 1, 1));
    setPartAt(board, 1, 3, makePart(901, 0, 15));
    setPartAt(board, 0, 3, makeBlocker(902));
    expect(findChains(board, fixed)).toEqual([]);
  });

  it("lets a wildcard chain with any piece", () => {
    const board = boardFrom(["02 0e 08 . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    const fixed = raiseAll(board);
    setPartAt(board, 1, 1, makeWildcard(900));
    expect(findChains(board, fixed)).toHaveLength(1);
  });

  it("ignores belt parts that are covered by the piece", () => {
    const board = boardFrom(["02 0a 08 . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    const fixed = raiseAll(board);
    // A part refilled under the piece is covered: it never chains with it.
    setPartAt(board, 0, 1, makePart(900, 0, 15));
    expect(findChains(board, fixed)).toEqual([]);
  });

  it("chains two pieces touched by one belt group separately and claims the group once", () => {
    const board = boardFrom(["02 0e 08 02 0e 08", ". . . . . .", ". . . . . .", ". . . . . ."]);
    const fixed = raiseAll(board);
    expect(fixed.pieces).toHaveLength(2);
    // Belt group 1,1 - 1,4 linked along row 1, opening up at 1,1 and 1,4.
    setPartAt(board, 1, 1, makePart(900, 0, 1 | 2));
    setPartAt(board, 1, 2, makePart(901, 0, 2 | 8));
    setPartAt(board, 1, 3, makePart(902, 0, 2 | 8));
    setPartAt(board, 1, 4, makePart(903, 0, 1 | 8));
    expect(describeChain(board, fixed)).toEqual([
      { beltCells: ["1,1", "1,2", "1,3", "1,4"], partCount: 7 },
      { beltCells: [], partCount: 3 },
    ]);
  });

  it("never chains raised pieces with each other", () => {
    // Row 1 would link to row 0, so raise the two rows as separate pieces by hand.
    const board = boardFrom(["02 0e 08 . . .", "02 0b 08 . . .", ". . . . . .", ". . . . . ."]);
    const fixed = createFixedLayer();
    const row = (index: number) => [0, 1, 2].map((column) => ({ row: index, column }));
    raise(board, fixed, { type: 0, cells: row(0) });
    raise(board, fixed, { type: 0, cells: row(1) });
    expect(fixed.pieces).toHaveLength(2);
    expect(findChains(board, fixed)).toEqual([]);
  });
});

describe("applyChains", () => {
  it("removes the piece, uncovers its cells and empties the belt cells", () => {
    const board = boardFrom(["02 0e 08 . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    const fixed = raiseAll(board);
    setPartAt(board, 1, 1, makePart(900, 0, 1));
    applyChains(board, fixed, findChains(board, fixed));
    expect(coverage(fixed)).toBe(0);
    expect(isActive(board, 0, 1)).toBe(true);
    expect(partAt(board, 1, 1)).toBeNull();
  });
});
