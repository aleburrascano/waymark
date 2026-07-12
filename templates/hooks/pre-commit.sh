#!/usr/bin/env bash
# waymark:pre-commit:v1
set -euo pipefail

repo_root=$(git rev-parse --show-toplevel)
cd "$repo_root"

if [ ! -d okf ]; then
  exit 0
fi

staged_files=()
while IFS= read -r line; do
  [ -n "$line" ] && staged_files+=("$line")
done < <(git diff --cached --name-only)

if [ "${#staged_files[@]}" -eq 0 ]; then
  exit 0
fi

is_staged() {
  local target="$1"
  local f
  for f in "${staged_files[@]}"; do
    if [ "$f" = "$target" ]; then
      return 0
    fi
  done
  return 1
}

matches_resource() {
  local resource="$1" file="$2"
  case "$resource" in
    */)
      case "$file" in
        "$resource"*) return 0 ;;
        *) return 1 ;;
      esac
      ;;
    *)
      [ "$resource" = "$file" ]
      ;;
  esac
}

blocked=()

while IFS= read -r -d '' concept; do
  case "$(basename "$concept")" in
    index.md|log.md) continue ;;
  esac

  resource=$(sed -n 's/^resource:[[:space:]]*//p' "$concept" | head -n1)
  resource="${resource%\"}"
  resource="${resource#\"}"
  resource="${resource%\'}"
  resource="${resource#\'}"

  if [ -z "$resource" ]; then
    continue
  fi

  for file in "${staged_files[@]}"; do
    if matches_resource "$resource" "$file"; then
      if ! is_staged "$concept"; then
        blocked+=("$resource changed but $concept was not updated")
      fi
      break
    fi
  done
done < <(find okf -type f -name '*.md' -print0)

if [ "${#blocked[@]}" -gt 0 ]; then
  echo "OKF staleness check failed:" >&2
  for msg in "${blocked[@]}"; do
    echo "  - $msg" >&2
  done
  echo "" >&2
  echo "Run the okf-staleness-fix skill (if using Claude Code) to update the concept(s), then recommit." >&2
  exit 1
fi

exit 0
