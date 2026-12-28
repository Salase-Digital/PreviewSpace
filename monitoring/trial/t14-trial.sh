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

value() {
  local response
  response=$(curl -fsS --get "$PROM/api/v1/query" --data-urlencode "query=$1") || return 2
  jq -er 'if .status != "success" or .data.resultType != "vector" then error("invalid query response")
    elif (.data.result | length) == 0 then "none"
    elif (.data.result | length) == 1 then .data.result[0].value[1]
    else error("query returned multiple series") end' <<<"$response" || return 2
}
alerts() { curl -fsS "$PROM/api/v1/alerts" | jq -er 'if .status != "success" then error("alerts query failed") else [.data.alerts[] | select(.labels.alertname=="PreviewUnreachable" and .labels.pr=="2") | "\(.labels.pr):\(.state)"] | join(",") end'; }
target_count() { curl -fsS "$PROM/api/v1/targets?state=active" | jq -er 'if .status != "success" or (.data.activeTargets | type) != "array" then error("targets query failed") else [.data.activeTargets[] | select(.labels.job=="previews" and .labels.pr=="2")] | length end'; }
metric_equals() { local actual; actual=$(value "$1") || return 2; [[ "$actual" == "$2" ]]; }
alerts_equal() { local actual; actual=$(alerts) || return 2; [[ "$actual" == "$1" ]]; }
target_count_equals() { local actual; actual=$(target_count) || return 2; [[ "$actual" == "$1" ]]; }
prom_ready() { curl -fsS "$PROM/-/ready" >/dev/null 2>&1 || return 1; }
check() { # check <description> <expected> <actual>
  if [[ "$2" == "$3" ]]; then echo "| $1 | $2 | $3 | passed |"; OK=$((OK+1));
  else echo "| $1 | $2 | $3 | FAILED |"; FAIL=$((FAIL+1)); fi; }
check_metric() { local actual; actual=$(value "$3") || { echo "Metric query failed: $3" >&2; exit 2; }; check "$1" "$2" "$actual"; }
check_alerts() { local actual; actual=$(alerts) || { echo "Alerts query failed" >&2; exit 2; }; check "$1" "$2" "$actual"; }
check_targets() { local actual; actual=$(target_count) || { echo "Targets query failed" >&2; exit 2; }; check "$1" "$2" "$actual"; }
wait_until() { # wait_until <max-seconds> <command...>
  local max=$1; shift; local t=0
  local status
  while true; do
    if "$@"; then return 0; else status=$?; fi
    if [[ $status -gt 1 ]]; then echo "Query failed while waiting: $*" >&2; return "$status"; fi
    sleep 5; t=$((t+5)); [[ $t -ge $max ]] && return 1
  done; }

[[ -f .env ]] || { echo "Create monitoring/.env first (see .env.example)"; exit 1; }
echo "Starting monitoring stack and fake previews..." >&2
docker compose up -d >&2
docker compose -f trial/compose.trial.yml up -d >&2
wait_until 90 prom_ready

$TARGETS add 1 http://trial-pr-1/health 1111111aaaaaaa >&2
$TARGETS add 2 http://trial-pr-2/health 2222222bbbbbbb >&2

echo "## T14 - local trial $(date -u +%Y-%m-%dT%H:%MZ)"
echo
echo "| Step | Expected | Actual | Result |"
echo "| --- | --- | --- | --- |"

wait_until 90 metric_equals 'previewspace:active_previews:count' 2 || { status=$?; [[ $status == 1 ]] || exit "$status"; }
wait_until 60 metric_equals 'probe_success{pr="2"}' 1 || { status=$?; [[ $status == 1 ]] || exit "$status"; }
check_metric "1. Two previews: number active" 2 'previewspace:active_previews:count'
check_metric "1. PR 1 reachable (probe_success)" 1 'probe_success{pr="1"}'
check_metric "1. PR 2 reachable (probe_success)" 1 'probe_success{pr="2"}'
check_targets "1. PR 2 active target" 1

echo "Stopping container of PR 2 (outage)..." >&2
docker stop trial-pr-2 >&2
wait_until 60 metric_equals 'probe_success{pr="2"}' 0 || { status=$?; [[ $status == 1 ]] || exit "$status"; }
check_metric "2. Outage PR 2: probe_success" 0 'probe_success{pr="2"}'
check_metric "2. Outage PR 2: exporter scrape (up)" 1 'up{job="previews",pr="2"}'
wait_until 120 alerts_equal "2:firing" || { status=$?; [[ $status == 1 ]] || exit "$status"; }
check_alerts "2. Outage PR 2: alert PreviewUnreachable" "2:firing"
check_metric "2. PR 1 stays reachable" 1 'probe_success{pr="1"}'

echo "Deliberately cleaning up PR 2 (container + target)..." >&2
docker compose -f trial/compose.trial.yml rm -fsv pr-2 >&2
$TARGETS remove 2 >&2
wait_until 90 metric_equals 'probe_success{pr="2"}' none || { status=$?; [[ $status == 1 ]] || exit "$status"; }
wait_until 90 metric_equals 'up{job="previews",pr="2"}' none || { status=$?; [[ $status == 1 ]] || exit "$status"; }
wait_until 90 target_count_equals 0 || { status=$?; [[ $status == 1 ]] || exit "$status"; }
wait_until 60 alerts_equal "" || { status=$?; [[ $status == 1 ]] || exit "$status"; }
wait_until 60 metric_equals 'previewspace:active_previews:count' 1 || { status=$?; [[ $status == 1 ]] || exit "$status"; }
check_metric "3. Cleaned up: target PR 2 gone" none 'probe_success{pr="2"}'
check_metric "3. Cleaned up: PR 2 scrape series gone" none 'up{job="previews",pr="2"}'
check_targets "3. Cleaned up: PR 2 active targets" 0
check_alerts "3. Cleaned up: no alert anymore" ""
check_metric "3. Cleaned up: number active" 1 'previewspace:active_previews:count'
check_metric "3. PR 1 stays reachable" 1 'probe_success{pr="1"}'

echo
echo "Result: $OK passed, $FAIL failed."
[[ $FAIL -eq 0 ]]
