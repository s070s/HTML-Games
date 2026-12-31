# CLASS TIME KILLER - specification and manual

Plain-English description of the game and of the work left. Facts come from the old tasklist, the build ledger, the repo docs and Claude memory (section 12). Task IDs use the prefix `CTK-` in `TASKS.md` (for example `CTK-P8-04` is the old `P8-04`). The binding requirement list (IDs like `MOV-001`) is `ClassTimeKiller/docs/SPECIFICATION.md`; the code contracts are `docs/ARCHITECTURE.md`; decision and measurement details are in `ClassTimeKiller/REFERENCE-Class Time Killer.md`.

## 1. Purpose and status

Class Time Killer is an offline first-person shooter that runs in a web browser against computer-controlled bots. There is no network, account, telemetry, ad or purchase. It is one self-contained HTML file with procedural geometry and synthesized sound (no downloaded assets), made for desktop (keyboard / mouse or gamepad) and for phones and tablets (touch), including low-spec Android phones and iPhones in landscape. The owner wants it on itch.io and on an iPhone. Pillar priority: 60 fps minimum, then fair readable bots, fast menus, breadth, visual polish (VIS-007).

Status on 2026-11-05: 38 of 48 tasks done, 10 open (3 waiting on the owner). The game was built in one push on 2026-10-22/23 (build ledger), then reworked by the 2026-10-29 tasklist (an audit, bug fixes, a distinct weapon roster, redesigned modes and menus, a touch layout, reload and melee animations, feedback and a balance run). Phases 0 to 7 and P8-01 to P8-03 are done and ticked. P8-04 (the balance run) has three passes in the tree and is not ticked. Open: P8-04, a known-limits check (FIX-01), the final audit (P9-01), the 0.1.0 save migration test (P9-02), release texts and VERSION bump (P9-04), the owner's device test (P9-03) and its HTTPS host (OWN-01), then the end audits and the MIDI soundtrack. Last full self-test: 6860 of 6860 (2026-10-30).

## 2. Stack and versions

- One HTML file, `ClassTimeKiller/ClassTimeKiller.html` (2,363,106 bytes): plain JavaScript, WebGL2, Web Audio, `localStorage`. No libraries, no ES module imports, no `fetch` / XHR / `eval`, no external requests; runs from `file://`. Phones load the same file from a static web server (iOS Safari cannot open local HTML; use HTTPS for gyro, wake lock, persistent storage and the Home Screen app).
- Source: `src/shell.html` and 171 `src/*.js` files joined by file-name order by `tools/build.mjs` (Node, no dependencies) into one script in one IIFE. The shipped build leaves out the self-test blocks (`20b-*`), blank and comment-only lines and end-of-line `//` comments and indents with tabs; `ClassTimeKiller.test.html` (git-ignored, about 3.5 MB) keeps them. The build fails above 3.5 MB (D07), warns above 3.0 MB.
- Versions in code: `VERSION = '0.1.0'` (`src/01-core.js`), `SAVE_VERSION = 1` (`src/04-save.js`), `CONTROLS_VERSION = 2`, `PROGRESS_VERSION = 2` (`src/15a-progress.js`), `MAPEDIT_CODE_VERSION = 1`. Save key `ctk.save.v1` (backup `ctk.save.bak`), at most 1 MB.
- Tools (all `tools/*.mjs`, start Chrome through `cdp.mjs`): `build`, `selftest`, `perf`, `balance`, `balance-plan`, `balance-summary`, `balance-summary-others`. Target browsers: current Chrome, Edge, Firefox, iOS Safari 16+ (PLT-004). The test tools were also run in Firefox and WebKit (iPhone emulation) in October with Playwright kept outside the repo.
- Git: repo `s070s/HTML-Games`, branch `main` only. No `package.json`, no CI, no GitHub Pages.

## 3. Repository layout and key files

