#!/bin/bash
# the string player again: a 3-press string every 90 ticks (a combo player who pauses), and the back-to-back one (46), today and decided
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1861
while [ ! -f cost2.done ]; do sleep 5; done
hv() { while true; do node ~/.claude/scripts/heavy.mjs -- "$@" > $LOG 2>&1; [ $? -ne 75 ] && break; done; }
cells() { local s=$1; local out=''; for spec in "0:2" "3:1"; do for d in easy normal hard expert; do out="$out,$s:$d:$spec"; done; done; echo ${out#,}; }
for t in S0 S2 S3; do
  rm -f res-g90$t.jsonl res-g46$t.jsonl
  LOG=log-g90$t.txt hv node grid.js g90$t cand-$t.js 24 "$(cells string)"
done
for t in S0 S2; do LOG=log-g46$t.txt hv node grid.js g46$t cand-$t.js 24 "$(cells string46)"; done
echo done > str3.done
