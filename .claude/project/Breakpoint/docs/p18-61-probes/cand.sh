#!/bin/bash
# usage: cand.sh <tag> <params file or json> [seeds=24] [prelude] [cells]  : build the candidate script and run the grid on it as ONE heavy job
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1861
tag=$1; params=$2; seeds=${3:-24}; export PRELUDE=$4; cells=$5
if [ -f "$params" ]; then params=$(cat "$params"); fi
echo "$params" > params-$tag.json
node mkcand.js base.js cand-$tag.js "$params" > mk-$tag.txt 2>&1 || { cat mk-$tag.txt; exit 1; }
rm -f res-$tag.jsonl
while true; do
  node ~/.claude/scripts/heavy.mjs -- node grid.js $tag cand-$tag.js $seeds $cells > log-$tag.txt 2>&1
  [ $? -ne 75 ] && break
done
node show.js $tag > show-$tag.txt
echo DONE-$tag >> show-$tag.txt
