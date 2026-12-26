// Minimal versioned local save: unlocked levels, per-level stars/best, endless best.
// Storage is injected so this module stays free of DOM and platform code.

export const MINI_SAVE_VERSION = 0;
export const MINI_SAVE_KEY = "xhema.save";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface LevelRecord {
  stars: 0 | 1 | 2 | 3;
  best: number;
}

export interface MiniSave {
  version: 0;
  /** How many levels are playable, counted from the first (at least 1). */
  unlocked: number;
  levels: Record<string, LevelRecord>;
  endlessBest: number;
}

export interface LevelResult {
  levelIndex: number;
  levelId: string;
  won: boolean;
  stars: 1 | 2 | 3;
  score: number;
}

export function freshSave(): MiniSave {
  return { version: MINI_SAVE_VERSION, unlocked: 1, levels: {}, endlessBest: 0 };
}

function isRecordObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidScore(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isStars(value: unknown): value is 0 | 1 | 2 | 3 {
  return value === 0 || value === 1 || value === 2 || value === 3;
}

/** Floors to a whole number; negative or non-finite scores count as 0. */
function cleanScore(score: number): number {
  if (!Number.isFinite(score) || score < 0) {
    return 0;
  }
  return Math.floor(score);
}

function parseLevels(raw: unknown): Record<string, LevelRecord> {
  const levels: Record<string, LevelRecord> = {};
  if (!isRecordObject(raw)) {
    return levels;
  }
  for (const [id, record] of Object.entries(raw)) {
    if (isRecordObject(record) && isStars(record.stars) && isValidScore(record.best)) {
      levels[id] = { stars: record.stars, best: record.best };
    }
  }
  return levels;
}

function parseSave(raw: unknown): MiniSave | null {
  if (!isRecordObject(raw) || raw.version !== MINI_SAVE_VERSION) {
    return null;
  }
  const { unlocked } = raw;
  if (typeof unlocked !== "number" || !Number.isInteger(unlocked) || unlocked < 1) {
    return null;
  }
  if (!isRecordObject(raw.levels)) {
    return null;
  }
  return {
    version: MINI_SAVE_VERSION,
    unlocked,
    levels: parseLevels(raw.levels),
    endlessBest: isValidScore(raw.endlessBest) ? raw.endlessBest : 0,
  };
}

export function loadSave(storage: StorageLike, key: string = MINI_SAVE_KEY): MiniSave {
  try {
    const text = storage.getItem(key);
    if (text === null) {
      return freshSave();
    }
    return parseSave(JSON.parse(text)) ?? freshSave();
  } catch {
    return freshSave();
  }
}

export function writeSave(
  storage: StorageLike,
  save: MiniSave,
  key: string = MINI_SAVE_KEY,
): boolean {
  try {
    storage.setItem(key, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function recordLevelResult(save: MiniSave, result: LevelResult): MiniSave {
  const score = cleanScore(result.score);
  const old = save.levels[result.levelId] ?? { stars: 0, best: 0 };
  const stars = result.won ? Math.max(old.stars, result.stars) : old.stars;
  const record: LevelRecord = { stars: stars as 0 | 1 | 2 | 3, best: Math.max(old.best, score) };
  const unlocked = result.won ? Math.max(save.unlocked, result.levelIndex + 2) : save.unlocked;
  return { ...save, unlocked, levels: { ...save.levels, [result.levelId]: record } };
}

export function recordEndless(save: MiniSave, score: number): MiniSave {
  return { ...save, endlessBest: Math.max(save.endlessBest, cleanScore(score)) };
}
