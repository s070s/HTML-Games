# P17-10 style-pair runner and fit tools (kept for BP-P14-03 / BP-P14-04)

Saved by the P17-10 finish (2026-11-10). The scripts expect to live in `/tmp/claude/bp1710c` (Windows `%TEMP%\claude\bp1710c`): copy this folder there first (they `cd` to that folder and `fast.js` has the path in `RUNNER`; change both if you use another name). All CPU-heavy jobs go through `node ~/.claude/scripts/heavy.mjs`; `hv.sh <log> <cmd...>` wraps one command and retries while no slot is free (exit 75), then writes `HVDONE <code>` to the log.

## Style-pair balance (P14-01 method: 16 styles on KAI's body, default defense, AI against AI, Warehouse, `SimRunner.run`, even damage, 60 s timer, 2 wins, 136 pairs, seats swapped on even seeds)

- Extract the game: `node extract.js "<worktree>/Beat Em Up/breakpoint.html" game.js` (the inline script with the `boot();` line replaced by an eval hook; run it again after every edit of the html).
- One difficulty, ONE heavy worker (the coarse screen): `GAME=game.js ./run1.sh <tag> <easy|normal|hard|expert> 20 5001` writes `out-<tag>-<diff>.json` and prints the pooled table (N = 20, 136 pairs: Normal 200 s, Hard 165 s of CPU on this PC). `run.sh` is the same with two workers; `all4.sh <tag> <N> <seedFrom> [difficulties]` runs the four one after the other (two workers each).
- `node tbl.js <tag>` prints the four difficulties of a run as one table (`*` out of band, `~` within 3 points); `node pairrow.js <tag> <style>` the 15 pairs of one style; `pairs.js` is the worker (`node pairs.js <game.js> <diff> <seeds> <workerIndex> <workerCount> <out.json> [seedFrom] ["a,b;c,d"]`), `merge.js` merges workers.
- One style against the other 15 with damage and move statistics: `./dd.sh <tag> <style> 20 1 [prelude.js]` (`diag.js`). Preludes use `lib.js` (`setStrings`, `setAiw`, `setSkin`, `setRow`, `setDef`) to try a change without editing the html (set `PRELUDE=<file>` for `pairs.js`, `diag.js` and `sigtest.js`). The kept preludes are the last probes per style (b15 bjj, c5 capoeira, x6 wrestler, j2 judo, e3 boxer, r2 brawler, k2 krav maga).
- `tables.js` prints a style's tables, `rows.js` the frame-data bands.
- Noise: one standard deviation is about 3 points per style at N = 20 (2.4 at N = 40) and about 11 (8) points per pair.

## CPU signature test as a probe

- `node sigtest.js <game.js> <style[,style]|all> <difficulty[,difficulty]> [SEEDS=12]` prints, per style and difficulty, the strike starts, duck count, the `aiw` identities that never started and the four largest shares: the measures of the test "Styles (P17-10): the CPU plays its signature moves on every difficulty" in about 4 s per cell (the test caps one move at 45 percent).

## Sway-pose clearance (test "Sway pose (P3-11): on every i-frame tick ...")

- `node swaytry.js <tag> ["<old html text>" "<new html text>" ...]` runs that test on a temp copy of the worktree (`SRC` in the script) with text replacements applied once each, and prints every failing trial (style, move, direction, lead, clearances head / torso / foot). Without replacements it shows the state of the worktree.
- `trytest.js <tag> "<test name part>" "<old>" "<new>" ...` is the same for any tests (prints PASS / FAIL lines).
- `fitsway.js '<cfg json>'` (with `fit-eval.txt`, runs `tools/run-tests.js --eval` on `FITDIR`, default the worktree, read only) fits an animation spec to the sway clearance and the hit-check limits: cfg `{ style, spec: <ANIM_SPECS name> | key: <STYLE_TECH key>, rows: [row ids checked], params: [spec numbers it may move], steps, random, sigma, seed, preset, stopAtOk, verbose }`; `"params":[],"verbose":true,"steps":[]` just prints the clearance of every trial. `fitbatch3.js` / `fitbatch4.js` are the job lists of the P17-10 finish. The result is a spec to paste into `ANIM_SPECS` / `STYLE_TECH`; the stance test (`--only "Styles: stance"`) also needs the lowest foot of every skinned move within -0.03 m, which the fitter does not check.
- `sway-eval.txt` prints the clearance numbers of one move tick by tick.

## History

- `progress-2026-11-10.md`: the notes of the earlier balance passes (N = 40 runs of passes 1 to 3 with Wrestling on Sway; those numbers are not the built tables, see Appendix C "P17-10 built" in `REFERENCE-breakpoint.md`).
- `pass1.patch`: the first helper's balance edits (Wrestling on Sway and its trips, BJJ short table, Capoeira, Brawler, Judo and Boxer weights); not needed any more, the tables it describes are in the build.
- `edit-lib.js`: `edit(file, [[old, new, count]])`, an exact-count replace that keeps `\r\n` (the html and the tests have CRLF; never `sed -i` on them).

## Guard and idle poses (second retune of the P17-10 finish)

- `idle.js '<cfg json>'` with `idle-eval.txt` measures (`{"list":true}`) or searches (`{"iters":30000,"seed":5,"box":0.08,"target":0.26,"reg":0.4,"minCrouch":0,"cap":{"muaythai.guardHands":[0,0.32]}}`) the largest-joint gap of the idle pose of every style pair and the guard distance, by nudging the eight guard fields and `bounce`, `sway`, `headBob`; it prints "style: key old to new" lines. `apply-idle.js <output file> [rev]` writes such lines into the `MOVE_STYLE` rows of the html (`rev` undoes them). Guards feed the strike poses, so run the Calm poses, Technique, Sway pose and stance tests after it.
- `swayvar.js` / `both.js` try candidate text replacements (a spec line) against the sway test (and the guard-hand Technique test) on a temp copy; `fitbatch7.js` the last fit list; `fit-eval.txt` accepts `"pad": 0.02` to ask a margin; the fitter's margin differs from the real test by up to 0.02 m, so accept a fit only after `swaytry.js`.

## Results kept

- `results/out-fin-normal.json`, `results/out-fin-hard.json` (and the printed tables `fin-normal.txt`, `fin-hard.txt`): the coarse screen of the built P17-10 tables, N = 20, seeds 5001-5020 (pooled rate and rate of every pair). `fitbatch6.js` is the last fit job list (only the keys `STYLE_TECH` allows). Make the extract of the build again with `extract.js` from the branch or from main after the merge.
