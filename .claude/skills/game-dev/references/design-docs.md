# Design documents: write, review, keep true

Read when writing or changing a game system's design document, reviewing one or all of them, or checking docs against data and code.

Read the project's design docs, tasks and test command first, and keep its existing headings and voice; do not add a second template beside it. A missing input is reported as "not assessed: <what is missing>", and zero findings always name what was searched.

## Sections of one system's document

| Section | Must state | Need |
|---|---|---|
| Overview | What the system is, one paragraph | required |
| Player experience | The feeling or decision it gives | advisory |
| Detailed rules | States, triggers, order, limits; implementable without guessing | required |
| Formulas | See below | required if it has numbers |
| Edge cases | Zero, min, max, broken sequence, degenerate strategy, each with its resolution (never "handle appropriately") | required |
| Dependencies | What it reads, writes and expects, linked from both documents | required |
| Tuning knobs | Each adjustable value, safe range, gameplay effect, where it lives (data file, not buried constant) | advisory |
| Acceptance | Testable outcomes, functional and feel | required |
| Open questions | Every undecided point | when any |

## Formulas
1. Named expression: `damage = max(1, floor(base * (1 + bonus) - armor))`.
2. Variable table:

| Symbol | Type | Range | Source (data file, computed, constant) |
|---|---|---|---|
| base | int | 5-200 | weapon data |
| bonus | float | 0-1.5 | computed from upgrades |
| armor | int | 0-150 | enemy data |

3. Output range and why: here at least 1, at most 500.
4. Worked example: base 20, bonus 0.25, armor 8 gives 17.

Set the target first (such as time-to-kill per enemy tier) and derive health and damage from it. Put new content into existing tiers and curves. For interacting elements (status effects, damage types, factions) tabulate every combination. Mark each feedback loop intended or to be dampened.

## Writing order
1. Extend the existing document that owns the topic; a new one only if none does, confirmed with the owner and added to the index.
2. Per section: what it must cover, questions, 2-4 options with trade-offs where there is a real choice, owner decides, write it at once.
3. After each write, search the other docs for the same names and values. A conflict is shown with both sides, never silently overwritten.
4. Undecided goes under open questions, not into the rules as a default; when settled, resolve it there with the date.

## Light form for a small change
1. Classify: tuning (number only), tweak (behaviour, no new state), addition (1-2 new states). A new system, changed core rules or a ripple across documents gets the full form.
2. Find the governing section and where the live value sits (data file, constant, exported field).
3. Write: type, system, doc section, old to new value or rule, reason, files affected, acceptance checks including the regression to watch.
4. Attach it to the task (skill project-tasks). If the design doc now says something false, show old and new text and update it once approved.

## Review one document (read-only)
1. Read all of it before judging any part; then the documents it names and those that mention it.
2. Check the sections table; an empty heading counts as missing.
3. Every mechanic traces to an existing system or pillar; an orphan is scope creep or an unwritten pillar.
4. Run formulas at boundary inputs (negative, divide by zero, overflow); check edge cases against the main rules and dependencies in both directions.
5. For built systems, check 2-4 concrete claims (a count, a formula, a named mechanic) against the code. Drift is a top finding.
6. Reachability: can the player actually trigger the stated effect, with no impossible condition or unknown id?
7. Cite section and text per finding, offer directions rather than mandates, and use an independent reader where possible.

Report: completeness X of N required; fit; consistency; drift; edge cases; dependencies; strengths; required fixes; recommended fixes; size (S: one system, no formulas, under 3 dependencies; L or XL: several systems, 3+ formulas).

Verdict: NOT ASSESSED / APPROVED / NEEDS REVISION / MAJOR REVISION. NOT ASSESSED beats a guessed APPROVED; a known serious problem beats NOT ASSESSED.

## Review all documents together
Fewer than 2 readable documents, or a pass that covered nothing, is NOT ASSESSED for that pass. Read the rules, specification and cross-reference parts first, the rest where needed.
1. Consistency: rules one document breaks in another, one-sided or outdated links, behaviour described the old way.
2. Whole-game design:

| Problem | Test |
|---|---|
| Competing progression loops | Two systems each claim to be the driver of one reward |
| Attention overload | How many systems demand active management in the same moment |
| Dominant strategy | One option better than the rest with no trade-off, also across systems |
| Economy imbalance | Per resource, list sources and sinks; flag either without the other |
| Curve mismatch | Enemy scaling against player power growth |
| Experience drift | A system serves none of the stated target experiences |

3. Trace 2-3 real moments where several systems fire: trigger, order, whether one output is valid input to the next, what the player sees.

Report: BLOCKER (contradictory or undefined), WARNING (unintended outcome), NOTE; verdict PASS / CONCERNS / FAIL / NOT ASSESSED. The owner decides which of two conflicting documents is right.

## Names and numbers check
1. Collect named things (items, enemies, abilities) and the stats beside them (damage, cost, cooldown, range, tier count); use the project's registry if it has one, else rebuild the list each run.
2. Search the other documents for each name and compare with its home document, including the facts behind cross-references.
3. Classify CONFLICT (different values), STALE (one side older by git history) or NOTE.

## Stated versus authored counts
1. Extract every stated count ("12 enemy types").
2. Count the real entries in the data files, and look for a test that asserts the count and passes when run.

| Stated | Found | Guard test | Status |
|---|---|---|---|

COMPLETE needs both the count and a passing test that asserts it; otherwise IN PROGRESS, NOT STARTED or NOT ASSESSED. Report how many claims were checked, which gaps no task tracks, and CLEAN or DRIFT FOUND. A wrong number in a doc is fixed in the doc.

## Spread a design change
1. Diff with git, not by eye: `git diff HEAD -- <doc>`; if empty, `git diff HEAD~1 HEAD -- <doc>`. An untracked new file has nothing to propagate.
2. Summarize per section: rule added or removed, value or formula changed.
3. Search other docs and decision records for the file name, terms and old values; search the implementing code and data for the constants.
4. Mark each hit still valid, needs review or likely stale, quoting old assumption against new text. Report before editing, then settle each: update the doc, task the code change, or record intended divergence.

## Write a document from existing code
1. Check for an existing document: then this is a drift check, shown as a diff.
2. Read every file of the system; record mechanics, formulas, states, signals or events and tunables with `file:line`. Group by system, not file.
3. Stop if there is nothing to infer from (no mechanic, formula or tunable, or under about 20 non-boilerplate lines); report what was searched.
4. Code cannot tell why. Ask once; unanswered intent is written as `INTENT UNKNOWN`, never guessed.
5. Put a banner under the title: reverse-documented from which path, date and commit; code and doc disagreement does not make the doc the requirement. It stays until a person removes it.
6. Approve before writing; list suspected bugs and dead code separately.

## Gotchas
- A modifier can be wired yet lost: check where in the init or frame order it applies (a container rebuilt after the grant drops it).
- A new key in a data table applied by name can do nothing without any error; validate keys.
- A roster described only in prose is counted by nothing; give it data and a count test.
- An empty diff or empty search is not "no impact" until you say what was compared.
