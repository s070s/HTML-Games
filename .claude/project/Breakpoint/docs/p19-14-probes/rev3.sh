#!/bin/bash
# review round, final model (Rhythm Kick high): the Table 1 to 3 cells again (fin14.sh), Mash-hold, the CPU use, the CPU that charges on a knocked-down foe, the Normal style screen
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1914
until grep -q "rev2-done" logs/progress-rev2.txt 2>/dev/null; do sleep 10; done
hv() { log=$1; shift; while true; do node ~/.claude/scripts/heavy.mjs -- "$@" > $log 2>&1; [ $? -ne 75 ] && break; done; }
node mk1914.js base.js final.js '{}' > /dev/null
node mk1914.js base.js stepin.js '{"STEPIN":1}' > /dev/null
node mk1914.js base.js w5.js '{"CDOWN":1,"CUSE":"0,1,1,1","CHARGEK":6,"TAP":14,"STEPIN":1}' > /dev/null
./fin14.sh fin3 final.js
echo "fin3 done $(date +%T)" >> logs/progress-rev3.txt
rm -f res-rev3-duel.jsonl res-rev3-arc.jsonl
EXTRA='' hv logs/log-rev3-duel.txt node grid.js rev3-duel final.js 200 "mashhold:hard:0:1,mashhold:hard:0:2"
EXTRA='{"survival":true}' hv logs/log-rev3-arc.txt node grid.js rev3-arc final.js 200 "mashhold:hard:3:1"
echo "rev3 mashhold done $(date +%T)" >> logs/progress-rev3.txt
OUT=use-final3.jsonl hv logs/log-use-final3.txt node use1914.js final.js all normal,hard,expert 8
OUT=use-w5b.jsonl hv logs/log-use-w5b.txt node use1914.js w5.js all normal,hard,expert 8
echo "rev3 use done $(date +%T)" >> logs/progress-rev3.txt
hv logs/log-pairn-final3.txt node pairs.js final.js normal 20 0 1 part-pair-final3-normal.json 5001
node merge.js pair-final3-normal.json part-pair-final3-normal.json > tables-pair-final3-normal.txt
echo "rev3-done $(date +%T)" >> logs/progress-rev3.txt
