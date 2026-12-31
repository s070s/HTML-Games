#!/bin/bash
# review round, item 5: the Smart-charge script again on the final model (the first run was before the Rhythm Kick became High)
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1914
until grep -q "rev5-done" logs/progress-rev3.txt 2>/dev/null; do sleep 10; done
hv() { log=$1; shift; while true; do node ~/.claude/scripts/heavy.mjs -- "$@" > $log 2>&1; [ $? -ne 75 ] && break; done; }
rm -f res-rev6-duel.jsonl res-rev6-arc.jsonl
EXTRA='' hv logs/log-rev6-duel.txt node grid.js rev6-duel final.js 200 "smart:hard:0:1,smart:hard:0:2"
EXTRA='{"survival":true}' hv logs/log-rev6-arc.txt node grid.js rev6-arc final.js 200 "smart:hard:3:1"
echo "rev6-done $(date +%T)" >> logs/progress-rev3.txt
