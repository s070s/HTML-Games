#!/bin/bash
# review round: the seat band again with the final model (fin3.js = final.js) and the stress model on the review-round rows (stress3.js)
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1914
until grep -q "rev4-done" logs/progress-rev3.txt 2>/dev/null; do sleep 10; done
cp final.js fin3.js
node mk1914.js base.js stress3.js '{"CUSE":"0,0.4,0.7,0.9","PUSE":"0,0.3,0.6,0.8","PAUSEK":1,"CHARGEK":6,"PAUSEW":3,"QUIET":20}' > /dev/null
rm -f logs/log-sgrid-fin3-1.txt logs/log-sgrid-fin3-6001.txt logs/log-sgrid-stress3-1.txt logs/log-sgrid-stress3-6001.txt
./seat14.sh fin3 stress3
echo "rev5-done $(date +%T)" >> logs/progress-rev3.txt
