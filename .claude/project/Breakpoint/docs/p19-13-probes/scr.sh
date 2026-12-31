#!/bin/bash
# usage: scr.sh <tag> <seeds> [shapes]   runs the Hard criteria cells on <tag>.js (game built by mkp19.js).
# shapes: fight shapes "0:1" (F0 short duel) "0:2" (F1 long duel, hpScale 2) "3:1" (F2 brawl, 3 enemies); several separated by spaces
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1913
tag=$1; seeds=$2; shapes=${3:-0:1}
job() { # name cells cfg extra
  rm -f res-$tag-$1.jsonl
  while true; do
    CFG="$3" EXTRA="$4" node ~/.claude/scripts/heavy.mjs -- node grid.js $tag-$1 $tag.js $seeds "$2" > logs/log-$tag-$1.txt 2>&1
    [ $? -ne 75 ] && break
  done
}
c() { local out=''; for sh in $shapes; do for s in "$@"; do out="$out,$s:hard:$sh"; done; done; echo ${out#,}; }
c1() { local out=''; for s in "$@"; do out="$out,$s:hard:0:1"; done; echo ${out#,}; }
SW='{"player":"kai_sway","extra":{"playerId":"kai_sway"}}'
job sw "$(c swpress swhold hold holdonly press skill)" "$SW" ''
job blk "$(c press mash skill)" '{}' ''
job holdmash "$(c hold swpress)" '{"player":"kai_sway","foeScript":"mash"}' ''
job swmash "$(c mash)" "$SW" ''
job ai-bs "$(c1 ai)" '{"foe":"kai_sway"}' '{"evenDamage":true}'
job ai-sb "$(c1 ai)" '{"player":"kai_sway","foe":"kai"}' '{"evenDamage":true}'
job ai-ss "$(c1 ai)" '{"player":"kai_sway","foe":"kai_sway"}' '{"evenDamage":true}'
echo done > $tag.done
