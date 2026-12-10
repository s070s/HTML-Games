// Tile sprites drawn in code (SPEC "Aero factory" look): glossy aqua-glass squares with a bubble
// highlight, the type colour, a corner emblem (so colour is never the only cue) and the pipe
// glyph for the open edges. Each sprite is drawn once per pixel size into an offscreen canvas
// and blitted every frame; the cache empties when the tile size changes.

import paletteData from "../data/palette.json";
import { BOTTOM, LEFT, RIGHT, TOP, type Part } from "../core/part";

export interface TypeColours {
  name: string;
  light: string;
  base: string;
  dark: string;
  emblem: string;
}

export const PALETTE = paletteData as {
  types: TypeColours[];
  blocker: { light: string; base: string; dark: string };
  wildcard: string[];
  sky: { top: string; bottom: string };
  belt: { light: string; base: string; dark: string; tread: string };
  accent: string;
  warning: string;
  ink: string;
};

export type SpriteSurface = HTMLCanvasElement | OffscreenCanvas;

/** Sprites keyed by name, all drawn at one pixel size; a new size clears the cache. */
export class SpriteCache<T> {
  private readonly sprites = new Map<string, T>();
  private pixelSize = 0;

  constructor(private readonly draw: (key: string, pixelSize: number) => T) {}

  get(key: string, pixelSize: number): T {
    if (pixelSize !== this.pixelSize) {
      this.sprites.clear();
      this.pixelSize = pixelSize;
    }
    let sprite = this.sprites.get(key);
    if (sprite === undefined) {
      sprite = this.draw(key, pixelSize);
      this.sprites.set(key, sprite);
    }
    return sprite;
  }

  get size(): number {
    return this.sprites.size;
  }
}

/** One sprite per distinct look: special, type and open edges. */
export function spriteKey(part: Pick<Part, "type" | "edges" | "special">): string {
  return `${part.special}:${part.type}:${part.edges}`;
}

export function parseSpriteKey(key: string): Pick<Part, "type" | "edges" | "special"> {
  const [special, type, edges] = key.split(":");
  return { special: special as Part["special"], type: Number(type), edges: Number(edges) };
}

export function createSurface(pixelSize: number, height = pixelSize): SpriteSurface {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(pixelSize, height);
  const canvas = document.createElement("canvas");
  canvas.width = pixelSize;
  canvas.height = height;
  return canvas;
}

type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

function context2d(surface: SpriteSurface): Context {
  const context = surface.getContext("2d") as Context | null;
  if (!context) throw new Error("2D canvas is not available");
  return context;
}

