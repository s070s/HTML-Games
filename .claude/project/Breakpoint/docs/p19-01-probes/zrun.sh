#!/bin/bash
# usage: zrun.sh <tag> '<ZP json>' [from=1] [seeds=200] [baseTag=base1]   -- build the candidate, run KAI v KAI at Hard through heavy.mjs (retry on 75), print the summary against the base run
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1901
tag=$1; zp=$2; from=${3:-1}; seeds=${4:-200}; base=${5:-base1}
ZP="$zp" node mkzone.js base.js z-$tag.js > /dev/null || exit 1
while true; do node ~/.claude/scripts/heavy.mjs -- node zgrid.js $tag z-$tag.js $seeds $from > zlog-$tag.txt 2>&1; [ $? -ne 75 ] && break; done
echo "== $tag $zp"; node zsum.js $tag $base
