#!/bin/bash
# usage: scrR.sh <tag> <seeds>   the rest of scr.sh (the Sway-body Mash and the three AI-against-AI cells), for a tag whose first jobs ran
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1913
tag=$1; seeds=$2
job() { # name cells cfg extra
  rm -f res-$tag-$1.jsonl
  while true; do
    CFG="$3" EXTRA="$4" node ~/.claude/scripts/heavy.mjs -- node grid.js $tag-$1 $tag.js $seeds "$2" > logs/log-$tag-$1.txt 2>&1
    [ $? -ne 75 ] && break
  done
}
SW='{"player":"kai_sway","extra":{"playerId":"kai_sway"}}'
job swmash "mash:hard:0:1" "$SW" ''
job ai-bs "ai:hard:0:1" '{"foe":"kai_sway"}' '{"evenDamage":true}'
job ai-sb "ai:hard:0:1" '{"player":"kai_sway","foe":"kai"}' '{"evenDamage":true}'
job ai-ss "ai:hard:0:1" '{"player":"kai_sway","foe":"kai_sway"}' '{"evenDamage":true}'
job ai-bb "ai:hard:0:1" '{"foe":"kai"}' '{"evenDamage":true}'
echo done > $tag.rdone
