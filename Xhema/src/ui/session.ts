// One play session (a level or an Endless run): runs the simulation at its fixed step from the
// frame loop, turns pointer input into commands, feeds events to the effects and the HUD, and
// draws the frame. Pausing (button or the app going to the background) freezes the simulation.

import { COLUMNS, findPartCell, isActive, type Board } from "../core/board";
import type { TimedEvent } from "../core/events";
import type { LevelData } from "../core/level";
import {
  TICK_SECONDS,
  createSim,
  queueCommand,
  stepSim,
  type Sim,
  type SimOptions,
} from "../core/sim";
import { GestureRecogniser, type GestureOutput, type HitResult } from "../input/gestures";
import { readSafeArea } from "../platform/safeArea";
import { drawBackground, drawBoard } from "../render/board";
import { Effects } from "../render/fx";
import { cellAt, computeLayout, type Layout } from "../render/layout";
import { FrameLoop, fitCanvas } from "../render/renderer";
import { createTileCache } from "../render/tiles";
import { Hud } from "./hud";
import { showPause } from "./pause";

const TICK_MS = TICK_SECONDS * 1000;
/** At most this many simulation ticks per frame, so a slow frame cannot snowball. */
const MAX_TICKS_PER_FRAME = 6;
/** Time for the last effects to play before the results appear. */
const END_DELAY_MS = 900;

export interface SessionResult {
  won: boolean;
  stars: 0 | 1 | 2 | 3;
  score: number;
  reason: "time" | "layerFull" | "shields" | null;
  seconds: number;
}

export interface SessionCallbacks {
  onEnd: (result: SessionResult) => void;
  onRestart: () => void;
  onQuit: () => void;
  /** Every event, for the dev overlay and test hooks. */
  onEvents?: (events: readonly TimedEvent[]) => void;
}

