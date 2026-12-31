#!/bin/bash
# the cancel surcharge by step (second, third, fourth and later step), CPU not charged
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1861
hv() { while true; do node ~/.claude/scripts/heavy.mjs -- "$@" > $LOG 2>&1; [ $? -ne 75 ] && break; done; }
C=''
for spec in "0:2" "3:1"; do for s in press mash string; do for d in easy normal hard expert; do C="$C,$s:$d:$spec"; done; done; done
C=${C#,}
mk() { # tag ramp
  node -e "const fs=require('fs');const F=JSON.parse(fs.readFileSync('in-FC.json','utf8'));F.chainRamp=[$2];F.chainK=1.6;fs.writeFileSync('in-$1.json',JSON.stringify(F))"
  node mkcand.js base.js cand-$1.js "$(cat in-$1.json)" > /dev/null
  rm -f res-$1.jsonl; LOG=log-$1.txt hv node grid.js $1 cand-$1.js 24 "$C"
}
mk R1 1.3,1.6,2.0
mk R2 1.2,1.5,2.4
N='press:hard:3:1,mash:hard:3:1,press:expert:3:1,mash:expert:3:1'
for t in R1 R2; do rm -f res-n96$t.jsonl; LOG=log-n96$t.txt hv node grid.js n96$t cand-$t.js 96 "$N"; done
echo done > str5.done
