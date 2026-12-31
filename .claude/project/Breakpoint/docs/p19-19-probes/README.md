# BP-P19-19 probes (WIP at the owner stops, 2026-11-15)

Scratch probes behind `Beat Em Up/REFERENCE-breakpoint.md`, Appendix C, "P19-19 charge every strike, decided (WIP)" (branch `bp-p19-19-charge`, base a48479d). Copied from `%TEMP%\claude\bp-p1919` (kept there with the results `res-*.jsonl`, `sres-*.jsonl` and the game builds). Nothing here is part of the game: the candidate rule is a text patch on a scratch extract of the game script.

## Setup

1. `harness.js`, `fast.js` (set `RUNNER` to the working folder), `extract.js`, `pl.js`, `grid.js`, `sgrid.js`, `tap1914.js`, `unit1914.js` are the P19-14 probe kit; `pl.js` and `fast.js` are the P19-19 copies (`pl.js` has the new scripts below).
2. `node extract.js "<worktree>/Beat Em Up/breakpoint.html" base.js` makes the unpatched game; `node mk1919.js base.js dec.js '{"ON":true,"GB2":"both"}'` the decided rule (`'{}'` or `{"ON":false}` = the unpatched game to the last digit).
3. All CPU-heavy jobs through `node ~/.claude/scripts/heavy.mjs -- <cmd>`; the `.sh` files `cd` to the scratch folder and use its `logs/`.

## Files

