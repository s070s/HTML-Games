#!/bin/bash
# usage: fin.sh <tag> '<knobs>'   the 200-seed finals: every duel part, the Arcade proxy
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1916
tag=$1; knobs=$2
[ "$knobs" != "-" ] && node mkp16.js base.js $tag.js "$knobs" > /dev/null
./run.sh 200 $tag $tag.js duel-mash duel-press arc duel-skill duel-ai
echo fin-done >> logs/progress-fin-$tag.txt
