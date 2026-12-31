#!/bin/bash
# usage: seat19.sh <seeds> <from> <tag> [tag ...]  the seat band, Hard: Block mirror (KAI v KAI) and Block (seat 0) v Sway (KAI v KAIS), game file <tag>.js
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1919
seeds=$1; from=$2; shift 2
for tag in "$@"; do
  rm -f sres-$tag-$from.jsonl
  for pair in "kai kai" "kai kai_sway"; do
    set -- $pair
    while true; do A=$1 B=$2 node ~/.claude/scripts/heavy.mjs -- node sgrid19.js $tag-$from $tag.js $seeds $from >> /c/Users/GS/AppData/Local/Temp/claude/bp-p1919/logs/log-sgrid-$tag-$from.txt 2>&1; [ $? -ne 75 ] && break; done
  done
  echo "seat $tag $from done $(date +%T)" >> /c/Users/GS/AppData/Local/Temp/claude/bp-p1919/logs/progress.txt
done
