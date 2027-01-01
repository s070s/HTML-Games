# Balance

Read when checking or tuning combat, economy, progression, loot or difficulty numbers, or when measuring a design question in the running game.

## 1. Check in this order

1. Read the project's own docs, tasks and test command. Name the domain: combat, economy, progression, loot, difficulty.
2. Read the design doc of that system (intended targets, tuning knobs) and the data tables or resources holding the live values. List every file read.
3. Compare each value with something: target HP, the alternative options, the acquisition rate, the price. A number alone is neither high nor low.
4. If editor-set or runtime-modified values may differ from the tables, read them from the running game and report the drift.
5. Run the domain checks below. A missing target, table or doc is reported as "not assessed: <what is missing>", never guessed; zero findings come with what was searched and how many entries were compared.
6. After a change, rerun the related tests and recompute the changed value and every mode that derives from it.

## 2. Formulas

Every new or changed formula has four parts: named expression, variable table (symbol, type, range, meaning), output range (clamped, bounded or unbounded, and why), worked example.

| Quantity | Expression |
|---|---|
| Damage per shot | `base * pellets * (1 + crit_chance * (crit_multiplier - 1)) * hit_rate` |
| Burst DPS | `damage_per_shot / shot_interval` |
| Sustained DPS | `magazine * damage_per_shot / ((magazine - 1) * shot_interval + reload_time)` |
| Effective HP | `HP / (1 - damage_reduction)` |
| Hits to kill | `ceil(effective_HP / damage_per_hit)` |
| Time to kill | `(hits - 1) * shot_interval + floor((hits - 1) / magazine) * (reload_time - shot_interval)` |
| Time to afford | `price / (income_per_hour - unavoidable_spend_per_hour)` |
| Expected value | `sum(probability_i * value_i)`, with probabilities summing to 1 |
| At least one drop in n tries | `1 - (1 - p)^n` |
| Tries for confidence c | `ceil(ln(1 - c) / ln(1 - p))` |
| Expected tries, no pity | `1 / p` |
| Expected tries, guarantee at try n | `(1 - (1 - p)^n) / p` |
| All N equally likely items | `N * (1 + 1/2 + ... + 1/N)` |

## 3. Domain checks

| Domain | Check | Finding when |
|---|---|---|
| Combat | DPS and time to kill per tier, range and target type | one option is at least as good as another everywhere and better somewhere |
| Combat | stacked reduction, evasion, block, regeneration, lifesteal | reduction reaches 100%, or healing reaches incoming DPS (unkillable) |
| Combat | damage types against resistances; hits-to-kill breakpoints | a type has no good target, or an upgrade never removes a hit (no effect in play) |
| Economy | table of every faucet and sink per currency with flow rate | unbounded growth, permanent shortage, a sink nobody uses, a currency that buys nothing distinct |
| Economy | net flow in every mode or difficulty | a multiplier changes the balance in one mode only |
| Progression | power per level or hour: linear, exponential, logarithmic or S-curve (usual target) | dead zone (no felt gain for long) or spike (one step roughly doubles effectiveness) |
| Progression | expected player power at each content gate | gate unreachable or trivial at that power |
| Progression | permanent upgrades that raise earn rate (they compound) | later runs lose the intended struggle |
| Loot | expected time per rarity tier; inventory space against acquisition rate | drought far beyond the design's session length, or an item useless at every stage |
| Gambles | expected value and variance per option | higher risk without higher expected value, or one option always best |

- Add a pity guarantee when a drought is possible and matters, not by default.
- State costs in play terms ("about N average encounters"), not adjectives.

## 4. Degenerate strategies

1. Look for loops: buy and sell, craft and salvage, respec, save and reload before a roll, farming a respawn, safe spots, stun or cooldown chains.
2. Look for positive feedback (winning makes winning easier) and say whether it is intended and what damps it.
3. For many interacting effects (statuses, elements, factions) write the full matrix of combinations, not "most cases".
4. A strictly dominant option is a finding regardless of how the other numbers look.

## 5. Difficulty

- List which values each difficulty scales and trace where each modifier is applied; check all modes, not the default only.
- Difficulty never gates content or shames the player in its wording.
- Probabilistic or assist settings get the same expected-value check as the base numbers.

## 6. Measure one design question

1. Write the question in one sentence and which decision depends on the answer. No question, no instrumentation.
2. Search the event system and existing test harnesses; the moment may already be announced and only lack a reader.
3. If not, add one event at the code that already owns the moment, in the existing naming style; no parallel tracker.
4. Specify: event name, data carried, producer, consumer, where stored (test log, local file, service), who reads it, when it is removed.
5. Read the value from what the game logic actually uses (the applied speed, the credited amount), not the producer's own field.
6. Assert the read-back in a repeatable, seeded run. An event with no reader looks wired and measures nothing.
7. Privacy: keep data local unless the owner asks for telemetry. Data leaving the player's machine needs the owner's decision on consent, fields (no personal identifiers), retention and legal duties.
8. Record the finding with the design decision, then remove the temporary counter or put it behind a debug flag. One number informs the decision; it does not make it.

## 7. Report

```
Balance check: <system>
Verdict: not assessed | healthy | concerns | critical
Sources: <files and docs read>; compared: <count>
| Item | Expected | Actual | Issue |
Degenerate strategies: <strategy, why it dominates>
Curve or flow: <shape, dead zones, spikes, or faucet/sink table per mode>
| Priority | Issue | Fix | Expected effect |
Runtime against tables: <drift, or not run>
```

## Gotchas

- A reward that bypasses the central dispatcher (pickups, theft, starting grants) escapes mode and upgrade multipliers; model each path.
- Stacked multipliers rounded at each step drift from the intended total; round once and check where.
- A modifier can be wired and still lost: a grant applied before the container is rebuilt is silently discarded. Check init and frame order.
- Data tables applied by property name can turn a misspelled key into a silent no-op; verify the value arrived.
- Some engine test runs exit 0 despite script errors; read the log, not only the exit code.
