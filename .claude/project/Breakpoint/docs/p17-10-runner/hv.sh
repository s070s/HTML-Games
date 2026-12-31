#!/bin/bash
# usage: hv.sh <logfile> <cmd...>  -> runs the command through heavy.mjs, retrying while no slot (exit 75)
log=$1; shift
while true; do
  node ~/.claude/scripts/heavy.mjs -- "$@" > $log 2>&1
  code=$?
  [ $code -ne 75 ] && break
done
echo "HVDONE $code" >> $log
