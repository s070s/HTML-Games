cd /tmp/claude-0/s/535678243680/scratchpad/bp-p1919
runone() { bash -c "$1" >> logs/run.txt 2>&1 || echo "FAIL $1" >> logs/fail.txt; echo x >> logs/n.txt; }
export -f runone
rm -f logs/*.txt
tr '\n' '\0' < jobs.txt | xargs -0 -P4 -I{} bash -c 'runone "$1"' _ {}
echo done; wc -l logs/n.txt; cat logs/fail.txt 2>/dev/null
