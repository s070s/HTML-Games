import { describe, expect, it } from "vitest";
import {
  allGoalsMet,
  createGoalProgress,
  levelOutcome,
  levelProblems,
  parseLevel,
  parsePartToken,
  recordCombination,
  starsFor,
  type Goal,
} from "../../../src/core/level";
import { testLevel } from "./levelFixture";

describe("levelProblems", () => {
  it("accepts the test level", () => {
    expect(levelProblems(testLevel())).toEqual([]);
  });

  it("rejects a non-object", () => {
    expect(levelProblems(null)).toEqual(["level: must be an object"]);
    expect(levelProblems([1])).toEqual(["level: must be an object"]);
  });

  it("reports every problem with its path", () => {
    const broken = {
      ...testLevel(),
      id: "",
      timeLimit: -1,
      layout: [[], [], [], []],
      goals: [],
      stars: [900, 100],
      capacity: 2,
    };
    expect(levelProblems(broken)).toEqual([
      "id: must be a non-empty string",
      "timeLimit: must be >= 0 seconds",
      "layout[0]: must be 6 slots",
      "layout[1]: must be 6 slots",
      "layout[2]: must be 6 slots",
      "layout[3]: must be 6 slots",
      "capacity: must be 3-24",
      "goals: need at least one goal",
      "stars: must be [twoStarScore, threeStarScore] with two <= three",
    ]);
  });

  it("checks that directions list 4 entries of 1 or -1", () => {
    const message = "directions: must list 4 entries of 1 or -1";
    expect(levelProblems({ ...testLevel(), directions: [1, -1, 1, -1] })).toEqual([]);
    expect(levelProblems({ ...testLevel(), directions: [-1, -1, 1, 1] })).toEqual([]);
    expect(levelProblems(testLevel())).toEqual([]);
    expect(levelProblems({ ...testLevel(), directions: [1, -1, 1] })).toEqual([message]);
    expect(levelProblems({ ...testLevel(), directions: [1, -1, 1, -1, 1] })).toEqual([message]);
    expect(levelProblems({ ...testLevel(), directions: [1, -1, 0, -1] })).toEqual([message]);
    expect(levelProblems({ ...testLevel(), directions: "1,-1,1,-1" })).toEqual([message]);
  });

  it("checks that reversals list 4 entries", () => {
    expect(levelProblems({ ...testLevel(), reversals: [null, null, null] })).toEqual([
      "reversals: must list 4 entries (a [min, max] range or null)",
    ]);
  });

  it("checks that the layout is 4 rows of 6 slots", () => {
    const rows = testLevel().layout;
    expect(levelProblems({ ...testLevel(), layout: rows.slice(0, 3) })).toEqual([
      "layout: must be 4 rows",
    ]);
    expect(levelProblems({ ...testLevel(), layout: [...rows, rows[0]] })).toEqual([
      "layout: must be 4 rows",
    ]);
    const sevenSlots = rows.map((row, index) => (index === 3 ? [...row, null] : row));
    expect(levelProblems({ ...testLevel(), layout: sevenSlots })).toEqual([
      "layout[3]: must be 6 slots",
    ]);
  });

  it("checks parts in the layout and the opening", () => {
    const level = testLevel();
    const layout = level.layout.map((row) => [...row]);
    layout[1]![2] = { type: 9, edges: 1 };
    layout[2]![0] = { type: 1 };
    const opening = [{ type: 0, edges: 99 }, { special: "laser" }];
    const problems = levelProblems({ ...level, layout, spawn: { ...level.spawn, opening } });
    expect(problems).toEqual([
      "spawn.opening[0]: edges must be 0-15",
      'spawn.opening[1]: unknown special "laser"',
      "spawn.opening[1]: type must be 0-5",
      "spawn.opening[1]: needs edges or shape",
      "layout[1][2]: type must be 0-5",
      "layout[2][0]: needs edges or shape",
    ]);
  });

  it("checks goals, reversals, twists and boosters", () => {
    const problems = levelProblems({
      ...testLevel(),
      goals: [{ kind: "combos", count: 0, minSize: 2 }, { kind: "fly" }],
      reversals: [[0.5, 3], [5, 4], null, null],
      twists: { pads: [{ belt: 4, columns: [6] }], portals: [{ from: 1, to: 1 }] },
      boosters: ["hint", "nuke"],
    });
    expect(problems).toEqual([
      "reversals[0]: must be [min, max] with 1 < min <= max",
      "reversals[1]: must be [min, max] with 1 < min <= max",
      "goals[0]: count must be a whole number > 0",
      "goals[0]: minSize must be a whole number >= 3",
      'goals[1]: unknown goal kind "fly"',
      "twists.pads[0]: needs belt 0-3 and columns 0-5",
      "twists.portals[0]: needs two different belts 0-3",
      "boosters: allowed values are hint, slow, freeze, wildcard, undo, megaRotate",
    ]);
  });

  it("checks the tutorial, boss and win-rate fields", () => {
    expect(levelProblems({ ...testLevel(), tutorial: "Tap", boss: true, minWinRate: 0.3 })).toEqual(
      [],
    );
    expect(levelProblems({ ...testLevel(), tutorial: 5, boss: "yes", minWinRate: 2 })).toEqual([
      "tutorial: must be text",
      "boss: must be true or false",
      "minWinRate: must be 0-1",
    ]);
  });

  it("parseLevel throws one readable error naming the level", () => {
    expect(() => parseLevel({ ...testLevel(), id: "1-5", timeLimit: "x" })).toThrow(
      "Level 1-5 is invalid:\n- timeLimit: must be >= 0 seconds",
    );
    expect(parseLevel(testLevel()).id).toBe("test-1");
  });
});

