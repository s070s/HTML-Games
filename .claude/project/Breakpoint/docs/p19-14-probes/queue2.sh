#!/bin/bash
# waits for queue1 (finals and seat band of today's game), then runs the decided candidate: finals, seat band, the CPU's use per style, and the coarse style-pair screen of both builds at Hard
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1914
until [ -f logs/progress-queue1.txt ]; do sleep 5; done
hv() { log=$1; shift; while true; do node ~/.claude/scripts/heavy.mjs -- "$@" > $log 2>&1; [ $? -ne 75 ] && break; done; }
./fin14.sh final final.js
echo "fin done $(date +%T)" >> logs/progress-queue2.txt
./seat14.sh final
echo "seat done $(date +%T)" >> logs/progress-queue2.txt
OUT=use-final.jsonl hv logs/log-use-final.txt node use1914.js final.js all easy,normal,hard,expert 10
echo "use done $(date +%T)" >> logs/progress-queue2.txt
hv logs/log-pair-base.txt node pairs.js base.js hard 20 0 1 part-pair-base-hard.json 5001
node merge.js pair-base-hard.json part-pair-base-hard.json > tables-pair-base-hard.txt
echo "pair base done $(date +%T)" >> logs/progress-queue2.txt
hv logs/log-pair-final.txt node pairs.js final.js hard 20 0 1 part-pair-final-hard.json 5001
node merge.js pair-final-hard.json part-pair-final-hard.json > tables-pair-final-hard.txt
echo "queue2-done $(date +%T)" >> logs/progress-queue2.txt
