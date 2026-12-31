#!/bin/bash
# usage: scrB.sh <seeds> <tag> [tag ...]   the Block-body cells (Block-Press, Mash, Skilled) at Hard F0: a Block fighter never prepares a Sway, so these must equal today's rows
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1913
seeds=$1; shift
for tag in "$@"; do
  rm -f res-$tag-blk.jsonl
  while true; do
    CFG='{}' EXTRA='' node ~/.claude/scripts/heavy.mjs -- node grid.js $tag-blk $tag.js $seeds "press:hard:0:1,mash:hard:0:1,skill:hard:0:1" > logs/log-$tag-blk.txt 2>&1
    [ $? -ne 75 ] && break
  done
  echo done > $tag.bdone
done
