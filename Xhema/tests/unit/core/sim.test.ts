import { describe, expect, it } from "vitest";
import { isActive, partAt, setPartAt } from "../../../src/core/board";
import { BOTTOM, LEFT, RIGHT, TOP, makePart } from "../../../src/core/part";
import { createSim, queueCommand, runSim, stepSim } from "../../../src/core/sim";
import { layoutOf, testLevel } from "./levelFixture";
import { EMPTY_ROW, ONE_TURN_ROW, ofType, simOf, typesOf } from "./simHelpers";

describe("turns", () => {
  it("combine at once: turn, combo, raise and the belt's reversal warning in one tick", () => {
    const sim = simOf([ONE_TURN_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW]);
    queueCommand(sim, { kind: "rotate", row: 0, column: 2 });
    const events = stepSim(sim);
    expect(typesOf(events)).toEqual(["rotate", "combo", "raise", "reverseWarn"]);
    expect(ofType(events, "combo")[0]).toMatchObject({ groupType: 0, points: 30, multiplier: 1 });
    expect(ofType(events, "reverseWarn")[0]?.belt).toBe(0);
    expect(events.every((event) => event.tick === 0)).toBe(true);
    expect(isActive(sim.board, 0, 1)).toBe(false);
  });

  it("turn the part a quarter clockwise and emit rotate with the new part", () => {
    const sim = simOf([ONE_TURN_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW]);
    const before = partAt(sim.board, 0, 0)!;
    queueCommand(sim, { kind: "rotate", row: 0, column: 0 });
    const events = stepSim(sim);
    expect(typesOf(events)).toEqual(["rotate"]);
    const [rotated] = ofType(events, "rotate");
    expect(rotated).toMatchObject({ row: 0, column: 0, tick: 0 });
    expect(rotated?.part).toMatchObject({ id: before.id, type: 0, edges: BOTTOM });
    expect(partAt(sim.board, 0, 0)).toBe(rotated?.part);
  });

  it("bring a part back after four turns", () => {
    const sim = simOf([ONE_TURN_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW]);
    for (let turn = 0; turn < 4; turn++) {
      queueCommand(sim, { kind: "rotate", row: 0, column: 0 }, turn * 10);
    }
    expect(ofType(runSim(sim, 31), "rotate").map((event) => event.part.edges)).toEqual([
      BOTTOM,
      LEFT,
      TOP,
      RIGHT,
    ]);
  });

  it("are rejected on an empty cell, a covered cell or a blocker", () => {
    const sim = simOf([ONE_TURN_ROW, EMPTY_ROW, ". . . . B .", EMPTY_ROW]);
    queueCommand(sim, { kind: "rotate", row: 0, column: 2 });
    stepSim(sim);
    queueCommand(sim, { kind: "rotate", row: 0, column: 1 });
    queueCommand(sim, { kind: "rotate", row: 3, column: 5 });
    queueCommand(sim, { kind: "rotate", row: 2, column: 4 });
    const events = stepSim(sim);
    expect(typesOf(events)).toEqual(["rotateRejected", "rotateRejected", "rotateRejected"]);
    expect(ofType(events, "rotateRejected").map((event) => [event.row, event.column])).toEqual([
      [0, 1],
      [3, 5],
      [2, 4],
    ]);
    expect(partAt(sim.board, 2, 4)?.special).toBe("blocker");
    expect(partAt(sim.board, 2, 4)?.edges).toBe(0);
  });

  it("run at the tick they were queued for", () => {
    const sim = simOf([ONE_TURN_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW]);
    queueCommand(sim, { kind: "rotate", row: 0, column: 2 }, 30);
    const combo = ofType(runSim(sim, 40), "combo");
    expect(combo.map((event) => event.tick)).toEqual([30]);
  });
});

describe("reversals", () => {
  it("reverse a belt 1 s after the combination that touched it", () => {
    const sim = simOf([ONE_TURN_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW]);
    queueCommand(sim, { kind: "rotate", row: 0, column: 2 });
    const reverses = ofType(runSim(sim, 70), "reverse");
    expect(reverses).toEqual([{ type: "reverse", belt: 0, direction: -1, tick: 60 }]);
    expect(sim.board.belts[0]!.direction).toBe(-1);
  });
});

describe("chains", () => {
  it("clear a raised piece with a touching belt part and score the chain multiplier", () => {
    const sim = simOf([ONE_TURN_ROW, ". 08 . . . .", EMPTY_ROW, EMPTY_ROW]);
    queueCommand(sim, { kind: "rotate", row: 0, column: 2 });
    // 3 s later the streak window has passed, so only the chain multiplier applies.
    queueCommand(sim, { kind: "rotate", row: 1, column: 1 }, 180);
    const events = runSim(sim, 200);
    const chain = ofType(events, "chain")[0]!;
    expect(chain).toMatchObject({ points: 120, chainMultiplier: 2, tick: 180 });
    expect(chain.beltCells).toEqual([{ row: 1, column: 1 }]);
    expect(sim.fixed.pieces).toEqual([]);
    expect(sim.score.score).toBe(150);
  });
});

