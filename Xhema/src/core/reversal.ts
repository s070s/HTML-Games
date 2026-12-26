// Schedules belt reversals. Each belt may have a timer (interval drawn from the level's range)
// and every combination asks the belts it touched to reverse. Every reversal is announced
// REVERSAL_WARNING_SECONDS ahead. While a reversal is pending, other requests for that belt
// merge into it, and the belt's timer restarts with a new interval after every reversal.

import type { Rng } from "./rng";

export const REVERSAL_WARNING_SECONDS = 1;

export type IntervalRange = readonly [min: number, max: number];

export interface ReversalEvent {
  kind: "reverseWarn" | "reverse";
  belt: number;
  /** Seconds into the update call at which the event happened. */
  at: number;
}

interface BeltSchedule {
  range: IntervalRange | null;
  /** Seconds until the timed reversal; Infinity when the belt has no timer or it is merged. */
  timerLeft: number;
  /** Seconds until a warned reversal happens; null when none is pending. */
  pendingLeft: number | null;
}

export interface ReversalState {
  belts: BeltSchedule[];
  rng: Rng;
}

function drawInterval(range: IntervalRange | null, rng: Rng): number {
  if (!range) return Number.POSITIVE_INFINITY;
  const [min, max] = range;
  return min + rng.next() * (max - min);
}

export function createReversals(
  ranges: ReadonlyArray<IntervalRange | null>,
  rng: Rng,
): ReversalState {
  return {
    rng,
    belts: ranges.map((range) => ({
      range,
      timerLeft: drawInterval(range, rng),
      pendingLeft: null,
    })),
  };
}

/** Copy for undo snapshots: schedules and the RNG position (rng is a fresh object). */
export function cloneReversals(state: ReversalState, rng: Rng): ReversalState {
  rng.setState(state.rng.getState());
  return { rng, belts: state.belts.map((schedule) => ({ ...schedule })) };
}

/** A combination touched this belt: warn now and reverse after the warning, unless one is pending. */
export function requestComboReversal(state: ReversalState, belt: number): ReversalEvent[] {
  const schedule = state.belts[belt];
  if (!schedule || schedule.pendingLeft !== null) return [];
  schedule.pendingLeft = REVERSAL_WARNING_SECONDS;
  return [{ kind: "reverseWarn", belt, at: 0 }];
}

function updateBelt(schedule: BeltSchedule, belt: number, dt: number, rng: Rng): ReversalEvent[] {
  const events: ReversalEvent[] = [];
  let elapsed = 0;
  let remaining = dt;
  // Each pass handles at most one event; the loop ends when the time is used up.
  while (remaining > 0) {
    if (schedule.pendingLeft !== null) {
      if (schedule.pendingLeft > remaining) {
        schedule.pendingLeft -= remaining;
        return events;
      }
      elapsed += schedule.pendingLeft;
      remaining -= schedule.pendingLeft;
      schedule.pendingLeft = null;
      schedule.timerLeft = drawInterval(schedule.range, rng);
      events.push({ kind: "reverse", belt, at: elapsed });
      continue;
    }
    const untilWarning = Math.max(schedule.timerLeft - REVERSAL_WARNING_SECONDS, 0);
    if (untilWarning > remaining) {
      schedule.timerLeft -= remaining;
      return events;
    }
    elapsed += untilWarning;
    remaining -= untilWarning;
    schedule.pendingLeft = Math.min(REVERSAL_WARNING_SECONDS, schedule.timerLeft);
    schedule.timerLeft = Number.POSITIVE_INFINITY;
    events.push({ kind: "reverseWarn", belt, at: elapsed });
  }
  return events;
}

/** Advances every belt's schedule by dt; events are ordered by time, then by belt. */
export function updateReversals(state: ReversalState, dt: number): ReversalEvent[] {
  const events = state.belts.flatMap((schedule, belt) => updateBelt(schedule, belt, dt, state.rng));
  return events.sort((first, second) => first.at - second.at || first.belt - second.belt);
}
