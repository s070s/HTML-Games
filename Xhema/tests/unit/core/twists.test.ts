import { describe, expect, it } from "vitest";
import { partAt } from "../../../src/core/board";
import { runSim } from "../../../src/core/sim";
import { applyPortals, entryColumn, padFactor } from "../../../src/core/twists";
import { boardFrom } from "./fixtures";
import { EMPTY_ROW, ofType, simOf } from "./simHelpers";

describe("speed pads", () => {
  it("double the speed of the belt they are on only", () => {
    expect(padFactor([{ belt: 1, columns: [2, 3] }], 1)).toBe(2);
    expect(padFactor([{ belt: 1, columns: [2, 3] }], 0)).toBe(1);
    expect(padFactor(undefined, 0)).toBe(1);
  });

  it("make the belt step twice as often in the simulation", () => {
    const sim = simOf([EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW], {
      speedStart: 1,
      speedEnd: 1,
      twists: { pads: [{ belt: 2, columns: [3, 4] }] },
    });
    const steps = ofType(runSim(sim, 610), "step");
    expect(steps.filter((event) => event.belt === 0)).toHaveLength(10);
    expect(steps.filter((event) => event.belt === 2)).toHaveLength(20);
  });
});

describe("portals", () => {
  it("enter at column 0 moving right and column 5 moving left", () => {
    expect(entryColumn(1)).toBe(0);
    expect(entryColumn(-1)).toBe(5);
  });

  it("swap the wrapping part with the part at the other belt's entry slot", () => {
    const board = boardFrom(["1f . . . . .", "2f . . . . .", EMPTY_ROW, EMPTY_ROW]);
    const wrapped = partAt(board, 0, 0);
    const waiting = partAt(board, 1, 0);
    expect(applyPortals(board, 0, [{ from: 0, to: 1 }])).toEqual([{ from: 0, to: 1, column: 0 }]);
    expect(partAt(board, 1, 0)).toBe(wrapped);
    expect(partAt(board, 0, 0)).toBe(waiting);
  });

  it("only act for the belt that stepped", () => {
    const board = boardFrom(["1f . . . . .", "2f . . . . .", EMPTY_ROW, EMPTY_ROW]);
    expect(applyPortals(board, 1, [{ from: 0, to: 1 }])).toEqual([]);
    expect(partAt(board, 0, 0)?.type).toBe(1);
  });

  it("send a part to the other belt in the simulation", () => {
    const sim = simOf([". . . . . 1f", EMPTY_ROW, EMPTY_ROW, EMPTY_ROW], {
      speedStart: 1,
      speedEnd: 1,
      twists: { portals: [{ from: 0, to: 1 }] },
    });
    const portals = ofType(runSim(sim, 70), "portal");
    expect(portals.map((event) => [event.from, event.to, event.column])).toEqual([[0, 1, 0]]);
    // Belt 1 moves left (default directions 1, -1, 1, -1) once in the same tick range.
    const onBelt1 = sim.board.belts[1]!.slots.filter((part) => part?.type === 1);
    expect(onBelt1).toHaveLength(1);
    expect(sim.board.belts[0]!.slots.some((part) => part?.type === 1)).toBe(false);
  });
});
