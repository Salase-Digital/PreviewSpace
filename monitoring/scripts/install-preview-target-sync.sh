#!/bin/sh
set -eu

sudo -n bash -s -- "$(cd -- "$(dirname -- "$0")" && pwd)" <<'PREVIEW_SYNC'
set -eu
test "$(hostname -s)" = ps-monitor01
container=previewspace-monitoring-prometheus-1
targets=$(docker inspect "$container" --format '{{range .Mounts}}{{if eq .Destination "/etc/prometheus/targets"}}{{.Source}}{{end}}{{end}}')
expected=/home/ubuntu/source/PreviewSpace/monitoring/targets
test "$targets" = "$expected"
test -f "$targets/hosts/runtime.yml"
test -d "$targets/previews"
curl -fsS --max-time 5 http://127.0.0.1:9090/-/ready >/dev/null
if find "$targets/previews" -maxdepth 1 -name '*.json' -print -quit | grep -q .; then
    echo 'Existing preview targets found. Check ownership before activating reconciliation.' >&2
    exit 1
fi
sync=/usr/local/lib/previewspace/sync-runtime-preview-targets.py
output="$targets/previews/runtime-inventory.json"
service=/etc/systemd/system/previewspace-runtime-preview-sync.service
timer=/etc/systemd/system/previewspace-runtime-preview-sync.timer
for file in "$sync" "$output" "$service" "$timer"; do
    if test -e "$file" || test -L "$file"; then
        printf 'Already exists: %s\n' "$file" >&2
        exit 1
    fi
done
install -d -m 0755 "$(dirname "$sync")"
pending=$(mktemp)
trap 'rm -f -- "$pending"' EXIT
install -m 0644 "$1/sync-runtime-preview-targets.py" "$pending"
python3 "$pending" --output "$output"
install -m 0644 "$pending" "$sync"

cat > "$service" <<EOF
[Unit]
Description=Reconcile the PreviewSpace preview healthcheck targets
After=docker.service

[Service]
Type=oneshot
ExecStart=/usr/bin/python3 $sync --output $output
NoNewPrivileges=yes
ProtectSystem=strict
PrivateTmp=yes
ReadWritePaths=$targets/previews
EOF

cat > "$timer" <<'UNIT'
[Unit]
Description=Refresh PreviewSpace preview healthcheck targets

[Timer]
OnBootSec=20s
OnUnitActiveSec=15s
AccuracySec=1s

[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload
systemctl start previewspace-runtime-preview-sync.service
systemctl enable --now previewspace-runtime-preview-sync.timer
systemctl is-active previewspace-runtime-preview-sync.timer
printf 'Preview inventory registered: %s\n' "$output"
cat "$output"
PREVIEW_SYNC
