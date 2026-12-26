// Level data (SPEC 2.9 and 4): the JSON format, its validation with readable messages, goal
// progress, the win and fail rules and the stars.

import { BELT_LENGTH, type Direction } from "./belt";
import { ROWS, type PartSpec, type SpawnConfig } from "./board";
import { BOARD_CELLS } from "./fixedLayer";
import type { IntervalRange } from "./reversal";
import { ALL_SIDES, MAX_TYPES, SHAPES } from "./part";

export const DEFAULT_CAPACITY = 14;
export const DEFAULT_DIRECTIONS: readonly Direction[] = [1, -1, 1, -1];

export type BoosterKind = "hint" | "slow" | "freeze" | "wildcard" | "undo" | "megaRotate";
export const BOOSTER_KINDS: readonly BoosterKind[] = [
  "hint",
  "slow",
  "freeze",
  "wildcard",
  "undo",
  "megaRotate",
];

export type Goal =
  | { kind: "score"; target: number }
  /** N combinations, optionally only of one type and/or of at least minSize parts. */
  | { kind: "combos"; count: number; type?: number; minSize?: number }
  | { kind: "clearBlockers" };

export interface SpeedPad {
  belt: number;
  /** Columns drawn with pad chevrons; the whole belt steps twice as fast (SPEC 6). */
  columns: number[];
}

export interface Portal {
  /** A part wrapping out of this belt... */
  from: number;
  /** ...arrives in this belt at the same entry column, swapping with the part there. */
  to: number;
}

export interface LevelData {
  id: string;
  chapter: number;
  /** Seconds; 0 means no limit (Endless). */
  timeLimit: number;
  speedStart: number;
  speedEnd: number;
  /** Seconds of the speed ramp; defaults to timeLimit. */
  rampSeconds?: number;
  /** One per belt, top to bottom. */
  directions?: Direction[];
  /** Reversal interval range per belt in seconds; null = no timer. */
  /** One per belt (ROWS of them): an interval range or null for no timed reversal. */
  reversals: Array<IntervalRange | null>;
  spawn: SpawnConfig;
  layout: Array<Array<PartSpec | null>>;
  capacity?: number;
  goals: Goal[];
  /** Score thresholds for 2 and 3 stars. */
  stars: [number, number];
  twists?: { pads?: SpeedPad[]; portals?: Portal[] };
  boosters?: BoosterKind[];
  /** One-line prompt shown above the board (tutorial levels). */
  tutorial?: string;
  /** Boss levels (every 10th) have a lower bot win-rate target in the level checker. */
  boss?: boolean;
  /** Level checker target: share of bot runs (0-1) that must win. */
  minWinRate?: number;
}

// ---------- validation ----------

type Problems = string[];

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isIndex(value: unknown, limit: number): value is number {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) < limit;
}

function checkPartSpec(spec: unknown, where: string, problems: Problems): void {
  if (spec === null) return;
  if (!isObject(spec)) {
    problems.push(`${where}: must be a part object or null`);
    return;
  }
  if (typeof spec.badToken === "string") {
    problems.push(`${where}: unknown part "${spec.badToken}"`);
    return;
  }
  const special = spec.special ?? "none";
  if (!["none", "bomb", "multiplier", "wildcard", "blocker"].includes(special as string)) {
    problems.push(`${where}: unknown special "${String(special)}"`);
  }
  if (special === "wildcard" || special === "blocker") return;
  if (!isIndex(spec.type, MAX_TYPES)) problems.push(`${where}: type must be 0-${MAX_TYPES - 1}`);
  if (spec.edges !== undefined && !isIndex(spec.edges, ALL_SIDES + 1)) {
    problems.push(`${where}: edges must be 0-${ALL_SIDES}`);
  }
  if (spec.shape !== undefined && !SHAPES.includes(spec.shape as never)) {
    problems.push(`${where}: unknown shape "${String(spec.shape)}"`);
  }
  if (spec.edges === undefined && spec.shape === undefined) {
    problems.push(`${where}: needs edges or shape`);
  }
}

