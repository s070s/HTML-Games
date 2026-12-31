# FINGER LICKIN MUSIC handoff - 2026-11-05

Paste this into a new Claude Code session opened in the project's own repo (work on the repo `C:\Users\GS\Desktop\Dev\HTML Games`, game folder `Finger Lickin Music/`) and say "resume development to completion for fingerlickinmusic".

## State

- Repo `C:\Users\GS\Desktop\Dev\HTML Games`, branch `main` (the build branch `flm-implementation`, tip `1d8e0af`, was merged into main and deleted on 2026-10-29 at the owner's word). Last Finger Lickin Music commit: `06fa0a6` (2026-10-31, docs: owner decisions OI-50 and D113). Nothing of this game is uncommitted; at the repo root only the owner's own `Handoff.txt` is untracked (never stage or commit it).
- The game is built from `Finger Lickin Music/docs/IMPLEMENTATION-PLAN.md` (plan 1.0.0, 174 T sections in phases 00 to 16) as `src/*.js` joined by `node tools/build.mjs` into `FingerLickinMusic.html` (1,001,619 bytes, game VERSION 0.1.0). Last verified: build exit 0; `--all` 775/775 over 25 groups (774/775 under load, only IT-040); `--all --slow` 778/778; `--smoke` OK.
- Phases 01, 02, 03 are gated and committed. Phase 04 (audio engine) is built through T04.11; its gate T04.12 is OPEN (PT-004 and PT-012 `tickWorkMaxMs` fail under load, PT-004 late events and tick interval too; no quiet-PC gate run exists). No work on the game since 2026-10-31.
- 53 of 180 tasks done (T00.01 to T04.11), 127 open (five owner tasks). The old state was the LEDGER's RESUME line and `Handoff Finger Licking Music.txt`; both are replaced by `TASKS.md`.
- The owner's two approved plan patches are not applied yet: OI-50 and D113 (2026-10-31 13:32, "i dont want missing instruments"); a test that every instrument sounds is also still to be added. That is `FLM-FIX-01`, the first task.

## Where to read

1. `SPEC.md` for the context (purpose, stack, layout, architecture, features, test and build commands, gotchas).
2. `TASKS.md` for the order and the resume point (`▶ RESUME HERE` = FLM-FIX-01, then FLM-T04.12 the gate rerun on a quiet PC). Each task file in `tasks/` is self-contained and points to its plan lines.
3. Repo reference files that stay: `Finger Lickin Music/docs/IMPLEMENTATION-PLAN.md` (read Part 0 first, especially 0.4 to 0.7; Part 11 holds each T section's deliverables, and Part 6 the module designs), `docs/LEDGER.md` (decisions D1 to D124, open issues OI-n, measurements; newest entry first, standing rules at the top), `docs/STATUS.md`, `docs/SPECIFICATION.txt`, `docs/plan-work/OPEN-ISSUES-stage1.md`.
4. `archive/`: the old resume note (`Handoff Finger Licking Music.txt`) and the planning-session notes `RESUME-plan-work.md` and `PLAN-OF-WORK.md`, read-only history.
5. Claude memory (project HTML Games): `finger-lickin-music-implementation.md`, `breakpoint-tasklist-program.md` (shared four-game rules), `games-single-file-size-rule.md`, `test-browsers-unmuted.md`, `collision-hitbox-audit-at-end.md`.

## Next steps

Work `TASKS.md` top to bottom. In short: `FLM-FIX-01` (apply the OI-50 and D113 patches to the plan, add the all-instruments-sound test), `FLM-T04.12` (Phase 04 gate: build, `--all`, `--all --slow`, `--smoke`, `perf.mjs --repeat 3` on a quiet PC; pass only if every gated metric passes), then Phase 05 (3D stage) and on to Phase 16. The owner tasks FLM-OWN-01 to 04 can be asked in one batch at the start (usage stop and push rule, D38, Part 7.11 patch, locked profile folders); the device and other-browser tests (`FLM-OWN-XT`) come last, in Phase 15.

## Owner rules (verbatim where quoted)

- No GitHub Actions (owner 2026-11-06): the shared HTML-Games repo is stripped by task BP-STRIP-GHA; never add workflows or CI; checks run locally.
- Usage stop: see "Stale or conflicting". The LEDGER says (2026-10-29, verbatim): "no weekly usage threshold", "work as much as you need"; a session stops at a clean T-section boundary or at the end of its brief. Ask once (`FLM-OWN-01`).
- Push: "Push: NOT authorized for this session" was the old resume note; the LEDGER Standing rules say the owner authorized pushing after each checked batch (2026-10-29) with the coordinator pushing and committing by path; an implementing session does not commit or push unless its brief says so; no force pushes. See "Stale or conflicting". Push command that works on this PC: `git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push -q origin main`.
- Commit on main only, only files of the `Finger Lickin Music` folder, by path (main carries other games). Messages: "Finger Lickin Music: ..." (docs-only: "Finger Lickin Music docs: ..."). No AI attribution.
- New files: UTF-8 with BOM, LF, ASCII only. Never weaken or skip a test.
- Size rule (2026-11-02): "keep it as small as possible and as close as one single file for the whole game. If you reach a wall and cant optimize further then we move to more files under a zip (to be able to perfectly upload to itch.io to play)". Measure the cost of anything big first.
- Test browsers stay unmuted (the owner said "dont mute the browsers"); say in one line that game audio may play from the speakers before long runs.
- Every agent brief forbids killing processes by image name (`taskkill /IM`, `pkill`, `Stop-Process -Name`; on 2026-10-31 an agent closed the owner's own Chrome); stop only own PIDs.
- Delivery of work (owner program): a Sonnet implementer agent (effort high) for integration work, an Opus reviewer (effort high), findings back to the implementer, re-review until PASS, then your own `--all` run; independent T sections may run in parallel agents on disjoint files, each verified with your own `--all` run; commit by path.
- Owner device checks come last (2026-11-04): never keep a task open only for a device check; list it for the owner (`FLM-OWN-XT`).
- Owner decisions in force: license "All rights reserved" for all games (2026-10-26); one plan file accepted; flood rule drop-and-count then disconnect after a breach sustained for 3 s; dance chart seed keeps the shared `settingsHash` formula; D108 build size 2.5 MB; OI-50 and D113 patches approved (2026-10-31 13:32); end audits of all four games: input hit windows and performance on any device.
- Regression policy (Part 12.1.7) and foundation guard (Part 3.9 item 3) apply from T01.05: every defect found later is recorded in STATUS.md section 6 first, fixed with a regression test titled "(regression)"; after any change to M-01 to M-09 run `node tools/selftest.mjs --group core --group model --group transport --group audio --group rhythm`.

## How to test

- Run from `C:\Users\GS\Desktop\Dev\HTML Games\Finger Lickin Music` (quote the path): `node tools/build.mjs` (exit 0, no problem line); `node tools/selftest.mjs --all --timeout 240` (about 4 minutes; needs Chrome at `C:/Program Files/Google/Chrome/Application/chrome.exe` or env `FLM_CHROMIUM`; Node playwright is not installed, `tools/lib-cdp.mjs` drives Chrome directly, decision D1); `--group <name>` for one group; `--all --slow` adds the 10-minute loops; `--smoke` opens the shipped file; `node tools/perf.mjs --repeat 3` for the performance gate (default set).
- Run heavy jobs through `node ~/.claude/scripts/heavy.mjs -- <cmd>`. Performance gates count only on a quiet PC: first check that a CPU test takes under 1 s, and run no other test, build or session job at the same time.
- Flakes seen: IT-040 (tick body under load), TT-023 and UT-07-04 (real-clock tests): rerun the failing check alone, use the flake-triage skill; never loosen the test.
- Judging rules of the gate: worst run for counts, median for the others, at least 5,000 events and 1,000 ticks as samples; budgets include tickWorkMaxMs at most 4 ms, lateEvents 0, tickIntervalMaxMs at most 95.
- Stop every process you start; delete nothing outside what the session created (the locked `%TEMP%\claude\flm-profile-*` folders are the owner's to delete).

## Open for the owner

- `FLM-OWN-01` usage stop and push rule; `FLM-OWN-02` confirm settings row `input.keys.more` (D38); `FLM-OWN-03` approve the Part 7.11 text catalog patch (S-INP-09 per D52, S-AUD-01..05 per D88, calibration listen texts); `FLM-OWN-04` delete `%TEMP%\claude\flm-profile-*`; `FLM-OWN-XT` the device and other-browser tests (XT, LT rows) in Phase 15.
- Whether to turn on GitHub Pages for `s070s/HTML-Games` (not enabled; it makes the games public; ask first).
- Later: where to host the optional relay for the Online edition (Phase 13); the final push and publication (Phase 16).

## Stale or conflicting

Settled by the sources:
- The old resume note says Phase 04 is "done through T04.04" and "Next: T04.05, T04.06, T04.07". Settled by the LEDGER and `git log`: T04.05 to T04.12 were built on 2026-10-29 (commits `d3b53ed`, `f4fcea8`); the gate is open; the next steps are the plan patches and the quiet-PC gate rerun.
- The old resume note says "664/664 over 23 groups". Current: 775 tests over 25 groups.
- The old resume note says "start: git checkout main" for a branch that "was merged and deleted"; the plan (Part 0.4 Step 1) says to create `flm-implementation`. Settled: work on main only.
- `README.md` of the game says "There is no game yet. Nothing in this folder runs" and "headless Chromium via preinstalled Playwright". Stale; the game builds and runs, tests use the Chrome driver. Edit listed in the report.
- `docs/STATUS.md` header says "Current phase: Phase 05" and "Last completed T section: T04.12" while its own gate table says Phase 04 is OPEN. Settled: Phase 04, last completed T04.11. Edit listed in the report. Its section 1 counts (0 Implemented) were never updated.
- `Beat Em Up/HANDOFF-breakpoint.md` calls `Finger Lickin Music/Handoff Finger Licking Music.txt` untracked; it is tracked (commit `10d4b4c`). It is replaced by this handoff and deleted by the coordinator.
- Memory `finger-lickin-music-implementation.md` says Phase 04 "stopped after T04.04 (RESUME: T04.05)" and that state lives in the LEDGER RESUME line; `breakpoint-tasklist-program.md` says Finger Lickin Music uses "its own LEDGER RESUME". Both are replaced by `TASKS.md` (listed in the report).
- The LEDGER 2026-10-31 entry's RESUME ("apply the OI-50 and D113 plan patches, add or confirm the all-instruments-sound test, then the Phase 04 gate on a quiet machine") is the source of the first two tasks.

Not settled (see the report to the coordinator):
- Push rule: old resume note "NOT authorized for this session. The owner authorized one push at the end of the previous session only" (2026-10-29, earlier) against LEDGER Standing rules "the owner authorized pushing after each checked batch (2026-10-29)" and the four-game program ("review-then-push per batch"); plan Part 0.4 says "never push without the owner's go". Ask once (`FLM-OWN-01`).
- Usage stop: old note "stop rule (before 15% of weekly) was for the previous account: ask the owner for this account's limit"; LEDGER "no weekly threshold" (2026-10-29); the four-game program has "Stop before 75%" (2026-11-04 16:18, given for Breakpoint and used for IRON HORIZON). Ask once (`FLM-OWN-01`).
- Whether `docs/plan-work/` (the generating pipeline: `parts/`, `brief/`, `tools/`, about 40 files that duplicate the assembled plan) should stay in the repo. Left as is.
