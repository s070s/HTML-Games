#!/bin/bash
# The Health rule with the decay interval scaled by the fighter's full health (every x maxHp / 115), seeds 6001-6100, KAI against KAI at Hard. Fix round: legs K 1.05; hr1.5 with the decided build (hb1.5 reused).
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1901
FIN='"kH":1.15,"kB":1.05,"kL":1.05,"every":45'
H=./hvr.sh
ZP="{$FIN}" node mkzone.js base.js z-FIN.js > /dev/null
ZP="{$FIN,\"decayHp\":1}" node mkzone.js base.js z-FINsd.js > /dev/null
for hp in 0.5 1 1.5 2; do
  HP=$hp $H node zgrid.js sd$hp z-FINsd.js 100 6001 | tail -1
  [ "$hp" = "1.5" ] && { HP=$hp $H node zgrid.js hr$hp z-FIN.js 100 6001 | tail -1; }
  b=hb$hp; [ "$hp" = "1" ] && b=base6
  echo "-- Health x$hp, decay scaled by full health"; node zsum.js sd$hp $b | cut -c1-330
done
echo "-- Health x1.5, decided"; node zsum.js hr1.5 hb1.5 | cut -c1-330
echo HPDONE
