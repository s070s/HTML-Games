#!/bin/bash
# the three Easy cells of the finals, rerun with the Easy CPU told not to pause (f.noPause): res-final-easy.jsonl overrides the same cells of res-final-duel / res-final-arc in tab1914.js
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1914
until grep -q "queue3-done" logs/progress-queue3.txt 2>/dev/null; do sleep 10; done
rm -f res-final-easy.jsonl
while true; do
  EXTRA='' node ~/.claude/scripts/heavy.mjs -- node grid.js final-easy final.js 200 "mash:easy:0:1,mash:easy:0:2" > logs/log-final-easy1.txt 2>&1
  [ $? -ne 75 ] && break
done
while true; do
  EXTRA='{"survival":true}' node ~/.claude/scripts/heavy.mjs -- node grid.js final-easy final.js 200 "mash:easy:3:1" > logs/log-final-easy2.txt 2>&1
  [ $? -ne 75 ] && break
done
echo "easy-done $(date +%T)" >> logs/progress-easy.txt
