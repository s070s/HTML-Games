import { describe, expect, it } from "vitest";
import {
  ALL_SIDES,
  BOTTOM,
  LEFT,
  NO_TYPE,
  RIGHT,
  SHAPES,
  TOP,
  hasOpen,
  makeBlocker,
  makePart,
  makeWildcard,
  opposite,
  rotateClockwise,
  rotateMask,
  shapeMask,
} from "../../../src/core/part";

describe("shapeMask", () => {
  // Orientation turns the shape clockwise in quarter turns from its base (pointing up).
  const table: Array<[(typeof SHAPES)[number], number, number]> = [
    ["end", 0, TOP],
    ["end", 1, RIGHT],
    ["end", 2, BOTTOM],
    ["end", 3, LEFT],
    ["straight", 0, TOP | BOTTOM],
    ["straight", 1, LEFT | RIGHT],
    ["straight", 2, TOP | BOTTOM],
    ["straight", 3, LEFT | RIGHT],
    ["elbow", 0, TOP | RIGHT],
    ["elbow", 1, RIGHT | BOTTOM],
    ["elbow", 2, BOTTOM | LEFT],
    ["elbow", 3, LEFT | TOP],
    ["tee", 0, TOP | RIGHT | LEFT],
    ["tee", 1, TOP | RIGHT | BOTTOM],
    ["tee", 2, RIGHT | BOTTOM | LEFT],
    ["tee", 3, BOTTOM | LEFT | TOP],
    ["cross", 0, ALL_SIDES],
    ["cross", 3, ALL_SIDES],
  ];
  it.each(table)("%s orientation %i", (shape, orientation, expected) => {
    expect(shapeMask(shape, orientation)).toBe(expected);
  });

  it("wraps orientation values outside 0-3", () => {
    expect(shapeMask("elbow", 4)).toBe(shapeMask("elbow", 0));
    expect(shapeMask("elbow", -1)).toBe(shapeMask("elbow", 3));
  });

  it("rotating four times restores every mask", () => {
    for (let mask = 0; mask <= ALL_SIDES; mask++) {
      expect(rotateMask(rotateMask(rotateMask(rotateMask(mask))))).toBe(mask);
    }
  });
});

describe("rotateClockwise", () => {
  it("turns each edge one quarter clockwise: top -> right -> bottom -> left -> top", () => {
    expect(rotateClockwise(makePart(1, 0, TOP)).edges).toBe(RIGHT);
    expect(rotateClockwise(makePart(1, 0, RIGHT)).edges).toBe(BOTTOM);
    expect(rotateClockwise(makePart(1, 0, BOTTOM)).edges).toBe(LEFT);
    expect(rotateClockwise(makePart(1, 0, LEFT)).edges).toBe(TOP);
    expect(rotateClockwise(makePart(1, 0, TOP | RIGHT)).edges).toBe(RIGHT | BOTTOM);
  });

  it("returns the start edges after four turns, for every mask", () => {
    for (let mask = 0; mask <= ALL_SIDES; mask++) {
      let part = makePart(1, 2, mask);
      for (let turn = 0; turn < 4; turn++) part = rotateClockwise(part);
      expect(part.edges).toBe(mask);
    }
  });

  it("changes a straight with each turn: top+bottom <-> left+right", () => {
    const vertical = makePart(1, 0, TOP | BOTTOM);
    const horizontal = rotateClockwise(vertical);
    expect(horizontal.edges).toBe(LEFT | RIGHT);
    expect(rotateClockwise(horizontal).edges).toBe(TOP | BOTTOM);
  });

  it("never changes a cross", () => {
    const cross = makePart(3, 0, ALL_SIDES);
    expect(rotateClockwise(cross).edges).toBe(ALL_SIDES);
  });

  it("returns a new part with the same id and type and leaves the original unchanged", () => {
    const part = makePart(7, 1, TOP);
    const turned = rotateClockwise(part);
    expect(turned).not.toBe(part);
    expect(turned.id).toBe(7);
    expect(turned.type).toBe(1);
    expect(part.edges).toBe(TOP);
  });

  it("keeps id, type and special kind of specials", () => {
    const bomb = rotateClockwise(makePart(1, 4, TOP, "bomb"));
    expect(bomb).toMatchObject({ id: 1, type: 4, special: "bomb", edges: RIGHT });
    const multiplier = rotateClockwise(makePart(2, 3, TOP | LEFT, "multiplier"));
    expect(multiplier).toMatchObject({ id: 2, type: 3, special: "multiplier", edges: TOP | RIGHT });
    const wildcard = rotateClockwise(makeWildcard(3));
    expect(wildcard).toMatchObject({ id: 3, type: NO_TYPE, special: "wildcard" });
  });
});

describe("special parts", () => {
  it("blockers have no type, all edges closed, and stay closed when turned", () => {
    const blocker = makeBlocker(4);
    expect(blocker.type).toBe(NO_TYPE);
    expect(blocker.edges).toBe(0);
    expect(rotateClockwise(blocker)).toMatchObject({ edges: 0, special: "blocker" });
  });

  it("wildcards have no type and all edges open", () => {
    const wildcard = makeWildcard(5);
    expect(wildcard.type).toBe(NO_TYPE);
    expect(wildcard.edges).toBe(ALL_SIDES);
    expect(wildcard.special).toBe("wildcard");
  });

  it("rejects a typed special part without a type and a type outside 0-5", () => {
    expect(() => makePart(1, NO_TYPE, TOP, "bomb")).toThrow();
    expect(() => makePart(1, 6, TOP)).toThrow();
    expect(() => makePart(1, 0, 16)).toThrow();
  });

  it("freezes parts so snapshots can share them", () => {
    const part = makePart(1, 0, TOP);
    expect(Object.isFrozen(part)).toBe(true);
  });
});

describe("sides", () => {
  it("opposite pairs each side with the facing one", () => {
    expect(opposite(TOP)).toBe(BOTTOM);
    expect(opposite(BOTTOM)).toBe(TOP);
    expect(opposite(LEFT)).toBe(RIGHT);
    expect(opposite(RIGHT)).toBe(LEFT);
  });

  it("hasOpen reads one side", () => {
    const part = makePart(1, 0, TOP | LEFT);
    expect(hasOpen(part, TOP)).toBe(true);
    expect(hasOpen(part, LEFT)).toBe(true);
    expect(hasOpen(part, RIGHT)).toBe(false);
    expect(hasOpen(part, BOTTOM)).toBe(false);
  });
});
