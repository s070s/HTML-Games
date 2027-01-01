# Project profile: HTML Games

## For every helper

- Browser games, one folder each: Breakpoint (`Beat Em Up/`), IRON HORIZON (`Mech Flight Sim/`), Class Time Killer (`ClassTimeKiller/`), Finger Lickin Music (`Finger Lickin Music/`), Xhema (`Xhema/`, TypeScript + Vite, its own npm project and `CLAUDE.md`). The others are plain HTML and JavaScript without a build.
- Decisions of a game: the `REFERENCE-*.md` beside it. Keep each file's own line endings and BOM.
- An upload to itch.io is a publish: only after the owner's go.

## For tester

- Breakpoint, from `Beat Em Up/`: `node tools/run-tests.js --affected`; only failures beyond its 17 known headless limits count.
- Xhema, from `Xhema/`: Vitest on the files of the change; `npm run test:e2e` for the browser. The other games have a self-test in the page (see below).

## Repo facts

- Repo: `s070s/HTML-Games`, local `C:\Users\GS\Desktop\Dev\HTML Games`, branch `main`.
- A push deploys nothing: no CI workflows, no GitHub Pages.
- itch.io (user `s070s`): `node tools/itch-push.mjs <breakpoint|ironhorizon|classtimekiller|fingerlickinmusic|all> [--dry-run]` uploads each game's file from origin/main as `index.html` with butler to `s070s/<slug>:html5`, version = that game's last pushed commit. Slugs: `breakpoint`, `ironhorizon`, `class-time-killer`, `finger-licking-music`. butler comes from the itch desktop app (signed in). An upload is a publish: only after the owner's go.
- Push policy: only after the owner's go for that job.
- Checks: each game's in-browser self-test (IRON HORIZON `__IH.selfTest()`, Breakpoint `window.BREAKPOINT.selfTest()`), run through the preview server (`.claude/launch.json`, "games"). Gate chain: a node syntax parse of the changed games' inline scripts.
- Breakpoint test scoping: while a task is being built, run only the tests it touches. Headless (no browser): from `Beat Em Up/`, `node tools/run-tests.js --affected` picks them from the git diff since main (`--also "Hazards|Levels"` adds name parts, `--only "<parts>"` picks by name, `--list` prints the pick; the header of `tools/run-tests.js` has every option). In a browser: `BREAKPOINT.selfTest('Hazards|P18-13')`. The picker reads test text only, so a side effect deep in the simulation or the AI can still break a test it did not pick: the full Chrome run `BREAKPOINT.selfTest()` (about 2.5 minutes) stays the gate before every merge. A full headless run (about 11 minutes) is needed only when Chrome cannot run. Headless always shows 17 known limits (16 "needs the main menu", 1 "blank faces"); the runner counts them apart and exits 1 only on other failures.
- e2e: none, except Xhema (Playwright, `npm run test:e2e` in `Xhema/`).
- Xhema (`Xhema/`, since 2026-12-10): its own npm project (TypeScript, Vite, Vitest); every command runs inside `Xhema/`, see `Xhema/CLAUDE.md`. It is not in `tools/itch-push.mjs`: its upload is `npm run build`, then butler pushes `Xhema/dist` to `s070s/xhema:html5` (an upload is a publish: only after the owner's go).
- Known flaky CI patterns: none (no CI).
- Line endings: keep each file's own (IRON HORIZON is CRLF with a BOM in the working copy, git stores LF; Breakpoint is CRLF with a BOM).
