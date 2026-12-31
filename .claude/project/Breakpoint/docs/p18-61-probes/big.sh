#!/bin/bash
# round 3 of the review: the tap repricing separated from the hold, Block against Sway AI against AI, the levers; one heavy job at a time
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1861
job() { # tag game seeds cells cfg extra
  rm -f res-$1.jsonl
  while true; do
    CFG="$5" EXTRA="$6" node ~/.claude/scripts/heavy.mjs -- node grid.js $1 $2.js $3 "$4" > log-$1.txt 2>&1
    [ $? -ne 75 ] && break
  done
}
D='easy normal hard expert'
c() { local s=$1 en=$2; local out=''; for d in $D; do out="$out,$s:$d:$en"; done; echo ${out#,}; }
S='{"player":"kai_sway","extra":{"playerId":"kai_sway"}}'
for g in base hold0 hold1 hold1r0 hold1p5 hold1c15; do
  job r3-$g-swp $g 48 "$(c swpress 0:1)" "$S" ''
  job r3-$g-blk $g 48 "$(c press 0:1)" '{}' ''
  job r3-$g-abA $g 50 "$(c ai 0:1)" '{"foe":"kai_sway"}' '{"evenDamage":true}'
  job r3-$g-abB $g 50 "$(c ai 0:1)" '{"player":"kai_sway","foe":"kai"}' '{"evenDamage":true}'
done
# the permanent hold and the hold-only script, no re-arm and re-arm, and the Mash foe starting on a different tick each seed
for g in hold1 hold2; do
  job r3-$g-cpu1 $g 24 "$(c hold 0:1)" "$S" ''
  job r3-$g-only $g 24 "$(c holdonly 0:1)" "$S" ''
  job r3-$g-onlym $g 24 'holdonly:easy:0:1,holdonly:normal:0:1,holdonly:hard:0:1' '{"player":"kai_sway","foeScript":"mash","extra":{"playerId":"kai_sway"}}' ''
  job r3-$g-swpm $g 24 'swpress:easy:0:1,swpress:normal:0:1,swpress:hard:0:1' '{"player":"kai_sway","foeScript":"mash","extra":{"playerId":"kai_sway"}}' ''
done
echo done > big.done
