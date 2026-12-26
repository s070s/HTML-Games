// Visual effects driven by simulation events (logic is instant, visuals follow): quarter-turn spin,
// raise pop-in, chain and big-clear pops, sparkles on cleared cells, a shake for refused turns
// and floating score numbers. Everything lives in a preallocated tween pool, and particles are
// computed from tween progress, so no objects are created per frame.

import { partAt } from "../core/board";
import type { TimedEvent } from "../core/events";
import type { Piece } from "../core/fixedLayer";
import type { Cell } from "../core/links";
import type { Sim } from "../core/sim";
import type { PartLook } from "./board";
import { drawPiece } from "./board";
import type { Layout } from "./layout";
import { EASINGS, TweenPool } from "./tweens";

export const TURN_MS = 120;
export const RAISE_MS = 250;
export const POP_MS = 320;
export const SPARKLE_MS = 420;
export const SHAKE_MS = 80;
export const FLOAT_MS = 900;
const TWEEN_CAPACITY = 128;
const SPARKS_PER_CELL = 6;

export class Effects {
  reducedMotion = false;
  private readonly tweens = new TweenPool(TWEEN_CAPACITY);
  /** Raised pieces seen so far, so a chain can show the piece popping after the sim removed it. */
  private readonly knownPieces = new Map<number, Piece>();
  private readonly ghosts = new Map<string, Piece>();
  private readonly look: PartLook = { scaleX: 1, scaleY: 1, offsetX: 0, angle: 0, alpha: 1 };

  handle(events: readonly TimedEvent[], sim: Sim, now: number): void {
    for (const event of events) this.handleOne(event, sim, now);
  }

  private handleOne(event: TimedEvent, sim: Sim, now: number): void {
    switch (event.type) {
      case "rotate":
        this.tweens.start(`turn:${event.part.id}`, "turn", now, TURN_MS);
        return;
      case "rotateRejected": {
        const part = partAt(sim.board, event.row, event.column);
        if (part) this.tweens.start(`shake:${part.id}`, "shake", now, SHAKE_MS);
        return;
      }
      case "raise":
        this.knownPieces.set(event.piece.id, event.piece);
        this.tweens.start(`raise:${event.piece.id}`, "raise", now, RAISE_MS);
        return;
      case "combo":
        this.floatText(
          event.cells,
          `+${event.points}${event.multiplier > 1 ? ` x${event.multiplier}` : ""}`,
          now,
        );
        return;
      case "chain":
        this.popPiece(event.pieceId, now);
        this.sparkle(event.beltCells, now);
        this.floatText(
          [...event.pieceCells, ...event.beltCells],
          `+${event.points} x${event.chainMultiplier}`,
          now,
        );
        return;
      case "clear":
        this.sparkle(event.cells, now);
        return;
      case "bigClear":
        for (const id of [...this.knownPieces.keys()]) this.popPiece(id, now);
        return;
      default:
        return;
    }
  }

  private popPiece(pieceId: number, now: number): void {
    const piece = this.knownPieces.get(pieceId);
    if (!piece) return;
    this.knownPieces.delete(pieceId);
    const key = `pop:${pieceId}`;
    this.ghosts.set(key, piece);
    this.tweens.start(key, "pop", now, POP_MS);
  }

  private sparkle(cells: readonly Cell[], now: number): void {
    for (const cell of cells) {
      this.tweens.start(`sparkle:${cell.row}:${cell.column}`, "sparkle", now, SPARKLE_MS, [
        cell.row,
        cell.column,
      ]);
    }
  }

  private floatText(cells: readonly Cell[], text: string, now: number): void {
    if (cells.length === 0) return;
    let rowSum = 0;
    let columnSum = 0;
    for (const cell of cells) {
      rowSum += cell.row;
      columnSum += cell.column;
    }
    const key = `float:${now}:${text}`;
    this.tweens.start(
      key,
      "float",
      now,
      FLOAT_MS,
      [rowSum / cells.length, columnSum / cells.length],
      text,
    );
  }

  /** Per-frame upkeep: retire finished tweens and forget ghosts whose pop has ended. */
  update(now: number): void {
    this.tweens.update(now);
    for (const key of this.ghosts.keys()) if (!this.tweens.get(key)) this.ghosts.delete(key);
  }

