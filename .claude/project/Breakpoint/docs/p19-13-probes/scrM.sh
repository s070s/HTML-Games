#!/bin/bash
# usage: scrM.sh <seeds> <tag> [tag ...]   the pulse and metronome probes on the Sway body, Hard, F0: Pulse (re-arm the moment the stance drops) and Metro (let go for one tick every P ticks, P = 45, 60, 90), with the Hold and HoldOnly bodies
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1913
seeds=$1; shift
for tag in "$@"; do
  cells='pulse:hard:0:1,pulseonly:hard:0:1,metro45:hard:0:1,metroonly45:hard:0:1,metro60:hard:0:1,metroonly60:hard:0:1,metro90:hard:0:1,metroonly90:hard:0:1'
  rm -f res-$tag-metro.jsonl
  while true; do
    CFG='{"player":"kai_sway","extra":{"playerId":"kai_sway"}}' EXTRA='' node ~/.claude/scripts/heavy.mjs -- node grid.js $tag-metro $tag.js $seeds "$cells" > logs/log-$tag-metro.txt 2>&1
    [ $? -ne 75 ] && break
  done
  echo done > $tag.mdone
done
