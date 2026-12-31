# Xhema spec

Status 2026-12-09: **locked** (questionnaire answers and four follow-up decisions, 2026-12-09). Changes go through the owner and are logged in section 6 with a date. Progression, economy and IAP numbers: `docs/PROGRESSION.md`.

## 1. Purpose and status
Mobile casual puzzle for Google Play (first) and the App Store (later): parts slide on four conveyor belts; the player turns parts so their pipe connectors link; linked groups rise into a fixed layer above the belts, and belt parts that later connect to a raised piece chain with it for multiplied points. Portrait, one-handed, offline, 1-3 minute levels, plus an Endless mode. Audience: puzzle enthusiasts. Free to play with in-app purchases and rewarded ads only.

Owner GDD requirements FR-01..FR-12 (2026-12-09) and how this spec meets them:

| ID | Requirement | Where |
|---|---|---|
| FR-01 | exactly three conveyor belts | 2.1 |
| FR-02 | each belt displays moving parts | 2.1, 4 |
| FR-03 | belt directions change | 2.2 |
| FR-04 | belts move in matching or different directions | 2.2 (independent reversals) |
| FR-05 | parts move with their belt | 2.1 |
| FR-06 | parts leaving one side reappear at the other | 2.1 (wrap) |
| FR-07 | the player turns parts (tap = quarter turn; was axis flips until 2026-12-10) | 2.4 |
| FR-08 | parts combine by rule | 2.5 |
| FR-09 | combinations rise from the belts | 2.6 |
| FR-10 | raised combinations stay fixed | 2.6 |
| FR-11 | parts adjacent to raised combinations combine further | 2.7 |
| FR-12 | further combinations score extra | 2.7, 2.8 |

## 2. Game rules (core)

### 2.1 Board and belts
- Board: 4 belts as horizontal rows (row 0 top, row 3 bottom) x 6 columns, all visible, filling the screen width (tile about 1/6 of the width, about 58-63 px on a 360-390 px phone). The board sits in the lower part of the screen, within thumb reach. (Owner change 2026-12-10: was 3 x 7, which left the space above the board empty.)
- Each belt has 6 slots. A slot holds one part or is empty. Belts move in whole-cell steps; logically every part is always on an integer slot, and rendering interpolates between steps.
- Wrap: a part stepping past column 5 re-enters at column 0 (and the reverse); the renderer draws the part on both edges while it crosses.
- Speed: each belt has a speed in cells per second (start about 1.0); within a level speed ramps linearly from `speedStart` to `speedEnd` (level data). A belt steps when its accumulator reaches 1 cell. Speed assist (setting) multiplies all speeds by 0.75, no score penalty.
- Simulation runs at a fixed step of 1/60 s, independent of frame rate, deterministic for a given seed and command list.

### 2.2 Direction changes
- Each belt has its own direction (+1 right, -1 left); belts reverse independently, so they may move the same or different ways.
- Triggers: (a) a per-belt timer, interval drawn from the level's range with the seeded RNG; (b) each combination: every belt that held a part of the combination reverses.
- Every reversal is announced 1.0 s ahead (arrows on the belt blink, a rising tone), then happens. A reversal already scheduled for a belt is not scheduled twice.
- Belt twists from chapter 3 on: speed pads (a belt section where parts step twice as fast) and portals (a part leaving a marked column of one belt continues on another belt; level data names the pairs).

