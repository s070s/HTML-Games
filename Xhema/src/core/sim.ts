// The simulation (SPEC 4): owns the game state and advances it in fixed 1/60 s ticks.
// Each tick: commands -> belt steps (refills, portals) -> combinations -> raise -> full-layer
// check -> chains -> specials and scoring -> reversals -> Endless type growth -> win/fail.
// Same level + seed + commands = same events (tests, replays, the level checker).

import { advanceBelt, freezeBelt, holdBelt, releaseBelt, reverseBelt } from "./belt";
import {
  COLUMNS,
  ROWS,
  afterBeltStep,
  clearCell,
  createBoard,
  isActive,
  partAt,
  setPartAt,
  spawnPart,
  type Board,
} from "./board";
import {
  FREEZE_SECONDS,
  PRE_LEVEL_WILDCARD_CELL,
  SLOW_FACTOR,
  SLOW_PRE_LEVEL_SECONDS,
  SLOW_SECONDS,
  findHint,
  megaRotate,
  turnablePart,
  placeWildcard,
} from "./boosters";
import { applyChains, findChains } from "./chain";
import { capacityAt, endlessLevel, fillStart, typesAt, type EndlessRules } from "./endless";
import type { BoosterCommand, Command, FailReason, SimEvent, TimedEvent } from "./events";
import {
  coverage,
  createFixedLayer,
  isFull,
  raise,
  removePiece,
  type FixedLayer,
} from "./fixedLayer";
import {
  DEFAULT_CAPACITY,
  DEFAULT_DIRECTIONS,
  allGoalsMet,
  createGoalProgress,
  levelOutcome,
  recordCombination,
  starsFor,
  type BoosterKind,
  type GoalProgress,
  type LevelData,
} from "./level";
import { findCombinations, type Cell } from "./links";
import { rotateClockwise } from "./part";
import {
  createReversals,
  requestComboReversal,
  updateReversals,
  type ReversalState,
} from "./reversal";
import { createRng } from "./rng";
import { createScore, scoreBigClear, scoreClear, updateScore, type ScoreState } from "./scoring";
import { restoreSnapshot, takeSnapshot, type Snapshot } from "./snapshot";
import { specialEffects } from "./specials";
import { applyPortals, padFactor } from "./twists";

export const TICK_SECONDS = 1 / 60;
export const SPEED_ASSIST_FACTOR = 0.75;
/** Safety cap on resolve passes per tick (uncovered parts can link again). */
const MAX_RESOLVE_PASSES = 8;
/** Mixed into the seed so reversal timers do not share the spawn sequence. */
const REVERSAL_SEED_SALT = 0x9e3779b9;

export interface SimOptions {
  seed: number;
  speedAssist?: boolean;
  /** Boosters used on the level intro screen. */
  startBoosters?: Array<"slow" | "wildcard">;
  /** Present for an Endless run. */
  endless?: EndlessRules;
}

export type SimStatus = "playing" | "won" | "failed";

export interface Sim {
  level: LevelData;
  options: SimOptions;
  board: Board;
  fixed: FixedLayer;
  reversals: ReversalState;
  score: ScoreState;
  goals: GoalProgress;
  tick: number;
  elapsed: number;
  slowLeft: number;
  shields: number;
  status: SimStatus;
  undo: Snapshot | null;
  queue: Array<{ tick: number; command: Command }>;
  /** Ticks since the last combination or chain (drives stirring, SPEC 6). */
  quietTicks: number;
}

/** A board with no combination or chain for this long gets one part replaced (SPEC 6)... */
export const STIR_AFTER_SECONDS = 8;
/** ...and another one this often until something combines. */
export const STIR_EVERY_SECONDS = 2;
const STIR_AFTER_TICKS = Math.round(STIR_AFTER_SECONDS / TICK_SECONDS);
const STIR_EVERY_TICKS = Math.round(STIR_EVERY_SECONDS / TICK_SECONDS);

export function createSim(levelData: LevelData, options: SimOptions): Sim {
  const level = options.endless ? endlessLevel(options.endless) : levelData;
  const directions = level.directions ?? DEFAULT_DIRECTIONS;
  const setup = (row: number) => ({
    direction: directions[row] ?? 1,
    speedStart: level.speedStart,
    speedEnd: level.speedEnd,
    rampSeconds: level.rampSeconds ?? level.timeLimit,
  });
  const board = createBoard({
    layout: level.layout,
    belts: Array.from({ length: ROWS }, (_, row) => setup(row)),
    spawn: level.spawn,
    seed: options.seed,
  });
  if (options.endless) fillStart(board, options.endless);
  const sim: Sim = {
    level,
    options,
    board,
    fixed: createFixedLayer(),
    reversals: createReversals(
      level.reversals,
      createRng((options.seed ^ REVERSAL_SEED_SALT) >>> 0),
    ),
    score: createScore(),
    goals: createGoalProgress(level.goals),
    tick: 0,
    elapsed: 0,
    slowLeft: 0,
    shields: options.endless?.shields ?? 0,
    status: "playing",
    undo: null,
    queue: [],
    quietTicks: 0,
  };
  applyStartBoosters(sim);
  return sim;
}

