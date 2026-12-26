// Links and combinations. Two orthogonally adjacent active parts link when both facing edges
// are open and their types match (a wildcard matches any type). A combination is a linked
// group of 3+ parts of one type. The wrap seam is not an adjacency: column 6 and column 0 are
// apart on screen.

import { COLUMNS, ROWS, isActive, partAt, type Board } from "./board";
import { NO_TYPE, SIDES, hasOpen, opposite, sideOffset, type Part, type Side } from "./part";

export const MIN_COMBINATION = 3;

export interface Cell {
  row: number;
  column: number;
}

export interface Group {
  /** The group's type; NO_TYPE only for a group made of wildcards alone. */
  type: number;
  /** Cells in reading order. */
  cells: Cell[];
}

export function readingIndex(cell: Cell): number {
  return cell.row * COLUMNS + cell.column;
}

export function neighbour(cell: Cell, side: Side): Cell | null {
  const { rowStep, columnStep } = sideOffset(side);
  const row = cell.row + rowStep;
  const column = cell.column + columnStep;
  if (row < 0 || row >= ROWS || column < 0 || column >= COLUMNS) return null;
  return { row, column };
}

/** Whether a part may join a group of `type` (NO_TYPE groups take only wildcards). */
export function canJoin(part: Part, type: number): boolean {
  if (part.special === "blocker") return false;
  if (part.special === "wildcard") return true;
  return part.type === type;
}

/** True when `part` and the part on its `side` face each other with open edges. */
export function edgesMeet(part: Part, other: Part, side: Side): boolean {
  return hasOpen(part, side) && hasOpen(other, opposite(side));
}

function memberAt(board: Board, cell: Cell, type: number, excluded: Set<number>): Part | null {
  if (excluded.has(readingIndex(cell)) || !isActive(board, cell.row, cell.column)) return null;
  const part = partAt(board, cell.row, cell.column);
  return part && canJoin(part, type) ? part : null;
}

/** Connected cells that can join `type`, found by flood fill from `start` (start included). */
export function linkedComponent(
  board: Board,
  start: Cell,
  type: number,
  excluded: Set<number>,
): Cell[] {
  const seen = new Set<number>([readingIndex(start)]);
  const cells: Cell[] = [start];
  for (let index = 0; index < cells.length; index++) {
    const cell = cells[index]!;
    const part = memberAt(board, cell, type, excluded)!;
    for (const side of SIDES) {
      const next = neighbour(cell, side);
      if (!next || seen.has(readingIndex(next))) continue;
      const other = memberAt(board, next, type, excluded);
      if (!other || !edgesMeet(part, other, side)) continue;
      seen.add(readingIndex(next));
      cells.push(next);
    }
  }
  return cells.sort((first, second) => readingIndex(first) - readingIndex(second));
}

function hasTypedMember(board: Board, cells: Cell[]): boolean {
  return cells.some((cell) => partAt(board, cell.row, cell.column)?.special !== "wildcard");
}

/** Every group of `type` (3+ cells, with at least one part of that type) not using excluded cells. */
function groupsOfType(board: Board, type: number, excluded: Set<number>): Group[] {
  const visited = new Set<number>();
  const groups: Group[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      const cell = { row, column };
      if (visited.has(readingIndex(cell)) || !memberAt(board, cell, type, excluded)) continue;
      const cells = linkedComponent(board, cell, type, excluded);
      for (const member of cells) visited.add(readingIndex(member));
      const typed = type === NO_TYPE || hasTypedMember(board, cells);
      if (cells.length >= MIN_COMBINATION && typed) groups.push({ type, cells });
    }
  }
  return groups;
}

function typesOnBoard(board: Board): number[] {
  const types = new Set<number>();
  for (const belt of board.belts) {
    for (const part of belt.slots) if (part && part.type !== NO_TYPE) types.add(part.type);
  }
  return [...types].sort((first, second) => first - second);
}

function firstIndex(group: Group): number {
  return readingIndex(group.cells[0]!);
}

/**
 * All combinations on the board, in reading order. A wildcard that could join groups of two
 * types joins the larger one (ties: the group that starts first in reading order).
 */
export function findCombinations(board: Board): Group[] {
  const used = new Set<number>();
  const accepted: Group[] = [];
  const types = typesOnBoard(board);
  for (;;) {
    const candidates = types.flatMap((type) => groupsOfType(board, type, used));
    if (candidates.length === 0) break;
    candidates.sort(
      (first, second) =>
        second.cells.length - first.cells.length || firstIndex(first) - firstIndex(second),
    );
    const best = candidates[0]!;
    accepted.push(best);
    for (const cell of best.cells) used.add(readingIndex(cell));
  }
  // Wildcards left over can still form a group among themselves.
  accepted.push(
    ...groupsOfType(board, NO_TYPE, used).filter((group) => isAllWildcards(board, group)),
  );
  return accepted.sort((first, second) => firstIndex(first) - firstIndex(second));
}

function isAllWildcards(board: Board, group: Group): boolean {
  return group.cells.every((cell) => partAt(board, cell.row, cell.column)?.special === "wildcard");
}
