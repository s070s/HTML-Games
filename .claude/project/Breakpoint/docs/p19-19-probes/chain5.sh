#!/bin/bash
# BP-P19-19 final probes on the merged game (4043a65): builds basem (unpatched), decm (decided rule), punchm (decided + CPU punish roll for a charging foe), t3m (tier 3 only), offm (switches off). One heavy job at a time.
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1919
L=/c/Users/GS/AppData/Local/Temp/claude/bp-p1919/logs
run() { while true; do node ~/.claude/scripts/heavy.mjs -- "$@"; [ $? -ne 75 ] && break; done; }
mark() { echo "$1 done $(date +%T)" >> $L/progress.txt; }
# 1 tap check on the final form (holds 1 to 8) and its boundary (9 to 14)
run node tap1919.js basem.js decm.js > $L/tap-decm.txt 2>&1; mark tap-decm
HOLDS=9,10,11,12,13,14 run node tap1919.js basem.js decm.js > $L/tap-boundary-decm.txt 2>&1; mark tap-boundary
# 2 seat band, 4 pairings x seeds 1 and 6001
for from in 1 6001; do for tag in basem decm; do
  for pair in "kai kai" "kai kai_sway" "kai_sway kai_sway" "kai_sway kai"; do set -- $pair
    A=$1 B=$2 run node sgrid19.js $tag-$from $tag.js 200 $from >> $L/log-sgrid-$tag-$from.txt 2>&1
  done
done; done; mark seat5
# 3 the 15 cells, base and decided
bash fin19.sh basem basem.js; bash fin19.sh decm decm.js
# 4 variants (person cells)
bash fin19b.sh punchm punchm.js; bash fin19b.sh t3m t3m.js; mark variants
# 5 per difficulty (F0, holdall and smartall), 200 seeds
for t in basem decm punchm; do rm -f res-$t-dif.jsonl
  run node grid.js $t-dif $t.js 200 "holdall:easy:0:1,holdall:normal:0:1,holdall:expert:0:1,smartall:easy:0:1,smartall:normal:0:1,smartall:expert:0:1" > $L/log-$t-dif.txt 2>&1
done; mark dif
# 6 tap cells
D="tapmash8:hard:0:1,tapmash8:hard:0:2,tappress8:hard:0:1,tappress8:hard:0:2,tapmash1:hard:0:1,tappress1:hard:0:1,tapmash4:hard:0:1,tappress4:hard:0:1"
A="tapmash8:hard:3:1,tappress8:hard:3:1,tapmash1:hard:3:1,tappress1:hard:3:1,tapmash4:hard:3:1,tappress4:hard:3:1"
for t in basem decm; do rm -f res-tpm-$t-duel.jsonl res-tpm-$t-arc.jsonl
  run node grid.js tpm-$t-duel $t.js 200 "$D" > $L/log-tpm-$t-duel.txt 2>&1
  EXTRA='{"survival":true}' run node grid.js tpm-$t-arc $t.js 200 "$A" > $L/log-tpm-$t-arc.txt 2>&1
done; mark tapcells
# 7 switches off, subset: F0 five scripts and A3 holdall / smartall
rm -f res-offm-duel.jsonl res-offm-arc.jsonl
c1=""; for sc in press mash ai holdall smartall; do c1="$c1,$sc:hard:0:1"; done
run node grid.js offm-duel offm.js 200 "${c1#,}" > $L/log-offm-duel.txt 2>&1
EXTRA='{"survival":true}' run node grid.js offm-arc offm.js 200 "holdall:hard:3:1,smartall:hard:3:1" > $L/log-offm-arc.txt 2>&1
mark offm
echo "chain5 done $(date +%T)" >> $L/progress.txt
