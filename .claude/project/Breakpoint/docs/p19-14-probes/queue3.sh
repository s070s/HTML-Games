#!/bin/bash
# waits for queue2 (decided model: finals, seat band, CPU use, style screens), then runs the stress model, the one in which the CPU charges and pauses on purpose at every level: the seat band
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1914
until grep -q "queue2-done" logs/progress-queue2.txt 2>/dev/null; do sleep 10; done
node mk1914.js base.js stress.js '{"CUSE":"0,0.4,0.7,0.9","PUSE":"0,0.3,0.6,0.8","PAUSEK":1,"CHARGEK":6,"PAUSEW":3,"QUIET":20}' > /dev/null
./seat14.sh stress
echo "queue3-done $(date +%T)" >> logs/progress-queue3.txt