function applyStartBoosters(sim: Sim): void {
  for (const booster of sim.options.startBoosters ?? []) {
    if (booster === "slow") sim.slowLeft = Math.max(sim.slowLeft, SLOW_PRE_LEVEL_SECONDS);
    if (booster === "wildcard") {
      placeWildcard(sim.board, PRE_LEVEL_WILDCARD_CELL.row, PRE_LEVEL_WILDCARD_CELL.column);
    }
  }
}

/** Queues a command for a tick (default: the next tick to run). */
export function queueCommand(sim: Sim, command: Command, tick = sim.tick): void {
  sim.queue.push({ tick: Math.max(tick, sim.tick), command });
}

export function capacityOf(sim: Sim): number {
  if (sim.options.endless) return capacityAt(sim.options.endless, sim.elapsed);
  return sim.level.capacity ?? DEFAULT_CAPACITY;
}

export function blockersLeft(board: Board): number {
  let count = 0;
  for (const belt of board.belts)
    for (const part of belt.slots) if (part?.special === "blocker") count++;
  return count;
}

// ---------- commands ----------

function boosterAllowed(sim: Sim, booster: BoosterKind): boolean {
  return sim.level.boosters === undefined || sim.level.boosters.includes(booster);
}

function applyBooster(sim: Sim, command: BoosterCommand, out: SimEvent[]): void {
  const { booster } = command;
  const reject = (): void => {
    out.push({ type: "boosterRejected", booster });
  };
  if (!boosterAllowed(sim, booster)) return reject();
  switch (command.booster) {
    case "hint":
      out.push(
        { type: "booster", booster },
        { type: "hint", target: findHint(sim.board, sim.fixed) },
      );
      return;
    case "slow":
      sim.slowLeft = Math.max(sim.slowLeft, SLOW_SECONDS);
      out.push({ type: "booster", booster });
      return;
    case "freeze": {
      const belt = sim.board.belts[command.belt];
      if (!belt) return reject();
      freezeBelt(belt, FREEZE_SECONDS);
      out.push({ type: "booster", booster });
      return;
    }
    case "wildcard":
      if (!placeWildcard(sim.board, command.row, command.column)) return reject();
      out.push({ type: "booster", booster });
      return;
    case "megaRotate": {
      if (command.column < 0 || command.column >= COLUMNS) return reject();
      out.push({ type: "booster", booster });
      for (const { row, part } of megaRotate(sim.board, command.column)) {
        out.push({ type: "rotate", row, column: command.column, part });
      }
      return;
    }
    case "undo":
      if (!sim.undo) return reject();
      restoreSnapshot(sim, sim.undo);
      sim.undo = null;
      // A full cell of travel before the next step, so the player can react.
      for (const belt of sim.board.belts) belt.accumulator = 0;
      out.push({ type: "booster", booster });
      return;
  }
}

function applyCommand(sim: Sim, command: Command, out: SimEvent[]): void {
  if (command.kind === "booster") return applyBooster(sim, command, out);
  if (command.kind === "rotate") {
    const { row, column } = command;
    const part = turnablePart(sim.board, row, column);
    if (!part) {
      out.push({ type: "rotateRejected", row, column });
      return;
    }
    const turned = rotateClockwise(part);
    setPartAt(sim.board, row, column, turned);
    out.push({ type: "rotate", row, column, part: turned });
    return;
  }
  const belt = sim.board.belts[command.belt];
  if (!belt) return;
  if (command.kind === "holdStart") {
    out.push(
      holdBelt(belt)
        ? { type: "hold", belt: command.belt, holding: true }
        : { type: "holdRejected", belt: command.belt },
    );
  } else if (belt.holding) {
    releaseBelt(belt);
    out.push({ type: "hold", belt: command.belt, holding: false });
  }
}

function takeCommands(sim: Sim): Command[] {
  const due = sim.queue.filter((entry) => entry.tick <= sim.tick).map((entry) => entry.command);
  sim.queue = sim.queue.filter((entry) => entry.tick > sim.tick);
  return due;
}

