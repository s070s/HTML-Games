import { describe, expect, it } from "vitest";
import { cellAt, cellOrigin, computeLayout, type Insets } from "../../../src/render/layout";

const NOTCH: Insets = { top: 47, right: 0, bottom: 34, left: 0 };

const SCREENS: Array<[string, number, number, Insets]> = [
  ["320x568 small phone", 320, 568, { top: 20, right: 0, bottom: 0, left: 0 }],
  ["360x800 Android", 360, 800, { top: 24, right: 0, bottom: 16, left: 0 }],
  ["390x844 notch", 390, 844, NOTCH],
  ["430x932 tall notch", 430, 932, { top: 59, right: 0, bottom: 34, left: 0 }],
  ["1280x800 desktop", 1280, 800, { top: 0, right: 0, bottom: 0, left: 0 }],
];

describe.each(SCREENS)("layout on %s", (_name, width, height, insets) => {
  const layout = computeLayout(width, height, insets);

  it("uses whole-pixel tiles of at least 44 px and floor(boardWidth / 6)", () => {
    expect(Number.isInteger(layout.tile)).toBe(true);
    expect(layout.tile).toBeGreaterThanOrEqual(44);
    expect(layout.tile).toBe(Math.floor(layout.board.width / 6));
  });

  it("keeps the board inside the screen, above the bottom safe area", () => {
    expect(layout.board.x).toBeGreaterThanOrEqual(insets.left);
    expect(layout.board.x + layout.board.width).toBeLessThanOrEqual(width - insets.right);
    expect(layout.board.y + layout.board.height).toBeLessThanOrEqual(height - insets.bottom);
  });

  it("puts the board in the lower half and the HUD above it", () => {
    expect(layout.board.y + layout.board.height / 2).toBeGreaterThan(height / 2);
    expect(layout.hud.y).toBe(insets.top);
    expect(layout.hud.y + layout.hud.height).toBeLessThanOrEqual(layout.board.y);
    expect(layout.hud.height).toBeGreaterThanOrEqual(96);
  });

  it("fills the play column's width (minus small margins)", () => {
    expect(layout.column.width - layout.board.width).toBeLessThanOrEqual(8 + 6);
  });
});

describe("tile size on each screen", () => {
  // tile = floor((column width - 2 x 4 px margin) / 6); the column is at most 0.6 x usable height.
  const EXPECTED: Array<[number, number, Insets, number, number]> = [
    [320, 568, SCREENS[0]![3], 320, 52],
    [360, 800, SCREENS[1]![3], 360, 58],
    [390, 844, NOTCH, 390, 63],
    [430, 932, SCREENS[3]![3], 430, 70],
    [1280, 800, SCREENS[4]![3], 480, 78],
  ];
  it.each(EXPECTED)(
    "%i x %i gives a %i px column and tiles",
    (width, height, insets, column, tile) => {
      const layout = computeLayout(width, height, insets);
      expect(layout.column.width).toBe(column);
      expect(layout.tile).toBe(tile);
      expect(layout.board.width).toBe(tile * 6);
    },
  );
});

describe("layout details", () => {
  it("leaves a thumb margin under the board on a phone", () => {
    const layout = computeLayout(390, 844, NOTCH);
    const gapBelow = 844 - NOTCH.bottom - (layout.board.y + layout.board.height);
    expect(gapBelow).toBeGreaterThanOrEqual(16);
  });

  it("keeps the board phone-sized and centred on a desktop window", () => {
    const layout = computeLayout(1280, 800);
    expect(layout.column.width).toBeLessThanOrEqual(480);
    const centre = layout.board.x + layout.board.width / 2;
    expect(Math.abs(centre - 640)).toBeLessThanOrEqual(4);
  });

  it("shrinks the thumb margin before the HUD on very short windows", () => {
    const layout = computeLayout(400, 360);
    expect(layout.hud.height).toBeGreaterThanOrEqual(96);
    expect(layout.board.y + layout.board.height).toBeLessThanOrEqual(360);
  });

  it("changes with orientation and resize", () => {
    expect(computeLayout(844, 390).tile).toBeLessThan(computeLayout(390, 844).tile);
  });
});

describe("cellAt and cellOrigin", () => {
  const layout = computeLayout(390, 844, NOTCH);

  it("maps the centre of each cell back to that cell", () => {
    for (let row = 0; row < 4; row++) {
      for (let column = 0; column < 6; column++) {
        const origin = cellOrigin(layout, row, column);
        const half = layout.tile / 2;
        expect(cellAt(layout, origin.x + half, origin.y + half)).toEqual({ row, column });
      }
    }
  });

  it("returns null outside the board", () => {
    expect(cellAt(layout, layout.board.x - 1, layout.board.y + 5)).toBeNull();
    expect(cellAt(layout, layout.board.x + 5, layout.board.y - 1)).toBeNull();
    expect(cellAt(layout, layout.board.x + 5, layout.board.y + layout.board.height)).toBeNull();
  });

  it("gives a touch in the rail gap to the nearer belt", () => {
    const top = cellOrigin(layout, 0, 0);
    const justBelow = top.y + layout.tile + 1;
    const justAbove = top.y + layout.tile + layout.beltGap - 1;
    expect(cellAt(layout, top.x + 5, justBelow)?.row).toBe(0);
    expect(cellAt(layout, top.x + 5, justAbove)?.row).toBe(1);
  });
});
