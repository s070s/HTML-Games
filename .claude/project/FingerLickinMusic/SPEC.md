# Finger Lickin Music - specification and manual

Plain-English description of the game and of the work left. The full design is the repo file `Finger Lickin Music/docs/IMPLEMENTATION-PLAN.md` (plan 1.0.0, 41,421 lines, kept in the repo as the reference); this file is the short map to it plus the current state. Task IDs use the prefix `FLM-` in `TASKS.md` (for example `FLM-T05.01` is plan section T05.01). Decision and measurement history is in `Finger Lickin Music/docs/LEDGER.md`; per-requirement status and known defects are in `Finger Lickin Music/docs/STATUS.md`.

## 1. Purpose and status

Finger Lickin Music is a music game that runs in a web browser as one HTML file. The player performs any of 128 General MIDI instruments with four buttons against a scrolling chart; plays freely with six mapping profiles; records and layers tracks in a multitrack Studio; imports MIDI, MusicXML and Guitar Pro 3-5 songs and turns any track into a playable chart; watches a procedurally built 3D band that moves in time with the music; plays a four-direction Dance Mode; customizes the band; keeps a local progress record; and plays with 2 to 4 people over WebRTC using copy-and-paste invite codes (an optional relay server adds room codes). Every sound is synthesized in the browser: there is no sound bank, no library and no network request. The owner wants it small, in one file, and playable on desktop, phone and tablet (itch.io is the target; see section 8).

Status on 2026-11-05 (no work on the game since 2026-10-31):
- Phases 01, 02 and 03 are finished, gated and committed. Phase 04 (audio engine) has all 12 T sections built (T04.01 to T04.11 done) but its gate (T04.12) is OPEN: on a loaded PC the performance checks PT-004 and PT-012 (tick work at most 4 ms, no late events) fail. They pass only on a quiet PC, and no quiet-PC gate run is recorded yet.
- 53 of 180 tasks in `TASKS.md` are done (T00.01 to T04.11); 127 are open, five of them owner tasks.
- Last verified code state (commit `f4fcea8`, then only docs changed in `06fa0a6`): `node tools/build.mjs` exits 0, the game file is 1,001,619 bytes; `node tools/selftest.mjs --all` 775/775 (774/775 on a loaded PC: only IT-040), `--all --slow` 778/778, `--smoke` SMOKE OK. Game `VERSION` is 0.1.0.
- Requirement rows in STATUS.md: 1,988 in total (B 921, E 364, I 343, P 360); 26 are Deferred by decision. STATUS.md section 1 still shows 0 Implemented and 1,962 Unimplemented (the counts were never updated after the start; see HANDOFF.md, stale list).
- Next: apply the two approved plan patches and prove every instrument sounds (`FLM-FIX-01`), then rerun the Phase 04 gate on a quiet PC (`FLM-T04.12`), then Phase 05 (3D stage).

## 2. Stack and versions

- One shipped file `Finger Lickin Music/FingerLickinMusic.html`, built from `src/shell.html` plus `src/NN-name.js` by `node tools/build.mjs`. Plain JavaScript (ES2020 at most), Web Audio synthesis, an own WebGL renderer (WebGL2, then WebGL1, then a 2D canvas "Abstract" tier), WebRTC DataChannel for multiplayer. Zero runtime dependencies, strict CSP, text-only DOM insertion (plan ADR-01 to ADR-16, Part 2).
- Tools: Node `.mjs` scripts with built-ins only. The plan expects Node 22 or newer; this PC has Node 24.22.1. No `package.json`, no `node_modules` in the game folder.
- Tests: an in-page self-test runner driven by headless Chrome. Node `playwright` is not installed, so `tools/lib-cdp.mjs` drives Chrome directly through the DevTools protocol (decision D1). Chrome path: `C:/Program Files/Google/Chrome/Application/chrome.exe` or the env variable `FLM_CHROMIUM`. Headless runs use software GL, so frame numbers are marked "(software GL)".
- Browser floors for the published claim (Part 1.6): Chromium 110, Firefox 115, Safari 16.4, iOS Safari 16.4, Android Chrome 110. Nothing is claimed until Phase 15 evidence exists.
- Size envelopes (RISK-60, OI-45): 1.25 MB at the Phase 05 gate, 2.20 MB at Phase 09, 2.50 MB hard limit at Phases 12, 13 and 16. Now 0.96 MB (76 percent of the Phase 05 envelope). D108: the owner approved 2.5 MB.
- Git: repo `s070s/HTML-Games`, work on `main`, folder `Finger Lickin Music/` only, commit by path. The branch `flm-implementation` was merged into main and deleted on 2026-10-29 at the owner's word.

