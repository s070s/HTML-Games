// A small valid level for tests. Override fields per test with spread.
import type { PartSpec } from "../../../src/core/board";
import type { LevelData } from "../../../src/core/level";

/** Parses a fixture row like "02 0a 08 . . ." (see fixtures.ts) into part specs. */
export function rowSpecs(row: string): Array<PartSpec | null> {
  return row
    .trim()
    .split(/\s+/)
    .map((token): PartSpec | null => {
      if (token === ".") return null;
      if (token === "B") return { special: "blocker" };
      if (token === "W") return { special: "wildcard" };
      const suffix = token[2];
      const special = suffix === "b" ? "bomb" : suffix === "m" ? "multiplier" : "none";
      return { type: Number(token[0]), edges: parseInt(token[1] ?? "0", 16), special };
    });
}

export function layoutOf(rows: [string, string, string, string]): Array<Array<PartSpec | null>> {
  return rows.map(rowSpecs);
}

export function testLevel(overrides: Partial<LevelData> = {}): LevelData {
  return {
    id: "test-1",
    chapter: 1,
    timeLimit: 60,
    speedStart: 1,
    speedEnd: 1,
    reversals: [null, null, null, null],
    spawn: {
      types: 4,
      shapeWeights: { end: 0, straight: 1, elbow: 0, tee: 0, cross: 0 },
      // Closed parts never link, so refills stay inert in tests that do not replace this.
      opening: Array.from({ length: 300 }, () => ({ type: 3, edges: 0 })),
    },
    layout: layoutOf([". . . . . .", ". . . . . .", ". . . . . .", ". . . . . ."]),
    capacity: 14,
    goals: [{ kind: "score", target: 100000 }],
    stars: [500, 1000],
    ...overrides,
  };
}
