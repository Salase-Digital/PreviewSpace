#!/usr/bin/env bash
# Manages monitoring targets for previews according to the target contract
# (docs/12-monitoring-meetplan.md, section 4).
#
#   preview-target.sh add <pr-number> <health-url> <commit-sha>
#   preview-target.sh remove <pr-number>
#   preview-target.sh list
#
# The preview lifecycle (Lars, P09) calls "add" after a successful deployment
# and "remove" on cleanup. Both are idempotent: repeating them is safe.
# Target directory via TARGET_DIR (default: monitoring/targets/previews next to this script).
set -euo pipefail

TARGET_DIR="${TARGET_DIR:-$(cd "$(dirname "$0")/.." && pwd)/targets/previews}"

fail() { echo "error: $*" >&2; exit 1; }
check_pr() { [[ "$1" =~ ^[0-9]{1,6}$ ]] || fail "PR number must be numeric: '$1'"; }

case "${1:-}" in
  add)
    [[ $# -eq 4 ]] || fail "usage: $0 add <pr-number> <health-url> <commit-sha>"
    pr="$2"; url="$3"; commit="$4"
    check_pr "$pr"
    [[ "$url" =~ ^https?://[A-Za-z0-9._:/-]+$ ]] || fail "invalid health URL: '$url'"
    [[ "$commit" =~ ^[0-9a-f]{7,40}$ ]] || fail "commit must be a hex SHA: '$commit'"
    mkdir -p "$TARGET_DIR"
    tmp="$(mktemp "$TARGET_DIR/.pr-$pr.XXXXXX")"
    # Write atomically (tmp + mv), so Prometheus never reads a half-written file.
    # The temporary file starts with a dot and therefore does not match *.json.
    cat > "$tmp" <<JSON
[
  {
    "targets": ["$url"],
    "labels": { "pr": "$pr", "commit": "${commit:0:12}" }
  }
]
JSON
    chmod 644 "$tmp"
    mv -f "$tmp" "$TARGET_DIR/pr-$pr.json"
    echo "target for PR $pr set: $url (commit ${commit:0:12})"
    ;;
  remove)
    [[ $# -eq 2 ]] || fail "usage: $0 remove <pr-number>"
    check_pr "$2"
    rm -f "$TARGET_DIR/pr-$2.json"
    echo "target for PR $2 removed (or was already gone)"
    ;;
  list)
    shopt -s nullglob
    for f in "$TARGET_DIR"/pr-*.json; do echo "$(basename "$f"): $(tr -d '\n ' < "$f")"; done
    ;;
  *)
    fail "usage: $0 {add|remove|list} ..."
    ;;
esac