## 3. Repository layout and key files

Under `C:\Users\GS\Desktop\Dev\HTML Games\Finger Lickin Music\`:
- `FingerLickinMusic.html`: the built game (committed). `FingerLickinMusic.test.html`: the test build with self-tests (gitignored, written by the build). Never hand-edit either.
- `src/shell.html` and the modules in load order: `01-core.js` (namespace, event bus, timers, log, errors, capabilities), `02-theory.js`, `03-model.js` (Song, Track, events, tempo map), `04-transport.js`, `05-audio.js` (context, buses, voice allocator, scheduler, metronome), `06-instruments.js` (128 programs and the drum kit), `07-input.js`, `08-mapping.js` (profiles A-F, chart generator), `09-rhythm.js` (judge, score, replay), `15-project.js`, `16-storage.js`, `26-ui.js`, `27-screens.js`, `27a-screens-calibration.js`, `28-modes.js`, `29-boot.js`, `30-content.js` (built-in songs, tutorial), `90-selftest.js` and the test modules `91-test-*.js`, `92-test-*.js`. Modules planned but not yet created: `10-midi` to `14-import`, `17-studio`, `18-render` to `22-character`, `23-dance`, `24-net`, `25-progress`; also `server/relay.mjs` and `test-corpus/`.
- `tools/build.mjs` (`--check`, `--online <relayUrl>`, `--quiet`), `tools/selftest.mjs` (`--group`, `--all`, `--slow`, `--smoke`, `--grep`, `--json`, `--timeout`, `--file`, `--headed`), `tools/perf.mjs` (`--scenario`, `--all`, `--repeat`, `--tier`, `--json`, `--timeout`), `tools/lib-cdp.mjs` (Chrome driver). Planned: `tools/make-corpus.mjs`, `server/relay.mjs`.
- `docs/IMPLEMENTATION-PLAN.md` (the design and roadmap, kept), `docs/SPECIFICATION.txt` (the verbatim source spec FLM-1.0 to 1.3.0, 3,193 lines, kept), `docs/LEDGER.md` (newest-first work log with decisions D1 to D124, assumptions, open issues OI-n, kept), `docs/STATUS.md` (requirement counts, phase gates, known defects, measurements, kept), `docs/plan-work/` (how the plan was produced: `parts/`, `brief/`, `tools/`, and `OPEN-ISSUES-stage1.md`, the list of cross-part conflicts and owner decisions of the planning session), `README.md`. Later phases add `docs/COMPATIBILITY.md` (Phase 12) and `docs/FINAL-REPORT.md` (Phase 16).
- Main plan parts: 0 how to use; 1 scope; 2 ADRs; 3 repo and tooling; 4 module map and event catalog; 5 data model; 6 module designs 6.1 to 6.31 (M-01 to M-31); 7 UI and text catalog; 8 import and export; 9 performance; 10 security, accessibility, error codes; 11 roadmap (T sections, lines 27472-31179); 12 tests; 13 risks; 14 release; 15 requirements matrix; appendices A to D.

## 4. Architecture and data

- One engine, many modes (Part 1.2, 4): one integer-tick timeline at PPQ 960, one Transport anchored to the audio clock, one Web Audio synthesizer, one input abstraction, one renderer with four quality tiers (High, Balanced, Low, Abstract), one Project model. Modes: menu, quickplay, instrument, freeplay, studio, library, import, dance, multiplayer, customize, settings, help, about, diagnostics, tutorial, results. Two modes are never active at once; the mode manager (M-28) runs a leave sequence and `assertClean()` before the next mode starts.
- Modules M-01 to M-31 (Part 4.1): Core, Theory, Model, Transport, Audio, Instruments, Input, Mapping, Rhythm, Midi, Zip, MusicXml, GuitarPro, Import, Project, Storage, Studio, Render, Rig, Animation, Stage, Character, Dance, Net, Progress, UI, Screens, Modes, Boot, Content, SelfTest. A module only uses lower-numbered modules and the event bus; each attaches one namespace to `window.FLM`.
- Time: ticks at PPQ 960; the audio clock is master; rendering only reads `Transport.positionAt(audioNow)`. Scheduler looks ahead on the audio clock (lookahead 120 ms, tick about 25 ms). Voices come from a pool with polyphony caps (limit 64 voices, 11 nodes per voice, 8 per drum hit), a 60 s voice cap and a panic path.
- Input: keyboard, Pointer/touch pads, polled gamepad and optional Web MIDI become one `InputEvent`; the mapper turns events into notes, chords and actions (profiles A-F); the judge applies calibration once and scores against windows (perfect, great, good, miss).
- Data (Part 5): `flm-project` v1 JSON with a migration framework; localStorage keys `flm.v1.*` plus IndexedDB `flm-db`; safe write with read-back and `.bak`; exports `.mid`, `.flm.json`, `.flmdance.json`, `.flmchar.json`, `.flmsettings.json` and a WAV mix. Network messages follow protocol version 1 (Part 5.16).
- Built-in content (Part 1.7): five original demo songs (Neon Boulevard, Rain on Glass Street, Circuit Bloom, Three Over Four, Four Floors Up), the tutorial song "First Steps", and eight character presets.
- Errors use the registries E-* (Part 10.6) and W-* (Part 8.8); screens are `SCR-*`, dialogs `DLG-*`, events `EVT-*`; user texts live in the Part 7.11 catalog (`FLM.Core.Text`).

## 5. Features: done and planned

Done (T00.01 to T04.11; see `TASKS.md`):
- Phase 01 foundation: shell and build tool, single-file packaging budget, Core module, capability detection and diagnostics, self-test runner and CDP driver, UI framework and accessibility, settings subset, mode manager, boot sequence, main menu, settings, help, about and diagnostics screens. Gate passed 2026-10-27 (246/246).
- Phase 02 timing: theory, song model, tempo/meter/key maps, Transport state machine with seek, loop, count-in and speed, shared transport bar. Gate passed (326/326).
- Phase 03 input and scoring: keyboard, pointer/touch, gamepad and Web MIDI sources, lifecycle, remapping, mapper profiles A-F, judge, score, replay, calibration. Gate passed (586/586).
- Phase 04 audio (built, gate open): AudioContext unlock, master chain and strips, voice allocator, lookahead scheduler, note lifecycle and panic, 128 synthesized programs plus drum kit, audio recovery matrix, diagnostics and calibration listen step, built-in demo content. Deferred in Phase 04: sampled sounds (SoundFont) are not supported by decision.

Planned (open rows in `TASKS.md`, plan Part 11):
- Phase 05 3D stage (12 T): renderer and tier fallback, scene graph, rig, animation controllers, visualizers, stage, camera director, note highway, degradation tests.
- Phase 06 Free Play (7): key/scale/tempo settings, metronome and count-in, live mapper, latency, recorder, SCR-FreePlay.
- Phase 07 MIDI import (10): SMF reader and parser, import pipeline, edge-case corpus, adapters, imported playback, inspection, library.
- Phase 08 rhythm song mode (8): four-button mapping and difficulty, scoring boundaries, highway readability, Instrument Mode, Quick Play, results, onboarding.
- Phase 09 Studio (14): project schema, editing, storage engine, library, session, recording, piano roll, mixer, exports, autosave and recovery, migration tests.
- Phase 10 characters (7), Phase 11 Dance Mode (13), Phase 12 MusicXML and Guitar Pro (10), Phase 13 multiplayer (12), Phase 14 advanced audio and performance (9), Phase 15 cross-browser and device validation (8), Phase 16 packaging and final delivery (10).
- Decided Deferred in v1 (Part 1.5): Collaborative Studio, SoundFont loading, Guitar Pro 6/7, audio-to-notes transcription, two players on one keyboard, host migration, late join, per-track effects beyond one global reverb, one-switch input.
- After all four games' tasklists (owner, 2026-10-30 and 2026-11-02): the MIDI soundtrack idea is for the other three games only; for this game the end audits are the input hit-window audit and the performance-on-any-device audit.

## 6. Owner rules and decisions

- Rules are in `HANDOFF.md` (push, usage stop, size, tests unmuted, device checks last).
- Owner decisions: license "All rights reserved" for all games (2026-10-26); one plan file of 4.2 MB accepted; flood rule drop-and-count then disconnect after a breach of 3 s (E-NET-011); dance chart seed formula kept (shared `settingsHash`); D108 size 2.5 MB; OI-50 and D113 plan patches approved 2026-10-31 13:32 with "i dont want missing instruments" (so a test must prove every instrument sounds); branch merged into main 2026-10-29; no weekly usage threshold (2026-10-29, see HANDOFF.md for the conflict); pushes after each checked batch (2026-10-29).
- Decision log: `docs/LEDGER.md` (D1 to D124 inside its entries, "Decisions" and "Owner actions" sections); open issue numbers OI-n are also in the LEDGER. Plan-level cross-part decisions: `docs/plan-work/OPEN-ISSUES-stage1.md`.

## 7. How to set up, build, test, run and release

Run from `C:\Users\GS\Desktop\Dev\HTML Games\Finger Lickin Music` (quote the path).
- Build: `node tools/build.mjs` (writes `FingerLickinMusic.html` and `FingerLickinMusic.test.html`); fast check only: `node tools/build.mjs --check`; Online edition: `node tools/build.mjs --online ws://127.0.0.1:8787` (needs the relay of Phase 13).
- Tests: `node tools/selftest.mjs --group <name>`; everything: `node tools/selftest.mjs --all --timeout 240` (about 4 minutes); plus the 10-minute loops: `--all --slow`; opens the shipped file and fails on any error: `--smoke`. Foundation guard after any change to M-01..M-09: `node tools/selftest.mjs --group core --group model --group transport --group audio --group rhythm` (about 40 s). Run heavy jobs through `node ~/.claude/scripts/heavy.mjs -- <cmd>`.
- Performance gate: `node tools/perf.mjs --repeat 3` (default set: build-size, boot-to-menu, content-expand, loop-drift-short, playback-dense (PT-004), chord-stress-1000 (PT-012)); `node tools/perf.mjs --scenario input-latency --scenario touch-layout` at the Phase 03 gate. Judging: worst run for counts, median for the rest, at least 5,000 events and 1,000 ticks as samples. Budgets that matter now: tickWorkMaxMs at most 4, lateEvents 0, tickIntervalMaxMs at most 95, voicesMax at most 64, audioNodesMax at most 704. Only a run on a quiet PC counts (a CPU test must take under 1 s).
- Corpus (Phase 07 on): `node tools/make-corpus.mjs --check` and `node tools/make-corpus.mjs`. Relay (Phase 13): `node server/relay.mjs --selftest`, `PORT=8787 node server/relay.mjs`.
- Run the game: open `FingerLickinMusic.html` from `file://` or any web server (never start a dev server from a shell; use the preview tools). Sound starts after the first click or key press.
- Release (Phase 16): final build of both editions, independent validation of the delivered file, complete acceptance suite, `docs/COMPATIBILITY.md`, `docs/FINAL-REPORT.md`, the release-blocking gate of Part 12.10, final commit `Finger Lickin Music: Phase 16 - packaging and final delivery`. The shipped file must be at most 2.5 MB; the owner wants one file for itch.io, a zip only when optimization is exhausted.

