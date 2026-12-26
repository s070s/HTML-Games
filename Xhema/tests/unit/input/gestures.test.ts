// Tests for the pure gesture recogniser, using a fake 6x4 grid of 50 px cells.
import { describe, expect, it } from "vitest";
import {
  GestureRecogniser,
  HOLD_DELAY_MS,
  TAP_SLOP_PX,
  type GestureOutput,
  type HitResult,
  type HitTest,
  type PointerInput,
} from "../../../src/input/gestures";

const CELL = 50;
const COLUMNS = 6;
const ROWS = 4;

// Rows 0, 2, 3: parts 10.., 30.., 40..; row 1: column 2 empty, column 3 covered.
function makeGridHitTest(overrides: Map<string, HitResult> = new Map()): HitTest {
  return (x, y) => {
    const column = Math.floor(x / CELL);
    const row = Math.floor(y / CELL);
    if (x < 0 || y < 0 || column >= COLUMNS || row >= ROWS) {
      return null;
    }
    const override = overrides.get(`${row},${column}`);
    if (override) {
      return override;
    }
    if (row === 1 && column === 2) {
      return { row, column, partId: null, covered: false };
    }
    if (row === 1 && column === 3) {
      return { row, column, partId: 23, covered: true };
    }
    return { row, column, partId: row * 10 + column + 10, covered: false };
  };
}

function pointer(
  type: PointerInput["type"],
  pointerId: number,
  x: number,
  y: number,
  time: number,
): PointerInput {
  return { type, pointerId, x, y, time };
}

function feedAll(recogniser: GestureRecogniser, inputs: PointerInput[]): GestureOutput[] {
  return inputs.flatMap((input) => recogniser.feed(input));
}

