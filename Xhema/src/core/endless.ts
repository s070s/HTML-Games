// Endless mode (SPEC 2.6, 2.9): no time limit, one long speed ramp, part types growing from 4
// to 6 over time, 3 shields. A full layer is a big clear that costs a shield; the run ends when
// the layer fills with no shield left. Numbers come from src/data/endless.json.

import { COLUMNS, ROWS, setPartAt, spawnPart, type Board, type SpawnSpecial } from "./board";
import { BOARD_CELLS } from "./fixedLayer";
import type { LevelData } from "./level";
import type { IntervalRange } from "./reversal";
import type { Shape } from "./part";

export interface EndlessRules {
  speedStart: number;
  speedEnd: number;
  rampSeconds: number;
  /** One interval range per belt (ROWS of them). */
  reversals: IntervalRange[];
  /** Layer capacity at the start of the run. */
  capacity: number;
  /** Capacity the layer shrinks to over `capacityRampSeconds` (pressure ramp); none = fixed. */
  capacityEnd?: number;
  capacityRampSeconds?: number;
  shields: number;
  /** Types in play from `at` seconds on; sorted by `at`, first entry at 0. */
  typeSchedule: Array<{ at: number; types: number }>;
  shapeWeights: Record<Shape, number>;
  specials: Partial<Record<SpawnSpecial, number>>;
  /** 4 strings of 6 characters: "1" = start with a part there. */
  startPattern: string[];
}

export function endlessProblems(rules: EndlessRules): string[] {
  const problems: string[] = [];
  const schedule = rules.typeSchedule;
  if (schedule.length === 0 || schedule[0]!.at !== 0) {
    problems.push("typeSchedule: must start at 0 s");
  }
  for (let index = 1; index < schedule.length; index++) {
    if (schedule[index]!.at <= schedule[index - 1]!.at) {
      problems.push("typeSchedule: times must increase");
    }
  }
  if (schedule.some((entry) => entry.types < 1 || entry.types > 6)) {
    problems.push("typeSchedule: types must be 1-6");
  }
  if (!(rules.shields >= 0)) problems.push("shields: must be >= 0");
  if (!(rules.capacity >= 3 && rules.capacity <= BOARD_CELLS)) {
    problems.push(`capacity: must be 3-${BOARD_CELLS}`);
  }
  if (
    rules.capacityEnd !== undefined &&
    !(rules.capacityEnd >= 3 && rules.capacityEnd <= rules.capacity)
  ) {
    problems.push("capacityEnd: must be 3 up to capacity");
  }
  if (rules.capacityRampSeconds !== undefined && !(rules.capacityRampSeconds > 0)) {
    problems.push("capacityRampSeconds: must be above 0");
  }
  const patternOk =
    rules.startPattern.length === ROWS &&
    rules.startPattern.every((row) => row.length === COLUMNS && /^[01]+$/.test(row));
  if (!patternOk) problems.push(`startPattern: needs ${ROWS} rows of ${COLUMNS} characters 0/1`);
  return problems;
}

/** Types in play at a moment of the run. */
export function typesAt(rules: EndlessRules, seconds: number): number {
  let types = rules.typeSchedule[0]?.types ?? 4;
  for (const entry of rules.typeSchedule) if (seconds >= entry.at) types = entry.types;
  return types;
}

/**
 * Layer capacity at a moment of the run. Chains keep emptying the layer, so without this ramp a
 * run could last for ever; shrinking it builds pressure until a full layer costs the shields.
 */
export function capacityAt(rules: EndlessRules, seconds: number): number {
  if (rules.capacityEnd === undefined) return rules.capacity;
  const share = Math.min(1, seconds / (rules.capacityRampSeconds ?? rules.rampSeconds));
  return Math.round(rules.capacity + (rules.capacityEnd - rules.capacity) * share);
}

/** The level data an Endless run starts from (empty layout; fillStart adds the parts). */
export function endlessLevel(rules: EndlessRules): LevelData {
  return {
    id: "endless",
    chapter: 0,
    timeLimit: 0,
    speedStart: rules.speedStart,
    speedEnd: rules.speedEnd,
    rampSeconds: rules.rampSeconds,
    reversals: rules.reversals,
    spawn: {
      types: typesAt(rules, 0),
      shapeWeights: rules.shapeWeights,
      specials: rules.specials,
    },
    layout: Array.from({ length: ROWS }, () => Array.from({ length: COLUMNS }, () => null)),
    capacity: rules.capacity,
    goals: [{ kind: "score", target: Number.MAX_SAFE_INTEGER }],
    stars: [0, 0],
  };
}

/** Spawns the start parts where the pattern says "1". */
export function fillStart(board: Board, rules: EndlessRules): void {
  rules.startPattern.forEach((pattern, row) => {
    for (let column = 0; column < COLUMNS; column++) {
      if (pattern[column] === "1") setPartAt(board, row, column, spawnPart(board));
    }
  });
}
