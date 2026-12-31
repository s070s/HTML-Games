#!/bin/bash
# review round: the Pause, Smart-charge and Mash-hold scripts and the Normal Mash cells with the corrected limbs and the delayed damage rule; Smart again with the step-in rule; the CPU that charges only on a knocked-down foe; the Normal style screen
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1914
hv() { log=$1; shift; while true; do node ~/.claude/scripts/heavy.mjs -- "$@" > $log 2>&1; [ $? -ne 75 ] && break; done; }
node mk1914.js base.js final.js '{}' > /dev/null
node mk1914.js base.js stepin.js '{"STEPIN":1}' > /dev/null
node mk1914.js base.js w5.js '{"CDOWN":1,"CUSE":"0,1,1,1","CHARGEK":6,"TAP":14,"STEPIN":1}' > /dev/null
rm -f res-rev-duel.jsonl res-rev-arc.jsonl res-revstep-duel.jsonl
EXTRA='' hv logs/log-rev-duel.txt node grid.js rev-duel final.js 200 "pause:hard:0:1,pause:hard:0:2,smart:hard:0:1,smart:hard:0:2,mashhold:hard:0:1,mashhold:hard:0:2,mash:normal:0:1,mash:normal:0:2"
echo "rev duel done $(date +%T)" >> logs/progress-rev.txt
EXTRA='{"survival":true}' hv logs/log-rev-arc.txt node grid.js rev-arc final.js 200 "mashhold:hard:3:1,mash:normal:3:1"
echo "rev arc done $(date +%T)" >> logs/progress-rev.txt
EXTRA='' hv logs/log-revstep.txt node grid.js revstep-duel stepin.js 200 "smart:hard:0:1,smart:hard:0:2"
echo "rev stepin done $(date +%T)" >> logs/progress-rev.txt
OUT=use-w5.jsonl hv logs/log-use-w5.txt node use1914.js w5.js all normal,hard,expert 8
echo "rev use-w5 done $(date +%T)" >> logs/progress-rev.txt
hv logs/log-pairn-final2.txt node pairs.js final.js normal 20 0 1 part-pair-final2-normal.json 5001
node merge.js pair-final2-normal.json part-pair-final2-normal.json > tables-pair-final2-normal.txt
echo "rev-done $(date +%T)" >> logs/progress-rev.txt
