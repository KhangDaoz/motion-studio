#!/usr/bin/env bash
# SessionStart hook: the plugin declares it (.claude-plugin/plugin.json); a user or project install gets it in Claude
# Code's settings from setup.mjs. Claude Code sources $CLAUDE_ENV_FILE before every command it runs, so this:
#   - puts Motion Studio's own Node.js first on PATH when node.sh brought one (an `env` PATH in the settings never
#     reaches commands: they take PATH from the user's shell; tested 25 Oct)
#   - exports HyperFrames' settings that setup wrote to the data folder's env.sh (our FFmpeg and FFprobe, no skill
#     installs, no update nags), which a plugin can't put in the settings' `env`
#   - keeps `npx hyperframes ...` on the HyperFrames version this skill pins (package.json "hyperframesVersion"),
#     even when it's typed from memory rather than from the rewritten skills
[ -n "${CLAUDE_ENV_FILE:-}" ] || exit 0
skill="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
data="${MOTION_STUDIO_HOME:-$HOME/.motion-studio}"
pin="$(sed -n 's/.*"hyperframesVersion": *"\([^"]*\)".*/\1/p' "$skill/package.json" | head -n1)"
{
  if [ -x "$data/node/bin/node" ]; then echo "export PATH=\"$data/node/bin:\$PATH\""; fi
  if [ -f "$data/node/node.exe" ]; then echo "export PATH=\"$data/node:\$PATH\""; fi
  if [ -f "$data/env.sh" ]; then cat "$data/env.sh"; fi
  if [ -n "$pin" ]; then
    echo "npx() { if [ \"\$1\" = hyperframes ]; then shift; command npx hyperframes@$pin \"\$@\"; elif { [ \"\$1\" = -y ] || [ \"\$1\" = --yes ]; } && [ \"\$2\" = hyperframes ]; then shift 2; command npx -y hyperframes@$pin \"\$@\"; else command npx \"\$@\"; fi; }"
  fi
} >> "$CLAUDE_ENV_FILE"
exit 0