  /** Spin for a turn, sideways nudge for a refused turn; null when the part is at rest. */
  partLook(partId: number, now: number): PartLook | null {
    const turn = this.tweens.get(`turn:${partId}`);
    const shake = this.tweens.get(`shake:${partId}`);
    if (!turn && !shake) return null;
    const look = this.look;
    look.scaleX = 1;
    look.scaleY = 1;
    look.offsetX = 0;
    look.angle = 0;
    look.alpha = 1;
    if (turn) {
      // The part already has its new pipes: draw it a quarter turn back and spin it into place.
      const progress = this.tweens.progress(turn, now);
      if (this.reducedMotion) look.alpha = 0.6 + 0.4 * progress;
      else look.angle = (-Math.PI / 2) * (1 - EASINGS.easeOutCubic(progress));
    }
    if (shake && !this.reducedMotion) {
      const progress = this.tweens.progress(shake, now);
      look.offsetX = Math.sin(progress * Math.PI * 4) * 4 * (1 - progress);
    }
    return look;
  }

  pieceLook(pieceId: number, now: number): { scale: number; alpha: number } | null {
    const raise = this.tweens.get(`raise:${pieceId}`);
    if (!raise) return null;
    const progress = this.tweens.progress(raise, now);
    if (this.reducedMotion) return { scale: 1, alpha: progress };
    return { scale: 0.85 + 0.15 * EASINGS.easeOutBack(progress), alpha: Math.min(1, progress * 2) };
  }

  /** Effects drawn over the board: popping ghosts, sparkles and floating numbers. */
  draw(context: CanvasRenderingContext2D, layout: Layout, now: number): void {
    for (const [key, piece] of this.ghosts) {
      const tween = this.tweens.get(key);
      if (!tween) continue;
      const progress = this.tweens.progress(tween, now);
      const scale = this.reducedMotion ? 1 : 1 + 0.25 * EASINGS.easeOutCubic(progress);
      drawPiece(context, layout, piece, scale, 1 - progress);
    }
    this.tweens.forEachActive(
      "sparkle",
      (tween, progress) => this.drawSparkle(context, layout, tween.data, progress),
      now,
    );
    this.tweens.forEachActive(
      "float",
      (tween, progress) => this.drawFloat(context, layout, tween.data, tween.text, progress),
      now,
    );
  }

  private cellCentre(layout: Layout, row: number, column: number): { x: number; y: number } {
    const pitch = layout.tile + layout.beltGap;
    return {
      x: layout.board.x + (column + 0.5) * layout.tile,
      y: layout.board.y + row * pitch + layout.tile / 2,
    };
  }

  private drawSparkle(
    context: CanvasRenderingContext2D,
    layout: Layout,
    data: number[],
    progress: number,
  ): void {
    const centre = this.cellCentre(layout, data[0] ?? 0, data[1] ?? 0);
    const travel = this.reducedMotion ? 0 : layout.tile * 0.55 * EASINGS.easeOutCubic(progress);
    context.fillStyle = `rgba(255, 255, 255, ${1 - progress})`;
    for (let spark = 0; spark < SPARKS_PER_CELL; spark++) {
      const angle = (spark / SPARKS_PER_CELL) * Math.PI * 2 + progress;
      context.beginPath();
      context.arc(
        centre.x + Math.cos(angle) * travel,
        centre.y + Math.sin(angle) * travel,
        layout.tile * 0.07 * (1 - progress * 0.6),
        0,
        Math.PI * 2,
      );
      context.fill();
    }
  }

  private drawFloat(
    context: CanvasRenderingContext2D,
    layout: Layout,
    data: number[],
    text: string,
    progress: number,
  ): void {
    const centre = this.cellCentre(layout, data[0] ?? 0, data[1] ?? 0);
    const rise = this.reducedMotion ? 0 : layout.tile * 0.9 * EASINGS.easeOutCubic(progress);
    const alpha = progress < 0.7 ? 1 : 1 - (progress - 0.7) / 0.3;
    context.save();
    context.globalAlpha = alpha;
    context.font = `800 ${Math.round(layout.tile * 0.42)}px system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.lineWidth = 4;
    context.strokeStyle = "rgba(13, 53, 80, 0.85)";
    context.strokeText(text, centre.x, centre.y - rise);
    context.fillStyle = "#ffffff";
    context.fillText(text, centre.x, centre.y - rise);
    context.restore();
  }

  clear(): void {
    this.tweens.clear();
    this.knownPieces.clear();
    this.ghosts.clear();
  }
}