describe("refills", () => {
  it("spawn new parts where the raised parts left, on the belt's next step", () => {
    const sim = simOf([ONE_TURN_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW], {
      speedStart: 2,
      speedEnd: 2,
    });
    queueCommand(sim, { kind: "rotate", row: 0, column: 2 });
    const spawns = ofType(runSim(sim, 40), "spawn");
    expect(spawns.map((event) => [event.row, event.column])).toEqual([
      [0, 1],
      [0, 2],
      [0, 3],
    ]);
  });
});

describe("specials in the loop", () => {
  it("clear a blocker next to a combination and meet the clear-blockers goal", () => {
    const sim = simOf([ONE_TURN_ROW, "B . . . . .", EMPTY_ROW, EMPTY_ROW], {
      goals: [{ kind: "clearBlockers" }],
    });
    queueCommand(sim, { kind: "rotate", row: 0, column: 2 });
    const events = stepSim(sim);
    expect(ofType(events, "clear")[0]?.cells).toEqual([{ row: 1, column: 0 }]);
    expect(ofType(events, "win")).toHaveLength(1);
  });
});

describe("win and fail", () => {
  it("wins as soon as every goal is met and then stops", () => {
    const sim = simOf([ONE_TURN_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW], {
      goals: [{ kind: "score", target: 30 }],
      stars: [30, 60],
    });
    queueCommand(sim, { kind: "rotate", row: 0, column: 2 });
    expect(ofType(stepSim(sim), "win")).toEqual([{ type: "win", score: 30, stars: 2, tick: 0 }]);
    expect(sim.status).toBe("won");
    expect(stepSim(sim)).toEqual([]);
  });

  it("fails when the time runs out, exactly at the limit", () => {
    const sim = simOf([EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW], { timeLimit: 60 });
    const fail = ofType(runSim(sim, 5000), "fail");
    expect(fail).toEqual([{ type: "fail", reason: "time", score: 0, tick: 3599 }]);
    expect(sim.status).toBe("failed");
  });

  it("fails when a raise fills the layer", () => {
    const sim = simOf([ONE_TURN_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW], { capacity: 3 });
    queueCommand(sim, { kind: "rotate", row: 0, column: 2 });
    expect(ofType(stepSim(sim), "fail")[0]?.reason).toBe("layerFull");
  });

  it("wins instead when the same raise also meets the goals", () => {
    const sim = simOf([ONE_TURN_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW], {
      capacity: 3,
      goals: [{ kind: "combos", count: 1 }],
    });
    queueCommand(sim, { kind: "rotate", row: 0, column: 2 });
    expect(typesOf(stepSim(sim))).toContain("win");
  });
});

describe("hold", () => {
  it("pauses only the held belt, releases after 3 s and refuses during the cooldown", () => {
    const sim = simOf([EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW], { speedStart: 2, speedEnd: 2 });
    queueCommand(sim, { kind: "holdStart", belt: 0 });
    const events = runSim(sim, 200);
    const steps = ofType(events, "step");
    expect(steps.filter((event) => event.belt === 0 && event.tick < 175)).toEqual([]);
    expect(steps.filter((event) => event.belt === 1).length).toBeGreaterThan(4);
    const holds = ofType(events, "hold");
    expect(holds.map((event) => event.holding)).toEqual([true, false]);
    expect(holds[1]!.tick).toBeGreaterThanOrEqual(178);
    expect(holds[1]!.tick).toBeLessThanOrEqual(180);
    queueCommand(sim, { kind: "holdStart", belt: 0 });
    expect(typesOf(stepSim(sim))).toContain("holdRejected");
  });

  it("ends a hold when the player lets go", () => {
    const sim = simOf([EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW]);
    queueCommand(sim, { kind: "holdStart", belt: 2 });
    queueCommand(sim, { kind: "holdEnd", belt: 2 }, 10);
    expect(ofType(runSim(sim, 20), "hold").map((event) => [event.tick, event.holding])).toEqual([
      [0, true],
      [10, false],
    ]);
  });
});

describe("speed assist", () => {
  it("slows every belt to 0.75", () => {
    const level = testLevel({ speedStart: 1, speedEnd: 1, reversals: [null, null, null] });
    const normal = createSim(level, { seed: 1 });
    const assisted = createSim(level, { seed: 1, speedAssist: true });
    const count = (events: ReturnType<typeof runSim>) =>
      ofType(events, "step").filter((event) => event.belt === 0).length;
    expect(count(runSim(normal, 610))).toBe(10);
    expect(count(runSim(assisted, 610))).toBe(7);
  });
});