- `ClassTimeKiller/ClassTimeKiller.html`: the shipped game (generated; only the coordinator rebuilds and commits it).
- `ClassTimeKiller/ClassTimeKiller.test.html`: the test build (generated, git-ignored, what the test tools load).
- `ClassTimeKiller/src/`: the source, 172 files. Names `NN-name.js`; `NNa-…`, `NNb-…` are add-on files of section `NN`; data catalogues `03a`…`03s`; tests `20b-test-<area>.js` (about 40 files).
- `ClassTimeKiller/tools/`: `build.mjs`, `selftest.mjs`, `perf.mjs`, `cdp.mjs` (headless Chrome driver), `balance*.mjs`.
- `ClassTimeKiller/docs/`: `SPECIFICATION.md` (binding requirements, IDs by prefix VIS PLT PERF DATA INP MOV HP WPN GAD ABL PWR ECO MODE MUT DIF BOT NPC MAP PRG UI ACC AUD REN ARC), `ARCHITECTURE.md`, `LIVE-TESTS.md` (live tests `LT-C/H/M/L-###`, device matrix D1 to D8, release gate), `PERFORMANCE.md` (the historic build order, `IMPLEMENTATION-STEPS.md`, moved to `.claude/project/ClassTimeKiller/docs/`), `api/*.md` (18 per-area contracts).
- `ClassTimeKiller/research/`: 28 notes on reference shooters (design inspiration only; reference names never appear in `src/`).
- `ClassTimeKiller/README.md`: play, develop and iPhone/iPad notes.
- `ClassTimeKiller/REFERENCE-Class Time Killer.md` (in the repo): owner decisions, the coverage map of the original ideas, Appendix C (decision log) and Appendix D (audit findings).
- `ClassTimeKiller/TASKLIST-Class Time Killer.md`: retired; its tasks are in `.claude/project/ClassTimeKiller/TASKS.md` and the coordinator deletes it.
- Repo root: `.claude/launch.json`, `.claude/project-profile.md`, the other games (`Beat Em Up/`, `Mech Flight Sim/`, `Finger Lickin Music/`; out of scope here) and the owner's untracked `Handoff.txt` (never commit).

## 4. Architecture and data

- Sections S00 to S21 in file order: style and DOM shells; util and core (`01-core.js`); RNG (`Rng.map/loot/bots/rules/fx/weapons/pve`); data catalogues (`Data.define`, `CAT`); settings and save (`Save`, `Settings`); input (`Input`, touch, gamepad); audio (`Sound`); renderer (`Render`, `Fx`, `Models`, view-model animation layers); world and collision (`World`, `Hitbox`); nav; movement (`Move`); weapons, projectiles, damage; abilities, items, gadgets; rules and modes (`Rules`, `Modes`, `Economy`, `Mutators`); bots (`Bots`, `BotSense`, `BotMove`, `BotCombat`) and PvE (`Pve*`); progression (`Progress`, `Medals`, `Ladder`, `Challenges`, `Cards`); maps, generator and editor (`Maps`, `MapGen`, `MapEditor`); HUD; UI; game loop (`Loop`, `Perf`); self-test (`Test`, `window.__CTK`); boot.
- Dependency rule: code may call earlier sections directly; an earlier section reaches a later one only through the event bus, a hook or registry, or the `Game.match` record. No `typeof X` checks for other sections.
- Simulation: fixed 120 Hz step (`Sim.step`, systems in order 10 input/bots, 20 abilities, 30 movement, 40 weapons, 50 projectiles, 60 items, 70 rules/scoring, 80 PvE, 90 bookkeeping); render interpolates; the sim reads no wall clock and no `Math.random` (seeded streams), which makes self-tests, replays and bot soaks deterministic. Zero steady-state allocation in sim and render loops (PERF-006).
- Data over code: weapons, rulesets, modes, mutators, maps, bots, abilities, gadgets, items are rows read by generic systems; a new row needs no new code path. Catalogue codes: W (weapons), G (gadgets), I (items), A (abilities), PU (powerups), M (modes), RS (rulesets), MV (movement presets), HPP (health presets), X (mutators), D (difficulty), C (cards), H (heroes), B (bots), E (PvE enemies), MP (maps).
- Content now: 31 modes (M01 Frenzy to M31 Test Chambers) shown as 15 mode entries (7 with variants; every old mode id stays playable as a variant), 12 rulesets (RS01 Arena Classic to RS12 Frame Runner) that set movement, health, economy, precision and meter, 38 weapons (full roster in every ruleset; restrictions only where the mode is the restriction), 17 gadgets, 33 items, 45 abilities, about 16 powerups, 50 mutators, 35 PvE enemies, hand-made maps plus a procedural generator and a map editor with share codes, 10 difficulty presets, cards, ladder, challenges, operations and a daily seed.
- Balance harness (test build only): `src/20b-test-balance.js` plays seeded headless matches with forced loadouts, mirrored rosters and A/B overrides and collects counts per `<catalogue>:<code>` row; `BALANCE_TARGETS` holds the P8-01 targets as data; `tools/balance-plan.mjs` holds the 715-case plan (3,062 runs, families F0 to F10).

