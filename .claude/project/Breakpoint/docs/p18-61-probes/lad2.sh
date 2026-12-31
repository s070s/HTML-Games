#!/bin/bash
# the P14-01 group ladder row with the Survival group rule (the enemies' health x0.33 and damage x0.7 of a 1v3 brawl), today and decided
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1861
while [ ! -f redo.done ]; do sleep 5; done
hv() { while true; do node ~/.claude/scripts/heavy.mjs -- "$@" > $LOG 2>&1; [ $? -ne 75 ] && break; done; }
L='refai:easy:3:1,refai:normal:3:1,refai:hard:3:1,refai:expert:3:1'
P='press:easy:3:1,press:normal:3:1,press:hard:3:1,press:expert:3:1,mash:easy:3:1,mash:normal:3:1,mash:hard:3:1,mash:expert:3:1'
export EXTRA='{"evenDamage":true,"survival":true}'
rm -f res-lsA.jsonl res-lsB.jsonl
LOG=log-lsA.txt hv node grid.js lsA base.js 100 "$L"
LOG=log-lsB.txt hv node grid.js lsB cand-FCf.js 100 "$L"
export EXTRA='{"survival":true}'
rm -f res-lsC.jsonl res-lsD.jsonl
LOG=log-lsC.txt hv node grid.js lsC base.js 48 "$P"
LOG=log-lsD.txt hv node grid.js lsD cand-FCf.js 48 "$P"
echo done > lad2.done
