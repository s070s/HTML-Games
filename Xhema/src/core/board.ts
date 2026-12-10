// The board: four belts (rows 0-3, top to bottom) of 6 columns, the covered mask that raised
// pieces cast on the belts, and spawning of new parts into slots that clears emptied.
// Start-layout gaps travel with their belt and stay empty; cleared slots refill on that belt's
// next step (even while covered).

import { BELT_LENGTH, createBelt, stepBelt, type Belt, type Direction } from "./belt";
import {
  makeBlocker,
  makePart,
  makeWildcard,
  shapeMask,
  SHAPES,
  type Part,
  type Shape,
  type Special,
} from "./part";
import { createRng, type Rng } from "./rng";

export const ROWS = 4;
export const COLUMNS = BELT_LENGTH;

/** How a part is described in level data. Either edges or shape (+ orientation) is given. */
export interface PartSpec {
  type?: number;
  edges?: number;
  shape?: Shape;
  orientation?: number;
  special?: Special;
}

export type SpawnSpecial = "bomb" | "multiplier" | "wildcard" | "blocker";

export interface SpawnConfig {
  /** Number of part types in play (types 0 .. types-1). */
  types: number;
  /** Relative weight per type; equal weights when missing. */
  typeWeights?: number[];
  shapeWeights: Record<Shape, number>;
  /** Chance (0-1) per spawned part of each special kind. */
  specials?: Partial<Record<SpawnSpecial, number>>;
  /** Parts spawned first, in order, before the random draw. */
  opening?: PartSpec[];
}

export interface BeltSetup {
  direction: Direction;
  speedStart: number;
  speedEnd: number;
  rampSeconds: number;
}

export interface BoardConfig {
  /** 4 rows x 6 columns; null is an empty slot. */
  layout: ReadonlyArray<ReadonlyArray<PartSpec | null>>;
  /** One per belt (ROWS of them), top to bottom. */
  belts: readonly BeltSetup[];
  spawn: SpawnConfig;
  seed: number;
}

export interface Board {
  belts: Belt[];
  /** Slots per belt that get a new part on the belt's next step; shifts with the belt. */
  refill: boolean[][];
  /** covered[row][column]: a raised piece sits above this cell. */
  covered: boolean[][];
  spawn: SpawnConfig;
  openingIndex: number;
  nextId: number;
  rng: Rng;
}

export function partFromSpec(id: number, spec: PartSpec): Part {
  if (spec.special === "blocker") return makeBlocker(id);
  if (spec.special === "wildcard") return makeWildcard(id);
  const edges = spec.edges ?? shapeMask(spec.shape ?? "end", spec.orientation ?? 0);
  return makePart(id, spec.type ?? 0, edges, spec.special ?? "none");
}

function emptyGrid<T>(value: T): T[][] {
  return Array.from({ length: ROWS }, () => Array.from({ length: COLUMNS }, () => value));
}

export function createBoard(config: BoardConfig): Board {
  if (config.layout.length !== ROWS || config.layout.some((row) => row.length !== COLUMNS)) {
    throw new Error(`The board layout must be ${ROWS} rows of ${COLUMNS} slots`);
  }
  let nextId = 1;
  const belts = config.layout.map((row, rowIndex) => {
    const slots = row.map((spec) => (spec ? partFromSpec(nextId++, spec) : null));
    const setup = config.belts[rowIndex];
    if (!setup) throw new Error(`No belt setup for row ${rowIndex}`);
    return createBelt({ slots, ...setup });
  });
  return {
    belts,
    refill: emptyGrid(false),
    covered: emptyGrid(false),
    spawn: config.spawn,
    openingIndex: 0,
    nextId,
    rng: createRng(config.seed),
  };
}

export function partAt(board: Board, row: number, column: number): Part | null {
  return board.belts[row]?.slots[column] ?? null;
}

export function setPartAt(board: Board, row: number, column: number, part: Part | null): void {
  const belt = board.belts[row];
  if (!belt || column < 0 || column >= COLUMNS) throw new Error(`No cell ${row},${column}`);
  belt.slots[column] = part;
}

