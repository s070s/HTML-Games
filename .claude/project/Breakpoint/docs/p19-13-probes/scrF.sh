#!/bin/bash
# usage: scrF.sh <seeds> "<shapes>" <tag> [tag ...]   the F1 (0:2) and F2 (3:1) rows at Hard: Sway-body Press / Sway-Hold / Hold / HoldOnly, Block-body Press / Mash / Skilled
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1913
seeds=$1; shapes=$2; shift 2
for tag in "$@"; do
job() { # name cells cfg extra
  rm -f res-$tag-$1.jsonl
  while true; do
    CFG="$3" EXTRA="$4" node ~/.claude/scripts/heavy.mjs -- node grid.js $tag-$1 $tag.js $seeds "$2" > logs/log-$tag-$1.txt 2>&1
    [ $? -ne 75 ] && break
  done
}
c() { local out=''; for sh in $shapes; do for s in "$@"; do out="$out,$s:hard:$sh"; done; done; echo ${out#,}; }
SW='{"player":"kai_sway","extra":{"playerId":"kai_sway"}}'
job fsw "$(c swpress swhold hold holdonly skill)" "$SW" ''
job fblk "$(c press mash skill)" '{}' ''
echo done > $tag.fdone
done
