// Booster helpers that look at or change the board directly (SPEC 2.10). Timed effects
// (Slow belts, Freeze belt) and Undo live in the simulation.

import { COLUMNS, ROWS, isActive, partAt, setPartAt, type Board } from "./board";
import { findChains } from "./chain";
import type { TurnTarget } from "./events";
import type { FixedLayer } from "./fixedLayer";
import { findCombinations } from "./links";
import { makeWildcard, rotateClockwise, type Part } from "./part";

export const SLOW_SECONDS = 10;
export const SLOW_PRE_LEVEL_SECONDS = 15;
export const SLOW_FACTOR = 0.5;
export const FREEZE_SECONDS = 8;
/** Where a pre-level Wildcard lands: the middle of the board. */
export const PRE_LEVEL_WILDCARD_CELL = { row: 1, column: 3 } as const;
/** A fourth turn brings a part back, so a hint never needs more than three. */
const MAX_USEFUL_TURNS = 3;

/** A part the player can turn: on an active cell and not a blocker. */
export function turnablePart(board: Board, row: number, column: number): Part | null {
  if (!isActive(board, row, column)) return null;
  const part = partAt(board, row, column);
  return part && part.special !== "blocker" ? part : null;
}

/** Whether the board has a combination or a chain right now. */
function somethingForms(board: Board, fixed: FixedLayer): boolean {
  return findCombinations(board).length > 0 || findChains(board, fixed).length > 0;
}

/**
 * The cell (reading order) whose fewest clockwise turns (1-3) make a combination or a chain
 * right now, preferring fewer turns across the whole board; null when no turn does. The board
 * is left exactly as it was.
 */
export function findHint(board: Board, fixed: FixedLayer): TurnTarget | null {
  for (let turns = 1; turns <= MAX_USEFUL_TURNS; turns++) {
    for (let row = 0; row < ROWS; row++) {
      for (let column = 0; column < COLUMNS; column++) {
        const part = turnablePart(board, row, column);
        if (!part) continue;
        const turned = turnedPart(part, turns);
        if (turned.edges === part.edges) continue;
        setPartAt(board, row, column, turned);
        const works = somethingForms(board, fixed);
        setPartAt(board, row, column, part);
        if (works) return { row, column, turns };
      }
    }
  }
  return null;
}

/** The part after a number of clockwise turns. */
export function turnedPart(part: Part, turns: number): Part {
  let turned = part;
  for (let turn = 0; turn < turns; turn++) turned = rotateClockwise(turned);
  return turned;
}

/** Mega rotate: turns every turnable part of a column once; returns the cells it changed. */
export function megaRotate(board: Board, column: number): Array<{ row: number; part: Part }> {
  const changed: Array<{ row: number; part: Part }> = [];
  for (let row = 0; row < ROWS; row++) {
    const part = turnablePart(board, row, column);
    if (!part) continue;
    const turned = rotateClockwise(part);
    setPartAt(board, row, column, turned);
    changed.push({ row, part: turned });
  }
  return changed;
}

/** Wildcard part: puts a wildcard on an active cell (empty or not); null when not allowed. */
export function placeWildcard(board: Board, row: number, column: number): Part | null {
  if (row < 0 || row >= ROWS || column < 0 || column >= COLUMNS) return null;
  if (!isActive(board, row, column)) return null;
  const wildcard = makeWildcard(board.nextId++);
  setPartAt(board, row, column, wildcard);
  return wildcard;
}
