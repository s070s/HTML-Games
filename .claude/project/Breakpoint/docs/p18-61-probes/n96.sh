#!/bin/bash
# the one cell that decides the surcharge: F2 Expert (and Hard) dps at 96 seeds, cancel x1.3 against x1.45 and x1.6
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1861
while [ ! -f str4.done ]; do sleep 5; done
hv() { while true; do node ~/.claude/scripts/heavy.mjs -- "$@" > $LOG 2>&1; [ $? -ne 75 ] && break; done; }
C='press:hard:3:1,mash:hard:3:1,press:expert:3:1,mash:expert:3:1'
for t in W1 W3; do rm -f res-n96$t.jsonl; LOG=log-n96$t.txt hv node grid.js n96$t cand-$t.js 96 "$C"; done
rm -f res-n96FC.jsonl; LOG=log-n96FC.txt hv node grid.js n96FC cand-FCf.js 96 "$C"
echo done > n96.done
