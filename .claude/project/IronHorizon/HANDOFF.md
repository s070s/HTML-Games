# IRON HORIZON handoff - 2026-11-05

Paste this into a new Claude Code session opened in the project's own repo (work on the repo `C:\Users\GS\Desktop\Dev\HTML Games`, game folder `Mech Flight Sim/`) and say "resume development to completion for ironhorizon".

## State

- Repo `C:\Users\GS\Desktop\Dev\HTML Games`, branch `main`, main == origin/main at `b5ab0dd` (2026-11-04). Nothing uncommitted except the owner's own `Handoff.txt` (untracked, never stage or commit it).
- The game is one file, `Mech Flight Sim/IronHorizon.html` (43,800 lines, 3,283,975 bytes in git, UTF-8 with BOM and CRLF in the working copy). `SAVE_VERSION` is 1, `NET_VERSION` is 22. Last full self-test: 3665 of 3665 (commit `9f00df2`, 2026-10-31).
- IRON HORIZON: 33 of 74 tasks done, 41 open (one of them, the device test IH-P10-03, is the owner's). Last game commit: `9f00df2` (2026-10-31, P7-04 silo seat order). Nothing in flight; no work was done on the game since 2026-10-31 (only the 2026-11-04 tasklist restructure, `2d93320`).
- Done: Living World program (18 features, closed), phases 0 to 3, 5, P4-01, P6-01, P7-01 to P7-03. Built but not ticked: P4-02 craters and P6-02 loadout visuals (their quiet-PC speed checks), P7-04 skirmish setup (4-team seat bias re-measure).
- The full old tasklist is retired: its tasks are in `TASKS.md`, its decision log and audit findings in `Mech Flight Sim/REFERENCE-iron horizon.md`.

## Where to read

1. `SPEC.md` for the context (purpose, architecture, features, rules, test method).
2. `TASKS.md` for the order and the resume point (`▶ RESUME HERE` = IH-P7-04). Each task file in `tasks/` is self-contained.
3. `Mech Flight Sim/REFERENCE-iron horizon.md`: owner decisions, the original idea text and playtest feedback, Appendix C (decision log) and Appendix D (audit findings). It is in the repo; append new decisions and findings there.
4. `archive/TASKLIST-iron horizon.md`: the old list, read-only history.
5. Claude memory (project HTML Games): `iron-horizon-living-world-program.md` (D6, D45, D58, D59, D61, D63 and the heavy-smash rule), `iron-horizon-self-test-method.md`, `breakpoint-tasklist-program.md` (shared four-game rules), `games-single-file-size-rule.md`.

## Next steps

Work `TASKS.md` top to bottom. In short: P7-04 (re-measure the 4-team seat bias from Node, then tick), P7-05 to P7-08 (co-op teams, save migration, allied offence, police), P8 super hero platform, P9 campaign, P11 owner playtest feedback (before the final audit), P10-01/02/04 final audit and texts, the quiet-PC speed reruns of P6-02 and P4-02, then the owner's device test IH-P10-03.

## Owner rules (verbatim where quoted)

- No GitHub Actions (owner 2026-11-06): the shared HTML-Games repo is stripped by task BP-STRIP-GHA; never add workflows or CI; checks run locally.
- Usage stop (2026-11-04 16:18): "Stop before 75%" of weekly usage (all models); it read 53% then, resets 2026-11-07 12:00 local. Check usage between batches; stop cleanly before 75%.
- Per batch: a Sonnet implementer agent (effort high), then an Opus reviewer (effort high); findings go back to the implementer (or are fixed directly when tiny); re-review until PASS; then my own Chrome browser self-test; then tick, commit by path.
- "keep things balanced" (also "Keep things balanced", 2026-10-29): every new weapon, defence, unit or rule is measured against the existing ones before its task is ticked; the numbers go in Appendix C.
- Owner device checks come last (2026-11-04 05:45, "Can you restructure the tasks for all games so that tests happen at the end" / "Your device checks"): never keep a task open only for an owner check; tick it and add a line to IH-P10-03.
- Push (IRON HORIZON program, verbatim): "Push after all is done and after my go". The owner gave the go on 2026-10-24 and again on 2026-10-31 18:29 ("push everything"). The four-game program (Breakpoint handoff 2026-11-04) lists a push after every checked batch. See "Stale or conflicting" below; ask the owner once at the start of a session. The repo has no CI and no Pages, so a push deploys nothing. Push command: `git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push -q origin main` (a plain push can pick the wrong login and fail with 403).
- Test browsers stay unmuted (say in one line that game audio may play); close each right after its check.
- Every agent brief forbids killing processes by image name (`taskkill /IM`, `pkill node`, `Stop-Process -Name chrome`; on 2026-10-31 an agent closed the owner's own Chrome); stop only own PIDs. Tell agents not to write wait loops that poll `tasklist` for node.
- No AI attribution in commits. Grep added lines for code hidden after `//`. Never `sed -i` on CRLF files.
- Size rule (2026-11-02): "keep it as small as possible and as close as one single file for the whole game. If you reach a wall and cant optimize further then we move to more files under a zip (to be able to perfectly upload to itch.io to play)". Measure the cost of anything big first.
- Owner design rules that outlive the old plan: D6 (traffic, flights, ships, society and fauna are local scenery; nothing local may change host-authoritative state in co-op), D45 (objectives fall only to weapons), D58 (m1 to m8 first spawns stay; every respawn steps out of hostile sight), D59 (landing on and standing on structures damages them; bridges exempt), D61 (a medium mech, 32 t, is safe on a 6 m slab) - D59 and D61 are touched by IH-P11-10 - D63 (m12 pond exception).
- Owner decisions of 2026-10-31 13:32: alpine keeps 4 teams on its loosest tier with the amber warning. Civilian vehicle blasts are visual only (P11-03).
- After all tasklists (all four games): the MIDI soundtrack for Breakpoint, IRON HORIZON and Class Time Killer (waiting for the owner's files and a track count), a profiling script, then the end audits (collisions / hitboxes and performance on any device) of all four games, then the final changes table.

## How to test

- File: `Mech Flight Sim/IronHorizon.html` (UTF-8 BOM + CRLF in the working copy). Edit with the Edit tool or node scripts that keep `\r\n`; never `sed -i`.
- Syntax gate (repo root): `node -e "const fs=require('fs');const h=fs.readFileSync('Mech Flight Sim/IronHorizon.html','utf8');const m=h.match(/<script>([\s\S]*)<\/script>/);new Function(m[1]);console.log('syntax ok')"`.
- Self-test, in the browser only (no headless Node runner exists for IH): `preview_start {name:"games"}` (python http.server on port 8765, `.claude/launch.json`); open `http://127.0.0.1:8765/Mech%20Flight%20Sim/IronHorizon.html` in Playwright (a visible page at 1280x720 or larger, not the hidden preview pane: its 0x0 viewport fails 4 'iphone' touch-stick checks and stalls). Wait about 3 s after load or reload. Start `__IH.selfTest()` from a `setTimeout`, store the result in `window.__st` (`total`, `failed`, `results` with `ok`, `name`, `detail`), and poll it in a later call (a call gives up after 45 s; the full suite takes about 3 minutes and has about 3665 checks). `__IH.selfTest('p7 ')` runs only the tests whose name contains that text (substring match, e.g. 'p4 craters', 'p5 base defences', 'p6 loadout visuals', 'p2 change platform', 'save', 'co-op', 'missions', 'society'). `__IH.W()` is a function that returns the world.
- Flakes seen: the check "mission m13: no hostile sees a start or a respawn in the first second" failed once in 3 full runs (passes alone); the 'society: first responders' ambulance check once flaked (walkers in car lanes); a random jungle AI route check failed about 1 in 4 runs before a fix. Rerun a failing check alone before treating it as a bug.
- Speed checks: P0-02 recipe (Playwright, viewport 640x360, CDP CPU throttle 4, quality Low, old and new build alternately). The hidden pane and a busy PC make frame benches useless; use a quiet PC and a visible page. Heavy runs go through `node ~/.claude/scripts/heavy.mjs`.
- Console recipe to start a battle: `__IH.Game.startSession({mode:'skirmish', skirmish:Object.assign({}, __IH.SKIRMISH_DEFAULT, {map:'coast', seed:11, random:false, platformId:'trident'})})` (more recipes in Appendix D, P1-03).
- Close every browser and stop `preview_stop` at the end; delete `.playwright-mcp` folders the run created.

## Open for the owner

- IH-P10-03 (Phase 12, last): device test on a low-spec Android phone, an iPhone, desktop keyboard / mouse, a desktop gamepad, and co-op with 2 and 4 peers. Other games' device checks: Breakpoint P16-03, Class Time Killer P9-03.
- The MIDI files and a track count (shared with Breakpoint and Class Time Killer).
- Whether to turn on GitHub Pages for `s070s/HTML-Games` (not enabled; it makes the games public; ask first).
- Possible owner calls noted in reviews: whether the default two-team beacons, silo stripes and domes should keep the old blue / red instead of cyan / orange; any row of the coordinator-decided tables (Appendix C) can be changed by the owner.

## Stale or conflicting

Settled by the sources:
- The tasklist's P7-04 text says the silo seat fix is "not applied, not re-measured". Settled: it is applied (commit `9f00df2`, `BaseDef.siloSeat`); only the re-measure is open (IH-P7-04).
- The old tasklist section 2 ("33,949 lines, 2,392,277 bytes") is the P0 baseline. Current: 43,800 lines, 3,283,975 bytes in git.
- `.claude/project-profile.md` in the repo says IRON HORIZON's working copy is LF. Settled: it is CRLF with a BOM (git stores LF).
- Memory `iron-horizon-self-test-method.md` says about 2650 checks and 106 s; now about 3665 checks and about 3 minutes.
- Memory `breakpoint-tasklist-program.md` still says "IRON HORIZON 33 of 54"; the list has 74 tasks since 2026-10-31 (Phase 11 added).
- Memory `iron-horizon-living-world-program.md` mentions the deleted `Mech Flight Sim/docs/living-world.*.md`; both were removed in `2e7636b` and live on in git history (`git show 2e7636b^:"Mech Flight Sim/docs/living-world.plan.md"`).
- The handoff notes of 2026-10-31 name `%TEMP%\claude\ih10\` (P7 balance scripts) and the 11-01 bullet says it no longer exists: rebuild the balance harness.

Not settled (see the report to the coordinator):
- Push rule: IRON HORIZON's own rule is "after my go"; the four-game program and the Breakpoint handoff list a push after every checked batch; the repo `project-profile.md` says only after the owner's go for that job. Ask once.
- The review lows of `0fbfab7` that have no task: wave-unit markers and the enemy silo marker are not team-coloured in multi-team battles; the setup screen runs a cold layout while drawing (0.3 s here, 1 to 4 s slow); a stopped layout search shows the amber warning for the session. They are noted in IH-P7-04 guidance; fold them into the P11-01 audit.
- `2d93320` says the Phase 11 and Phase 12 order is "Phase 11 before Phase 10": TASKS.md keeps that order (P11 first, then P10-01/02/04, then the speed reruns, then P10-03).