- `mk1919.js <in.js> <out.js> '<knobs>'`: the candidate model. Knobs: `ON`, `MINBASE` 11 (base startup from which a move charges), `TIERMIN` 2, `HEAVYFROM` 16 / `HEAVYDMG` [1.1, 1.25], `GB2` (`both` | `l2` | `none`: block break of tier 2 charged rows), `L2KIND2`, `ENDSTRING` (a released charge ends the string), `DELAYED`, `CPU` (0 never, 1 blind holds every press, 2 reads the foe), `CPULV`, `PUNISH` (the CPU's punish roll also for a charging foe). `rowsFor` derives the charged rows of any eligible move; the CPU use is a wrapper on `AIController.prototype.think`.
- `pl.js`: P19-14 library plus `holdall` (Press script, every press held to level 2), `smartall` (the same, held only while the foe is not striking, cancelled by a Defend press on a strike), `tapmash<n>` / `tappress<n>` (Mash / Press with every press held n ticks).
- `grid.js <tag> <game.js> <seeds> "<script:difficulty:enemies:hp,...>"` (hp 1 = F0, 2 = F1, enemies 3 with `EXTRA='{"survival":true}'` = A3); `fin19.sh <tag> <game.js>` (all cells), `fin19b.sh` (person cells only), `chain3.sh`, `chain4.sh`, `chain2.sh` (the queues that ran; chain2 and parts of chain3 were not run to the end), `tab19.js <before> <after> [equal]` (tables, or "identical?" check), `sgrid19.js` + `seat19.sh <seeds> <from> <tags>` + `seattab19.js` (seat band through `SimRunner.run` with charged damage counted), `tap1919.js <base.js> <cand.js>` (tap check: 16 styles x all standing positions x every press held `HOLDS` ticks, env `LAST=1`, `GAP`, `STYLES`), `dump.js` / `dump2.js` / `show.js` / `classify.js` / `gentable.js` / `rows.js` / `allrows.js` (move tables from the game: startup, tier, chargeable or not, charged rows), `unit1914.js` + `cases1.json` / `cases2.json` (scripted timelines), `assemble.js` + `part1..3.md` (the entry text and its insert script).

## Measured so far (Hard, 200 seeds; see the entry section 11)

- Patched with switches off = unpatched: 15 cells identical. Decided rule: Press, Mash, CPU cells identical to unpatched; charging scripts do not gain (win 41 > 39, 31 > 29, 69 > 64 holdall; 41 > 43, 31 > 30, 70 > 67 smartall in F0, F1, A3); charged share of damage at most 10.8 % (A3).
- Seat band: KAI mirror 52.5 % both; Block (seat 0) v Sway 34.0 % both (0.0 points). Blind CPU 1.5 % Block v Sway, CPU as KAI 53 > 4: rejected. Reading CPU weaker too (Press 55 > 71).
- Tap check: 2,784 runs (all 174 positions, holds 1 to 8, 2 foe distances), 0 differ from unpatched, 0 charged; control (last press held 60, gap 6): 86 differ.
- Not run at the first stop: the `punch` (punish only) and `t3` (tier 3 only) variants, the tap cells (`tapmash` / `tappress`), the boundary scan (holds 9 to 14), seat band 6001 to 6200 and the other pairings, the tap check on `dec.js` (it ran on `on.js`: same rule, tier 2 block break only at level 2). The tap check, the boundary scan and the seat band were done at the second stop (below); the rest is still to do.

## Second owner stop (2026-11-15, about 17:50): merged base 4043a65

Rebuild on the merged branch (work folder `%TEMP%\claude\bp-p1919`; the `.sh` files and `fast.js` have that folder written in):

    node extract.js "<worktree>/Beat Em Up/breakpoint.html" basem.js
    node mk1919.js basem.js decm.js   '{"ON":true,"GB2":"both"}'                 # the decided rule
    node mk1919.js basem.js offm.js   '{}'                                       # switches off
    node mk1919.js basem.js punchm.js '{"ON":true,"GB2":"both","PUNISH":1}'      # plus the CPU punish roll for a charging foe
    node mk1919.js basem.js t3m.js    '{"ON":true,"GB2":"both","TIERMIN":3}'     # tier 3 only
    node mk1919.js basem.js singm.js  '{"ON":true,"GB2":"both","MINBASE":5,"TIERMIN":1}'   # then replace `const CHARGE_MIN_STARTUP = 9;` by `= 2;` in singm.js (single attacks charge: the tap hazard build)

New files: `tap1919b.js` (tap1919 with per-hold counts and `SPEED=<attribute>` for the body), `fighters1919.js` (how many speed values charge a base 9 or 10 move; arithmetic), `dumpm.js` (the move table dump of `basem.js`; `cmp` equal to `moves-base.json`), `chain5.sh` and `chain6.sh` (the queues; chain6 waits for chain5; start each ONCE with `bash chainN.sh` as a foreground command or a background task, never with a trailing `&` plus `nohup` inside a tool call: that started two copies), `splice.js` (puts the entry text into REFERENCE with CRLF).

### Measured (all Hard, merged base 4043a65, rule `decm`)

| what | run line (each through `node ~/.claude/scripts/heavy.mjs --`) | count | result |
|---|---|---|---|
| tap check, final form | `node tap1919.js basem.js decm.js` | 174 positions x holds 1 to 8 x 2 foe distances = 2,784 runs | 0 differ, 0 charged |
| boundary | `HOLDS=9,10,11,12,13,14 node tap1919.js basem.js decm.js` | 2,088 runs | 134 differ, 144 charge |
| seat band, 4 pairings x seeds 1 and 6001, builds basem and decm | `A=<a> B=<b> node sgrid19.js <tag>-<from> <tag>.js 200 <from>` with (a, b) = (kai, kai), (kai, kai_sway), (kai_sway, kai_sway), (kai_sway, kai) | 200 fights per cell, 16 cells | decm = basem in every field in all 8 pairs of cells; seat 0 wins 95, 62, 102, 139 (seeds 1 to 200) and 105, 56, 90, 131 (6001 to 6200) of 200 |
| base 9 / 10 counts | `node fighters1919.js basem.js` (not heavy) | arithmetic, speed values 1 to 10 | base 10: 8 to 10 of 10 values charge; base 9: 4 to 8 of 10 |

The seat result files (`sres-basem-*.jsonl`, `sres-decm-*.jsonl`) have lines twice (two chains ran by mistake); the duplicates are identical. The tap logs of this stop are mixes of two identical runs; only the totals line is used.

### Not run (to do, in this order)

`chain5.sh` without its two tap-check lines and its seat block (done): the 15 cells of `basem` and `decm` (`fin19.sh`), `punchm` and `t3m` (`fin19b.sh`), the per-difficulty cells (`holdall` and `smartall` at easy, normal, expert in F0), the tap cells (`tapmash<n>` / `tappress<n>`, n = 1, 4, 8) and the switches-off subset; then `chain6.sh` (tap check with `SPEED=10` and holds 1 to 14, KAI's body holds 8 to 14, `singm` holds 1 to 8, the `mashhold` cells, the scripted timelines `node unit1914.js decm.js cases1.json` and `cases2.json`). The runs that were killed left no result lines.

## Third owner stop (2026-12-26): current rule `fin`, main 6f823c1, run on Linux with Node 22

Rebuild: set `RUNNER` in `fast.js` and the folder in `runall.sh` to the work folder, then

    node extract.js "<repo>/Beat Em Up/breakpoint.html" basem.js
    F='"ON":true,"GB2":"both","BIND":true,"CANCELEND":true,"LATEWIN":true'
    node mk1919.js basem.js finm.js  "{$F}"                  # the current rule
    node mk1919.js basem.js offm.js  '{}'                    # switches off
    node mk1919.js basem.js t3m.js   "{$F,\"TIERMIN\":3}"    # no tier 2 row charges
    node mk1919.js basem.js gl2m.js  "{$F,\"GB2\":\"l2\"}"   # tier 2 rows break a block at level 2 only
    node mk1919.js basem.js pun2m.js "{$F,\"PUNISH\":2}"     # the CPU answers a charge
    mkdir -p out logs; node jobs2.mjs; bash runall.sh        # writes jobs.txt, skips cells already there, 4 jobs at once

`singm.js` as above, then the lines of `jobs3.txt` (single-attack tap hazard, `pun2m`). `node collect.js` prints every table, `node foetab.js basem finm pun2m` the Block foes. `jobs2.mjs` skips a cell only when its `res-*.jsonl` file is in the work folder; those files are not saved here (`results-2026-12-26/cells.jsonl` has their lines), so a new machine runs all 594 jobs again, about 20 to 40 s each.

New or changed: `mk1919.js` (knobs `BIND`, `CANCELEND`, `LATEWIN`, `PUNISH` 2), `pl.js` (scripts `rot0` to `rot4`, `smartall1`), `grid.js` (`POS=1` counts the string positions played), `styles.pre.js` (KAI's body with each style), `tap1919c.js` (use this one: `tap1919.js` and `tap1919b.js` refill the stamina before reading it, lose presses made in a hit freeze, and `tap1919b.js` prints empty per-hold counts), `dbg.js` (press buffer tick by tick).

Done, 247 of 594 jobs: Block foes, the KAI cells, difficulties, Mash with holds, tap checks, timelines, seat band; styles Boxing and Kickboxing in full, Karate against MARA only. Not run: the other styles, `tpm-*` tap cells, `offm`, `t3m`, `gl2m`, all of `jobs3.txt`. In `results-2026-12-26/tap/` the `tap-single-*` files are from before the hit-freeze correction. Findings and the open Kickboxing question: entry sections 11c and 14.
