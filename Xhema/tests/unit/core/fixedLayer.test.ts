import { describe, expect, it } from "vitest";
import { isActive, partAt, stepRow } from "../../../src/core/board";
import {
  cloneFixedLayer,
  coverage,
  createFixedLayer,
  isFull,
  raise,
  removePiece,
} from "../../../src/core/fixedLayer";
import { findCombinations, readingIndex } from "../../../src/core/links";
import { BOTTOM, LEFT, RIGHT, TOP } from "../../../src/core/part";
import { boardFrom } from "./fixtures";

function raiseFirst(rows: [string, string, string, string]) {
  const board = boardFrom(rows);
  const fixed = createFixedLayer();
  const group = findCombinations(board)[0]!;
  const piece = raise(board, fixed, group);
  return { board, fixed, piece };
}

describe("raise", () => {
  it("covers the group's cells and empties their slots", () => {
    const { board, piece } = raiseFirst([
      "02 0a 08 . . .",
      ". . . . . .",
      ". . . . . .",
      ". . . . . .",
    ]);
    expect(piece.cells).toHaveLength(3);
    for (let column = 0; column < 3; column++) {
      expect(isActive(board, 0, column)).toBe(false);
      expect(partAt(board, 0, column)).toBeNull();
    }
  });

  it("refills the emptied slots on the belt's next step, under the cover", () => {
    const { board } = raiseFirst(["02 0a 08 . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    stepRow(board, 0);
    expect(partAt(board, 0, 1)).not.toBeNull();
    expect(partAt(board, 0, 3)).not.toBeNull();
  });

  it("keeps only open edges that face outside the piece as boundary", () => {
    // 0,0 opens right (inside) and bottom (outside); 0,1 opens left+right; 0,2 opens left (inside) + top.
    const { piece } = raiseFirst(["06 0a 09 . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    expect(piece.boundary.get(readingIndex({ row: 0, column: 0 }))).toBe(BOTTOM);
    expect(piece.boundary.get(readingIndex({ row: 0, column: 1 }))).toBe(0);
    expect(piece.boundary.get(readingIndex({ row: 0, column: 2 }))).toBe(TOP);
  });

  it("raises a piece spanning all four rows", () => {
    const { fixed } = raiseFirst([". 14 . . . .", ". 15 . . . .", ". 15 . . . .", ". 11 . . . ."]);
    expect(coverage(fixed)).toBe(4);
  });

  it("gives a piece with a wildcard the group's type", () => {
    const { piece } = raiseFirst(["22 W 28 . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    expect(piece.type).toBe(2);
  });

  it("keeps every cell's full mask in edges, with inner joins open on both sides", () => {
    // Elbow 06 (right+bottom), straight 0a (left+right), tee 0e (left+right+bottom).
    const { piece } = raiseFirst(["06 0a 0e . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    expect(piece.edges.size).toBe(3);
    expect(piece.edges.get(0)).toBe(RIGHT | BOTTOM);
    expect(piece.edges.get(1)).toBe(LEFT | RIGHT);
    expect(piece.edges.get(2)).toBe(LEFT | RIGHT | BOTTOM);
    // The joins 0,0-0,1 and 0,1-0,2 are open on both sides, yet absent from the boundary.
    expect(piece.edges.get(0)! & RIGHT).toBe(RIGHT);
    expect(piece.edges.get(1)! & LEFT).toBe(LEFT);
    expect(piece.edges.get(1)! & RIGHT).toBe(RIGHT);
    expect(piece.edges.get(2)! & LEFT).toBe(LEFT);
    expect(piece.boundary.get(0)).toBe(BOTTOM);
    expect(piece.boundary.get(1)).toBe(0);
    expect(piece.boundary.get(2)).toBe(RIGHT | BOTTOM);
  });

  it("keeps the boundary for an open edge at the board's outer border", () => {
    const { piece } = raiseFirst(["0b 0a 08 . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    // 0b = TOP | RIGHT | LEFT at column 0: top and left face off the board.
    expect(piece.boundary.get(0)).toBe(TOP | LEFT);
    expect(piece.boundary.get(1)).toBe(0);
    expect(piece.boundary.get(2)).toBe(0);
    expect(RIGHT).toBe(2);
  });
});

describe("capacity", () => {
  it("is full when coverage reaches the capacity exactly or goes beyond it", () => {
    const { fixed } = raiseFirst(["02 0a 08 . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    expect(isFull(fixed, 4)).toBe(false);
    expect(isFull(fixed, 3)).toBe(true);
    expect(isFull(fixed, 2)).toBe(true);
  });
});

describe("removePiece", () => {
  it("frees exactly the piece's cells", () => {
    const { board, fixed, piece } = raiseFirst([
      "02 0a 08 . . .",
      ". . . . . .",
      ". . . . . .",
      ". . . . . .",
    ]);
    expect(removePiece(board, fixed, piece.id)?.id).toBe(piece.id);
    expect(coverage(fixed)).toBe(0);
    expect(isActive(board, 0, 0)).toBe(true);
    expect(isActive(board, 0, 3)).toBe(true);
    expect(removePiece(board, fixed, piece.id)).toBeNull();
  });
});

describe("cloneFixedLayer", () => {
  it("copies pieces so later removals do not leak", () => {
    const { board, fixed, piece } = raiseFirst([
      "02 0a 08 . . .",
      ". . . . . .",
      ". . . . . .",
      ". . . . . .",
    ]);
    const copy = cloneFixedLayer(fixed);
    removePiece(board, fixed, piece.id);
    expect(coverage(copy)).toBe(3);
  });

  it("copies edges so changing the copy leaves the original alone", () => {
    const { fixed } = raiseFirst(["02 0a 08 . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    const copy = cloneFixedLayer(fixed);
    const copied = copy.pieces[0]!;
    expect(copied.edges).toEqual(fixed.pieces[0]!.edges);
    expect(copied.edges).not.toBe(fixed.pieces[0]!.edges);
    copied.edges.set(0, 0);
    copied.edges.delete(2);
    expect(fixed.pieces[0]!.edges.get(0)).toBe(RIGHT);
    expect(fixed.pieces[0]!.edges.get(2)).toBe(LEFT);
  });
});