function checkGoal(goal: unknown, where: string, problems: Problems): void {
  if (!isObject(goal)) {
    problems.push(`${where}: must be an object`);
    return;
  }
  if (goal.kind === "score") {
    if (!isNumber(goal.target) || goal.target <= 0) problems.push(`${where}: target must be > 0`);
  } else if (goal.kind === "combos") {
    if (!Number.isInteger(goal.count) || (goal.count as number) <= 0) {
      problems.push(`${where}: count must be a whole number > 0`);
    }
    if (goal.type !== undefined && !isIndex(goal.type, MAX_TYPES)) {
      problems.push(`${where}: type must be 0-${MAX_TYPES - 1}`);
    }
    if (
      goal.minSize !== undefined &&
      !(Number.isInteger(goal.minSize) && (goal.minSize as number) >= 3)
    ) {
      problems.push(`${where}: minSize must be a whole number >= 3`);
    }
  } else if (goal.kind !== "clearBlockers") {
    problems.push(`${where}: unknown goal kind "${String(goal.kind)}"`);
  }
}

// ---------- compact text form ----------
// Level files may write a layout row as one string of 6 tokens and the opening sequence as one
// string of tokens: "." empty, "B" blocker, "W" wildcard, or type digit + edge mask as one hex
// digit (TOP=1 RIGHT=2 BOTTOM=4 LEFT=8) with an optional "b" (bomb) or "m" (multiplier) suffix.
// Example: "02 0a 08 . 1fb . W".

const TOKEN_PATTERN = /^([0-5])([0-9a-f])([bm]?)$/;

/** A part from one token; null for "."; undefined for a token that does not parse. */
export function parsePartToken(token: string): PartSpec | null | undefined {
  if (token === ".") return null;
  if (token === "B") return { special: "blocker" };
  if (token === "W") return { special: "wildcard" };
  const match = TOKEN_PATTERN.exec(token);
  if (!match) return undefined;
  const special = match[3] === "b" ? "bomb" : match[3] === "m" ? "multiplier" : "none";
  return { type: Number(match[1]), edges: Number.parseInt(match[2]!, 16), special };
}

function expandTokens(text: string): unknown[] {
  const tokens = text
    .trim()
    .split(/\s+/)
    .filter((token) => token !== "");
  // An unknown token becomes a marker object that validation reports with its text.
  return tokens.map((token) => {
    const spec = parsePartToken(token);
    return spec === undefined ? { badToken: token } : spec;
  });
}

/** Returns a copy of the level with text rows and text openings expanded to part objects. */
export function expandLevelText(json: unknown): unknown {
  if (!isObject(json)) return json;
  const copy: Record<string, unknown> = { ...json };
  if (Array.isArray(json.layout)) {
    copy.layout = json.layout.map((row: unknown) =>
      typeof row === "string" ? expandTokens(row) : row,
    );
  }
  if (isObject(json.spawn) && typeof json.spawn.opening === "string") {
    copy.spawn = { ...json.spawn, opening: expandTokens(json.spawn.opening) };
  }
  return copy;
}

function checkLayout(layout: unknown, problems: Problems): void {
  if (!Array.isArray(layout) || layout.length !== ROWS) {
    problems.push(`layout: must be ${ROWS} rows`);
    return;
  }
  layout.forEach((row: unknown, rowIndex) => {
    if (!Array.isArray(row) || row.length !== BELT_LENGTH) {
      problems.push(`layout[${rowIndex}]: must be ${BELT_LENGTH} slots`);
      return;
    }
    row.forEach((spec: unknown, column) =>
      checkPartSpec(spec, `layout[${rowIndex}][${column}]`, problems),
    );
  });
}

