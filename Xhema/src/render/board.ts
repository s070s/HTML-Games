// Draws the play area: sky, the four belts (chrome rollers, moving tread), the parts at their
// interpolated positions (drawn on both edges while wrapping), reversal-warning chevrons and the
// raised pieces as merged glossy shapes above the belts. Logic lives in src/core; this only reads.

import { COLUMNS, ROWS } from "../core/board";
import type { Piece } from "../core/fixedLayer";
import { readingIndex, type Cell } from "../core/links";
import { BOTTOM, TOP } from "../core/part";
import type { Sim } from "../core/sim";
import type { Layout } from "./layout";
import { pieceOutline, type Point } from "./shapes";
import {
  PALETTE,
  drawPipes,
  roundedRect,
  spriteKey,
  traceEmblem,
  type SpriteCache,
  type SpriteSurface,
} from "./tiles";

type Context = CanvasRenderingContext2D;

/** Per-part and per-piece visual adjustments supplied by the effects layer. */
export interface PartLook {
  scaleX: number;
  scaleY: number;
  offsetX: number;
  /** Clockwise angle in radians (a turn in progress). */
  angle: number;
  alpha: number;
}

export interface BoardDrawOptions {
  pixelRatio: number;
  now: number;
  partLook: (partId: number) => PartLook | null;
  pieceLook: (pieceId: number) => { scale: number; alpha: number } | null;
}

const WARNING_BLINK_HZ = 6;
/** Where an emblem sits inside its cell, as a share of the tile from the top-left corner. */
const EMBLEM_CORNER = 0.22;

/** Screen y of a grid corner row (0..3); inner rows sit in the middle of the rail gap. */
function cornerY(layout: Layout, gridY: number): number {
  const pitch = layout.tile + layout.beltGap;
  if (gridY <= 0) return layout.board.y;
  if (gridY >= ROWS) return layout.board.y + ROWS * pitch - layout.beltGap;
  return layout.board.y + gridY * pitch - layout.beltGap / 2;
}

function toScreen(layout: Layout, point: Point): { x: number; y: number } {
  return { x: layout.board.x + point.x * layout.tile, y: cornerY(layout, point.y) };
}

export function drawBackground(context: Context, width: number, height: number): void {
  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, PALETTE.sky.top);
  sky.addColorStop(1, PALETTE.sky.bottom);
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);
  // Soft bubbles for the Aero mood; fixed positions so the frame stays calm.
  context.fillStyle = "rgba(255, 255, 255, 0.18)";
  for (const [x, y, r] of [
    [0.15, 0.12, 0.07],
    [0.82, 0.2, 0.05],
    [0.7, 0.35, 0.09],
    [0.25, 0.42, 0.04],
  ] as const) {
    context.beginPath();
    context.arc(width * x, height * y, Math.min(width, height) * r, 0, Math.PI * 2);
    context.fill();
  }
}

function beltY(layout: Layout, row: number): number {
  return layout.board.y + row * (layout.tile + layout.beltGap);
}

function drawBeltBed(context: Context, layout: Layout, row: number, offset: number): void {
  const { board, tile } = layout;
  const y = beltY(layout, row);
  const bed = context.createLinearGradient(0, y, 0, y + tile);
  bed.addColorStop(0, PALETTE.belt.light);
  bed.addColorStop(0.5, PALETTE.belt.base);
  bed.addColorStop(1, PALETTE.belt.dark);
  roundedRect(context, board.x - 2, y - 2, board.width + 4, tile + 4, tile * 0.18);
  context.fillStyle = bed;
  context.fill();
  // Tread lines move with the belt so the motion reads even on empty stretches.
  context.save();
  context.beginPath();
  context.rect(board.x, y, board.width, tile);
  context.clip();
  context.strokeStyle = PALETTE.belt.tread;
  context.globalAlpha = 0.45;
  context.lineWidth = 2;
  const spacing = tile / 2;
  const shift = ((offset % spacing) + spacing) % spacing;
  for (let x = board.x - spacing + shift; x < board.x + board.width + spacing; x += spacing) {
    context.beginPath();
    context.moveTo(x, y + tile * 0.08);
    context.lineTo(x, y + tile * 0.92);
    context.stroke();
  }
  context.restore();
}

