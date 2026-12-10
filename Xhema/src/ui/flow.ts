// Screen flow as a pure state machine: title -> level list -> level -> results -> next/retry, and
// title -> Endless -> run over. Actions that do not fit the current screen are ignored, which is
// what stops a double tap on "Next" from loading two levels.

export interface PlayResult {
  won: boolean;
  stars: 0 | 1 | 2 | 3;
  score: number;
  reason: "time" | "layerFull" | "shields" | null;
  seconds: number;
}

export type Screen =
  | { name: "title" }
  | { name: "levels" }
  | { name: "level"; index: number; attempt: number }
  | { name: "results"; index: number; attempt: number; result: PlayResult }
  | { name: "endless"; attempt: number }
  | { name: "endlessOver"; attempt: number; result: PlayResult }
  | { name: "error"; message: string };

export type FlowAction =
  | { type: "play" }
  | { type: "endless" }
  | { type: "pickLevel"; index: number }
  | { type: "end"; result: PlayResult }
  | { type: "next" }
  | { type: "retry" }
  | { type: "restart" }
  | { type: "quit" }
  | { type: "back" }
  | { type: "error"; message: string };

export interface FlowContext {
  levelCount: number;
  /** Levels playable from the first (the save's unlocked count, already updated for a win). */
  unlocked: number;
}

export const TITLE: Screen = { name: "title" };

function canPlay(index: number, context: FlowContext): boolean {
  return (
    Number.isInteger(index) && index >= 0 && index < context.levelCount && index < context.unlocked
  );
}

export function transition(screen: Screen, action: FlowAction, context: FlowContext): Screen {
  if (action.type === "error") return { name: "error", message: action.message };
  switch (screen.name) {
    case "title":
      if (action.type === "play") return { name: "levels" };
      if (action.type === "endless") return { name: "endless", attempt: 1 };
      return screen;
    case "levels":
      if (action.type === "pickLevel" && canPlay(action.index, context)) {
        return { name: "level", index: action.index, attempt: 1 };
      }
      if (action.type === "back") return TITLE;
      return screen;
    case "level":
      if (action.type === "end")
        return {
          name: "results",
          index: screen.index,
          attempt: screen.attempt,
          result: action.result,
        };
      if (action.type === "restart") return { ...screen, attempt: screen.attempt + 1 };
      if (action.type === "quit") return { name: "levels" };
      return screen;
    case "results":
      if (action.type === "retry")
        return { name: "level", index: screen.index, attempt: screen.attempt + 1 };
      if (action.type === "next" && screen.result.won && canPlay(screen.index + 1, context)) {
        return { name: "level", index: screen.index + 1, attempt: 1 };
      }
      if (action.type === "back" || action.type === "quit") return { name: "levels" };
      return screen;
    case "endless":
      if (action.type === "end")
        return { name: "endlessOver", attempt: screen.attempt, result: action.result };
      if (action.type === "restart") return { name: "endless", attempt: screen.attempt + 1 };
      if (action.type === "quit") return TITLE;
      return screen;
    case "endlessOver":
      if (action.type === "retry") return { name: "endless", attempt: screen.attempt + 1 };
      if (action.type === "back" || action.type === "quit") return TITLE;
      return screen;
    case "error":
      if (action.type === "back") return TITLE;
      return screen;
  }
}

/** Level ids follow the files: ch1/01.json -> "1-1", ch5/20.json -> "5-20". */
export function levelIdFromPath(path: string): string | null {
  const match = /ch(\d+)\/(\d+)\.json$/.exec(path);
  if (!match) return null;
  return `${Number(match[1])}-${Number(match[2])}`;
}

/** Sorts level file paths by chapter, then by number. */
export function sortLevelPaths(paths: readonly string[]): string[] {
  const order = (path: string) => {
    const match = /ch(\d+)\/(\d+)\.json$/.exec(path);
    return match ? Number(match[1]) * 1000 + Number(match[2]) : Number.MAX_SAFE_INTEGER;
  };
  return [...paths].sort((first, second) => order(first) - order(second));
}
