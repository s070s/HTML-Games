#!/bin/bash
# a quicker refill after a pause (what a combo player has and a masher does not), cancel x1.6 kept
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1861
while [ ! -f str5.done ]; do sleep 5; done
hv() { while true; do node ~/.claude/scripts/heavy.mjs -- "$@" > $LOG 2>&1; [ $? -ne 75 ] && break; done; }
C=''
for spec in "0:2" "3:1"; do for s in press mash string; do for d in easy normal hard expert; do C="$C,$s:$d:$spec"; done; done; done
C=${C#,}
mk() { # tag price regen
  node -e "const fs=require('fs');const F=JSON.parse(fs.readFileSync('in-FC.json','utf8'));F.k=[$2,$2,$2];F.kThrow=$2;F.regenK=$3;fs.writeFileSync('in-$1.json',JSON.stringify(F))"
  node mkcand.js base.js cand-$1.js "$(cat in-$1.json)" > /dev/null
  rm -f res-$1.jsonl; LOG=log-$1.txt hv node grid.js $1 cand-$1.js 24 "$C"
}
mk Q1 1.25 1.6
mk Q2 1.2 1.5
echo done > str6.done
