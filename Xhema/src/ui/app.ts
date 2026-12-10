// The app shell: holds the current screen (see flow.ts), the levels and the save, and builds or
// tears down the DOM screens and the play session when the screen changes.

import type { LevelData } from "../core/level";
import endlessData from "../data/endless.json";
import { endlessLevel, type EndlessRules } from "../core/endless";
import {
  MINI_SAVE_KEY,
  loadSave,
  recordEndless,
  recordLevelResult,
  writeSave,
  type MiniSave,
  type StorageLike,
} from "../meta/miniSave";
import { AudioManager, setSharedAudio } from "../audio";
import { drawBackground } from "../render/board";
import { TITLE, transition, type FlowAction, type PlayResult, type Screen } from "./flow";
import { showLevelList } from "./levelList";
import { showEndlessOver, showError, showLevelResults } from "./results";
import { GameSession, type SessionCallbacks } from "./session";
import { showTitle } from "./title";

export const ENDLESS_RULES = endlessData as unknown as EndlessRules;

/** localStorage can throw on access (private mode); fall back to a memory store. */
export function browserStorage(): StorageLike {
  const memory = new Map<string, string>();
  const fallback: StorageLike = {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => void memory.set(key, value),
  };
  try {
    return window.localStorage ?? fallback;
  } catch {
    return fallback;
  }
}

function randomSeed(): number {
  return Math.floor(Math.random() * 0x7fffffff);
}

export class App {
  screen: Screen = TITLE;
  session: GameSession | null = null;
  save: MiniSave;
  /** Test hooks set this so a run is repeatable; null = a new random seed per attempt. */
  forcedSeed: number | null = null;
  private allUnlocked = false;
  /** Extra session callbacks (dev overlay, test hooks). */
  eventListener: SessionCallbacks["onEvents"];
  onSessionStart: ((session: GameSession) => void) | null = null;
  private view: HTMLElement | null = null;
  private readonly audio: AudioManager;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly uiRoot: HTMLElement,
    readonly levels: LevelData[],
    private readonly storage: StorageLike,
    private readonly loadErrors: string[] = [],
  ) {
    this.save = loadSave(storage, MINI_SAVE_KEY);
    this.audio = new AudioManager({ storage });
    setSharedAudio(this.audio);
    this.audio.installListeners(document);
    window.addEventListener("resize", () => this.paintIdle());
  }

  start(): void {
    if (this.loadErrors.length > 0 && import.meta.env.DEV) {
      this.dispatch({ type: "error", message: this.loadErrors.join("\n\n") });
      return;
    }
    this.enter();
  }

  dispatch(action: FlowAction): void {
    const next = transition(this.screen, action, {
      levelCount: this.levels.length,
      unlocked: this.allUnlocked ? this.levels.length : this.save.unlocked,
    });
    if (next === this.screen) return;
    this.leave();
    this.screen = next;
    this.enter();
  }

  private leave(): void {
    this.view?.remove();
    this.view = null;
    this.session?.destroy();
    this.session = null;
    this.audio.stopMusic();
  }

  /** Sky behind menu screens (no session is drawing). */
  private paintIdle(): void {
    if (this.session) return;
    const context = this.canvas.getContext("2d");
    if (!context) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(window.innerWidth * ratio);
    this.canvas.height = Math.round(window.innerHeight * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawBackground(context, window.innerWidth, window.innerHeight);
  }

  private persist(save: MiniSave): void {
    this.save = save;
    writeSave(this.storage, save, MINI_SAVE_KEY);
  }

  private startSession(level: LevelData, endless: boolean): void {
    const seed = this.forcedSeed ?? randomSeed();
    const options = endless ? { seed, endless: ENDLESS_RULES } : { seed };
    this.session = new GameSession(this.canvas, this.uiRoot, level, options, {
      onEnd: (result) => this.onPlayEnd(result),
      onRestart: () => this.dispatch({ type: "restart" }),
      onQuit: () => this.dispatch({ type: "quit" }),
      onEvents: (events) => {
        this.audio.playEvents(events);
        this.eventListener?.(events);
      },
    });
    this.audio.startMusic();
    this.onSessionStart?.(this.session);
  }

  private onPlayEnd(result: PlayResult): void {
    const screen = this.screen;
    if (screen.name === "level") {
      const level = this.levels[screen.index];
      if (level) {
        this.persist(
          recordLevelResult(this.save, {
            levelIndex: screen.index,
            levelId: level.id,
            won: result.won,
            stars: result.stars === 0 ? 1 : result.stars,
            score: result.score,
          }),
        );
      }
    } else if (screen.name === "endless") {
      this.persist(recordEndless(this.save, result.score));
    }
    this.dispatch({ type: "end", result });
  }

  private enter(): void {
    const screen = this.screen;
    const root = this.uiRoot;
    switch (screen.name) {
      case "title":
        this.paintIdle();
        this.view = showTitle(root, this.save.endlessBest, {
          onPlay: () => this.dispatch({ type: "play" }),
          onEndless: () => this.dispatch({ type: "endless" }),
        });
        return;
      case "levels":
        this.paintIdle();
        this.view = showLevelList(
          root,
          this.levels,
          this.save,
          (index) => this.dispatch({ type: "pickLevel", index }),
          () => this.dispatch({ type: "back" }),
        );
        return;
      case "level": {
        const level = this.levels[screen.index];
        if (!level) {
          this.dispatch({ type: "error", message: `Level ${screen.index + 1} is missing` });
          return;
        }
        this.startSession(level, false);
        return;
      }
      case "endless":
        this.startSession(endlessLevel(ENDLESS_RULES), true);
        return;
      case "results": {
        const level = this.levels[screen.index];
        const best = level ? (this.save.levels[level.id]?.best ?? 0) : 0;
        const hasNext = screen.result.won && screen.index + 1 < this.levels.length;
        this.view = showLevelResults(root, screen.result, best, {
          onNext: hasNext ? () => this.dispatch({ type: "next" }) : null,
          onRetry: () => this.dispatch({ type: "retry" }),
          onBack: () => this.dispatch({ type: "back" }),
        });
        return;
      }
      case "endlessOver":
        this.view = showEndlessOver(root, screen.result, this.save.endlessBest, {
          onRetry: () => this.dispatch({ type: "retry" }),
          onBack: () => this.dispatch({ type: "back" }),
        });
        return;
      case "error":
        this.paintIdle();
        this.view = showError(root, screen.message, () => this.dispatch({ type: "back" }));
        return;
    }
  }

  /** Test hooks: any level can be started on this page; the save itself is not changed. */
  unlockAll(): void {
    this.allUnlocked = true;
  }
}
