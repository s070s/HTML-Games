#!/bin/bash
# usage: scrS.sh <seeds> <from> <tag> [tag ...]   the seat band on other seeds (P19-01 used 6001 to 6200): AI against AI at Hard, evenDamage: Block mirror, Block vs Sway both seats, Sway mirror
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1913
seeds=$1; from=$2; shift 2
for tag in "$@"; do
job() { # name cells cfg extra
  rm -f res-$tag-$1.jsonl
  while true; do
    FROM=$from CFG="$3" EXTRA="$4" node ~/.claude/scripts/heavy.mjs -- node grid.js $tag-$1 $tag.js $seeds "$2" > logs/log-$tag-$1.txt 2>&1
    [ $? -ne 75 ] && break
  done
}
job s$from-ai-bb "ai:hard:0:1" '{"foe":"kai"}' '{"evenDamage":true}'
job s$from-ai-bs "ai:hard:0:1" '{"foe":"kai_sway"}' '{"evenDamage":true}'
job s$from-ai-sb "ai:hard:0:1" '{"player":"kai_sway","foe":"kai"}' '{"evenDamage":true}'
job s$from-ai-ss "ai:hard:0:1" '{"player":"kai_sway","foe":"kai_sway"}' '{"evenDamage":true}'
echo done > $tag.s$from.done
done
