#!/bin/bash
# review round: the CPU use again at the entry's size (10 seeds x 3 foes = 30 fights a cell, four levels) with the final model, and the CPU that charges on a knocked-down foe at the same size
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1914
until grep -q "rev6-done" logs/progress-rev3.txt 2>/dev/null; do sleep 10; done
hv() { log=$1; shift; while true; do node ~/.claude/scripts/heavy.mjs -- "$@" > $log 2>&1; [ $? -ne 75 ] && break; done; }
OUT=use-final3.jsonl hv logs/log-use-final3b.txt node use1914.js final.js all easy,normal,hard,expert 10
OUT=use-w5b.jsonl hv logs/log-use-w5bb.txt node use1914.js w5.js all easy,normal,hard,expert 10
echo "rev7-done $(date +%T)" >> logs/progress-rev3.txt
