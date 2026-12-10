// Belt twists (SPEC 2.2, chapter 3 on).
// Speed pads: a belt with a pad steps twice as fast. Belts move as one ring, so parts cannot
// overtake each other inside a section; the pad columns are where the chevrons are drawn
// (agent decision, SPEC 6).
// Portals: a part wrapping out of belt `from` arrives in belt `to` at the same entry column,
// and the part that was there takes its place on `from` (part counts stay the same).

import { COLUMNS, type Board } from "./board";
import type { Portal, SpeedPad } from "./level";

export const PAD_SPEED_FACTOR = 2;

export function padFactor(pads: readonly SpeedPad[] | undefined, belt: number): number {
  return pads?.some((pad) => pad.belt === belt) ? PAD_SPEED_FACTOR : 1;
}

/** The column a wrapping part lands on after a step in the belt's direction. */
export function entryColumn(direction: 1 | -1): number {
  return direction === 1 ? 0 : COLUMNS - 1;
}

/** Runs the portals of a belt after one of its steps; returns the swaps made. */
export function applyPortals(
  board: Board,
  belt: number,
  portals: readonly Portal[] | undefined,
): Array<{ from: number; to: number; column: number }> {
  const swaps: Array<{ from: number; to: number; column: number }> = [];
  const source = board.belts[belt];
  if (!source || !portals) return swaps;
  for (const portal of portals) {
    if (portal.from !== belt) continue;
    const target = board.belts[portal.to];
    if (!target) continue;
    const column = entryColumn(source.direction);
    const arriving = source.slots[column] ?? null;
    source.slots[column] = target.slots[column] ?? null;
    target.slots[column] = arriving;
    swaps.push({ from: belt, to: portal.to, column });
  }
  return swaps;
}
