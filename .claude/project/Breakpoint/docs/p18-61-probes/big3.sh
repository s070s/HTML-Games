#!/bin/bash
# the Sway-Hold script (a hold that really reaches the prepared hold) against the CPU duel: tap repriced only, with the hold, with the cost x1.5, and the old tap on the new stamina
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1861
job() { rm -f res-$1.jsonl; while true; do CFG="$5" EXTRA="$6" node ~/.claude/scripts/heavy.mjs -- node grid.js $1 $2.js $3 "$4" > log-$1.txt 2>&1; [ $? -ne 75 ] && break; done; }
D='easy normal hard expert'
c() { local s=$1 en=$2; local out=''; for d in $D; do out="$out,$s:$d:$en"; done; echo ${out#,}; }
S='{"player":"kai_sway","extra":{"playerId":"kai_sway"}}'
for g in cand-FH hold0 hold1 hold1c15 hold1r0; do
  job r3-$g-swh $g 48 "$(c swhold 0:1)" "$S" ''
done
echo done > big3.done
