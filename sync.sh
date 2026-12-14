#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")" && pwd)"
PLUGINS_SRC="$HOME/.gemini/config/plugins"
SKILLS_SRC="$HOME/.agents/skills"
PLUGINS_DST="$REPO_ROOT/plugins"
SKILLS_DST="$REPO_ROOT/skills"

ACTION="${1:-status}"
shift || true

INSTALL_DEPS=false
CHINA_MIRROR=false
COMMIT_MSG=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --install-deps) INSTALL_DEPS=true; shift ;;
    --china-mirror) CHINA_MIRROR=true; shift ;;
    -m|--message) COMMIT_MSG="${2:-}"; shift 2 ;;
    *) shift ;;
  esac
done

sync_dir() {
  local from="$1"
  local to="$2"
  [[ -d "$from" ]] || return 0
  mkdir -p "$to"
  rsync -a --delete \
    --exclude='.git' \
    --exclude='node_modules' \
    --exclude='__pycache__' \
    --exclude='.cache' \
    --exclude='*.log' \
    --exclude='*.tmp' \
    --exclude='*.db' \
    --exclude='*.sqlite*' \
    --exclude='.env' \
    --exclude='.env.*' \
    --exclude='.DS_Store' \
    "$from/" "$to/"
}

install_deps() {
  local pkgs
  pkgs=$(node -e "const d=require('./deps.json'); console.log((d.npmGlobal||[]).join(' '))")
  if [[ -n "$pkgs" ]]; then
    echo "Installing global npm CLIs: $pkgs"
    if [[ "$CHINA_MIRROR" == "true" ]]; then
      npm_config_better_sqlite3_binary_host_mirror="https://registry.npmmirror.com/-/binary/better-sqlite3" \
        npm install -g $pkgs --registry=https://registry.npmmirror.com
    else
      npm install -g $pkgs
    fi
  fi
}

cd "$REPO_ROOT"

case "$ACTION" in
  status)
    echo "Sync Repo: $REPO_ROOT"
    git status -sb
    ;;
  deps)
    install_deps
    ;;
  snapshot|push)
    sync_dir "$PLUGINS_SRC" "$PLUGINS_DST"
    sync_dir "$SKILLS_SRC" "$SKILLS_DST"
    git add -A
    if [[ -n "$(git status --porcelain)" ]]; then
      MSG="${COMMIT_MSG:-sync: $(date '+%Y-%m-%d %H:%M') from $(hostname)}"
      git commit -m "$MSG"
    else
      echo "No changes to commit."
    fi
    if [[ "$ACTION" == "push" ]]; then
      git push -u origin main
      echo "Push complete."
    fi
    ;;
  pull)
    git pull --rebase origin main
    sync_dir "$PLUGINS_DST" "$PLUGINS_SRC"
    sync_dir "$SKILLS_DST" "$SKILLS_SRC"
    if [[ "$INSTALL_DEPS" == "true" ]]; then
      install_deps
    fi
    echo "Pull & restore complete. Restart Antigravity or open a new session to apply."
    ;;
  *)
    echo "Usage: ./sync.sh [status|snapshot|push|pull|deps] [--install-deps] [--china-mirror] [-m 'msg']"
    exit 1
    ;;
esac
