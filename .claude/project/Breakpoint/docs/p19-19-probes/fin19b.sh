#!/bin/bash
# usage: fin19b.sh <tag> <game.js>   the variant screen: 200 seeds, Hard, the two charging person scripts only (holdall, smartall) in F0, F1 and A3
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1919
tag=$1; game=$2
cells1="holdall:hard:0:1,holdall:hard:0:2,smartall:hard:0:1,smartall:hard:0:2"
cells2="holdall:hard:3:1,smartall:hard:3:1"
rm -f res-$tag-duel.jsonl res-$tag-arc.jsonl
while true; do node ~/.claude/scripts/heavy.mjs -- node grid.js $tag-duel $game 200 "$cells1" > /c/Users/GS/AppData/Local/Temp/claude/bp-p1919/logs/log-$tag-duel.txt 2>&1; [ $? -ne 75 ] && break; done
while true; do EXTRA='{"survival":true}' node ~/.claude/scripts/heavy.mjs -- node grid.js $tag-arc $game 200 "$cells2" > /c/Users/GS/AppData/Local/Temp/claude/bp-p1919/logs/log-$tag-arc.txt 2>&1; [ $? -ne 75 ] && break; done
echo "$tag done $(date +%T)" >> /c/Users/GS/AppData/Local/Temp/claude/bp-p1919/logs/progress.txt
