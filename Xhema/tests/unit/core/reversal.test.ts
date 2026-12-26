import { describe, expect, it } from "vitest";
import { createRng } from "../../../src/core/rng";
import {
  REVERSAL_WARNING_SECONDS,
  createReversals,
  requestComboReversal,
  updateReversals,
  type ReversalEvent,
} from "../../../src/core/reversal";

function kinds(events: ReversalEvent[]): string[] {
  return events.map((event) => `${event.kind}:${event.belt}`);
}

/** Runs the scheduler in small steps and stamps each event with the absolute time. */
function runFor(
  state: ReturnType<typeof createReversals>,
  seconds: number,
  step = 0.05,
): Array<ReversalEvent & { time: number }> {
  const stamped: Array<ReversalEvent & { time: number }> = [];
  let now = 0;
  const steps = Math.round(seconds / step);
  for (let index = 0; index < steps; index++) {
    for (const event of updateReversals(state, step))
      stamped.push({ ...event, time: now + event.at });
    now += step;
  }
  return stamped;
}

describe("timed reversals", () => {
  it("warns 1 s before the reversal, then reverses", () => {
    const state = createReversals([[5, 5], null, null, null], createRng(1));
    const events = runFor(state, 5.5);
    expect(kinds(events)).toEqual(["reverseWarn:0", "reverse:0"]);
    expect(events[0]?.time).toBeCloseTo(4, 5);
    expect(events[1]?.time).toBeCloseTo(5, 5);
  });

  it("restarts the timer with a new interval after each reversal", () => {
    const state = createReversals([[3, 3], null, null, null], createRng(1));
    const events = runFor(state, 9.5);
    expect(kinds(events)).toEqual([
      "reverseWarn:0",
      "reverse:0",
      "reverseWarn:0",
      "reverse:0",
      "reverseWarn:0",
      "reverse:0",
    ]);
  });

  it("fires warn and reverse in order inside one large dt", () => {
    const state = createReversals([[2, 2], null, null, null], createRng(1));
    const events = updateReversals(state, 10);
    expect(events.length).toBeGreaterThanOrEqual(2);
    expect(events[0]?.kind).toBe("reverseWarn");
    expect(events[1]?.kind).toBe("reverse");
    for (let index = 1; index < events.length; index++) {
      expect(events[index]!.at).toBeGreaterThanOrEqual(events[index - 1]!.at);
    }
  });

  it("orders events of different belts by time", () => {
    const state = createReversals([[4, 4], [2, 2], null, null], createRng(1));
    const events = updateReversals(state, 4.5);
    // Belt 1 (2 s) warns at 1, reverses at 2, warns at 3, reverses at 4; belt 0 (4 s) warns at 3, reverses at 4.
    expect(kinds(events)).toEqual([
      "reverseWarn:1",
      "reverse:1",
      "reverseWarn:0",
      "reverseWarn:1",
      "reverse:0",
      "reverse:1",
    ]);
  });

  it("is deterministic for a seed with random intervals", () => {
    const first = runFor(
      createReversals(
        [
          [2, 6],
          [2, 6],
          [2, 6],
          [2, 6],
        ],
        createRng(77),
      ),
      30,
    );
    const second = runFor(
      createReversals(
        [
          [2, 6],
          [2, 6],
          [2, 6],
          [2, 6],
        ],
        createRng(77),
      ),
      30,
    );
    expect(first).toEqual(second);
  });

  it("never reverses a belt without a timer range on its own", () => {
    const state = createReversals([null, null, null, null], createRng(1));
    expect(runFor(state, 60)).toEqual([]);
  });
});

describe("combination reversals", () => {
  it("warns at once and reverses 1 s later", () => {
    const state = createReversals([null, null, null, null], createRng(1));
    expect(kinds(requestComboReversal(state, 2))).toEqual(["reverseWarn:2"]);
    const events = runFor(state, 1.2);
    expect(kinds(events)).toEqual(["reverse:2"]);
    expect(events[0]?.time).toBeCloseTo(REVERSAL_WARNING_SECONDS, 5);
  });

  it("does not schedule a second reversal while one is pending", () => {
    const state = createReversals([null, null, null, null], createRng(1));
    requestComboReversal(state, 0);
    expect(requestComboReversal(state, 0)).toEqual([]);
    expect(kinds(runFor(state, 2))).toEqual(["reverse:0"]);
  });

  it("merges with a timed reversal that comes due while it is pending", () => {
    const state = createReversals([[5, 5], null, null, null], createRng(1));
    runFor(state, 3.5);
    requestComboReversal(state, 0);
    // The timer would warn at 4 s and reverse at 5 s; only the combo reversal at 4.5 s happens.
    const events = runFor(state, 1.4);
    expect(kinds(events)).toEqual(["reverse:0"]);
  });

  it("allows a new combination reversal after the previous one happened", () => {
    const state = createReversals([null, null, null, null], createRng(1));
    requestComboReversal(state, 1);
    runFor(state, 1.1);
    expect(kinds(requestComboReversal(state, 1))).toEqual(["reverseWarn:1"]);
  });
});
