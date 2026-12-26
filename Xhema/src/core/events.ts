// Commands into the simulation and events out of it (SPEC 4). Rendering, audio and haptics
// only read events; input only writes commands.

import type { Direction } from "./belt";
import type { Piece } from "./fixedLayer";
import type { BoosterKind } from "./level";
import type { Cell } from "./links";
import type { Part } from "./part";

/** A cell to tap and how many clockwise turns it needs (1-3). */
export interface TurnTarget {
  row: number;
  column: number;
  turns: number;
}

export type BoosterCommand =
  | { kind: "booster"; booster: "hint" | "slow" | "undo" }
  | { kind: "booster"; booster: "freeze"; belt: number }
  | { kind: "booster"; booster: "wildcard"; row: number; column: number }
  | { kind: "booster"; booster: "megaRotate"; column: number };

export type Command =
  | { kind: "rotate"; row: number; column: number }
  | { kind: "holdStart"; belt: number }
  | { kind: "holdEnd"; belt: number }
  | BoosterCommand;

export type FailReason = "time" | "layerFull" | "shields";

export type SimEvent =
  | { type: "step"; belt: number; direction: Direction }
  | { type: "portal"; from: number; to: number; column: number }
  | { type: "spawn"; row: number; column: number; part: Part }
  | { type: "rotate"; row: number; column: number; part: Part }
  | { type: "rotateRejected"; row: number; column: number }
  | { type: "hold"; belt: number; holding: boolean }
  | { type: "holdRejected"; belt: number }
  | { type: "combo"; groupType: number; cells: Cell[]; points: number; multiplier: number }
  | { type: "raise"; piece: Piece }
  | {
      type: "chain";
      pieceId: number;
      pieceCells: Cell[];
      beltCells: Cell[];
      points: number;
      chainMultiplier: number;
    }
  /** Extra belt cells cleared by bombs and next to clears (blockers). */
  | { type: "clear"; cells: Cell[] }
  | { type: "bigClear"; cells: number; points: number; shieldsLeft: number }
  | { type: "reverseWarn"; belt: number }
  | { type: "reverse"; belt: number; direction: Direction }
  | { type: "booster"; booster: BoosterKind }
  | { type: "boosterRejected"; booster: BoosterKind }
  | { type: "hint"; target: TurnTarget | null }
  | { type: "typesGrew"; types: number }
  | { type: "win"; score: number; stars: 1 | 2 | 3 }
  | { type: "fail"; reason: FailReason; score: number };

export type TimedEvent = SimEvent & { tick: number };
