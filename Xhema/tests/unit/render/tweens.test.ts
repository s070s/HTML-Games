// Tests for the allocation-free tween pool and its easing functions.
import { describe, expect, it } from "vitest";
import { EASINGS, TWEEN_DATA_SLOTS, TweenPool } from "../../../src/render/tweens";
import type { Tween } from "../../../src/render/tweens";

describe("easings", () => {
  for (const [name, easing] of Object.entries(EASINGS)) {
    it(`${name} returns exactly 0 at 0 and 1 at 1`, () => {
      expect(easing(0)).toBe(0);
      expect(easing(1)).toBe(1);
    });

    it(`${name} clamps input outside [0, 1]`, () => {
      expect(easing(-0.5)).toBe(0);
      expect(easing(-100)).toBe(0);
      expect(easing(1.5)).toBe(1);
      expect(easing(100)).toBe(1);
    });
  }

  it("easeOutCubic is monotonic", () => {
    let previous = 0;
    for (let step = 1; step <= 100; step += 1) {
      const value = EASINGS.easeOutCubic(step / 100);
      expect(value).toBeGreaterThanOrEqual(previous);
      previous = value;
    }
  });

  it("easeInOutQuad is 0.5 at the midpoint", () => {
    expect(EASINGS.easeInOutQuad(0.5)).toBeCloseTo(0.5, 10);
  });

  it("easeOutBack overshoots above 1 in the middle", () => {
    expect(EASINGS.easeOutBack(0.7)).toBeGreaterThan(1);
    expect(EASINGS.easeOutBack(0.5)).toBeGreaterThan(1);
  });
});

describe("TweenPool", () => {
  it("reports progress and completes through update", () => {
    const pool = new TweenPool(4);
    const tween = pool.start("flip:1", "flip", 1000, 200);
    expect(pool.progress(tween, 900)).toBe(0);
    expect(pool.progress(tween, 1100)).toBeCloseTo(0.5, 10);
    expect(pool.progress(tween, 5000)).toBe(1);

    pool.update(1100);
    expect(pool.activeCount).toBe(1);
    expect(pool.get("flip:1")).toBe(tween);

    pool.update(1200);
    expect(pool.activeCount).toBe(0);
    expect(tween.active).toBe(false);
    expect(pool.get("flip:1")).toBeUndefined();
  });

  it("restarts the same object when the key is already active", () => {
    const pool = new TweenPool(4);
    const first = pool.start("flip:1", "flip", 0, 100, [1, 2], "a");
    const second = pool.start("flip:1", "raise", 50, 300, [9], "b");
    expect(second).toBe(first);
    expect(pool.activeCount).toBe(1);
    expect(second.kind).toBe("raise");
    expect(second.start).toBe(50);
    expect(second.duration).toBe(300);
    expect(second.text).toBe("b");
    expect(second.data[0]).toBe(9);
    expect(second.data[1]).toBe(0);
  });

  it("recycles the tween with the oldest start when full", () => {
    const pool = new TweenPool(2);
    const oldest = pool.start("a", "flip", 10, 1000);
    const newer = pool.start("b", "flip", 20, 1000);
    const recycled = pool.start("c", "flip", 30, 1000);
    expect(recycled).toBe(oldest);
    expect(pool.get("a")).toBeUndefined();
    expect(pool.get("b")).toBe(newer);
    expect(pool.get("c")).toBe(recycled);
    expect(pool.activeCount).toBe(2);
  });

  it("only ever returns objects from the preallocated set", () => {
    const pool = new TweenPool(3);
    const seen = new Set<Tween>();
    for (let index = 0; index < 100; index += 1) {
      seen.add(pool.start(`key:${index}`, "flip", index, 1000));
    }
    expect(seen.size).toBe(3);
    expect(pool.activeCount).toBe(3);
  });

  it("copies data into the existing array and zero-fills missing slots", () => {
    const pool = new TweenPool(1);
    const tween = pool.start("a", "float", 0, 100, [1, 2, 3, 4, 5, 6]);
    const dataArray = tween.data;
    expect(dataArray).toHaveLength(TWEEN_DATA_SLOTS);

    pool.start("a", "float", 0, 100, [7, 8]);
    expect(tween.data).toBe(dataArray);
    expect(tween.data).toEqual([7, 8, 0, 0, 0, 0]);

    pool.start("a", "float", 0, 100);
    expect(tween.data).toEqual([0, 0, 0, 0, 0, 0]);
    expect(tween.text).toBe("");
  });

  it("forEachActive filters by kind and passes progress", () => {
    const pool = new TweenPool(4);
    pool.start("flip:1", "flip", 0, 100);
    pool.start("flip:2", "flip", 50, 100);
    pool.start("raise:1", "raise", 0, 100);

    const visited: Array<[string, number]> = [];
    pool.forEachActive("flip", (tween, progress) => visited.push([tween.key, progress]), 50);
    expect(visited).toEqual([
      ["flip:1", 0.5],
      ["flip:2", 0],
    ]);
  });

  it("clear deactivates everything", () => {
    const pool = new TweenPool(2);
    const tween = pool.start("a", "flip", 0, 100);
    pool.start("b", "flip", 0, 100);
    pool.clear();
    expect(pool.activeCount).toBe(0);
    expect(tween.active).toBe(false);
    expect(pool.get("a")).toBeUndefined();
    let visits = 0;
    pool.forEachActive("flip", () => (visits += 1), 0);
    expect(visits).toBe(0);
  });

  it("throws for invalid capacity or duration", () => {
    expect(() => new TweenPool(0)).toThrow(Error);
    expect(() => new TweenPool(-1)).toThrow(Error);
    const pool = new TweenPool(1);
    expect(() => pool.start("a", "flip", 0, 0)).toThrow(Error);
    expect(() => pool.start("a", "flip", 0, -5)).toThrow(Error);
  });
});
