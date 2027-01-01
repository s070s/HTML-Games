# Gameplay code review
Read when reviewing gameplay, AI, shader or save code, changing engine settings, or measuring game performance.

Engine rules on delta time, fixed step, input, saves and pooling are in skill tech-guides (games/game-dev.md and the engine file): apply them, then the checks below.

## Review order
1. Read the changed files in full, the project's conventions, decisions log and known-traps list. A missing input is `not assessed: <what>`, never a clean pass; zero findings come with what was searched.
2. Decisions: contradicts a recorded one = violation (blocking); diverges without contradicting = drift (warning); none recorded → say so.
3. Run the game checks, rate by player impact (not style), and verify each finding at its file and line, another agent's included.
4. Validate changed scripts with the engine's own tools, read its log, run the related tests (skill gate-and-ci-verdict).

## Game checks
| Check | Look for |
|---|---|
| Frame independence | per-frame `+=` on position, velocity or timers without elapsed time; movement or forces outside the fixed step; frame counts used as durations |
| Per-frame allocation | new objects, containers, string building, lambdas in update loops, AI cost and planner inner loops included |
| State | several booleans that can combine into impossible states → explicit state machine; a flag or whitelist standing in for what the AI or rules should derive |
| Scene change | listeners disconnected, timers stopped, pooled objects returned; no scene change from inside a callback of the scene being left; references cached across a run restart that replaces state in place |
| Deferred callbacks | captures an object that can be freed before it fires → bind a method of that object or capture a weak reference |
| Ordering | a grant or spawn before the container it goes into is rebuilt |
| Tuning values | damage, speed, cooldown, drop rate in data tables or editor properties, not literals |
| Input | named actions, not raw keys |
| Invented API | every unfamiliar method, signal or enum checked against the installed engine version (its docs or script validation), not memory |
| Dead wiring | a reader of a group, tag or event nothing writes fails silently (skill wired-one-end-hunter) |

## AI code
- Sensors write facts into a shared state; actions read it; no action reads another's private state.
- A new move order every frame restarts pathing and stuck detection: follow or chase uses a track-target path, a one-shot order goes on entering the state.
- Walkable geometry must be part of what the navmesh bake reads, or agents never path onto it.
- A line-of-sight ray ending on a surface can hit that surface: exclude the target, aim at eye height, allow a contact tolerance.
- A friendly agent needs its team set on both targeting sides; "no faction" often defaults to hostile.
- Stagger replanning and scans across agents; bound the planner (depth, node count, closed set).
- Enemies should signal intent and be learnable; optimal play is not the goal.

## Shader code
- Read the project's renderer and target hardware first; do not propose features that renderer lacks.
- Flag: texture reads in loops; full precision where lower suffices; per-pixel branching where `mix`/`step` works; no mipmaps at varying distance; transparent overdraw; one-pass wide blur instead of two passes.
- Tunable values are typed, hinted parameters, not constants in the body.
- A 60 FPS GPU starting split of 16.6 ms: geometry 4-6, lighting 2-3, shadows 2-3, effects 1-2, post 1-2, UI under 1. Profile on the real renderer.

## Save data integrity
An offline single-player game: review integrity, not netcode or anti-cheat; search for networking calls first, and any hit is a scope change to raise with the owner.
1. List every system that writes a save; check each changed one.
2. A temporary override (sandbox, debug, challenge mode) must snapshot the persisted slice on entry and save that snapshot while active; otherwise a quit or autosave mid-override stores values no load can repair. Verify by reading the file on disk during the override, not memory after teardown.
3. Corrupt, truncated, edited or older-version file → reject or fall back to a backup with no crash and no half-restored world.
4. No secrets or personal data in saves or logs; a proposed telemetry or cloud feature needs its collected data and retention stated first.
Loss or corruption of player progress is High at least.

## Changing engine settings
1. Read the current value and why it was chosen (decisions log): renderer, physics backend, layer names, input map are project-wide.
2. Ask the owner before changing one that was chosen deliberately.
3. Write it through the engine's own tools: an open editor can overwrite a hand edit of its config file.
4. Read it back, report old → new, say whether a reload or restart is needed, and check the config diff for machine-local entries.
5. Before an engine upgrade: read the official migration guide between both versions, search for removed, renamed and default-changed API, report file / API / effort, and change nothing yet. Update the CI engine pin with the local one.

## Measuring performance of headless runs
Method: skill performance-engineering. Game traps:
- A headless or unfocused run may sleep between frames; you measure the sleep. Disable the pacing.
- Engine time monitors can be wrong in script-driven runs (seen larger than the whole frame): trust wall time.
- A paused or modal screen spins an uncapped loop: you measure the probe, not the game.
- Headless gives CPU cost only; GPU numbers need a windowed run.
- Report average, median, p95, max and spikes (over 2× the median), node and memory change, against a recorded baseline on the same machine.
- Attribute before fixing: switch off just the suspected system mid-run and see the frame time move.

## Godot
- A lambda that captured a freed object logs "Lambda capture ... was freed" and receives `null`; a check inside the body cannot prevent the error. Connect a method of that object, or capture `weakref()`.
- `RefCounted` has no cycle collector: a helper holding its `RefCounted` owner leaks both. A headless run with `--verbose` lists leaked instances at exit.
- Autoload names do not resolve in scripts compiled by a `-s` run: use `get_node_or_null("/root/Name")` there, and keep gameplay class names out of autoload scripts that would close a cycle.
- `set_process(false)` before the node is ready does not stick: entering ready re-enables it for scripts that override the callback.
- `set_meta()` rejects names that are not identifiers (a dot, for one): only an error line, nothing stored.
- Hand-written `Transform3D(...)` in a scene file lists the basis by rows: check the loaded transform, not the text.
- Change project settings with `ProjectSettings` or the editor dialog, never in `project.godot` while the editor is open.
- Headless frames sleep `OS.low_processor_usage_mode_sleep_usec` (default 6900): set it to 0 when measuring.
- Headless uses a dummy renderer: it proves nothing about a shader; run windowed and read the log for shader errors.
- Compatibility renderer: no compute shaders or compositor effects, and several Forward+ environment effects are missing; screen effects use a shader reading `hint_screen_texture`. Check the renderer feature table of the pinned version.
- A `CPUParticles3D` with no mesh draws nothing.

## Report shape
Scope and files read; findings by severity (file:line, evidence, verified or unverified claim); decisions: compliant / drift / violation / none recorded / not assessed; required changes; suggestions; verdict: not assessed / approved / approved with suggestions / changes required.

## Gotchas
- A rules checklist for a system is assembled on demand (required / forbidden / limits, each with its source doc), not saved as a second copy that drifts.
- A debt comment already on the task list or known-traps list is not a new finding; state how many files were scanned.
- A new global singleton needs a run-wide reason; engine-generic code must not reference game code.
- A locally cleaner design that contradicts a recorded decision is raised with the owner, not swapped in silently.
