import { describe, expect, it } from "vitest";
import { isActive, partAt, setCovered } from "../../../src/core/board";
import { findHint, megaRotate, placeWildcard } from "../../../src/core/boosters";
import { createFixedLayer, raise } from "../../../src/core/fixedLayer";
import { findCombinations } from "../../../src/core/links";
import { BOTTOM, LEFT, RIGHT } from "../../../src/core/part";
import { queueCommand, runSim, stepSim } from "../../../src/core/sim";
import { takeSnapshot, restoreSnapshot } from "../../../src/core/snapshot";
import { boardFrom } from "./fixtures";
import { EMPTY_ROW, ONE_TURN_ROW, ofType, simOf, typesOf } from "./simHelpers";

describe("findHint", () => {
  it("finds the turn that completes a combination and leaves the board as it was", () => {
    const board = boardFrom([ONE_TURN_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW]);
    expect(findHint(board, createFixedLayer())).toEqual({ row: 0, column: 2, turns: 1 });
    expect(partAt(board, 0, 2)?.edges).toBe(BOTTOM);
  });

  it("finds a turn that makes a chain", () => {
    const board = boardFrom(["02 0e 08 . . .", ". 08 . . . .", EMPTY_ROW, EMPTY_ROW]);
    const fixed = createFixedLayer();
    raise(board, fixed, findCombinations(board)[0]!);
    expect(findHint(board, fixed)).toEqual({ row: 1, column: 1, turns: 1 });
    expect(partAt(board, 1, 1)?.edges).toBe(LEFT);
  });

  it("reports 2 turns when that is the fewest that help", () => {
    // 0,2 opens right: right -> bottom -> left needs two turns.
    const board = boardFrom(["02 0e 02 . . .", EMPTY_ROW, EMPTY_ROW, EMPTY_ROW]);
    expect(findHint(board, createFixedLayer())).toEqual({ row: 0, column: 2, turns: 2 });
    expect(partAt(board, 0, 2)?.edges).toBe(RIGHT);
  });

  it("reports 3 turns when only the third turn helps", () => {
    // 0,2 opens top: top -> right -> bottom -> left needs three turns.
    const board = boardFrom(["02 0e 01 . . .", EMPTY_ROW, EMPTY_ROW, EMPTY_ROW]);
    expect(findHint(board, createFixedLayer())).toEqual({ row: 0, column: 2, turns: 3 });
  });

  it("prefers a 1-turn option later in reading order over a 2-turn option earlier", () => {
    const board = boardFrom(["02 0e 02 . . .", EMPTY_ROW, "12 1e 14 . . .", EMPTY_ROW]);
    expect(findHint(board, createFixedLayer())).toEqual({ row: 2, column: 2, turns: 1 });
  });

  it("takes the first cell in reading order among equal turn counts", () => {
    const board = boardFrom([". . . . . .", "12 1e 14 . . .", EMPTY_ROW, "02 0e 04 . . ."]);
    expect(findHint(board, createFixedLayer())).toEqual({ row: 1, column: 2, turns: 1 });
  });

  it("returns null when no turn helps", () => {
    const board = boardFrom(["02 18 . . . .", EMPTY_ROW, EMPTY_ROW, EMPTY_ROW]);
    expect(findHint(board, createFixedLayer())).toBeNull();
  });
});

describe("megaRotate", () => {
  it("turns every turnable part of a column once, skipping covered cells and blockers", () => {
    const board = boardFrom([". 02 . . . .", ". B . . . .", ". 08 . . . .", ". 01 . . . ."]);
    setCovered(board, 2, 1, true);
    const changed = megaRotate(board, 1);
    expect(changed.map((entry) => [entry.row, entry.part.edges])).toEqual([
      [0, BOTTOM],
      [3, RIGHT],
    ]);
    expect(partAt(board, 0, 1)?.edges).toBe(BOTTOM);
    expect(partAt(board, 1, 1)?.special).toBe("blocker");
    expect(partAt(board, 2, 1)?.edges).toBe(LEFT);
    expect(partAt(board, 3, 1)?.edges).toBe(RIGHT);
  });

  it("leaves other columns alone and skips empty cells", () => {
    const board = boardFrom(["02 . 02 . . .", ". . . . . .", ". . . . . .", ". . . . . ."]);
    expect(megaRotate(board, 1)).toEqual([]);
    expect(partAt(board, 0, 0)?.edges).toBe(RIGHT);
    expect(partAt(board, 0, 2)?.edges).toBe(RIGHT);
  });
});

describe("placeWildcard", () => {
  it("places a wildcard on an active cell, empty or not, and refuses covered or outside cells", () => {
    const board = boardFrom(["02 . . . . .", EMPTY_ROW, EMPTY_ROW, EMPTY_ROW]);
    expect(placeWildcard(board, 0, 0)?.special).toBe("wildcard");
    expect(placeWildcard(board, 0, 1)?.special).toBe("wildcard");
    setCovered(board, 0, 2, true);
    expect(placeWildcard(board, 0, 2)).toBeNull();
    expect(placeWildcard(board, 4, 0)).toBeNull();
  });
});

