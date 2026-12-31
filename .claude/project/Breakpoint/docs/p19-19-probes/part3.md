#### 9. The CPU (FR-005; measured part only, the rest is left)

Decided so far: **the CPU never holds a button, at any difficulty, so it never charges (the P19-14 rule stays).** Two CPU rules were run on the scratch game and both are rejected (numbers below; Hard, 200 seeds):

- **Blind: every press the CPU makes is held to level 2** (`cpu1`, Hard and Expert): the CPU as KAI against MARA falls from 53 to **4** % (F0), the Press script's win rate in F0 rises 55 > **94**, the charged share of all damage is **25.9** % in F0 (above the 15 % bar) and in the KAI mirror of the seat band 23.4 %; Block (seat 0) against Sway falls from 34.0 to **1.5** % (bar: at most 3 points). A CPU that stands still for 0.5 s every strike is a free target: rejected.
- **Reading: the CPU holds only against a guarding foe and cancels with a Defend press on a strike it sees (reaction-delayed snapshot, no new random draw), and it punishes a charging person** (`cpu2`): it rarely charges (0.1 a fight: 25 sets in 200 mirror duels) and is still weaker: Press 55 > 71 (F0), CPU as KAI 53 > 58 (the foe is the CPU too), the blind charger 41 > 54. The punish half was not separated from the charging half (the variant `punch` = punish only was queued and not run, see "Left").

#### 11. The evidence measured so far (Hard, 200 seeds a cell; unpatched > patched)

- **Switches off = unpatched.** 15 cells (Press, Mash, CPU, holdall, smartall in F0, F1 and A3): every field of the result line identical (`tab19.js base off equal`: 15 identical, 0 different). The Press, Mash and CPU cells of the decided rule are the unpatched digits too (nobody holds), 9 of 9 cells identical.
- **The decided rule** (the table is of the first form, whose tier 2 rows break a block at level 2 only; the final form, level 1 and 2, was run for the duel cells with the same results to within 2 points: F0 holdall 41 > 39, F1 29, F0 smartall 43, F1 30):

@@TABON@@

  Charged strikes are at most **10.8 %** of all damage (A3, the blind charger of every strike; today's 16 charges give 8.0 % there), 1.6 to 2.0 % in the duels. The charging scripts do not gain: win rates 41 > 39, 31 > 29, 69 > 65 (holdall), 41 > 43, 31 > 30, 70 > 67 (smartall) in F0, F1, A3 (noise is about 3.5 points at 200 fights). Mash gains nothing (0 > 0, 0 > 0, 2 > 2), nor does Press (55 > 55, 35 > 35, 62 > 62), nor does the CPU (53 > 53, 10 > 10, 29 > 29).
- **Seat band** (SimRunner, seeds 1 to 200): KAI mirror seat 0 wins 105 of 200 (52.5 %) unpatched and with the rule; **Block (seat 0) against Sway 68 of 200 (34.0 %) in both, a move of 0.0 points**. The blind CPU 58.0 / 1.5, the reading CPU 52.0 / 34.0.
- **Tap safety, scripted** (`tap1919.js`): all 174 positions of the 16 styles, every press held 1 to 8 ticks (gap max(6, hold + 2)), the foe at 1.3 m and at 1.0 m: **2,784 runs, 0 differ from the unpatched event log and stamina, 0 charged.** The control (the last press held 60 ticks, presses 6 apart, 348 runs): 86 differ and 112 charge (26 are the named charges, which the unpatched game charges too), so the check can fail. The boundary scan (holds 9 to 14) and the tap cells (Mash and Press with every press held 1, 4, 8 ticks in F0 / F1 / A3, `tapmash<n>`, `tappress<n>`) were queued and not run.
- **Variants** (person cells F0 and A3): the string going on after a charge (`cont`) is the same game as ending it (holdall 39 > 38, 65 > 65; smartall 43 > 41, 67 > 67; charged share 10.78 > 10.74): the probes cannot separate the two, so the string rule is a readability choice (section 6); the tier 2 block break at level 1 as well (`gbboth`, section 5). The tier-3-only variant (65 positions, `t3`) was not finished.

#### 14. Left to do (the owner stopped the task here; the entry is a WIP)

Not written or not measured: the CPU's punish rule on its own (`punch.js`, queued) and the per-difficulty table of section 9; the tier-3-only variant (`t3.js`); the tap cells and the boundary scan; the seat band on seeds 6001 to 6200 and the other two pairings; the A3 cells of the final form; section 10 and 12 to 13 (answers per FR and AC, rejected parts with numbers, the build list for BP-P19-20 with its self-tests, fingerprints rule, smoke check, docs, BP-P16-03 device checks, the row edits for BP-P19-20: AC-003 "a held single attack" becomes "a held tier 2 or tier 3 step in the middle of a string, and a held first press does nothing different"; FR-002 "the CPU charge the same moves" becomes "the CPU never charges"); the Opus review (AC-004). The probe kit is in `Breakpoint/docs/p19-19-probes/`.

