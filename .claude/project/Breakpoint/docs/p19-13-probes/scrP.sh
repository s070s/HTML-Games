#!/bin/bash
# usage: scrP.sh <seeds> <difficulties, comma list> <tag> [tag ...]   the Pulse probes (re-arm as soon as the stance drops) on the Sway body, F0
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1913
seeds=$1; diffs=$2; shift 2
for tag in "$@"; do
  cells=''
  for d in ${diffs//,/ }; do cells="$cells,pulse:$d:0:1,pulseonly:$d:0:1"; done
  rm -f res-$tag-pulse.jsonl
  while true; do
    CFG='{"player":"kai_sway","extra":{"playerId":"kai_sway"}}' EXTRA='' node ~/.claude/scripts/heavy.mjs -- node grid.js $tag-pulse $tag.js $seeds "${cells#,}" > logs/log-$tag-pulse.txt 2>&1
    [ $? -ne 75 ] && break
  done
  echo done > $tag.pdone
done
