// A simple player for the level checker: taps at most three times a second, one quarter turn per
// tap. It taps toward the fewest turns that make a combination or chain right now (the hint);
// otherwise toward the turn that adds the most pipe links (setting up the next combination);
// otherwise sometimes a random tap to stir the board. It never holds belts or looks further ahead,
// so a human should do at least as well.

import { findHint, turnablePart, turnedPart } from "./boosters";
import { COLUMNS, ROWS, isActive, partAt, setPartAt, type Board } from "./board";
import { canJoin, edgesMeet } from "./links";
import { RIGHT, BOTTOM, type Side } from "./part";
import type { FailReason, TimedEvent, TurnTarget } from "./events";
import type { LevelData } from "./level";
import { createRng, type Rng } from "./rng";
import { createSim, queueCommand, stepSim, TICK_SECONDS, type Sim } from "./sim";

export const BOT_TAPS_PER_SECOND = 3;
/** Chance per decision of a random tap when no turn helps right now. */
export const BOT_RANDOM_TAP_CHANCE = 0.35;
const TICKS_PER_DECISION = Math.round(1 / (BOT_TAPS_PER_SECOND * TICK_SECONDS));
const MAX_USEFUL_TURNS = 3;
/** Safety stop for levels without a time limit (Endless rules are not checked here). */
const MAX_SECONDS = 600;

export interface BotResult {
  won: boolean;
  stars: number;
  score: number;
  reason: FailReason | null;
  seconds: number;
  taps: number;
  combos: number;
}

const FORWARD_SIDES: ReadonlyArray<{ side: Side; rowStep: number; columnStep: number }> = [
  { side: RIGHT, rowStep: 0, columnStep: 1 },
  { side: BOTTOM, rowStep: 1, columnStep: 0 },
];

/** Pairs of neighbouring active parts of one type whose pipes meet (the seam is not a link). */
export function linkCount(board: Board): number {
  let links = 0;
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      const part = partAt(board, row, column);
      if (!part || !isActive(board, row, column) || part.special === "wildcard") continue;
      for (const { side, rowStep, columnStep } of FORWARD_SIDES) {
        const otherRow = row + rowStep;
        const otherColumn = column + columnStep;
        if (otherRow >= ROWS || otherColumn >= COLUMNS) continue;
        const other = partAt(board, otherRow, otherColumn);
        if (!other || !isActive(board, otherRow, otherColumn)) continue;
        if (canJoin(part, part.type) && canJoin(other, part.type) && edgesMeet(part, other, side))
          links++;
      }
    }
  }
  return links;
}

/** The turn (1-3 taps on one cell) that adds the most links; null when none adds any. */
export function bestLinkTurn(board: Board): TurnTarget | null {
  const before = linkCount(board);
  let best: TurnTarget | null = null;
  let bestGain = 0;
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      const part = turnablePart(board, row, column);
      if (!part) continue;
      for (let turns = 1; turns <= MAX_USEFUL_TURNS; turns++) {
        const turned = turnedPart(part, turns);
        if (turned.edges === part.edges) continue;
        setPartAt(board, row, column, turned);
        const gain = linkCount(board) - before;
        setPartAt(board, row, column, part);
        if (gain > bestGain) {
          bestGain = gain;
          best = { row, column, turns };
        }
      }
    }
  }
  return best;
}

function randomTap(sim: Sim, rng: Rng): boolean {
  const row = rng.int(0, ROWS - 1);
  const column = rng.int(0, COLUMNS - 1);
  const part = turnablePart(sim.board, row, column);
  if (!part || turnedPart(part, 1).edges === part.edges) return false;
  queueCommand(sim, { kind: "rotate", row, column });
  return true;
}

/** Plays one run of the level; the seed drives both the level's spawns and the bot's choices. */
export function playWithBot(level: LevelData, seed: number): BotResult {
  const sim = createSim(level, { seed });
  const rng = createRng(seed ^ 0x5bd1e995);
  let taps = 0;
  let combos = 0;
  let ending: TimedEvent | undefined;
  const maxTicks = Math.round(MAX_SECONDS / TICK_SECONDS);
  while (sim.status === "playing" && sim.tick < maxTicks) {
    if (sim.tick % TICKS_PER_DECISION === 0) {
      // One tap per decision; the next decision looks again, so a 2-3 turn target gets its
      // remaining taps unless something better shows up meanwhile.
      const target = findHint(sim.board, sim.fixed) ?? bestLinkTurn(sim.board);
      if (target) {
        queueCommand(sim, { kind: "rotate", row: target.row, column: target.column });
        taps++;
      } else if (rng.next() < BOT_RANDOM_TAP_CHANCE && randomTap(sim, rng)) {
        taps++;
      }
    }
    for (const event of stepSim(sim)) {
      if (event.type === "win" || event.type === "fail") ending = event;
      if (event.type === "combo") combos++;
    }
  }
  const won = ending?.type === "win";
  return {
    won,
    stars: ending?.type === "win" ? ending.stars : 0,
    score: sim.score.score,
    reason: ending?.type === "fail" ? ending.reason : null,
    seconds: Math.round(sim.elapsed * 10) / 10,
    taps,
    combos,
  };
}

export interface WinRate {
  winRate: number;
  averageStars: number;
  results: BotResult[];
}

export function botWinRate(level: LevelData, seeds: readonly number[]): WinRate {
  const results = seeds.map((seed) => playWithBot(level, seed));
  const wins = results.filter((result) => result.won);
  const starTotal = wins.reduce((total, result) => total + result.stars, 0);
  return {
    winRate: results.length > 0 ? wins.length / results.length : 0,
    averageStars: wins.length > 0 ? starTotal / wins.length : 0,
    results,
  };
}
