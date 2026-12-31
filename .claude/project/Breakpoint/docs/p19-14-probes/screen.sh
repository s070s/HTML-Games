#!/bin/bash
# usage: screen.sh <seeds> <tag> <game.js> [parts]  the Hard screen: runs run.sh parts one after the other (default: mash, press, ai in F0/F1 and the Arcade proxy)
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1914
seeds=$1; tag=$2; game=$3; shift 3
parts=${@:-"hard-mash arcH-mash hard-press arcH-press hard-ai arcH-ai"}
./run.sh $seeds $tag $game $parts
