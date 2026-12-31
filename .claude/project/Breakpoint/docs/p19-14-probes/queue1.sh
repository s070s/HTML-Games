#!/bin/bash
# waits for the variant screens, then runs the 200-seed finals of today's game and the seat band of today's game
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1914
until [ -f logs/progress-variants.txt ]; do sleep 5; done
./fin14.sh base base.js
./seat14.sh base
echo queue1-done >> logs/progress-queue1.txt
