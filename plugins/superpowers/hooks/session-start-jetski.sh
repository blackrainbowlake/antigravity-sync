#!/usr/bin/env bash
# Jetski/Antigravity SessionStart hook for the superpowers plugin.
# Emits a SessionStartHookResult protojson payload injecting using-superpowers.

set -euo pipefail

plugin_root="${PLUGIN_ROOT:-}"
if [[ -z "$plugin_root" ]]; then
  case "$0" in
    */*) script_dir="${0%/*}" ;;
    *) script_dir="." ;;
  esac
  plugin_root="${script_dir}/.."
fi

skill_md="${plugin_root}/skills/using-superpowers/SKILL.md"
if [[ ! -r "$skill_md" ]]; then
  exit 0
fi

IFS= read -r -d '' content < "$skill_md" || true
while [[ "$content" == *$'\n' ]]; do
  content="${content%$'\n'}"
done
if [[ -z "$content" ]]; then
  exit 0
fi

s="$content"
s="${s//\\/\\\\}"
s="${s//\"/\\\"}"
s="${s//$'\n'/\\n}"
s="${s//$'\r'/\\r}"
s="${s//$'\t'/\\t}"

header="<EXTREMELY_IMPORTANT>\\nYou have superpowers.\\n\\n"
header+="**Below is the full content of your 'superpowers:using-superpowers'"
header+=" skill - your introduction to using skills:**\\n\\n"
msg="${header}${s}\\n</EXTREMELY_IMPORTANT>"

trap '' PIPE
printf '{"injectSteps":[{"systemMessage":{"systemMessage":"%s"}}]}\n' \
  "$msg" 2>/dev/null || true