## 8. Conventions

- Commit messages: `Finger Lickin Music: <plain words>` for code, `Finger Lickin Music docs: <plain words>` for documents only; name the T section; commit at working boundaries and phase gates, by path, on main. No AI attribution.
- New files: UTF-8 with BOM, LF, ASCII only. JS: 2-space indent, `'use strict'` in each module IIFE, semicolons, ES2020 at most, no ES modules in the bundle. Node tools are `.mjs` with built-ins only.
- Names exactly as in plan Parts 4 and 5; status words only Implemented, Partial, Blocked, Unimplemented, Deferred; compatibility words Supported, Partial, Conversion, Unsupported.
- Procedure per T section (Part 0.4 Step 4): read the T section and the Part 6 module sections, implement exactly its deliverables, build, run the named groups, update STATUS.md and the LEDGER. A clean T section: Part 3.9. At a phase gate: full regression, 0.5 checklist, Appendix C, risk review (13.3), gate entry, one gate commit.
- Regression policy (Part 12.1.7) and the owner's size rule (one small file). Never weaken, skip or loosen a test or budget. Timing-sensitive real-clock tests flake under load: use the flake-triage skill.
- Test browsers stay unmuted; say once that game audio may play. Never kill browsers by image name.

## 9. Gotchas

- Performance numbers are valid only on a quiet PC; under load every run misses `tickWorkMaxMs` (young-generation garbage collection of 4 to 7 ms; with busy processes up to 1.3 s). Test runs from other sessions at the same time spoil a gate run.
- The note start costs about 0.32 ms (node creation of 3 oscillators, gains and a filter) against a 0.15 ms aim; only a sound change (fewer oscillators) would lower it.
- A freed voice handle must stay stale (UT-05-35): voice slots are not pooled objects.
- A drum voice must not ask for the end of its sources before `start()` (it threw for every drum source; fixed, UT-06-34).
- Real-clock tests (IT-040, TT-023, UT-07-04) flake under load (OI-18, OI-28, OI-34, OI-47). Rerun a failing check alone before calling it a bug.
- Headless Chrome uses software GL and may play audio from the speakers; real sound output is unverified headless (iOS/Safari unlock may need `pointerup`, OI-31).
- OI-27: the `touch-layout` perf scenario does not exist yet although the Phase 03 gate command names it; OI-14: lint rule S-07 (module-level global state) is not in `tools/build.mjs`; OI-5: the Core ErrorReporter drops function context members.
- Leftover locked browser profile folders `%TEMP%\claude\flm-profile-*` belong to the owner to delete.
- Windows: the game folder name has spaces; always quote paths. Git Bash may rewrite switches; use pwsh for native Windows commands.
- The plan assumes Linux, branches and "never push"; this PC is Windows, work is on main, and the push rule is an open owner question.