### 2.3 Parts
- Square tiles. Each normal part has a type (4 at the start, up to 6 later) shown by colour plus a corner emblem (circle, triangle, square, diamond, star, hexagon), so colour is never the only cue.
- Each part has 4 edges (top, right, bottom, left), each open (pipe connector) or closed. Connector shapes: end (1 open), straight (2 opposite), elbow (2 adjacent), tee (3), cross (4). The pipe glyph on the tile shows the open edges.
- Special parts: wildcard (any type, all edges open); bomb (a typed part; when it combines it also clears the belt parts and blockers in its 4 neighbouring cells); blocker (grey, all edges closed, never combines, cleared when a combination happens in a neighbouring cell or by a bomb); multiplier (a typed part with an x2 badge; a combination containing it scores x2, several multiply).
- New parts: each level has a handcrafted opening sequence, then parts come from a seeded random draw with weights from the level data.
- Density: level data gives the start layout, including empty slots (medium density, about 5 of 6 slots filled). Slots emptied by combinations or chains get a new part on the belt's next step; start gaps travel with the belt and stay empty.

### 2.4 Turning (tap)
- A tap on a tile turns it a quarter turn clockwise (top -> right -> bottom -> left); four taps bring it back. Every shape except the cross changes with each tap (a straight swaps upright and flat). (Owner change 2026-12-10: was a swipe that mirrored the tile, which left straights unchanged.)
- A tap is a release within 300 ms that moved less than 24 px; a longer press is a belt hold, a longer move does nothing. The tap turns the part that was under the finger at touch-down, wherever its belt has carried it. Turning works while belts move, is unlimited and free, and affects only the touched part. Covered parts (under a raised piece) cannot be turned (the tile shakes).
- A turn that completes a combination combines at once.
- Hold (300 ms or more) on a belt pauses that belt while held, at most 3 s per hold, then 3 s cooldown for that belt (agent decision, 2026-12-09).

### 2.5 Combination
- Two orthogonally adjacent active parts link when both facing edges are open and they have the same type (a wildcard links to any type).
- A combination is a linked group of 3 or more parts of one type (wildcards count toward any one type). Groups are found by flood fill after every belt step, turn, spawn and booster.
- Links run along a belt (left/right) and across belts (up/down in the same column); since all parts sit on integer slots, columns always line up when the check runs.
- Combinations trigger automatically. A refused tap (covered part) gets a short shake, no penalty.
- If two groups form on the same check, both count, in reading order.

### 2.6 Raise and the fixed layer
- A combination's parts leave the belts and become one raised piece on the fixed layer: one merged shape covering exactly the screen cells the parts occupied, in the group's type colour. Its open boundary edges are the members' open edges that face a cell outside the piece. The piece keeps and shows every member's own pipes, joined where they connect, with one type emblem (owner change 2026-12-10).
- The fixed layer is a grid over the same 4x6 cells, drawn raised above the belts. Raised pieces never move. Belt slots under a raised piece are covered: their parts keep moving but are inactive (no flip, no link) until they come out.
- Capacity: `capacity` cells (level data, default 14 of 24). When a raise makes covered cells reach capacity:
  - in levels: the level fails;
  - in Endless: big clear: every raised piece clears, scoring 5 points per cell, then the penalty: one of 3 shields is lost; the run ends when the layer fills with no shield left.

### 2.7 Chaining
- An active belt part next to a raised piece (4-neighbour, no diagonals) chains with it when the part has the piece's type (or is a wildcard) and the facing edges of both are open.
- A chain clears the raised piece plus the touching belt part and every belt part linked to it (same rule as 2.5). Cleared belt slots respawn; the covered cells are freed.
- Chaining is automatic. Raised pieces clear only by chaining (or Endless big clear). Belt parts never chain with each other through a raised piece, and raised pieces do not chain with each other.

### 2.8 Scoring
- Points for n parts cleared at once: 5 x n x (n - 1) (3 = 30, 4 = 60, 5 = 100, 6 = 150, 7 = 210). For a chain, n counts the raised piece's parts plus the belt parts.
- Chain multiplier: the k-th chain in a row scores x(k + 1) (x2, x3, x4 ...). The run resets when 2.0 s pass with no chain.
- Quick succession: each combination or chain within 2.0 s of the previous one adds +0.25 to a streak multiplier (max x2.0); it resets after 2.0 s with none.
- Multiplier parts: x2 each. No bonus for few taps.
- Score shows as floating numbers at the clear plus the running total. Personal bests only (per level, Endless best).

