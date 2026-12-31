# IRON HORIZON - specification and manual

Plain-English description of the game and of the work left. Facts come from the old tasklist, the repo and Claude memory (section 12). Task IDs use the prefix `IH-` in `TASKS.md` (for example `IH-P7-04` is the old `P7-04`). Decision and measurement details are in `Mech Flight Sim/REFERENCE-iron horizon.md`.

## 1. Purpose and status

IRON HORIZON is a combat game that runs in a web browser. The player drives or flies one of 16 armed platform kinds (mechs, infantry, ground vehicles, aircraft, ships) in missions, skirmish battles, training, and online co-op for several players. It is one self-contained HTML file with procedural models and sounds and no downloaded assets. It is meant to be played on desktop (keyboard / mouse or gamepad) and on phones and tablets (touch), and the owner wants it on itch.io and on an iPhone in landscape.

Status on 2026-11-05: 33 of 74 tasks are done and 41 are open. The base game plus the 18-feature Living World program (closed 2026-10-24, merge `71f8d4c`), and phases 0 to 3, 5, P4-01, P6-01 and P7-01 to P7-03 of the Iron Horizon tasklist are finished. Built but not yet ticked: craters (P4-02), loadout visuals (P6-02) and the 2 to 4 team skirmish setup (P7-04). Left to do: co-op teams, save migration, allied AI offence, police, a super hero platform, a single campaign, the owner's playtest feedback (Phase 11, including three new factions), a final audit, and the owner's device test. Last full self-test: 3665 of 3665 (2026-10-31).

## 2. Stack and versions

- One HTML file, `Mech Flight Sim/IronHorizon.html`: inline CSS and one inline `<script>`; WebGL 1 (`getContext('webgl')` with the `experimental-webgl` fallback) plus a 2D canvas for the HUD; Web Audio for sound; WebRTC for co-op (host / join, optional STUN `stun.l.google.com:19302`). No framework, no build step, no external dependency, no Content-Security-Policy tag.
- Size: 43,800 lines, 3,283,975 bytes in git (LF). The working copy is UTF-8 with BOM and CRLF (`.gitattributes` has `* text=auto`).
- Versions in the file: `SAVE_VERSION = 1` (additive keys only so far), `NET_VERSION = 22` (the comment above it lists what each version added). `TERRAIN_GOLDEN` and the world hash fingerprint the terrain of the three oldest maps.
- Tools: Node (any recent; the syntax gate), Playwright with Chrome for the self-test, the repo's `games` preview server (python `http.server` on port 8765, `.claude/launch.json`). No `package.json`, no CI, no GitHub Pages.
- Git: repo `s070s/HTML-Games`, branch `main` only, no extra branches.

## 3. Repository layout and key files

- `Mech Flight Sim/IronHorizon.html`: the whole game, including its self-test (`SelfTest`, exported as `window.__IH.selfTest`).
- `Mech Flight Sim/REFERENCE-iron horizon.md` (in the repo): decision log (Appendix C), audit findings (Appendix D), owner decisions, original ideas and playtest feedback.
- `Mech Flight Sim/TASKLIST-iron horizon.md`: retired; its tasks are in `.claude/project/IronHorizon/TASKS.md` and the coordinator deletes it.
- Repo root: `.claude/launch.json` (preview server `games`), `.claude/project-profile.md` (push policy, checks), the other games (`Beat Em Up/`, `ClassTimeKiller/`, `Finger Lickin Music/`) which are out of scope here, and the owner's untracked `Handoff.txt` (never commit).
- Main parts of the file (search by these names): `QUALITY` presets, `MAPS` (13 battlefields), `WEAPONS` (guns, missiles, bombs, utilities), `MELEE`, `defineSuper` (100 superweapons), `Teams` (alliance table), `BaseDef` (base defences), `Craters`, `Terrain`, `Naval`, `Nav` (route grids), `Fauna`, `Society` and `Traffic` (civilians), `AIController`, `Platform`, `Net` (co-op), `Hangar`, `UI` (screens), `HUD`, `Mission`, `Game.startSession`, `skirmishLayout` / `skirmishDef` / `SKIRMISH_DEFAULT` (skirmish), `LV_*` tables (loadout visuals), `SelfTest`.

