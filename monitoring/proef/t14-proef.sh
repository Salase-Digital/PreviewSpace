#!/usr/bin/env bash
# Lokale proef T14 (validatieplan): storing zichtbaar, en een bewust opgeruimde
# preview laat geen blijvend fouttarget achter.
# Vereist: Docker met Compose, curl, jq. Draai vanuit monitoring/:
#   ./proef/t14-proef.sh
# Laat de monitoringstack draaien na afloop; opruimen: zie README.
set -euo pipefail
cd "$(dirname "$0")/.."

PROM="${PROM_URL:-http://127.0.0.1:9090}"
TARGETS="./scripts/preview-target.sh"
OK=0; FOUT=0

q() { curl -fsS --get "$PROM/api/v1/query" --data-urlencode "query=$1" | jq -r '.data.result'; }
waarde() { q "$1" | jq -r 'if length==0 then "geen" else .[0].value[1] end'; }
alerts() { curl -fsS "$PROM/api/v1/alerts" | jq -r '[.data.alerts[] | select(.labels.alertname=="PreviewOnbereikbaar") | "\(.labels.pr):\(.state)"] | join(",")'; }
check() { # check <omschrijving> <verwacht> <werkelijk>
  if [[ "$2" == "$3" ]]; then echo "| $1 | $2 | $3 | geslaagd |"; OK=$((OK+1));
  else echo "| $1 | $2 | $3 | MISLUKT |"; FOUT=$((FOUT+1)); fi; }
wacht_tot() { # wacht_tot <max-seconden> <commando...>
  local max=$1; shift; local t=0
  until "$@" >/dev/null 2>&1; do sleep 5; t=$((t+5)); [[ $t -ge $max ]] && return 1; done; }

[[ -f .env ]] || { echo "Maak eerst monitoring/.env aan (zie .env.example)"; exit 1; }
echo "Start monitoringstack en nep-previews..." >&2
docker compose up -d >&2
docker compose -f proef/compose.proef.yml up -d >&2
wacht_tot 90 curl -fsS "$PROM/-/ready"

$TARGETS add 1 http://proef-pr-1/health 1111111aaaaaaa >&2
$TARGETS add 2 http://proef-pr-2/health 2222222bbbbbbb >&2

echo "## T14 - lokale proef $(date -u +%Y-%m-%dT%H:%MZ)"
echo
echo "| Stap | Verwacht | Werkelijk | Resultaat |"
echo "| --- | --- | --- | --- |"

wacht_tot 90 test "$(waarde 'previewspace:actieve_previews:count')" = 2 || true
wacht_tot 60 test "$(waarde 'probe_success{pr="2"}')" = 1 || true
check "1. Twee previews: aantal actief" 2 "$(waarde 'previewspace:actieve_previews:count')"
check "1. PR 1 bereikbaar (probe_success)" 1 "$(waarde 'probe_success{pr="1"}')"
check "1. PR 2 bereikbaar (probe_success)" 1 "$(waarde 'probe_success{pr="2"}')"

echo "Stop container van PR 2 (storing)..." >&2
docker stop proef-pr-2 >&2
wacht_tot 60 test "$(waarde 'probe_success{pr="2"}')" = 0 || true
check "2. Storing PR 2: probe_success" 0 "$(waarde 'probe_success{pr="2"}')"
wacht_tot 120 test "$(alerts)" = "2:firing" || true
check "2. Storing PR 2: alert PreviewOnbereikbaar" "2:firing" "$(alerts)"
check "2. PR 1 blijft bereikbaar" 1 "$(waarde 'probe_success{pr="1"}')"

echo "Ruim PR 2 bewust op (container + target)..." >&2
docker compose -f proef/compose.proef.yml rm -fsv pr-2 >&2
$TARGETS remove 2 >&2
wacht_tot 90 test "$(waarde 'probe_success{pr="2"}')" = geen || true
wacht_tot 60 test -z "$(alerts)" || true
check "3. Opgeruimd: target PR 2 weg" geen "$(waarde 'probe_success{pr="2"}')"
check "3. Opgeruimd: geen alert meer" "" "$(alerts)"
check "3. Opgeruimd: aantal actief" 1 "$(waarde 'previewspace:actieve_previews:count')"
check "3. PR 1 blijft bereikbaar" 1 "$(waarde 'probe_success{pr="1"}')"

echo
echo "Resultaat: $OK geslaagd, $FOUT mislukt."
[[ $FOUT -eq 0 ]]
