// Loads the level files bundled with the game (src/data/levels/chN/NN.json), checks each one and
// keeps the valid ones in play order. Problems are listed for the dev error screen.

import { expandLevelText, levelProblems, type LevelData } from "../core/level";
import { levelIdFromPath, sortLevelPaths } from "./flow";

export interface LoadedLevels {
  levels: LevelData[];
  errors: string[];
}

export function loadLevels(files: Record<string, unknown>): LoadedLevels {
  const levels: LevelData[] = [];
  const errors: string[] = [];
  for (const path of sortLevelPaths(Object.keys(files))) {
    const expectedId = levelIdFromPath(path);
    const json = files[path];
    const problems = levelProblems(json);
    const id = (json as { id?: unknown } | null)?.id;
    if (expectedId !== null && id !== expectedId)
      problems.push(`id: must be "${expectedId}" to match the file name`);
    if (problems.length > 0) {
      errors.push(`${path}:\n- ${problems.join("\n- ")}`);
      continue;
    }
    levels.push(expandLevelText(json) as LevelData);
  }
  return { levels, errors };
}

export function bundledLevels(): LoadedLevels {
  const files = import.meta.glob("../data/levels/ch*/*.json", { eager: true, import: "default" });
  return loadLevels(files);
}
