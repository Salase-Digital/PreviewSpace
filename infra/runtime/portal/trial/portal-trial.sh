#!/usr/bin/env bash
# Trial of the portal routes on an isolated local stack, including the rollback.
# Usage: portal-trial.sh [--keep]
#   --keep  leave the stack running for browser-trial.js
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

HOST=previewspace-salase.duckdns.org
export TRIAL_PORT=${TRIAL_PORT:-18443}
export STABLE_COMMIT=1111111111111111111111111111111111111111
export PR_COMMIT=3232323232323232323232323232323232323232
TRIAL_ROUTES=$(mktemp -d)
export TRIAL_ROUTES
chmod 755 "$TRIAL_ROUTES"
BASE="https://$HOST:$TRIAL_PORT"
KEEP=${1:-}
failed=0

compose() { docker compose -f compose.trial.yml "$@"; }
get() { curl -sk --noproxy "$HOST" --max-time 4 --resolve "$HOST:$TRIAL_PORT:127.0.0.1" "$@"; }
status() { get -o /dev/null -w '%{http_code}' "$BASE$1"; }

cleanup() {
  compose down --volumes >/dev/null 2>&1
  rm -rf -- "$TRIAL_ROUTES"
}

# Copy next to the target first, so Traefik never reads a partial file.
install_route() {
  install -m 644 "$1" "$TRIAL_ROUTES/.new"
  mv -f "$TRIAL_ROUTES/.new" "$TRIAL_ROUTES/$2"
}

# Use the real route generator of the preview lifecycle.
pr_route() {
  python3 -B -c '
import sys
sys.path.insert(0, "../../app")
import preview
sys.stdout.buffer.write(preview.route_bytes(sys.argv[1], sys.argv[2]))
' "$1" "previewspace-$1-$2" > "$TRIAL_ROUTES/.pr" || exit 1
  install_route "$TRIAL_ROUTES/.pr" "$1.yml"
  rm -f "$TRIAL_ROUTES/.pr"
}

check() {
  local label=$1 expected=$2 actual
  shift 2
  # Route changes need a moment to load.
  for _ in $(seq 20); do
    actual=$("$@")
    [ "$actual" = "$expected" ] && break
    sleep 0.5
  done
  if [ "$actual" = "$expected" ]; then
    echo "| $label | $expected | $actual | PASS |"
  else
    echo "| $label | $expected | $actual | FAIL |"
    failed=1
  fi
}

shows() {
  local page
  page=$(get "$BASE$1")
  case $page in
    *"<strong>$STABLE_COMMIT</strong>"*) echo "app stable" ;;
    *"<strong>$PR_COMMIT</strong>"*) echo "app PR" ;;
    *'id="pr-number"'*) echo "homepage" ;;
    *) echo "other" ;;
  esac
}
health() { get "$BASE$1" | tr -d ' \n'; }
redirect() { get -o /dev/null -w '%{http_code} %{redirect_url}' "$BASE$1"; }
router_errors() {
  compose exec -T traefik wget -qO- http://127.0.0.1:8080/api/http/routers |
    python3 -c 'import json, sys; print(sum(r["status"] != "enabled" for r in json.load(sys.stdin)))'
}
priorities() {
  compose exec -T traefik wget -qO- http://127.0.0.1:8080/api/http/routers | python3 -c '
import json, sys
routers = {r["name"].split("@")[0]: r["priority"] for r in json.load(sys.stdin)}
names = ("preview", "portal", "demo", "demo-slash", "pr-32")
print(" ".join(f"{name}={routers.get(name)}" for name in names))'
}

stylesheet_status() {
  local asset
  asset=$(get "$BASE$1" | sed -nE 's#.*href="(assets/[^"]+/style\.css)".*#\1#p')
  test -n "$asset" || return 1
  status "$1$asset"
}

existing_routes() {
  check "$1: /health" '{"status":"ok"}' health /health
  check "$1: app stylesheet" 200 stylesheet_status "$2"
  check "$1: /pr-32/" "app PR" shows /pr-32/
  check "$1: /pr-32/health" '{"status":"ok"}' health /pr-32/health
  check "$1: absent PR health" 404 status /pr-999998/health
}

if [ "$KEEP" != "--keep" ]; then trap cleanup EXIT; fi

install_route ../../traefik/routes/preview.yml preview.yml
pr_route pr-32 000000000032
for number in 900500 900302 900200 900201 900002 900012; do
  pr_route "pr-$number" 000000000001
done

compose config --quiet || exit 1
compose up -d --wait --quiet-pull || exit 1

echo "| Check | Expected | Actual | Result |"
echo "| --- | --- | --- | --- |"

check "Before: /" "app stable" shows /
check "Before: /demo/" 404 status /demo/
existing_routes "Before" /

install_route ../../traefik/routes/portal.yml portal.yml
check "Portal: /" homepage shows /
check "Portal: / with query" homepage shows "/?source=test"
check "Portal: stylesheet" 200 status /portal-assets/portal.css
check "Portal: script" 200 status /portal-assets/portal.js
check "Portal: unknown asset" 404 status /portal-assets/missing.js
check "Portal: /demo/" "app stable" shows /demo/
check "Portal: /demo/health" '{"status":"ok"}' health /demo/health
check "Portal: /demo" "302 $BASE/demo/" redirect /demo
check "Portal: /demo with query" "302 $BASE/demo/?a=1" redirect "/demo?a=1"
check "Portal: /demolition" 404 status /demolition
check "Portal: routers with errors" 0 router_errors
check "Portal: priorities" "preview=39 portal=100 demo=100 demo-slash=100 pr-32=100" priorities
existing_routes "Portal" /demo/

rm "$TRIAL_ROUTES/pr-32.yml"
check "Preview removed: /pr-32/health" 404 status /pr-32/health
pr_route pr-32 000000000032
check "Preview deployed: /pr-32/" "app PR" shows /pr-32/

rm "$TRIAL_ROUTES/portal.yml"
check "Rollback: /" "app stable" shows /
check "Rollback: /demo/" 404 status /demo/
compose stop portal >/dev/null 2>&1
check "Rollback, portal stopped: /" "app stable" shows /
existing_routes "Rollback, portal stopped" /

if [ "$KEEP" = "--keep" ]; then
  compose up -d --wait >/dev/null 2>&1
  install_route ../../traefik/routes/portal.yml portal.yml
  check "Portal restored: /" homepage shows /
  echo
  echo "Stack is running on $BASE"
  echo "Routes: $TRIAL_ROUTES"
  echo "Stop: docker compose -p previewspace-portal-trial down --volumes"
fi
exit "$failed"
