#!/bin/bash
# usage: fin19.sh <tag> <game.js>   200 seeds, Hard: duel cells F0 (0:1) and F1 (0:2) and the Arcade proxy A3 (3 enemies, survival rule) for the scripts press, mash, ai (KAI played by the CPU), holdall, smartall
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1919
tag=$1; game=$2
cells1=""
for sc in press mash ai holdall smartall; do cells1="$cells1,$sc:hard:0:1,$sc:hard:0:2"; done
cells1=${cells1#,}
cells2="press:hard:3:1,mash:hard:3:1,ai:hard:3:1,holdall:hard:3:1,smartall:hard:3:1"
rm -f res-$tag-duel.jsonl res-$tag-arc.jsonl
while true; do node ~/.claude/scripts/heavy.mjs -- node grid.js $tag-duel $game 200 "$cells1" > /c/Users/GS/AppData/Local/Temp/claude/bp-p1919/logs/log-$tag-duel.txt 2>&1; [ $? -ne 75 ] && break; done
while true; do EXTRA='{"survival":true}' node ~/.claude/scripts/heavy.mjs -- node grid.js $tag-arc $game 200 "$cells2" > /c/Users/GS/AppData/Local/Temp/claude/bp-p1919/logs/log-$tag-arc.txt 2>&1; [ $? -ne 75 ] && break; done
echo "$tag done $(date +%T)" >> /c/Users/GS/AppData/Local/Temp/claude/bp-p1919/logs/progress.txt