## 10. Open owner items

- `FLM-OWN-01`: which usage stop and push rule apply (sources disagree).
- `FLM-OWN-02`: confirm settings row `input.keys.more` (D38).
- `FLM-OWN-03`: approve the Part 7.11 text catalog patch (S-INP-09 per D52, S-AUD-01..05 per D88, calibration listen texts).
- `FLM-OWN-04`: delete `%TEMP%\claude\flm-profile-*`.
- `FLM-OWN-XT` (Phase 15): run the XT and LT device and other-browser tests.
- Questions that will arise later: relay hosting for the Online edition (Phase 13), whether to enable GitHub Pages (not enabled; makes the games public; ask first), the final push and publication (Phase 16).

## 11. Glossary

- T section / `T05.03`: one step of the plan roadmap (Part 11); `FLM-T05.03` in `TASKS.md`. Phase 05: group of T sections ended by a gate.
- Gate: the check that closes a phase: full regression plus the performance and risk review; one commit.
- R-ID (`R-B7.3-04`): one requirement row of the specification (B base, E edge cases, I improvements, P polish); AT-R-ID its acceptance test. UT/IT/FT/TT/PT/XT/FI/LT: unit, integration, file-format, timing, performance, cross-device, fault-injection and live manual tests.
- M-NN: module number (M-05 Audio). ADR: architecture decision record. OI-n: open issue in the LEDGER. D-n: decision in the LEDGER. RISK-n: risk register entry.
- Tick / PPQ 960: the integer musical time unit (960 per quarter note). Transport: the play/pause/seek/loop state machine. Scheduler: books notes ahead on the audio clock. Voice: one sounding note; polyphony cap: how many at once. Panic: stops all voices.
- Profiles A-F: ways of mapping four buttons to notes, chords and drums in Free Play. Judge: compares a press with the chart note (perfect, great, good, miss). Calibration: the three offsets for input, audio and visual latency.
- Tier: render quality level (High, Balanced, Low, Abstract). Standalone edition: no server; Online edition: build with a relay URL for room codes.
- Ledger: `docs/LEDGER.md`, the work log; its RESUME line is replaced by `TASKS.md`.

## 12. Sources

- Repo handoff `Finger Lickin Music/Handoff Finger Licking Music.txt` (state at 2026-10-29, stale parts listed in `HANDOFF.md`); `docs/LEDGER.md` (entries 2026-10-27 to 2026-10-31, standing rules, decisions, owner actions); `docs/STATUS.md`; `docs/IMPLEMENTATION-PLAN.md` Parts 0, 1, 3.9 and 11; `docs/plan-work/RESUME.md`, `PLAN-OF-WORK.md`, `OPEN-ISSUES-stage1.md`; `README.md`; `docs/SPECIFICATION.txt` (section list via the plan Part 0.1).
- `git log --oneline -- "Finger Lickin Music"` (commits listed in `TASKS.md` done rows).
- Memory (project HTML Games): `finger-lickin-music-implementation.md`, `breakpoint-tasklist-program.md`, `games-single-file-size-rule.md`, `test-browsers-unmuted.md`, `collision-hitbox-audit-at-end.md`, `owner-picks-short-deadlines.md`, `parallel-helpers-in-isolated-worktrees.md`.
- File and size facts (1,001,619 bytes, source module list, tool flags) were read from the repo on 2026-11-05.
