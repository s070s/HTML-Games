#!/bin/bash
# usage: zboth.sh <tag> '<ZP json>' -- KAI v KAI at Hard, seeds 1-200 (vs base1), then the 16 style mirrors (20 seeds from 2001)
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1901
./zq.sh "$1" "$2"
while true; do node ~/.claude/scripts/heavy.mjs -- node zstyles.js "$1" z-$1.js 20 2001 hard > zsty-$1.txt 2>&1; [ $? -ne 75 ] && break; done
node -e 'const j=JSON.parse(require("fs").readFileSync("zsty-'$1'.json","utf8"));const a=j.rows.map(r=>r.any);console.log("  styles any%: mean",(a.reduce((x,y)=>x+y,0)/a.length).toFixed(0),"min",Math.min(...a),"max",Math.max(...a),"| in 25-60:",a.filter(x=>x>=25&&x<=60).length+"/16","| legs>0:",j.rows.filter(r=>r.legs>0).length,"| "+j.rows.map(r=>r.style.slice(0,4)+r.any).join(" "))'
