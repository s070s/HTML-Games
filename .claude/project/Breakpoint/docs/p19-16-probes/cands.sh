#!/bin/bash
# usage: cands.sh <tag> '<knob json>' <seeds> [parts...]   builds the candidate (knob json "-" = use <tag>.js as it is) and runs the screen parts one after the other
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1916
tag=$1; knobs=$2; seeds=${3:-60}; shift 3
parts=${@:-scr scrA}
if [ "$knobs" != "-" ]; then node mkp16.js base.js $tag.js "$knobs" > /dev/null || exit 1; fi
./run.sh $seeds $tag $tag.js $parts