### 2.9 Levels, goals, win and fail
- Modes from launch: 100 handcrafted levels in 5 chapters of 20, and Endless (available from the start).
- Level limit: time (60-150 s from level data). Goals (one or more per level): reach a score; make N combinations of a given type or size; clear all blockers.
- Win: every goal met before time runs out; the level ends at once. Stars: 1 = win; 2 and 3 = score thresholds in level data.
- Fail: time runs out, or the fixed layer reaches capacity. Continue offer after a fail: +20 s (or, after a full layer, the 4 oldest raised pieces cleared) for gems or a rewarded ad, once per attempt for the ad.
- Difficulty: fixed saw-tooth (easy, easy, hard, easy ...); every 10th level is a hard "boss" level; the first 10 levels are the tutorial and cannot be failed by the layer filling (capacity 24, the whole board).
- Chapters, each introducing one mechanic and one booster:
  1. Basics: turn, link, raise, chain; booster Hint.
  2. Timed reversals and blockers; booster Slow belts.
  3. Bombs, multipliers, speed pads; booster Freeze belt.
  4. Portals, wildcards, 5 types; booster Wildcard part.
  5. Everything, 6 types, faster ramps; booster Undo.
- Levels are authored by Claude as JSON data files. Every level must pass the level checker (an automated player in the test suite) for solvability and star thresholds before it ships.
- Endless: speed ramps all run, 3 shields, part types grow from 4 to 6 over time, personal best only.

### 2.10 Boosters (in-level unless noted)
- Hint: highlights the tile whose fewest taps (1-3) complete a combination (or one chain), with the number of taps.
- Slow belts: all belts at half speed for 10 s. Also usable before a level (first 15 s).
- Freeze belt: one chosen belt stops for 8 s.
- Wildcard part: places a wildcard into a chosen active slot. Also usable before a level (placed at the start).
- Undo: restores the board as it was just before the last combination (timer not restored).
- Mega rotate ("Extra flip" in the questionnaire; was Mega flip until 2026-12-10): turns all four parts of a column a quarter turn at once. Taps themselves stay unlimited; this replaces the meaningless "extra flip" (agent decision, 2026-12-09). Unlocks at player XP level 10.

## 3. Repository layout and key files
Folder `C:\Users\GS\Desktop\Dev\HTML Games\Xhema`, tracked in the HTML Games git repo (`s070s/HTML-Games`):
```
src/core/       pure rules, no DOM: rng.ts, part.ts (edges, turn), belt.ts (slots, step, wrap, speed),
                board.ts (3 belts + fixed layer), links.ts (link + flood fill), fixedLayer.ts (raise, cover,
                capacity), chain.ts, scoring.ts, reversal.ts (timers, telegraph), level.ts (goals, win/fail),
                sim.ts (fixed-step tick, commands, events), boosters.ts, snapshot.ts (undo)
src/meta/       save.ts (versioned, migrations), progression.ts (stars, chapters, XP), economy.ts, missions.ts,
                streak.ts, chests.ts, collection.ts, season.ts, events.ts, clock.ts (injected time, tamper guard)
src/iap/        store.ts (interface), cdvPurchaseStore.ts, mockStore.ts, catalog.ts
src/ads/        rewarded.ts (interface), admobRewarded.ts, mockRewarded.ts, consent.ts
src/render/     canvas renderer, tile sprite cache, belt/fixed-layer drawing, tweens, particles, camera + safe area
src/audio/      synth.ts (Web Audio), music.ts (major-key ambient), sfx.ts
src/input/      gestures.ts (tap, hold) -> commands
src/ui/         DOM/CSS screens: title, map, level intro, HUD, pause, results, shop, album, season, settings
src/platform/   Capacitor bridges: storage, haptics, lifecycle, back button, local notifications
src/data/       levels/ch1..ch5/*.json, endless.json, economy.json, skins.json, missions.json, events.json, season.json
tools/          level checker CLI, icon export
tests/unit/     Vitest, mirrors src/
tests/e2e/      Playwright on the web build
android/        Capacitor-generated (P8); ios/ later
```
Rule: `src/core` and `src/meta` import nothing from DOM, rendering, audio or platform code; time and randomness are injected.

