// Level checker (`npm run levels:check`): every bundled level must be valid, and the bot must win
// it often enough over 20 seeds: tutorial levels >= 90 %, normal levels >= 60 %, bosses >= 30 %
// (a level's own minWinRate wins), and a player who never flips must win at most 10 %. Prints one
// table row per level; any miss fails the run.

import { describe, expect, it } from "vitest";
import { botWinRate } from "../src/core/bot";
import type { LevelData } from "../src/core/level";
import { findCombinations } from "../src/core/links";
import { createSim, runSim } from "../src/core/sim";
import { bundledLevels } from "../src/ui/levels";

// The project has no Node types (browser code); the checker runs in Node and reads one env var.
declare const process: { env: Record<string, string | undefined> };

const SEEDS = Array.from({ length: 20 }, (_, index) => 1000 + index * 7919);
const TARGET = { tutorial: 0.9, normal: 0.6, boss: 0.3 };
/** Belts realign on their own, so some combinations happen without input; they must not win. */
const MAX_IDLE_WIN_RATE = 0.1;

function targetFor(level: LevelData): number {
  if (level.minWinRate !== undefined) return level.minWinRate;
  if (level.tutorial !== undefined) return TARGET.tutorial;
  return level.boss ? TARGET.boss : TARGET.normal;
}

const percent = (share: number) => `${Math.round(share * 100)}%`.padStart(5);

/** The value at a share (0-1) of the sorted list. */
function percentile(values: readonly number[], share: number): number {
  const sorted = [...values].sort((first, second) => first - second);
  return sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))] ?? 0;
}

describe("levels", () => {
  const { levels: allLevels, errors } = bundledLevels();
  // LEVEL_IDS=1-4,1-5 checks only those levels (for tuning).
  const only = process.env.LEVEL_IDS?.split(",");
  const levels = only ? allLevels.filter((level) => only.includes(level.id)) : allLevels;

  it("all level files are valid", () => {
    expect(errors).toEqual([]);
    expect(levels.length).toBeGreaterThan(0);
  });

  it("no level starts with a combination already formed", () => {
    const formed = levels
      .filter((level) => findCombinations(createSim(level, { seed: 1 }).board).length > 0)
      .map((level) => level.id);
    expect(formed).toEqual([]);
  });

  it("a player who never flips almost never wins", () => {
    const lines = ["level  idle wins"];
    const misses: string[] = [];
    for (const level of levels) {
      let wins = 0;
      for (const seed of SEEDS) {
        const sim = createSim(level, { seed });
        runSim(sim, Math.round(level.timeLimit * 60) + 1);
        if (sim.status === "won") wins++;
      }
      const share = wins / SEEDS.length;
      lines.push(`${level.id.padEnd(6)} ${percent(share)}`);
      if (share > MAX_IDLE_WIN_RATE) misses.push(`${level.id}: idle wins ${percent(share)}`);
    }
    console.log(lines.join("\n"));
    expect(misses).toEqual([]);
  });

  it("the bot wins every level often enough", () => {
    const lines = ["level  target   wins  stars  avg s  combos  score p50/p80  fails"];
    const misses: string[] = [];
    for (const level of levels) {
      const target = targetFor(level);
      const rate = botWinRate(level, SEEDS);
      const wins = rate.results.filter((result) => result.won);
      const averageSeconds =
        wins.length > 0
          ? wins.reduce((total, result) => total + result.seconds, 0) / wins.length
          : 0;
      const failReasons = rate.results
        .filter((result) => !result.won)
        .map((result) => result.reason)
        .join(",");
      const combos =
        rate.results.reduce((total, result) => total + result.combos, 0) / rate.results.length;
      const scores = rate.results.map((result) => result.score);
      const scoreText = `${percentile(scores, 0.5)}/${percentile(scores, 0.8)}`.padStart(13);
      lines.push(
        `${level.id.padEnd(6)} ${percent(target)}  ${percent(rate.winRate)}  ${rate.averageStars.toFixed(1).padStart(5)}  ${averageSeconds.toFixed(0).padStart(5)}  ${combos.toFixed(1).padStart(6)}  ${scoreText}  ${failReasons}`,
      );
      if (rate.winRate < target)
        misses.push(`${level.id}: ${percent(rate.winRate)} < ${percent(target)}`);
    }
    console.log(lines.join("\n"));
    expect(misses).toEqual([]);
  });
});
