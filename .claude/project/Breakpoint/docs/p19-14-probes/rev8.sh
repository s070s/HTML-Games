#!/bin/bash
# review round: the checks that do not depend on the CPU runs, again on the final model: a tap stays a tap (tap1914), twin runs identical, the timelines (unit1914)
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1914
until grep -q "rev7-done" logs/progress-rev3.txt 2>/dev/null; do sleep 10; done
hv() { log=$1; shift; while true; do node ~/.claude/scripts/heavy.mjs -- "$@" > $log 2>&1; [ $? -ne 75 ] && break; done; }
hv logs/log-tap3.txt node tap1914.js base.js final.js
HOLDS=60 hv logs/log-tap3-60.txt node tap1914.js base.js final.js
rm -f res-twinA-duel.jsonl res-twinB-duel.jsonl
EXTRA='' hv logs/log-twinA.txt node grid.js twinA-duel final.js 4 "ai:hard:0:1,chg2:hard:0:1,pause:hard:0:1"
EXTRA='' hv logs/log-twinB.txt node grid.js twinB-duel final.js 4 "ai:hard:0:1,chg2:hard:0:1,pause:hard:0:1"
for c in cases2 cases3 cases4 cases5; do hv logs/log-unit3-$c.txt node unit1914.js final.js $c.json; done
echo "rev8-done $(date +%T)" >> logs/progress-rev3.txt
