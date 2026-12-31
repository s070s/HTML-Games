# P18-61 probes (stamina, held Sway, Beat, Momentum)

Scratch probes behind `Beat Em Up/REFERENCE-breakpoint.md`, Appendix C, "P18-61 defence, stamina and momentum, decided (2026-11-10)". Copied from `%TEMP%\claude\bp-p1861` on 2026-11-10. Nothing here is part of the game.

## Setup

1. Needs the P17-10 runner next to it (`docs/p17-10-runner/`: `harness.js`, `extract.js`, `lib.js`; `fast.js` is the P17-10 file with the folder name changed). Copy both folders into one working folder, e.g. `%TEMP%\claude\bp-p1861`, and set `RUNNER` in `fast.js` to it. The scripts `cd` to `C:/Users/GS/AppData/Local/Temp/claude/bp-p1861`; change that path in the `.sh` files if you use another folder.
2. `node extract.js "<worktree>/Beat Em Up/breakpoint.html" base.js` makes the extract of the game (b74821b for the numbers in the entry).
3. All CPU-heavy jobs go through `node ~/.claude/scripts/heavy.mjs -- ...` (the `.sh` files do it and retry on exit 75). One heavy job at a time.

## Files

- `pl.js`: the probe library evaluated inside the game closure: the scripts (Press, Mash, Skilled, Hold, HoldOnly, String, Sway-Press `swpress`, Sway-Hold `swhold`), `PL.fight` (one fight and its tallies).
- `grid.js <tag> <game.js> <seeds> [cells]`: runs cells `script:difficulty:enemies:hp` (default: the 24 cells of F1, F2, F0) and appends one JSON line per cell to `res-<tag>.jsonl`. Env `EXTRA` (MatchSim fields), `CFG` (fight fields: `player`, `foe`, `foeScript`, `extra`), `PRELUDE`, `FROM`.
- `mkcand.js <in.js> <out.js> '<params json>'`: patches the stamina proposal, the Beat streak, the Momentum sources and the shared cooldown into a scratch copy of the extract. Parameter files are `in-*.json` (`in-FC.json` is the decided candidate; `in-v1` to `in-v15` the search).
- `mkhold.js <in.js> <out.js> <mode>`: patches the held Sway (mode 1 as decided, mode 2 the re-arm variant, mode 0 the repriced tap with no prepared hold); env `COSTMUL` scales the cost per strike, `PRESSCOST` charges a cost at the press.
- `cand.sh`, `after.sh`, `redo.sh`, `holdrun.sh`, `swrun.sh`, `lad2.sh`, `str2.sh`, `cost.sh`: the job lists that were run. `show.js`, `fmt.js`, `hsum.js`: table printers. `econ.js`: drain and refill of one fighter. `trace.js`, `dbg-*.js`, `beatchk.js`: debugging probes.
- Round three (the tap repriced apart from the hold): `big.sh` to `big5.sh` are the job lists, `r3sum.js` prints their tables (`res-r3-*.jsonl`, logs `logs/log-r3-*.txt`), `dbg-auto.js` counts hold dodges against taps.
- `s1run.js`: Sway prototypes run through the repo's `tools/run-tests.js --only` on scratch copies of the tree (`MODE=base|inbound|near|b`); their logs are `log-proto-*.txt`.
- `res-*.jsonl`, `show-*.txt`, `log-proto-*.txt`: the results quoted in the entry (small).
- Not kept: the candidate game builds (`cand-*.js`, `hold*.js`, about 1.5 MB each): rebuild them with `mkcand.js` and `mkhold.js`.
