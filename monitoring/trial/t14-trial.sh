#!/usr/bin/env bash
# Local trial T14 (validation plan): an outage is visible, and a deliberately
# cleaned-up preview leaves no lingering failing target behind.
# Requires: Docker with Compose, curl, jq. Run from monitoring/:
#   ./trial/t14-trial.sh
# Leaves the monitoring stack running afterwards; cleanup: see README.
set -euo pipefail
cd "$(dirname "$0")/.."

PROM="${PROM_URL:-http://127.0.0.1:9090}"
TARGETS="./scripts/preview-target.sh"
OK=0; FAIL=0

q() { curl -fsS --get "$PROM/api/v1/query" --data-urlencode "query=$1" | jq -r '.data.result'; }
value() { q "$1" | jq -r 'if length==0 then "none" else .[0].value[1] end'; }
alerts() { curl -fsS "$PROM/api/v1/alerts" | jq -r '[.data.alerts[] | select(.labels.alertname=="PreviewUnreachable") | "\(.labels.pr):\(.state)"] | join(",")'; }
check() { # check <description> <expected> <actual>
  if [[ "$2" == "$3" ]]; then echo "| $1 | $2 | $3 | passed |"; OK=$((OK+1));
  else echo "| $1 | $2 | $3 | FAILED |"; FAIL=$((FAIL+1)); fi; }
wait_until() { # wait_until <max-seconds> <command...>
  local max=$1; shift; local t=0
  until "$@" >/dev/null 2>&1; do sleep 5; t=$((t+5)); [[ $t -ge $max ]] && return 1; done; }

[[ -f .env ]] || { echo "Create monitoring/.env first (see .env.example)"; exit 1; }
echo "Starting monitoring stack and fake previews..." >&2
docker compose up -d >&2
docker compose -f trial/compose.trial.yml up -d >&2
wait_until 90 curl -fsS "$PROM/-/ready"

$TARGETS add 1 http://trial-pr-1/health 1111111aaaaaaa >&2
$TARGETS add 2 http://trial-pr-2/health 2222222bbbbbbb >&2

echo "## T14 - local trial $(date -u +%Y-%m-%dT%H:%MZ)"
echo
echo "| Step | Expected | Actual | Result |"
echo "| --- | --- | --- | --- |"

wait_until 90 test "$(value 'previewspace:active_previews:count')" = 2 || true
wait_until 60 test "$(value 'probe_success{pr="2"}')" = 1 || true
check "1. Two previews: number active" 2 "$(value 'previewspace:active_previews:count')"
check "1. PR 1 reachable (probe_success)" 1 "$(value 'probe_success{pr="1"}')"
check "1. PR 2 reachable (probe_success)" 1 "$(value 'probe_success{pr="2"}')"

echo "Stopping container of PR 2 (outage)..." >&2
docker stop trial-pr-2 >&2
wait_until 60 test "$(value 'probe_success{pr="2"}')" = 0 || true
check "2. Outage PR 2: probe_success" 0 "$(value 'probe_success{pr="2"}')"
wait_until 120 test "$(alerts)" = "2:firing" || true
check "2. Outage PR 2: alert PreviewUnreachable" "2:firing" "$(alerts)"
check "2. PR 1 stays reachable" 1 "$(value 'probe_success{pr="1"}')"

echo "Deliberately cleaning up PR 2 (container + target)..." >&2
docker compose -f trial/compose.trial.yml rm -fsv pr-2 >&2
$TARGETS remove 2 >&2
wait_until 90 test "$(value 'probe_success{pr="2"}')" = none || true
wait_until 60 test -z "$(alerts)" || true
check "3. Cleaned up: target PR 2 gone" none "$(value 'probe_success{pr="2"}')"
check "3. Cleaned up: no alert anymore" "" "$(alerts)"
check "3. Cleaned up: number active" 1 "$(value 'previewspace:active_previews:count')"
check "3. PR 1 stays reachable" 1 "$(value 'probe_success{pr="1"}')"

echo
echo "Result: $OK passed, $FAIL failed."
[[ $FAIL -eq 0 ]]
