#!/bin/bash
# usage: scrSeat.sh <seeds> <from> <tag> [tag ...]   the seat band through SimRunner.run (P19-01's method): Block mirror, Block (seat 0) vs Sway, Sway (seat 0) vs Block, Sway mirror, Hard
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1914
seeds=$1; from=$2; shift 2
for tag in "$@"; do
  rm -f sres-$tag-$from.jsonl
  for pair in "kai kai" "kai kai_sway" "kai_sway kai" "kai_sway kai_sway"; do
    set -- $pair
    while true; do
      A=$1 B=$2 node ~/.claude/scripts/heavy.mjs -- node sgrid.js $tag-$from $tag.js $seeds $from >> logs/log-sgrid-$tag-$from.txt 2>&1
      [ $? -ne 75 ] && break
    done
  done
  echo done > $tag.seat$from.done
done
