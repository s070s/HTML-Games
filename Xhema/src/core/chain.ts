// Chaining: an active belt part next to a raised piece chains with it when the part can join
// the piece's type and both facing edges are open. A chain clears the piece, the touching part
// and every belt part linked to it. Pieces are checked in reading order; a belt part already
// claimed by an earlier chain is not counted again.

import { isActive, partAt, clearCell, type Board } from "./board";
import { removePiece, type FixedLayer, type Piece } from "./fixedLayer";
import { canJoin, linkedComponent, neighbour, readingIndex, type Cell } from "./links";
import { NO_TYPE, SIDES, hasOpen, opposite } from "./part";

export interface Chain {
  pieceId: number;
  /** Raised cells of the piece. */
  pieceCells: Cell[];
  /** Belt cells cleared with this chain (reading order). */
  beltCells: Cell[];
  /** Parts cleared: piece cells + belt cells (for scoring). */
  partCount: number;
}

function firstIndex(piece: Piece): number {
  return readingIndex(piece.cells[0]!);
}

/** Belt cells touching the piece with matching open edges. */
function contacts(board: Board, piece: Piece): Cell[] {
  const found: Cell[] = [];
  for (const cell of piece.cells) {
    const mask = piece.boundary.get(readingIndex(cell)) ?? 0;
    for (const side of SIDES) {
      if ((mask & side) === 0) continue;
      const next = neighbour(cell, side);
      if (!next || !isActive(board, next.row, next.column)) continue;
      const part = partAt(board, next.row, next.column);
      if (!part || part.special === "blocker") continue;
      const typeOk = piece.type === NO_TYPE || canJoin(part, piece.type);
      if (typeOk && hasOpen(part, opposite(side))) found.push(next);
    }
  }
  return found;
}

/** Every chain on the board right now, without changing anything. */
export function findChains(board: Board, fixed: FixedLayer): Chain[] {
  const claimed = new Set<number>();
  const chains: Chain[] = [];
  const pieces = [...fixed.pieces].sort((first, second) => firstIndex(first) - firstIndex(second));
  for (const piece of pieces) {
    const touching = contacts(board, piece);
    if (touching.length === 0) continue;
    const beltCells: Cell[] = [];
    for (const start of touching) {
      if (claimed.has(readingIndex(start))) continue;
      const startPart = partAt(board, start.row, start.column)!;
      const type = piece.type !== NO_TYPE ? piece.type : startPart.type;
      for (const cell of linkedComponent(board, start, type, claimed)) {
        claimed.add(readingIndex(cell));
        beltCells.push(cell);
      }
    }
    beltCells.sort((first, second) => readingIndex(first) - readingIndex(second));
    chains.push({
      pieceId: piece.id,
      pieceCells: piece.cells,
      beltCells,
      partCount: piece.cells.length + beltCells.length,
    });
  }
  return chains;
}

/** Clears the chained pieces and belt parts (belt slots refill on their next step). */
export function applyChains(board: Board, fixed: FixedLayer, chains: Chain[]): void {
  for (const chain of chains) {
    removePiece(board, fixed, chain.pieceId);
    for (const cell of chain.beltCells) clearCell(board, cell.row, cell.column);
  }
}
