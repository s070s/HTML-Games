#!/bin/bash
# the one lever for a Sway that is too strong with the hold: the cost per strike x1.5
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1861
while [ ! -f str2.done ]; do sleep 5; done
job() { rm -f res-$1.jsonl; while true; do CFG="$5" EXTRA="" node ~/.claude/scripts/heavy.mjs -- node grid.js $1 $2.js $3 "$4" > log-$1.txt 2>&1; [ $? -ne 75 ] && break; done; }
S='{"player":"kai_sway","extra":{"playerId":"kai_sway"}}'
for g in hold1 hold1x15; do
  job cost-$g $g 48 'press:hard:0:1,press:expert:0:1,press:normal:0:1' "$S"
  job costm-$g $g 48 'press:normal:0:1,press:hard:0:1' '{"player":"kai_sway","foeScript":"mash"}'
done
echo done > cost.done
