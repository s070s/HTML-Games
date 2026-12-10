import { describe, expect, it } from "vitest";
import {
  TITLE,
  levelIdFromPath,
  sortLevelPaths,
  transition,
  type FlowContext,
  type PlayResult,
  type Screen,
} from "../../../src/ui/flow";

const CONTEXT: FlowContext = { levelCount: 20, unlocked: 3 };
const WIN: PlayResult = { won: true, stars: 2, score: 900, reason: null, seconds: 50 };
const LOSS: PlayResult = { won: false, stars: 0, score: 100, reason: "time", seconds: 60 };

describe("title", () => {
  it("goes to the level list or straight into Endless", () => {
    expect(transition(TITLE, { type: "play" }, CONTEXT)).toEqual({ name: "levels" });
    expect(transition(TITLE, { type: "endless" }, CONTEXT)).toEqual({
      name: "endless",
      attempt: 1,
    });
  });

  it("ignores actions that do not belong to it", () => {
    expect(transition(TITLE, { type: "next" }, CONTEXT)).toBe(TITLE);
  });
});

describe("level list", () => {
  const levels: Screen = { name: "levels" };

  it("starts an unlocked level", () => {
    expect(transition(levels, { type: "pickLevel", index: 2 }, CONTEXT)).toEqual({
      name: "level",
      index: 2,
      attempt: 1,
    });
  });

  it("refuses locked, missing and odd indexes", () => {
    for (const index of [3, 25, -1, 1.5]) {
      expect(transition(levels, { type: "pickLevel", index }, CONTEXT)).toBe(levels);
    }
  });

  it("goes back to the title", () => {
    expect(transition(levels, { type: "back" }, CONTEXT)).toBe(TITLE);
  });
});

describe("playing a level", () => {
  const playing: Screen = { name: "level", index: 1, attempt: 1 };

  it("shows results at the end", () => {
    expect(transition(playing, { type: "end", result: WIN }, CONTEXT)).toEqual({
      name: "results",
      index: 1,
      attempt: 1,
      result: WIN,
    });
  });

  it("restarts with a new attempt and quits to the list without results", () => {
    expect(transition(playing, { type: "restart" }, CONTEXT)).toEqual({
      name: "level",
      index: 1,
      attempt: 2,
    });
    expect(transition(playing, { type: "quit" }, CONTEXT)).toEqual({ name: "levels" });
  });
});

describe("results", () => {
  const won: Screen = { name: "results", index: 1, attempt: 1, result: WIN };
  const lost: Screen = { name: "results", index: 1, attempt: 2, result: LOSS };

  it("moves on to the next level after a win", () => {
    expect(transition(won, { type: "next" }, CONTEXT)).toEqual({
      name: "level",
      index: 2,
      attempt: 1,
    });
  });

  it("never moves on after a loss or past the last level", () => {
    expect(transition(lost, { type: "next" }, CONTEXT)).toBe(lost);
    const last: Screen = { name: "results", index: 19, attempt: 1, result: WIN };
    expect(transition(last, { type: "next" }, { levelCount: 20, unlocked: 20 })).toBe(last);
  });

  it("loads only one level on a double tap of next", () => {
    const first = transition(won, { type: "next" }, CONTEXT);
    expect(transition(first, { type: "next" }, CONTEXT)).toBe(first);
  });

  it("retries the same level", () => {
    expect(transition(lost, { type: "retry" }, CONTEXT)).toEqual({
      name: "level",
      index: 1,
      attempt: 3,
    });
  });

  it("ignores a second end", () => {
    expect(transition(won, { type: "end", result: LOSS }, CONTEXT)).toBe(won);
  });
});

describe("Endless", () => {
  const run: Screen = { name: "endless", attempt: 1 };

  it("shows the run-over screen once", () => {
    const over = transition(run, { type: "end", result: LOSS }, CONTEXT);
    expect(over).toEqual({ name: "endlessOver", attempt: 1, result: LOSS });
    expect(transition(over, { type: "end", result: WIN }, CONTEXT)).toBe(over);
  });

  it("retries, restarts and quits to the title", () => {
    const over: Screen = { name: "endlessOver", attempt: 1, result: LOSS };
    expect(transition(over, { type: "retry" }, CONTEXT)).toEqual({ name: "endless", attempt: 2 });
    expect(transition(run, { type: "restart" }, CONTEXT)).toEqual({ name: "endless", attempt: 2 });
    expect(transition(run, { type: "quit" }, CONTEXT)).toBe(TITLE);
  });
});

describe("errors", () => {
  it("show from anywhere and go back to the title", () => {
    const error = transition({ name: "levels" }, { type: "error", message: "bad level" }, CONTEXT);
    expect(error).toEqual({ name: "error", message: "bad level" });
    expect(transition(error, { type: "back" }, CONTEXT)).toBe(TITLE);
  });
});

describe("level files", () => {
  it("map paths to ids", () => {
    expect(levelIdFromPath("../data/levels/ch1/01.json")).toBe("1-1");
    expect(levelIdFromPath("../data/levels/ch5/20.json")).toBe("5-20");
    expect(levelIdFromPath("../data/levels/dev/sandbox.json")).toBeNull();
  });

  it("sort by chapter, then number", () => {
    expect(sortLevelPaths(["x/ch2/01.json", "x/ch1/10.json", "x/ch1/02.json"])).toEqual([
      "x/ch1/02.json",
      "x/ch1/10.json",
      "x/ch2/01.json",
    ]);
  });
});
