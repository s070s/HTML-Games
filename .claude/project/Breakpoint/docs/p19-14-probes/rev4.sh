#!/bin/bash
# review round, item 4: why the CPU that charges only on a knocked-down foe set no charge (counts of chargeable picks and of foe-down presses); also the same CPU with the foe-down gate removed (how often a chargeable pick comes up at all)
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1914
until grep -q "rev3-done" logs/progress-rev3.txt 2>/dev/null; do sleep 10; done
hv() { log=$1; shift; while true; do node ~/.claude/scripts/heavy.mjs -- "$@" > $log 2>&1; [ $? -ne 75 ] && break; done; }
node mk1914.js base.js w5d.js '{"CDOWN":1,"CUSE":"0,1,1,1","CHARGEK":6,"TAP":14,"STEPIN":1,"DIAG":1}' > /dev/null
for d in normal hard expert; do hv logs/log-diag-$d.txt node diag1914.js w5d.js $d 4; done
echo "rev4-done $(date +%T)" >> logs/progress-rev3.txt