function checkSpawn(spawn: unknown, problems: Problems): void {
  if (!isObject(spawn)) {
    problems.push("spawn: missing");
    return;
  }
  const types = spawn.types;
  if (!(Number.isInteger(types) && (types as number) >= 1 && (types as number) <= MAX_TYPES)) {
    problems.push(`spawn.types: must be 1-${MAX_TYPES}`);
  }
  if (!isObject(spawn.shapeWeights)) {
    problems.push("spawn.shapeWeights: missing");
  } else {
    const weights = SHAPES.map(
      (shape) => (spawn.shapeWeights as Record<string, unknown>)[shape] ?? 0,
    );
    if (
      weights.some((weight) => !isNumber(weight) || weight < 0) ||
      weights.every((weight) => weight === 0)
    ) {
      problems.push("spawn.shapeWeights: need non-negative numbers, at least one above 0");
    }
  }
  if (spawn.opening !== undefined) {
    if (!Array.isArray(spawn.opening)) problems.push("spawn.opening: must be a list");
    else
      spawn.opening.forEach((spec, index) =>
        checkPartSpec(spec, `spawn.opening[${index}]`, problems),
      );
  }
}

function checkReversals(reversals: unknown, problems: Problems): void {
  if (!Array.isArray(reversals) || reversals.length !== ROWS) {
    problems.push(`reversals: must list ${ROWS} entries (a [min, max] range or null)`);
    return;
  }
  reversals.forEach((range: unknown, belt) => {
    if (range === null) return;
    const ok =
      Array.isArray(range) &&
      range.length === 2 &&
      isNumber(range[0]) &&
      isNumber(range[1]) &&
      range[0] > 1 &&
      range[0] <= range[1];
    if (!ok) problems.push(`reversals[${belt}]: must be [min, max] with 1 < min <= max`);
  });
}

function checkTwists(twists: unknown, problems: Problems): void {
  if (twists === undefined) return;
  if (!isObject(twists)) {
    problems.push("twists: must be an object");
    return;
  }
  const pads = (twists.pads ?? []) as unknown[];
  pads.forEach((pad, index) => {
    const ok =
      isObject(pad) &&
      isIndex(pad.belt, ROWS) &&
      Array.isArray(pad.columns) &&
      pad.columns.every((column) => isIndex(column, BELT_LENGTH));
    if (!ok)
      problems.push(
        `twists.pads[${index}]: needs belt 0-${ROWS - 1} and columns 0-${BELT_LENGTH - 1}`,
      );
  });
  const portals = (twists.portals ?? []) as unknown[];
  portals.forEach((portal, index) => {
    const ok =
      isObject(portal) &&
      isIndex(portal.from, ROWS) &&
      isIndex(portal.to, ROWS) &&
      portal.from !== portal.to;
    if (!ok) problems.push(`twists.portals[${index}]: needs two different belts 0-${ROWS - 1}`);
  });
}

/** Every problem with a level file, as readable lines; empty when the level is valid. */
export function levelProblems(source: unknown): string[] {
  const problems: Problems = [];
  // Text rows ("02 0a . B") are expanded to part objects before checking.
  const json = expandLevelText(source);
  if (!isObject(json)) return ["level: must be an object"];
  const level = json;
  const checks: Array<[boolean, string]> = [
    [typeof level.id === "string" && level.id !== "", "id: must be a non-empty string"],
    [
      Number.isInteger(level.chapter) && (level.chapter as number) >= 0,
      "chapter: must be a whole number",
    ],
    [isNumber(level.timeLimit) && level.timeLimit >= 0, "timeLimit: must be >= 0 seconds"],
    [isNumber(level.speedStart) && level.speedStart > 0, "speedStart: must be > 0"],
    [isNumber(level.speedEnd) && level.speedEnd > 0, "speedEnd: must be > 0"],
    [
      level.directions === undefined ||
        (Array.isArray(level.directions) &&
          level.directions.length === ROWS &&
          level.directions.every((direction) => direction === 1 || direction === -1)),
      `directions: must list ${ROWS} entries of 1 or -1`,
    ],
  ];
  for (const [ok, message] of checks) if (!ok) problems.push(message);
  checkReversals(level.reversals, problems);
  checkSpawn(level.spawn, problems);
  checkLayout(level.layout, problems);
  const capacity = level.capacity ?? DEFAULT_CAPACITY;
  if (!(
    Number.isInteger(capacity) &&
    (capacity as number) >= 3 &&
    (capacity as number) <= BOARD_CELLS
  )) {
    problems.push(`capacity: must be 3-${BOARD_CELLS}`);
  }
  if (!Array.isArray(level.goals) || level.goals.length === 0) {
    problems.push("goals: need at least one goal");
  } else {
    level.goals.forEach((goal, index) => checkGoal(goal, `goals[${index}]`, problems));
  }
  const stars = level.stars;
  if (!(
    Array.isArray(stars) &&
    stars.length === 2 &&
    isNumber(stars[0]) &&
    isNumber(stars[1]) &&
    stars[0] <= stars[1]
  )) {
    problems.push("stars: must be [twoStarScore, threeStarScore] with two <= three");
  }
  checkTwists(level.twists, problems);
  if (level.tutorial !== undefined && typeof level.tutorial !== "string") {
    problems.push("tutorial: must be text");
  }
  if (level.boss !== undefined && typeof level.boss !== "boolean")
    problems.push("boss: must be true or false");
  if (
    level.minWinRate !== undefined &&
    !(isNumber(level.minWinRate) && level.minWinRate >= 0 && level.minWinRate <= 1)
  ) {
    problems.push("minWinRate: must be 0-1");
  }
  if (level.boosters !== undefined) {
    const ok =
      Array.isArray(level.boosters) &&
      level.boosters.every((kind) => BOOSTER_KINDS.includes(kind as BoosterKind));
    if (!ok) problems.push(`boosters: allowed values are ${BOOSTER_KINDS.join(", ")}`);
  }
  return problems;
}