export class GameSession {
  sim: Sim;
  readonly effects = new Effects();
  private readonly sprites = createTileCache();
  private readonly hud: Hud;
  private readonly gestures: GestureRecogniser;
  private readonly loop: FrameLoop;
  private readonly context: CanvasRenderingContext2D;
  private layout: Layout;
  private pixelRatio = 1;
  private tickBacklog = 0;
  private paused = false;
  private pauseOverlay: HTMLDivElement | null = null;
  private endTimer: ReturnType<typeof setTimeout> | null = null;
  private result: SessionResult | null = null;
  private frameListeners: Array<(deltaMs: number, now: number) => void> = [];

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly uiRoot: HTMLElement,
    level: LevelData,
    private readonly options: SimOptions,
    private readonly callbacks: SessionCallbacks,
  ) {
    const context = canvas.getContext("2d");
    if (!context) throw new Error("2D canvas is not available");
    this.context = context;
    this.sim = createSim(level, options);
    this.layout = this.measure();
    this.hud = new Hud(uiRoot, () => this.pause());
    this.hud.setGoals(this.sim.level.goals, options.endless !== undefined);
    this.hud.setTutorial(this.sim.level.tutorial);
    this.hud.place(this.layout.hud);
    this.gestures = new GestureRecogniser((x, y) => this.hitTest(x, y));
    this.loop = new FrameLoop((delta, now) => this.frame(delta, now));
    this.attachInput();
    this.loop.start();
  }

  /** Extra per-frame work (dev overlay). */
  addFrameListener(listener: (deltaMs: number, now: number) => void): void {
    this.frameListeners.push(listener);
  }

  private measure(): Layout {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.pixelRatio = fitCanvas(this.canvas, width, height);
    return computeLayout(width, height, readSafeArea());
  }

  private readonly onResize = (): void => {
    this.layout = this.measure();
    this.hud.place(this.layout.hud);
  };

  /** The part under a point where it is drawn now (belts are mid-step between cells). */
  private hitTest(x: number, y: number): HitResult | null {
    const cell = cellAt(this.layout, x, y);
    if (!cell) return null;
    const belt = this.sim.board.belts[cell.row];
    if (!belt) return null;
    const shift = belt.direction * belt.accumulator * this.layout.tile;
    const local = x - this.layout.board.x - shift;
    const column = ((Math.floor(local / this.layout.tile) % COLUMNS) + COLUMNS) % COLUMNS;
    const part = belt.slots[column] ?? null;
    return {
      row: cell.row,
      column,
      partId: part?.id ?? null,
      covered: !isActive(this.sim.board, cell.row, column),
    };
  }

  private applyGestures(outputs: readonly GestureOutput[]): void {
    for (const output of outputs) {
      if (output.kind === "rotate") this.queueRotate(this.sim.board, output.partId);
      // A covered cell: the sim refuses the turn, and the refusal shakes the tile.
      else if (output.kind === "shake")
        queueCommand(this.sim, { kind: "rotate", row: output.row, column: output.column });
      else queueCommand(this.sim, { kind: output.kind, belt: output.belt });
    }
  }

  /** Turns the touched part wherever its belt has carried it since touch-down. */
  private queueRotate(board: Board, partId: number): void {
    const cell = findPartCell(board, partId);
    if (cell) queueCommand(this.sim, { kind: "rotate", row: cell.row, column: cell.column });
  }

  private readonly onPointer = (event: PointerEvent): void => {
    if (this.paused || this.result) return;
    const type =
      event.type === "pointerdown"
        ? "down"
        : event.type === "pointermove"
          ? "move"
          : event.type === "pointerup"
            ? "up"
            : "cancel";
    if (type === "down") this.canvas.setPointerCapture?.(event.pointerId);
    this.applyGestures(
      this.gestures.feed({
        type,
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        time: performance.now(),
      }),
    );
  };

  private readonly onHidden = (): void => {
    if (document.hidden) this.pause();
  };

  private attachInput(): void {
    for (const type of ["pointerdown", "pointermove", "pointerup", "pointercancel"]) {
      this.canvas.addEventListener(type, this.onPointer as EventListener);
    }
    window.addEventListener("resize", this.onResize);
    document.addEventListener("visibilitychange", this.onHidden);
  }

  private detachInput(): void {
    for (const type of ["pointerdown", "pointermove", "pointerup", "pointercancel"]) {
      this.canvas.removeEventListener(type, this.onPointer as EventListener);
    }
    window.removeEventListener("resize", this.onResize);
    document.removeEventListener("visibilitychange", this.onHidden);
  }

  pause(): void {
    if (this.paused || this.result) return;
    this.paused = true;
    this.applyGestures(this.gestures.cancelAll());
    this.pauseOverlay = showPause(this.uiRoot, {
      onResume: () => this.resume(),
      onRestart: () => this.callbacks.onRestart(),
      onQuit: () => this.callbacks.onQuit(),
    });
  }

  resume(): void {
    this.paused = false;
    this.tickBacklog = 0;
    this.pauseOverlay?.remove();
    this.pauseOverlay = null;
  }

  get isPaused(): boolean {
    return this.paused;
  }

  /** Runs whole ticks right now (test hooks and the level checker's browser twin). */
  runTicks(count: number): TimedEvent[] {
    const events: TimedEvent[] = [];
    for (let index = 0; index < count && this.sim.status === "playing"; index++)
      events.push(...stepSim(this.sim));
    this.afterTicks(events, performance.now());
    return events;
  }

  private afterTicks(events: TimedEvent[], now: number): void {
    if (events.length === 0) return;
    this.effects.handle(events, this.sim, now);
    this.callbacks.onEvents?.(events);
    for (const event of events)
      if (event.type === "win" || event.type === "fail") this.finish(event);
  }

  private finish(event: Extract<TimedEvent, { type: "win" | "fail" }>): void {
    if (this.result) return;
    this.result = {
      won: event.type === "win",
      stars: event.type === "win" ? event.stars : 0,
      score: event.score,
      reason: event.type === "fail" ? event.reason : null,
      seconds: this.sim.elapsed,
    };
    this.applyGestures(this.gestures.cancelAll());
    const result = this.result;
    this.endTimer = setTimeout(() => this.callbacks.onEnd(result), END_DELAY_MS);
  }

  private frame(deltaMs: number, now: number): void {
    if (!this.paused) {
      this.applyGestures(this.gestures.tick(performance.now()));
      this.tickBacklog += deltaMs;
      const events: TimedEvent[] = [];
      let ticks = 0;
      while (
        this.tickBacklog >= TICK_MS &&
        ticks < MAX_TICKS_PER_FRAME &&
        this.sim.status === "playing"
      ) {
        events.push(...stepSim(this.sim));
        this.tickBacklog -= TICK_MS;
        ticks++;
      }
      if (ticks === MAX_TICKS_PER_FRAME) this.tickBacklog = 0;
      this.afterTicks(events, now);
    }
    this.effects.update(now);
    this.hud.update(this.sim);
    this.draw(now);
    for (const listener of this.frameListeners) listener(deltaMs, now);
  }

  private draw(now: number): void {
    const context = this.context;
    context.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
    drawBackground(context, window.innerWidth, window.innerHeight);
    drawBoard(context, this.sim, this.layout, this.sprites, {
      pixelRatio: this.pixelRatio,
      now,
      partLook: (id) => this.effects.partLook(id, now),
      pieceLook: (id) => this.effects.pieceLook(id, now),
    });
    this.effects.draw(context, this.layout, now);
  }

  get currentLayout(): Layout {
    return this.layout;
  }

  destroy(): void {
    this.loop.destroy();
    this.detachInput();
    if (this.endTimer) clearTimeout(this.endTimer);
    this.hud.destroy();
    this.pauseOverlay?.remove();
    this.effects.clear();
  }
}
