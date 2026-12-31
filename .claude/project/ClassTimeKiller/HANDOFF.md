# CLASS TIME KILLER handoff - 2026-11-05

Paste this into a new Claude Code session opened in the project's own repo (work on the repo `C:\Users\GS\Desktop\Dev\HTML Games`, game folder `ClassTimeKiller/`) and say "resume development to completion for classtimekiller".

## State

- Repo `C:\Users\GS\Desktop\Dev\HTML Games`, branch `main`, main == origin/main at `b5ab0dd` (checked 2026-11-05). Nothing uncommitted except the owner's own `Handoff.txt` (untracked, never stage or commit it).
- The game: `ClassTimeKiller/src/` (172 files) joined by `node tools/build.mjs` into `ClassTimeKiller/ClassTimeKiller.html` (2,363,106 bytes, the shipped file, no self-test blocks) and the git-ignored `ClassTimeKiller.test.html`. `VERSION` is `0.1.0` (`src/01-core.js`), `SAVE_VERSION` 1, `CONTROLS_VERSION` 2, `PROGRESS_VERSION` 2. Last full self-test: 6860 of 6860 (commit `b6f600c`, 2026-10-30).
- CLASS TIME KILLER: 38 of 48 tasks done, 10 open (3 of them are the owner's). Of the 43 tasks of the old tasklist, 38 are done and 5 are open (P8-04, P9-01, P9-02, P9-03, P9-04); the other 5 rows come from the build ledger and the owner's notes (CTK-FIX-01, CTK-OWN-01, CTK-AUD-01, CTK-OWN-02, CTK-MIDI-01).
- Last game commit: `b6f600c` (2026-10-30, P8-04 third pass, not ticked). After it: `92e097a` (test Chrome reuses fixed profile folders) and the 2026-11-04 tasklist restructure `2d93320` (device checks last). No work on the game since 2026-10-30.
- Done: phases 0 to 7, P8-01 to P8-03. P8-04 (run the balance plan, fix outliers, retune bots) has three passes built and tested but is NOT ticked: the final sweep on the final tree and the decisions on the third-pass proposals are open.
- The old tasklist is retired: its tasks are in `TASKS.md`, its decision log and audit findings in `ClassTimeKiller/REFERENCE-Class Time Killer.md`.

## Where to read

1. `SPEC.md` for the context (purpose, architecture, features, rules, test method).
2. `TASKS.md` for the order and the resume point (`▶ RESUME HERE` = CTK-P8-04). Each task file in `tasks/` is self-contained.
3. `ClassTimeKiller/REFERENCE-Class Time Killer.md`: owner decisions, the coverage map of the original idea text, Appendix C (decision log, one entry per DECIDE or measurement task) and Appendix D (audit findings). It is in the repo; append new decisions and findings there.
4. `archive/TASKLIST-Class Time Killer.md` (the old list) and `archive/classtimekiller-build.ledger.md` (the 2026-10-22/23 build ledger): read-only history.
5. In the repo (kept as reference): `ClassTimeKiller/docs/SPECIFICATION.md` (binding requirements, IDs like `MOV-001`), `docs/ARCHITECTURE.md` (code contracts), `docs/api/*.md` (per area), `docs/LIVE-TESTS.md` (hand tests D1 to D8), `docs/PERFORMANCE.md`, `.claude/project/ClassTimeKiller/docs/IMPLEMENTATION-STEPS.md` (moved here from the repo; historic build order), `README.md`.
6. Claude memory (project HTML Games): `breakpoint-tasklist-program.md` (four-game program rules), `games-single-file-size-rule.md`, `test-browsers-unmuted.md`, `collision-hitbox-audit-at-end.md`, `play-games-on-iphone.md`.

## Next steps

Work `TASKS.md` top to bottom. In short: CTK-P8-04 (rebuild, final balance sweep, decide the third-pass proposals, retune H05 Brask, tick), CTK-FIX-01 (check the accepted known limits), CTK-P9-01 (repeat the audit), CTK-P9-02 (0.1.0 save migration test), CTK-P9-04 (docs, in-game help, VERSION bump, rebuild and commit the shipped file), then the owner's device test CTK-P9-03 (needs CTK-OWN-01, an HTTPS host). After all four games' tasklists: the end audits (CTK-AUD-01) and the MIDI soundtrack (CTK-OWN-02, CTK-MIDI-01).

## Owner rules (verbatim where quoted)

- No GitHub Actions (owner 2026-11-06): the shared HTML-Games repo is stripped by task BP-STRIP-GHA; never add workflows or CI; checks run locally.
- Usage stop (2026-11-04 16:18): "Stop before 75%" of weekly usage (all models); it read 53% then, resets 2026-11-07 12:00 local. Check usage between batches; stop cleanly before 75%.
- Build-program rules of the owner (2026-10-22 ~08:50, ledger): "Begin implementation. Acceptance criteria: complete game that runs smooth on low end devices without duplicate code (DRY)". Layout: "Split files + join script (Recommended)" (D01: `src/` joined by `tools/build.mjs`). Helpers: "Yes, run a workflow (Recommended)". Git: "Merge + push each milestone (Recommended)".
- Per batch: a Sonnet implementer agent (effort high), then an Opus reviewer (effort high); findings go back to the implementer (or are fixed directly when tiny); re-review until PASS; then your own self-test; then tick, commit by path. After a review, grep the added lines for code hidden after `//`.
- "keep things balanced": every new weapon, ability, item or rule is measured against the existing ones before its task is ticked; the numbers go in Appendix C.
- Owner device checks come last (2026-11-04 05:45, "Can you restructure the tasks for all games so that tests happen at the end" / "Your device checks"): never keep a task open only for an owner check; tick it and add a line to CTK-P9-03.
- Push: the four-game program has a standing go after each checked batch (Opus review plus your own self-test); the repo `.claude/project-profile.md` says only after the owner's go for that job. See "Stale or conflicting" below; ask the owner once at the start of a session. The repo has no CI and no Pages, so a push deploys nothing. Push command: `git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push -q origin main` (a plain push can pick the wrong login and fail with 403). Work on `main`, no extra branches.
- Test browsers stay unmuted ("its ok dont mute the browsers i was just freaking out with the music"): say in one line that game audio may play; close each browser right after its check.
- Every agent brief forbids killing processes by image name (`taskkill /IM`, `pkill node`, `Stop-Process -Name chrome`; on 2026-10-31 an agent closed the owner's own Chrome); stop only own PIDs. Tell agents not to write wait loops that poll `tasklist` for node.
- No AI attribution in commits. Never `sed -i` on CRLF files. Helpers never commit the built `ClassTimeKiller.html`; the lead rebuilds after the gate (D03).
- Size rule (2026-11-02): "keep it as small as possible and as close as one single file for the whole game. If you reach a wall and cant optimize further then we move to more files under a zip (to be able to perfectly upload to itch.io to play)". Measure the cost of anything big first. CTK's build fails above 3.5 MB (D07); it is about 2.3 MB now.
- Owner words of 2026-10-29 on the original ideas (full text in the reference file, Appendix A): a complete set of distinct useful weapons, redesigned modes and menus ("i get lost very easily"), mobile-first controls, "Alt" not "Aim".
- After all tasklists (all four games): the MIDI soundtrack for Breakpoint, IRON HORIZON and Class Time Killer (waiting for the owner's files and a track count), a profiling script, then the end audits (collisions / hitboxes and performance on any device) of all four games, then the final changes table.
- The owner may change any "decided by the coordinator" row in Appendix C (P3-01, P3-03, P3-06, P3-07, P4-02, P4-03, P5-01, P6-01, P6-03, P6-04, P7-01, P8-01 to P8-04).

## How to test

- Build (from `ClassTimeKiller/`): `node tools/build.mjs`. It writes `ClassTimeKiller.html` and `ClassTimeKiller.test.html` and runs the build checks. Never edit either by hand.
- Self-test: `node tools/selftest.mjs` (headless Chrome on the test build; `--group <name>`, `--slow`, `--timeout <seconds>`, default 480; the full suite takes about 4 minutes and has about 6860 checks). Run heavy jobs through `node ~/.claude/scripts/heavy.mjs -- <cmd>`.
- Shipped file must log 0 errors: `node tools/selftest.mjs --file ClassTimeKiller.html --no-selftest --eval "__CTK.log.errors().length"` prints 0.
- Performance: `node tools/perf.mjs` (worst-case scenes under CPU throttling, boot, allocation; `--help`). Low-spec method P0-02 and the baseline are in Appendix C.
- Balance sweep (test build only): `node tools/balance.mjs --out <dir> --plan <families or case globs> [--wave n-m] [--workers 1-4] [--resume] [--seeds ..] [--extra-seeds ..] [--minutes n] [--set ..] [--tag name]`, summary `node tools/balance.mjs --summary a.jsonl,b.jsonl`. A full sweep needs about 4 cores for about 1.5 hours: run it when no other heavy job runs.
- Flakes seen: timing checks of the nav big map, the world ray query, map generation GN5 and audio fail under load and pass alone; the Modern Holdfast revive soak is chaotic on 6 seeds (the slow block uses 36 seeds, floor 25 %). Rerun a failing check alone before treating it as a bug.
- Test Chromes use 8 fixed profile folders `ctk-chrome-slot-0..7` in Temp (commit `92e097a`); about 1,282 old locked `ctk-chrome-*` folders from before that fix may still be in Temp until Windows restarts. Do not delete them by hand.
- Live tests by hand: `docs/LIVE-TESTS.md` (device matrix D1 to D8, smoke set section 7, release gate section 8).
- Close every browser at the end.

## Open for the owner

- CTK-P9-03 (Phase 10, last): device test on a low-spec Android phone, an iPhone (HTTPS and Home Screen app), desktop keyboard / mouse and a desktop gamepad, including LT-M-074 to LT-M-079 and the four spectator buttons on a phone. Other games' device checks: Breakpoint P16-03, IRON HORIZON P10-03.
- CTK-OWN-01: host the game over HTTPS for the iPhone test (the owner said "I'll host it myself", 2026-10-23).
- CTK-OWN-02: the MIDI files and a track count (shared with Breakpoint and IRON HORIZON).
- Optional: decide the P8-04 third-pass proposals yourself (otherwise the coordinator decides and records them); the version number for the P9-04 bump.
- Whether to turn on GitHub Pages for `s070s/HTML-Games` (not enabled; it makes the games public; ask first).

## Stale or conflicting

Settled by the sources:
- The old tasklist section 2 ("157 files", "about 70,900 lines", "46 weapons", abilities file 59, gadgets file 31, items file 37) is the Phase 0 baseline. Current: 172 files in `src/`, 38 weapons, 17 gadgets, 33 items, 45 abilities (P3-04 to P3-06), 31 modes shown as 15 (P4-02).
- The tasklist's P6-02, P6-03, P6-04, P7-02 and P7-03 each carry a second status line "implemented, not ticked then (ticked later)": they are ticked; their live tests are in CTK-P9-03.
- The tasklist's P3-04 note "Open for P8: on Harbor soak seeds 2-4 a few bot Warden / Maul shots count as unperceived": measured at 0 in P8-03 (settled); only 4 other single-shot cases remain, tracked in P8-04.
- The ledger's last entries say "Owner steps: HTTPS hosting, real iPhone test": they are CTK-OWN-01 and CTK-P9-03.
- The ledger (2026-10-22/23) names branches `ctk-build`, `ctk-r3` and worktrees: all gone; `main` only (the ledger's `living-world` worktree belonged to another session).
- The README and ARCHITECTURE say the shipped file is "about 2.1 MB"; it is now 2.36 MB (2,363,106 bytes), still below the 3.0 MB warning line.
- Memory `breakpoint-tasklist-program.md` still says "Class Time Killer 38 of 43" and "no usage stop"; the list has 48 rows here, and the usage stop is 75 % (2026-11-04).
- `docs/IMPLEMENTATION-STEPS.md` here is reference (a historic build plan and a spec-to-step coverage table, no live tasks); it moved from the repo to this folder.
- The Breakpoint handoff says to make `tools/cdp.mjs` reuse one profile folder per worker: done in `92e097a`.

Not settled (see the report to the coordinator):
- Push rule: the four-game program says a push after every checked batch; the repo profile says only after the owner's go. Ask once.
- Who decides the P8-04 third-pass proposals (the Breakpoint handoff: the coordinator unless the owner does) and the new VERSION number: not stated.
- The Temp run folders of the earlier balance waves (`...\Temp\claude\ctk-bal\`, `ctk-p8d\`) exist today but are scratch: rebuild the harness runs if they are gone.
