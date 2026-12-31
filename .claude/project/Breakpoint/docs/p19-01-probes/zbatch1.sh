#!/bin/bash
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1901
until [ -f zsty-g3.json ]; do sleep 3; done
for c in 'h1 {"kH":1.0,"kB":0.9,"kL":2.0}' 'h2 {"kH":1.0,"kB":0.9,"kL":1.6}' 'h3 {"kH":0.9,"kB":0.9,"kL":2.0}'; do set -- $c; ./zboth.sh $1 "$2"; done
echo BATCHDONE
