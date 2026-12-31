#!/bin/bash
# the fair reference: the new stamina with today's Sway rules (cand-FH.js, no hold patch)
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1861
while [ ! -f big.done ]; do sleep 5; done
job() { rm -f res-$1.jsonl; while true; do CFG="$5" EXTRA="$6" node ~/.claude/scripts/heavy.mjs -- node grid.js $1 $2.js $3 "$4" > log-$1.txt 2>&1; [ $? -ne 75 ] && break; done; }
D='easy normal hard expert'
c() { local s=$1 en=$2; local out=''; for d in $D; do out="$out,$s:$d:$en"; done; echo ${out#,}; }
S='{"player":"kai_sway","extra":{"playerId":"kai_sway"}}'
g=cand-FH
job r3-$g-swp $g 48 "$(c swpress 0:1)" "$S" ''
job r3-$g-blk $g 48 "$(c press 0:1)" '{}' ''
job r3-$g-abA $g 50 "$(c ai 0:1)" '{"foe":"kai_sway"}' '{"evenDamage":true}'
job r3-$g-abB $g 50 "$(c ai 0:1)" '{"player":"kai_sway","foe":"kai"}' '{"evenDamage":true}'
echo done > big2.done
