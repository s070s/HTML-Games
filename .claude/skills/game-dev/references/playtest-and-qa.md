# Playtest and QA
Read when planning or reporting a playtest, choosing what evidence a game change needs, running smoke or soak runs, or judging a "done" claim.

First read the project's own docs, task list and test command. A missing input (build, design doc, run, artifact) is reported as `not assessed: <what is missing>`, never guessed; zero findings come with what was searched.

## Playtest
1. Write 3-5 observable questions first ("does a new player use the dodge within two encounters?", not "is it fun?"). Check: each can be answered by watching.
2. Pick the mode: human session (hand over the report shape below, blank), analysis of raw notes (compare with the design doc of that system and flag each contradiction), or scripted self-test (the engine's own tools drive input and read state, screenshots and the log).
3. Record what players did apart from what they said; behaviour outranks opinion.
4. A scripted run shows reachability, completion, crashes and assertions, never hesitation, confusion or delight. Report facts only ("state check failed at step 4"), label it a self-test, and say it does not replace human testers.
5. Grade by evidence, then route: design change (re-read that design section), balance, bug (task list), polish (log only). Give the top 3 priorities.

| Severity | Evidence needed (5 testers) | Self-test |
|---|---|---|
| Critical | crash, softlock or cannot proceed; or 4+ hit the same issue | crash or softlock, reproduced on N/N runs |
| Major | 3+, seen in behaviour, not just said | only with human confirmation |
| Minor | 2 said it, or 1 showed it | only with human confirmation |
| Observation | one small signal: watch next session | default for anything that is not a crash |

State the real sample size. With fewer than 5 testers give raw counts ("2 of 3"), and do not scale them up.

Report shape: build, date, mode, testers, duration; questions (answered / partial / no); table of id, finding, severity, evidence, game moment, recommendation; bugs with reproduction rate; what worked, pain and confusion points (human only); routed findings; top 3.

## QA plan: evidence by kind of item
Resolve the scope (task, system, recent changes) first. No items found → say so and name the search; never produce empty tables. Look for open work written as prose too, not only as task lines.

| Kind | Signs | Evidence that counts |
|---|---|---|
| Logic | formulas, thresholds, state machines, AI decisions | headless test that uses the real producer and consumer |
| Integration | crosses systems, signals, save/load, level change | test or scripted play drive that boots the real game |
| Feel / visual | animation, effects, camera, "feels" | screenshot or capture plus a person's sign-off; add a numeric check where one exists (a shake of a fraction of a pixel looks fine in a still) |
| UI | HUD, menus, dialogue | walkthrough with screenshots, and an overlap or off-screen check: content checks pass on a misplaced widget |
| Data | values only, no new logic | the data loads and entry counts match |

- Between Logic and Integration, choose Integration. Test only what the task and design doc state; report gaps.
- Subjective criteria ("snappy") → propose 2-3 binary versions (e.g. a response-time limit) and ask the owner.
- Manual case: precondition, numbered steps, expected result, binary pass criterion.
- Bug report: id, title, severity, frequency, build, platform, steps from a known start, expected, actual, log lines or screenshot.

Priority = severity (S1 crash, save or data loss, progression blocker, security; S2 major feature broken; S3 minor; S4 polish) × frequency (F1 always; F2 over 50%; F3 10-50%; F4 rare):
P0 = any S1, or S2+F1; P1 = S2+F2, S3+F1; P2 = S2+F3, S2+F4, S3+F2; P3 = S3+F3, S4+F1; P4 = the rest.
Sign-off, first match: anything in scope blocked or unrun → not assessed; any P0 or P1 open → not approved; only P2-P4 → approved with conditions; none → approved.

## Headless smoke suites
The pass rule is skill gate-and-ci-verdict (exit code AND no error marker AND within timeout AND tests actually ran). Game specifics:
1. Confirm the engine binary and its version by running it; recorded paths go stale.
2. In a fresh checkout or worktree, import assets (build the engine cache) before trusting red or green; do it again after adding a new globally named class.
3. Error markers: an engine script error often aborts only the current function, so the suite continues and exits 0 (Godot: a line starting `SCRIPT ERROR`, or a `debug>` prompt under `-d`; Unity: an exception in the log).
4. Run plain, and again under the debugger when the engine has one; a debugger prompt turns an error into a hang.
5. Scope: suites that name the changed scripts or systems; then check that every Logic and Integration item has a suite that ran. A named suite that does not exist is a gap.
6. Check the editor/engine log for new errors (fail) and warnings (note).
7. Ask the owner one thing only: did anything no suite can see fail when played? Unanswered = not assessed, not a pass.

Verdict, first match: FAIL; NOT ASSESSED; PASS WITH WARNINGS (coverage gap); PASS.

Writing suites: reuse the project's shared base (check, report, fail on engine errors, wait-until on the game clock) before writing helpers; record a failed check and continue rather than aborting on the first; extract a helper only when two suites need it.

## Soak runs
1. Force accumulation instead of waiting: many spawn waves, repeated level loads, forced weather or time jumps, autosave cycles; keep the test player alive if death would end the run. Run a new section once before calling it coverage.
2. Human protocol by length: 30 min → checkpoints every 10; 1 h → every 15; 2 h → every 20; 4 h → every 30.
3. At each checkpoint record memory, object count, orphaned objects, frame time, stability, and player fatigue (boredom, repetition, discomfort).
4. Compare with this run's own T+0 in the unit the tool shows. Flag growth over 20% after the first 15 minutes; orphaned objects should return to the T+0 value after a level unload.
5. A run that stops early is `not assessed: reached T+x of y`, never a pass: slow leaks show late. A written protocol is not a result until someone runs it.

## Regression map
Keep one index: known bug class or critical system → guarding test → COVERED / PARTIAL / MISSING / EXEMPT (needs hardware or a person). Confirm each named test file still exists; flag systems changed since the last update with no test; ask before removing an entry. An empty list on either side is no score, not 0% or 100%.

| Common game bug class | Guard that catches its return |
|---|---|
| Callback fires after its object was freed | destroy the object with a timer or signal pending, scan the log |
| Level change leaves listeners, timers or references | load and unload repeatedly, compare object counts |
| Pause not released, or a screen that does not pause | enumerate every screen that should pause, test each |
| Temporary override (debug or special mode) saved as real progress | save while active, read the file |
| Grant runs before its container is rebuilt | assert the item is usable, not only listed |
| Result depends on frame rate or load | run at another tick rate or with injected stalls |

A new bug fix adds its guard before it counts as fixed.

## Judging a "done" claim
1. Find the claim, then its evidence: a test naming it, or a retained screenshot or session note for feel and UI.
2. Read the test. No assertions = blocking; 1-2 = thin. Check it has a positive control (something that must trip it), that it boots what its heading claims, and that labels name the measured fact.
3. Check it ran since the change (run it, or find the log); existence is not execution.
4. Grade each claim ADEQUATE (ran, substantive, or manual artifact), INCOMPLETE (thin, stale, no artifact), MISSING (looked, found nothing), NOT ASSESSED (could not look). Overall verdict: any MISSING or INCOMPLETE wins, then NOT ASSESSED, then ADEQUATE.
A "feature complete" list or a prose status line is a claim, not evidence.

## Gotchas
- An intermittent red: skill flake-triage. No load injector in the project → add one (seeded main-thread stalls: rare long ones, every frame slow, one very long frame at boot).
- A test that turns red after a correct fix may have depended on the bug; check before rewriting its assertion.
- Suites report success in different formats: never grep for one pass string.
- A suite that builds a bare component instead of booting the real owner cannot catch wiring bugs.