function drawRollers(context: Context, layout: Layout, row: number): void {
  const { board, tile } = layout;
  const y = beltY(layout, row);
  const radius = tile * 0.16;
  for (const x of [board.x - radius * 0.6, board.x + board.width + radius * 0.6]) {
    const chrome = context.createLinearGradient(x - radius, 0, x + radius, 0);
    chrome.addColorStop(0, "#7d8f9c");
    chrome.addColorStop(0.45, "#ffffff");
    chrome.addColorStop(1, "#5d7384");
    roundedRect(context, x - radius, y - 2, radius * 2, tile + 4, radius);
    context.fillStyle = chrome;
    context.fill();
  }
}

function drawPart(
  context: Context,
  sprite: SpriteSurface,
  x: number,
  y: number,
  tile: number,
  look: PartLook | null,
): void {
  if (!look) {
    context.drawImage(sprite, x, y, tile, tile);
    return;
  }
  context.save();
  context.globalAlpha = look.alpha;
  context.translate(x + tile / 2 + look.offsetX, y + tile / 2);
  context.rotate(look.angle);
  context.scale(look.scaleX, look.scaleY);
  context.drawImage(sprite, -tile / 2, -tile / 2, tile, tile);
  context.restore();
}

function drawBeltParts(
  context: Context,
  sim: Sim,
  layout: Layout,
  sprites: SpriteCache<SpriteSurface>,
  options: BoardDrawOptions,
  row: number,
): void {
  const belt = sim.board.belts[row]!;
  const { board, tile } = layout;
  const y = beltY(layout, row);
  const shift = belt.direction * belt.accumulator * tile;
  const pixelSize = Math.round(tile * options.pixelRatio);
  context.save();
  context.beginPath();
  context.rect(board.x, y - 2, board.width, tile + 4);
  context.clip();
  for (let column = 0; column < COLUMNS; column++) {
    const part = belt.slots[column];
    if (!part) continue;
    const sprite = sprites.get(spriteKey(part), pixelSize);
    const look = options.partLook(part.id);
    const x = board.x + column * tile + shift;
    drawPart(context, sprite, x, y, tile, look);
    // A part crossing an edge shows half at each side (the wrap).
    if (x + tile > board.x + board.width) drawPart(context, sprite, x - board.width, y, tile, look);
    if (x < board.x) drawPart(context, sprite, x + board.width, y, tile, look);
  }
  context.restore();
}

function drawBeltState(context: Context, sim: Sim, layout: Layout, row: number, now: number): void {
  const belt = sim.board.belts[row]!;
  const { board, tile } = layout;
  const y = beltY(layout, row);
  if (belt.freezeLeft > 0 || belt.holding) {
    context.fillStyle =
      belt.freezeLeft > 0 ? "rgba(190, 235, 255, 0.35)" : "rgba(255, 255, 255, 0.18)";
    context.fillRect(board.x, y, board.width, tile);
  }
  const pending = sim.reversals.belts[row]?.pendingLeft ?? null;
  if (pending === null) return;
  const blinkOn = Math.floor((now / 1000) * WARNING_BLINK_HZ) % 2 === 0;
  if (!blinkOn) return;
  // Chevrons point the way the belt is about to go.
  const nextDirection = -belt.direction;
  context.fillStyle = PALETTE.warning;
  context.strokeStyle = "rgba(60, 30, 0, 0.6)";
  context.lineWidth = 1.5;
  for (const centreX of [board.x - tile * 0.32, board.x + board.width + tile * 0.32]) {
    const centreY = y + tile / 2;
    const half = tile * 0.2;
    context.beginPath();
    context.moveTo(centreX - nextDirection * half * 0.6, centreY - half);
    context.lineTo(centreX + nextDirection * half * 0.8, centreY);
    context.lineTo(centreX - nextDirection * half * 0.6, centreY + half);
    context.closePath();
    context.fill();
    context.stroke();
  }
}

