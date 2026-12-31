#!/bin/bash
# usage: zq.sh <tag> '<ZP json>' [from] [seeds] [base] -- one-line summary
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1901
./zrun.sh "$@" | tail -n +2 | node -e 'const j=JSON.parse(require("fs").readFileSync(0,"utf8"));console.log(j.tag,"any",j.fightsWithEffect,"H/B/L",j.headFights,j.bodyFights,j.legsFights,"fighters%",j.fightersHit,"eff/fight",j.effectsPerFight,"seat0",j.seat0Win,"sec",j.meanSec,"chg%",j.vsBase.meanSecChangePct,"gap",j.minGapMatch,"gain",j.gainPerFight.join("/"))'
