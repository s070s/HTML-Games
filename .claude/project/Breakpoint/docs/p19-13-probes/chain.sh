#!/bin/bash
# usage: chain.sh <seeds> <shapes> <tag> [tag ...]   runs scr.sh for each tag in turn
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1913
seeds=$1; shapes=$2; shift 2
first=$1
for t in "$@"; do ./scr.sh $t $seeds "$shapes"; done
echo chain-done > chain-$first.done