function tracePiece(context: Context, layout: Layout, piece: Piece): void {
  context.beginPath();
  for (const loop of pieceOutline(piece.cells)) {
    loop.forEach((point, index) => {
      const screen = toScreen(layout, point);
      if (index === 0) context.moveTo(screen.x, screen.y);
      else context.lineTo(screen.x, screen.y);
    });
    context.closePath();
  }
}

/** The cell of a piece nearest its middle: where the piece's one emblem goes. */
function middleCell(cells: readonly Cell[]): Cell {
  const meanRow = cells.reduce((sum, cell) => sum + cell.row, 0) / cells.length;
  const meanColumn = cells.reduce((sum, cell) => sum + cell.column, 0) / cells.length;
  let best = cells[0]!;
  let bestDistance = Infinity;
  for (const cell of cells) {
    const distance = (cell.row - meanRow) ** 2 + (cell.column - meanColumn) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = cell;
    }
  }
  return best;
}

/** Pipe tube across the rail gap between two vertically joined cells of a piece. */
function drawGapBridge(context: Context, layout: Layout, cell: Cell, tint: string): void {
  const { tile } = layout;
  const x = layout.board.x + (cell.column + 0.5) * tile;
  const fromY = beltY(layout, cell.row) + tile;
  const toY = beltY(layout, cell.row + 1);
  const tube = tile * 0.2;
  context.lineCap = "butt";
  for (const [colour, width] of [
    ["rgba(0, 30, 50, 0.55)", tube + tile * 0.06],
    [tint, tube],
  ] as const) {
    context.beginPath();
    context.moveTo(x, fromY - 1);
    context.lineTo(x, toY + 1);
    context.strokeStyle = colour;
    context.lineWidth = width;
    context.stroke();
  }
}

/** Every raised cell's own pipes, joined across cells (and across the rail gaps). */
function drawPiecePipes(context: Context, layout: Layout, piece: Piece, tint: string): void {
  const { tile } = layout;
  const inPiece = new Set(piece.cells.map(readingIndex));
  for (const cell of piece.cells) {
    const edges = piece.edges.get(readingIndex(cell)) ?? 0;
    const below = { row: cell.row + 1, column: cell.column };
    const belowEdges = piece.edges.get(readingIndex(below)) ?? 0;
    const joinedBelow =
      (edges & BOTTOM) !== 0 && inPiece.has(readingIndex(below)) && (belowEdges & TOP) !== 0;
    if (joinedBelow) drawGapBridge(context, layout, cell, tint);
  }
  for (const cell of piece.cells) {
    context.save();
    context.translate(layout.board.x + cell.column * tile, beltY(layout, cell.row));
    drawPipes(context, piece.edges.get(readingIndex(cell)) ?? 0, tile, tint);
    context.restore();
  }
}

