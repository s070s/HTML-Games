# Stages and release

Read this to place a project in its stage, pass a stage gate, prepare a launch or patch, or look back at a finished stretch of work.

## 1. Which stage the project is really in

1. Read the project's own docs, tasks and test command first. Note what they claim the stage is.
2. Gather evidence before judging the claim: recent history and working tree; design docs; architecture records; the task board (open items per area, compared with any summary index of those counts); tests; export settings; playtest notes.
3. Classify from the evidence, then report "claimed X, evidence shows Y", naming each disagreement.

| Stage | Evidence that places a project here |
|---|---|
| Concept | No design doc for any system, no game code |
| Systems design | Design docs exist, game code mostly empty |
| Technical setup | Engine chosen, but conventions, test run or export not yet working |
| Pre-production | Prototypes or a vertical slice; core loop not yet proven fun |
| Production | Design and architecture records, growing code, many open tasks across areas |
| Polish | Every mode and area reachable and playable; what remains is feel, art, audio, performance, bugs |
| Release | Exports verified; most open work is launch checklist items |

- "Feature-complete" is a claim until the main path was played end to end on a named date: a built system can still never run, or run wrongly, in real play.
- A missing input is reported as "not assessed: <what is missing>", never guessed; zero findings always come with what was searched.

## 2. Stage gates

Check only the gate for the next stage. A mature project is not asked to write documents after the fact; apply early gates to the new system or feature being added.

| Gate into | Checks |
|---|---|
| Systems design | Core loop and target audience stated in plain words; list of systems |
| Technical setup | Each system has a design doc with real content (a heading without a body counts as absent); the doc index matches the files |
| Pre-production | Engine and stack recorded; architecture and conventions recorded; known traps listed; decision log covers foundation choices; test runner has real tests; export or build runs |
| Production | A prototype or slice answered "is it fun"; verdict proceed, pivot or kill; task board with dependencies exists; no task contradicts a recorded decision |
| Polish | All designed mechanics implemented; main path played end to end; full test suite run now and clean; no open critical or high defect; performance inside budget; a recent playtest; no unexplained editor or console errors |
| Release | Launch readiness (section 3) says ready; export settings exist for each target; build job green on the release commit; release notes drafted |

Verdict rules:
- First match wins: FAIL > CONCERNS > NOT ASSESSED > PASS. The verdict advises the owner; it changes no project state.
- FAIL: failing suite or logged script error, open critical defect, red build, a killed prototype (or one pivoted 3 or more times without clear improvement), a missing foundation record.
- CONCERNS: stale playtest, skipped prototype, drifted index or counts, open high defects with a plan.
- A check that needs a person (feel, frame time on real target hardware) is "manual check needed" until someone does it.
- Before finalizing, ask: what did I read and what did I assume; is any PASS really a manual check; do the concerns together block?

Report: target stage, checklist with evidence per line, blockers (each with what closes it), concerns, verdict.

## 3. Launch readiness

1. Ask which targets: internal or jam, a small storefront, a large storefront, console, mobile. Emit only those targets' items.
2. Every scan reports "scanned N files, M hits": TODO/FIXME/HACK, placeholder or temp assets, debug output, hard-coded test values or local URLs, keys in source.
3. Mark unchecked items `[?]` (not assessed), distinct from `[ ]` (not done).

| Area | Ready when |
|---|---|
| Build and export | Every export setting produces a file of plausible size (check the file: an exporter can exit cleanly and write nothing, for example on a misspelled preset name); the exported build boots on a clean machine without the editor and goes menu, play, save, resume |
| Content | No placeholder left on the player path; all text proofread; no missing references; tutorial tried on a fresh save; every difficulty tried |
| Quality | No critical bug; each open major bug accepted with a reason; multi-hour soak run; a corrupted save recovers |
| Store page | Art, screenshots, trailer, description, honest tags; system requirements tried on matching hardware; installs from a fresh account; achievements work |
| Legal | License and source on record for every third-party asset and library; credits screen complete; privacy policy linked in game if any data is collected; terms if online |
| Age rating | Obtained for each target region and storefront that requires it |
| Console | Platform holder certification list, save-data rules, button prompts; plan several weeks and at least one rejection and resubmission |
| Support | Who answers players, known-issues page, crash and feedback route; monitoring if online |
| Day one | Known-issues list split into "fixed in day-one patch" and "accepted"; patch scope frozen before launch |

End with READY, NOT READY or CONDITIONAL (state the unmet condition), blockers and accepted risks listed apart. A high-likelihood, high-impact risk blocks unless accepted with a reason.

