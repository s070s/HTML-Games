#!/bin/bash
# Sway-Press (the Press script on a Sway body: its guard windows are a tap and then a hold) against Block-Press, the CPU and Mash, on today's game and on both hold rules
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1861
while [ ! -f after.done ]; do sleep 5; done
job() { # tag game seeds cells cfg extra   (game without .js)
  rm -f res-$1.jsonl
  while true; do
    CFG="$5" EXTRA="$6" node ~/.claude/scripts/heavy.mjs -- node grid.js $1 $2.js $3 "$4" > log-$1.txt 2>&1
    [ $? -ne 75 ] && break
  done
}
S='{"player":"kai_sway","extra":{"playerId":"kai_sway"}}'
D='easy normal hard expert'
c() { local s=$1 en=$2; local out=''; for d in $D; do out="$out,$s:$d:$en"; done; echo ${out#,}; }
for g in base hold1 hold2; do
  job sw-$g-cpu $g 24 "$(c press 0:1),$(c press 3:1)" "$S" ''
  job sw-$g-mash $g 24 "$(c press 0:1)" '{"player":"kai_sway","foeScript":"mash"}' ''
  job sw-$g-vsA $g 40 "$(c press 0:1)" '{"foe":"kai_sway","foeScript":"press"}' '{"evenDamage":true}'
  job sw-$g-vsB $g 40 "$(c press 0:1)" '{"player":"kai_sway","foe":"kai","foeScript":"press"}' '{"evenDamage":true}'
done
echo done > sw.done
