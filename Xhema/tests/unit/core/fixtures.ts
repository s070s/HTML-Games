// Board fixtures written as text. Each row is 6 tokens separated by spaces:
//   .     empty slot
//   B     blocker
//   W     wildcard
//   tE    part of type t (0-5) with edges E as one hex digit (TOP=1 RIGHT=2 BOTTOM=4 LEFT=8),
//         optional suffix b (bomb) or m (multiplier), e.g. 0f, 2a, 1fb
import { createBoard, setCovered, type Board, type PartSpec } from "../../../src/core/board";

function parseToken(token: string): PartSpec | null {
  if (token === ".") return null;
  if (token === "B") return { special: "blocker" };
  if (token === "W") return { special: "wildcard" };
  const type = Number(token[0]);
  const edges = parseInt(token[1] ?? "0", 16);
  const suffix = token[2];
  const special = suffix === "b" ? "bomb" : suffix === "m" ? "multiplier" : "none";
  return { type, edges, special };
}

export function boardFrom(rows: [string, string, string, string], seed = 1): Board {
  const layout = rows.map((row) => {
    const tokens = row.trim().split(/\s+/);
    if (tokens.length !== 6) throw new Error(`Fixture row needs 6 tokens: "${row}"`);
    return tokens.map(parseToken);
  });
  const setup = { direction: 1 as const, speedStart: 1, speedEnd: 1, rampSeconds: 0 };
  return createBoard({
    layout,
    belts: [setup, setup, setup, setup],
    spawn: { types: 4, shapeWeights: { end: 1, straight: 1, elbow: 1, tee: 1, cross: 1 } },
    seed,
  });
}

export function cover(board: Board, cells: Array<[number, number]>): void {
  for (const [row, column] of cells) setCovered(board, row, column, true);
}

/** Groups as "type:r,c r,c ..." strings for readable assertions. */
export function describeGroups(
  groups: Array<{ type: number; cells: Array<{ row: number; column: number }> }>,
): string[] {
  return groups.map(
    (group) => `${group.type}:${group.cells.map((cell) => `${cell.row},${cell.column}`).join(" ")}`,
  );
}
