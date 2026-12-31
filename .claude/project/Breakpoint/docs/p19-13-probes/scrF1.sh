#!/bin/bash
# usage: scrF1.sh <seeds> <tag> [tag ...]   the F1 (Health Double) Sway-body cells. scrF.sh passed the Sway body through "extra", which replaced the grid's hpScale: those F1 rows were F0 again. Here the body comes through "player" so hpScale 2 stays.
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1913
seeds=$1; shift
for tag in "$@"; do
  rm -f res-$tag-f1sw.jsonl
  while true; do
    CFG='{"player":"kai_sway"}' EXTRA='' node ~/.claude/scripts/heavy.mjs -- node grid.js $tag-f1sw $tag.js $seeds "swpress:hard:0:2,swhold:hard:0:2,hold:hard:0:2,holdonly:hard:0:2,skill:hard:0:2" > logs/log-$tag-f1sw.txt 2>&1
    [ $? -ne 75 ] && break
  done
  echo done > $tag.f1done
done
