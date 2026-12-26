// Portrait layout (SPEC 2.1): the 4x6 board fills the width of a portrait play column in the
// lower part of the screen, within thumb reach; the HUD sits above it. On wide screens
// (desktop) the play column is centred and kept to a phone-like width.

import { COLUMNS as BOARD_COLUMNS, ROWS as BOARD_ROWS } from "../core/board";

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface Layout {
  /** The portrait column everything is drawn in. */
  column: Rect;
  board: Rect;
  hud: Rect;
  /** Edge length of one cell in CSS pixels. */
  tile: number;
  /** Space between two belts (the rollers' rails). */
  beltGap: number;
}

// The board size comes from the rules (one source of truth).
export { COLUMNS as BOARD_COLUMNS, ROWS as BOARD_ROWS } from "../core/board";
/** Side margin of the board inside the play column. */
const SIDE_MARGIN = 4;
/** The play column is at most this fraction of the screen height wide (desktop windows). */
const MAX_COLUMN_ASPECT = 0.6;
/** Space kept under the board for the thumb, as a share of the height (with a minimum). */
const THUMB_MARGIN_SHARE = 0.08;
const THUMB_MARGIN_MIN = 16;
/** The HUD needs at least this much height above the board. */
const HUD_MIN_HEIGHT = 96;
const HUD_BOARD_SPACING = 12;
const BELT_GAP_SHARE = 0.1;

export const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

export function computeLayout(width: number, height: number, insets: Insets = NO_INSETS): Layout {
  const usableWidth = Math.max(0, width - insets.left - insets.right);
  const usableHeight = Math.max(0, height - insets.top - insets.bottom);
  const columnWidth = Math.min(usableWidth, Math.floor(usableHeight * MAX_COLUMN_ASPECT));
  const columnX = insets.left + Math.floor((usableWidth - columnWidth) / 2);

  const tile = Math.max(1, Math.floor((columnWidth - 2 * SIDE_MARGIN) / BOARD_COLUMNS));
  const beltGap = Math.round(tile * BELT_GAP_SHARE);
  const boardWidth = tile * BOARD_COLUMNS;
  const boardHeight = tile * BOARD_ROWS + beltGap * (BOARD_ROWS - 1);

  const bottomLimit = height - insets.bottom;
  const wantedThumb = Math.max(THUMB_MARGIN_MIN, Math.round(height * THUMB_MARGIN_SHARE));
  // On short windows, shrink the thumb margin first so the HUD keeps its minimum height.
  const spaceForThumb = usableHeight - boardHeight - HUD_MIN_HEIGHT - HUD_BOARD_SPACING;
  const thumb = Math.max(0, Math.min(wantedThumb, spaceForThumb));

  const boardY = bottomLimit - thumb - boardHeight;
  const boardX = columnX + Math.floor((columnWidth - boardWidth) / 2);
  const hudY = insets.top;
  const hudHeight = Math.max(0, boardY - HUD_BOARD_SPACING - hudY);

  return {
    column: { x: columnX, y: insets.top, width: columnWidth, height: usableHeight },
    board: { x: boardX, y: boardY, width: boardWidth, height: boardHeight },
    hud: { x: columnX, y: hudY, width: columnWidth, height: hudHeight },
    tile,
    beltGap,
  };
}

/** Top-left corner of a cell (row, column) on screen. */
export function cellOrigin(layout: Layout, row: number, column: number): { x: number; y: number } {
  return {
    x: layout.board.x + column * layout.tile,
    y: layout.board.y + row * (layout.tile + layout.beltGap),
  };
}

/** The cell under a screen point, or null outside the board (gaps belong to no cell). */
export function cellAt(
  layout: Layout,
  x: number,
  y: number,
): { row: number; column: number } | null {
  const localX = x - layout.board.x;
  const localY = y - layout.board.y;
  if (localX < 0 || localY < 0 || localX >= layout.board.width || localY >= layout.board.height) {
    return null;
  }
  const column = Math.floor(localX / layout.tile);
  const pitch = layout.tile + layout.beltGap;
  const row = Math.floor(localY / pitch);
  // A touch in the rail gap counts for the nearer belt, so thin gaps never swallow a tap.
  const inGap = localY - row * pitch >= layout.tile;
  const nearestRow =
    inGap && localY - row * pitch - layout.tile > layout.beltGap / 2 ? row + 1 : row;
  return { row: Math.min(nearestRow, BOARD_ROWS - 1), column: Math.min(column, BOARD_COLUMNS - 1) };
}
