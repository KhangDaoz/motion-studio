#!/usr/bin/env bash
# Motion Studio installer for Mac, Linux, and Windows (Git Bash, which Claude Code needs there anyway).
#   curl -fsSL https://raw.githubusercontent.com/KhangDaoz/motion-studio/main/install.sh | bash
#   ./install.sh [--link] [--project] [--update]      from a git clone (--link: `git pull` then updates the skill)
# Finds a Node.js 22 or newer, or downloads a private one into ~/.motion-studio/node (skills/motion-studio/scripts/node.sh),
# then installer/install.mjs puts the skill in ~/.claude/skills/motion-studio and runs its setup.
# Run outside a clone, it downloads this release from GitHub first. MOTION_STUDIO_REPO and MOTION_STUDIO_REF override
# where from (owner/repo, and a tag or branch).
set -euo pipefail

VERSION="1.0.0"
REPO="${MOTION_STUDIO_REPO:-KhangDaoz/motion-studio}"
REF="${MOTION_STUDIO_REF:-v$VERSION}"
data="${MOTION_STUDIO_HOME:-$HOME/.motion-studio}"

src=""
here="${BASH_SOURCE[0]:-}"
if [ -n "$here" ] && [ -f "$here" ]; then
  d="$(cd "$(dirname "$here")" && pwd -P)"
  if [ -f "$d/installer/install.mjs" ]; then src="$d"; fi
fi

tmp=""
if [ -z "$src" ]; then
  for a in "$@"; do
    if [ "$a" = --link ]; then echo "LỖI  --link chỉ dùng được khi chạy ./install.sh từ một bản git clone."; exit 1; fi
  done
  echo "Đang tải Motion Studio ($REF) từ github.com/$REPO..."
  tmp="$data/tmp/source"
  rm -rf "$tmp"; mkdir -p "$tmp"
  if ! curl -fsSL "https://codeload.github.com/$REPO/tar.gz/$REF" | tar -xz -C "$tmp" --strip-components=1; then
    echo "LỖI  Không tải được Motion Studio từ GitHub: hãy kiểm tra mạng rồi chạy lại."
    rm -rf "$tmp"; exit 1
  fi
  src="$tmp"
fi

node_cmd="$(bash "$src/skills/motion-studio/scripts/node.sh")"
if [ "$node_cmd" != node ]; then export PATH="$(dirname "$node_cmd"):$PATH"; fi
status=0
"$node_cmd" "$src/installer/install.mjs" "$@" || status=$?
if [ -n "$tmp" ]; then rm -rf "$tmp"; fi
exit "$status"
