#!/bin/bash
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1901
for c in 'm1 {"kH":1.0,"kB":0.9,"kL":2.0,"every":60}' 'm2 {"kH":0.9,"kB":0.9,"kL":2.0,"every":60}' 'm3 {"kH":1.0,"kB":0.8,"kL":2.0,"every":60}'; do set -- $c; ./zboth.sh $1 "$2"; done
echo BATCHDONE
