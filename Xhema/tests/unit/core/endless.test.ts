import { describe, expect, it } from "vitest";
import { setPartAt } from "../../../src/core/board";
import { capacityAt, endlessProblems, typesAt, type EndlessRules } from "../../../src/core/endless";
import { makePart } from "../../../src/core/part";
import { capacityOf, createSim, runSim, stepSim, type Sim } from "../../../src/core/sim";
import shipped from "../../../src/data/endless.json";
import { testLevel } from "./levelFixture";
import { ofType } from "./simHelpers";

const SHIPPED = shipped as unknown as EndlessRules;

function quietRules(overrides: Partial<EndlessRules> = {}): EndlessRules {
  return {
    ...SHIPPED,
    speedStart: 0.001,
    speedEnd: 0.001,
    reversals: [
      [500, 500],
      [500, 500],
      [500, 500],
      [500, 500],
    ],
    specials: {},
    startPattern: ["000000", "000000", "000000", "000000"],
    capacity: 3,
    capacityEnd: 3,
    shields: 1,
    ...overrides,
  };
}

/** Writes a ready-made combination (three linked type-0 parts) on row 0. */
function placeCombination(sim: Sim, idBase: number): void {
  setPartAt(sim.board, 0, 0, makePart(idBase, 0, 2));
  setPartAt(sim.board, 0, 1, makePart(idBase + 1, 0, 10));
  setPartAt(sim.board, 0, 2, makePart(idBase + 2, 0, 8));
}

describe("endless rules data", () => {
  it("ships valid rules", () => {
    expect(endlessProblems(SHIPPED)).toEqual([]);
  });

  it("shrinks the layer capacity over the run, then holds it", () => {
    const rules = { ...SHIPPED, capacity: 14, capacityEnd: 6, capacityRampSeconds: 600 };
    expect([0, 300, 600, 900].map((seconds) => capacityAt(rules, seconds))).toEqual([14, 10, 6, 6]);
    const { capacityEnd: _end, ...fixed } = rules;
    expect(capacityAt({ ...fixed, capacity: 9 }, 900)).toBe(9);
  });

  it("checks the capacity ramp", () => {
    expect(endlessProblems({ ...SHIPPED, capacity: 10, capacityEnd: 12 })).toEqual([
      "capacityEnd: must be 3 up to capacity",
    ]);
    expect(endlessProblems({ ...SHIPPED, capacityEnd: 6, capacityRampSeconds: 0 })).toEqual([
      "capacityRampSeconds: must be above 0",
    ]);
  });

  it("reports bad rules", () => {
    expect(
      endlessProblems({
        ...SHIPPED,
        typeSchedule: [
          { at: 5, types: 4 },
          { at: 5, types: 7 },
        ],
        capacity: 30,
        startPattern: ["1", "000000", "000000", "000000"],
      }),
    ).toEqual([
      "typeSchedule: must start at 0 s",
      "typeSchedule: times must increase",
      "typeSchedule: types must be 1-6",
      "capacity: must be 3-24",
      "startPattern: needs 4 rows of 6 characters 0/1",
    ]);
  });

  it("grows the part types from 4 to 6 on the schedule", () => {
    expect(typesAt(SHIPPED, 0)).toBe(4);
    expect(typesAt(SHIPPED, 119.9)).toBe(4);
    expect(typesAt(SHIPPED, 120)).toBe(5);
    expect(typesAt(SHIPPED, 1000)).toBe(6);
  });
});

describe("an endless run", () => {
  it("starts with parts where the pattern says so, and no time limit", () => {
    const sim = createSim(testLevel(), { seed: 3, endless: SHIPPED });
    const filled = sim.board.belts.flatMap((belt) => belt.slots).filter((part) => part !== null);
    const expected = SHIPPED.startPattern
      .join("")
      .split("")
      .filter((cell) => cell === "1").length;
    expect(filled).toHaveLength(expected);
    expect(sim.level.timeLimit).toBe(0);
  });

  it("never ends by time and announces new part types", () => {
    const sim = createSim(testLevel(), {
      seed: 3,
      endless: quietRules({
        typeSchedule: [
          { at: 0, types: 4 },
          { at: 1, types: 5 },
        ],
      }),
    });
    const events = runSim(sim, 6000);
    expect(sim.status).toBe("playing");
    expect(ofType(events, "typesGrew")).toEqual([{ type: "typesGrew", types: 5, tick: 59 }]);
    expect(sim.board.spawn.types).toBe(5);
  });

  it("uses the shrinking capacity for the layer", () => {
    const rules = quietRules({ capacity: 12, capacityEnd: 4, capacityRampSeconds: 10 });
    const sim = createSim(testLevel(), { seed: 3, endless: rules });
    expect(capacityOf(sim)).toBe(12);
    runSim(sim, 10 * 60);
    expect(capacityOf(sim)).toBe(4);
  });

  it("does a big clear for a shield when the layer fills, then ends on the next fill", () => {
    const sim = createSim(testLevel(), { seed: 3, endless: quietRules() });
    placeCombination(sim, 900);
    const first = stepSim(sim);
    expect(ofType(first, "bigClear")).toEqual([
      { type: "bigClear", cells: 3, points: 15, shieldsLeft: 0, tick: 0 },
    ]);
    expect(sim.fixed.pieces).toEqual([]);
    expect(sim.score.score).toBe(45);
    placeCombination(sim, 910);
    // The second combination is within the 2 s streak window: 30 x 1.25 = 37.
    expect(ofType(stepSim(sim), "fail")[0]).toMatchObject({ reason: "shields", score: 82 });
    expect(sim.status).toBe("failed");
  });
});