// ---------- belts ----------

function speedFactor(sim: Sim, belt: number): number {
  const assist = sim.options.speedAssist ? SPEED_ASSIST_FACTOR : 1;
  const slow = sim.slowLeft > 0 ? SLOW_FACTOR : 1;
  return assist * slow * padFactor(sim.level.twists?.pads, belt);
}

function moveBelts(sim: Sim, out: SimEvent[]): void {
  sim.board.belts.forEach((belt, row) => {
    const wasHolding = belt.holding;
    advanceBelt(belt, TICK_SECONDS, sim.elapsed, speedFactor(sim, row), () => {
      out.push({ type: "step", belt: row, direction: belt.direction });
      for (const column of afterBeltStep(sim.board, row)) {
        out.push({ type: "spawn", row, column, part: partAt(sim.board, row, column)! });
      }
      for (const swap of applyPortals(sim.board, row, sim.level.twists?.portals)) {
        out.push({ type: "portal", ...swap });
      }
    });
    if (wasHolding && !belt.holding) out.push({ type: "hold", belt: row, holding: false });
  });
}

// ---------- resolution ----------

function clearExtras(sim: Sim, cells: Cell[], out: SimEvent[]): void {
  if (cells.length === 0) return;
  for (const cell of cells) clearCell(sim.board, cell.row, cell.column);
  out.push({ type: "clear", cells });
}

function raiseCombinations(sim: Sim, out: SimEvent[], comboRows: Set<number>): boolean {
  const groups = findCombinations(sim.board);
  if (groups.length === 0) return false;
  for (const group of groups) {
    const effects = specialEffects(sim.board, group.cells);
    const piece = raise(sim.board, sim.fixed, group);
    clearExtras(sim, effects.extraClears, out);
    const scored = scoreClear(sim.score, {
      parts: group.cells.length,
      isChain: false,
      multipliers: effects.multipliers,
    });
    recordCombination(sim.level.goals, sim.goals, { type: group.type, size: group.cells.length });
    out.push(
      {
        type: "combo",
        groupType: group.type,
        cells: group.cells,
        points: scored.points,
        multiplier: scored.partMultiplier,
      },
      { type: "raise", piece },
    );
    for (const cell of group.cells) comboRows.add(cell.row);
  }
  return true;
}

function resolveChains(sim: Sim, out: SimEvent[]): boolean {
  const chains = findChains(sim.board, sim.fixed);
  for (const chain of chains) {
    const effects = specialEffects(sim.board, chain.beltCells);
    applyChains(sim.board, sim.fixed, [chain]);
    clearExtras(sim, effects.extraClears, out);
    const scored = scoreClear(sim.score, {
      parts: chain.partCount,
      isChain: true,
      multipliers: effects.multipliers,
    });
    out.push({
      type: "chain",
      pieceId: chain.pieceId,
      pieceCells: chain.pieceCells,
      beltCells: chain.beltCells,
      points: scored.points,
      chainMultiplier: scored.chainMultiplier,
    });
  }
  return chains.length > 0;
}

/** Endless: a full layer clears every raised piece for a shield; no shield left ends the run. */
function bigClear(sim: Sim, out: SimEvent[]): void {
  if (sim.shields === 0) {
    finish(sim, { fail: "shields" }, out);
    return;
  }
  const cells = coverage(sim.fixed);
  for (const piece of [...sim.fixed.pieces]) removePiece(sim.board, sim.fixed, piece.id);
  sim.shields--;
  out.push({
    type: "bigClear",
    cells,
    points: scoreBigClear(sim.score, cells),
    shieldsLeft: sim.shields,
  });
}

interface Resolution {
  /** A combination was raised this tick (Undo can go back to before it). */
  combined: boolean;
  /** The layer reached capacity in a level (the outcome check fails it). */
  layerFull: boolean;
  /** Belts that held a part of a combination; they reverse after the warning. */
  comboRows: Set<number>;
}

function resolve(sim: Sim, out: SimEvent[]): Resolution {
  const result: Resolution = { combined: false, layerFull: false, comboRows: new Set() };
  for (let pass = 0; pass < MAX_RESOLVE_PASSES; pass++) {
    const raised = raiseCombinations(sim, out, result.comboRows);
    if (raised) result.combined = true;
    if (raised && isFull(sim.fixed, capacityOf(sim))) {
      if (!sim.options.endless) {
        result.layerFull = true;
        break;
      }
      bigClear(sim, out);
      if (sim.status !== "playing") return result;
    }
    const chained = resolveChains(sim, out);
    if (!raised && !chained) break;
  }
  return result;
}