describe("goal progress", () => {
  const goals: Goal[] = [
    { kind: "combos", count: 2 },
    { kind: "combos", count: 1, type: 2 },
    { kind: "combos", count: 1, minSize: 4 },
  ];

  it("counts combinations by type and size filters", () => {
    const progress = createGoalProgress(goals);
    recordCombination(goals, progress, { type: 1, size: 3 });
    expect(progress.combos).toEqual([1, 0, 0]);
    recordCombination(goals, progress, { type: 2, size: 4 });
    expect(progress.combos).toEqual([2, 1, 1]);
    expect(allGoalsMet(goals, progress, { score: 0, blockersLeft: 5 })).toBe(true);
  });

  it("needs every goal", () => {
    const mixed: Goal[] = [{ kind: "score", target: 100 }, { kind: "clearBlockers" }];
    const progress = createGoalProgress(mixed);
    expect(allGoalsMet(mixed, progress, { score: 100, blockersLeft: 1 })).toBe(false);
    expect(allGoalsMet(mixed, progress, { score: 99, blockersLeft: 0 })).toBe(false);
    expect(allGoalsMet(mixed, progress, { score: 100, blockersLeft: 0 })).toBe(true);
  });
});

describe("levelOutcome", () => {
  const base = { goalsMet: false, timeLimit: 60, elapsed: 10, layerFull: false, capacity: 14 };

  it("keeps playing while time is left", () => {
    expect(levelOutcome(base)).toBe("playing");
  });

  it("fails when time runs out", () => {
    expect(levelOutcome({ ...base, elapsed: 60 })).toEqual({ fail: "time" });
  });

  it("fails when the layer is full", () => {
    expect(levelOutcome({ ...base, layerFull: true })).toEqual({ fail: "layerFull" });
  });

  it("lets a win beat both fails in the same tick", () => {
    expect(levelOutcome({ ...base, goalsMet: true, elapsed: 60, layerFull: true })).toBe("win");
  });

  it("never fails by a full layer at capacity 24 (tutorial: every cell)", () => {
    expect(levelOutcome({ ...base, layerFull: true, capacity: 24 })).toBe("playing");
    expect(levelOutcome({ ...base, layerFull: true, capacity: 23 })).toEqual({
      fail: "layerFull",
    });
  });

  it("has no time fail without a time limit", () => {
    expect(levelOutcome({ ...base, timeLimit: 0, elapsed: 9999 })).toBe("playing");
  });
});

describe("starsFor", () => {
  it.each([
    [0, 1],
    [499, 1],
    [500, 2],
    [999, 2],
    [1000, 3],
  ])("score %i gives %i stars", (score, stars) => {
    expect(starsFor(score, [500, 1000])).toBe(stars);
  });
});

describe("text form", () => {
  it("reads part tokens", () => {
    expect(parsePartToken(".")).toBeNull();
    expect(parsePartToken("B")).toEqual({ special: "blocker" });
    expect(parsePartToken("W")).toEqual({ special: "wildcard" });
    expect(parsePartToken("2a")).toEqual({ type: 2, edges: 10, special: "none" });
    expect(parsePartToken("1fb")).toEqual({ type: 1, edges: 15, special: "bomb" });
    expect(parsePartToken("05m")).toEqual({ type: 0, edges: 5, special: "multiplier" });
    for (const bad of ["7a", "0g", "02x", "", "BB"]) expect(parsePartToken(bad)).toBeUndefined();
  });

  it("accepts text rows and a text opening, and returns them expanded", () => {
    const level = {
      ...testLevel(),
      layout: ["02 0a 08 . . .", ". . . B . .", ". . . . . .", ". . . . . ."],
      spawn: { ...testLevel().spawn, opening: "02 08 0a" },
    };
    expect(levelProblems(level)).toEqual([]);
    const parsed = parseLevel(level);
    expect(parsed.layout[0]![1]).toEqual({ type: 0, edges: 10, special: "none" });
    expect(parsed.layout[1]![3]).toEqual({ special: "blocker" });
    expect(parsed.spawn.opening).toHaveLength(3);
  });

  it("names unknown tokens and wrong row lengths", () => {
    const level = {
      ...testLevel(),
      layout: ["02 zz . . . .", ". . .", ". . . . . .", ". . . . . ."],
    };
    expect(levelProblems(level)).toEqual([
      'layout[0][1]: unknown part "zz"',
      "layout[1]: must be 6 slots",
    ]);
  });
});
