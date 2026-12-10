import { describe, expect, it } from "vitest";
import {
  BELT_LENGTH,
  HOLD_COOLDOWN_SECONDS,
  HOLD_MAX_SECONDS,
  advanceBelt,
  createBelt,
  freezeBelt,
  holdBelt,
  isBeltStopped,
  releaseBelt,
  reverseBelt,
  speedAt,
  type Belt,
} from "../../../src/core/belt";
import { makePart, TOP, type Part } from "../../../src/core/part";

function part(id: number): Part {
  return makePart(id, 0, TOP);
}

/** Belt with part ids at the given columns, others empty. */
function beltWith(columns: Record<number, number>, direction: 1 | -1 = 1, speed = 1): Belt {
  const slots: Array<Part | null> = Array.from({ length: BELT_LENGTH }, () => null);
  for (const [column, id] of Object.entries(columns)) slots[Number(column)] = part(id);
  return createBelt({ slots, direction, speedStart: speed, speedEnd: speed, rampSeconds: 0 });
}

function ids(belt: Belt): Array<number | null> {
  return belt.slots.map((slot) => (slot ? slot.id : null));
}

describe("createBelt", () => {
  it("rejects a slot list that is not 6 long", () => {
    expect(() =>
      createBelt({ slots: [null], direction: 1, speedStart: 1, speedEnd: 1, rampSeconds: 0 }),
    ).toThrow();
  });
});

describe("stepping and wrap", () => {
  it("moves every slot one cell right, wrapping column 5 to 0", () => {
    const belt = beltWith({ 0: 1, 5: 2 });
    expect(advanceBelt(belt, 1, 0)).toBe(1);
    expect(ids(belt)).toEqual([2, 1, null, null, null, null]);
  });

  it("moves left, wrapping column 0 to 5", () => {
    const belt = beltWith({ 0: 1, 3: 2 }, -1);
    advanceBelt(belt, 1, 0);
    expect(ids(belt)).toEqual([null, null, 2, null, null, 1]);
  });

  it("moves empty slots too (gaps travel)", () => {
    const belt = beltWith({ 1: 1 });
    advanceBelt(belt, 1, 0);
    expect(ids(belt)).toEqual([null, null, 1, null, null, null]);
  });

  it("steps several times in one large dt and keeps the wrap", () => {
    const belt = beltWith({ 5: 1 }, 1, 3);
    expect(advanceBelt(belt, 1.5, 0)).toBe(4);
    expect(ids(belt)[3]).toBe(1);
  });

  it("calls onStep after every single step, with the slots already moved", () => {
    const belt = beltWith({ 5: 1 }, 1, 3);
    const seen: number[] = [];
    advanceBelt(belt, 1.0, 0, 1, () => seen.push(ids(belt).indexOf(1)));
    expect(seen).toEqual([0, 1, 2]);
  });

  it("does not step before a whole cell has accumulated", () => {
    const belt = beltWith({ 0: 1 });
    expect(advanceBelt(belt, 0.5, 0)).toBe(0);
    expect(advanceBelt(belt, 0.49, 0)).toBe(0);
    expect(advanceBelt(belt, 0.02, 0)).toBe(1);
  });

  it("never steps at speed 0", () => {
    const belt = beltWith({ 0: 1 }, 1, 0);
    expect(advanceBelt(belt, 100, 0)).toBe(0);
  });

  it("applies the speed factor (assist, slow booster)", () => {
    const belt = beltWith({ 0: 1 }, 1, 2);
    expect(advanceBelt(belt, 1, 0, 0.5)).toBe(1);
  });

  it("returns to the same layout after 6 steps", () => {
    const belt = beltWith({ 0: 1, 2: 2, 3: 3 });
    const before = ids(belt);
    advanceBelt(belt, 6, 0);
    expect(ids(belt)).toEqual(before);
  });
});

describe("reversal", () => {
  it("flips the direction and snaps parts back onto whole cells", () => {
    const belt = beltWith({ 3: 1 });
    advanceBelt(belt, 0.6, 0);
    reverseBelt(belt);
    expect(belt.direction).toBe(-1);
    expect(belt.accumulator).toBe(0);
    expect(advanceBelt(belt, 0.4, 0)).toBe(0);
    expect(advanceBelt(belt, 0.6, 0)).toBe(1);
    expect(ids(belt)[2]).toBe(1);
  });
});

describe("speed ramp", () => {
  const belt = createBelt({
    slots: Array.from({ length: BELT_LENGTH }, () => null),
    direction: 1,
    speedStart: 1,
    speedEnd: 3,
    rampSeconds: 100,
  });

  it("is linear from start to end over the ramp", () => {
    expect(speedAt(belt, 0)).toBe(1);
    expect(speedAt(belt, 50)).toBe(2);
    expect(speedAt(belt, 100)).toBe(3);
  });

  it("stays at the end speed after the ramp and at the start speed before 0", () => {
    expect(speedAt(belt, 250)).toBe(3);
    expect(speedAt(belt, -5)).toBe(1);
  });

  it("uses the end speed at once when the ramp is 0 s", () => {
    const flat = createBelt({ ...belt, slots: belt.slots, rampSeconds: 0 });
    expect(speedAt(flat, 0)).toBe(3);
  });
});

describe("hold to pause", () => {
  it("stops the belt while held and resumes on release", () => {
    const belt = beltWith({ 0: 1 });
    expect(holdBelt(belt)).toBe(true);
    expect(advanceBelt(belt, 1, 0)).toBe(0);
    releaseBelt(belt);
    expect(isBeltStopped(belt)).toBe(false);
    expect(advanceBelt(belt, 1, 0)).toBe(1);
  });

  it("releases by itself after the maximum hold and starts the cooldown", () => {
    const belt = beltWith({ 0: 1 });
    holdBelt(belt);
    advanceBelt(belt, HOLD_MAX_SECONDS, 0);
    expect(belt.holding).toBe(false);
    expect(belt.holdCooldown).toBe(HOLD_COOLDOWN_SECONDS);
  });

  it("ignores a hold during the cooldown", () => {
    const belt = beltWith({ 0: 1 });
    holdBelt(belt);
    releaseBelt(belt);
    expect(holdBelt(belt)).toBe(false);
    advanceBelt(belt, HOLD_COOLDOWN_SECONDS, 0);
    expect(holdBelt(belt)).toBe(true);
  });

  it("does nothing when released without a hold", () => {
    const belt = beltWith({ 0: 1 });
    releaseBelt(belt);
    expect(belt.holdCooldown).toBe(0);
  });
});

describe("freeze", () => {
  it("stops the belt for the given seconds", () => {
    const belt = beltWith({ 0: 1 });
    freezeBelt(belt, 8);
    expect(advanceBelt(belt, 7.9, 0)).toBe(0);
    advanceBelt(belt, 0.1, 0);
    expect(isBeltStopped(belt)).toBe(false);
  });

  it("does not shorten a longer freeze", () => {
    const belt = beltWith({ 0: 1 });
    freezeBelt(belt, 8);
    freezeBelt(belt, 2);
    expect(belt.freezeLeft).toBe(8);
  });

  it("resumes only when both hold and freeze have ended", () => {
    const belt = beltWith({ 0: 1 });
    freezeBelt(belt, 1);
    holdBelt(belt);
    advanceBelt(belt, 1, 0);
    expect(belt.freezeLeft).toBe(0);
    expect(isBeltStopped(belt)).toBe(true);
    releaseBelt(belt);
    expect(isBeltStopped(belt)).toBe(false);
  });
});
