#!/bin/bash
# after the Easy cells: the style screen at Normal (where the CPU plays delayed moves) for today's game and the decided model
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1914
until grep -q "easy-done" logs/progress-easy.txt 2>/dev/null; do sleep 10; done
hv() { log=$1; shift; while true; do node ~/.claude/scripts/heavy.mjs -- "$@" > $log 2>&1; [ $? -ne 75 ] && break; done; }
hv logs/log-pairn-base.txt node pairs.js base.js normal 20 0 1 part-pair-base-normal.json 5001
node merge.js pair-base-normal.json part-pair-base-normal.json > tables-pair-base-normal.txt
hv logs/log-pairn-final.txt node pairs.js final.js normal 20 0 1 part-pair-final-normal.json 5001
node merge.js pair-final-normal.json part-pair-final-normal.json > tables-pair-final-normal.txt
echo "queue4-done $(date +%T)" >> logs/progress-queue4.txt
