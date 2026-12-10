// Chapter level generator: writes src/data/levels/chN/NN.json start layouts (no combination formed
// at the start) from the LEVELS table below. Stars are written as [1, 2]: run `npm run levels:check`
// and set them from the table (2 stars = bot median score, 3 stars = bot top-20 % score).
// Usage: node tools/levelGen.mjs src/data/levels   (overwrites every chapter-1 file)
import fs from "node:fs";
import path from "node:path";

const [outDir] = process.argv.slice(2);
// Board size (src/core/board.ts): 4 belts of 6 cells; the tutorial layer holds every cell.
const ROWS = 4;
const COLUMNS = 6;
const ALL_CELLS = ROWS * COLUMNS;
const TOP = 1,
  RIGHT = 2,
  BOTTOM = 4,
  LEFT = 8;
const BASE = {
  end: TOP,
  straight: TOP | BOTTOM,
  elbow: TOP | RIGHT,
  tee: TOP | RIGHT | LEFT,
  cross: 15,
};
const SHAPES = ["end", "straight", "elbow", "tee", "cross"];
const rotate = (mask) => ((mask << 1) | (mask >> 3)) & 15;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function weighted(random, weights) {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let roll = random() * total;
  for (let index = 0; index < weights.length; index++) {
    roll -= weights[index];
    if (roll < 0) return index;
  }
  return weights.length - 1;
}

// Largest linked same-type group on the start board (no wrap across the seam).
function largestGroup(grid) {
  const seen = new Set();
  let largest = 0;
  const at = (row, column) =>
    row >= 0 && row < ROWS && column >= 0 && column < COLUMNS ? grid[row][column] : null;
  const steps = [
    [TOP, -1, 0, BOTTOM],
    [RIGHT, 0, 1, LEFT],
    [BOTTOM, 1, 0, TOP],
    [LEFT, 0, -1, RIGHT],
  ];
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      if (!grid[row][column] || seen.has(row * COLUMNS + column)) continue;
      let size = 0;
      const stack = [[row, column]];
      seen.add(row * COLUMNS + column);
      while (stack.length) {
        const [r, c] = stack.pop();
        size++;
        const part = grid[r][c];
        for (const [side, dr, dc, back] of steps) {
          const other = at(r + dr, c + dc);
          if (!other || other.type !== part.type) continue;
          if (!(part.edges & side) || !(other.edges & back)) continue;
          const key = (r + dr) * COLUMNS + c + dc;
          if (seen.has(key)) continue;
          seen.add(key);
          stack.push([r + dr, c + dc]);
        }
      }
      largest = Math.max(largest, size);
    }
  }
  return largest;
}

function layoutFor(level, seed) {
  for (let attempt = 0; attempt < 500; attempt++) {
    const random = rng(seed * 101 + attempt);
    const grid = Array.from({ length: ROWS }, (_, row) =>
      Array.from({ length: COLUMNS }, (_, column) => {
        const pinned = level.pinned?.[row]?.[column];
        if (pinned !== undefined) return pinned;
        if (random() >= level.fill) return null;
        const shape =
          SHAPES[
            weighted(
              random,
              SHAPES.map((name) => level.shapes[name] ?? 0),
            )
          ];
        let edges = BASE[shape];
        for (let turn = Math.floor(random() * 4); turn > 0; turn--) edges = rotate(edges);
        return { type: Math.floor(random() * level.types), edges };
      }),
    );
    if (largestGroup(grid) < 3) {
      return grid.map((row) =>
        row.map((part) => (part ? `${part.type}${part.edges.toString(16)}` : ".")).join(" "),
      );
    }
  }
  throw new Error(`no layout for ${level.number}`);
}

const pin = (token) => ({ type: Number(token[0]), edges: parseInt(token[1], 16) });
const gentle = { end: 0, straight: 2, elbow: 3, tee: 1, cross: 0 };
const open = { end: 0, straight: 2, elbow: 3, tee: 2, cross: 0 };
const combos = (count, extra = {}) => ({ kind: "combos", count, ...extra });
const level = (time, speed, types, shapes, fill, goals, extra = {}) => ({
  time,
  speed,
  types,
  shapes,
  fill,
  goals,
  ...extra,
});
const hint = { boosters: ["hint"] };

