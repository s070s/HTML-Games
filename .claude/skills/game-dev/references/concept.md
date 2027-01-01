# Concept: finding, testing and scoping an idea

Read before shaping a new mechanic, mode or system, before a prototype or vertical slice, and before a time-boxed build.

Read the project's own design docs, task list and notes on reverted or failed attempts first; search them for the idea's key words. A missing input is reported as "not assessed: <what is missing>", and "nothing found" always names what was searched.

## Find the idea
1. State the feeling or effect the player should get that the game does not deliver yet. "Nothing new" means the idea does not earn its cost.
2. Name the closest thing the game already has and why extending it is not enough. Name what this idea must not become.
3. Offer 2-3 candidates, using whichever techniques fit:

| Technique | Start from |
|---|---|
| Verb first | What the player does moment to moment, with theme and story stripped away |
| Mashup | An existing system placed in a new context |
| Effect backward | The target feeling (sensation, fantasy, narrative, challenge, fellowship, discovery, expression, submission), then the mechanic that produces it |

4. Per candidate: title, one-sentence pitch, core verb, systems touched, hook ("like X, and also Y"), biggest open risk. The owner picks or combines.

## Test the 30-second loop
1. Write it as action, feedback, reward, decision, repeat.
2. Remove story and reward numbers: is the action still fun? If not, more content will not fix it.
3. When something "feels flat", find the weak timescale before redesigning: 30 seconds, 5 minutes (encounter), one session or run, long-term progression.

## Fit and cut
1. Keep 3-5 pillars at most. Each is falsifiable, costs something and settles a real "X or Y" debate; list anti-pillars too.
2. Test in order and say which fails: core fantasy, every pillar (not only the convenient one), target feelings, earlier decisions players rely on, more distinct or more generic, can this team build it.
3. Cut in this order: serves no pillar; poor cost for impact; then shrink to the smallest version that still serves its pillar. Never cut what is the pillar. Name the experience each cut loses.

## Compare with other games
For a large or new system only; a tuning change skips it. This gives design signal, not market or revenue estimates.
1. Pick 3-5 games with the same mechanic or genre, plus 1-2 that set the quality bar (any genre).
2. Per game, from citable sources (reviews, patch notes, mechanic descriptions; skill source-verified-research): what it does, what works, what players criticize. Weigh patterns across games over one game's quirk.
3. Mark each finding transferable or not (team size, platform, players, engine features).

| Game | What it does | Works well | Criticized | Transferable? |
|---|---|---|---|---|

## Break a big idea into systems
1. List the pieces the description names, then the implied ones, one line of reason each (a new enemy implies data, behaviour, animation, spawn rules, rewards, balance).
2. Mark each as existing, partly existing or new. Never plan an existing piece as new.
3. Order by dependency: data, behaviour, then UI and feedback. Break a cycle by fixing the contract both sides read and building the smaller side first.
4. Integration check: what it reads and writes, including events, save data and state kept across scene changes.
5. Route each piece: design decision to [design-docs.md](design-docs.md); structure to skill system-design; already specified to skills project-tasks and task-decompose.

## Concept brief
Pitch, 30-second loop, fit (systems and pillars), features as Must / Should / Could / Won't, 2-3 risks each with a mitigation. Record it only after the owner confirms.

## Prototype or vertical slice

| | Prototype | Spike | Vertical slice |
|---|---|---|---|
| Question | Is this one mechanic fun? | Can this technically work? | Can we make this at final quality, at what speed? |
| Quality | Throwaway, placeholders | Throwaway | Target quality, one unit only |
| Time box | About 1 day | About 4 hours | 1-3 weeks |
| Result | PROCEED / PIVOT / KILL | YES / NO / PARTIAL | PROCEED / PIVOT / KILL plus velocity log |

Skip both when the design is clear and low-risk, or the pipeline is already proven. A pure numbers question (drop rates, XP curve, economy) is answered by a calculation or small simulation, without the engine.

## Run a prototype
1. One hypothesis: "If the player does X, they will do or feel Y; we know from the signal Z." "Is it fun?" is not testable. Attack the riskiest assumption first, not the easiest part.
2. Sort scope into must have / nice to have / skip. More than about 5 must-haves means split it. No menus, saves, audio or polish unless they are the question.
3. Build apart from the game (own branch or worktree, own folder). Each file is marked NOT FOR PRODUCTION with the question and date. No imports in either direction.
4. More than 2 hours of iteration without a playable build: stop and narrow the question.
5. Watch someone else play without helping; note where they stall and for how long. No tester: record a session and review it the next day; same-session self-judgment is the weakest evidence.
6. Ask one at a time: what were you trying to do, what felt good, what frustrated, would you play more. Follow a vague answer with one request for specifics.

| Verdict | Rule |
|---|---|
| PROCEED | The target behaviour or enjoyment was observed without prompting |
| PIVOT | Something worked; write what to keep, what to change, the new hypothesis |
| KILL | 2 or more of: mechanic still unclear after repeated tries; no engaging moment in any session; 3+ pivots without clear gain; works only when explained or guided |

Three pivots force a keep-or-kill decision before any fourth try. The owner makes the call on anything with design weight.

Report: hypothesis, what was built, observations, evidence for and against, verdict, lessons. Keep it (and a list of killed ideas with why and what to try differently), discard the build, write the real version fresh.

## Vertical slice
1. Pick one representative unit (one level, weapon, boss), not samples of many. Cut scope, never quality.
2. Read the contracts final content must meet (import, export, rig, data formats) and set a day budget.
3. Midway, if the unit cannot be demonstrated yet, it was too broad: re-scope instead of extending.
4. Log real hours per step; multiply by the remaining unit count. This velocity is the main output.
5. On KILL, name the blocker and put scope to the owner: other production method, licensed assets (skill licensed-asset-sourcing) or a lower visual target.

## Time-boxed build (a small keeper in hours or a weekend)
1. One outcome in one sentence, plus a kill list of nearby temptations. "And also" goes on the list.
2. If it needs a new architectural decision or has more than one outcome, it does not fit the box.
3. Run the narrowest related tests before starting, so an existing failure is not blamed on the session.
4. Check in about every quarter: what works now, what is next, is anything from the kill list creeping back.
5. At 50%, if the core is not working, drop all polish and finish the core.
6. The time box shrinks scope and ceremony, never tests, review or engine warnings.

## Gotchas
- A system can pass its own tests and still be unreachable in play; prove the player can trigger it (skill wired-one-end-hunter).
- Prototype code "just polished a bit" becomes production code nobody designed; refuse the polish.
- A slice that proves ten units at placeholder quality proves nothing about the pipeline.
- One comparable game's habit is not a genre rule.
