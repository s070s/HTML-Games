#!/bin/bash
# usage: fin14.sh <tag> <game.js>   the 200-seed finals as two heavy jobs: job 1 = the 1v1 cells (F0 and F1 at Hard for Mash, Press, the CPU, Charge 2 and Pause; Mash at Easy and Normal), job 2 = the Arcade proxy cells (Hard: Mash, Press, CPU; Mash at Easy and Normal)
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1914
tag=$1; game=$2
cells1=""
for sc in mash press ai chg2 pause; do cells1="$cells1,$sc:hard:0:1,$sc:hard:0:2"; done
cells1="$cells1,mash:easy:0:1,mash:easy:0:2,mash:normal:0:1,mash:normal:0:2"
cells1=${cells1#,}
cells2="mash:hard:3:1,press:hard:3:1,ai:hard:3:1,mash:easy:3:1,mash:normal:3:1"
rm -f res-$tag-duel.jsonl res-$tag-arc.jsonl
while true; do
  EXTRA='' node ~/.claude/scripts/heavy.mjs -- node grid.js $tag-duel $game 200 "$cells1" > logs/log-$tag-duel.txt 2>&1
  [ $? -ne 75 ] && break
done
echo "duel done $(date +%T)" >> logs/progress-fin-$tag.txt
while true; do
  EXTRA='{"survival":true}' node ~/.claude/scripts/heavy.mjs -- node grid.js $tag-arc $game 200 "$cells2" > logs/log-$tag-arc.txt 2>&1
  [ $? -ne 75 ] && break
done
echo "arc done $(date +%T)" >> logs/progress-fin-$tag.txt
echo fin-done >> logs/progress-fin-$tag.txt
