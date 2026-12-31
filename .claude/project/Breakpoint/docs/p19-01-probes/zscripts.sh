#!/bin/bash
# usage: zscripts.sh <tag> <game.js> <seeds> <from> <cells>   -- Press / Mash cells through heavy.mjs (retry on 75) into res-<tag>.jsonl
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1901
: > res-$1.jsonl
while true; do FROM=$4 node ~/.claude/scripts/heavy.mjs -- node grid.js $1 $2 $3 "$5" > glog-$1.txt 2>&1; [ $? -ne 75 ] && break; done
tail -1 glog-$1.txt
