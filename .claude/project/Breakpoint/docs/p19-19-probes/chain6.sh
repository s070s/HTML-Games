#!/bin/bash
# after chain5: the tap check per hold with the quickest body and with KAI's, the Mash script that holds every button, the scripted timelines on the decided build
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1919
L=/c/Users/GS/AppData/Local/Temp/claude/bp-p1919/logs
until grep -q "^chain5 done" $L/progress.txt 2>/dev/null; do sleep 15; done
run() { while true; do node ~/.claude/scripts/heavy.mjs -- "$@"; [ $? -ne 75 ] && break; done; }
mark() { echo "$1 done $(date +%T)" >> $L/progress.txt; }
SPEED=10 HOLDS=1,2,3,4,5,6,7,8,9,10,11,12,13,14 run node tap1919b.js basem.js decm.js > $L/tapb-speed10.txt 2>&1; mark tapb-speed10
HOLDS=8,9,10,11,12,13,14 run node tap1919b.js basem.js decm.js > $L/tapb-kai.txt 2>&1; mark tapb-kai
HOLDS=1,2,3,4,5,6,7,8 run node tap1919b.js basem.js singm.js > $L/tapb-single.txt 2>&1; mark tapb-single
for t in basem decm; do rm -f res-mhm-$t.jsonl res-mhm-$t-arc.jsonl
  run node grid.js mhm-$t $t.js 200 "mashhold:hard:0:1,mashhold:hard:0:2" > $L/log-mhm-$t.txt 2>&1
  EXTRA='{"survival":true}' run node grid.js mhm-$t-arc $t.js 200 "mashhold:hard:3:1" > $L/log-mhm-$t-arc.txt 2>&1
done; mark mashhold
for c in cases1 cases2; do run node unit1914.js decm.js $c.json > $L/unit-$c-decm.txt 2>&1; done; mark units
echo "chain6 done $(date +%T)" >> $L/progress.txt