State rollback: how to revert build or listing, who decides, what triggers it, and whether it was ever exercised. Solo developers keep the sign-offs as one checklist per area.

For a routine release candidate, run only build, tests, open-defect and notes checks. Publishing or tagging always waits for the owner's approval.

## 4. Day-one patch and hotfix

Severity S1 to S4: `playtest-and-qa.md`, "QA plan". Only S1 and S2 are for these two flows; lower goes into the normal fix flow.

| | Day-one patch | Hotfix |
|---|---|---|
| When | Release candidate passed its gate; known must-fix issues remain | A live build is broken (S1 or S2) |
| Scope | Fix only; defer anything over about half a working day or needing architecture changes | Smallest possible diff for one defect |
| Approval | Owner approves the include/defer table; warn if the total exceeds a day | Owner approves root cause and proposed diff before editing, and again before merge |

1. Write the rollback plan (revert point, decider, trigger such as "N critical reports within X hours") before changing code.
2. Branch from the released point; no refactor or cleanup rides along.
3. Test the affected area chosen by dependency, not by changed file (a save fix runs save and load tests); if packaging changed, boot the exported build.
4. A fix whose checks fail or never ran leaves the patch, unless the owner accepts that risk explicitly.
5. Confirm the fix landed on the trunk and on every maintained release line; record it in changelog and patch notes.

After launch, agree a cadence: acknowledge a confirmed crash or data loss within hours, hotfix in 1 to 3 days; content patches every 2 to 4 weeks for the first quarter.

A single-player game without live service needs no seasons or stores: treat a requested "event" as a one-time content addition unless the owner changes scope.

## 5. Changelog and patch notes

1. Classify every commit in range as game (something a player can experience) or tooling/process; unclear counts as tooling. State "N of M commits used". If none are game commits, stop and ask for the right range.
2. Cross-check against tasks closed in the range: they show what shipped better than commit subjects.

| | Developer changelog | Player patch notes |
|---|---|---|
| Contains | Features, improvements, fixes, balance old to new with reason, known issues, task ids, commit range, counts including excluded ones | New content, gameplay changes, quality of life, fixes by area, performance, known issues with workarounds |
| Never contains | Tooling work written as game changes | File paths, task ids, hashes, internal system names, people's names |

Balance changes give before, after and why, in player terms ("this weapon made mid-game fights trivial, so it now matches its tier").

## 6. Scope check: planned versus built

1. Find the baseline: the plan or design doc that drove the work (if deleted on completion, recover it from history). List its items.
2. List what exists now from code, commits and open tasks.
3. Report original count, current count, additions (source, justified or not, size), removals (reason, impact), net percentage.

| Net growth | Verdict |
|---|---|
| up to 10% | PASS |
| over 10% to 25% | CONCERNS: name the additions to cut |
| over 25% to 50% | FAIL: cut, or extend the plan on purpose |
| over 50% | FAIL: stop and re-plan |

- A baseline with no listed items, or a current state that cannot be read, is NOT ASSESSED, never 0%. It ranks below CONCERNS and above PASS.
- An addition without an equal cut or an explicit extension is creep, even when sensible.
- Early warnings: list grew since last check; nothing ever deferred; estimates rising; "one more thing" additions; dates moved twice. 2 or 3 of these: warn; 4 or 5: cut now.

## 7. Retrospective and postmortem

Retrospective covers one iteration; postmortem covers a milestone or the project.

1. Read the last one first; mark each action done, in progress or not started. Repeated "not started" is the top finding.
2. Gather numbers before narrative: commits, tasks finished, carried over and added, TODO count trend, test count, most-changed files. Search history and notes for reverts and "wrong first".
3. Retrospective shape: metrics table with previous values; earlier actions; what went right and what went wrong (at most 5 each, with evidence); what was cut and whether rightly; the one thing that would have changed most if known at the start; actions with "how we will know".
4. Postmortem shape: summary; numbers; went well, went wrong, surprises; patterns (recurring bug class, estimate drift, findings guessed without checking the live game, quality trend);
   5 to 10 lessons as pattern, evidence, root cause, impact, action, verification; whether the scope was met, partly met or missed.

Blame processes and decisions, not people. A third occurrence of one bug shape is a systemic gap.

## Gotchas

- A test run can exit 0 while logging script errors or waiting at a debugger prompt: read the log.
- Headless or editor test passes do not prove the export works.
- A milestone marked done only in prose, not on the task board, hides open work.
- A certification or store section for a target nobody chose makes readers skip the whole list.
- A day-one patch on a candidate that never passed its own gate is that gate arriving late.
