#!/bin/bash
# usage: variants.sh <seeds> <tag-game ...>   waits for the running screen chain, then runs press / ai screens for each variant game file (v1.js ...)
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1914
seeds=$1; shift
until [ "$(grep -c chain-done logs/progress-b60.txt)" -ge 2 ]; do sleep 5; done
for tag in "$@"; do
  ./run.sh $seeds ${tag}s ${tag}.js hard-press arcH-press hard-ai hard-mash
done
echo variants-done >> logs/progress-variants.txt
