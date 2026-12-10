// Helpers for simulation tests.
import type { TimedEvent } from "../../../src/core/events";
import type { LevelData } from "../../../src/core/level";
import { createSim, type SimOptions } from "../../../src/core/sim";
import { layoutOf, testLevel } from "./levelFixture";

/** Belts this slow never step inside a test, so the layout stays where it was written. */
export const STILL = { speedStart: 0.001, speedEnd: 0.001 };

export function simOf(
  rows: [string, string, string, string],
  overrides: Partial<LevelData> = {},
  options: Partial<SimOptions> = {},
) {
  const level = testLevel({ ...STILL, layout: layoutOf(rows), ...overrides });
  return createSim(level, { seed: 5, ...options });
}

export function typesOf(events: TimedEvent[]): string[] {
  return events.map((event) => event.type);
}

export function ofType<K extends TimedEvent["type"]>(
  events: TimedEvent[],
  type: K,
): Array<Extract<TimedEvent, { type: K }>> {
  return events.filter((event): event is Extract<TimedEvent, { type: K }> => event.type === type);
}

export const EMPTY_ROW = ". . . . . .";
/** Row 0: 0,0 and 0,1 linked; one clockwise turn of 0,2 (bottom -> left) completes the group. */
export const ONE_TURN_ROW = "02 0e 04 . . .";
