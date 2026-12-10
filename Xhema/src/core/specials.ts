// Special-part effects of a clear (combination or the belt part of a chain):
// - a bomb in the cleared cells also clears the active belt parts (blockers included) in its
//   4 neighbouring cells; parts cleared by a blast never blast themselves;
// - blockers next to a cleared cell clear;
// - each multiplier part doubles the clear's points.
// Covered cells and raised pieces are never touched. Call this before the cells are emptied.

import { isActive, partAt, type Board } from "./board";
import { neighbour, readingIndex, type Cell } from "./links";
import { SIDES } from "./part";

export interface SpecialEffects {
  /** Extra belt cells to clear (reading order, no duplicates, none of the cleared cells). */
  extraClears: Cell[];
  multipliers: number;
}

export function specialEffects(board: Board, cleared: readonly Cell[]): SpecialEffects {
  const clearedSet = new Set(cleared.map(readingIndex));
  const extra = new Map<number, Cell>();
  let multipliers = 0;

  const addIfPresent = (cell: Cell | null, onlyBlockers: boolean): void => {
    if (!cell || clearedSet.has(readingIndex(cell))) return;
    if (!isActive(board, cell.row, cell.column)) return;
    const part = partAt(board, cell.row, cell.column);
    if (!part) return;
    if (onlyBlockers && part.special !== "blocker") return;
    extra.set(readingIndex(cell), cell);
  };

  for (const cell of cleared) {
    const part = partAt(board, cell.row, cell.column);
    if (part?.special === "multiplier") multipliers++;
    const isBomb = part?.special === "bomb";
    for (const side of SIDES) addIfPresent(neighbour(cell, side), !isBomb);
  }

  const extraClears = [...extra.values()].sort(
    (first, second) => readingIndex(first) - readingIndex(second),
  );
  return { extraClears, multipliers };
}
