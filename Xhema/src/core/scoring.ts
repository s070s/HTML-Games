// Scoring (SPEC 2.8):
// - n parts cleared at once score 5 x n x (n - 1) (3 = 30, 4 = 60, 5 = 100 ...);
// - the k-th chain in a row scores x(k + 1); the run resets after CHAIN_WINDOW_SECONDS without one;
// - each clear within STREAK_WINDOW_SECONDS of the previous adds +0.25 (max x2.0);
// - each multiplier part doubles the clear.

export const CHAIN_WINDOW_SECONDS = 2;
export const STREAK_WINDOW_SECONDS = 2;
export const STREAK_STEP = 0.25;
export const STREAK_MAX = 2;
export const BIG_CLEAR_POINTS_PER_CELL = 5;
const MIN_COMBINATION_PARTS = 3;

export interface ScoreState {
  score: number;
  /** Chains in the current run. */
  chainRun: number;
  secondsSinceChain: number;
  /** Clears in the current streak after the first. */
  streak: number;
  /** Seconds since the last clear; Infinity before the first. */
  secondsSinceClear: number;
}

export interface ClearInput {
  parts: number;
  isChain: boolean;
  multipliers: number;
}

export interface ClearScore {
  points: number;
  chainMultiplier: number;
  streakMultiplier: number;
  partMultiplier: number;
}

export function createScore(): ScoreState {
  return {
    score: 0,
    chainRun: 0,
    secondsSinceChain: Number.POSITIVE_INFINITY,
    streak: 0,
    secondsSinceClear: Number.POSITIVE_INFINITY,
  };
}

export function basePoints(parts: number): number {
  return 5 * parts * (parts - 1);
}

/** Advances the windows; runs end once a window has fully passed. */
export function updateScore(state: ScoreState, dt: number): void {
  state.secondsSinceChain += dt;
  state.secondsSinceClear += dt;
  if (state.secondsSinceChain >= CHAIN_WINDOW_SECONDS) state.chainRun = 0;
  if (state.secondsSinceClear >= STREAK_WINDOW_SECONDS) state.streak = 0;
}

export function scoreClear(state: ScoreState, clear: ClearInput): ClearScore {
  if (state.secondsSinceClear < STREAK_WINDOW_SECONDS) state.streak++;
  state.secondsSinceClear = 0;
  const streakMultiplier = Math.min(1 + STREAK_STEP * state.streak, STREAK_MAX);

  let chainMultiplier = 1;
  if (clear.isChain) {
    state.chainRun++;
    state.secondsSinceChain = 0;
    chainMultiplier = state.chainRun + 1;
  }

  const partMultiplier = 2 ** clear.multipliers;
  const counts = clear.isChain || clear.parts >= MIN_COMBINATION_PARTS;
  const points = counts
    ? Math.floor(basePoints(clear.parts) * chainMultiplier * streakMultiplier * partMultiplier)
    : 0;
  state.score += points;
  return { points, chainMultiplier, streakMultiplier, partMultiplier };
}

/** Endless big clear: a flat 5 points per covered cell, no multipliers. */
export function scoreBigClear(state: ScoreState, cells: number): number {
  const points = BIG_CLEAR_POINTS_PER_CELL * cells;
  state.score += points;
  return points;
}
