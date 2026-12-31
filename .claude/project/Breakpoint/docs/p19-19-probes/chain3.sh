#!/bin/bash
# reduced chain (one heavy job at a time): waits for the running "off" arc job, then the decided rule, the two stress CPUs, the tap probe, the seat band and the variant screens
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1919
L=/c/Users/GS/AppData/Local/Temp/claude/bp-p1919/logs
until grep -q DONE res-off-arc.jsonl 2>/dev/null; do sleep 10; done
echo "off done $(date +%T)" >> $L/progress.txt
run() { while true; do node ~/.claude/scripts/heavy.mjs -- "$@"; [ $? -ne 75 ] && break; done; }
cellsrun() { # tag game duelcells arccells
  rm -f res-$1-duel.jsonl res-$1-arc.jsonl
  run node grid.js $1-duel $2 200 "$3" > $L/log-$1-duel.txt 2>&1
  EXTRA='{"survival":true}' run node grid.js $1-arc $2 200 "$4" > $L/log-$1-arc.txt 2>&1
  echo "$1 done $(date +%T)" >> $L/progress.txt
}
PERSON_D="holdall:hard:0:1,holdall:hard:0:2,smartall:hard:0:1,smartall:hard:0:2"
PERSON_A="holdall:hard:3:1,smartall:hard:3:1"
cellsrun on on.js "press:hard:0:1,mash:hard:0:1,ai:hard:0:1,$PERSON_D" "press:hard:3:1,mash:hard:3:1,ai:hard:3:1,$PERSON_A"
run node tap1919.js base.js on.js > $L/tap-on.txt 2>&1
echo "tap done $(date +%T)" >> $L/progress.txt
./seat19.sh 200 1 base on cpu1 cpu2
cellsrun cpu1 cpu1.js "press:hard:0:1,ai:hard:0:1,holdall:hard:0:1" "press:hard:3:1,ai:hard:3:1"
cellsrun cpu2 cpu2.js "press:hard:0:1,ai:hard:0:1,holdall:hard:0:1" "press:hard:3:1,ai:hard:3:1"
HOLDS=60 LAST=1 STYLES=boxer,kickboxer,wrestler run node tap1919.js base.js on.js > $L/tap-control.txt 2>&1
echo "tapcontrol done $(date +%T)" >> $L/progress.txt
for t in gbboth cont t3 punch; do cellsrun $t $t.js "holdall:hard:0:1,smartall:hard:0:1" "holdall:hard:3:1,smartall:hard:3:1"; done
cellsrun mh-base base.js "mashhold:hard:0:1" "mashhold:hard:3:1"
cellsrun mh-on on.js "mashhold:hard:0:1" "mashhold:hard:3:1"
echo "chain3 done $(date +%T)" >> $L/progress.txt
