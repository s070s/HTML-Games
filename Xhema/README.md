# Xhema

Abstract conveyor combination puzzle for phones: four belts carry pipe tiles; tap to turn them, link three or more, raise them into the fixed layer, and chain belt tiles into raised pieces. Built as a TypeScript web game (Vite) and wrapped for Android and iOS with Capacitor.

Spec, tasks and resume point live outside this folder, from the repo root: `.claude\project\Xhema\` (`SPEC.md`, `TASKS.md`, `HANDOFF.md`).

## Setup
- Node 26 (mise), npm.
- `npm install`

## Commands
| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server on port 5180 (sessions start it through the preview tool: `xhema-dev`) |
| `npm run build` | type check, then production build into `dist/` (relative paths) |
| `npm run preview` | serve `dist/` on port 5181 |
| `npm run typecheck` | TypeScript strict check |
| `npm test` | Vitest unit tests (`tests/unit`, time zone UTC); one file: `npm test -- tests/unit/core/belt.test.ts` |
| `npm run test:e2e` | Playwright smoke tests on the e2e build (`dist-e2e/`, with the `window.__xhema` test hooks) |
| `npm run levels:check` | level checker: an automated player and an idle player over 20 seeds per level; `LEVEL_IDS=1-4` checks one level |
| `node tools/levelGen.mjs src/data/levels` | regenerates the chapter 1 level files from the table in the script (stars reset; set them from `levels:check`) |
| `npm run format` | Prettier on the TypeScript sources and tools |

Dev-server pages: `?dev=1` shows frame times and recent events; `?sprites=1` (add `&grey=1`) shows every tile look.

## Layout
| Folder | Contents |
|---|---|
| `src/core` | game rules, no DOM: belts, parts, links, fixed layer, chains, scoring, levels, simulation |
| `src/meta` | progression, economy, missions, streaks, seasons, saves |
| `src/iap`, `src/ads` | store and rewarded-ad adapters behind interfaces |
| `src/render`, `src/audio`, `src/input`, `src/ui` | canvas drawing, synthesized sound, gestures, DOM screens |
| `src/platform` | Capacitor bridges (storage, haptics, lifecycle, notifications) |
| `src/data` | levels and tuning tables (JSON) |
| `src/dev` | test hooks and dev pages (dev server and e2e build only) |
| `tests/unit` | Vitest tests mirroring `src/` |
| `tests/e2e` | Playwright smoke tests |
| `tools` | level checker and level generator |

## Rules
- Lives in the HTML Games repo under `Xhema/`; commits touch only this folder.
- Test-first: list the edge cases, write the tests, then the code.
- `src/core` and `src/meta` import nothing from the DOM, rendering, audio or platform code.