describe("GestureRecogniser taps", () => {
  it("rotates the touched part on a tap", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    const outputs = feedAll(recogniser, [
      pointer("down", 1, 75, 25, 0),
      pointer("up", 1, 75, 25, 80),
    ]);
    expect(outputs).toEqual([{ kind: "rotate", partId: 11, row: 0, column: 1 }]);
  });

  it("still taps when the pointer drifts less than the slop", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    const outputs = feedAll(recogniser, [
      pointer("down", 1, 75, 25, 0),
      pointer("move", 1, 75 + TAP_SLOP_PX - 1, 25, 50),
      pointer("up", 1, 75 + TAP_SLOP_PX - 1, 25, 100),
    ]);
    expect(outputs).toEqual([{ kind: "rotate", partId: 11, row: 0, column: 1 }]);
  });

  it("taps just before the hold delay", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    const outputs = feedAll(recogniser, [
      pointer("down", 1, 75, 25, 0),
      pointer("up", 1, 75, 25, HOLD_DELAY_MS - 1),
    ]);
    expect(outputs).toEqual([{ kind: "rotate", partId: 11, row: 0, column: 1 }]);
  });

  it("taps a part in the fourth row", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    const outputs = feedAll(recogniser, [
      pointer("down", 1, 275, 175, 0),
      pointer("up", 1, 275, 175, 60),
    ]);
    expect(outputs).toEqual([{ kind: "rotate", partId: 45, row: 3, column: 5 }]);
  });

  it("does nothing on a tap on an empty cell", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    const outputs = feedAll(recogniser, [
      pointer("down", 1, 125, 75, 0),
      pointer("up", 1, 125, 75, 80),
    ]);
    expect(outputs).toEqual([]);
  });

  it("shakes on a tap on a covered cell", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    const outputs = feedAll(recogniser, [
      pointer("down", 1, 175, 75, 0),
      pointer("up", 1, 175, 75, 80),
    ]);
    expect(outputs).toEqual([{ kind: "shake", row: 1, column: 3 }]);
  });

  it("does not tap on down or move alone", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    expect(recogniser.feed(pointer("down", 1, 75, 25, 0))).toEqual([]);
    expect(recogniser.feed(pointer("move", 1, 78, 25, 20))).toEqual([]);
  });

  it("locks the target part at touch-down", () => {
    const overrides = new Map<string, HitResult>();
    const recogniser = new GestureRecogniser(makeGridHitTest(overrides));
    recogniser.feed(pointer("down", 1, 75, 25, 0));
    overrides.set("0,1", { row: 0, column: 1, partId: 99, covered: false });
    const outputs = recogniser.feed(pointer("up", 1, 75, 25, 50));
    expect(outputs).toEqual([{ kind: "rotate", partId: 11, row: 0, column: 1 }]);
  });

  it("does not rotate on a long press: it holds the belt instead", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    recogniser.feed(pointer("down", 1, 75, 25, 0));
    expect(recogniser.tick(HOLD_DELAY_MS)).toEqual([{ kind: "holdStart", belt: 0 }]);
    expect(recogniser.feed(pointer("up", 1, 75, 25, HOLD_DELAY_MS + 100))).toEqual([
      { kind: "holdEnd", belt: 0 },
    ]);
  });

  it("does not rotate when the up event itself arrives at the hold delay", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    recogniser.feed(pointer("down", 1, 75, 25, 0));
    const outputs = recogniser.feed(pointer("up", 1, 75, 25, HOLD_DELAY_MS));
    expect(outputs).toEqual([
      { kind: "holdStart", belt: 0 },
      { kind: "holdEnd", belt: 0 },
    ]);
  });

  it("does nothing at all for a drag past the slop", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    const outputs = feedAll(recogniser, [
      pointer("down", 1, 75, 25, 0),
      pointer("move", 1, 75 + TAP_SLOP_PX, 25, 50),
      pointer("up", 1, 75 + TAP_SLOP_PX, 25, 100),
    ]);
    expect(outputs).toEqual([]);
    expect(recogniser.tick(1000)).toEqual([]);
  });

  it("does nothing for a drag that comes back to where it started", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    const outputs = feedAll(recogniser, [
      pointer("down", 1, 75, 25, 0),
      pointer("move", 1, 75, 25 + 40, 30),
      pointer("move", 1, 75, 25, 60),
      pointer("up", 1, 75, 25, 90),
    ]);
    expect(outputs).toEqual([]);
  });

  it("does not rotate on a cancel", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    const outputs = feedAll(recogniser, [
      pointer("down", 1, 75, 25, 0),
      pointer("cancel", 1, 75, 25, 50),
    ]);
    expect(outputs).toEqual([]);
  });

  it("emits one rotate per tap", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    const outputs = feedAll(recogniser, [
      pointer("down", 1, 75, 25, 0),
      pointer("up", 1, 75, 25, 40),
      pointer("down", 1, 75, 25, 100),
      pointer("up", 1, 75, 25, 140),
    ]);
    expect(outputs).toEqual([
      { kind: "rotate", partId: 11, row: 0, column: 1 },
      { kind: "rotate", partId: 11, row: 0, column: 1 },
    ]);
  });
});

describe("GestureRecogniser holds", () => {
  it("starts a hold after the delay and ends it on up", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    recogniser.feed(pointer("down", 1, 75, 75, 0));
    expect(recogniser.tick(HOLD_DELAY_MS - 1)).toEqual([]);
    expect(recogniser.tick(HOLD_DELAY_MS)).toEqual([{ kind: "holdStart", belt: 1 }]);
    expect(recogniser.tick(HOLD_DELAY_MS + 100)).toEqual([]);
    expect(recogniser.feed(pointer("up", 1, 75, 75, 500))).toEqual([{ kind: "holdEnd", belt: 1 }]);
  });

  it("starts a hold on an empty cell", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    recogniser.feed(pointer("down", 1, 125, 75, 0));
    expect(recogniser.tick(HOLD_DELAY_MS)).toEqual([{ kind: "holdStart", belt: 1 }]);
  });

  it("does not rotate when moving far during a hold", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    recogniser.feed(pointer("down", 1, 75, 75, 0));
    recogniser.tick(HOLD_DELAY_MS);
    expect(recogniser.feed(pointer("move", 1, 75 + 100, 75, 400))).toEqual([]);
    expect(recogniser.feed(pointer("up", 1, 175, 75, 500))).toEqual([{ kind: "holdEnd", belt: 1 }]);
  });

  it("starts the hold when a move event arrives after the delay", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    recogniser.feed(pointer("down", 1, 75, 75, 0));
    const outputs = recogniser.feed(pointer("move", 1, 80, 75, HOLD_DELAY_MS + 10));
    expect(outputs).toEqual([{ kind: "holdStart", belt: 1 }]);
  });

  it("starts the hold when an up event arrives after the delay", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    recogniser.feed(pointer("down", 1, 75, 75, 0));
    const outputs = recogniser.feed(pointer("up", 1, 75, 75, HOLD_DELAY_MS + 10));
    expect(outputs).toEqual([
      { kind: "holdStart", belt: 1 },
      { kind: "holdEnd", belt: 1 },
    ]);
  });

  it("does not hold when the pointer moved before the delay", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    recogniser.feed(pointer("down", 1, 75, 25, 0));
    recogniser.feed(pointer("move", 1, 75 + 30, 25, 100));
    expect(recogniser.tick(HOLD_DELAY_MS + 100)).toEqual([]);
    expect(recogniser.feed(pointer("up", 1, 105, 25, 600))).toEqual([]);
  });

  it("ends the hold on cancel", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    recogniser.feed(pointer("down", 1, 75, 125, 0));
    recogniser.tick(HOLD_DELAY_MS);
    expect(recogniser.feed(pointer("cancel", 1, 75, 125, 400))).toEqual([
      { kind: "holdEnd", belt: 2 },
    ]);
  });

  it("emits nothing for a cancel while pending", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    recogniser.feed(pointer("down", 1, 75, 25, 0));
    expect(recogniser.feed(pointer("cancel", 1, 75, 25, 50))).toEqual([]);
    expect(recogniser.tick(1000)).toEqual([]);
  });
});