## 5. Features: done and planned

Done (see `TASKS.md` for the 38 done rows):
- Baseline and low-spec test method (P0); a full audit with fixes (P1: 0 critical, 0 high, 1 medium, 5 low at the end; the three high weapon-fire findings fixed).
- Spectate after death (follow cam with teammates first, free cam, next / previous / view on every input); pickup pads that empty and refill; shots from the weapon muzzle converging on the crosshair; "Alt" instead of "Aim"; touch sprint by a double push (setting double / instant / off) (P2).
- A distinct roster of 38 weapons (46 before; 8 merged into a stronger twin; every retired id migrates in saves and share codes), 17 gadgets, 33 items, 45 abilities; loadouts from the full roster in every ruleset; everything usable from the first match; locked cosmetics show their requirement; Tactical quick buy (P3).
- 15 mode entries with variants, 8 curated Play cards plus All modes and Shuffle, Match setup, Advanced opens the Custom editor prefilled, breadcrumbs, LB / RB tabs, Quick Match replay; saved matches, presets, ladder and challenges migrate (P4).
- A new touch layout with essential buttons plus context buttons (A1, A2, TOOL dim while unusable, ULT when ready, BUY in buy time), melee as a flick on LOAD, Standard / Compact / Left-handed presets inside safe areas; gamepad and keyboard / mouse review; a controls card per input type (P5).
- Reload animation sets (14 sets on all weapons with a magazine), melee and quick-melee animations, swap/ADS/sprint blends, with a pop test (P6).
- Feedback: hit marker, kill confirm, damage direction, per-surface impacts and water splash, muzzle flash, casings, reload sound cues, low-health / low-ammo / ability-ready cues, rumble, camera shake; settings to reduce each, with photosensitivity rules (P7).
- Balance targets (12 metrics, per-class bands), benefits / drawbacks / uses for 133 rows, a 715-case test plan and tooling (P8-01 to P8-03).

Planned (open rows):
- CTK-P8-04: final balance sweep on the final tree, decide the third-pass proposals, retune H05 Brask and H02, tick. Known open balance gaps (Appendix C): kills by hand about 2 %, range edge for marksman / explosive, held share of one- and two-round weapons, grenade damage, tactical and device use per life, some powerups, spawn deaths in a few modes, one burst tail round in about 5,500 runs.
- CTK-FIX-01: check the accepted known limits (comm wheel callouts under touch buttons, small HUD overlaps, PERFORMANCE.md section 5 risks).
- CTK-P9-01 audit; CTK-P9-02 0.1.0 save migration test; CTK-P9-04 README / docs / in-game help / VERSION bump / rebuild and commit; CTK-P9-03 owner device test (with CTK-OWN-01 HTTPS host).
- After all tasklists of the four games: end audits for collisions / hitboxes and for performance on any device (CTK-AUD-01), a profiling script, and the MIDI soundtrack (CTK-OWN-02, CTK-MIDI-01).

## 6. Owner rules and decisions

