// Undo snapshots (SPEC 2.10): everything the board needs to go back to how it was just before
// the last combination - belts, refills, covers, the fixed layer, spawn and reversal RNG state,
// reversal timers, score windows and goal progress. The level timer is never restored, and
// score is restored too so an undo cannot farm points (SPEC 6).

import { cloneBoard, type Board } from "./board";
import { cloneFixedLayer, type FixedLayer } from "./fixedLayer";
import type { GoalProgress } from "./level";
import { cloneReversals, type ReversalState } from "./reversal";
import { createRng } from "./rng";
import type { ScoreState } from "./scoring";

export interface SnapshotSource {
  board: Board;
  fixed: FixedLayer;
  reversals: ReversalState;
  score: ScoreState;
  goals: GoalProgress;
}

export type Snapshot = SnapshotSource;

export function takeSnapshot(source: SnapshotSource): Snapshot {
  return {
    board: cloneBoard(source.board),
    fixed: cloneFixedLayer(source.fixed),
    reversals: cloneReversals(source.reversals, createRng(0)),
    score: { ...source.score },
    goals: { combos: [...source.goals.combos] },
  };
}

/** Puts a snapshot back into the target; the snapshot is copied so it can be reused. */
export function restoreSnapshot(target: SnapshotSource, snapshot: Snapshot): void {
  const copy = takeSnapshot(snapshot);
  target.board = copy.board;
  target.fixed = copy.fixed;
  target.reversals = copy.reversals;
  target.score = copy.score;
  target.goals = copy.goals;
}
