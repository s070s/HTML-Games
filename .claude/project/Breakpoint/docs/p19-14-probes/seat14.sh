#!/bin/bash
# usage: seat14.sh <tag> [tag ...]   the seat band through SimRunner.run at Hard for each game file <tag>.js: seeds 1 to 200 and the held-out 6001 to 6200, four pairings each
cd /c/Users/GS/AppData/Local/Temp/claude/bp-p1914
./scrSeat.sh 200 1 "$@"
./scrSeat.sh 200 6001 "$@"
echo seat-done >> logs/progress-seat.txt