describe("determinism", () => {
  function busyRun(seed: number) {
    const level = testLevel({
      speedStart: 1.2,
      speedEnd: 2.5,
      timeLimit: 30,
      reversals: [
        [3, 6],
        [4, 7],
        [3, 5],
        [4, 6],
      ],
      spawn: { types: 3, shapeWeights: { end: 1, straight: 1, elbow: 1, tee: 1, cross: 1 } },
      layout: layoutOf(["0f 1a 2f . 0a 1f", "1f 0a . 2f 1a 0f", "2a . 0f 1f . 2a", ". . . . . ."]),
    });
    const sim = createSim(level, { seed });
    for (let tick = 0; tick < 1800; tick += 37) {
      queueCommand(sim, { kind: "rotate", row: tick % 4, column: tick % 6 }, tick);
    }
    return runSim(sim, 1800);
  }

  it("gives the same events for the same seed and commands", () => {
    const first = busyRun(42);
    expect(first.length).toBeGreaterThan(100);
    expect(busyRun(42)).toEqual(first);
  });

  it("gives different events for another seed", () => {
    expect(busyRun(43)).not.toEqual(busyRun(42));
  });
});

describe("uncovered parts", () => {
  it("can combine again after a chain frees their cells", () => {
    const sim = simOf([ONE_TURN_ROW, ". 08 . . . .", EMPTY_ROW, EMPTY_ROW]);
    queueCommand(sim, { kind: "rotate", row: 0, column: 2 });
    stepSim(sim);
    // New parts slide under the piece (written directly; the belts are still).
    setPartAt(sim.board, 0, 0, makePart(901, 1, 2));
    setPartAt(sim.board, 0, 1, makePart(902, 1, 10));
    setPartAt(sim.board, 0, 2, makePart(903, 1, 8));
    queueCommand(sim, { kind: "rotate", row: 1, column: 1 }, 180);
    const events = runSim(sim, 200);
    expect(typesOf(events).filter((type) => type === "chain" || type === "combo")).toEqual([
      "chain",
      "combo",
    ]);
    expect(partAt(sim.board, 0, 1)).toBeNull();
  });
});

describe("stirring a quiet board", () => {
  // Closed parts never link, and the test opening only spawns closed parts.
  const CLOSED = "30 30 30 30 30 30";
  const spawnTicks = (events: ReturnType<typeof runSim>) =>
    ofType(events, "spawn").map((event) => event.tick);

  it("replaces one part after 8 s without a combination, then one every 2 s", () => {
    const sim = simOf([CLOSED, CLOSED, CLOSED, CLOSED]);
    const events = runSim(sim, 12 * 60 + 1);
    expect(spawnTicks(events)).toEqual([479, 599, 719]);
  });

  it("replaces the part in place with a new one", () => {
    const sim = simOf([EMPTY_ROW, ". . . 30 . .", EMPTY_ROW, EMPTY_ROW]);
    const before = partAt(sim.board, 1, 3)!;
    const [spawn] = ofType(runSim(sim, 8 * 60), "spawn");
    expect(spawn).toMatchObject({ row: 1, column: 3 });
    expect(partAt(sim.board, 1, 3)!.id).not.toBe(before.id);
  });

  it("never replaces blockers and does nothing on a board of blockers", () => {
    const sim = simOf(["B B B B B B", EMPTY_ROW, EMPTY_ROW, EMPTY_ROW]);
    expect(spawnTicks(runSim(sim, 12 * 60))).toEqual([]);
  });

  it("starts counting again after a combination", () => {
    const sim = simOf([ONE_TURN_ROW, CLOSED, CLOSED, CLOSED]);
    queueCommand(sim, { kind: "rotate", row: 0, column: 2 }, 300);
    const events = runSim(sim, 14 * 60);
    expect(ofType(events, "combo").map((event) => event.tick)).toEqual([300]);
    expect(spawnTicks(events)[0]).toBe(300 + 480);
  });
});

describe("four belts", () => {
  it("steps every belt at the level speed and moves them in the default directions", () => {
    const sim = simOf([EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW], { speedStart: 1, speedEnd: 1 });
    const steps = ofType(runSim(sim, 610), "step");
    for (let belt = 0; belt < 4; belt++) {
      expect(steps.filter((event) => event.belt === belt)).toHaveLength(10);
    }
    expect(sim.board.belts.map((belt) => belt.direction)).toEqual([1, -1, 1, -1]);
  });

  it("gives a level without directions belts moving 1, -1, 1, -1 that all advance", () => {
    const level = testLevel({ speedStart: 1, speedEnd: 1 });
    expect(level.directions).toBeUndefined();
    const sim = createSim(level, { seed: 1 });
    expect(sim.board.belts.map((belt) => belt.direction)).toEqual([1, -1, 1, -1]);
    runSim(sim, 30);
    for (const belt of sim.board.belts) {
      expect(Number.isFinite(belt.accumulator)).toBe(true);
      expect(belt.accumulator).toBeCloseTo(0.5, 9);
    }
  });

  it("uses the level's directions for all four belts", () => {
    const sim = simOf([EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW], {
      directions: [-1, -1, 1, 1],
    });
    expect(sim.board.belts.map((belt) => belt.direction)).toEqual([-1, -1, 1, 1]);
  });
});
