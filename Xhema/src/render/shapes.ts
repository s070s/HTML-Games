// Pure geometry: turns a set of grid cells into the merged outline of the piece.
// Every cell edge that has no neighbour in the set is a boundary edge. Edges are directed so the
// filled cell lies on the right (clockwise on screen, y grows downward), then chained into loops.

export interface GridCell {
  row: number;
  column: number;
}

/** A corner point in cell units: x = column, y = row (y grows downward). */
export interface Point {
  x: number;
  y: number;
}

interface Edge {
  from: Point;
  to: Point;
  used: boolean;
}

function cellKey(row: number, column: number): string {
  return `${row},${column}`;
}

function pointKey(point: Point): string {
  return `${point.x},${point.y}`;
}

function buildBoundaryEdges(cells: ReadonlySet<string>, uniqueCells: GridCell[]): Edge[] {
  const edges: Edge[] = [];
  const add = (fromX: number, fromY: number, toX: number, toY: number): void => {
    edges.push({ from: { x: fromX, y: fromY }, to: { x: toX, y: toY }, used: false });
  };
  for (const { row, column } of uniqueCells) {
    if (!cells.has(cellKey(row - 1, column))) add(column, row, column + 1, row);
    if (!cells.has(cellKey(row, column + 1))) add(column + 1, row, column + 1, row + 1);
    if (!cells.has(cellKey(row + 1, column))) add(column + 1, row + 1, column, row + 1);
    if (!cells.has(cellKey(row, column - 1))) add(column, row + 1, column, row);
  }
  return edges;
}

function groupByStart(edges: Edge[]): Map<string, Edge[]> {
  const byStart = new Map<string, Edge[]>();
  for (const edge of edges) {
    const key = pointKey(edge.from);
    const group = byStart.get(key) ?? [];
    group.push(edge);
    byStart.set(key, group);
  }
  return byStart;
}

/** Lower is preferred: right turn (0), straight (1), left turn (2). */
function turnRank(incoming: Edge, candidate: Edge): number {
  const inX = incoming.to.x - incoming.from.x;
  const inY = incoming.to.y - incoming.from.y;
  const outX = candidate.to.x - candidate.from.x;
  const outY = candidate.to.y - candidate.from.y;
  // In y-down coordinates the right-hand side of (x, y) is (-y, x).
  if (outX === -inY && outY === inX) return 0;
  if (outX === inX && outY === inY) return 1;
  return 2;
}

function pickNextEdge(incoming: Edge, byStart: Map<string, Edge[]>): Edge | undefined {
  const candidates = (byStart.get(pointKey(incoming.to)) ?? []).filter((edge) => !edge.used);
  candidates.sort((a, b) => turnRank(incoming, a) - turnRank(incoming, b));
  return candidates[0];
}

function traceLoop(first: Edge, byStart: Map<string, Edge[]>): Point[] {
  const loop: Point[] = [];
  let current: Edge | undefined = first;
  while (current) {
    current.used = true;
    loop.push(current.from);
    current = pickNextEdge(current, byStart);
  }
  return loop;
}

function isCollinear(before: Point, middle: Point, after: Point): boolean {
  const cross =
    (middle.x - before.x) * (after.y - middle.y) - (middle.y - before.y) * (after.x - middle.x);
  return cross === 0;
}

function removeCollinearPoints(loop: Point[]): Point[] {
  return loop.filter((point, index) => {
    const before = loop[(index + loop.length - 1) % loop.length]!;
    const after = loop[(index + 1) % loop.length]!;
    return !isCollinear(before, point, after);
  });
}

function comparePoints(a: Point, b: Point): number {
  return a.y - b.y || a.x - b.x;
}

/** Rotates the loop so it starts at its top-most, then left-most point. */
function rotateToStart(loop: Point[]): Point[] {
  let startIndex = 0;
  loop.forEach((point, index) => {
    if (comparePoints(point, loop[startIndex]!) < 0) startIndex = index;
  });
  return [...loop.slice(startIndex), ...loop.slice(0, startIndex)];
}

/** Outline loops of a set of cells. */
export function pieceOutline(cells: readonly GridCell[]): Point[][] {
  const seen = new Set<string>();
  const uniqueCells: GridCell[] = [];
  for (const cell of cells) {
    const key = cellKey(cell.row, cell.column);
    if (seen.has(key)) continue;
    seen.add(key);
    uniqueCells.push(cell);
  }

  const edges = buildBoundaryEdges(seen, uniqueCells);
  const byStart = groupByStart(edges);
  const loops: Point[][] = [];
  for (const edge of edges) {
    if (edge.used) continue;
    loops.push(rotateToStart(removeCollinearPoints(traceLoop(edge, byStart))));
  }
  // Every loop has at least 4 points, so index 0 always exists.
  return loops.sort((a, b) => comparePoints(a[0]!, b[0]!));
}
