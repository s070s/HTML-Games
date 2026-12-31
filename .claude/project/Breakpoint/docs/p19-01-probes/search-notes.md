# P19-01 search notes (what was tried, as run)

KAI against KAI, Hard, Warehouse, `SimRunner.run` defaults, 200 seeds. "any" = share of fights in which a zone effect fires (either fighter), then head / body / legs. "styles" = the 16 style mirrors (KAI's body, each style against itself, 20 seeds a style from 2001): mean share, and how many of the 16 are inside 25 to 60 %. `K` = gain factor of head / body / legs, `every` = ticks per point of decay (after 60 calm ticks), "plain" = `gain = damage * K`, "share" = `gain = damage * 100 / maxHp * K`. Gains are in tenths from the share rows on; the first rows rounded to whole points. The immunity is `match.tick + 900` in every row below (an earlier first cut counted it down per update tick and let two effects fall 794 match ticks apart across a round start; the match-tick form is the one decided).

## Seeds 1 to 200 (plain gain)

| Run | K | every | any (head / body / legs) | styles |
|---|---|---|---|---|
| draft | 1.2 / 1.0 / 1.1 | 30 | 83 (64 / 39 / 0) | |
| g1 | 0.8 / 0.8 / 0.8 | 30 | 1.5 | 21 %, 3 of 16 |
| g2 | 0.9 / 0.9 / 0.9 | 30 | 25 (6.5 / 19.5 / 0) | 51 %, 11 of 16 |
| g3 | 1.0 / 1.0 / 1.0 | 30 | 58.5 (20 / 46.5 / 0) | 74 %, 4 of 16 |
| d1 | 0.9 / 0.8 / 3 | 30 | 20.5 (7 / 0.5 / 14) | |
| d2 | 1.0 / 0.9 / 3 | 30 | 45.5 (19.5 / 19.5 / 11.5) | |
| d3 | 0.9 / 0.8 / 4 | 30 | 51 (6.5 / 0.5 / 45.5) | |
| d4 | 1.0 / 0.9 / 4 | 30 | 64 (20 / 15 / 44) | |
| h1 | 1.0 / 0.9 / 2.0 | 30 | 35.5 (19 / 19 / 0) | 69 %, 6 of 16 |
| h2 | 1.0 / 0.9 / 1.6 | 30 | 35.5 (19 / 19 / 0) | 65 %, 6 of 16 |
| h3 | 0.9 / 0.9 / 2.0 | 30 | 25 (6.5 / 19.5 / 0) | 63 %, 7 of 16 |
| j1 | 0.9 / 0.9 / 0.9 | 60 | 32.5 (8.5 / 25.5 / 0) | 57 %, 11 of 16 |
| j2 | 0.8 / 0.8 / 0.8 | 60 | 4.5 | 27 %, 5 of 16 |
| j3 | 0.8 / 0.8 / 0.8 | 90 | 5 | 31 %, 4 of 16 |
| j4 (calm 120) | 0.9 / 0.9 / 0.9 | 60 | 47 (16.5 / 36 / 0) | 66 %, 7 of 16 |
| m1 | 1.0 / 0.9 / 2.0 | 60 | 50 (30 / 23.5 / 0.5) | 75 %, 7 of 16 |
| m2 | 0.9 / 0.9 / 2.0 | 60 | 33 (8.5 / 25.5 / 0.5) | 68 %, 8 of 16 |
| m3 | 1.0 / 0.8 / 2.0 | 60 | 32 (29.5 / 2 / 0.5) | |

Findings: the draft fires in 83 % of fights and its legs effect never fires against the CPU; the rate is steep in the gain (0.8 to 0.9 moves 1.5 to 25 %); legs need a factor of about 2 to 3 to appear at all; the style mirrors spread from 0 to 100 % whatever the factor.

## Seeds 3001 to 3200

| Run | gain | K or fill share | every | any (head / body / legs) |
|---|---|---|---|---|
| F3 | plain | 1.0 / 0.9 / 2.0 | 45 | 44.5 (26.5 / 22.5 / 0.5) |
| G1 | share | 1.1 / 1.0 / 2.2 | 45 | 24.5 (13.5 / 12 / 0) |
| P1 | share | full at 50 / 55 / 25 % of full health | 45 | 50 (28.5 / 27.5 / 0.5) |
| P2 | share | 52 / 58 / 26 % | 45 | 36 (21 / 18 / 0.5) |
| P3 | share | 55 / 60 / 25 % | 45 | 22.5 (11 / 12.5 / 0.5) |
| P4 | share | 50 / 60 / 25 % | 45 | 39 (28.5 / 12 / 0.5) |
| **K1 (decided)** | share | **K 1.15 / 1.05 / 2.3** (full at 52 / 57 / 26 %) | **45** | **38 (20.5 / 20.5 / 0.5)** |
| K2 | share | K 1.2 / 1.05 / 2.4 | 45 | 44.5 (28 / 20.5 / 0.5) |

CPU zone bonus (same seeds, plain gain 1.0 / 0.9 / 2.0, every 45, bonus `1 + w * foe strain / 60`): w 1.0 gave 75 % of fights (head 39.5, body 50.5) and a match 4.6 % shorter.

## Seeds 6001 to 6200 (the decided numbers, run once)

See `results/zfinal-output.txt` and the entry in `REFERENCE-breakpoint.md`, Appendix C, "P19-01 body-zone strain".
