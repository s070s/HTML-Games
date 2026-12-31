#!/bin/bash
# HoldOnly against the Mash script (strings every 12 to 25 ticks), no re-arm (hold1) and re-arm (hold2)
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1861
while [ ! -f cost.done ]; do sleep 5; done
job() { rm -f res-$1.jsonl; while true; do CFG="$5" EXTRA="" node ~/.claude/scripts/heavy.mjs -- node grid.js $1 $2.js $3 "$4" > log-$1.txt 2>&1; [ $? -ne 75 ] && break; done; }
for g in hold1 hold2; do
  job honm-$g $g 24 'holdonly:easy:0:1,holdonly:normal:0:1,holdonly:hard:0:1' '{"player":"kai_sway","foeScript":"mash","extra":{"playerId":"kai_sway"}}'
done
echo done > cost2.done
