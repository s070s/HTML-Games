#!/bin/bash
# The Health rule with the decay interval scaled by the fighter's full health (every x maxHp / 115), seeds 6001-6100, KAI against KAI at Hard.
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1901
FIN='"kH":1.15,"kB":1.05,"kL":2.3,"every":45'
H=./hvr.sh
ZP="{$FIN,\"decayHp\":1}" node mkzone.js base.js z-FINsd.js > /dev/null
for hp in 0.5 1 1.5 2; do
  HP=$hp $H node zgrid.js sd$hp z-FINsd.js 100 6001 | tail -1
  [ "$hp" = "1.5" ] && { HP=$hp $H node zgrid.js hb$hp base.js 100 6001 | tail -1; HP=$hp $H node zgrid.js hr$hp z-FIN.js 100 6001 | tail -1; }
  b=hb$hp; [ "$hp" = "1" ] && b=base6
  echo "-- Health x$hp, decay scaled by full health"; node zsum.js sd$hp $b | cut -c1-330
done
echo HPDONE
