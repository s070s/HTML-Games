# Breakpoint - specification and manual

Written 2026-11-05 from the old tasklist, its handoff and the Claude memory notes. Where this file and the long decision log differ, the decision log (`Beat Em Up/REFERENCE-breakpoint.md`, Appendix C) has the detail and the newest dated entry wins.

## 1. Purpose and status

Breakpoint is a Modern Urban 3D fighting and brawler game that runs in a browser as one HTML file. It is meant to be uploaded to itch.io and played on phones (touch), gamepads and keyboards. The direction is a hybrid: keep the 1v1 fighter modes (Versus, Tournament, Training, Free Fight) and add multi-opponent brawler levels for the Arcade story. Lock-on serves both.

Status on 2026-11-05: 110 of 172 tasks are done, 62 are open (60 follow the Path of 19 stages, plus P11-02 and P15-03, which are placed in that order in `TASKS.md`). The game file is `Beat Em Up/breakpoint.html`, version string `1.0.0`, about 1,169,704 bytes (LF, BOM counted) of a 1,200,000 byte budget. The browser self-test last ran 497/497 passing, 0 skipped. `main` equals `origin/main` at `b5ab0dd`. The next task is **BP-P18-40**, the critical issue sweep.

## 2. Stack and versions

- One self-contained HTML file with inline JavaScript. No framework, no build step, no external library.
- WebGL renderer with instanced cube, sphere, cylinder and shard meshes. Textures only for fighters' faces.
- Web Audio API for all sound and music, generated in code (no sound files).
- Fixed 60 Hz simulation (`FIXED_DT = 1/60`), seeded random numbers (`makeRng`).
- Content-Security-Policy keeps `connect-src 'none'` and `img-src data:`. Online play uses WebRTC with no URL (stream by `srcObject`).
- Tests: a browser self-test in `Beat Em Up/breakpoint-tests.js`; a temp Node harness (may be gone).
- Test tools: Playwright with Chrome (`channel: 'chrome'`, flag `--enable-unsafe-swiftshader`), the `games` preview server (`python -m http.server 8765 --bind 127.0.0.1`, defined in the repo's `.claude/launch.json`).
- Persistent data in `localStorage` (`Progress`, key bindings with `KEYS_REVISION`, `CustomRoster` with `CUSTOM_STORE_VERSION = 2`, share codes with `SHARE_VERSION = 2`).
- No exact runtime version is fixed: the game targets current Chrome, Firefox and Safari (desktop, Android, iPhone).

## 3. Repository layout and key files

Repo: `C:\Users\GS\Desktop\Dev\HTML Games` (GitHub `s070s/HTML-Games`, branch `main`, no branches used). It also holds other games (Class Time Killer, IRON HORIZON, Finger Lickin Music) that this project does not touch.

| Path | What it is |
|---|---|
| `Beat Em Up/breakpoint.html` | The whole game. CRLF line endings with a BOM. |
| `Beat Em Up/breakpoint-tests.js` | Self-tests, loaded only when a self-test run is asked for. CRLF, no BOM. The game hands them its internals through `testApi()`. |
| `Beat Em Up/TASKLIST-breakpoint.md` | Old tasklist (3,141 lines). To be replaced by `TASKS.md` here. Its appendices move to `Beat Em Up/REFERENCE-breakpoint.md`. |
| `Beat Em Up/HANDOFF-breakpoint.md` | Old resume prompt. Archived here. |
| `.claude/launch.json`, `.claude/project-profile.md` | Preview server entry "games" (port 8765); push and check policy. |
| `Handoff.txt` (repo root) | The owner's own untracked file. Never commit or touch it. |

Baseline: tag `breakpoint-1.0.0-baseline` at commit `c760489` (the unchanged 1.0.0 game).

In this .claude/project folder: `HANDOFF.md` (owner rules, how to test), `SPEC.md` (this file), `TASKS.md` and `tasks/` (the full task list and the resume point), `project.json`, `Beat Em Up/REFERENCE-breakpoint.md` (decision log, research log, audit findings, original owner texts), `archive/` (old tasklist and handoff, read-only).

## 4. Architecture and data

- **Simulation**: fixed 60 Hz tick; all gameplay randomness goes through the seeded RNG; the same seed and inputs must give the same state (a prerequisite for online play and for replays). A Node-style headless runner (`BREAKPOINT.simulate(opts)`) plays AI against AI for balance numbers.
- **Fighters**: `ROSTER` (32 preset fighters: 6 original - KAI, MARA, BRUTUS, YUKI, DMITRI, ZERO - plus 26 new, two per style) and custom fighters made in the creator. Each has a style, 8 attributes (health, stamina, strength, speed, reach, defense, balance, recovery) with a 44-point budget, one defense type (Block or Sway), height and build scales, age, gender, and story settings (country, origin, goal, title).
- **Styles**: 16 martial arts styles in 7 families (the 7 original boxer, kickboxer, karateka, wrestler, judoka, brawler, capoeira, kept with the same ids so old saves work; 9 new). Moves are data tables (`MOVE_STYLE`, strike builders, `STRINGS` attack strings, throw sets, clinch moves).
- **Fighter states** include idle, walk, attack, block, sway, clinch, grapple, thrown, down, getup, stun, submissions.
- **Levels**: `ARENAS` has 8 levels: warehouse, dojo, pit (reworked originals) and rooftop, subway, garage, construction, club (new). Each has objects, destructible materials (wood, concrete, metal, glass, paper), items, hazards, waves, decks, stairs, scaffolds and a `ring` row for 1v1 variants (ring-out flag).
- **Fight setups**: 1v1 and brawls with N fighters (teams, slots, CPU or person, Even teams, clock), group AI with attack tokens, lock-on or soft facing, a camera that keeps the locked and nearest threats in view and never leaves the room.
- **Story**: data-driven beats chosen by Country, Origin and Goal; Arcade runs 7 stages (4 brawls, 3 duels); the run is saved in `Progress` as `arcadeRun`; final opponent ZERO (MARA when the player is ZERO).
- **Rendering and feedback**: quality presets low / medium / high with automatic scaling from a pixel budget, debris and destructible budgets per preset, `?perf` overlay.
- **Public test handle**: `window.BREAKPOINT` with `selfTest()`, `simulate(opts)`, `benchmark(seconds)`, `brawl([ids], {arena})`. The page has no `window`-level `UI` or `ROSTER_BY_ID`.

## 5. Features: done and planned

**Done (110 tasks, Phases 0-11, 13-15 partly, 17, 18 partly):**
- Controls on touch, gamepad and keyboard: press-to-attack with attack strings (Punch, Kick), Defend, Use, Lock, Grapple, Jump, Crouch; no dash; no extra on-screen clutter; optional auto-assist.
- Combat: one defense type per fighter (Block or Sway), perfect block, grabs with elbow and knee, submissions, optional heavy tackle, falling from heights, retuned hitstop and juggle limit, momentum gauge, sway that looks right (back lay-back and side slip).
- Multiple opponents: N fighters per scene, group AI, lock-on, local co-op up to 4, Players and teams setup, camera inside the room.
- 16 styles with distinct animations, 32 preset fighters, emotes and victory poses, weapon animations.
- Creator: fitness triangle, age, gender, face from photo, pre-drawn faces, expressions, story settings, share codes and custom store versions.
- Weapons, items and hazards with durability, disarm, pick up, throw, set down (one Use button: pick up, throw on release, hold 0.5 s to set down); items rest correctly on tables, sofas, car roofs and racks.
- 8 levels with verticality, 1v1 areas, whole-room 1v1 (ring only where the rules ask), persistent level state, debris budgets.
- Arcade story, progression, unlocks, mini cutscenes, results grade, Continue Arcade; Survival; Training; Free Fight; Versus.
- Tournament: bracket of 8 or 16, 1-4 people join, every entrant picks on the full fighter screen, saved bracket, readable on a phone.
- Feedback list (P13-01) and settings to reduce intense effects (P13-03); balance targets (P14-01); first size pass (P15-03).
- Player-facing text cleaned (P17-05), move list per current fighter (P17-04), CPU item-throw rate rule (P18-34), self-test runner that reports skips.

**Planned (open tasks, in this order - see `TASKS.md` for the exact IDs):** critical sweep P18-40; stamina rebalance P18-33; bugs (ground submissions, thrown bodies hitting others, crowd camera and stacking, fighting on raised ground); animation and style audits (P17-01/02/09/10); combat timing rules and movement speed; one Free Fight mode, difficulty in every CPU mode, Free Fight rules and presets; Arcade and Survival goons and allies; unique abilities and the ultimate; group attacks; environment interactions, start side, menu selection audit; fighter looks (Giorgi's ushanka, 32 detail pass); story rewrite; accessibility, X-factor, mobile release and price research; feedback implementation, sound and graphics passes; balance and AI tuning; online multiplayer (signaling by copy-paste, lockstep netcode, up to 4 peers, lobby); profiling and size; final audit, save migration test, help text and version bump; owner device checks.

After all tasklists (separate from this project's tasks): the MIDI soundtrack for Breakpoint, IRON HORIZON and Class Time Killer (waiting for the owner's files), a profiling script, then end audits (collisions / hitboxes, and performance on any device) of all four games.

## 6. Owner rules and decisions

Full owner rules: `HANDOFF.md`. Decision log: `Beat Em Up/REFERENCE-breakpoint.md` Appendix C (one entry per task ID, newest dated entry wins); the owner's decisions of the planning phase are in its first table.

Key standing decisions:
- Hybrid direction (1v1 modes plus brawler levels); WebRTC peer-to-peer online with copy-paste signaling, no server, no library.
- Theme: Modern Urban only. Mobile first. Up to 4 online and up to 4 local players.
- Keep editing `breakpoint.html` directly; self-tests live in `breakpoint-tests.js` (owner decision 2026-10-29).
- Size rule (owner 2026-11-02): as small as possible and as close to one file as possible; split into a zip for itch.io only at a wall. Budget 4,000,000 bytes (owner 2026-11-07, raised from 1,200,000; size changes load time only, not frame rate).
- "Keep things balanced"; every changed option is measured with the P0-06 runner against P14-01 targets.
- Friendly fire is a setting, off by default; a knocked-out player sits out until the fight ends (P4-07).
- Tips show once only. Hold-to-set-down is kept; Easy keeps its 90 s item window; stamina is next (owner delegated these on 2026-11-03).
- Each stage boss brings their own goons; at most 3 main-fighter bosses per run (owner 2026-11-04 00:30).
- Free Fight, Brawl and Co-op Brawl collapse into one Free Fight mode with rules presets (owner 2026-11-04 05:40).
- "Movement is too slow" (owner 2026-11-04 16:16): P18-01 starts at 20 percent faster.
- Owner device checks come last (Stage 19, P16-03).
- Usage stop: stop cleanly before 75% of weekly usage (set 2026-11-04 16:18).

## 7. How to set up, build, test, run and release

There is no setup or build step. Open `Beat Em Up/breakpoint.html` in a browser, or serve the repo.

**Run**: `preview_start {name:"games"}` (python http.server on port 8765), then `http://localhost:8765/Beat%20Em%20Up/breakpoint.html`. Never start servers from a shell. Close the "seed" tab.

**Browser self-test** (the gate): Playwright with Chrome, viewport 1280x720, accept dialogs, open the page with a fresh `?nocache=<value>`, wait 2500 ms, run `await window.BREAKPOINT.selfTest()` from the main menu. It returns `{ name, pass, detail }` entries; the summary reads "N passed, N failed, N skipped". If tests look stale, route both `breakpoint.html` and `breakpoint-tests.js` with `page.route(..., r => r.fulfill({ path: ..., contentType: ... }))` and check that the test count grew. Phone check: new context with viewport 390x844 (and 844x390), `hasTouch: true`, `isMobile: true`, `locator.tap()` on `[data-act=...]`. Reach screens by clicking `.screen.on [data-act="..."]`. Then `browser_close`, `preview_stop`, delete `.playwright-mcp` folders. Test browsers stay unmuted. Use TEMP and TMP under `<temp>/browser-profiles`.

**Headless Node harness** (fast; temp folder may be gone): `cd /c/Users/GS/AppData/Local/Temp/claude/bp6 && node extract.js "<path to breakpoint.html>" /tmp/claude/bpXX/x-out.js`, then `BP_FILTER="<regex>" timeout 900 node harness.js /tmp/claude/bpXX/x-out.js`. A full run expects exactly 17 failures (16 "needs the main menu", 1 "blank faces"). If the folder is gone, use the browser only, or recreate it.

**Balance and speed**: `BREAKPOINT.simulate(opts)` (AI vs AI, seeded), `BREAKPOINT.benchmark(seconds)` (P0-04 method: viewport 640x360, CDP CPU throttle 4, quality low), `?perf` overlay, `BREAKPOINT.brawl(['sora','pranee'], { arena: 'dojo' })` for a quick look.

**Size check**: LF bytes with BOM counted, via `node -e` (see `project.json`); must be at most 4,000,000.

**Commit and push**: commit by path with a message in the repo's style, no AI attribution. Push: `git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push -q origin main` (a plain push can pick the wrong login and fail with 403). A push deploys nothing (no CI, no Pages).

**Release**: no release process is written yet. Planned: itch.io from the single file (zip with `index.html` at its root only if the size rule hits a wall); GitHub Pages is not enabled (making it public needs the owner's OK); iPhone play = Safari Add to Home Screen. Release tasks: P16-01, P16-02, P16-04, then owner checks P16-03.

## 8. Conventions

- Match the existing code: style, naming, idioms, CRLF line endings; BOM on `breakpoint.html`. Edit with the Edit tool or node scripts with exact-count replaces; never `sed -i`.
- Data tables and shared generators beat hand-written duplicates (file size).
- Plain ASCII in code, data and text where possible.
- Task shape in the old list: Fact / DECIDE / Done when; DECIDE results are recorded in Appendix C before dependent work; RESEARCH results in Appendix B; audit findings in Appendix D.
- Each phase ends with: self-test passes, no console errors, low-spec performance not worse than baseline.
- Per batch: Sonnet implementer (effort high) then Opus reviewer (effort high) until PASS, then browser self-test, then tick, commit by path, push. Every review greps added lines for code hidden after `//`.
- A changed behaviour gets a self-test that fails on the old code.
- Tips and tutorials appear once only.

## 9. Gotchas

- `breakpoint.html` is CRLF + BOM; a Git Bash `sed -i` strips the CRLF.
- The `games` server may serve a cached `breakpoint.html` while `breakpoint-tests.js` loads fresh: always use a new `?nocache=` value and check the test count.
- The built-in preview pane stays at "Checking browser features..." and drops keys while hidden: use Playwright.
- The textured faces are drawn from the front only; a "blank face" in a screenshot is usually the back of a head.
- A Breakpoint agent once ran `taskkill /IM chrome.exe` and closed the owner's Chrome (2026-10-31). Briefs must forbid kills by image name and wait loops on `tasklist`.
- Share codes store indexes: new headwear, styles and fields are appended, never inserted.
- The self-test must run from the MENU state. Self-tests must not leak matches.
- Fingerprints change on purpose in Stage 5 and with later rule changes; re-record them once per task with the reason.
- Known lows: the Training dummy on a CPU level is not throttled by P18-34; a CPU walking to a melee item can take a nearer throwable and restart its window; an item on a stage-3 damaged block floats about 4 cm.
- P18-36: seeded brawls 1 to 12 show a long camera occlusion and body stacking; the tests currently use seed 6 only.
- Closing the page in the middle of an Arcade fight costs nothing, so Continue is then a free retry (known gap).

## 10. Open owner items

- Device checks (BP-P16-03, last): low-spec Android, iPhone, desktop keyboard, desktop gamepad, online 2 and 4 peers, plus the per-feature lines listed in that task.
- Owner gates inside tasks: the sample run of the story rewrite (P18-35 step 1), the X-factor pick (P18-14), reading the price estimate (P18-15).
- MIDI files and a track count (for the soundtrack after all tasklists).
- Class Time Killer P9-03 and IRON HORIZON P10-03 device checks belong to their own projects.
- Whether to enable GitHub Pages for iPhone play (makes the games public).

## 11. Glossary

- **Path**: the old tasklist's ordered list of open tasks in 19 stages; now the order in `TASKS.md`.
- **Appendix A-D**: original owner texts and coverage map (A), research log (B), decision log (C), audit findings (D) - in `Beat Em Up/REFERENCE-breakpoint.md`.
- **DECIDE / RESEARCH**: task kinds that produce a written decision or notes before implementation.
- **P0-04 method**: the low-spec performance check. **P0-06 runner**: headless AI vs AI (`BREAKPOINT.simulate`). **P14-01 targets**: balance bands.
- **Fingerprint**: a recorded state checksum of seeded runs that proves unchanged behaviour.
- **Sway / Block**: the two defense types. **Perfect block**: a 6-tick window after Defend.
- **Momentum gauge**: 0-100 gauge from damage dealt and taken; full gives a 5 s boost.
- **Use**: one button for pick up, throw (on release) and set down (hold 0.5 s).
- **Goons**: weaker creator characters that come in groups in Arcade brawls, themed after a stage boss.
- **Ring**: the bounded area of a level used by 1v1 modes (optional ring-out).
- **ZERO / MARA**: the final opponent (MARA when the player is ZERO).

## 12. Sources

- Memory (`~/.claude/projects/C--Users-GS-Desktop-Dev-HTML-Games/memory/`): `breakpoint-tasklist-program.md` (owner rules, stop history, workflow), `breakpoint-testing-and-tips.md` (self-test method, show-once tips, nocache gotcha), `games-single-file-size-rule.md` (size rule), `collision-hitbox-audit-at-end.md` (end audits), `test-browsers-unmuted.md`, `play-games-on-iphone.md`, `owner-picks-short-deadlines.md`.
- `Beat Em Up/TASKLIST-breakpoint.md` (sections 0-3, Path, phases, appendices) and `Beat Em Up/HANDOFF-breakpoint.md`, archived here.
- `HANDOFF.md` of this folder (2026-11-04 16:50) for state, how to test and owner rules.
- Repo: `.claude/launch.json`, `.claude/project-profile.md`, `git log`, constants read from `Beat Em Up/breakpoint.html` (`VERSION`, `ARENAS`, store versions) and its byte count on 2026-11-05.