## 4. Architecture and data
- `sim.ts` owns the board state and advances in fixed 1/60 s steps. Input becomes commands (`rotate`, `holdStart`, `holdEnd`, `booster`) with a tick number; the sim emits events (`step`, `combo`, `raise`, `chain`, `reverseWarn`, `reverse`, `spawn`, `clear`, `fail`, `win`) that drive rendering, audio and haptics. Same seed + same commands = same result (tests, replays, level checker).
- Level data (JSON): id, chapter, timeLimit, speedStart, speedEnd, reversal interval range per belt, types, weights, start layout (4x6 slots with part type, edges, special), opening sequence, capacity, goals, star thresholds, twists (pads, portals), boosters allowed.
- Save: one versioned JSON document in Capacitor Preferences (localStorage on the web), with migrations and a backup copy; written on level end, purchase and settings change.
- Purchases: cordova-plugin-purchase through `store.ts`; entitlements stored locally, refreshed from the store on start; Restore button.
- Ads: AdMob rewarded only, through `rewarded.ts`; Google UMP consent before ads in the EU.
- Web build (itch.io demo): same game, mock store and no ads, purchase UI hidden.

## 5. Features: done and planned
- Done: P0 scaffold (Vite 8, TypeScript, Vitest, Prettier); P1 core rules in `src/core` (rng, part, belt, reversal, board, links, fixedLayer, chain, specials, scoring, level, events, sim, endless, snapshot, boosters, twists); Endless numbers in `src/data/endless.json`.
- Done 2026-12-10, P2 and P3 (first playable 0.2.1 on itch.io):
  - Drawing: canvas renderer (`src/render`: layout, tiles, board, fx, shapes, tweens, renderer).
  - Input and screens: tap/hold gestures (`src/input/gestures.ts`); HUD, pause, title, level list, results, Endless run-over (`src/ui`).
  - Flow and save: pure screen flow (`src/ui/flow.ts`), mini save (`src/meta/miniSave.ts`).
  - Dev tools: test hooks and the `?dev=1` overlay (`src/dev/hooks.ts`, dev server and e2e build only).
  - Levels: hint bot (`src/core/bot.ts`), level checker (`npm run levels:check`), chapter 1 levels 1-20 (`src/data/levels/ch1`, made with `tools/levelGen.mjs`).
  - Tests: unit tests (`npm test`), 5 Playwright smoke tests (`npm run test:e2e`).
- Done 2026-12-10, owner feedback on 0.2.1 (version 0.3.0):
  - Board 4 belts x 6 columns (2.1); tap turns a tile a quarter turn clockwise (2.4); raised pieces keep and show their tiles' pipes (2.6).
  - Audio (XH-P4-01..04, `src/audio`): Web Audio synth with a voice cap, seeded major-key music, sound effects per sim event (chain notes rise a semitone per link, capped), mute + music and sound volumes saved under `xhema.audio`, silent while the page is hidden.
- Phases (tasks in TASKS.md): P0 scaffold; P1 core rules; P2 render and input; P3 game loop, levels 1-20, level checker (first playable, web link); P4 audio, haptics, effects, Aero look; P5 meta progression; P6 economy and boosters; P7 IAP and rewarded ads; P8 levels 21-100 and Endless tuning; P9 settings, accessibility, save hardening; P10 Android build and Play internal test; P11 store listing and soft launch; P12 iOS (blocked until a Mac).
- Check-in with the owner after each phase (web link for play-testing at each milestone).

