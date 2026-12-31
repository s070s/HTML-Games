#!/bin/bash
# usage: scr2.sh <tag> <seeds>   Easy and Normal rows of the same scripts (F0 only): where holding Defend slips almost everything today
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1913
tag=$1; seeds=$2
job() { # name cells cfg extra
  rm -f res-$tag-$1.jsonl
  while true; do
    CFG="$3" EXTRA="$4" node ~/.claude/scripts/heavy.mjs -- node grid.js $tag-$1 $tag.js $seeds "$2" > logs/log-$tag-$1.txt 2>&1
    [ $? -ne 75 ] && break
  done
}
cl() { local out=''; for d in easy normal; do for s in "$@"; do out="$out,$s:$d:0:1"; done; done; echo ${out#,}; }
SW='{"player":"kai_sway","extra":{"playerId":"kai_sway"}}'
job losw "$(cl swpress swhold hold holdonly)" "$SW" ''
job lobl "$(cl press mash)" '{}' ''
echo done > $tag.lodone