/** Where a part is now (it may have moved since the touch that targeted it); null if gone. */
export function findPartCell(board: Board, partId: number): { row: number; column: number } | null {
  for (let row = 0; row < board.belts.length; row++) {
    const column = board.belts[row]!.slots.findIndex((part) => part?.id === partId);
    if (column >= 0) return { row, column };
  }
  return null;
}

/** A cell is active when no raised piece covers it. */
export function isActive(board: Board, row: number, column: number): boolean {
  return board.covered[row]?.[column] === false;
}

export function setCovered(board: Board, row: number, column: number, covered: boolean): void {
  const coveredRow = board.covered[row];
  if (!coveredRow || column < 0 || column >= COLUMNS) throw new Error(`No cell ${row},${column}`);
  coveredRow[column] = covered;
}

/** Empties a cell after a clear; the slot refills on its belt's next step. */
export function clearCell(board: Board, row: number, column: number): void {
  setPartAt(board, row, column, null);
  const refillRow = board.refill[row];
  if (refillRow) refillRow[column] = true;
}

function drawSpecial(board: Board): SpawnSpecial | null {
  const specials = board.spawn.specials ?? {};
  for (const kind of ["blocker", "wildcard", "bomb", "multiplier"] as const) {
    const chance = specials[kind] ?? 0;
    if (chance > 0 && board.rng.next() < chance) return kind;
  }
  return null;
}

function drawRandomSpec(board: Board): PartSpec {
  const { types, typeWeights, shapeWeights } = board.spawn;
  const weights = typeWeights ?? Array.from({ length: types }, () => 1);
  const type = board.rng.weighted(weights.slice(0, types));
  const special = drawSpecial(board);
  if (special === "blocker" || special === "wildcard") return { special };
  const shape = SHAPES[board.rng.weighted(SHAPES.map((name) => shapeWeights[name] ?? 0))] ?? "end";
  const orientation = board.rng.int(0, 3);
  return { type, shape, orientation, special: special ?? "none" };
}

/** The next part from the opening sequence, then from the seeded random draw. */
export function spawnPart(board: Board): Part {
  const opening = board.spawn.opening ?? [];
  const spec = board.openingIndex < opening.length ? opening[board.openingIndex++] : undefined;
  return partFromSpec(board.nextId++, spec ?? drawRandomSpec(board));
}

/**
 * Called after a belt moved one step: the refill marks move with it, then every marked slot
 * gets a new part. Returns the columns that were filled.
 */
export function afterBeltStep(board: Board, row: number): number[] {
  const belt = board.belts[row];
  const marks = board.refill[row];
  if (!belt || !marks) return [];
  const shifted = new Array<boolean>(COLUMNS).fill(false);
  for (let column = 0; column < COLUMNS; column++) {
    shifted[(column + belt.direction + COLUMNS) % COLUMNS] = marks[column] ?? false;
  }
  const filled: number[] = [];
  for (let column = 0; column < COLUMNS; column++) {
    if (!shifted[column]) continue;
    shifted[column] = false;
    if (belt.slots[column] === null) {
      belt.slots[column] = spawnPart(board);
      filled.push(column);
    }
  }
  board.refill[row] = shifted;
  return filled;
}

/** Steps a belt once and refills; used by the simulation and tests. */
export function stepRow(board: Board, row: number): number[] {
  const belt = board.belts[row];
  if (!belt) return [];
  stepBelt(belt);
  return afterBeltStep(board, row);
}

/** Deep copy for undo snapshots and the level checker (parts are frozen and shared). */
export function cloneBoard(board: Board): Board {
  const rng = createRng(0);
  rng.setState(board.rng.getState());
  return {
    belts: board.belts.map((belt) => ({ ...belt, slots: [...belt.slots] })),
    refill: board.refill.map((row) => [...row]),
    covered: board.covered.map((row) => [...row]),
    spawn: board.spawn,
    openingIndex: board.openingIndex,
    nextId: board.nextId,
    rng,
  };
}
