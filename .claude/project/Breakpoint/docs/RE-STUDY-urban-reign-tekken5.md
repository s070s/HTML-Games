# Breakpoint RE study: Urban Reign and Tekken 5 as references for animation and mechanics

Written 2026-11-13. A read-and-research study, no game code changed, nothing added to `Beat Em Up/`. Own words and original re-implementation ideas only.

How to read the certainty labels (borrowed from the game-frame method, `templates/project/AGENTS.md`):

- **measured**: read from the Owner's disc images in this session (file lists, headers, entropy, string counts).
- **reported**: stated by a named web source that I read (quote of a few words at most, otherwise paraphrased).
- **summary**: stated in a web search summary only; the page itself was blocked or empty. Weaker than reported.
- **inferred**: my reasoning from names, sizes or other evidence. Treat as a lead, not a fact.
- **unknown**: not found.

## 1. Scope and rules (no assets)

- Goal: give Breakpoint animations and mechanics SIMILAR to Urban Reign (PS2, Namco, 2005) first and Tekken 5 (PS2, Namco, 2005) second, as an original game.
- Hard rule (Owner): no model, texture, sound, animation data, code, decompiled code or text dump from either game enters any repo. This file holds notes in my own words, counts and categories. It does not list internal names from the discs (module, source file, archive folder, menu, clip, sound or container names): each is described by category in my own words. Kept as they are: disc serials, top-level disc file names and plain weapon words.
- The disc images are the Owner's own, read-only, in `Beat Em Up/revengin/` (gitignored). Nothing was copied out except `SYSTEM.CNF`, the two boot ELFs and one small archive, plus text listings made from them; working dumps were kept outside any repo and deleted after the study.
- Not done on purpose: no Ghidra, no emulator, no PS2Recomp, no BIOS, no installs, no server, no commit. The two toolkits were cloned only to read them (`console-skill`, `game-frame`); `game-frame`'s `setup.sh` was not run.
- Tools used: `console-reverse/iso.py` (info, boot, ls), `console-reverse/elf.py` (info), `console-levels/datascan.py scan`, run as `python -I <script> <args>` from outside the clone. Three small read-only Python helpers of mine (an AFS table reader, an AFS entry string reader, a Tekken 5 header probe) live in the temp folder `bp-re/scripts/`, not in any repo.
- Source reliability warnings, so nobody repeats the mistakes: `tekkenzaibatsu.com` returned unrelated casino text on two different pages (the domain looks taken over: do not trust anything from it); `srk.shib.live` and a Tekken wiki mirror were behind a bot check; GameFAQs, GameSpot, strategywiki, Hardcore Gaming 101, GameRevolution and the Tekken Fandom wiki refused or were down. Where a claim rests on a search summary it is labelled `summary`.
- Related earlier work, not repeated here: `REFERENCE-breakpoint.md` Appendix B "P18-22 Urban Reign group special attacks" and "P1-01 Reference games", Appendix C "P1-03" (accepted and rejected mechanics), "P18-23" (Pin Shot and Crossfire), "P18-02" (combat timing), "P18-61" (defence, stamina, Momentum), "P18-66" (weapons), "P18-12" (environment).

## 2. Disc inventory

### 2.1 Urban Reign (SCES-53688, Europe, PAL) - measured

| Item | Value |
|---|---|
| Image | plain 2048-byte sectors, 4,140,924,928 bytes, 2,021,936 blocks, dump complete. Files total 2.34 GB; the rest of the image is gap |
| SYSTEM.CNF | boot file `SCES_536.88`, VER 1.00, VMODE PAL |
| Boot ELF | `SCES_536.88`, 6,369,756 bytes. EE ELF32 little-endian MIPS, entry 0x00100008. Code and data load 0x100000 to 0x34C2AC and 0x34C300 to 0xAC1950 (3.9 MB of zero-filled bss). 54 sections including vector-unit microcode sections and an overlay table section. Stripped: no symbols. CRC-32 0x71919EFF, PCSX2 CRC 0xAE4BEBD3 |
| IOP module folder | 9 IOP modules and one image file: sound drivers (including a CRI ADX interface), pad, memory card (2), a multitap driver (fits "up to four players"), serial I/O, plus the IOP replacement image |
| `FCACHE.DVD` | 24 bytes, a stub |
| `DVD000.AFS` | 1,071,763,456 bytes, CRI AFS archive, 2,496 entries, name table at the end, so every entry has a full path |
| `DVD001.AFS` | 1,258,760,192 bytes, CRI AFS archive, 1,173 entries with names |

`DVD000.AFS` content by folder (measured):

| Group (14 folders, described not named) | Files | Size | What it is (inferred from names and magic bytes) |
|---|---|---|---|
| Content packs | 264 | 903 MB | 100 mission packs (792 MB, about 7.9 MB each), 72 character packs (43.5 MB, about 0.6 MB each), 7 stage packs, 35 cutscene packs, 31 + 10 motion packs for partners/teams, 5 select-screen packs, a weapon pack and a main pack |
| Stage geometry and collision | 181 | 70 MB | 83 geometry files of 3 to 5 MB and 45 collision files |
| Model and texture data | 85 | 43 MB | models and textures kept in one team member's folder (unknown purpose) |
| Sound effects | 1,032 | 13 MB | sound-effect banks |
| Animation library | 78 + 78 | 9.9 + 7.0 MB | the animation library, in two copies: a normal set and a reduced-frame set |
| Weapon and extra animation | 6 + 44 | 0.3 + 11.6 MB | a weapon animation set and more motion data |
| Cutscene helpers | 273 | 4.7 MB | camera files and facial data |
| Per-mission data | 256 | 2.1 MB | small: 256 files for 100 missions |
| UI, root tables, stage lighting, memory-card icons | 50, 131, 8, 8 | under 4 MB | four small folders of menu data, tables, lighting and save-icon data |

`DVD001.AFS`: 39 movie files (762 MB, the `.sfd` video format) and 1,132 ADX audio files (495 MB: music and voices). No gameplay data.

Animation library facts (measured counts, inferred meaning):