/** Validates and returns the level; throws one error listing every problem. */
export function parseLevel(json: unknown): LevelData {
  const problems = levelProblems(json);
  if (problems.length > 0) {
    const id = isObject(json) && typeof json.id === "string" ? json.id : "?";
    throw new Error(`Level ${id} is invalid:\n- ${problems.join("\n- ")}`);
  }
  return expandLevelText(json) as LevelData;
}

// ---------- goals, outcome, stars ----------

export interface GoalProgress {
  /** Combinations counted per goal index (only for combos goals). */
  combos: number[];
}

export interface GoalState {
  score: number;
  /** Blockers left on the board (active or covered). */
  blockersLeft: number;
}

export function createGoalProgress(goals: readonly Goal[]): GoalProgress {
  return { combos: goals.map(() => 0) };
}

export function recordCombination(
  goals: readonly Goal[],
  progress: GoalProgress,
  combination: { type: number; size: number },
): void {
  goals.forEach((goal, index) => {
    if (goal.kind !== "combos") return;
    if (goal.type !== undefined && goal.type !== combination.type) return;
    if (goal.minSize !== undefined && combination.size < goal.minSize) return;
    progress.combos[index] = (progress.combos[index] ?? 0) + 1;
  });
}

export function goalMet(
  goal: Goal,
  index: number,
  progress: GoalProgress,
  state: GoalState,
): boolean {
  if (goal.kind === "score") return state.score >= goal.target;
  if (goal.kind === "combos") return (progress.combos[index] ?? 0) >= goal.count;
  return state.blockersLeft === 0;
}

export function allGoalsMet(
  goals: readonly Goal[],
  progress: GoalProgress,
  state: GoalState,
): boolean {
  return goals.every((goal, index) => goalMet(goal, index, progress, state));
}

export type Outcome = "playing" | "win" | { fail: "time" | "layerFull" };

/**
 * Win beats fail in the same tick (a last-second clear or a goal met by the raise that filled
 * the layer still wins; SPEC 6). Capacity BOARD_CELLS (the tutorial) never fails by a full layer.
 */
export function levelOutcome(input: {
  goalsMet: boolean;
  timeLimit: number;
  elapsed: number;
  layerFull: boolean;
  capacity: number;
}): Outcome {
  if (input.goalsMet) return "win";
  if (input.layerFull && input.capacity < BOARD_CELLS) return { fail: "layerFull" };
  if (input.timeLimit > 0 && input.elapsed >= input.timeLimit) return { fail: "time" };
  return "playing";
}

export function starsFor(score: number, thresholds: readonly [number, number]): 1 | 2 | 3 {
  if (score >= thresholds[1]) return 3;
  if (score >= thresholds[0]) return 2;
  return 1;
}
