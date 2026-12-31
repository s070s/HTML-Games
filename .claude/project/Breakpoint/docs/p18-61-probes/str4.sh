#!/bin/bash
# a lighter cancel surcharge: both targets (24 cells) and the combo player who pauses (8 cells), CPU not charged
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1861
hv() { while true; do node ~/.claude/scripts/heavy.mjs -- "$@" > $LOG 2>&1; [ $? -ne 75 ] && break; done; }
C=''
for spec in "0:2" "3:1"; do for s in press mash string; do for d in easy normal hard expert; do C="$C,$s:$d:$spec"; done; done; done
C=${C#,}
mk() { # tag price chain
  node -e "const fs=require('fs');const F=JSON.parse(fs.readFileSync('in-FC.json','utf8'));F.k=[$2,$2,$2];F.kThrow=$2;F.chainK=$3;fs.writeFileSync('in-$1.json',JSON.stringify(F))"
  node mkcand.js base.js cand-$1.js "$(cat in-$1.json)" > /dev/null
  rm -f res-$1.jsonl; LOG=log-$1.txt hv node grid.js $1 cand-$1.js 24 "$C"
}
mk W1 1.15 1.3
mk W2 1.25 1.3
mk W3 1.15 1.45
echo done > str4.done
