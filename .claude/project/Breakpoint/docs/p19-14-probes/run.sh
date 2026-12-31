#!/bin/bash
# usage: run.sh <seeds> <tag> <game.js> <part> [part ...]   parts: duel-<script> (F0 and F1 at easy/normal/hard), arc (Arcade proxy: 3 enemies with the group rule, press/skill/mash/ai), hard-<script> (hard only), seat
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1914
seeds=$1; tag=$2; game=$3; shift 3
for part in "$@"; do
  rm -f res-$tag-$part.jsonl
  case $part in
    duel-*) sc=${part#duel-}; cells=""; for d in easy normal hard; do cells="$cells,$sc:$d:0:1,$sc:$d:0:2"; done; cells=${cells#,}; ex='';;
    hard-*) sc=${part#hard-}; cells="$sc:hard:0:1,$sc:hard:0:2"; ex='';;
    easy-*) sc=${part#easy-}; cells="$sc:easy:0:1,$sc:easy:0:2"; ex='';;
    norm-*) sc=${part#norm-}; cells="$sc:normal:0:1,$sc:normal:0:2"; ex='';;
    arcH-*) sc=${part#arcH-}; cells="$sc:hard:3:1"; ex='{"survival":true}';;
    arcE-*) sc=${part#arcE-}; cells="$sc:easy:3:1,$sc:normal:3:1"; ex='{"survival":true}';;
    arc) cells=""; for sc in press skill mash ai; do for d in easy normal hard; do cells="$cells,$sc:$d:3:1"; done; done; cells=${cells#,}; ex='{"survival":true}';;
    scr) cells=""; for d in easy hard; do for sc in press mash skill ai; do cells="$cells,$sc:$d:0:1,$sc:$d:0:2"; done; done; cells=${cells#,}; ex='';;
    scrA) cells=""; for d in easy normal hard; do for sc in press mash; do cells="$cells,$sc:$d:3:1"; done; done; cells=${cells#,}; ex='{"survival":true}';;
    scrN) cells=""; for sc in press mash skill ai; do cells="$cells,$sc:normal:0:1,$sc:normal:0:2"; done; cells=${cells#,}; ex='';;
    arcE) cells=""; for sc in press skill mash ai; do cells="$cells,$sc:easy:3:1,$sc:normal:3:1"; done; cells=${cells#,}; ex='{"survival":true}';;
    *) echo bad part; exit 1;;
  esac
  while true; do
    EXTRA="$ex" node ~/.claude/scripts/heavy.mjs -- node grid.js $tag-$part $game $seeds "$cells" > logs/log-$tag-$part.txt 2>&1
    [ $? -ne 75 ] && break
  done
  echo "$part done $(date +%T)" >> logs/progress-$tag.txt
done
echo chain-done >> logs/progress-$tag.txt
