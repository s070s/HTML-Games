#!/bin/bash
# first pass: today at 60 seeds and five single levers, 60 seeds, the screen parts
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1916
./cands.sh S60 '{}' 60
./cands.sh A '{"W_DMG":0.88,"W_SLOW":1.10,"W_WALK":0.96,"T_DMG":0.5,"T_SLOW":1.5,"T_WALK":0.88,"T_REGEN":0.8,"S_DMG":0.3,"S_SLOW":1.7,"S_WALK":0.82,"S_REGEN":0.65}' 60
./cands.sh BE '{"EMPTYDMG":0.3,"EMPTYSTART":6,"STUMBLE":8}' 60
./cands.sh C '{"T_GUARD":1.3,"S_GUARD":1.6,"T_STUN":1.15,"S_STUN":1.3}' 60
./cands.sh D '{"T_TAKEN":1.1,"S_TAKEN":1.25}' 60
./cands.sh E '{"NOREGEN_LOW":12,"T_REGEN":0.7,"S_REGEN":0.55}' 60
echo pass1-done >> logs/progress-pass1.txt
