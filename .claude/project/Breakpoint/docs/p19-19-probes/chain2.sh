#!/bin/bash
# second chain: waits for chain 1 (progress line "cpu2 done"), then the tap probe, the seat band, the mash-hold cells and the variant screens, one heavy job at a time
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1919
L=/c/Users/GS/AppData/Local/Temp/claude/bp-p1919/logs
until grep -q "^cpu2 done" $L/progress.txt 2>/dev/null; do sleep 10; done
run() { while true; do node ~/.claude/scripts/heavy.mjs -- "$@"; [ $? -ne 75 ] && break; done; }
run node tap1919.js base.js on.js > $L/tap-on.txt 2>&1
echo "tap done $(date +%T)" >> $L/progress.txt
HOLDS=60 LAST=1 STYLES=boxer,kickboxer,wrestler run node tap1919.js base.js on.js > $L/tap-control.txt 2>&1
echo "tapcontrol done $(date +%T)" >> $L/progress.txt
./seat19.sh 200 1 base on cpu1 cpu2
for t in gbboth gbnone cont t3 punch; do ./fin19b.sh $t $t.js; done
# mash with every button held: base and on
for t in base on; do
  rm -f res-mh-$t.jsonl
  run node grid.js mh-$t $t.js 200 "mashhold:hard:0:1,mashhold:hard:0:2" > $L/log-mh-$t.txt 2>&1
  EXTRA='{"survival":true}' run node grid.js mh-$t-arc $t.js 200 "mashhold:hard:3:1" > $L/log-mh-$t-arc.txt 2>&1
done
echo "chain2 done $(date +%T)" >> $L/progress.txt
