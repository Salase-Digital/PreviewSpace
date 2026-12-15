#!/usr/bin/env bash
# Beheert monitoringtargets voor previews volgens het targetcontract
# (docs/12-monitoring-meetplan.md, sectie 4).
#
#   preview-target.sh add <pr-nummer> <health-url> <commit-sha>
#   preview-target.sh remove <pr-nummer>
#   preview-target.sh list
#
# De previewlifecycle (Lars, P09) roept "add" aan na een geslaagde deployment
# en "remove" bij cleanup. Beide zijn idempotent: herhalen is veilig.
# Doelmap via TARGET_DIR (standaard: monitoring/targets/previews naast dit script).
set -euo pipefail

TARGET_DIR="${TARGET_DIR:-$(cd "$(dirname "$0")/.." && pwd)/targets/previews}"

fout() { echo "fout: $*" >&2; exit 1; }
controleer_pr() { [[ "$1" =~ ^[0-9]{1,6}$ ]] || fout "PR-nummer moet numeriek zijn: '$1'"; }

case "${1:-}" in
  add)
    [[ $# -eq 4 ]] || fout "gebruik: $0 add <pr-nummer> <health-url> <commit-sha>"
    pr="$2"; url="$3"; commit="$4"
    controleer_pr "$pr"
    [[ "$url" =~ ^https?://[A-Za-z0-9._:/-]+$ ]] || fout "ongeldige health-URL: '$url'"
    [[ "$commit" =~ ^[0-9a-f]{7,40}$ ]] || fout "commit moet een hex-SHA zijn: '$commit'"
    mkdir -p "$TARGET_DIR"
    tmp="$(mktemp "$TARGET_DIR/.pr-$pr.XXXXXX")"
    # Atomisch schrijven (tmp + mv), zodat Prometheus nooit een half bestand leest.
    # Het tijdelijke bestand begint met een punt en matcht *.json dus niet.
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
    echo "target voor PR $pr ingesteld: $url (commit ${commit:0:12})"
    ;;
  remove)
    [[ $# -eq 2 ]] || fout "gebruik: $0 remove <pr-nummer>"
    controleer_pr "$2"
    rm -f "$TARGET_DIR/pr-$2.json"
    echo "target voor PR $2 verwijderd (of was al weg)"
    ;;
  list)
    shopt -s nullglob
    for f in "$TARGET_DIR"/pr-*.json; do echo "$(basename "$f"): $(tr -d '\n ' < "$f")"; done
    ;;
  *)
    fout "gebruik: $0 {add|remove|list} ..."
    ;;
esac
