# BP-P19-05 probes (smoke check of the built wall splat and air grab)

Scratch probes behind `Beat Em Up/REFERENCE-breakpoint.md`, Appendix C, "P19-04 built (BP-P19-05, 2026-11-15)". Copied from `%TEMP%\claude\bp-p1905`. Nothing here is part of the game.

## Setup

1. `extract.js` (in this folder, from the P0-06 harness folder `bp6`): `node extract.js "<worktree>/Beat Em Up/breakpoint.html" built-game.js`. For the unpatched build: `git show 2d3a63f:"Beat Em Up/breakpoint.html" > base/breakpoint.html` (and `breakpoint-tests.js` beside it), then `node extract.js base/breakpoint.html base-game.js`.
2. `harness2.js` is the P0-06 stub harness (`bp6/harness.js`) patched by `patch-harness.js` so that it reads a probe from `BP_EVAL_FILE` and runs `BP_PRE` first; it loads `breakpoint-tests.js` from `BREAKPOINT_DIR`.
3. `node run.js <base|built> <probe.js> [KEY=VALUE ...]` runs one probe on `<base|built>-game.js` (the `KEY=VALUE` pairs become `globalThis` values the probe reads). Every CPU-heavy run goes through `node ~/.claude/scripts/heavy.mjs -- node run.js ...`.

## Probes

- `smoke.js` (`SMOKE_CELL=duel|stress`, 200 seeds, Hard, KAI against KAI, the level `ARENA_ORDER[seed % 8]`): the KAI duel and the stress cell (the foe starts 0.8 m from a wall in every round).
- `smoke3.js` (first three-goon proxy, `SMOKE_SCRIPT=press|ai`, `SMOKE_START=normal|wall`): brawl, three Hard goons, `evenDamage`, no survival rule. Superseded by `smoke3b.js`; its numbers are not in the entry.
- `smoke3b.js` (same switches plus `SMOKE_SCRIPT=mash`): the P19-16 Arcade proxy of the decided entry: brawl, three goons, `survival: true`, `evenDamage: false`, no clock, the level `ARENA_ORDER[seed % 8]`, seeds 1 to 200. Reports the person's win share, the person's damage taken while pinned (follow-ups, and with the slams of his own splats added) and the goons'.
- `bvs.js` (`SMOKE_CELL=bvs|pairs`, `SMOKE_COUNT` seeds a cell): the Block versus Sway duels (KAI against KAIS, both seats) and the four pairings (Block mirror, Block against Sway, Sway against Block, Sway mirror) through `SimRunner.run`, Hard, the setup of `p19-13-probes/sgrid.js`; reports Block's win share, Blocks among successful defences (not broken), seat 0 and the air-grab counters.
- Seed counts behind the entry's tables (the probe defaults differ): `node run.js built smoke3b.js SMOKE_SCRIPT=press SMOKE_START=wall SMOKE_COUNT=200`, the same with `SMOKE_SCRIPT=mash|ai` and `SMOKE_START=normal|wall`; `node run.js built bvs.js SMOKE_CELL=bvs` (300 seeds a seat, the default); `node run.js built bvs.js SMOKE_CELL=pairs SMOKE_COUNT=100`.
- `hash.js`: the 200 Hard KAI duel hashes (seeds 6001 to 6200) of a build against `base-hashes2.json` (the base 2d3a63f): how many are equal, which differ, and whether every differing seed has a Grapple chained out of a launch or a splat.
- `fp.js` compares fight fingerprints; `base-hashes2.json` holds the 200-seed Hard duel hashes of the base 2d3a63f.