- Rules and quotes are in `HANDOFF.md` (usage stop, review routine, push, balance, size, unmuted test browsers, device checks last).
- Build decisions D01 to D09 (ledger): D01 `src/` joined by `tools/build.mjs` into the shipped HTML (the spec's "no build step" means for players only); D02 real-device live tests D1 to D8 are owner-only, automated gates are the headless self-test and dev-PC checks; D03 the built HTML is tracked, helpers never commit it; D04 hook stubs committed first; D05 Conquest bleeds only the team holding fewer points and at most 2; D06 the shipped HTML leaves out comment-only lines; D07 release size target 3.5 MB (build warns above 3.0, fails above 3.5); D08 game speed applies in every mode (ACC-007); D09 the shipped file is built without the test blocks and `ClassTimeKiller.test.html` with them (the spec has its own unrelated difficulty code D09; repo docs do not call this one "D09").
- Owner decisions from planning (2026-10-29): weapon access decided by a DECIDE task; audit all weapons, merge or cut near-duplicates, add new ones only for missing roles; merge overlapping modes, show a short curated list with good defaults and move full configuration to an Advanced / Custom screen; work on `main`; one tasklist file.
- Owner confirmations: P4-02, P4-03 and P5-01 (2026-10-29). P5-01 choices: dimmed abilities, a BUY button, melee as a flick.
- Owner choices during the build (ledger): "Fewer buttons" and "Smaller, up top" banners on phones; auto-fit HUD with a 14 px floor; leap-aware infected hop and a Blight retune; test split (D09); infected bots facing along the path when they leap fixed on request.
- Coordinator-decided tables that the owner may change any row of: P3-01, P3-03, P3-06, P3-07, P4-02, P4-03, P5-01, P6-01, P6-03, P6-04, P7-01, P8-01 to P8-04 (Appendix C).
- Decision IDs of the spec (VIS-, PLT-, MOV-… up to ARC-) are stable and never reused; audit findings use D-F01 to D-F06 and A-01 to A-09 (Appendix D).

## 7. How to set up, build, test, run and release

- Setup: none (no install). Clone is `C:\Users\GS\Desktop\Dev\HTML Games`; run commands from `ClassTimeKiller/`.
- Build: `node tools/build.mjs` (`--check` only runs the checks). Fails on a duplicated top-level name, an 8-line duplicated block, network/eval APIs, `Math.hypot` outside the cold files, a failing comment stripper, or a size above 3.5 MB.
- Self-test: `node tools/selftest.mjs [--group <name>] [--slow] [--timeout <s>] [--eval "<js>"] [--screenshot <png>] [--no-selftest] [--file <html>]`; exit 0 pass, 1 fail, 2 timeout, 3 runner error; about 4 minutes, about 6860 checks. In a page: `__CTK.selfTest({headless:true})` returns `{total, failed, results[]}`; Help has "Run built-in self-test" in the test build.
- Shipped-file check: `node tools/selftest.mjs --file ClassTimeKiller.html --no-selftest --eval "__CTK.log.errors().length"` must print 0.
- Performance: `node tools/perf.mjs` (see `--help`: `--scenes --presets --throttle --seconds --warmup --alloc --retained --promoted --profile --reaction`), plus `node tools/selftest.mjs --group perf` for exact-number checks; results and how to read them in `docs/PERFORMANCE.md`. Low-spec method P0-02 is in Appendix C.
- Balance: `node tools/balance.mjs --out <dir> --plan <names> …` and `--summary a.jsonl,b.jsonl` (exit 0 all ok, 1 a run failed, 2 timeout, 3 runner error); the revive soak runs with `node tools/selftest.mjs --group balance`.
- Heavy jobs: `node ~/.claude/scripts/heavy.mjs -- <cmd>`; at most 8 test Chromes PC-wide (`ctk-chrome-slot-0..7`).
- Run for a person: open `ClassTimeKiller.html` (double-click or any web server). iPhone / iPad: serve over HTTPS, Safari > Share > Add to Home Screen; the Home Screen app has its own save (use Settings > "Back up or restore save" to move progress); before iOS 17 the silent switch mutes sound.
- Release: the game is the one shipped HTML file; for itch.io upload it as is (a zip with `index.html` at its root only if the size wall is reached). The release gate is `docs/LIVE-TESTS.md` section 8 (every Critical and High live test on D1 to D8, soak tests, zero open Critical/High). Push only per the rule in `HANDOFF.md`.

## 8. Conventions

- Beginner-readable code: full-word names, early returns, max 2 nesting levels, short single-purpose functions, named constants, why-comments only. DRY: one source per rule, number and formula.
- Original names only for weapons, abilities, modes, maps and bots (VIS-002); the self-test scans `src/` for reference-game names.
- New files UTF-8 with BOM; plain ASCII in code, data and text where possible; keep each file's own line endings (CRLF in the tracked sources); never `sed -i`.
- Update `docs/api/*.md`, `docs/SPECIFICATION.md` and `docs/LIVE-TESTS.md` in the same change as the code. A changed behaviour gets a self-test that fails on the old code; tests are never weakened.
- Mobile first: touch, gamepad and keyboard / mouse for every feature; touch targets at least 44 px; safe areas respected.
- Every phase ends with a green build, a green full self-test, the shipped file logging 0 errors and a perf run not worse than the baseline unless a decision accepts it.
- Commits: small, by path, `Class Time Killer: P8-04 ... ; N/N self-tests`; docs commits `Class Time Killer docs: ...`; no AI attribution.
- Tick a task only when its "Done when" check passes; decisions and numbers go to Appendix C; findings to Appendix D.

## 9. Gotchas

- `ClassTimeKiller.html` is generated: never edit it; helpers never commit it.
- Timing checks flake under machine load (nav big map, world ray query, map generation GN5, audio); rerun the group alone first. The revive soak is chaotic on 6 seeds; the slow block uses 36.
- A float is boxed on the heap when passed to or returned from a function V8 does not inline, or when a ternary mixes it with an integer on its way into an object field; hot chains pass records (the cause of several perf-probe failures).
- The seeded balance runs are deterministic, but a forced row's carriers are always bots 0, 2 and 4 of the roster, so an index is judged against a control (0.5 + carrier - control).
- Workflow worktrees start at `main`, not the feature branch (ledger lesson); never message a running workflow agent (it starts a duplicate).
- Test Chromes: fixed profile folders `ctk-chrome-slot-0..7`; `session.open` clears the page's saved data unless `clearStorage` is false; old locked `ctk-chrome-*` folders in Temp go away after a Windows restart.
- Safari clears a site's data after about 7 days away; the Home Screen app and persistent storage keep it; the backup button is the safe copy.
- The tasklist ID `P9-03` (device test) sits in Phase 10; its row is `CTK-P9-03`.
- Test browsers play game audio: say so in one line before long runs.

## 10. Open owner items

- CTK-P9-03 device test; CTK-OWN-01 HTTPS host; CTK-OWN-02 MIDI files and track count.
- Optional decisions: the P8-04 third-pass proposals (otherwise the coordinator decides); the new VERSION number; GitHub Pages for `s070s/HTML-Games` (not enabled; makes the games public).
- Spec section 26 open questions use their defaults unless the owner answers: final name keeps "ClassTimeKiller"; blood style stylized with colour option; announcer speech off by default; minimum iOS 16; Skimmer board (MOV-027) in v1 on large maps.

## 11. Glossary

- **Ruleset (RS01 to RS12):** movement, health, economy, precision and meter settings, independent of the mode's goal. **Mode (M01 to M31):** the goal and win condition. **Variant:** a merged mode kept under its old id as a choice inside another mode's card.
- **Alt:** the second fire action (was "Aim / alt fire"). **Hero (H01…):** a fixed-kit character in hero rulesets. **Ability (A…), gadget (G…), item (I…), powerup (PU…):** catalogue rows of the same letters.
- **EWR:** engagement win rate; **KRI:** kill rate index; **CSI / index:** a carried row's strength against its control (0.5 + carrier - median); **KP5:** share of uses that touch an enemy within 5 s; **home map / range edge:** the balance bands by distance (P8-01, revised in P8-04).
- **Soak:** a long seeded headless match (botsoak, pvesoak, revive soak). **Test build:** `ClassTimeKiller.test.html`. **Slot:** one of the 8 fixed Chrome profile folders.
- **Spawn heat / spawn trap:** the P8-04 spawn rules and the measure for deaths soon after a spawn.
- **LT-C/H/M/L-###:** live tests by severity (critical, high, medium, low).

## 12. Sources: where each fact came from

- Old tasklist `ClassTimeKiller/TASKLIST-Class Time Killer.md` (archived as `archive/TASKLIST-Class Time Killer.md`): tasks, owner decisions, Appendix A to D (kept in `ClassTimeKiller/REFERENCE-Class Time Killer.md`).
- Build ledger `~/.claude/plans/classtimekiller-build.ledger.md` (archived as `archive/classtimekiller-build.ledger.md`): owner rules of 2026-10-22, decisions D01 to D09, build and fix rounds, the open owner steps.
- Repo docs: `README.md`, `docs/SPECIFICATION.md`, `docs/ARCHITECTURE.md`, `docs/LIVE-TESTS.md`, `docs/PERFORMANCE.md`; `.claude/project/ClassTimeKiller/docs/IMPLEMENTATION-STEPS.md` (sections 1 to 4, 6 to 8, 12).
- Repo state checked 2026-11-05: `git log -- ClassTimeKiller`, file counts in `src/`, `VERSION` and `SAVE_VERSION` constants, file size of the shipped HTML, `.claude/project-profile.md`.
- Claude memory (HTML Games): `breakpoint-tasklist-program.md` (usage stop, push rule, batch routine, end audits, MIDI), `games-single-file-size-rule.md`, `test-browsers-unmuted.md`, `collision-hitbox-audit-at-end.md`, `play-games-on-iphone.md`.
- `Beat Em Up/HANDOFF-breakpoint.md` (four-game program bullets on CTK: sweep needs about 4 cores for 1.5 h, H05 Brask trial, profile folder fix).
