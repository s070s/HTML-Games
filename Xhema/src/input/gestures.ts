// Pure gesture recogniser: turns pointer events into turns (taps), shakes and belt holds.
// No DOM use; a later step feeds it plain pointer objects. A tap turns the touched part a quarter
// turn clockwise; a press that stays put becomes a belt hold; a drag does nothing.

/** A pointer that moves this far is a drag, not a tap. */
export const TAP_SLOP_PX = 24;
export const HOLD_DELAY_MS = 300;

/** What lies under a screen point at the moment of the call. */
export interface HitResult {
  row: number;
  column: number;
  partId: number | null;
  covered: boolean;
}

export type HitTest = (x: number, y: number) => HitResult | null; // null = outside the board

export interface PointerInput {
  type: "down" | "move" | "up" | "cancel";
  pointerId: number;
  x: number;
  y: number;
  time: number;
}

export type GestureOutput =
  | { kind: "rotate"; partId: number; row: number; column: number }
  | { kind: "shake"; row: number; column: number }
  | { kind: "holdStart"; belt: number }
  | { kind: "holdEnd"; belt: number };

type Phase = "pending" | "holding" | "done";

interface TrackedPointer {
  startX: number;
  startY: number;
  startTime: number;
  target: HitResult; // locked at touch-down
  phase: Phase;
}

export class GestureRecogniser {
  private readonly pointers = new Map<number, TrackedPointer>();
  // Number of holding pointers per belt, so a belt ends only when the last one lifts.
  private readonly holdCounts = new Map<number, number>();

  constructor(private readonly hitTest: HitTest) {}

  feed(input: PointerInput): GestureOutput[] {
    if (input.type === "down") {
      this.handleDown(input);
      return [];
    }
    const pointer = this.pointers.get(input.pointerId);
    if (!pointer) {
      return [];
    }
    const outputs = this.checkHold(pointer, input.time);
    if (input.type === "move") {
      this.handleMove(pointer, input);
    } else {
      if (input.type === "up" && pointer.phase === "pending")
        outputs.push(...this.tapOutput(pointer));
      outputs.push(...this.handleEnd(pointer));
      this.pointers.delete(input.pointerId);
    }
    return outputs;
  }

  /** Called every frame; turns long presses into holds. */
  tick(time: number): GestureOutput[] {
    const outputs: GestureOutput[] = [];
    for (const pointer of this.pointers.values()) {
      outputs.push(...this.checkHold(pointer, time));
    }
    return outputs;
  }

  /** Ends every hold (app goes to background). */
  cancelAll(): GestureOutput[] {
    const outputs: GestureOutput[] = [];
    for (const belt of this.holdCounts.keys()) {
      outputs.push({ kind: "holdEnd", belt });
    }
    this.holdCounts.clear();
    this.pointers.clear();
    return outputs;
  }

  private handleDown(input: PointerInput): void {
    const target = this.hitTest(input.x, input.y);
    if (!target) {
      return; // outside the board: ignored for its whole life
    }
    this.pointers.set(input.pointerId, {
      startX: input.x,
      startY: input.y,
      startTime: input.time,
      target,
      phase: "pending",
    });
  }

  /** A pending pointer that moves past the slop becomes a drag, which does nothing. */
  private handleMove(pointer: TrackedPointer, input: PointerInput): void {
    if (pointer.phase !== "pending") {
      return;
    }
    const distance = Math.hypot(input.x - pointer.startX, input.y - pointer.startY);
    if (distance >= TAP_SLOP_PX) {
      pointer.phase = "done";
    }
  }

  private tapOutput(pointer: TrackedPointer): GestureOutput[] {
    const { row, column, partId, covered } = pointer.target;
    if (partId === null) {
      return [];
    }
    if (covered) {
      return [{ kind: "shake", row, column }];
    }
    return [{ kind: "rotate", partId, row, column }];
  }

  /** A pending pointer that stayed put long enough becomes a hold. */
  private checkHold(pointer: TrackedPointer, time: number): GestureOutput[] {
    if (pointer.phase !== "pending" || time - pointer.startTime < HOLD_DELAY_MS) {
      return [];
    }
    pointer.phase = "holding";
    const belt = pointer.target.row;
    const count = this.holdCounts.get(belt) ?? 0;
    this.holdCounts.set(belt, count + 1);
    return count === 0 ? [{ kind: "holdStart", belt }] : [];
  }

  private handleEnd(pointer: TrackedPointer): GestureOutput[] {
    if (pointer.phase !== "holding") {
      return [];
    }
    const belt = pointer.target.row;
    const remaining = (this.holdCounts.get(belt) ?? 1) - 1;
    if (remaining > 0) {
      this.holdCounts.set(belt, remaining);
      return [];
    }
    this.holdCounts.delete(belt);
    return [{ kind: "holdEnd", belt }];
  }
}
