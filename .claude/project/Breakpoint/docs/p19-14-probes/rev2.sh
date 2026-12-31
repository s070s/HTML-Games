#!/bin/bash
# the Pause script against single-factor variants of the kickboxer's Rhythm Kick: height High (pa), plain timing (pb), both plus the plain damage (pc)
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1914
until grep -q "rev-done" logs/progress-rev.txt 2>/dev/null; do sleep 10; done
hv() { log=$1; shift; while true; do node ~/.claude/scripts/heavy.mjs -- "$@" > $log 2>&1; [ $? -ne 75 ] && break; done; }
for v in pa pb pc; do
  rm -f res-rv$v-duel.jsonl
  EXTRA='' hv logs/log-rv$v.txt node grid.js rv$v-duel $v.js 200 "pause:hard:0:1,pause:hard:0:2"
  echo "$v done $(date +%T)" >> logs/progress-rev2.txt
done
echo rev2-done >> logs/progress-rev2.txt
