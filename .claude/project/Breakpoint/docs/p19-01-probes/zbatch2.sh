#!/bin/bash
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1901
for c in 'j1 {"kH":0.9,"kB":0.9,"kL":0.9,"every":60}' 'j2 {"kH":0.8,"kB":0.8,"kL":0.8,"every":60}' 'j3 {"kH":0.8,"kB":0.8,"kL":0.8,"every":90}' 'j4 {"kH":0.9,"kB":0.9,"kL":0.9,"calm":120,"every":60}'; do set -- $c; ./zboth.sh $1 "$2"; done
echo BATCHDONE
