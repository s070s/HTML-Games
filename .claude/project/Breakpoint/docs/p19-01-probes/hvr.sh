#!/bin/bash
# usage: hvr.sh <cmd...>  -- one heavy job through heavy.mjs, retried while no PC-wide slot is free (exit 75)
while true; do node ~/.claude/scripts/heavy.mjs -- "$@"; code=$?; [ $code -ne 75 ] && exit $code; done