// One level per line: time (s), belt speed [start, end], part types, shape weights, start fill,
// goals, extras (tutorial text, pinned start tiles, layoutSeed, capacity, boosters, boss).
// prettier-ignore
const LEVELS = [
  level(60, [0.25, 0.35], 2, gentle, 0.85, [combos(10)], { tutorial: "Tap a tile to turn it and close the pipe.", pinned: [[pin("02"), pin("0a"), pin("04")]] }),
  level(60, [0.4, 0.5], 2, gentle, 0.85, [combos(7)], { tutorial: "Some tiles need two or three taps to face the right way.", pinned: [[pin("12"), pin("15"), pin("12")]] }),
  level(60, [0.4, 0.55], 2, open, 0.9, [combos(12)], { tutorial: "Pipes link across belts too, where their ends meet." }),
  level(60, [0.45, 0.6], 3, open, 0.9, [combos(9)], { tutorial: "Combinations rise into the layer above the belts.", layoutSeed: 804 }),
  level(60, [0.45, 0.6], 3, open, 0.9, [combos(10)], { tutorial: "Parts that touch a raised piece's open pipe chain into it.", layoutSeed: 305 }),
  level(60, [0.5, 0.65], 3, open, 0.9, [combos(9)], { tutorial: "Hold a belt to pause it while you line things up." }),
  level(75, [0.5, 0.65], 3, open, 0.9, [combos(4, { type: 0 })], { tutorial: "Each combination turns its belts around.", layoutSeed: 207 }),
  level(65, [0.5, 0.7], 3, open, 1, [combos(12)], { tutorial: "Link 4 or more parts for a bigger score.", layoutSeed: 208 }),
  level(65, [0.5, 0.7], 3, open, 0.9, [combos(8)], { tutorial: "Combine again within 2 seconds to grow a streak." }),
  level(80, [0.55, 0.75], 3, open, 0.9, [combos(9)], { tutorial: "Put it all together!" }),
  level(70, [0.55, 0.75], 3, open, 0.9, [combos(7)], { capacity: 21 }),
  level(70, [0.55, 0.75], 3, open, 0.9, [combos(8)], { capacity: 21, ...hint }),
  level(70, [0.6, 0.85], 4, open, 0.9, [combos(6)], { capacity: 17, layoutSeed: 113, ...hint }),
  level(75, [0.55, 0.8], 3, open, 0.85, [combos(8)], { capacity: 19, ...hint }),
  level(65, [0.6, 0.8], 3, open, 0.9, [combos(4, { type: 1 })], { capacity: 18, ...hint }),
  level(65, [0.65, 0.9], 4, open, 1, [combos(8)], { capacity: 17, ...hint }),
  level(75, [0.6, 0.85], 3, open, 0.9, [combos(8)], { capacity: 18, layoutSeed: 117, ...hint }),
  level(65, [0.6, 0.85], 4, open, 1, [combos(4, { type: 2 })], { capacity: 18, ...hint }),
  level(70, [0.7, 0.95], 4, open, 1, [combos(9)], { capacity: 16, ...hint }),
  level(60, [0.7, 1.0], 4, open, 1, [combos(9)], { capacity: 16, boss: true, ...hint }),
];

fs.mkdirSync(path.join(outDir, "ch1"), { recursive: true });
LEVELS.forEach((level, index) => {
  const number = index + 1;
  const data = {
    id: `1-${number}`,
    chapter: 1,
    timeLimit: level.time,
    speedStart: level.speed[0],
    speedEnd: level.speed[1],
    reversals: Array.from({ length: ROWS }, () => null),
    spawn: {
      types: level.types,
      shapeWeights: { end: 0, straight: 0, elbow: 0, tee: 0, cross: 0, ...level.shapes },
    },
    layout: layoutFor({ ...level, number }, level.layoutSeed ?? number),
    capacity: level.capacity ?? ALL_CELLS,
    goals: level.goals,
    stars: [1, 2],
  };
  if (level.boosters) data.boosters = level.boosters;
  if (level.tutorial) data.tutorial = level.tutorial;
  if (level.boss) data.boss = true;
  const file = path.join(outDir, "ch1", `${String(number).padStart(2, "0")}.json`);
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
});
console.log(`wrote ${LEVELS.length} levels`);
