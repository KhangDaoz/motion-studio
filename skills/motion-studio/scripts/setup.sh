#!/usr/bin/env bash
# Motion Studio's setup with a Node.js 22 or newer (node.sh brings a private one when the computer has none):
#   bash <skill>/scripts/setup.sh [--update] [--check]
# The plugin install runs this on first use (SKILL.md, step 0); install.sh, install.ps1 and npx run setup.mjs for you.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
node_cmd="$(bash "$here/node.sh")"
# setup runs npm and npx, which come with that Node: put it first on PATH
if [ "$node_cmd" != node ]; then export PATH="$(dirname "$node_cmd"):$PATH"; fi
exec "$node_cmd" "$here/setup.mjs" "$@"
