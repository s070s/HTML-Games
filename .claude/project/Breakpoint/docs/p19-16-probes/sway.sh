#!/bin/bash
# usage: sway.sh <seeds> <tag> <game.js> : the Sway body (KAIS) cells at Hard F0 and Easy F0 (P19-13's scrA rows) for the Sway-Press, Sway-Hold, Hold and Skilled scripts
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1916
seeds=$1; tag=$2; game=$3
SW='{"player":"kai_sway","extra":{"playerId":"kai_sway"}}'
cells="swpress:hard:0:1,swhold:hard:0:1,hold:hard:0:1,skill:hard:0:1,swpress:easy:0:1,swhold:easy:0:1,swpress:hard:0:2"
rm -f res-$tag-sway.jsonl
while true; do
  CFG="$SW" node ~/.claude/scripts/heavy.mjs -- node grid.js $tag-sway $game $seeds "$cells" > logs/log-$tag-sway.txt 2>&1
  [ $? -ne 75 ] && break
done
echo "sway done $(date +%T)" >> logs/progress-sway-$tag.txt
