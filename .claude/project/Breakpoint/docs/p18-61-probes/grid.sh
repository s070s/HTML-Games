#!/bin/bash
# usage: grid.sh <tag> <game.js> <seeds> [prelude]  ; runs the 16 cells (press/mash x 4 difficulties x 1v1 / 1v3) one by one through heavy.mjs
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1861
tag=$1; game=$2; seeds=$3; export PRELUDE=$4
for cell in "press easy 0" "press normal 0" "press hard 0" "press expert 0" "mash easy 0" "mash normal 0" "mash hard 0" "mash expert 0" "press easy 3" "press normal 3" "press hard 3" "press expert 3" "mash easy 3" "mash normal 3" "mash hard 3" "mash expert 3"; do
  set -- $cell
  while true; do
    node ~/.claude/scripts/heavy.mjs -- node cell.js $game $1 $2 $3 $seeds 1 out-$tag-$1-$2-$3.json > log-$tag-$1-$2-$3.txt 2>&1
    [ $? -ne 75 ] && break
  done
  grep '^{' log-$tag-$1-$2-$3.txt >> res-$tag.jsonl
done
echo DONE >> res-$tag.jsonl
