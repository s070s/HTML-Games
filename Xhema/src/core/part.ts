// A part is one square tile on a belt: a type (colour + emblem), four edges that are open
// (pipe connector) or closed, and an optional special kind. Parts are frozen value objects:
// turning returns a new part with the same id.

export const TOP = 1;
export const RIGHT = 2;
export const BOTTOM = 4;
export const LEFT = 8;
export const ALL_SIDES = TOP | RIGHT | BOTTOM | LEFT;
export type Side = typeof TOP | typeof RIGHT | typeof BOTTOM | typeof LEFT;
export const SIDES: readonly Side[] = [TOP, RIGHT, BOTTOM, LEFT];

/** Type value of parts that have no colour of their own (wildcards, blockers). */
export const NO_TYPE = -1;
export const MAX_TYPES = 6;

export type Special = "none" | "wildcard" | "bomb" | "blocker" | "multiplier";

export interface Part {
  readonly id: number;
  /** 0..5 for typed parts, NO_TYPE for wildcards and blockers. */
  readonly type: number;
  /** Bit mask of open edges: TOP | RIGHT | BOTTOM | LEFT. */
  readonly edges: number;
  readonly special: Special;
}

export const SHAPES = ["end", "straight", "elbow", "tee", "cross"] as const;
export type Shape = (typeof SHAPES)[number];

// Each shape at orientation 0 (pointing up); orientations turn it clockwise.
const BASE_MASKS: Record<Shape, number> = {
  end: TOP,
  straight: TOP | BOTTOM,
  elbow: TOP | RIGHT,
  tee: TOP | RIGHT | LEFT,
  cross: ALL_SIDES,
};

/** Turns a mask one quarter clockwise: top -> right -> bottom -> left -> top. */
export function rotateMask(mask: number): number {
  return ((mask << 1) | (mask >> 3)) & ALL_SIDES;
}

export function shapeMask(shape: Shape, orientation: number): number {
  const turns = ((orientation % 4) + 4) % 4;
  let mask = BASE_MASKS[shape];
  for (let turn = 0; turn < turns; turn++) mask = rotateMask(mask);
  return mask;
}

export function makePart(id: number, type: number, edges: number, special: Special = "none"): Part {
  if (!Number.isInteger(edges) || edges < 0 || edges > ALL_SIDES) {
    throw new Error(`Part ${id}: edges must be 0-${ALL_SIDES}, got ${edges}`);
  }
  const needsType = special === "none" || special === "bomb" || special === "multiplier";
  if (needsType && !(Number.isInteger(type) && type >= 0 && type < MAX_TYPES)) {
    throw new Error(
      `Part ${id}: type must be 0-${MAX_TYPES - 1} for a ${special} part, got ${type}`,
    );
  }
  return Object.freeze({ id, type: needsType ? type : NO_TYPE, edges, special });
}

export function makeWildcard(id: number): Part {
  return makePart(id, NO_TYPE, ALL_SIDES, "wildcard");
}

export function makeBlocker(id: number): Part {
  return makePart(id, NO_TYPE, 0, "blocker");
}

/** Turns a part a quarter turn clockwise (SPEC 2.4); four turns bring it back. */
export function rotateClockwise(part: Part): Part {
  return makePart(part.id, part.type, rotateMask(part.edges), part.special);
}

export function hasOpen(part: Part, side: Side): boolean {
  return (part.edges & side) !== 0;
}

export function opposite(side: Side): Side {
  switch (side) {
    case TOP:
      return BOTTOM;
    case BOTTOM:
      return TOP;
    case LEFT:
      return RIGHT;
    default:
      return LEFT;
  }
}

/** Row and column step for moving one cell towards a side. */
export function sideOffset(side: Side): { rowStep: number; columnStep: number } {
  switch (side) {
    case TOP:
      return { rowStep: -1, columnStep: 0 };
    case BOTTOM:
      return { rowStep: 1, columnStep: 0 };
    case LEFT:
      return { rowStep: 0, columnStep: -1 };
    default:
      return { rowStep: 0, columnStep: 1 };
  }
}
