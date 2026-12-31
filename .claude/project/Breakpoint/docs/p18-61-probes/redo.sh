#!/bin/bash
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1861
while [ ! -f after.done ]; do sleep 5; done
rm -f h1.done h2.done sw.done
./holdrun.sh 1
./holdrun.sh 2
./swrun.sh
echo done > redo.done
