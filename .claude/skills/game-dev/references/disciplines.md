# Disciplines and cross-discipline pipelines

Read this when a piece of game work needs more than one discipline, or you must decide who settles a question and in what order.

## 1. Scale first

1. One discipline with no real dependency on another: do that job directly, no pipeline.
2. Several that one pipeline below covers: run that pipeline, skipping phases that have nothing to decide. Say which roles take part.
3. Several pipelines: order them where one output feeds the next (combat rules before juice); run independent ones side by side.
4. Read the project's own docs, tasks and test command first. A solo developer or one agent takes the roles in turn. Running helpers at once: skill parallel-helpers.

## 2. Who decides what

| Discipline | Decides | Hands over |
|---|---|---|
| Design | Core loop, mechanics, difficulty across the game | Rules, edge cases, acceptance criteria |
| Systems | Formulas, curves, drop rates, interaction matrices | Named formula, variable ranges, output bounds, worked example |
| Level | Layout, pacing, encounters, placement | Layout with critical and optional paths, encounter list, intensity curve |
| Narrative | Story structure, branches, endings | Beat purpose, node and outcome design |
| Writing | Voice, final lines and item text | Text in the game's data format with speaker and context |
| World | Lore, factions, history, world rules | Canon entries checked against existing ones |
| Art | Visual direction and readability | Palette, style targets, asset list (unique or shared) |
| Technical art | Shaders, effects, art budgets | Effects inside the frame budget |
| Audio | Sonic identity, mix, adaptive states | Palette, state map, bus layout |
| Sound | Individual cues and ambience | Cue sheet and event list |
| Gameplay code | Structure of mechanics | Working code, data-driven tuning values |
| AI code | Enemy and companion behaviour | Behaviour in the project's one AI architecture |
| Engine | Idiom, core performance, engine limits | Validated approach or a flagged risk |
| UI | Screen implementation, data binding | Screen that shows state and does not own it |
| UX | Flow, information hierarchy, input plan | Flow with every input method covered |
| QA | Severity, test strategy, readiness | Tests or cases, verdict with evidence |
| Performance | Budgets, bottleneck attribution | Before and after numbers on a named scenario |
| Accessibility | Barriers for motor, vision, hearing, cognition | Findings: blocking, recommended, nice to have |
| Localization | String keys, fit, format | Coverage gaps and key list |
| Release | Version, build, ship checks | Verified build and notes |

Conflicts: creative against creative goes to whoever owns the creative vision; technical against technical to the technical lead; scope against schedule to the producer (the owner when solo).
Creative against technical to both leads with the producer mediating; accessibility blockers win unless the owner accepts them.

## 3. Rules for every pipeline

- Give each role only the facts it needs; it returns a short decision summary and any blocker.
- A phase is done only when the file, value or call site it reports is found by reading or searching; a fluent summary is not proof.
- A blocked phase stops everything that depends on it; report partially, naming the blocker.
- Get the owner's approval before starting costly parallel work and before recording new design facts in docs.

## 4. Combat feature

| Phase | Who (same row runs together) | Hands on | Check before next |
|---|---|---|---|
| 1 Design | Design, systems | Rules, formulas, edge cases, tuning values, acceptance criteria | Numbers reconcile with existing damage, progression and resource maths |
| 2 Architecture | Gameplay code, AI code; engine reviews | Data shape and shared contract between player and enemy side | Owner approves; no second AI or damage path introduced |
| 3 Build | Gameplay code, AI code, technical art, sound | Code, hit feedback, cue specs | Built against the agreed contract |
| 4 Integration | Gameplay code | One working feature | Respects existing modifiers: armour, critical hits, status effects, cost limits |
| 5 Validation | QA | Automated tests from the criteria | Suite passes with no logged errors |

## 5. Level or area

| Phase | Who | Hands on | Check before next |
|---|---|---|---|
| 1 Direction | World, art; narrative if it carries a story beat | Lore constraints, visual targets, beat purpose | Constraints do not contradict each other |
| 2 Layout | Level | Spatial layout, pacing with rest points, placements, wayfinding | Connections to other areas already exist or are approved as new scope |
| 3 Systems | Systems | Encounter composition, rewards, difficulty for this tier | Fits the game-wide curve |
| 4 Production and access | Art, accessibility | Unique and shared assets, sight lines, navigation clarity | No unacknowledged blocker |
| 5 Test | QA | Critical path, boundaries, softlocks | Every spawn and landing point verified in the running game |

