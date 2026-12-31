# Xhema handoff - 2026-12-10

New sessions open in the project's own repo and work on the game folder `C:\Users\GS\Desktop\Dev\HTML Games\Xhema` (moved there from `Dev\Xhema` on 2026-12-10). Say "resume Xhema".

## State
- Game: abstract conveyor combination puzzle for Google Play and the App Store, with a progression system and in-app purchases (GDD in `SPEC.md` section 1). Spec locked 2026-12-09 from the 125-answer questionnaire (`docs/questionnaire-answers.json`).
- Stack: TypeScript + HTML/CSS, Vite, Vitest; Capacitor later; Android first, iOS later (`docs/ENGINE-DECISION.md`).
- Done: P0 scaffold, P1 core rules, P2 drawing and input, P3 game loop.
  - P3 covers: chapter 1 levels 1-20, the level checker, results and save, Endless, and Playwright smoke tests.
  - Owner feedback on 0.2.1 done in 0.3.0: 4 x 6 board, tap to turn, raised pieces keep their pipes, audio (XH-P4-01..04 pulled forward).
  - Checks: all unit tests, the level checker and 5 browser tests pass; typecheck and build are clean.
- First playable 0.3.0 is live at https://s070s.itch.io/xhema (2026-12-10). Play-test guide: `docs/PLAYTEST-P3.md`.
- Waiting on owner: XH-P3-CHECKIN.
  - The owner plays levels 1-20 and Endless, then approves or asks for changes.
  - Also to decide: keep or change the new rules in `SPEC.md` section 6 (stir rule, shrinking Endless layer, no crosses on level boards).
  - P4 starts after approval.
- Task list: 173 tasks P0-P12 in `TASKS.md` (owner-only steps marked "waiting on owner").

## Where things are
- `SPEC.md`: rules (section 2), layout (3), architecture (4), decisions incl. P1 agent decisions (6).
- `docs/PROGRESSION.md`: progression, economy and IAP numbers.
- `docs/ENGINE-DECISION.md`, `docs/questionnaire.html` (artifact source), `docs/questionnaire-answers.json`.
- `TASKS.md`: the order and the resume point.

## Owner rules
- Git (2026-12-10, replaces the earlier no-git rule): the code is tracked in the HTML Games repo (`C:\Users\GS\Desktop\Dev\HTML Games`, GitHub `s070s/HTML-Games`) in `Xhema/`. Work on main, commit by path as s070s; messages `Xhema: <plain words>` for code, `Xhema docs: <plain words>` for documents only; no AI attribution; push only after the owner's go. Mark tasks done with `tasks.mjs set ... --commit <sha>`. Xhema's handoff files here are committed as s070s too.
- Check in after each phase; a web link for play-testing at each milestone; monetisation added once the core is fun.
- No CI/CD of any kind; checks run locally.
- Test-first for every feature: edge cases and failure scenarios, then tests, then implementation.
- `src/core` and `src/meta` stay free of DOM and platform code.
- Reports: Changes; Questions for me; Steps only I can do.

## How to build/test
- In `C:\Users\GS\Desktop\Dev\HTML Games\Xhema`:
  - `npm run typecheck`, `npm test` (scoped: `npm test -- tests/unit/<path>.test.ts`), `npm run build`, `npm run format`;
  - `npm run test:e2e` (Playwright, ~12 s);
  - `npm run levels:check` (~45 s; `LEVEL_IDS=1-4` checks one level).
- Level tuning: table in `tools/levelGen.mjs` (steps in `SPEC.md` section 7).
- Dev server only through the preview tool: `.claude/launch.json` "xhema-dev" (port 5180). Dev pages:
  - `?dev=1`: frame-time overlay;
  - `?sprites=1&grey=1`: tile sheet in greyscale.
- Web build on itch.io: https://s070s.itch.io/xhema, channel `html5`, pushed with butler (command in the repo `CLAUDE.md`). Version 0.3.0 uploaded 2026-12-10.

## Open for the owner
- Play 0.3.0 and approve XH-P3-CHECKIN (`docs/PLAYTEST-P3.md` lists what to try).
- Review the agent decisions (P1 and P2-P3) in `SPEC.md` section 6 (veto any).
- Later: Google Play developer account, signing key, store listing; a Mac or cloud Mac for iOS.