describe("GestureRecogniser edge cases", () => {
  it("ignores a touch outside the board for its whole life", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    const outputs = feedAll(recogniser, [
      pointer("down", 1, 400, 25, 0),
      pointer("move", 1, 100, 25, 50),
      pointer("up", 1, 100, 25, 600),
    ]);
    expect(outputs).toEqual([]);
    expect(recogniser.tick(1000)).toEqual([]);
  });

  it("ignores unknown pointer ids", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    expect(recogniser.feed(pointer("move", 9, 10, 10, 0))).toEqual([]);
    expect(recogniser.feed(pointer("up", 9, 10, 10, 10))).toEqual([]);
    expect(recogniser.feed(pointer("cancel", 9, 10, 10, 20))).toEqual([]);
  });

  it("lets a second finger tap while the first holds a belt", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    recogniser.feed(pointer("down", 1, 75, 75, 0));
    expect(recogniser.tick(HOLD_DELAY_MS)).toEqual([{ kind: "holdStart", belt: 1 }]);
    recogniser.feed(pointer("down", 2, 25, 25, 350));
    const tap = recogniser.feed(pointer("up", 2, 25, 25, 380));
    expect(tap).toEqual([{ kind: "rotate", partId: 10, row: 0, column: 0 }]);
    expect(recogniser.feed(pointer("up", 1, 75, 75, 400))).toEqual([{ kind: "holdEnd", belt: 1 }]);
  });

  it("starts and ends a shared belt hold once", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    recogniser.feed(pointer("down", 1, 75, 75, 0));
    recogniser.feed(pointer("down", 2, 275, 75, 10));
    const starts = recogniser.tick(HOLD_DELAY_MS + 20);
    expect(starts).toEqual([{ kind: "holdStart", belt: 1 }]);
    expect(recogniser.feed(pointer("up", 1, 75, 75, 500))).toEqual([]);
    expect(recogniser.feed(pointer("up", 2, 275, 75, 600))).toEqual([{ kind: "holdEnd", belt: 1 }]);
  });

  it("ends every held belt on cancelAll and forgets pointers", () => {
    const recogniser = new GestureRecogniser(makeGridHitTest());
    recogniser.feed(pointer("down", 1, 75, 25, 0));
    recogniser.feed(pointer("down", 2, 75, 125, 0));
    recogniser.tick(HOLD_DELAY_MS);
    const outputs = recogniser.cancelAll();
    expect(outputs).toHaveLength(2);
    expect(outputs).toContainEqual({ kind: "holdEnd", belt: 0 });
    expect(outputs).toContainEqual({ kind: "holdEnd", belt: 2 });
    expect(recogniser.feed(pointer("up", 1, 75, 25, 500))).toEqual([]);
    expect(recogniser.cancelAll()).toEqual([]);
  });
});