Level traps:
- Marker coordinates are relative to the parent: world coordinates entered under a moved parent spawn actors off the map.
- Walkable floor outside every baked navigation region renders fine and is unusable by AI; rebake and query it.
- "Near the navigation mesh" does not mean in bounds: meshes can cover wall tops. Test teleport, grapple and portal landings with a physics check.

## 6. Audio

| Phase | Who | Hands on | Check before next |
|---|---|---|---|
| 1 Direction | Audio | One-sentence sonic thesis, frequency ownership, state hooks, bus routing | The live bus layout was read, not assumed |
| 2 Specify | Sound, accessibility | Cue sheet: trigger, 2D or positional, variation range, concurrency, cooldown, priority; which cues need a visual pair | Each critical cue has its pair |
| 3 Engine review | Engine | Voice pooling and positional approach | No blocker |
| 4 Wire | Gameplay code | Call sites through the one audio entry point | Search finds every cue's caller; every player is on a named bus |

- Default mix priority: dialogue over gameplay feedback over music over ambience; a deviation needs a reason.
- A sound heard more than about 3 times a minute gets variants or pitch and volume jitter.
- Layer adaptive music up and down rather than swapping tracks; check each game mode's pacing separately.
- Name files by category, context, name and variant. State whether assets exist; if not, specify placeholders and the replacement path (skill licensed-asset-sourcing).

## 7. Story beat

| Phase | Who | Hands on | Check before next |
|---|---|---|---|
| 1 Direction | Narrative | Purpose, characters and motives, tone, lore dependencies, dialogue node types | The beat's trigger is reachable in the current build |
| 2 Draft | World, writing, art | Lore entries, lines, character and scene direction | Owner approves all three together |
| 3 Placement | Level | Triggers, environmental storytelling, pacing | Placement matches the draft |
| 4 Consistency | Narrative | Audit of mechanics against story claims, and of branches | No open contradiction |
| 5 Polish | Writing, localization | Line lengths, placeholders, strings not yet keyed | Gaps listed |

- Attach each reward or state change to the outcome that earns it: an effect listed beside one that can be refused still fires when the refusal happens.
- Choices leading to the same next node with only different wording are not choices: give them consequences or cut them.
- A check's failure branch must read as failure and match its mechanical result; a choice must not assume state its gate does not guarantee.
- Keep dialogue lines within the box (about 120 characters unless the UI says otherwise); use named placeholders, never joined strings.
- Mark lore as established, provisional or under review, and whether the player sees it; faction fiction must match what the code makes that faction do.

## 8. UI screen

| Phase | Who | Hands on | Check before next |
|---|---|---|---|
| 1 Flow | UX | Flow, information tiers (survival, tactical, strategic, meta), keyboard and gamepad plan | Existing shared UI patterns listed for reuse |
| 2 Visual | Art | Theme, typography, states | Works within the project theme |
| 3 Build | UI; engine only if structure is unclear | Screen bound to game events, all text keyed for translation | Files and nodes exist |
| 4 Review | UX, art, accessibility (all report) | Keyboard-only and gamepad-only runs, smallest and largest resolution, findings | No blocker left |
| 5 Finish | UI | Skippable animation, sounds through the audio entry point, overlap test | Layout checked at the real default resolution |

- Headless test windows can be tiny (64 by 64), collapsing anchors: set the real size before any layout claim.
- Test that widgets do not intersect rather than pinning coordinates.

## 9. Polish pass

| Phase | Who | Hands on | Check before next |
|---|---|---|---|
| 1 Assess | Performance, design | Bottlenecks with numbers, rough-feel list, state of placeholder assets | Baseline recorded |
| 2 Optimize | Performance; engine for root causes | Fixes with before and after | Game feel unchanged |
| 2 Visual (parallel) | Technical art | Effects, screen shake, hit feedback, lower-quality settings | Inside frame budget |
| 2 Audio (parallel) | Sound | Missing cues, balance | Events wired |
| 3 Harden | QA | Edge cases, rapid input, odd order, soak | Regression tests added |
| 4 Verdict | QA | Ready, or needs more work | Claimed numbers reproduce |

With no final art or audio yet, polish means feel, effects, frame budget and stability; say so instead of proposing asset touch-ups. Unfixed findings become tasks on the project's own board.

## Gotchas

- Headless runs may pace frames artificially or run uncapped when paused: check that the number moves with load before trusting it.
- A producer of events with no listener, or the reverse, looks finished in review: see skill wired-one-end-hunter.
- Player side and enemy side built before agreeing the contract will disagree at integration.
- Skipping the roles that have nothing to decide is correct; running the whole roster for a one-value change is waste.
