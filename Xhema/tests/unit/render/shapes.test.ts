import { describe, expect, it } from "vitest";
import { pieceOutline, type GridCell, type Point } from "../../../src/render/shapes";

function cellsOf(...pairs: [number, number][]): GridCell[] {
  return pairs.map(([row, column]) => ({ row, column }));
}

function points(...pairs: [number, number][]): Point[] {
  return pairs.map(([x, y]) => ({ x, y }));
}

describe("pieceOutline", () => {
  it("returns no loops for no cells", () => {
    expect(pieceOutline([])).toEqual([]);
  });

  it("outlines a single cell clockwise", () => {
    expect(pieceOutline(cellsOf([0, 0]))).toEqual([points([0, 0], [1, 0], [1, 1], [0, 1])]);
  });

  it("merges a horizontal line of 3", () => {
    expect(pieceOutline(cellsOf([0, 0], [0, 1], [0, 2]))).toEqual([
      points([0, 0], [3, 0], [3, 1], [0, 1]),
    ]);
  });

  it("merges a full row of 7", () => {
    const row = cellsOf(...[0, 1, 2, 3, 4, 5, 6].map((c): [number, number] => [1, c]));
    expect(pieceOutline(row)).toEqual([points([0, 1], [7, 1], [7, 2], [0, 2])]);
  });

  it("merges a vertical column of 3", () => {
    expect(pieceOutline(cellsOf([0, 2], [1, 2], [2, 2]))).toEqual([
      points([2, 0], [3, 0], [3, 3], [2, 3]),
    ]);
  });

  it("outlines an L shape", () => {
    expect(pieceOutline(cellsOf([0, 0], [0, 1], [1, 0]))).toEqual([
      points([0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]),
    ]);
  });

  it("outlines a T shape", () => {
    expect(pieceOutline(cellsOf([0, 0], [0, 1], [0, 2], [1, 1]))).toEqual([
      points([0, 0], [3, 0], [3, 1], [2, 1], [2, 2], [1, 2], [1, 1], [0, 1]),
    ]);
  });

  it("outlines a 2x2 square as one rectangle", () => {
    expect(pieceOutline(cellsOf([0, 0], [0, 1], [1, 0], [1, 1]))).toEqual([
      points([0, 0], [2, 0], [2, 2], [0, 2]),
    ]);
  });

  it("splits cells touching only at a corner into two loops", () => {
    expect(pieceOutline(cellsOf([0, 0], [1, 1]))).toEqual([
      points([0, 0], [1, 0], [1, 1], [0, 1]),
      points([1, 1], [2, 1], [2, 2], [1, 2]),
    ]);
  });

  it("gives a ring an outer loop and a counter-clockwise hole", () => {
    const ring = cellsOf([0, 0], [0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1], [2, 2]);
    expect(pieceOutline(ring)).toEqual([
      points([0, 0], [3, 0], [3, 3], [0, 3]),
      points([1, 1], [1, 2], [2, 2], [2, 1]),
    ]);
  });

  it("ignores duplicate cells", () => {
    expect(pieceOutline(cellsOf([0, 0], [0, 0], [0, 1], [0, 1]))).toEqual([
      points([0, 0], [2, 0], [2, 1], [0, 1]),
    ]);
  });

  it("does not depend on input order", () => {
    const ordered = cellsOf([0, 0], [0, 1], [0, 2], [1, 1]);
    const shuffled = cellsOf([1, 1], [0, 2], [0, 0], [0, 1]);
    expect(pieceOutline(shuffled)).toEqual(pieceOutline(ordered));
  });
});
