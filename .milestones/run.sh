#!/usr/bin/env bash
# Commits one reviewed milestone.
# Usage: bash .milestones/run.sh <milestone number>
set -euo pipefail

fail() { echo "Error: $*" >&2; exit 1; }

[[ $# -eq 1 && "$1" =~ ^[0-9]{1,2}$ ]] || fail "Usage: bash .milestones/run.sh <milestone number>"

cd "$(dirname "${BASH_SOURCE[0]}")/.."
git rev-parse --is-inside-work-tree >/dev/null 2>&1 || fail "This folder is not a git repository."
[[ -n "$(git config user.name || true)" && -n "$(git config user.email || true)" ]] ||
  fail "Set your git user.name and user.email first."

number=$(printf '%02d' "$((10#$1))")
plan=".milestones/$number.sh"
[[ -f "$plan" ]] || fail "Milestone $((10#$1)) is not ready yet ($plan not found)."

made=0

# commit "<message>" <path>...   Commits only those paths. Skips if nothing changed.
commit() {
  local message=$1 path
  shift
  for path in "$@"; do
    if [[ -e "$path" || -n "$(git ls-files -- "$path")" ]]; then
      git add -A -- "$path"
    fi
  done
  if git diff --cached --quiet; then
    echo "Skipped (no changes): $message"
    return
  fi
  git commit --quiet -m "$message"
  echo "Committed: $message"
  made=$((made + 1))
}

# Start with nothing staged, so each commit holds only its own files.
git reset --quiet

# shellcheck source=/dev/null
source "$plan"

echo
echo "Milestone $((10#$1)): $made commit(s) made on $(git symbolic-ref --short HEAD)."
left=$(git status --short)
if [[ -n "$left" ]]; then
  echo "Not part of this milestone, so left uncommitted:"
  echo "$left"
fi
echo "To upload: git push -u origin $(git symbolic-ref --short HEAD)"