describe("snapshots", () => {
  it("restore a copy, so the snapshot stays usable", () => {
    const sim = simOf([ONE_TURN_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW]);
    const snapshot = takeSnapshot(sim);
    queueCommand(sim, { kind: "rotate", row: 0, column: 2 });
    stepSim(sim);
    restoreSnapshot(sim, snapshot);
    expect(partAt(sim.board, 0, 2)?.edges).toBe(BOTTOM);
    expect(snapshot.fixed.pieces).toEqual([]);
    restoreSnapshot(sim, snapshot);
    expect(sim.fixed.pieces).toEqual([]);
  });
});

describe("boosters in the simulation", () => {
  it("Undo restores the board, score and goals from before the turn, once", () => {
    const sim = simOf([ONE_TURN_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW], {
      goals: [{ kind: "combos", count: 5 }],
    });
    queueCommand(sim, { kind: "rotate", row: 0, column: 2 });
    queueCommand(sim, { kind: "booster", booster: "undo" }, 10);
    const events = runSim(sim, 11);
    expect(ofType(events, "booster").map((event) => event.booster)).toEqual(["undo"]);
    expect(partAt(sim.board, 0, 2)?.edges).toBe(BOTTOM);
    expect(isActive(sim.board, 0, 1)).toBe(true);
    expect(sim.fixed.pieces).toEqual([]);
    expect(sim.score.score).toBe(0);
    expect(sim.goals.combos).toEqual([0]);
    expect(sim.elapsed).toBeCloseTo(11 / 60, 9);
    queueCommand(sim, { kind: "booster", booster: "undo" });
    expect(typesOf(stepSim(sim))).toEqual(["boosterRejected"]);
  });

  it("Hint reports the turn without changing anything", () => {
    const sim = simOf([ONE_TURN_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW]);
    queueCommand(sim, { kind: "booster", booster: "hint" });
    expect(ofType(stepSim(sim), "hint")[0]?.target).toEqual({ row: 0, column: 2, turns: 1 });
    expect(partAt(sim.board, 0, 2)?.edges).toBe(BOTTOM);
    expect(sim.fixed.pieces).toEqual([]);
  });

  it("Slow belts halves the speed for 10 s", () => {
    const sim = simOf([EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW], { speedStart: 1, speedEnd: 1 });
    queueCommand(sim, { kind: "booster", booster: "slow" });
    const steps = ofType(runSim(sim, 610), "step").filter((event) => event.belt === 0);
    expect(steps).toHaveLength(5);
  });

  it("Slow belts used before the level lasts 15 s", () => {
    const sim = simOf(
      [EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW],
      { speedStart: 1, speedEnd: 1 },
      { startBoosters: ["slow"] },
    );
    expect(sim.slowLeft).toBe(15);
  });

  it("Freeze belt stops one belt for 8 s", () => {
    const sim = simOf([EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW], { speedStart: 1, speedEnd: 1 });
    queueCommand(sim, { kind: "booster", booster: "freeze", belt: 1 });
    const steps = ofType(runSim(sim, 470), "step");
    expect(steps.filter((event) => event.belt === 1)).toEqual([]);
    expect(steps.filter((event) => event.belt === 0).length).toBe(7);
    queueCommand(sim, { kind: "booster", booster: "freeze", belt: 4 });
    expect(typesOf(stepSim(sim))).toContain("boosterRejected");
  });

  it("Wildcard part completes a group at once", () => {
    const sim = simOf(["02 . 08 . . .", EMPTY_ROW, EMPTY_ROW, EMPTY_ROW]);
    queueCommand(sim, { kind: "booster", booster: "wildcard", row: 0, column: 1 });
    expect(typesOf(stepSim(sim))).toEqual(["booster", "combo", "raise", "reverseWarn"]);
  });

  it("Wildcard before the level lands in the middle of the board", () => {
    const sim = simOf(
      [EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW],
      {},
      { startBoosters: ["wildcard"] },
    );
    expect(partAt(sim.board, 1, 3)?.special).toBe("wildcard");
  });

  it("Mega rotate turns a column and emits a rotate per part", () => {
    const sim = simOf([". 02 . . . .", ". 01 . . . .", ". 02 . . . .", ". B . . . ."]);
    queueCommand(sim, { kind: "booster", booster: "megaRotate", column: 1 });
    const events = stepSim(sim);
    expect(typesOf(events)).toEqual(["booster", "rotate", "rotate", "rotate"]);
    expect(ofType(events, "rotate").map((event) => [event.row, event.part.edges])).toEqual([
      [0, BOTTOM],
      [1, RIGHT],
      [2, BOTTOM],
    ]);
  });

  it("Mega rotate rejects a column outside the board", () => {
    const sim = simOf([EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW]);
    queueCommand(sim, { kind: "booster", booster: "megaRotate", column: 6 });
    expect(typesOf(stepSim(sim))).toEqual(["boosterRejected"]);
  });

  it("refuses a booster the level does not allow", () => {
    const sim = simOf([ONE_TURN_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW], { boosters: ["hint"] });
    queueCommand(sim, { kind: "booster", booster: "slow" });
    expect(typesOf(stepSim(sim))).toEqual(["boosterRejected"]);
  });
});
