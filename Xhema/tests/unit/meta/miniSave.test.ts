// Tests for the minimal versioned local save (in-memory and throwing storage).
import { describe, expect, it } from "vitest";
import {
  freshSave,
  loadSave,
  MINI_SAVE_KEY,
  recordEndless,
  recordLevelResult,
  writeSave,
  type LevelResult,
  type StorageLike,
} from "../../../src/meta/miniSave";

function memoryStorage(initial: Record<string, string> = {}): StorageLike {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

function throwingStorage(): StorageLike {
  return {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("quota");
    },
  };
}

function result(overrides: Partial<LevelResult> = {}): LevelResult {
  return { levelIndex: 0, levelId: "L1", won: true, stars: 2, score: 100, ...overrides };
}

describe("loadSave", () => {
  it("returns a fresh save when the key is missing", () => {
    expect(loadSave(memoryStorage())).toEqual(freshSave());
  });

  it("returns a fresh save for corrupt JSON", () => {
    expect(loadSave(memoryStorage({ [MINI_SAVE_KEY]: "{not json" }))).toEqual(freshSave());
  });

  it("returns a fresh save for a wrong version", () => {
    const stored = JSON.stringify({ ...freshSave(), version: 1, unlocked: 5 });
    expect(loadSave(memoryStorage({ [MINI_SAVE_KEY]: stored }))).toEqual(freshSave());
  });

  it("returns a fresh save when getItem throws", () => {
    expect(loadSave(throwingStorage())).toEqual(freshSave());
  });

  it("drops bad level records and keeps good ones", () => {
    const stored = JSON.stringify({
      version: 0,
      unlocked: 3,
      levels: {
        good: { stars: 3, best: 50 },
        badStars: { stars: 4, best: 10 },
        negative: { stars: 1, best: -5 },
        notObject: 7,
      },
      endlessBest: -1,
    });
    const loaded = loadSave(memoryStorage({ [MINI_SAVE_KEY]: stored }));
    expect(loaded.levels).toEqual({ good: { stars: 3, best: 50 } });
    expect(loaded.unlocked).toBe(3);
    expect(loaded.endlessBest).toBe(0);
  });

  it("returns a fresh save when unlocked is invalid", () => {
    const stored = JSON.stringify({ ...freshSave(), unlocked: 0 });
    expect(loadSave(memoryStorage({ [MINI_SAVE_KEY]: stored }))).toEqual(freshSave());
  });
});

describe("writeSave", () => {
  it("round trips write then load", () => {
    const storage = memoryStorage();
    const save = recordEndless(recordLevelResult(freshSave(), result()), 40);
    expect(writeSave(storage, save)).toBe(true);
    expect(loadSave(storage)).toEqual(save);
  });

  it("returns false when setItem throws", () => {
    expect(writeSave(throwingStorage(), freshSave())).toBe(false);
  });

  it("supports a custom key", () => {
    const storage = memoryStorage();
    const save = recordEndless(freshSave(), 9);
    writeSave(storage, save, "custom");
    expect(storage.getItem(MINI_SAVE_KEY)).toBeNull();
    expect(loadSave(storage, "custom")).toEqual(save);
    expect(loadSave(storage)).toEqual(freshSave());
  });
});

describe("recordLevelResult", () => {
  it("unlocks the next level on a win", () => {
    const updated = recordLevelResult(freshSave(), result({ levelIndex: 0 }));
    expect(updated.unlocked).toBe(2);
    expect(updated.levels["L1"]).toEqual({ stars: 2, best: 100 });
  });

  it("does not unlock or set stars on a loss but can raise best", () => {
    const updated = recordLevelResult(freshSave(), result({ won: false, score: 75.9 }));
    expect(updated.unlocked).toBe(1);
    expect(updated.levels["L1"]).toEqual({ stars: 0, best: 75 });
  });

  it("keeps stars and best on a worse replay", () => {
    const first = recordLevelResult(freshSave(), result({ stars: 3, score: 200 }));
    const replay = recordLevelResult(first, result({ stars: 1, score: 50 }));
    expect(replay.levels["L1"]).toEqual({ stars: 3, best: 200 });
    expect(replay.unlocked).toBe(2);
  });

  it("counts negative scores as 0", () => {
    const updated = recordLevelResult(freshSave(), result({ score: -10 }));
    expect(updated.levels["L1"]?.best).toBe(0);
  });

  it("does not mutate the input", () => {
    const save = freshSave();
    const snapshot = JSON.stringify(save);
    recordLevelResult(save, result());
    expect(JSON.stringify(save)).toBe(snapshot);
  });
});

describe("recordEndless", () => {
  it("only raises the endless best", () => {
    const high = recordEndless(freshSave(), 120.7);
    expect(high.endlessBest).toBe(120);
    expect(recordEndless(high, 50).endlessBest).toBe(120);
    expect(recordEndless(high, -5).endlessBest).toBe(120);
  });

  it("does not mutate the input", () => {
    const save = freshSave();
    recordEndless(save, 10);
    expect(save.endlessBest).toBe(0);
  });
});
