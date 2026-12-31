#!/bin/bash
# review round: the Hard style screen again with the final model
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1914
until grep -q "rev8-done" logs/progress-rev3.txt 2>/dev/null; do sleep 10; done
hv() { log=$1; shift; while true; do node ~/.claude/scripts/heavy.mjs -- "$@" > $log 2>&1; [ $? -ne 75 ] && break; done; }
hv logs/log-pairh-final3.txt node pairs.js final.js hard 20 0 1 part-pair-final3-hard.json 5001
node merge.js pair-final3-hard.json part-pair-final3-hard.json > tables-pair-final3-hard.txt
echo "rev9-done $(date +%T)" >> logs/progress-rev3.txt