## 6. Owner rules and decisions
- 2026-12-09: handoff files live in `C:\Users\GS\Desktop\Dev\HTML Games\.claude\project\Xhema`.
- 2026-12-09: engine HTML/TypeScript + Capacitor (not Godot); TypeScript.
- 2026-12-09: Android first, iOS later.
- 2026-12-09: no git at all: no `git init`, no commits, no git commands (replaced 2026-12-10, next line).
- 2026-12-10: Xhema is an HTML game: the code moved from `Dev\Xhema` to `Dev\HTML Games\Xhema` and is tracked in the HTML Games repo (`s070s/HTML-Games`); commits by path as s070s, push only after the owner's go.
- 2026-12-09 questionnaire (125 answers, full JSON in `docs/questionnaire-answers.json`): puzzle enthusiasts; 1-3 min levels; mild pressure; portrait, one-handed; square tiles, colour + emblem, pipe connectors, mirror H/V; 3+ linked parts combine automatically; 3 horizontal belts of 7 cells; timer and combination reversals with 1 s warning; hold to pause a belt; fixed layer overlaid above the belts, limited; time-limited levels; 100 levels in 5 chapters + Endless from the start; levels made by Claude; full meta set (map, stars, chests, XP, streak, missions, album, seasons, weekly events, opt-in notifications); coins + gems, no lives, 6 boosters; IAP from the first release; rewarded ads only (AdMob); art drawn in code; synthesized music in major keys; English only at launch; fully offline, local saves, no backend, no analytics, no crash reports; PEGI 3; itch.io web demo; soft launch then worldwide; check-in after each phase; monetisation added once the core is fun.
- 2026-12-09 follow-ups: fixed layer full = fail in levels, big clear + shield penalty in Endless; 7 cells at full width; tap does nothing, swipes flip; look = "Aero factory" (glossy aqua-glass tiles with bubble highlights, chrome rollers, sky-blue gradients, soft green accents, 2000s Frutiger Aero).
- Agent decisions (2026-12-09, owner may veto): belt hold-pause max 3 s + 3 s cooldown; "Extra flip" booster becomes Mega flip (column mirror); "Remove ads" becomes a No-ads pass that grants rewarded-ad rewards without watching (there are no forced ads); chapter mechanic and booster order in 2.9; interstitial answer M3 unused because ads are rewarded only.
- Agent decisions in P1 (2026-12-09, owner may veto):
  - Win beats fail in the same tick: a raise that both meets the goals and fills the layer, or a clear on the last tick, wins.
  - Capacity 24, the whole board (tutorial levels 1-10), never fails by a full layer (was 21 on the 3x7 board).
  - Undo goes back to the start of the tick in which the last combination formed (before the turn or belt step that caused it), restores score and goal progress too (no point farming), never the timer; belts then need a full cell of travel before the next step. One undo level.
  - A wildcard joining two possible groups goes to the larger one (tie: the one first in reading order); wildcards alone can form a group.
  - Parts cleared by a bomb blast or blockers cleared next to a clear score no points (they count for the clear-blockers goal); a blast never sets off another bomb.
  - Chains score but do not reverse belts and do not count toward "N combinations" goals.
  - Speed pads: a belt with a pad steps twice as fast as a whole (parts on a ring cannot overtake); the pad columns only mark where chevrons are drawn.
  - Portals: a part wrapping out of belt A arrives in belt B at the same entry column and the part there takes its place on A.
  - Pre-level Wildcard lands in the middle cell (row 1, column 3).
  - Endless placeholders (tuned in P8 with the level checker): speed 0.8 -> 2.4 cells/s over 6 min, 5 types at 2 min, 6 at 4 min, reversal intervals 8-15 s.
