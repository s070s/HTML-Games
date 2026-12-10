import { describe, expect, it } from "vitest";
import { createRng } from "../../../src/core/rng";

function sequence(seed: number, count: number): number[] {
  const rng = createRng(seed);
  return Array.from({ length: count }, () => rng.next());
}

describe("createRng", () => {
  it("repeats the same sequence for the same seed", () => {
    expect(sequence(42, 20)).toEqual(sequence(42, 20));
  });

  it("gives different sequences for different seeds", () => {
    expect(sequence(1, 5)).not.toEqual(sequence(2, 5));
  });

  it("accepts seed 0, negative and non-integer seeds", () => {
    expect(sequence(0, 3)).toEqual(sequence(0, 3));
    expect(sequence(-7, 3)).toEqual(sequence(-7, 3));
    expect(sequence(3.9, 3)).toEqual(sequence(3, 3));
  });

  it("treats a non-finite seed as 0", () => {
    expect(sequence(Number.NaN, 3)).toEqual(sequence(0, 3));
    expect(sequence(Number.POSITIVE_INFINITY, 3)).toEqual(sequence(0, 3));
  });

  it("returns values in [0, 1)", () => {
    const rng = createRng(9);
    for (let index = 0; index < 10_000; index++) {
      const value = rng.next();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("continues the same sequence after restoring a saved state", () => {
    const rng = createRng(123);
    rng.next();
    rng.next();
    const saved = rng.getState();
    const expected = [rng.next(), rng.next(), rng.next()];
    const other = createRng(999);
    other.setState(saved);
    expect([other.next(), other.next(), other.next()]).toEqual(expected);
  });
});

describe("int", () => {
  it("is inclusive on both ends and covers the whole range", () => {
    const rng = createRng(5);
    const seen = new Set<number>();
    for (let index = 0; index < 2_000; index++) {
      const value = rng.int(2, 6);
      expect(value).toBeGreaterThanOrEqual(2);
      expect(value).toBeLessThanOrEqual(6);
      seen.add(value);
    }
    expect([...seen].sort()).toEqual([2, 3, 4, 5, 6]);
  });

  it("returns the only value when min equals max", () => {
    expect(createRng(1).int(4, 4)).toBe(4);
  });

  it("rejects min above max and non-integers", () => {
    const rng = createRng(1);
    expect(() => rng.int(5, 4)).toThrow();
    expect(() => rng.int(0.5, 4)).toThrow();
  });
});

describe("pick", () => {
  it("returns an element of the array", () => {
    const rng = createRng(3);
    const items = ["a", "b", "c"];
    for (let index = 0; index < 100; index++) {
      expect(items).toContain(rng.pick(items));
    }
  });

  it("throws on an empty array", () => {
    expect(() => createRng(3).pick([])).toThrow();
  });
});

describe("weighted", () => {
  it("never returns an index with weight 0", () => {
    const rng = createRng(8);
    for (let index = 0; index < 5_000; index++) {
      expect(rng.weighted([0, 3, 0, 1])).not.toBe(0);
    }
  });

  it("returns the only positive index", () => {
    expect(createRng(8).weighted([0, 0, 5])).toBe(2);
  });

  it("throws when every weight is 0, a weight is negative or the list is empty", () => {
    const rng = createRng(8);
    expect(() => rng.weighted([0, 0])).toThrow();
    expect(() => rng.weighted([1, -1])).toThrow();
    expect(() => rng.weighted([])).toThrow();
  });

  it("matches the weights within 2 % over 100,000 draws", () => {
    const rng = createRng(2024);
    const weights = [1, 2, 3, 4];
    const counts = [0, 0, 0, 0];
    const draws = 100_000;
    for (let index = 0; index < draws; index++) {
      const picked = rng.weighted(weights);
      counts[picked] = (counts[picked] ?? 0) + 1;
    }
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    weights.forEach((weight, index) => {
      const share = (counts[index] ?? 0) / draws;
      expect(Math.abs(share - weight / total)).toBeLessThan(0.02);
    });
  });
});
