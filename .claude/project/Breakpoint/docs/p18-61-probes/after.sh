#!/bin/bash
# the rest of the review fixes, after the held-Sway probes (one heavy job at a time)
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1861
while [ ! -f h2.done ]; do sleep 5; done
hv() { while true; do node ~/.claude/scripts/heavy.mjs -- "$@" > $LOG 2>&1; [ $? -ne 75 ] && break; done; }
# 1. prototype logs
for spec in "base::Sway pose" "inbound::Sway pose" "inbound:1:Sway pose" "near::Sway pose" "b::Sway"; do
  IFS=: read mode edit only <<< "$spec"
  LOG=log-proto-$mode${edit:+-edit}.txt
  if [ -n "$edit" ]; then export EDIT=1; else unset EDIT; fi
  MODE=$mode hv node s1run.js "$only"
done
unset EDIT
# 2. the P14-01 group ladder row (reference player = the Normal AI, even damage, vs 3 CPU), today and decided
export EXTRA='{"evenDamage":true}'
L='refai:easy:3:1,refai:normal:3:1,refai:hard:3:1,refai:expert:3:1'
rm -f res-lad0.jsonl res-lad1.jsonl
LOG=log-lad0.txt hv node grid.js lad0 base.js 100 "$L"
LOG=log-lad1.txt hv node grid.js lad1 cand-FCf.js 100 "$L"
unset EXTRA
# 3. the string player: base, decided (cancel x1.6 from the second step), narrowed (from the third step)
node mkcand.js base.js cand-S0.js '{}' > /dev/null
node mkcand.js base.js cand-S2.js "$(cat in-FC.json)" > /dev/null
node -e "const fs=require('fs');const F=JSON.parse(fs.readFileSync('in-FC.json','utf8'));F.chainMin=1;fs.writeFileSync('in-FS3.json',JSON.stringify(F))"
node mkcand.js base.js cand-S3.js "$(cat in-FS3.json)" > /dev/null
SC='string:easy:0:2,string:normal:0:2,string:hard:0:2,string:expert:0:2,string:easy:3:1,string:normal:3:1,string:hard:3:1,string:expert:3:1'
for t in S0 S2 S3; do rm -f res-str$t.jsonl; LOG=log-str$t.txt hv node grid.js str$t cand-$t.js 24 "$SC"; done
# 4. the narrowed surcharge against the two targets
rm -f res-FS3g.jsonl; LOG=log-FS3g.txt hv node grid.js FS3g cand-S3.js 24
# 5. Momentum with Street Chain paying at its cap (worst case: every hit pays the strike rate until 40 gauge a round)
node -e "const fs=require('fs');const F=JSON.parse(fs.readFileSync('in-FC.json','utf8'));F.mom.chain=1;F.mom.chainCap=40;fs.writeFileSync('in-FCW.json',JSON.stringify(F))"
node mkcand.js base.js cand-FCW.js "$(cat in-FCW.json)" > /dev/null
rm -f res-FCWg.jsonl res-FCWa.jsonl res-FCWp.jsonl
LOG=log-FCWg.txt hv node grid.js FCWg cand-FCW.js 24
export EXTRA='{"evenDamage":true}'
LOG=log-FCWa.txt hv node grid.js FCWa cand-FCW.js 30 'ai:easy:0:1,ai:normal:0:1,ai:hard:0:1,ai:expert:0:1'
unset EXTRA
LOG=log-FCWp.txt hv node grid.js FCWp cand-FCW.js 30 'press:easy:0:1,press:normal:0:1,press:hard:0:1,press:expert:0:1,skill:easy:0:1,skill:normal:0:1,skill:hard:0:1,skill:expert:0:1'
echo done > after.done
