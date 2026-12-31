#!/bin/bash
# the cancel surcharge narrowed to later steps: both targets (24 cells) and the string player (8 cells)
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1861
while [ ! -f lad2.done ]; do sleep 5; done
hv() { while true; do node ~/.claude/scripts/heavy.mjs -- "$@" > $LOG 2>&1; [ $? -ne 75 ] && break; done; }
C=''
for spec in "0:2" "3:1" "0:1"; do for s in press mash; do for d in easy normal hard expert; do C="$C,$s:$d:$spec"; done; done; done
for spec in "0:2" "3:1"; do for d in easy normal hard expert; do C="$C,string:$d:$spec"; done; done
C=${C#,}
mk() { # tag chainMin chainK
  node -e "const fs=require('fs');const F=JSON.parse(fs.readFileSync('in-FC.json','utf8'));F.chainMin=$2;F.chainK=$3;fs.writeFileSync('in-$1.json',JSON.stringify(F))"
  node mkcand.js base.js cand-$1.js "$(cat in-$1.json)" > /dev/null
  rm -f res-$1.jsonl; LOG=log-$1.txt hv node grid.js $1 cand-$1.js 24 "$C"
}
mk T2a 2 1.6
mk T2b 2 2.2
mk T1b 1 2.0
echo done > str2.done
