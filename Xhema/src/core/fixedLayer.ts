// The fixed layer: raised pieces sit above the belts on fixed screen cells. Raising a
// combination removes its parts from the belts (the slots refill on the next step) and covers
// those cells; covered belt parts keep moving but stay inactive until they come out.

import { COLUMNS, ROWS, clearCell, partAt, setCovered, type Board } from "./board";
import { neighbour, readingIndex, type Cell, type Group } from "./links";
import { SIDES } from "./part";

export const BOARD_CELLS = ROWS * COLUMNS;

export interface Piece {
  id: number;
  /** The group's type; NO_TYPE for a piece made of wildcards alone. */
  type: number;
  /** Covered screen cells in reading order. */
  cells: Cell[];
  /** Open edges per cell (by reading index) that face a cell outside the piece. */
  boundary: Map<number, number>;
  /** Every open edge per cell (by reading index) as the part had it when raised: its pipes. */
  edges: Map<number, number>;
}

export interface FixedLayer {
  pieces: Piece[];
  nextId: number;
}

export function createFixedLayer(): FixedLayer {
  return { pieces: [], nextId: 1 };
}

/** Turns a combination into a raised piece and empties its belt slots. */
export function raise(board: Board, fixed: FixedLayer, group: Group): Piece {
  const inGroup = new Set(group.cells.map(readingIndex));
  const boundary = new Map<number, number>();
  const edges = new Map<number, number>();
  for (const cell of group.cells) {
    const part = partAt(board, cell.row, cell.column);
    if (!part) throw new Error(`raise: no part at ${cell.row},${cell.column}`);
    edges.set(readingIndex(cell), part.edges);
    let mask = 0;
    for (const side of SIDES) {
      if ((part.edges & side) === 0) continue;
      const next = neighbour(cell, side);
      if (next && inGroup.has(readingIndex(next))) continue;
      mask |= side;
    }
    boundary.set(readingIndex(cell), mask);
  }
  for (const cell of group.cells) {
    clearCell(board, cell.row, cell.column);
    setCovered(board, cell.row, cell.column, true);
  }
  const piece: Piece = {
    id: fixed.nextId++,
    type: group.type,
    cells: [...group.cells],
    boundary,
    edges,
  };
  fixed.pieces.push(piece);
  return piece;
}

/** Removes a piece and uncovers its cells. */
export function removePiece(board: Board, fixed: FixedLayer, pieceId: number): Piece | null {
  const index = fixed.pieces.findIndex((piece) => piece.id === pieceId);
  if (index < 0) return null;
  const [piece] = fixed.pieces.splice(index, 1);
  for (const cell of piece!.cells) setCovered(board, cell.row, cell.column, false);
  return piece!;
}

export function coverage(fixed: FixedLayer): number {
  return fixed.pieces.reduce((total, piece) => total + piece.cells.length, 0);
}

export function isFull(fixed: FixedLayer, capacity: number): boolean {
  return coverage(fixed) >= capacity;
}

export function cloneFixedLayer(fixed: FixedLayer): FixedLayer {
  return {
    nextId: fixed.nextId,
    pieces: fixed.pieces.map((piece) => ({
      ...piece,
      cells: piece.cells.map((cell) => ({ ...cell })),
      boundary: new Map(piece.boundary),
      edges: new Map(piece.edges),
    })),
  };
}
