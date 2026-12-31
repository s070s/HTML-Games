#!/bin/bash
# second pass: bands below Winded only (Winded stays today's), then combinations
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1916
LOW='"T_DMG":0.5,"T_SLOW":1.5,"T_WALK":0.88,"T_REGEN":0.8,"S_DMG":0.3,"S_SLOW":1.7,"S_WALK":0.82,"S_REGEN":0.65'
./cands.sh A2 "{$LOW}" 60
./cands.sh G2 "{$LOW,\"T_GUARD\":1.3,\"S_GUARD\":1.6,\"T_STUN\":1.15,\"S_STUN\":1.3,\"EMPTYDMG\":0.3,\"EMPTYSTART\":6,\"STUMBLE\":8}" 60
./cands.sh H2 "{$LOW,\"T_GUARD\":1.3,\"S_GUARD\":1.6,\"T_STUN\":1.15,\"S_STUN\":1.3,\"EMPTYDMG\":0.3,\"EMPTYSTART\":6,\"STUMBLE\":8,\"NOREGEN_LOW\":12}" 60
./cands.sh F2 "{$LOW,\"T_GUARD\":1.3,\"S_GUARD\":1.6,\"T_STUN\":1.15,\"S_STUN\":1.3,\"EMPTYDMG\":0.3,\"EMPTYSTART\":6,\"STUMBLE\":8,\"T_SWAY\":1,\"S_SWAY\":2,\"T_TAKEN\":1.1,\"S_TAKEN\":1.2}" 60
echo pass2-done >> logs/progress-pass2.txt