export function drawPiece(
  context: Context,
  layout: Layout,
  piece: Piece,
  scale = 1,
  alpha = 1,
): void {
  const colours = PALETTE.types[piece.type] ?? {
    light: "#ffffff",
    base: "#d9c2ff",
    dark: "#6a4fa8",
    emblem: "star",
  };
  const cells = piece.cells;
  const minRow = Math.min(...cells.map((cell) => cell.row));
  const maxRow = Math.max(...cells.map((cell) => cell.row));
  const top = cornerY(layout, minRow);
  const bottom = cornerY(layout, maxRow + 1);
  const centreX =
    layout.board.x +
    (cells.reduce((sum, cell) => sum + cell.column + 0.5, 0) / cells.length) * layout.tile;
  const centreY = (top + bottom) / 2;
  context.save();
  context.globalAlpha = alpha;
  context.translate(centreX, centreY);
  context.scale(scale, scale);
  context.translate(-centreX, -centreY);

  context.shadowColor = "rgba(0, 40, 70, 0.45)";
  context.shadowBlur = layout.tile * 0.25;
  context.shadowOffsetY = layout.tile * 0.1;
  tracePiece(context, layout, piece);
  const fill = context.createLinearGradient(0, top, 0, bottom);
  fill.addColorStop(0, colours.light);
  fill.addColorStop(0.5, colours.base);
  fill.addColorStop(1, colours.dark);
  context.fillStyle = fill;
  context.fill("evenodd");
  context.shadowColor = "transparent";
  context.lineJoin = "round";
  context.lineWidth = Math.max(2, layout.tile * 0.05);
  context.strokeStyle = colours.dark;
  context.stroke();

  drawPiecePipes(context, layout, piece, colours.light);
  // Gloss band along the top of the shape, clipped to it.
  context.save();
  tracePiece(context, layout, piece);
  context.clip("evenodd");
  const shine = context.createLinearGradient(0, top, 0, top + layout.tile * 0.5);
  shine.addColorStop(0, "rgba(255, 255, 255, 0.65)");
  shine.addColorStop(1, "rgba(255, 255, 255, 0)");
  context.fillStyle = shine;
  context.fillRect(layout.board.x, top, layout.board.width, layout.tile * 0.5);
  context.restore();

  // One emblem in the corner of the middle cell, clear of the pipe hub (as on the tiles).
  const middle = middleCell(cells);
  traceEmblem(
    context,
    colours.emblem,
    layout.board.x + (middle.column + EMBLEM_CORNER) * layout.tile,
    beltY(layout, middle.row) + EMBLEM_CORNER * layout.tile,
    layout.tile * 0.13,
  );
  context.fillStyle = "rgba(255, 255, 255, 0.95)";
  context.fill();
  context.lineWidth = 1.5;
  context.strokeStyle = colours.dark;
  context.stroke();
  context.restore();
}

export function drawBoard(
  context: Context,
  sim: Sim,
  layout: Layout,
  sprites: SpriteCache<SpriteSurface>,
  options: BoardDrawOptions,
): void {
  for (let row = 0; row < ROWS; row++) {
    const belt = sim.board.belts[row]!;
    drawRollers(context, layout, row);
    drawBeltBed(context, layout, row, belt.direction * belt.accumulator * layout.tile);
    drawBeltParts(context, sim, layout, sprites, options, row);
    drawBeltState(context, sim, layout, row, options.now);
  }
  for (const piece of sim.fixed.pieces) {
    const look = options.pieceLook(piece.id);
    drawPiece(context, layout, piece, look?.scale ?? 1, look?.alpha ?? 1);
  }
}

/** A sprite sheet of every look, for the dev page (greyscale check of the emblems). */
export function drawSpriteSheet(
  context: Context,
  sprites: SpriteCache<SpriteSurface>,
  tile: number,
  pixelRatio: number,
): void {
  const pixelSize = Math.round(tile * pixelRatio);
  for (let type = 0; type < 6; type++) {
    for (let edges = 0; edges < 16; edges++) {
      const sprite = sprites.get(`none:${type}:${edges}`, pixelSize);
      context.drawImage(sprite, edges * tile, type * tile, tile, tile);
    }
  }
  const extras = [
    "wildcard:-1:15",
    "blocker:-1:0",
    "bomb:0:5",
    "multiplier:1:10",
    "bomb:3:15",
    "multiplier:5:3",
  ];
  extras.forEach((key, index) =>
    context.drawImage(sprites.get(key, pixelSize), index * tile, 6 * tile, tile, tile),
  );
}