- The whole animation library, both copies together, is only about 17 MB; the 72 character packs are only 43 MB in all. A 60-character cast with a full move set fits in very little data.
- The test motion folder holds one **general** motion set and 38 **per-character** sets, each a data file plus a small index file. The index of the general set starts with the count 294; the index of the first character set starts with 35. So a pool of about 294 shared clips plus 35 to 55 own clips per character (inferred: shared reactions, ground states, locomotion, weapon sets; own: that character's strikes, grapples and counters).
- The 30-frame copy next to the normal copy (inferred) suggests a cheaper motion set for distant or crowd fighters.
- Clip names in the general set use only a few families (counts by prefix: about 180 from one family, 86 from a second, 23 from a third, 4 from a fourth). The words in them describe: walking in all eight directions with start and stop variants, a step-dash with several variants, front/back/side rolls, face-up and face-down versions of lying and getting up, attacks on a downed foe from different sides, mounted punches and pins, air-juggle follow-up hits with bounce and smash variants, and separate walk and combo sets for one-handed, two-handed and knife holds (all inferred from word meanings, low to medium certainty).

Boot ELF string findings (measured counts, inferred meaning, no dump):

- About 19,400 printable strings. The code keeps its source paths: about 60 C++ file names in two programmer groups (game logic and game systems) and a few in a third. The module split hints at the architecture: a separate body-hit module, a target lock-on module, a CPU player module, a weapon module in each group, a collision grid, a tutorial, a mission module and a motion module.
- Debug menus left in the build cover: hit and hurt volumes (drawn as spheres, plus a swing line for weapons), lock-on position and interval, a spring-follow camera with a point of interest, CPU behaviour and difficulty level, impact tuning (shake, damage, reaction, weight), and cloth and IK. Meaning (inferred): hit and hurt volumes are spheres per body part; the camera follows with a spring toward a target of interest; characters use IK and cloth; hit reactions are tunable per impact.
- Gauges: two HUD gauges, health and a special gauge, plus a per-character ability menu (inferred).
- Modes: a free-for-all, a team fight, a mission mode and a scenario mode, one mission type about rescuing a captive, and entries about throwing a foe and a throw camera (inferred).
- Five weapon names are visible as plain words: crowbar, hammer, hatchet, knife, shovel (reviews say over 30 weapons).
- Sound taxonomy (the clearest evidence of the animation taxonomy): impact sound sets split into light and normal hits, 9 hit variants and 8 light variants, up to 10 swish variants, a catch, two counter sounds, a counter-hit sound, guard-impact sounds (standing, ducking, kick), wall hit and wall scrape, ground attack, bone-crack variants, per-material weapon impacts (glass, wood, metal scrape), and a pair of break sounds (inferred: guard break and armour break). Voice sets per character include: light and strong attack voices, a throw voice, a joint-attack voice, several damage voices by strength and area (with delayed variants and a slow variant), a stagger voice, a hit-against-a-wall voice, and partner voice lines for giving an order, answering, passing a weapon, receiving a weapon, calling a finisher and thanking (inferred from the groupings; the set of lines suggests a partner can pass and receive weapons).

### 2.2 Tekken 5 (SLUS-21059, USA, NTSC) - measured

| Item | Value |
|---|---|
| Image | plain 2048-byte sectors, 4,483,547,136 bytes, 2,189,232 blocks, dump complete. Files total 4.46 GB |
| SYSTEM.CNF | boot file `SLUS_210.59`, VER 1.00, VMODE NTSC |
| Boot ELF | `SLUS_210.59`, 689,304 bytes, 4 load segments. Three are filled from the file (code 0x100000 to 0x130DD8, data to 0x1F015C, and a 0x51100-byte block at 0xD05700); the fourth is 24.5 MB of empty memory reserved at 0x488000 to 0x1BCA460, where the real game is loaded at run time (inferred). Only 785 strings, nearly all system-library messages. It is a **loader**: it names `IOPRP300.IMG` and `TK5DATA3.BIN` and nothing about gameplay. CRC-32 0x887DDC4F, PCSX2 CRC 0x652050D2 |
| `IOPRP300.IMG` | 278,305 bytes, the IOP replacement image |
| `IRXARC.BIN` | 305,024 bytes, a small table then IOP modules (inferred, not parsed) |
| `TK5DATA4.BIN` | 179,368 bytes, itself a complete EE ELF (the next stage of the loader; inferred) |
| `TK5DATA3.BIN` and `TK5DATA5.BIN` | 422,901,760 bytes each, identical at four sampled 1 MB spots: a duplicate copy (inferred from the samples; a full compare was not run) |
| `TK5DATA0.BIN` | 2,072,586,240 bytes. A few plain header words, then entropy 8.0 bits per byte at three samples: compressed or encrypted |
| `TK5DATA1.BIN` | 1,297,731,584 bytes. Entropy 8.0 from the first byte: compressed or encrypted |
| `TK5DATA2.BIN` | 244,426,640 bytes. Starts with a short tag and a text table of labelled positions and angles per stage area; entropy 6.4 to 6.9 (mixed); purpose unknown |

Structure of `TK5DATA3.BIN` (measured): a 10-entry table (offset and size pairs, 2048-aligned) at the start.

- Entries 0 to 4: five EE code overlays of 0.5 to 7.1 MB. They begin with an 0xFF byte then the ELF magic, which looks like a flag-byte LZ stream whose first eight bytes are literals (inferred: compressed ELF overlays).
- Entries 5 and 6: two raw MIPS code blobs (1.3 MB and 2.1 MB).
- Entry 7: a 298 MB container with a 72-name directory, including about 65 per-stage or per-event overlay files, intro movie and mask/flash data, two nested archives and a motion file. One overlay name suggests a getting-up routine (inferred).
- Entries 8 and 9: two more containers (4.2 MB and 106 MB).

What this means: Tekken 5's game code is not in the boot ELF. It is in compressed overlays, and the big data files look encrypted or compressed. Reading its move data from the disc is far harder than for Urban Reign (see section 8).

### 2.3 Disc findings worth noting

1. Urban Reign is much easier to study: full game code in the clear (6.3 MB), plain named archives, a source path for every module, leftover debug menus. Tekken 5 hides everything behind a loader.
2. Urban Reign ships 100 missions as 100 mission packs, 72 character packs and 294 shared plus about 35 to 55 own animation clips per character: a **shared reaction and locomotion pool plus small per-character move sets**. Breakpoint already works this way in spirit (shared states, style pose tables) and can lean on it harder (BP-P19-03, BP-P19-09).
3. Hit volumes are spheres, one set for attacks and one for bodies, and there is a body-hit module: the regional damage of reviews (section 3) is a real subsystem, not a skin.
4. The animation set is tiny (17 MB for all). Feel comes from variety of reactions and from sound and effects, not from data volume.

## 3. Urban Reign mechanics

Sources: see section 9. Reviews agree on the broad shape; no source prints frame data or reversal windows (unknown).

### 3.1 Controls and the one-button-per-verb design

- **R-UR-01 Four verbs: attack, grapple, dodge, run.** There is no block button: dodge replaces it. Wikipedia calls dodge the answer to all normal attacks, even when surrounded. Certainty: reported (Wikipedia, two reviews).
- **R-UR-02 Attack combos.** Most combos start from three presses of the attack button, the third juggling. Holding a direction while pressing attack picks the target zone: one source says up, a side and down pick head, torso and legs; a search summary says up is the head, left and right the arms and down the legs. Certainty: reported (Of Swords and Joysticks) and summary; the exact mapping is unclear and a Breakpoint version does not need it (the move height already picks the zone).
- **R-UR-03 Directional grapples.** Up plus grapple gives a headlock, down plus grapple a leg takedown. Grapples exist standing, low, in the air (during a juggle) and while running. The grapple direction chooses which body region takes the damage. Certainty: reported (CBS reprint, Hogan, Of Swords and Joysticks).
- **R-UR-04 Special arts.** A two-button command (attack plus grapple plus an optional direction). It spends a gauge that fills from damage dealt, dodges and damage taken. A special deals heavy damage, has generous invincibility, can be started at nearly any moment (even while being hit) and can only be stopped by another special; it cannot be dodged or reversed. Certainty: reported (Wikipedia, Of Swords and Joysticks, P18-22). Cost numbers: unknown.

### 3.2 Counters, reversals and dodge

- **R-UR-05 Dodge plus direction counter.** Tapping dodge evades most attacks. Pressing the direction of the attacked region while dodging at the right moment reverses the attack (catch a limb and throw), which opens the foe to a counter; each character has own animations. Reversals do not work while being juggled. Certainty: reported (Wikipedia, CBS reprint, Of Swords and Joysticks, TV Tropes summary).
- **R-UR-06 Reversal of a reversal.** A counter can itself be countered ("recounter"). Certainty: reported (Wikipedia, Hogan).
- **R-UR-07 Reversal timing is a guess.** A review says you "guess its target area" and tap dodge plus a direction; others say the counter system is hard to learn and failing to counter the first or second hit can let a foe land up to four in a row. No number is given. Certainty: reported for the complaint, unknown for the window. Lesson already taken in P18-23: keep the escape window fixed and visible.
- **R-UR-08 Grapple escape.** Missions teach breaking a grapple lock; no instant tech button as in Tekken. Certainty: reported (CBS reprint, P18-22).

### 3.3 Body-part (regional) damage

- **R-UR-09 Three zones with a body diagram.** The health display shows the body split into head, upper body and lower body (Giant Bomb wiki, summary). Melee and grapples target regions; a gauge tracks the damage per region on enemies; some missions require damaging one region (Kikizo: reported). Certainty: reported.
- **R-UR-10 Effects.** Hurting a region raises the damage the foe takes there and, once that region is "in the red", the foe becomes dizzy (Of Swords and Joysticks: reported). Another review says some levels force you to break the foe's legs (summary). Side effects of accumulated regional damage on the player are listed in a Hardcore Gaming 101 summary (summary). Numbers: unknown. Leg or arm effects other than dizzy: unknown.
- **R-UR-11 Inferred from the disc.** The boot ELF has a body-hit module, per-body-part sphere volumes, a damage debug menu, and voice and sound variants for "body" hits and bone cracks. The system is built into the engine, not a mission script. Certainty: inferred.

### 3.4 Crowds and enemy AI

- **R-UR-12 Up to five fighters at once** in some missions, thugs or a boss; missions are knock out everyone, knock out one target, or beat a time limit. Certainty: reported (CBS reprint, VideoGamer via P18-22).
- **R-UR-13 The crowd punishes tunnel vision.** Ignoring one opponent exposes you to a rear attack; an enemy can interrupt your throw partway (iroiro review, reported). Reviews also say enemies react faster than players, punish a player who stops dodging, and difficulty rises mid-fight (CBS reprint, reported); IGN said the AI needed tuning (Wikipedia). Lesson for Breakpoint: a reaction-time floor for the CPU (see BP-P18-73 lines in section 7).
- **R-UR-14 Area commands.** Some single-button commands hit several surrounding enemies at once (CBS reprint, reported); already accepted as one wide-arc signature move per style (P1-03).

### 3.5 Partner and team moves

- **R-UR-15** A partner arrives in the story, can be AI or human, sets up combos (launch the foe, the partner follows in the air) and performs dual-grapple attacks; the player can call the partner over, interrupt an own attack to do so, and take control of the partner mid-fight (Kikizo, Of Swords and Joysticks, P18-22). Challenge mode has one ally (human or AI) surviving waves; free mode takes four players (Hogan). Certainty: reported. Already designed in P18-23 as Pin Shot and Crossfire; partner orders stay rejected (P1-03).

### 3.6 Weapons and environment

- **R-UR-16 Weapons.** Over 30 weapon types lying in the stages (Kikizo); they raise damage and unlock weapon-specific moves; fragile ones such as a glass bottle or a plank break after one use (summary); a review calls picking a pipe up a bigger risk than punching and says the AI counters weapon users easily (summary). The voice and sound names suggest a partner can pass a weapon (inferred). Certainty: reported / summary / inferred as marked.
- **R-UR-17 Environment.** Highly destructible scenery; foes can be slammed into furniture that crumbles; grapple dash attacks smash foes into walls and objects; characters can run up a wall and flip off it, a way to get off the ground or to dodge (Kikizo, Of Swords and Joysticks, Hogan: partly). Reported.
- **R-UR-18 Camera.** One review calls it unwieldy and inverting while moving, less of a problem in combat. Reported (one source). Breakpoint's camera work (P4-06, P4-09, P18-36) is already past this.

### 3.7 Feel

- **R-UR-19** Reviews praise how hits look and sound ("powerful and painful"), lightning-like effects on strong hits, melee impact sounds, and a steady frame rate. Reported (Of Swords and Joysticks, Hogan). The disc shows the sound taxonomy of 2.1: strength tiers, counter hit, guard impact, material, wall, ground. Inferred.
- **R-UR-20 Knockdown and getting up.** Face-up and face-down versions of lying and getting up exist (inferred, 2.1). Attacks on a downed foe come in several directions and a mounted flurry exists (inferred). Not covered by any review. Unknown timing.

## 4. Tekken 5 mechanics

Sources are thin: the Tekken Zaibatsu, SRK and Fandom pages that would hold the rules were blocked or taken over. Series-level facts come from Wikipedia and two fan frame-data guides. Anything not sourced is labelled inferred or unknown.

- **R-T5-01 One button per limb.** Four attack buttons, one per limb, not light/medium/heavy. Reported (Wikipedia Tekken).
- **R-T5-02 Guard.** Neutral guard from Tekken 2: standing or retreating blocks high and mid automatically, crouching ducks highs and blocks lows, mids still hit a crouching fighter; holding back gives a stronger active guard. Reported (Wikipedia Tekken).
- **R-T5-03 Movement.** Sidestep into and out of the screen since Tekken 3; Tekken 4 added 3D movement on uneven ground with walls and obstacles; Tekken 5 dropped the uneven floors and mixes walled and endless arenas. Reported (Wikipedia Tekken, Tekken 5). "8-way run" as a term: unknown in these sources; the standard sidestep and run model is enough for Breakpoint's lock-on 3D (already built: sidestep, strafing).
- **R-T5-04 Frame data basics.** The game runs at 60 frames a second. Speed = frames from the last input to impact; advantage on block, on hit and on counter hit = how many frames earlier the attacker is free (negative: the defender acts first). A move at -8 on block can be punished by an 8-frame move; -15 by a 15-frame move such as a hop kick; a move can be negative and still safe if pushback keeps the attacker out of range. Whiffed moves have no data and are the main punish source. Source numbers come from the Japanese "Perfect Guide" via fan sites and may be off (the fan site says so). Reported (sdtekken frame data guide; Zaibatsu note via search summary).
- **R-T5-05 Juggle damage scaling (before Tekken 6).** Launcher 100 percent, first air hit 70 percent, every later hit 50 percent. Tekken 6 made it steeper and counts a wall hit as one more hit. Reported (sdtekken scaling guide).
- **R-T5-06 Juggle feel and walls.** Tekken 5's juggles are closer to Tekken 3 than to Tekken 4 (less juggle-friendly). Wall juggling is kept from Tekken 4 but harder to abuse and easier to defend; floors can crack after heavy hits, one section at a time; uneven floors and the position-change techniques of Tekken 4 were removed. A search summary adds that in Dark Resurrection there is no Rage or Heat and no combo extender such as Bound; wall jump attacks exist (back to the wall, tap back, back, up-back). Reported (Wikipedia Tekken 5) and summary.
- **R-T5-07 Hot system.** New in Tekken 5: how vulnerable a move leaves its user; hop-kick style jumping moves are largely safe from low attacks for most of the move. Reported (Wikipedia Tekken 5). Breakpoint already lets Low moves miss a foe more than 0.35 m up (`LOW_REACH_UP`).
- **R-T5-08 Throws and breaks.** Throw escapes appeared in Tekken 2. From Tekken 3 to Tag 2 the break is chosen by the throw: button 1 breaks one group, button 2 another, 1+2 a third. Side and back throws hit harder since Tekken 4 to reward flanking. Break window: unknown for Tekken 5 (a Tekken 8 guide says about 20 frames; not transferable). Certainty: summary for the break groups (Tekken wiki via search), reported for side/back (Wikipedia Tekken).
- **R-T5-09 Getting up.** Since Tekken 3 recovery is shorter and a fighter can roll to get up at once (risking a hit while rolling); wake-up options include rolls, low and mid wake-up kicks, a recovery kick and character wake-ups. Reported (Wikipedia Tekken; Tekken 7 guide for the option list, so later-game terms).
- **R-T5-10 Hit reactions.** Standard Tekken vocabulary: a launch (air juggle), a stagger, a crumple (knees buckle, open to a free hit), a spin stun (turned around, back throw or back hit), a screw/tailspin on later versions, a bound in Tekken 6 and later. **Not found in any readable source for Tekken 5**; the names here come from general series knowledge. Certainty: unknown for Tekken 5 specifics.
- **R-T5-11 Side mode.** Tekken Force (a side-scrolling brawler against enemy armies) appeared in Tekken 3 and again as Devil Within in the Tekken 5 home version, a platformer-brawler about one character. Reported (Wikipedia Tekken 5). Breakpoint's Arcade brawls already cover the brawler half.

## 5. Animation notes

### 5.1 What the disc and reviews say about how the games animate (summary)

1. **Reactions are the bulk.** The shared pool (about 294 clips) is larger than any character's own set (35 to 55): most of the screen time of a fight is spent in reactions, ground states and locomotion that every character shares. (measured counts, inferred meaning)
2. **Reaction clips are keyed on four things** (inferred from clip and voice names): the strength of the hit (light, normal, heavy), the body area (head, body, legs), the side the hit came from (front, back, wall), and what the foe was doing (standing, airborne). There are delayed-launch variants (the foe stays a few frames before flying) and a slow variant, plus a stumbling-out variant for the stagger.
3. **Lying states split by facing**: face-up and face-down downs and getting up, and attacks on a downed foe from head, foot, left and right sides, plus mounted strikes and pins (inferred, low to medium).
4. **Locomotion has transitions**: start, stop and turn clips in all eight directions, a dash step with variants, rolls front, back and side. (inferred)
5. **Weapons have their own movement sets** per hold type (one-handed, two-handed, knife). (inferred)
6. **Feel is carried by sound and effects as much as by poses**: impact sounds by strength, counter hit, guard, material, wall and ground; lightning-style flashes on strong hits; a steady frame rate. (reported and inferred)
7. **Hit volumes are spheres** and the swing of a weapon is a line; contact is geometric, not a fixed box per move. (inferred from debug menu names)

### 5.2 How Breakpoint compares (from the code and the REFERENCE)

- Has: hit height H, M, L picks a reaction pose (`hitKind`, high/mid/low lean and head snap), hit-stop by tier 4/6/9 (+2 on a knockdown or launch), camera impact, wall-slam sound and pop-up, face-up/face-down fall sign (`lieSign`), quick rise, thrown-body flights, per-style pose tables and a pose library. Perfect block, guard break and counter windows have their own rules and feedback (P18-02, P13-02).
- Missing: reaction variety (every Mid hit looks alike regardless of side, strength within a tier, or airborne state), a stumble-out step for staggers, delayed launches, wall-hit poses, start/stop/turn transitions, and face-down versus face-up getting-up differences beyond the sign. None of these changes the rules if done as poses.

### 5.3 Original ideas for Breakpoint (no copied data)

- A reaction **table** (data, not code): rows `[height H/M/L] x [tier 1/2/3] x [front/back/side] x [grounded/airborne]` pointing at pose blends already in the pose library. Start with about 10 reaction poses (head snap, gut fold, leg buckle, back arch, stumble-out, wall hit, delayed launch hold, face-down fall, face-up fall, crumple) and blend them.
- A **delayed launch** as presentation only: hold the pose 3 to 6 ticks (inside the hit-stop that already freezes the match) then fly; the simulation tick of the launch does not move.
- **Weight cue** by tier: attacker lean-in and defender shake amplitude scaled by tier (a jab barely moves the head, a strong hit snaps it); Reduced motion halves the amplitudes and removes the flash.
- **Locomotion polish**: a 4 to 6 tick lean at the start of a run, a short skid at the stop, a pivot when the lock-on target passes behind. Visual only.
- **Impact sound by zone and material** (extends BP-P18-29): head, body and leg variants of the existing hit sounds, a counter-hit variant, a wall-pin variant. Check first which of these P18-29 already bakes.

## 6. Gap analysis

Legend for the last column: HAVE (nothing to do), EXTENDS BP-xxx (an open task covers it; extra acceptance lines in 7.2), NEW BP-P19-nn (a task in section 7.1), SKIP (rejected or not fitting, with the reason).

| # | Mechanic or idea | Source and certainty | Breakpoint today | Missing | Original version and constraints | Verdict |
|---|---|---|---|---|---|---|
| 1 | Dodge as the defence, with a counter after a timed dodge | UR reported | Sway and Block (P3-01/02), perfect window 6 ticks, 50-tick counter window (P18-02, P18-61), hold-to-prepare Sway (P18-62 done), lean side by stick | nothing | the dodge-plus-direction idea is the sway lean already built | HAVE |
| 2 | Directional grapples: up = headlock, down = low takedown | UR reported | `THROW_SETS` pick the throw by stick direction, a low grab (`grabLow`), front and rear holds, clinch elbow and knee (P3-03) | nothing | grabs are 20+ throws per style set | HAVE |
| 3 | Body-region targeting and regional damage, dizzy at red | UR reported, R-UR-09/10 | each move has a height H/M/L that only decides block and pose; one global health bar; no per-zone state | zone damage, zone effects, zone readout | "Strain" per head/body/legs from the move height; effect when full; ticks and fixed counters only; diegetic readout | NEW BP-P19-01, BP-P19-02 |
| 4 | Catch-and-throw reversal of a strike | UR reported (R-UR-05); P1-03 rejected the direction-matched hold | perfect block or sway opens one counter strike or kick (P18-02) | a throw as the counter for grapple styles | after a perfect defence, a Grapple press (not Punch/Kick) is a catch: no new input, no direction guess | NEW BP-P19-06, BP-P19-07 (not the direction-matched hold that P1-03 rejected; Owner to confirm) |
| 5 | Special arts: gauge from damage, hits and dodges; invincible; usable while hit; only another special stops it | UR reported | Momentum 0-100 and automatic +15 percent boost (P3-09, P18-61), perfect actions pay Momentum; the ultimate is undecided (P18-08) | the ultimate itself | decide gauge sources, invincibility frames, break-out use while in a combo, "only another ultimate stops it", and "cannot be dodged or reversed" (R-UR-04) | EXTENDS BP-P18-08 / BP-P18-09 (this re-opens the P1-03 rejection of "resource-spent specials", REFERENCE ~1378, on the Owner's request of 2026-11-01; Owner to confirm) |
| 6 | Team moves: one holds, one hits; toss-and-catch combos | UR reported | decided in P18-23 (Pin Shot, Crossfire); open as P18-24. Juggle by an ally already legal: `claimCombo` resets on a new attacker | none beyond P18-24 | the "launch and follow-up" is Crossfire plus ordinary juggle | EXTENDS BP-P18-24 (lines in 7.2) |
| 7 | Partner commands, role switch | UR reported | P1-03 rejected orders and tag switching | - | partner orders need extra input and a role switch on mobile controls | SKIP (agent decision: stays rejected for mobile controls, P1-03; Owner may re-open) |
| 8 | Weapons: 30+ types, weapon moves, one-use breakables, partner passing | UR reported / inferred | 14 items (P7-01), weapon move sets (P7-04, P5-07), durability, disarm, throw; 7 more and guns decided (P18-66), open as P18-67; armed goons P18-68 | ally takes a spare | an ally already fetches a dropped item (`considerPickup`); only the self-test is missing | EXTENDS BP-P18-67 |
| 9 | Crowd of up to 5; enemy punishes tunnel vision; interrupts throws | UR reported | attack tokens 1/2/2/3 by level, ring spots (`CrowdDirector`), off-screen arrows (`.edge`), camera threat range (P4-02, P4-06, P18-36); a held fighter cannot be rescued, on purpose (P18-23) | strike and punish reads use `delayed(d.react)` (20 / 14 / 10 / 8 ticks by level) and stay at or above a human's 12 to 15 ticks (P18-02 estimate) only on Easy and Normal; Sway reads use `swayDelay() = d.react * d.swayRead` (breakpoint.html ~10183): 8 / 18 / 2 / 1 ticks at Easy / Normal / Hard / Expert (`swayRead` 0.4 / 1.3 / 0.2 / 0.1), so Hard and Expert Sway reads are far faster than a human. This is the real way the CPU outreacts a player today. Enemies interrupting a throw: not built | keep the held-fighter rule; decide a Sway-read floor against the 12-15 tick human estimate (BP-P18-73 / BP-P14-05); enemies interrupting a throw (agent decision, Owner may re-open) becomes part of BP-P19-06: a goon outside the throw may break it with a strike, BP-P19-06 decides the rule and its test | EXTENDS BP-P18-73 / BP-P14-05; NEW BP-P19-06 (throw interrupt) |
| 10 | Area command against several enemies | UR reported | one wide-arc signature per style accepted (P1-03, P5-01) | - | built | HAVE |
| 11 | Run up a wall and flip; wall-jump attack | UR reported, T5 summary | jump, stairs, decks, scaffolds (P8-04); no wall move | a wall spring | context action when running into a wall; decided inside BP-P19-04 as an option only, default off | NEW BP-P19-04 (optional row) |
| 12 | Wall hit: foe hits a wall and a follow-up lands | UR reported, T5 reported (wall juggle harder to abuse) | wall slam does 3 + 0.3 x speed damage and a pop-up (`impactCheck`); P1-03 rejected bound and wall bound as a duplicate of juggle limit and wall slam | a short pin so a follow-up can land; wall hit counted in the juggle scale | one splat per 300 ticks, fixed pin length, scaled follow-up (T5/T6: wall hit counts as one more hit) | NEW BP-P19-04, BP-P19-05 (reverses part of the P1-03 rejection: Owner to confirm) |
| 13 | Scenery smashed with a foe; destructibles | UR reported | materials, debris, Street Chain planned (P9, P18-12/13, P18-49) | - | wall splat next to a live fence is a Street Chain link (extra line for P18-49) | HAVE / EXTENDS BP-P18-49 |
| 14 | Mission objectives: KO all, KO one target, beat the clock, break a region | UR reported | Arcade stages are brawls or duels, timer option on lineups; no per-stage objective | stage objectives | 3 objectives chosen from the story seed; the zone objective needs BP-P19-02 | NEW BP-P19-10 |
| 15 | Reaction variety by strength, area, side, airborne; delayed knockback | UR inferred (disc) | height-based pose lean, hit-stop by tier | a reaction table | data table of about 10 poses; pose-only, sim unchanged | NEW BP-P19-03 |
| 16 | Locomotion transitions (start, stop, turn), roll set | UR inferred (disc) | walk, run, sidestep, sway; quick rise | start/stop/turn polish | visual only | NEW BP-P19-09 |
| 17 | Getting up: rolls and wake-up kicks | T5 reported (R-T5-09), UR inferred | one option: quick rise for 8 stamina, 6 ticks of strike-only grace (`WAKEUP_GRACE_TICKS`) | roll away, wake-up kick | stick plus Defend rolls, Punch or Kick kicks; one price list; crowd value | NEW BP-P19-06, BP-P19-08 |
| 18 | Attacks on a downed foe from several sides, mounted flurry | UR inferred | one Low ground hit per knockdown, stomp, ground submissions (P18-38) | - | the submissions already are the mounted game; extra flurry would add a second ground game | SKIP (covered by P18-38; revisit after BP-P19-08 if crowds stomp too little) |
| 19 | Frame data, advantage on block/hit, punish tiers | T5 reported | Training panel `frameAdvantage`; P18-02 table of every move | - | built | HAVE |
| 20 | Juggle scaling 100 / 70 / 50 | T5 reported | `COMBO_SCALE` 1, 1, 0.9 ... 0.5 by hit count; `JUGGLE_LIMIT` 3 | a separate air scale; wall hit counts | compare in the BP-P19-04 decision; only change if the probes show a gap | NEW BP-P19-04 (decision line) |
| 21 | Throw break chosen per throw (1, 2, 1+2) | T5 summary | one Grapple press from tick 12 (rear 14) for 6 stamina | - | a per-throw guess is a mobile problem; P1-03 rejected the direction-matched counter for the same reason | SKIP |
| 22 | Side and back throws hit harder | T5 reported | rear holds have their own throws and a 2-tick longer escape; no extra damage | - | the rear set is already stronger to escape; no change | HAVE (partly) |
| 23 | Sidestep and 3D movement | T5 reported | `S.SIDESTEP`, lock-on strafing, sway lean | - | built | HAVE |
| 24 | Hot system: jumping moves safe from lows | T5 reported | Low moves cannot reach a foe 0.35 m up (`LOW_REACH_UP`) | - | built | HAVE |
| 25 | Hit reactions crumple, spin, stagger | T5 unknown | HIT, STAGGER, STUN (guard-break stun 80 ticks), THROWN, DOWN | a crumple look and a back-turn look | pose only in BP-P19-03; a sim crumple would duplicate STAGGER | NEW BP-P19-03 |
| 26 | Rage / Heat comeback | T5 reported (none in 2005) | Momentum boost | - | none needed; Rage-less matches the 2005 rule set | HAVE |
| 27 | Special-hit effects, sound by strength, counter, guard, material | UR reported / inferred | sound design pass done (P18-28/29), counter-hit feedback in P13-02 | per-zone sound variants | extra lines for P18-29 follow-up inside BP-P19-03 acceptance | NEW BP-P19-03 |
| 28 | Camera inverts, unwieldy | UR reported (negative) | camera for crowds and rooms done (P4-06, P4-09, P18-36) | - | do not copy | HAVE |
| 29 | Story as 100 short missions with stat points | UR reported | Arcade 7 stages; progression P18-71/72 | - | different design; unlocks planned | SKIP |
| 30 | Tekken Force / Devil Within side-scrolling armies | T5 reported | Arcade brawls with goons (P18-20/21) | - | built in spirit | HAVE |
| 31 | Floors crack one section at a time | T5 reported | breakable floors and collapsing stages (P3-07, P8-04) | - | built | HAVE |
| 32 | Counter of a counter ("recounter") | UR reported (R-UR-06) | a catch (BP-P19-06) is unbreakable by design | a re-counter | SKIP (agent decision, Owner may re-open): a second timed reversal during the catch startup would make the defence a chain of guesses, which R-UR-07 and P18-23 warn against, and needs a window a touch player cannot see. The catch stays unbreakable and the reason is written in BP-P19-07 | SKIP |
| 33 | Grab a juggled foe in the air | UR reported (R-UR-03, REFERENCE ~354) | `JUGGLE_LIMIT` 3 ends combos; no air grab found in the code search | an air grab | an Urban Reign signature the Owner asked for; no new button (Grapple on a juggled foe); BP-P19-04 decides it from probes (accept or reject with a written reason) | NEW BP-P19-04 (decision line), BP-P19-05 builds if accepted |
| 34 | Running grab | UR reported (R-UR-03) | heavy tackle by running into a lighter fighter (P3-06), done | - | built | HAVE (heavy tackle P3-06) |

## 7. Proposed tasks

Ids BP-P19-01 to BP-P19-10 (renumbered from the draft ids RE-01 to RE-10 of the first draft). **FC** = changes how fights play: it must land before the balance pass (BP-P14-02 to BP-P14-05), so add its id to the "after" list of BP-P14-02. Order is by value for the player and by shortest dependency chain, Urban Reign first. Every task obeys the standing rules: fixed 60 Hz tick, no `Math.sin`-type calls in simulation code (BP-P12-08), no new random draw unless named, touch plus gamepad plus keyboard plus CPU, no new on-screen button, Reduced motion honoured, a self-test that fails on the old code, fingerprints change only by the listed AI rule, each re-recorded with its reason, file size and the P0-04 performance check recorded.

### 7.1 New tasks

**BP-P19-01 DECIDE body-zone strain (head, body, legs)** - FC
- Goal: decide a regional damage system in Breakpoint's own terms. Each fighter gets three strain values, 0 to 60, one per zone. A landed hit adds strain to one zone by the move's height: High to head, Mid to body, Low to legs; a clinch elbow to the head, a clinch knee to the body; thrown items by `hitKind`; blocked, swayed or perfect-defended hits add nothing; strain decays slowly once no hit has been taken for a while. On full (60) the effect fires, strain is set to 40 and no effect fires for 900 ticks, so no effect can be chained.
- Draft numbers to test: gain = damage dealt x 1.0 (head 1.2, legs 1.1); range 0 to 60; decay 1 per 30 ticks after 60 ticks without a hit; effects: head = DIZZY 40 ticks (cannot block or sway, walks at 0.5); body = WINDED, stamina refill x0.5 for 300 ticks; legs = LIMP, speed x0.8, no run for 300 ticks. The decision may change every number.
- Acceptance: written in Appendix C with probe tables from the P0-06 runner at Hard, KAI against KAI, 200 seeds per cell: a zone effect fires in 25 to 60 percent of fights; no fighter gets the same effect twice inside 900 ticks; seat band stays 40 to 60 percent; match length moves at most 5 percent; the Press and Mash scripts of the P18-61 probes move at most 5 points; the three effects each have a Block, Sway or sidestep answer written down; HUD readout chosen with screenshots at 390x844 and 844x390 (no overlap with the bars of P18-78); the AI rule for choosing a zone (none, or a weighted height choice by `simRng` only when a choice exists) written; Training readout lines written; wording stays non-graphic (no blood, no wounds: "winded", "dizzy", "limping").
- Depends on: BP-P18-62 (done), BP-P18-52 (done).
- Touches: REFERENCE Appendix C; probe scripts under `docs/`.

**BP-P19-02 Build body-zone strain** - FC
- Goal: implement BP-P19-01.
- Acceptance (testable): self-tests for each mapping (a Mid hit adds to body only; a High to head; a Low to legs; a block adds none); the fire-once-then-immunity rule (second fill inside 900 ticks gives no effect); each effect's number (DIZZY 40 ticks, WINDED refill x0.5 for 300, LIMP speed x0.8 and no run for 300) read from the fighter; effects end on KO, round start and a new round; the strain values are in the match state that the determinism check hashes (P12-05) and in the online snapshot, so two peers agree; the same seed gives the same strain; with the rule off (Free Fight row, default On) every fingerprint without a zone effect is unchanged and each changed one is listed with its reason; the CPU reads and respects LIMP (does not run) and DIZZY; a dizzy CPU issues no Block or Sway for 40 ticks (test); the readout is diegetic first (a limp, a hunched or wobbling pose, a tint): a test reads the pose key limp, dizzy or winded while the effect is active; three small pips appear only when strain is above 30 of 60, and only on the lock-on target and on the own fighter; Reduced motion removes the wobble and keeps a static pose; touch, pad and keyboard need nothing new; one Coach line (at most 70 characters, ASCII, once), one Training scenario, one help line; smoke check at N=200 per preset at Hard: win rate moves at most 6 points with the rule on versus off; the changed sim functions use only DMath (the added lines of the diff (`git diff -U0 | rg "^+"`) have no match for `(^|[^D])Math.(sin|cos|atan2|exp|pow|hypot)`).
- Depends on: BP-P19-01.
- Touches: `Combat.landHit`, `clinchStrike`, thrown-item hits, `Fighter` fields and `deriveStats`, `AIController` (limp and dizzy), HUD, Training panel, `FIGHT_RULES`, `breakpoint-tests.js`.

**BP-P19-03 Hit-reaction pack (animation, visual only)** - not FC
- Goal: more than one look per hit. A data table `[height H/M/L] x [tier 1/2/3] x [front/back/side] x [grounded/airborne]` that selects among about 10 pose blends: head snap, gut fold, leg buckle, back arch, stumble-out for a stagger, wall hit, delayed-launch hold, face-down fall, face-up fall, crumple look; amplitude scaled by tier; counter-hit and perfect-defence feedback unchanged.
- Acceptance: tier-3 head-snap amplitude is at least 2x the tier-1 amplitude (test); every cell of the table resolves to a pose (a test walks all 36 cells); the delayed-launch hold lasts at most 6 ticks and never moves the tick of the launch (flight start tick equal before and after, checked on 20 seeded launches); **every recorded fingerprint is unchanged** (visual only); no limb goes through the body or the floor in any of the 10 poses (the existing pose test of P17-02 style); Reduced motion halves the amplitudes; low-spec performance not worse than the P0-04 baseline; size recorded; two new hit-sound variants (head, wall) added only if P18-29 has not already baked them (check first, record the answer); once BP-P19-02 exists the zone picks the pose too (one extra test).
- Depends on: none (BP-P19-02 adds the zone key afterwards).
- Touches: pose library (`05a`), `Fighter.animate`, `Combat` reaction selection, sound hooks, tests. Lands in parallel with BP-P18-58/59 (animation owners should agree on the pose library names).

**BP-P19-04 DECIDE walls as part of a combo (wall splat), juggle scaling and the wall spring** - FC
- Goal: decide whether a heavy hit, launch or throw that sends a fighter into a solid wall pins them for a short fixed time so one follow-up can land, and what the follow-up does. Re-opens the P1-03 rejection of "bound / wall bound" for walls only, with a written reason: 8 levels have walls, today a wall costs a few hit points and nothing else, and a splat gives corners a purpose in crowd fights.
- Decide (draft numbers): impact speed threshold per state (today `impactCheck` uses 5.5 m/s for HIT and STAGGER and 3.0 for THROWN and KO, breakpoint.html ~8551; draft: keep that split, 5.5 and 3.0); pin 24 ticks, no block, no sway, no escape; the hits inside the pin count at x0.7; at most one splat per fighter per 300 ticks; no splat at a ring edge when ring-out is on (the fall is the point there); a splat on a live conductor or a burning object is a Street Chain link (BP-P18-49); the hit that pins counts as one extra hit in the juggle scale; also decide whether the air scale becomes launcher 100, first air hit 70, later 50 (the Tekken 5 numbers, R-T5-05) or stays on `COMBO_SCALE`, from probes; also decide the wall spring (run into a wall, press Jump, spring off into a flying kick) as an option, default off, or reject it for touch complexity; also decide an air grab (Urban Reign, R-UR-03; Owner request): Grapple pressed in range of a juggled foe below JUGGLE_LIMIT throws them with the style's front throw set at x0.7 damage, counts as one juggle hit, no escape window, at most one per juggle; accept it from the probes or reject it with a written reason.
- Acceptance: Appendix C entry with probes (200 seeds per cell at Hard): splat share of all damage at most 8 percent; at most 1 splat per fight on average in a 1v1; a 3-goon Arcade probe: player damage taken while pinned in a splat is at most 10 percent of the damage taken; the crowd camera and collision audit (P18-64/65) unaffected; seat band 40 to 60; if the air grab is accepted: air grab share of all damage at most 8 percent and Block versus Sway share moves at most 3 points; a written answer for every defender (stay away from the wall, sidestep, guard before the hit, strike the helper).
- Depends on: BP-P18-65 (done). Reads BP-P18-49 for the link.
- Touches: REFERENCE Appendix C only.

**BP-P19-05 Build wall splat** - FC
- Goal: implement BP-P19-04.
- Also, if BP-P19-04 accepts them: the wall spring (run into a wall plus Jump within N ticks, N decided in BP-P19-04; no new button; a test per device: touch, pad, keyboard) and the air scale (a test of the launcher, first and later multipliers), and the air grab (a test: a juggled foe grabbed below the limit is thrown, at the limit the press is a normal grab).
- Acceptance: self-tests: a launch at 6 m/s into a wall pins 24 ticks, the follow-up lands at x0.7, a second splat inside 300 ticks does not pin, a ring edge with ring-out on does not pin, a held (clinch or submission) fighter is not pinned, the pin ends on KO; the pin tick counters are in the state hash; no new random draw; fingerprints change only by the listed AI rule, each re-recorded with its reason, and every fingerprint without a splat is unchanged; the changed sim functions use only DMath (the added lines of the diff (`git diff -U0 | rg "^+"`) have no match for `(^|[^D])Math.(sin|cos|atan2|exp|pow|hypot)`); the splat uses the existing `wallSlam` event (sound, dust, pop-up WALL SLAM) and adds a pinned pose from the BP-P19-03 table; Reduced motion keeps the pose and drops the shake; the CPU uses a wall (pushes toward one) only at Hard and Expert with a plan that costs no new random number, and avoids standing at a wall when an enemy winds up a heavy move (one test each); the three Free Fight rule rows stay as they are (a rule "Wall splats Off/On", default On, only if the decision asks for it).
- Depends on: BP-P19-04 (BP-P19-03 for the pose).
- Touches: `Combat.impactCheck`, `Fighter` state, `AIController`, rules, tests.

**BP-P19-06 DECIDE counter catch and get-up options** - FC
- Goal: three small reversal and defence rules that reuse existing buttons (the third, (c), is the throw interrupt at the end of the Decide list): (a) after a perfect Block or perfect Sway, the existing 50-tick counter window also accepts Grapple: a **catch** (the fighter takes the striker's arm or leg and throws with the style's own front throw set, by stick direction); (b) a downed fighter in the get-up window can **roll** sideways (stick left or right plus Defend, price like the quick rise) or **wake-up kick** (Punch or Kick pressed while getting up).
- Decide (draft numbers): catch startup 6 ticks, damage 0.9 x the style's throw, stamina 8, no escape window (it is a catch), only against strikes (not grabs, tackles, thrown items or bodies), costs the counter window like a counter (one per perfect), not available to a fighter whose style has no throw set. Roll: 18 ticks, 1.6 m sideways, invulnerable for the first 12 ticks, 8 stamina, once per knockdown, only after the same minimum lying time as the quick rise; wake-up kick: low sweep, 11 ticks, 6 stamina, a heavy recovery if it whiffs; a press of Defend with no stick stays the quick rise; a sideways stick value of at least 0.5 at the Defend press rolls, below that is the quick rise. Also decide `d.catch`, the CPU catch rate per difficulty (a number a tuning run can change), and (c) the throw interrupt (Urban Reign enemies can break a throw, R-UR-13; agent decision, Owner may re-open): a goon outside the throw may break it with a strike; decide the rule (who may, how many ticks into the throw, the damage the thrower still takes) and its test. The counter of a counter is not built (gap row 32): the catch is unbreakable so the defence stays one visible timing, not a chain of guesses.
- Acceptance: Appendix C entry with probes at 200 seeds at Hard: the catch changes the Block versus Sway AI-against-AI share by at most 3 points and the Press, Hold and Mash scripts of the P18-61 probes by at most 5 points at every level, and the same at most 5 points for the wake-up kick; a test of 200 perfect defences per level: the catch rate is within +-5 points of the decided `d.catch`; the number of hits taken while lying in a 3-goon Arcade stage drops by 10 to 30 percent for a CPU that uses the roll; written counter-play for each (the catch cannot be used against a grab; a roll is punished by a thrown item or a hazard zone at the landing spot); the touch input is only stick plus Defend and Punch or Kick (no new button); keyboard and pad checked.
- Depends on: BP-P18-63 (The Beat) so the catch and the Beat streak are decided together; BP-P18-62 (done).
- Touches: REFERENCE Appendix C; probe scripts.

**BP-P19-07 Build the counter catch** - FC
- Goal: implement BP-P19-06 (a) and (c).
- Acceptance: self-tests: a perfect Block then Grapple inside the window catches a jab, a hook and a kick and throws; a catch on a grab, a tackle, a thrown item and a body does nothing (the press is a normal grab); one catch per perfect; the damage and stamina numbers from the decision; the victim cannot escape, cannot re-counter (counter of a counter is skipped on purpose, gap row 32) and cannot be rescued; a goon strike that meets the throw-interrupt rule of BP-P19-06 (c) breaks a throw, a strike outside that rule does not (one test each); a held fighter in a Pin Shot is still not rescued (P18-23); a scripted input test per device (touch, pad, keyboard) performs the catch; no camera shake on a catch under Reduced motion; works with Beat streaks (a catch counts as a counter for the Beat if P18-63 says counters count); all style families with a throw set have an animation (a test lists styles with no catch and the answer is none); the CPU catches at the per-difficulty rate `d.catch` decided in BP-P19-06 (BP-P18-73 may tune it) and reads a catch (it does not strike into a ready defender at Hard and Expert more than the anti-mash rules allow); touch, pad, keyboard and Training demo show it; move list shows it (BP-P18-56 style); the same seed gives the same fight; fingerprints change only by the listed AI rule, each re-recorded with its reason, and fingerprints with no catch are unchanged; the changed sim functions use only DMath (the added lines of the diff (`git diff -U0 | rg "^+"`) have no match for `(^|[^D])Math.(sin|cos|atan2|exp|pow|hypot)`).
- Depends on: BP-P19-06, BP-P18-63, BP-P18-56 (move list), BP-P18-73 (CPU rates).
- Touches: `Fighter.tryBufferedAttack`, throw start, `AIController`, move list, tests.

**BP-P19-08 Build get-up roll and wake-up kick** - FC
- Goal: implement BP-P19-06 (b).
- Acceptance: self-tests: a stick-left plus Defend press (sideways stick value at least 0.5) after the minimum lying time rolls 1.6 m left with the first 12 ticks invulnerable and costs 8 stamina; once per knockdown; the plain Defend press, or a sideways stick value below 0.5, is still the quick rise (a test on touch, pad and keyboard); Punch during the get-up throws the wake-up sweep (11 ticks, 6 stamina) and a whiff leaves the full recovery; a roll into a wall, a hazard or off a ledge follows the existing rules (no clipping, the P18-64 checks pass); a held (submission) fighter cannot roll; the CPU rolls at Normal and above with a decision made once per knockdown by `simRng`, drawn only when a roll is possible; the camera follows; Reduced motion: no roll trail spawned and the camera target equals the fighter; fingerprints change only by the listed AI rule, each re-recorded with its reason, and fingerprints with no knockdown are unchanged; the changed sim functions use only DMath (the added lines of the diff (`git diff -U0 | rg "^+"`) have no match for `(^|[^D])Math.(sin|cos|atan2|exp|pow|hypot)`); the three-goon Arcade smoke check from BP-P19-06 recorded.
- Depends on: BP-P19-06, BP-P19-03 (roll and face-up/face-down poses).
- Touches: `Fighter` get-up state, `updateFree`, `AIController`, pose library, tests.

**BP-P19-09 Locomotion and ground-state animation pack (animation, visual only)** - not FC
- Goal: the start, stop and turn transitions and the lying-state differences the disc suggests: a 4 to 6 tick lean at the start of a run, a short skid at the stop, a pivot when the lock-on target passes behind, a distinct face-up versus face-down getting-up pose, a weapon-hold walk pose per class (light, heavy, two-handed): first record whether P5-07 and P18-67 hold poses exist, and build only the missing classes.
- Acceptance: every recorded fingerprint unchanged; pose test (no limb through body or floor) for every new pose; the walk and run speeds in the sim unchanged (a test compares positions over 120 ticks); Reduced motion removes the lean and the skid; the P0-04 performance check not worse; size recorded.
- Depends on: none; schedule after BP-P18-58 so the two do not edit the same style pose tables at once.
- Touches: `Fighter.animate`, pose library, tests.

**BP-P19-10 Arcade stage objectives** - FC for Arcade only (changes how Arcade stages are won, not how a fight plays)
- Goal: three objectives besides "knock everyone out", chosen from the story seed per stage: **Target first** (a marked foe, the stage ends when they are down; goons stay), **Beat the clock** (60 to 90 s, win by KOs before the time ends, drawn on the existing clock), **Break a zone** (drive a marked foe's legs or head to full strain, needs BP-P19-02). Based on the mission types of reviews (R-UR-12, R-UR-10).
- Acceptance: the run of 7 stages contains at least 2 non-default objectives for every seed (a test runs 50 seeds); the objective is deterministic from the seed; each objective has a result-screen line and feeds the grade (P10-07) with a recorded rule; per-objective CPU win-rate bands at all four difficulties are recorded (the P14-05 bands) and the Mash script wins at most 40 percent on the Easy stages (P18-73's line); a failed timer follows Continue Arcade rules; text at most 40 characters on the HUD with no overlap at 390x844 and 844x390; one Coach line and one help line; touch, pad, keyboard unchanged; save migration test: an old save loads; the changed sim functions use only DMath (the added lines of the diff (`git diff -U0 | rg "^+"`) have no match for `(^|[^D])Math.(sin|cos|atan2|exp|pow|hypot)`).
- Depends on: BP-P19-02 (for the zone objective; the other two can ship earlier), BP-P18-21 (done), BP-P18-35 (done, story data).
- Touches: Arcade story data, `MatchSim` end rules, HUD, results grade, `Progress`, tests.

### 7.2 Extra acceptance lines for open tasks (EXTENDS)

- **BP-P18-08 (decide the ultimate), BP-P18-09 (build):** this re-opens the P1-03 rejection of "resource-spent specials" (REFERENCE ~1378) on the Owner's request (P18-08 already records the request of 2026-11-01). Decide the gauge sources against the Urban Reign model (damage dealt, perfect defence, damage taken, as Momentum already does) and whether the ultimate can be started while being hit as a "break-out" (R-UR-04), with invulnerable startup frames, "only another ultimate interrupts it" and "cannot be dodged or reversed". Acceptance additions: a test that an ultimate started in hit-stun is legal only if the decision says so, ignores a normal strike but not another ultimate, cannot be dodged (Sway) or reversed (catch), and cannot start in a grab; the break-out price in Momentum is written; the Block versus Sway share moves at most 3 points.
- **BP-P18-24 (build group attacks):** add the toss-and-catch relay as a self-test, not a new move: fighter A launches a foe, ally B hits the airborne foe, the combo owner changes (`claimCombo`), the juggle count carries on, the Crossfire x1.25 only when the angle rule holds.
- **BP-P18-49 (Street Chain):** a wall splat (BP-P19-05) beside a live conductor or a burning object is a link of the chain; add one test when BP-P19-05 exists.
- **BP-P18-63 (The Beat):** a catch (BP-P19-07) counts as a counter for the Beat only if the Beat decision says counters count; record the answer.
- **BP-P18-67 (new weapons) and BP-P18-68 (armed goons):** a weapon set down beside an unarmed CPU ally is picked up by it (`considerPickup`); self-test. Weapons that break in one or two hits stay data (bottle, plank, cutter), not code.
- **BP-P18-73 (anti-mash CPU) and BP-P14-05 (AI tuning):** the CPU already reads a delayed view of the fight: strike and punish reads use `delayed(d.react)` (20 / 14 / 10 / 8 ticks by level), Sway reads use `swayDelay() = d.react * d.swayRead` (breakpoint.html ~10183: 8 / 18 / 2 / 1 ticks at Easy / Normal / Hard / Expert). The Sway read is the real way the CPU outreacts a player. Add a decision line: decide a Sway-read floor against the P18-02 estimate of a human reaction at 12 to 15 ticks, and record the choice; add a test: strike and punish reads are at least `d.react` ticks old, Sway reads are at least the decided Sway floor. Reason: reviews of Urban Reign blame an AI that outreacts the player (R-UR-13).
- **BP-P18-56 (move list refactor):** show the zone icon of each move once BP-P19-02 exists, and the catch as a counter row once BP-P19-07 exists.
- **BP-P18-58 and BP-P18-59 (technique animations):** use the reaction table of BP-P19-03 and the locomotion pack of BP-P19-09 as shared parts so a style pass does not rebuild them; the reaction pose names are shared across styles.
- **BP-P14-02:** add BP-P19-02, BP-P19-05, BP-P19-07, BP-P19-08 and BP-P19-10 to its "after" list; BP-P14-04's grid then includes the new rules as switches.

## 8. Deeper pass option (decide later)

What this study could not read, and what a deeper pass adds:

| Level | What it is | What it adds | Cost (estimate) | Risk |
|---|---|---|---|---|
| 0 (done) | disc inventory, header, strings, entropy, web research | structure and categories | about one session, no install | low |
| 1 | unpack Urban Reign's `DVD000.AFS` with `datascan.py unpack` into a scratch folder (about 1.1 GB, then delete); read the index and header of the animation files with a small Python reader | **aggregate** numbers: clip counts, frame counts and durations per category (shared versus own, hit reactions versus attacks), which gives timing ranges for reactions and ground states | 2 to 5 hours, much of it decoding an unknown clip format; no CPU-heavy job | format may not be understandable without code; keep only aggregates in notes, never per-clip tables |
| 2 | Ghidra with the EmotionEngine extension on `SCES_536.88` (6.3 MB, stripped; the source paths in strings are anchors for hit, lock, weapon and CPU modules) | the real rules: zone damage numbers and effects, reversal windows, special gauge, CPU decisions, throw interrupts | 1 to 3 days of work for the damage, body-part and reversal logic; the auto-analysis is a heavy job (one heavy slot, about 1 to 2 hours) | decompiled output must stay out of every repo; only own-words rule records; the Owner decides |
| 3 | PCSX2 with the Owner's own BIOS and the Owner's disc, frame stepping and memory watch | measured numbers by observation: startup and recovery of key moves, hit-stop, reversal window, zone values, how long a dizzy lasts, enemy count and attack spacing | about 1 day for 10 to 15 behaviours; needs the BIOS (not provided here); CPU and RAM heavy while running | none for the repo if only measurements are written down |
| T5 | Tekken 5 deeper pass | its move data and reactions | high: code in compressed overlays, data files at 8.0 bits per byte (compressed or encrypted), no symbols, no readable strings. Likely 3 to 5 days before any rule can be read | **not recommended**: public frame data exists and the study above needs only the series-level rules; use PCSX2 observation (level 3) if numbers are ever wanted |

Recommendation: do not run level 2 for the tasks above; they need design numbers that Breakpoint decides itself from its own probes. If the Owner wants closer feel, level 3 on Urban Reign for hit-stop, dizzy length and reaction timing is the cheapest source of real numbers, and level 1 gives aggregate clip lengths for reactions.

## 9. Sources

Read in full (page content received, summarised in my own words):
- https://en.wikipedia.org/wiki/Urban_Reign
- https://www.cbsnews.com/news/urban-reign (a review reprint: directional grapples, body regions, up to five opponents, breaking grapples)
- https://ofswordsandjoysticks.blogspot.com/2021/05/game-992-urban-reign.html (specials, dodge and counter, body zones, dizzy, partner, destructible scenery)
- https://hoganreviews.co.uk/2021/01/24/urban-reign-ps2-review (counters can be countered, grapple positions, crowds, co-op modes, hit feel)
- https://games.kikizo.com/reviews/ps2/urban_reign.asp (30+ weapons, regional damage gauge, partner moves, wall smashing and wall running)
- https://iroiro.neocities.org/Games/PlayStation-2/urban-reign (crowd management, throws can be interrupted)
- https://www.honestgamers.com/17251/playstation-2/urban-reign/game.html (short: basic moves, weapons later)
- https://en.wikipedia.org/wiki/Tekken_5
- https://en.wikipedia.org/wiki/Tekken
- https://sdtekken.com/t5dr/frame-data-guide
- https://sdtekken.com/tekken-6/damage-scaling-guide
- https://tekken7guide.blogspot.com/2018/02/advanced-mechanics-and-terminology.html (Tekken 7 era terms; used only for option names)

Read earlier in P18-22 (kept in REFERENCE Appendix B, not re-read): https://www.videogamer.com/reviews/urban-reign-review, https://www.gamecheatsfinder.com/2022/02/24/urban-reign-retro-review-frustratingly-fun/60/, https://games.kikizo.com/news/200506/065.asp, https://www.gamepressure.com/games/urban-reign/z71acb, https://gamezone.com/reviews/urban_reign_ps2_review.

Search summaries only (page itself blocked, empty or not read; used with the label `summary`): https://www.tvtropes.org/pmwiki/pmwiki.php/VideoGame/UrbanReign, https://giantbomb.com/wiki/Games/Urban_Reign, https://www.hardcoregaming101.net/urban-reign/ (site moving, empty), https://www.gamerevolution.com/?p=35944 (403), https://itweb.co.za/article/urban-reign-dont-bother/lLn14Mm5wX1MJ6Aa, https://www.gamespot.com/articles/urban-reign-multiplayer-hands-on/1100-6131517/ (403), https://srk.shib.live/w/Tekken_5:_Dark_Resurrection/Mechanics and https://srk.shib.live/w/Tekken_5:_Dark_Resurrection (bot check), the Tekken wiki throw page via a mirror (bot check), https://strategywiki.org/wiki/Tekken_5:_Dark_Resurrection (403).

Not usable (do not cite): `tekkenzaibatsu.com` pages (served unrelated casino text), `old.fbpe.org` (connection refused), `web.archive.org` (refused by the fetch tool).

Toolkits read: https://github.com/Jakeschincariol/console-skill (skill `console-reverse`, tools `iso.py`, `elf.py`, `datascan.py`), https://github.com/tanepiper/game-frame (AGENTS.md, `templates/project/AGENTS.md`, `skills/re-rea`: borrowed the measured / inferred / unknown labels).