// ---------- tick ----------

function finish(sim: Sim, outcome: "win" | { fail: FailReason }, out: SimEvent[]): void {
  const score = sim.score.score;
  if (outcome === "win") {
    sim.status = "won";
    out.push({ type: "win", score, stars: starsFor(score, sim.level.stars) });
  } else {
    sim.status = "failed";
    out.push({ type: "fail", reason: outcome.fail, score });
  }
}

function growTypes(sim: Sim, out: SimEvent[]): void {
  const rules = sim.options.endless;
  if (!rules) return;
  const types = typesAt(rules, sim.elapsed);
  if (types === sim.board.spawn.types) return;
  sim.board.spawn = { ...sim.board.spawn, types };
  out.push({ type: "typesGrew", types });
}

function isStirTick(quietTicks: number): boolean {
  if (quietTicks < STIR_AFTER_TICKS) return false;
  return (quietTicks - STIR_AFTER_TICKS) % STIR_EVERY_TICKS === 0;
}

/**
 * Parts only change when turned or cleared, so a board with no possible combination would stay
 * stuck for good. Stirring swaps one random uncovered part (never a blocker) for a new one.
 */
function stirBoard(sim: Sim, out: SimEvent[]): void {
  const candidates: Array<{ row: number; column: number }> = [];
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      const part = partAt(sim.board, row, column);
      if (!part || part.special === "blocker" || !isActive(sim.board, row, column)) continue;
      candidates.push({ row, column });
    }
  }
  if (candidates.length === 0) return;
  const { row, column } = sim.board.rng.pick(candidates);
  const part = spawnPart(sim.board);
  setPartAt(sim.board, row, column, part);
  out.push({ type: "spawn", row, column, part });
}

/** Runs one tick and returns its events; does nothing once the run has ended. */
export function stepSim(sim: Sim): TimedEvent[] {
  if (sim.status !== "playing") return [];
  const out: SimEvent[] = [];
  // Undo goes back to before the turn or step that caused a combination (SPEC 6).
  const beforeTick = takeSnapshot(sim);
  for (const command of takeCommands(sim)) applyCommand(sim, command, out);

  // Elapsed time from the tick count, so 60 s is exactly 3600 ticks (no float drift).
  sim.elapsed = (sim.tick + 1) * TICK_SECONDS;
  sim.slowLeft = Math.max(0, sim.slowLeft - TICK_SECONDS);
  updateScore(sim.score, TICK_SECONDS);
  moveBelts(sim, out);

  const { combined, layerFull, comboRows } = resolve(sim, out);
  if (combined) sim.undo = beforeTick;
  const active = out.some((event) => event.type === "combo" || event.type === "chain");
  sim.quietTicks = active ? 0 : sim.quietTicks + 1;
  if (sim.status === "playing" && isStirTick(sim.quietTicks)) stirBoard(sim, out);
  if (sim.status === "playing") {
    for (const event of updateReversals(sim.reversals, TICK_SECONDS)) {
      const belt = sim.board.belts[event.belt]!;
      if (event.kind === "reverse") {
        reverseBelt(belt);
        out.push({ type: "reverse", belt: event.belt, direction: belt.direction });
      } else {
        out.push({ type: "reverseWarn", belt: event.belt });
      }
    }
    // Requested after the update so the warning lasts a full second from this tick.
    for (const row of [...comboRows].sort()) {
      for (const warn of requestComboReversal(sim.reversals, row)) {
        out.push({ type: "reverseWarn", belt: warn.belt });
      }
    }
    growTypes(sim, out);
    if (!sim.options.endless) {
      const outcome = levelOutcome({
        goalsMet: allGoalsMet(sim.level.goals, sim.goals, {
          score: sim.score.score,
          blockersLeft: blockersLeft(sim.board),
        }),
        timeLimit: sim.level.timeLimit,
        elapsed: sim.elapsed,
        layerFull,
        capacity: capacityOf(sim),
      });
      if (outcome !== "playing") finish(sim, outcome, out);
    }
  }

  const tick = sim.tick++;
  return out.map((event) => ({ ...event, tick }));
}

/** Runs up to `ticks` ticks (stops early when the run ends). */
export function runSim(sim: Sim, ticks: number): TimedEvent[] {
  const events: TimedEvent[] = [];
  for (let index = 0; index < ticks && sim.status === "playing"; index++)
    events.push(...stepSim(sim));
  return events;
}

export function timeLeft(sim: Sim): number {
  return sim.level.timeLimit > 0
    ? Math.max(0, sim.level.timeLimit - sim.elapsed)
    : Number.POSITIVE_INFINITY;
}
