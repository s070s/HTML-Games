#!/bin/bash
# usage: vscreen.sh <seeds> <tag ...>   one heavy job per game file <tag>.js: the CPU as KAI, the Press script and Mash in the short and long duel at Hard (the cells the CPU's use of the new moves can move)
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1914
seeds=$1; shift
for tag in "$@"; do
  rm -f res-v$seeds$tag-duel.jsonl
  while true; do
    EXTRA='' node ~/.claude/scripts/heavy.mjs -- node grid.js v$seeds$tag-duel $tag.js $seeds "ai:hard:0:1,ai:hard:0:2,press:hard:0:1,press:hard:0:2,mash:hard:0:1,mash:hard:0:2" > logs/log-v$seeds$tag.txt 2>&1
    [ $? -ne 75 ] && break
  done
  echo "$tag done $(date +%T)" >> logs/progress-vscreen.txt
done
echo vscreen-done >> logs/progress-vscreen.txt