- Agent decisions in P2-P3 (2026-12-10, owner may veto; see `docs/PLAYTEST-P3.md`):
  - Reversing a belt snaps its parts back onto whole cells.
  - Stir: a board with no combination or chain for 8 s gets one random uncovered part (never a blocker) replaced by a new one, then one every 2 s until something combines. Without it, boards with no possible combination stayed frozen for good.
  - Endless layer capacity shrinks from 18 to 4 cells over the first 15 minutes (was 14 -> 4 over 10 min on the 3x7 board) (`capacityEnd`, `capacityRampSeconds` in `endless.json`); chains kept the layer empty, so runs never ended. Endless uses open shapes (no end caps) and a denser start.
  - Level files may write rows as text (`"02 0a . B W"`: type digit + edge-mask hex digit, optional b/m suffix).
  - Level design: full boards (85-100 %) with open pipe shapes; sparse boards and end caps stall. Since 0.3.0 level boards have no crosses: with four belts shearing past each other, crosses linked so often that idle play won.
  - Level checker (20 seeds): bot win rate tutorial >= 90 %, normal >= 60 %, boss >= 30 %; a player who never taps wins at most 10 %; no level starts with a formed combination.
  - Stars: 2 = the bot's median score, 3 = its top-20 % score.
  - Test hooks (`window.__xhema`) exist only in the dev server and the `--mode e2e` build (`dist-e2e`), never in the store build.
- Owner changes 2026-12-10 (feedback on 0.2.1): board 4 x 6 (was 3 x 7); tap = quarter turn clockwise, swipes do nothing (was swipe = mirror, tap = nothing); raised pieces show their pipes with one emblem; audio now (effects, music, mute) instead of in P4.
- Agent decisions 2026-12-10 (owner may veto): the "Mega flip" booster becomes Mega rotate (turns a column once); the hint names the tile and the number of taps (1-3); the bot taps 3 times a second; the pre-level Wildcard still lands on row 1, column 3.
- Global rules: no CI/CD, every check local; test-first for every feature.

## 7. How to set up, build, test, run and release
- Node 26 (mise). Package manager npm (package-lock.json).
- Commands: `npm run dev` (Vite dev server, via the preview tool `.claude/launch.json` "xhema-dev"), `npm run build`, `npm run typecheck`, `npm test` (Vitest, ~5 s), `npm run test:e2e` (Playwright on the e2e build, ~12 s), `npm run levels:check` (level checker, ~45 s; `LEVEL_IDS=1-4,1-5` checks only those).
- Level tuning: edit the table in `tools/levelGen.mjs`, run `node tools/levelGen.mjs src/data/levels`, then `npm run levels:check`, then set the stars from its table.
- Android (P10): Android Studio + SDK + JDK, `npx cap sync android`, signed AAB; Play internal test track (owner signs in and uploads).

## 8. Conventions
- TypeScript strict; ES modules; 2-space indent, LF, UTF-8 (`.editorconfig`); Prettier defaults; file names camelCase.ts; one module per rule area; named constants for tunables (or data files); no `any`.
- Tests mirror `src/` under `tests/unit`, named `<module>.test.ts`; time zone pinned to UTC in the test config.

## 9. Risks and gotchas
- WebView performance on 2 GB phones: pre-render tile sprites to offscreen canvases, pool particles, cap effects, measure on a real low-end phone in P4/P10.
- Swipes on 50 px tiles: generous hit areas (the whole cell plus the belt's height), dominant-axis detection, and no tap action reduce mistakes.
- Store rules: PEGI 3 content rating with IAP and ads; set the Play target audience to 13+ so the Families policy does not apply; restore purchases on iOS; no paid random rewards.
- Seasons, events and streaks run offline from the device date: guard against clock changes (`clock.ts`).
- iOS needs macOS + Xcode.

## 10. Open questions for the owner
- 2026-12-10: after play-testing 0.3.0, keep or change the stir rule, the shrinking Endless layer and the no-cross level boards (section 6, `docs/PLAYTEST-P3.md`).