## 4. Architecture and data

- World: terrain of +-1000 m (`WORLD_HALF`); ground platforms are held inside 930 m (`GROUND_BOUND`); aircraft are steered back beyond 1080 m (`AIR_BOUND`); ceiling 420 m. Height grid 8 m (251 x 251, `Terrain.heights`), drawn as one 16 m mesh; craters are four numbers each (x, z, radius, depth) added to `Terrain.h` and drawn as 2 m patches, not edits of the grid.
- Platforms: 16 armed kinds. Mechs Wraith LM-1, Bulwark MM-2, Colossus HM-3; on foot Ranger IN-0 (and Civilian); ground Jackal RV-1, Bastion MBT-2, Specter HV-1, Thunder SPH-1, Hailstorm MRL-6, Pestle MC-2; air Kestrel IN-1, Shrike SF-2, Behemoth HG-3; naval Lancer FC-1, Trident DD-3, Skua ACV-2. Others: Target Dummy, Moving Target, Aerial Target, Supply Truck, Bomber, Gun Emplacement, AA Battery. Naval platforms have a keel `draft`.
- Arsenal: weapon slots Primary A, Primary B, Secondary, Utility, plus a melee table and 100 superweapons. P5 added eight items (Pulse Scanner, Stealth Coating, Spotter Drone, Shoulder SAM, Jump Pack, Repair Torch, Sea Mine Rack, Mine Plough), a Sensor Array and a Point Defence utility.
- Modes: 18 missions (m1 Heavy Hunter to m18 Eye of the Storm; `MISSION_UNLOCK` ties unlocks to wins), skirmish, training (`TRAINING_DEF`), and online co-op (missions only today).
- Teams: ids 0 (the player's side), 1 (main enemy), 3 and 4 (extra fighting teams), 2 neutral. Who fights whom is the `Teams` table (allied / hostile / neutral), not the id. Up to four fighting teams; six-colour palette safe for colour-blind players; each team has its own base, start and command center.
- Skirmish setup saves additive keys: `teams`, `alliance`, `colours`, `force`, `watch`, plus `colourVision` in Settings. Bases for 3 and 4 teams come from a seeded layout search with fairness tiers and a 250 ms clock (`SKIRMISH_BUDGET`).
- Co-op: the host decides and simulates; guests send input and get snapshots (a platform entry ends with a picture-state number, craters ride in `cr` messages, defences in `bd`). The start message carries the team table (`cfg.teams`).
- AI: `AIController` with route grids (`Nav`) that avoid rivers, fords, crater cells; base-defence assaults per team; point defence; flanking.
- Self-test: `SelfTest.run(only)` runs named tests (`t(name, fn)`); `only` is a substring of the test name.

## 5. Features: done and planned

Done (see `TASKS.md` for the 33 done rows):
- Living World program (18 features: society, traffic, civilians, first responders, flights, ships, fauna, weather and hazards, heavy-smash rules, runway and harbour respawn rules).
- Spawn rules per platform kind and audits (aircraft inward, ships in navigable water, unseen respawns), reposition action, change platform in a fight (swap with limits), ground pathfinding around water, land spawn connectivity.
- Fauna visible in play, radar that shows detected contacts only (detection ranges, Sensor Array, allies share), neutral radar marks for animals and civilians.
- Lock-on to objective structures; missile balance (seeker cone, line of sight, blind time, flare chance); shooting down missiles and rockets (Point Defence); 13 base defences (mines, bunker, Tesla Pylon, Mortar Pit, SAM Site, Coastal Gun, Point Defence Tower, Missile Silo, Shield Generator, Counter-Battery Radar, Jammer Mast, Engineer Post) with AI counters.
- Loadout shown on the models (28 primaries, 21 secondaries, 18 utilities; hangar preview), built; craters from big explosions, built; up to four teams with alliances, bases for 2 to 4 teams, team colours and the Teams panel of the skirmish setup, built.

Planned (open rows):
- IH-P7-04 re-measure the 4-team seat bias and tick; P7-05 co-op for teams (new skirmish co-op session); P7-06 save migration for team data; P7-07 allied AI offence; P7-08 police.
- P8-01..04 super hero platform (any loadout and specials at will; unlocked by a setting; usable in every mode).
- P9-01..06 one single campaign replacing the 18 missions (story, structure, progress migration, co-op campaign).
- P11-01..20 owner playtest feedback: audit; Forces for our team; civilian vehicle blasts (visual only); one base-defence dropdown; skirmish objective types; 50 modifiers and a battle seed; remove developer notes from player text; tree hit volumes; lower building durability and medium mechs smash pieces; platform choice kept after death; view culling research; Specter jet flight; steep-slope items; three new factions (machines, sentient aliens, hive-mind aliens) with faction choice per team; immersion and emergence audit.
- P10-01/02/04 final audit, re-run spawn and naval audits, update in-game help; P6-02 and P4-02 quiet-PC speed checks; P10-03 owner device test.
- After all tasklists (all four games): MIDI soundtrack, a profiling script, end audits for collisions / hitboxes and for performance on any device.

## 6. Owner rules and decisions

- Rules and quotes are in `HANDOFF.md` (usage stop, review routine, push, balance, size, device checks last).
- Owner decisions from planning (2026-10-28): missing items found by a role gap analysis; super hero unlocked by a setting and usable in every mode; one campaign (story and mission count decided in DECIDE tasks, old missions reused, merged, cut or rewritten); 2 to 4 teams in skirmish and co-op (campaign uses extra teams only where a mission asks); tasks on `main`, no branches.
- Decision IDs: D6, D45, D58, D59, D61, D63 and the heavy-smash rule (summarised in `HANDOFF.md`; full Living World log in git history `2e7636b^`). D-001 to D-025 are audit findings in Appendix D. Appendix C of the reference file holds one entry per DECIDE or measurement task (P0-01 to P7-04).
- Coordinator-decided tables that the owner may change any row of: P2-07 change platform, P5-01 role matrix, P5-02 items, P5-05 detection, P5-06 missile targets, P5-07 point defence, P5-08 base defences, P6-01 loadout visuals, P4-01 craters, P7-01 to P7-04 teams.
- Owner playtest text of 2026-10-31 is verbatim in Appendix A of the reference file.

## 7. How to set up, build, test, run and release

- Setup: none (no install, no build). Clone is `C:\Users\GS\Desktop\Dev\HTML Games`.
- Run: preview server `games` (`.claude/launch.json`: `python -m http.server 8765 --bind 127.0.0.1`), then open `http://127.0.0.1:8765/Mech%20Flight%20Sim/IronHorizon.html`. Never start the server from a shell; use the preview tools.
- Syntax gate (repo root): `node -e "const fs=require('fs');const h=fs.readFileSync('Mech Flight Sim/IronHorizon.html','utf8');const m=h.match(/<script>([\s\S]*)<\/script>/);new Function(m[1]);console.log('syntax ok')"`.
- Self-test: Help > "Run built-in self-test", or `__IH.selfTest()` in the console of a visible Playwright page (1280x720 or bigger); start from a `setTimeout`, read `window.__st`; about 3 minutes; filter with `__IH.selfTest('p7 ')`. A hidden pane fails 4 'iphone' checks and stalls.
- Speed gate: every scene p95 <= 8.33 ms and max <= 33 ms; low-spec P0-02 recipe (640x360, CPU throttle 4, Low preset, target 30 fps, JS p95 <= 16 ms, loop interval median <= 34 ms and p95 <= 51 ms, at most 15% worse than the baseline).
- Release: the game is the one HTML file; for itch.io upload it as is (if a wall is reached, a zip with `index.html` at its root). Push only after the owner's go; push command in `HANDOFF.md`.

## 8. Conventions

- Match the file's own style: plain JavaScript, `const` tables in capitals, short named functions, brief why-comments; new world logic is seeded; tests go into the existing `SelfTest` list and must fail on the old code.
- Models are procedural and must stay under the P6-01 call and triangle budgets (`LV_BUDGET`, `LV_CAP`).
- Plain ASCII in code, data and text where possible; new files UTF-8 with BOM (old tasklist rule).
- Every feature works on touch, gamepad and keyboard / mouse and in co-op. Save and wire changes bump `SAVE_VERSION` / `NET_VERSION` and are documented in the comment above the constant.
- Tick a task only when its "Done when" check passes; decisions and numbers go to Appendix C; findings to Appendix D.
- Commits: small, by path, repo's style (`IRON HORIZON: P7-04 ... ; N/N self-tests`), no AI attribution.

## 9. Gotchas

- Working copy is CRLF + BOM: no `sed -i`; use Edit or a node script with an exact-count replace.
- Line numbers in old notes are stale (the file grew from 33,949 to 43,800 lines); search by name.
- The hidden preview pane has a 0x0 viewport; frame benches there and on a busy PC are noise (the old build's p95 swung 2.6 to 464 ms). Use a visible page on a quiet PC and compare old and new alternately.
- The 3/4-team layout search has a wall-clock budget, so a much slower device could lay different bases until the host sends its bases (IH-P7-05); the 3/4-team self-tests can fail on a slow PC for that reason.
- D6 (local scenery), D45 (objectives fall only to weapons), D58 (unseen first spawns) and D59 / D61 constrain many changes.
- The Playwright page went blank mid-run twice while measuring 144 battles: run long measurements from Node and save partial results to a file.
- Do not kill processes by image name; other sessions run node and Chrome.

## 10. Open owner items

- IH-P10-03 device test; MIDI files and track count; whether to enable GitHub Pages; push rule clarification; optional colour look of default two-team beacons. See `HANDOFF.md`.

## 11. Glossary

- Platform: a playable or AI unit body (mech, infantry, vehicle, aircraft, ship). Platform kind: its class (14 model kinds).
- Loadout: weapons in Primary A / B, Secondary, Utility, plus melee and a superweapon.
- Forces: Light / Normal / Heavy = 60 / 100 / 150% of the wave budget of each computer team in skirmish.
- Alliance letter: teams with the same letter A to D are allied.
- Watched battle (`watch: true`): a test and balance mode where nobody plays team 0.
- Silo: Missile Silo base defence that arms for a long time, then strikes an enemy command center; "seat" = its arming order.
- Crater: a hole dug by a big explosion (kept as four numbers).
- Tiers: fairness levels of the 3/4-team base layout search (tier 0 tightest).
- `__IH`: the game's debug / test object on `window`.
- P-numbers (P7-04) are the old tasklist task IDs; D-numbers are decisions (D6, D58) or audit findings (D-001 in Appendix D).

## 12. Sources

- Old tasklist `Mech Flight Sim/TASKLIST-iron horizon.md` (archived in `archive/`): sections 1 to 3, phases, appendices A to D.
- Repo: `git log -n 30 -- "Mech Flight Sim"` (commits `9f00df2`, `0fbfab7`, `3d65620`, `e8f13ab`, `76cc4f2`, `b72ed61`, `1c667cf`, `65015f3`, `d5f400d`, `c706b49`, `6575d35`, `a0f8cc4`, `2d93320`), `IronHorizon.html` (versions, structure, test names), `.claude/launch.json`, `.claude/project-profile.md`, `.gitattributes`.
- Claude memory (HTML Games project): `iron-horizon-living-world-program`, `iron-horizon-self-test-method`, `breakpoint-tasklist-program`, `breakpoint-testing-and-tips`, `games-single-file-size-rule`, `owner-picks-short-deadlines`, `test-browsers-unmuted`, `parallel-helpers-in-isolated-worktrees`, `play-games-on-iphone`, `collision-hitbox-audit-at-end`.
- `Beat Em Up/HANDOFF-breakpoint.md` (IRON HORIZON bullets of 2026-10-31, owner rules) and `.claude/project/Breakpoint/HANDOFF.md` (shared rules).
