// Dev and test tools, bundled only in the dev server and the e2e build (__TEST_HOOKS__):
// - window.__xhema: start a level or Endless with a seed, inject taps, run ticks, read state;
// - ?dev=1: a frame-time overlay (average and worst of the last 120 frames) and the event log tail;
// - ?sprites=1 (&grey=1): the tile sprite sheet, in colour or greyscale.

import { findHint } from "../core/boosters";
import type { TimedEvent, TurnTarget } from "../core/events";
import { queueCommand } from "../core/sim";
import { drawSpriteSheet } from "../render/board";
import { cellOrigin } from "../render/layout";
import { createTileCache } from "../render/tiles";
import type { App } from "../ui/app";

const FRAME_WINDOW = 120;
const EVENT_TAIL = 8;

export interface XhemaHooks {
  levelIds: string[];
  state(): {
    screen: string;
    levelIndex: number | null;
    status: string | null;
    score: number;
    tick: number;
    paused: boolean;
    unlocked: number;
  };
  startLevel(index: number, seed: number): void;
  startEndless(seed: number): void;
  /** One tap: a quarter turn clockwise. */
  rotate(row: number, column: number): void;
  hint(): TurnTarget | null;
  runTicks(count: number): number;
  /** Screen centre of a part (CSS pixels), where it is drawn right now. */
  partCentre(row: number, column: number): { x: number; y: number } | null;
  events(): string[];
  clearSave(): void;
}

declare global {
  interface Window {
    __xhema?: XhemaHooks;
  }
}

export function installTestHooks(app: App): void {
  const log: string[] = [];
  app.eventListener = (events: readonly TimedEvent[]) => {
    for (const event of events) log.push(event.type);
    if (log.length > 500) log.splice(0, log.length - 500);
  };
  window.__xhema = {
    levelIds: app.levels.map((level) => level.id),
    state: () => {
      const screen = app.screen;
      const sim = app.session?.sim;
      return {
        screen: screen.name,
        levelIndex: "index" in screen ? screen.index : null,
        status: sim?.status ?? null,
        score: sim?.score.score ?? 0,
        tick: sim?.tick ?? 0,
        paused: app.session?.isPaused ?? false,
        unlocked: app.save.unlocked,
      };
    },
    startLevel: (index, seed) => {
      app.forcedSeed = seed;
      app.unlockAll();
      app.dispatch({ type: "quit" });
      app.dispatch({ type: "back" });
      app.dispatch({ type: "play" });
      app.dispatch({ type: "pickLevel", index });
    },
    startEndless: (seed) => {
      app.forcedSeed = seed;
      app.dispatch({ type: "quit" });
      app.dispatch({ type: "back" });
      app.dispatch({ type: "endless" });
    },
    rotate: (row, column) => {
      if (app.session) queueCommand(app.session.sim, { kind: "rotate", row, column });
    },
    hint: () => (app.session ? findHint(app.session.sim.board, app.session.sim.fixed) : null),
    runTicks: (count) => app.session?.runTicks(count).length ?? 0,
    partCentre: (row, column) => {
      const session = app.session;
      if (!session) return null;
      const layout = session.currentLayout;
      const belt = session.sim.board.belts[row];
      if (!belt) return null;
      const origin = cellOrigin(layout, row, column);
      const shift = belt.direction * belt.accumulator * layout.tile;
      return { x: origin.x + shift + layout.tile / 2, y: origin.y + layout.tile / 2 };
    },
    events: () => [...log],
    clearSave: () => {
      try {
        window.localStorage.removeItem("xhema.save");
      } catch {
        // Private mode: nothing stored anyway.
      }
    },
  };
}

const SHEET_COLUMNS = 16;
const SHEET_ROWS = 7;

/**
 * ?sprites=1: every tile look on one sheet (rows = the 6 types by edge mask, then the specials);
 * add &grey=1 to check that the emblems keep the types apart without colour.
 */
export function installSpriteSheetPage(): void {
  const params = new URLSearchParams(window.location.search);
  if (!params.has("sprites")) return;
  const tile = Math.floor(Math.min(window.innerWidth / SHEET_COLUMNS, 64));
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = document.createElement("canvas");
  canvas.width = tile * SHEET_COLUMNS * pixelRatio;
  canvas.height = tile * SHEET_ROWS * pixelRatio;
  canvas.style.cssText =
    `position:fixed;top:0;left:0;z-index:60;width:${tile * SHEET_COLUMNS}px;` +
    `height:${tile * SHEET_ROWS}px;background:#cfe9f8;` +
    (params.has("grey") ? "filter:grayscale(1);" : "");
  canvas.setAttribute("aria-label", "Tile sprite sheet");
  document.body.appendChild(canvas);
  const context = canvas.getContext("2d");
  if (!context) return;
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  drawSpriteSheet(context, createTileCache(), tile, pixelRatio);
}

/** ?dev=1: frame-time and event overlay in the top-right corner. */
export function installDevOverlay(app: App): void {
  if (!new URLSearchParams(window.location.search).has("dev")) return;
  const panel = document.createElement("pre");
  panel.style.cssText =
    "position:fixed;top:4px;right:4px;z-index:50;margin:0;padding:6px 8px;font:11px/1.35 monospace;" +
    "color:#e8f7ff;background:rgba(5,30,45,0.78);border-radius:8px;pointer-events:none;max-width:46vw;";
  document.body.appendChild(panel);
  const frames = new Float64Array(FRAME_WINDOW);
  let frameIndex = 0;
  const tail: string[] = [];
  const previous = app.eventListener;
  app.eventListener = (events) => {
    previous?.(events);
    for (const event of events) {
      if (event.type === "step" || event.type === "spawn") continue;
      tail.push(`${event.tick} ${event.type}`);
    }
    tail.splice(0, Math.max(0, tail.length - EVENT_TAIL));
  };
  app.onSessionStart = (session) => {
    let lastPaint = 0;
    session.addFrameListener((deltaMs, now) => {
      frames[frameIndex++ % FRAME_WINDOW] = deltaMs;
      if (now - lastPaint < 250) return;
      lastPaint = now;
      const count = Math.min(frameIndex, FRAME_WINDOW);
      let sum = 0;
      let worst = 0;
      for (let index = 0; index < count; index++) {
        sum += frames[index]!;
        worst = Math.max(worst, frames[index]!);
      }
      const average = count > 0 ? sum / count : 0;
      panel.textContent = `frame avg ${average.toFixed(1)} ms  worst ${worst.toFixed(1)} ms\ntick ${session.sim.tick}  score ${session.sim.score.score}\n${tail.join("\n")}`;
    });
  };
}
