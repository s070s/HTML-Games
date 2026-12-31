#!/bin/bash
# the held-Sway probes, one heavy job at a time. usage: holdrun.sh <mode 1|2>   (hold<mode>.js must exist)
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1861
m=$1; game=hold$m.js
job() { # tag seeds cells cfg extra
  rm -f res-$1.jsonl
  while true; do
    CFG="$4" EXTRA="$5" node ~/.claude/scripts/heavy.mjs -- node grid.js $1 $game $2 "$3" > log-$1.txt 2>&1
    [ $? -ne 75 ] && break
  done
}
S='{"player":"kai_sway","extra":{"playerId":"kai_sway"}}'
D='easy normal hard expert'
c() { local s=$1 en=$2; local out=''; for d in $D; do out="$out,$s:$d:$en"; done; echo ${out#,}; }
job h${m}cpu1 24 "$(c hold 0:1)" "$S" ''
job h${m}cpu3 24 "$(c hold 3:1)" "$S" ''
job h${m}only 24 "$(c holdonly 0:1)" "$S" ''
job h${m}mash 24 "$(c hold 0:1)" '{"player":"kai_sway","foeScript":"mash"}' ''
job c${m}cpu 24 "$(c press 0:1),$(c press 3:1)" '{}' ''
job c${m}mash 24 "$(c press 0:1)" '{"foeScript":"mash"}' ''
# Block-Press against Sway-hold, even damage, both seats
job h${m}vsA 40 "$(c press 0:1)" '{"foe":"kai_sway","foeScript":"hold"}' '{"evenDamage":true}'
job h${m}vsB 40 "$(c hold 0:1)" '{"player":"kai_sway","foe":"kai","foeScript":"press"}' '{"evenDamage":true}'
echo done > h${m}.done
