import { describe, expect, it } from "vitest";
import { makeBlocker, makePart, makeWildcard } from "../../../src/core/part";
import { PALETTE, SpriteCache, parseSpriteKey, spriteKey } from "../../../src/render/tiles";

describe("SpriteCache", () => {
  it("draws a sprite once per key and size", () => {
    const drawn: string[] = [];
    const cache = new SpriteCache((key, size) => {
      drawn.push(`${key}@${size}`);
      return { key, size };
    });
    const first = cache.get("none:0:5", 100);
    expect(cache.get("none:0:5", 100)).toBe(first);
    cache.get("none:1:5", 100);
    expect(drawn).toEqual(["none:0:5@100", "none:1:5@100"]);
    expect(cache.size).toBe(2);
  });

  it("empties itself when the size changes", () => {
    let draws = 0;
    const cache = new SpriteCache(() => ++draws);
    cache.get("a", 100);
    cache.get("b", 100);
    cache.get("a", 88);
    expect(cache.size).toBe(1);
    expect(draws).toBe(3);
  });

  it("stays lazy: only looks that appear are drawn", () => {
    const cache = new SpriteCache(() => 0);
    cache.get(spriteKey(makePart(1, 2, 5)), 64);
    expect(cache.size).toBe(1);
  });
});

describe("sprite keys", () => {
  it("give every look its own key and ignore the part id", () => {
    const keys = new Set<string>();
    for (let type = 0; type < 6; type++) {
      for (let edges = 0; edges < 16; edges++) {
        for (const special of ["none", "bomb", "multiplier"] as const) {
          keys.add(spriteKey(makePart(type * 100 + edges, type, edges, special)));
        }
      }
    }
    keys.add(spriteKey(makeWildcard(1)));
    keys.add(spriteKey(makeBlocker(2)));
    expect(keys.size).toBe(6 * 16 * 3 + 2);
    expect(spriteKey(makePart(1, 3, 9))).toBe(spriteKey(makePart(2, 3, 9)));
  });

  it("parse back to the look they came from", () => {
    expect(parseSpriteKey(spriteKey(makePart(7, 4, 10, "bomb")))).toEqual({
      special: "bomb",
      type: 4,
      edges: 10,
    });
  });
});

describe("palette", () => {
  it("has six types with distinct colours and distinct emblems", () => {
    expect(PALETTE.types).toHaveLength(6);
    expect(new Set(PALETTE.types.map((type) => type.base)).size).toBe(6);
    expect(new Set(PALETTE.types.map((type) => type.emblem)).size).toBe(6);
  });
});
