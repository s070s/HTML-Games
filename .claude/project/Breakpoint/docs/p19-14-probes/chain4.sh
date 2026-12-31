#!/bin/bash
# waits for the running variant screen, then screens p1 p2 p3
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1914
until grep -q "vscreen-done" logs/progress-vscreen.txt 2>/dev/null; do sleep 5; done
rm -f logs/progress-vscreen.txt
./vscreen.sh 100 p1 p2 p3
