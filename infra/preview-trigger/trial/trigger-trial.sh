#!/usr/bin/env bash
# Trial of the protected start action with a real local Jenkins and a browser.
# Needs Docker, OpenSSL and Playwright with Chromium.
# Usage: trigger-trial.sh [screenshot-directory]
set -euo pipefail
screenshots=${1:+$(realpath "$1")}
cd "$(dirname "${BASH_SOURCE[0]}")"

TRIAL_SECRETS=$(mktemp -d)
# Jenkins API tokens have the form "11" plus 32 hexadecimal characters.
TRIAL_TOKEN=11$(openssl rand -hex 16)
export TRIAL_SECRETS TRIAL_TOKEN
export JENKINS_URL=http://jenkins:8080 JENKINS_JOB=pr-preview-build JENKINS_USER=preview-trigger ALLOWED_PRS=36,37,38

compose() { docker compose -f compose.trial.yml "$@"; }
cleanup() {
  compose down --volumes >/dev/null 2>&1 || true
  rm -rf -- "$TRIAL_SECRETS"
}
trap cleanup EXIT

if [ "${TRIGGER_IMAGE_READY:-}" != 1 ]; then compose build -q trigger; fi
printf '%s\n' "$TRIAL_TOKEN" > "$TRIAL_SECRETS/jenkins_token"
user=$(docker run --rm previewspace-trigger:local python trigger.py new-user trial)
TRIAL_PASSWORD=$(sed -n 's/^Password: //p' <<< "$user")
export TRIAL_PASSWORD
sed -n 's/^Line for the users file: //p' <<< "$user" > "$TRIAL_SECRETS/users"
chmod 755 "$TRIAL_SECRETS"
chmod 644 "$TRIAL_SECRETS"/*

compose up -d --no-build --wait >/dev/null 2>&1
ready=
for _ in $(seq 60); do
  if compose exec -T jenkins curl -fsS -o /dev/null -u "preview-trigger:$TRIAL_TOKEN" \
    http://127.0.0.1:8080/job/pr-preview-build/api/json 2>/dev/null; then ready=1; break; fi
  sleep 1
done
if [ -z "$ready" ]; then echo "Jenkins did not start" >&2; exit 1; fi

status=0
node browser-trial.js ${screenshots:+"$screenshots"} || status=1
# The token must not appear in the service log.
if compose logs trigger 2>&1 | grep -qF -e "$TRIAL_TOKEN" -e "$TRIAL_PASSWORD"; then
  echo "Secret found in the log"
  status=1
fi
compose logs --no-log-prefix trigger 2>&1 | grep user=
exit "$status"
