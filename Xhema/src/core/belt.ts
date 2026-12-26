// One conveyor belt: 6 slots that shift a whole cell at a time, wrapping at both ends.
// Speed ramps over the level; a hold or a freeze stops the belt for a while.

import type { Part } from "./part";

export const BELT_LENGTH = 6;
export const HOLD_MAX_SECONDS = 3;
export const HOLD_COOLDOWN_SECONDS = 3;

export type Direction = 1 | -1;

export interface BeltConfig {
  slots: ReadonlyArray<Part | null>;
  direction: Direction;
  /** Cells per second at the level start. */
  speedStart: number;
  /** Cells per second at the end of the ramp. */
  speedEnd: number;
  /** Seconds the ramp from speedStart to speedEnd takes; 0 means speedEnd at once. */
  rampSeconds: number;
}

export interface Belt extends BeltConfig {
  slots: Array<Part | null>;
  direction: Direction;
  /** Fraction of a cell moved since the last step (0 <= accumulator < 1 between calls). */
  accumulator: number;
  holding: boolean;
  holdElapsed: number;
  holdCooldown: number;
  freezeLeft: number;
}

export function createBelt(config: BeltConfig): Belt {
  if (config.slots.length !== BELT_LENGTH) {
    throw new Error(`A belt needs ${BELT_LENGTH} slots, got ${config.slots.length}`);
  }
  return {
    slots: [...config.slots],
    direction: config.direction,
    speedStart: config.speedStart,
    speedEnd: config.speedEnd,
    rampSeconds: config.rampSeconds,
    accumulator: 0,
    holding: false,
    holdElapsed: 0,
    holdCooldown: 0,
    freezeLeft: 0,
  };
}

/** Cells per second at a moment of the level (before speed factors). */
export function speedAt(belt: BeltConfig, levelSeconds: number): number {
  if (belt.rampSeconds <= 0) return belt.speedEnd;
  const progress = Math.min(Math.max(levelSeconds / belt.rampSeconds, 0), 1);
  return belt.speedStart + (belt.speedEnd - belt.speedStart) * progress;
}

export function isBeltStopped(belt: Belt): boolean {
  return belt.holding || belt.freezeLeft > 0;
}

/** Shifts every slot one cell in the belt's direction, wrapping at the ends. */
export function stepBelt(belt: Belt): void {
  const shifted: Array<Part | null> = new Array(BELT_LENGTH).fill(null);
  for (let column = 0; column < BELT_LENGTH; column++) {
    const target = (column + belt.direction + BELT_LENGTH) % BELT_LENGTH;
    shifted[target] = belt.slots[column] ?? null;
  }
  belt.slots = shifted;
}

function updateTimers(belt: Belt, dt: number): void {
  if (belt.freezeLeft > 0) belt.freezeLeft = Math.max(0, belt.freezeLeft - dt);
  if (belt.holding) {
    belt.holdElapsed += dt;
    if (belt.holdElapsed >= HOLD_MAX_SECONDS) releaseBelt(belt);
  } else if (belt.holdCooldown > 0) {
    belt.holdCooldown = Math.max(0, belt.holdCooldown - dt);
  }
}

/**
 * Advances the belt by dt seconds and returns how many whole steps it moved.
 * speedFactor combines speed assist (0.75), the Slow booster (0.5) and speed pads (2).
 * onStep runs after every single step, so refills and portals follow each step in order.
 */
export function advanceBelt(
  belt: Belt,
  dt: number,
  levelSeconds: number,
  speedFactor = 1,
  onStep?: () => void,
): number {
  const wasStopped = isBeltStopped(belt);
  updateTimers(belt, dt);
  if (wasStopped) return 0;
  const speed = speedAt(belt, levelSeconds) * speedFactor;
  if (speed <= 0) return 0;
  belt.accumulator += speed * dt;
  let steps = 0;
  while (belt.accumulator >= 1) {
    belt.accumulator -= 1;
    stepBelt(belt);
    steps++;
    onStep?.();
  }
  return steps;
}

/**
 * Turns the belt around. Parts snap back onto whole cells (the fraction moved is dropped), so
 * the drawing never shows a part between two cells going the wrong way (SPEC 6).
 */
export function reverseBelt(belt: Belt): void {
  belt.direction = belt.direction === 1 ? -1 : 1;
  belt.accumulator = 0;
}

/** Starts a hold; refused (false) while the cooldown runs or a hold is already on. */
export function holdBelt(belt: Belt): boolean {
  if (belt.holding || belt.holdCooldown > 0) return false;
  belt.holding = true;
  belt.holdElapsed = 0;
  return true;
}

/** Ends a hold (by the player or after HOLD_MAX_SECONDS) and starts the cooldown. */
export function releaseBelt(belt: Belt): void {
  if (!belt.holding) return;
  belt.holding = false;
  belt.holdElapsed = 0;
  belt.holdCooldown = HOLD_COOLDOWN_SECONDS;
}

/** Stops the belt for the given seconds; a longer freeze already running is kept. */
export function freezeBelt(belt: Belt, seconds: number): void {
  belt.freezeLeft = Math.max(belt.freezeLeft, seconds);
}
