import { describe, expect, it } from "vitest";
import {
  COLUMNS,
  ROWS,
  afterBeltStep,
  clearCell,
  cloneBoard,
  createBoard,
  findPartCell,
  isActive,
  partAt,
  setCovered,
  spawnPart,
  stepRow,
  type BeltSetup,
  type BoardConfig,
  type PartSpec,
} from "../../../src/core/board";
import { advanceBelt } from "../../../src/core/belt";
import { TOP } from "../../../src/core/part";

const SETUP: BeltSetup = { direction: 1, speedStart: 1, speedEnd: 1, rampSeconds: 0 };
const T0: PartSpec = { type: 0, edges: TOP };

function config(overrides: Partial<BoardConfig> = {}): BoardConfig {
  const layout = Array.from({ length: ROWS }, () =>
    Array.from({ length: COLUMNS }, (): PartSpec | null => T0),
  );
  return {
    layout,
    belts: [SETUP, SETUP, SETUP, SETUP],
    spawn: { types: 4, shapeWeights: { end: 1, straight: 1, elbow: 1, tee: 1, cross: 1 } },
    seed: 11,
    ...overrides,
  };
}

describe("createBoard", () => {
  it("places the layout with unique ids", () => {
    const board = createBoard(config());
    const ids = new Set<number>();
    for (let row = 0; row < ROWS; row++) {
      for (let column = 0; column < COLUMNS; column++) ids.add(partAt(board, row, column)!.id);
    }
    expect(ids.size).toBe(ROWS * COLUMNS);
  });

  it("rejects a config with fewer belt setups than rows", () => {
    expect(() => createBoard(config({ belts: [SETUP, SETUP, SETUP] }))).toThrow(
      "No belt setup for row 3",
    );
  });

  it("rejects a layout that is not 4 x 6", () => {
    expect(() => createBoard(config({ layout: [[T0]] }))).toThrow(/4 rows of 6/);
    const shortRow = config().layout.map((row, index) => (index === 1 ? row.slice(0, 5) : row));
    expect(() => createBoard(config({ layout: shortRow }))).toThrow(/4 rows of 6/);
  });
});

describe("gaps and refills", () => {
  it("lets start-layout gaps travel without refilling", () => {
    const layout = config().layout.map((row) => [...row]);
    layout[0]![2] = null;
    const board = createBoard(config({ layout }));
    stepRow(board, 0);
    expect(partAt(board, 0, 3)).toBeNull();
    stepRow(board, 0);
    expect(partAt(board, 0, 4)).toBeNull();
  });

  it("refills a cleared slot on the belt's next step, where the gap moved to", () => {
    const board = createBoard(config());
    clearCell(board, 1, 5);
    expect(partAt(board, 1, 5)).toBeNull();
    const filled = stepRow(board, 1);
    expect(filled).toEqual([0]);
    expect(partAt(board, 1, 0)).not.toBeNull();
  });

  it("refills cleared slots even while they are covered", () => {
    const board = createBoard(config());
    setCovered(board, 2, 3, true);
    clearCell(board, 2, 3);
    stepRow(board, 2);
    expect(partAt(board, 2, 4)).not.toBeNull();
  });

  it("does not refill other belts", () => {
    const board = createBoard(config());
    clearCell(board, 0, 0);
    stepRow(board, 1);
    expect(partAt(board, 0, 0)).toBeNull();
  });

  it("refills after a belt moved by advanceBelt with the step hook", () => {
    const board = createBoard(config());
    clearCell(board, 0, 3);
    const belt = board.belts[0]!;
    const steps = advanceBelt(belt, 1, 0);
    for (let step = 0; step < steps; step++) afterBeltStep(board, 0);
    expect(partAt(board, 0, 4)).not.toBeNull();
  });
});

describe("spawning", () => {
  it("uses the opening sequence first, then the random draw", () => {
    const opening: PartSpec[] = [{ type: 3, edges: TOP }, { special: "wildcard" }];
    const board = createBoard(config({ spawn: { ...config().spawn, opening } }));
    expect(spawnPart(board).type).toBe(3);
    expect(spawnPart(board).special).toBe("wildcard");
    const random = spawnPart(board);
    expect(random.type).toBeGreaterThanOrEqual(0);
    expect(random.type).toBeLessThan(4);
  });

  it("only draws types in play and gives new unique ids", () => {
    const board = createBoard(config({ spawn: { ...config().spawn, types: 2 } }));
    const ids = new Set<number>();
    for (let index = 0; index < 500; index++) {
      const part = spawnPart(board);
      expect([0, 1]).toContain(part.type);
      ids.add(part.id);
    }
    expect(ids.size).toBe(500);
  });

  it("is deterministic for a seed", () => {
    const first = createBoard(config());
    const second = createBoard(config());
    for (let index = 0; index < 50; index++) expect(spawnPart(first)).toEqual(spawnPart(second));
  });

  it("spawns specials at their chance", () => {
    const board = createBoard(config({ spawn: { ...config().spawn, specials: { blocker: 1 } } }));
    expect(spawnPart(board).special).toBe("blocker");
  });
});

describe("findPartCell", () => {
  it("follows a part as its belt moves and returns null once it is gone", () => {
    const board = createBoard(config());
    const id = partAt(board, 1, 5)!.id;
    stepRow(board, 1);
    expect(findPartCell(board, id)).toEqual({ row: 1, column: 0 });
    clearCell(board, 1, 0);
    expect(findPartCell(board, id)).toBeNull();
  });
});

describe("covering", () => {
  it("marks covered cells inactive", () => {
    const board = createBoard(config());
    expect(isActive(board, 1, 1)).toBe(true);
    setCovered(board, 1, 1, true);
    expect(isActive(board, 1, 1)).toBe(false);
    expect(isActive(board, ROWS, 1)).toBe(false);
  });
});

describe("cloneBoard", () => {
  it("copies state so later changes do not leak, and continues the same spawn sequence", () => {
    const board = createBoard(config());
    const copy = cloneBoard(board);
    clearCell(board, 0, 0);
    setCovered(board, 0, 1, true);
    expect(partAt(copy, 0, 0)).not.toBeNull();
    expect(isActive(copy, 0, 1)).toBe(true);
    expect(spawnPart(copy)).toEqual(spawnPart(board));
  });
});
