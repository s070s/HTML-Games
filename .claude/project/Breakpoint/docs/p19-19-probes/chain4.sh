#!/bin/bash
# tap cells: the Mash and Press scripts with every press held for 1, 4 and 8 ticks, 200 seeds, Hard, F0 / F1 / A3, on the unpatched game and on the decided rule; waits for chain 3
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1919
L=/c/Users/GS/AppData/Local/Temp/claude/bp-p1919/logs
until grep -q "^chain3 done" $L/progress.txt 2>/dev/null; do sleep 10; done
run() { while true; do node ~/.claude/scripts/heavy.mjs -- "$@"; [ $? -ne 75 ] && break; done; }
D="tapmash8:hard:0:1,tapmash8:hard:0:2,tappress8:hard:0:1,tappress8:hard:0:2,tapmash1:hard:0:1,tappress1:hard:0:1,tapmash4:hard:0:1,tappress4:hard:0:1"
A="tapmash8:hard:3:1,tappress8:hard:3:1,tapmash1:hard:3:1,tappress1:hard:3:1,tapmash4:hard:3:1,tappress4:hard:3:1"
for t in base on; do
  rm -f res-tp-$t-duel.jsonl res-tp-$t-arc.jsonl
  run node grid.js tp-$t-duel $t.js 200 "$D" > $L/log-tp-$t-duel.txt 2>&1
  EXTRA='{"survival":true}' run node grid.js tp-$t-arc $t.js 200 "$A" > $L/log-tp-$t-arc.txt 2>&1
  echo "tp-$t done $(date +%T)" >> $L/progress.txt
done
# the boundary of the tap check: every press held 9 to 14 ticks (the check must start to charge)
HOLDS=9,10,11,12,13,14 run node tap1919.js base.js on.js > $L/tap-boundary.txt 2>&1
echo "chain4 done $(date +%T)" >> $L/progress.txt