export function roundedRect(
  context: Context,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

/** Emblem paths centred on (x, y) with radius r. */
export function traceEmblem(
  context: Context,
  emblem: string,
  x: number,
  y: number,
  r: number,
): void {
  context.beginPath();
  const polygon = (points: number, rotation: number, inner = 0) => {
    const corners = inner > 0 ? points * 2 : points;
    for (let index = 0; index < corners; index++) {
      const radius = inner > 0 && index % 2 === 1 ? inner : r;
      const angle = rotation + (index * Math.PI * 2) / corners;
      const pointX = x + Math.cos(angle) * radius;
      const pointY = y + Math.sin(angle) * radius;
      if (index === 0) context.moveTo(pointX, pointY);
      else context.lineTo(pointX, pointY);
    }
    context.closePath();
  };
  if (emblem === "circle") context.arc(x, y, r * 0.85, 0, Math.PI * 2);
  else if (emblem === "triangle") polygon(3, -Math.PI / 2);
  else if (emblem === "square") polygon(4, Math.PI / 4);
  else if (emblem === "diamond") polygon(4, 0);
  else if (emblem === "star") polygon(5, -Math.PI / 2, r * 0.45);
  else polygon(6, 0);
}

const SIDE_VECTORS: Array<[number, number, number]> = [
  [TOP, 0, -1],
  [RIGHT, 1, 0],
  [BOTTOM, 0, 1],
  [LEFT, -1, 0],
];

/** Pipe tubes from the centre to every open edge, with a hub in the middle. */
export function drawPipes(context: Context, edges: number, size: number, tint: string): void {
  const centre = size / 2;
  const tube = size * 0.2;
  context.lineCap = "butt";
  for (const [pass, colour, width] of [
    [0, "rgba(0, 30, 50, 0.55)", tube + size * 0.06],
    [1, tint, tube],
    [2, "rgba(255, 255, 255, 0.7)", tube * 0.35],
  ] as const) {
    context.strokeStyle = colour;
    context.lineWidth = width;
    for (const [side, stepX, stepY] of SIDE_VECTORS) {
      if ((edges & side) === 0) continue;
      context.beginPath();
      const offset = pass === 2 ? -tube * 0.2 : 0;
      context.moveTo(centre + offset * stepY, centre + offset * stepX);
      context.lineTo(
        centre + stepX * centre + offset * stepY,
        centre + stepY * centre + offset * stepX,
      );
      context.stroke();
    }
  }
  context.beginPath();
  context.arc(centre, centre, size * 0.15, 0, Math.PI * 2);
  context.fillStyle = edges === 0 ? "rgba(0, 30, 50, 0.35)" : tint;
  context.fill();
  context.lineWidth = size * 0.03;
  context.strokeStyle = "rgba(0, 30, 50, 0.55)";
  context.stroke();
}

function glassBody(
  context: Context,
  size: number,
  light: string,
  base: string,
  dark: string,
): void {
  const pad = size * 0.045;
  const radius = size * 0.17;
  const body = context.createLinearGradient(0, pad, 0, size - pad);
  body.addColorStop(0, light);
  body.addColorStop(0.45, base);
  body.addColorStop(1, dark);
  roundedRect(context, pad, pad, size - pad * 2, size - pad * 2, radius);
  context.fillStyle = body;
  context.fill();
  context.lineWidth = size * 0.035;
  context.strokeStyle = dark;
  context.stroke();
}

/** The bubble highlight on the upper half: the Frutiger Aero gloss. */
function gloss(context: Context, size: number): void {
  const pad = size * 0.09;
  const shine = context.createLinearGradient(0, pad, 0, size * 0.5);
  shine.addColorStop(0, "rgba(255, 255, 255, 0.75)");
  shine.addColorStop(1, "rgba(255, 255, 255, 0.05)");
  roundedRect(context, pad, pad, size - pad * 2, size * 0.42, size * 0.14);
  context.fillStyle = shine;
  context.fill();
}

function cornerEmblem(context: Context, emblem: string, size: number, dark: string): void {
  traceEmblem(context, emblem, size * 0.22, size * 0.22, size * 0.1);
  context.fillStyle = "rgba(255, 255, 255, 0.95)";
  context.fill();
  context.lineWidth = size * 0.025;
  context.strokeStyle = dark;
  context.stroke();
}

function rainbowBody(context: Context, size: number): void {
  const pad = size * 0.045;
  const body = context.createLinearGradient(pad, pad, size - pad, size - pad);
  PALETTE.wildcard.forEach((colour, index) =>
    body.addColorStop(index / (PALETTE.wildcard.length - 1), colour),
  );
  roundedRect(context, pad, pad, size - pad * 2, size - pad * 2, size * 0.17);
  context.fillStyle = body;
  context.fill();
  context.lineWidth = size * 0.035;
  context.strokeStyle = "#ffffff";
  context.stroke();
}

function blockerBody(context: Context, size: number): void {
  const { light, base, dark } = PALETTE.blocker;
  glassBody(context, size, light, base, dark);
  // Steel bolts in the corners and a cross brace: clearly "not a pipe part".
  context.fillStyle = dark;
  for (const [x, y] of [
    [0.22, 0.22],
    [0.78, 0.22],
    [0.22, 0.78],
    [0.78, 0.78],
  ] as const) {
    context.beginPath();
    context.arc(size * x, size * y, size * 0.05, 0, Math.PI * 2);
    context.fill();
  }
  context.strokeStyle = dark;
  context.lineWidth = size * 0.06;
  context.beginPath();
  context.moveTo(size * 0.3, size * 0.3);
  context.lineTo(size * 0.7, size * 0.7);
  context.moveTo(size * 0.7, size * 0.3);
  context.lineTo(size * 0.3, size * 0.7);
  context.stroke();
}

function bombRing(context: Context, size: number): void {
  context.beginPath();
  context.arc(size / 2, size / 2, size * 0.33, 0, Math.PI * 2);
  context.lineWidth = size * 0.06;
  context.strokeStyle = "rgba(20, 20, 30, 0.8)";
  context.setLineDash([size * 0.06, size * 0.04]);
  context.stroke();
  context.setLineDash([]);
  context.beginPath();
  context.arc(size * 0.8, size * 0.2, size * 0.07, 0, Math.PI * 2);
  context.fillStyle = "#ffb703";
  context.fill();
}

function multiplierBadge(context: Context, size: number): void {
  const x = size * 0.76;
  const y = size * 0.76;
  context.beginPath();
  context.arc(x, y, size * 0.17, 0, Math.PI * 2);
  context.fillStyle = "#ffd166";
  context.fill();
  context.lineWidth = size * 0.03;
  context.strokeStyle = "#93650a";
  context.stroke();
  context.fillStyle = "#5a3d00";
  context.font = `800 ${Math.round(size * 0.18)}px system-ui, sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("x2", x, y + size * 0.01);
}

/** Draws one tile sprite at the given pixel size. */
export function drawTileSprite(key: string, pixelSize: number): SpriteSurface {
  const part = parseSpriteKey(key);
  const surface = createSurface(pixelSize);
  const context = context2d(surface);
  if (part.special === "blocker") {
    blockerBody(context, pixelSize);
    gloss(context, pixelSize);
    return surface;
  }
  if (part.special === "wildcard") {
    rainbowBody(context, pixelSize);
    drawPipes(context, part.edges, pixelSize, "#ffffff");
    gloss(context, pixelSize);
    traceEmblem(context, "star", pixelSize * 0.22, pixelSize * 0.22, pixelSize * 0.11);
    context.fillStyle = "#ffffff";
    context.fill();
    return surface;
  }
  const colours = PALETTE.types[part.type] ?? PALETTE.types[0]!;
  glassBody(context, pixelSize, colours.light, colours.base, colours.dark);
  drawPipes(context, part.edges, pixelSize, colours.light);
  if (part.special === "bomb") bombRing(context, pixelSize);
  gloss(context, pixelSize);
  cornerEmblem(context, colours.emblem, pixelSize, colours.dark);
  if (part.special === "multiplier") multiplierBadge(context, pixelSize);
  return surface;
}

export function createTileCache(): SpriteCache<SpriteSurface> {
  return new SpriteCache(drawTileSprite);
}
