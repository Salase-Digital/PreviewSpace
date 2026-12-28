#!/usr/bin/env bash
# Isolated tests for the T14 query and polling helpers; requires jq and bash.
set -euo pipefail
cd "$(dirname "$0")"
source <(sed -n '/^PROM=/,/^\[\[ -f .env \]\]/{ /^\[\[ -f .env \]\]/d; p; }' t14-trial.sh)

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mode=transition
sleep() { :; }
curl() {
  case "$mode" in
    transition)
      if [[ ! -f "$tmp/polled" ]]; then touch "$tmp/polled"; val=0; else val=1; fi
      printf '{"status":"success","data":{"resultType":"vector","result":[{"value":[0,"%s"]}]}}' "$val" ;;
    mismatch) printf '%s' '{"status":"success","data":{"resultType":"vector","result":[{"value":[0,"0"]}]}}' ;;
    multiple) printf '%s' '{"status":"success","data":{"resultType":"vector","result":[{"value":[0,"1"]},{"value":[0,"1"]}]}}' ;;
    failure) return 22 ;;
    alerts) printf '%s' '{"status":"success","data":{"alerts":[{"labels":{"alertname":"PreviewUnreachable","pr":"1"},"state":"firing"},{"labels":{"alertname":"PreviewUnreachable","pr":"2"},"state":"pending"}]}}' ;;
    targets) printf '%s' '{"status":"success","data":{"activeTargets":[{"labels":{"job":"previews","pr":"1"}},{"labels":{"job":"previews","pr":"2"}},{"labels":{"job":"hosts","pr":"2"}}]}}' ;;
    bad_targets) printf '%s' '{"status":"success","data":{}}' ;;
  esac
}
wait_until 10 metric_equals 'test' 1
[[ -f "$tmp/polled" ]]
echo 'PASS: polling re-reads until the value changes'
mode=mismatch
if wait_until 10 metric_equals 'test' 1; then exit 1; else [[ $? == 1 ]]; fi
echo 'PASS: persistent mismatch times out'
mode=multiple
if metric_equals 'test' 1; then exit 1; else [[ $? == 2 ]]; fi
echo 'PASS: multiple series fail explicitly'
mode=failure
if wait_until 10 metric_equals 'test' 1; then exit 1; else [[ $? == 2 ]]; fi
echo 'PASS: query failure fails explicitly'
mode=alerts
alerts_equal '2:pending'
echo 'PASS: alerts are limited to PR 2'
mode=targets
target_count_equals 1
echo 'PASS: active target count is limited to preview PR 2'
mode=bad_targets
if target_count_equals 0; then exit 1; else [[ $? != 0 ]]; fi
echo 'PASS: malformed target responses fail explicitly'
