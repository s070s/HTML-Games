#!/bin/bash
# usage: run1.sh <tag> <difficulty> <seeds> <seedFrom> [gameFile]  -> ONE heavy worker, out-<tag>-<diff>.json
cd /tmp/claude/bp1710c
tag=$1; diff=$2; seeds=$3; from=$4; game=${5:-${GAME:-game.js}}
while true; do
  node ~/.claude/scripts/heavy.mjs -- node pairs.js $game $diff $seeds 0 1 part-$tag-$diff-0.json $from > log-$tag-$diff-0.txt 2>&1
  [ $? -ne 75 ] && break
done
node merge.js out-$tag-$diff.json part-$tag-$diff-0.json
