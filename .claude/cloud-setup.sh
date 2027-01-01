#!/usr/bin/env bash
# Installed by TailorAgents (tools/install-repo.mjs): the toolchain of this repo in a cloud session. Runs at every session
# start and is quick when the tools are there. Each step says what failed; the others still run. Exit 1 = a step failed.
set -u
failed=0

# Adds one export line for the shells of this session (Claude Code reads $CLAUDE_ENV_FILE after the hook).
persist() {
  if [ -n "${CLAUDE_ENV_FILE:-}" ]; then echo "export $1" >> "$CLAUDE_ENV_FILE"; fi
}

fail() {
  echo "$1"
  failed=1
}

export NODE_MAJOR=24

# Node in the major version NODE_MAJOR (tailor-agents.json "setup"); the cloud's default is 22, 24 is in /opt/node24.
setup_node() {
  local wanted="${NODE_MAJOR:-}" folder
  if [ -z "$wanted" ]; then return; fi
  if node --version | grep -q "^v$wanted\."; then return; fi
  folder="/opt/node$wanted/bin"
  if [ ! -x "$folder/node" ]; then
    folder="/opt/node-$wanted/node_modules/node/bin"
  fi
  if [ ! -x "$folder/node" ]; then
    npm install --prefix "/opt/node-$wanted" --no-audit --no-fund "node@$wanted" >/tmp/node-install.log 2>&1
  fi
  if ! "$folder/node" --version >/dev/null 2>&1; then
    fail "Node $wanted not installed (log: /tmp/node-install.log); the default $(node --version) is active."
    return
  fi
  export PATH="$folder:$PATH"
  persist "PATH=\"$folder:\$PATH\""
}
setup_node

exit "$failed"
