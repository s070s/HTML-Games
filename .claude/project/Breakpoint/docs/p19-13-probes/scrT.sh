#!/bin/bash
# usage: scrA.sh <seeds> <shapes> <tag> [tag ...]   the cells a change to the held Sway can move, with the Block-body and CPU-only cells left out (a Block fighter and a CPU never prepare a Sway: those rows equal base, checked once on A24)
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
job sw "$(c swpress swhold hold holdonly skill)" "$SW" ''
job holdmash "$(c hold swpress)" '{"player":"kai_sway","foeScript":"mash"}' ''
job swmash "$(c mash)" "$SW" ''
echo done > $tag.adone
done
echo all-done > chainT-$1-$2.done
