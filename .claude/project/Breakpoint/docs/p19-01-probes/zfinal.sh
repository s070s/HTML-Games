#!/bin/bash
# The final battery of BP-P19-01 on seeds 6001-6200 (never used while tuning; the numbers were tuned on 1-200 and 3001-3200).
# FIN = the decided numbers. One heavy job at a time through hvr.sh (heavy.mjs, retried on exit 75).
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1901
FIN='"kH":1.15,"kB":1.05,"kL":2.3,"every":45'
H=./hvr.sh
SEEDS=200; FROM=6001
ZP="{$FIN}" node mkzone.js base.js z-FIN.js > /dev/null
echo "== AC-001..AC-004: KAI against KAI, Hard, $SEEDS seeds from $FROM"
$H node zgrid.js base6 base.js $SEEDS $FROM | tail -1
$H node zgrid.js FIN6 z-FIN.js $SEEDS $FROM | tail -1
node zsum.js base6; node zsum.js FIN6 base6
echo "== sanity: the model with no effect firing equals the base"
ZP="{$FIN,\"off\":1}" node mkzone.js base.js z-off6.js > /dev/null
$H node zgrid.js off6 z-off6.js 100 $FROM | tail -1
node -e 'const fs=require("fs");const L=(t)=>fs.readFileSync("zres-"+t+".jsonl","utf8").trim().split("\n").map(JSON.parse);const a=L("base6").slice(0,100),b=L("off6");console.log("model with effects off equals base on 100 seeds:",a.every((r,i)=>r.winner===b[i].winner&&r.ticks===b[i].ticks&&r.seconds===b[i].seconds))'
echo "== determinism: 40 seeds twice"
$H node zgrid.js det1 z-FIN.js 40 $FROM | tail -1
$H node zgrid.js det2 z-FIN.js 40 $FROM | tail -1
cmp zres-det1.jsonl zres-det2.jsonl && echo DETERMINISTIC_40_SEEDS
echo "== AC-005: Press and Mash scripts, 12 cells x $SEEDS seeds"
CELLS="press:hard:0:1,mash:hard:0:1,press:normal:0:1,mash:normal:0:1,press:easy:0:1,mash:easy:0:1,press:expert:0:1,mash:expert:0:1,press:hard:0:2,mash:hard:0:2,press:hard:3:1,mash:hard:3:1"
: > res-sb6.jsonl; FROM=$FROM $H node grid.js sb6 base.js $SEEDS "$CELLS" | tail -1
: > res-sf6.jsonl; FROM=$FROM $H node grid.js sf6 z-FIN.js $SEEDS "$CELLS" | tail -1
node gsum.js sb6 sf6
echo "== the Health rule: relative gain against the plain one"
ZP="{$FIN,\"rel\":0}" node mkzone.js base.js z-FINabs.js > /dev/null
for hp in 0.5 2; do
  HP=$hp $H node zgrid.js hb$hp base.js 100 $FROM | tail -1
  HP=$hp $H node zgrid.js hr$hp z-FIN.js 100 $FROM | tail -1
  HP=$hp $H node zgrid.js ha$hp z-FINabs.js 100 $FROM | tail -1
  echo "-- Health x$hp: relative (decided) then plain"; node zsum.js hr$hp hb$hp | cut -c1-330; node zsum.js ha$hp hb$hp | cut -c1-330
done
echo "== CPU zone rule: score bonus 0.5 and 1.0 on the foe's strain"
for a in 0.5 1.0; do ZP="{$FIN,\"ai\":$a}" node mkzone.js base.js z-ai$a.js > /dev/null; $H node zgrid.js ai$a z-ai$a.js $SEEDS $FROM | tail -1; echo "-- ai $a"; node zsum.js ai$a base6 | cut -c1-420; done
echo "== each effect alone (the other zones add nothing), so its own weight shows"
ZP='{"kH":1.6,"kB":0,"kL":0,"every":45}' node mkzone.js base.js z-D6.js > /dev/null
ZP='{"kH":0,"kB":1.5,"kL":0,"every":45}' node mkzone.js base.js z-W6.js > /dev/null
ZP='{"kH":0,"kB":0,"kL":9,"every":45}' node mkzone.js base.js z-L6.js > /dev/null
for e in D W L; do $H node zgrid.js ${e}6 z-${e}6.js $SEEDS $FROM | tail -1; echo "-- $e alone"; node zsum.js ${e}6 base6 | cut -c1-520; done
echo "== the other levels, 100 seeds"
for d in easy normal expert; do
  DIFF=$d $H node zgrid.js base6-$d base.js 100 $FROM | tail -1
  DIFF=$d $H node zgrid.js FIN6-$d z-FIN.js 100 $FROM | tail -1
  echo "-- level $d"; node zsum.js FIN6-$d base6-$d | cut -c1-420
done
echo "== style mirrors, 40 seeds a style, Hard (the decided numbers; then the throw rule off)"
$H node zstyles.js FIN z-FIN.js 40 2001 hard | tail -17
ZP="{$FIN,\"throwZone\":\"\"}" node mkzone.js base.js z-FINnt.js > /dev/null
$H node zstyles.js FINnothrow z-FINnt.js 40 2001 hard | tail -17
echo FINALDONE
