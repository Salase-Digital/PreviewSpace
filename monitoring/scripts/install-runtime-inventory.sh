#!/bin/sh
set -eu

sudo -n bash -s -- "$(cd -- "$(dirname -- "$0")" && pwd)" <<'RUNTIME_INVENTORY'
set -eu
test "$(hostname -s)" = ps-runtime01
exporter=prometheus-node-exporter.service
systemctl is-active --quiet "$exporter"
expected='/usr/bin/prometheus-node-exporter --web.listen-address=192.168.0.12:9100'
systemctl show "$exporter" -p ExecStart --value | grep -Fq "argv[]=$expected ;"
routes=/home/ubuntu/previewspace-traefik-https/routes
test -d "$routes"
collector=/usr/local/lib/previewspace/runtime-inventory.py
metrics=/var/lib/node_exporter/textfile_collector/runtime-inventory.prom
service=/etc/systemd/system/previewspace-runtime-inventory.service
timer=/etc/systemd/system/previewspace-runtime-inventory.timer
dropin=/etc/systemd/system/prometheus-node-exporter.service.d/zz-previewspace-inventory.conf
for file in "$collector" "$metrics" "$service" "$timer" "$dropin"; do
    if test -e "$file" || test -L "$file"; then
        printf 'Already exists: %s\n' "$file" >&2
        exit 1
    fi
done
install -d -m 0755 "$(dirname "$collector")" "$(dirname "$metrics")"
install -m 0644 "$1/runtime-inventory.py" "$collector"
chmod 0644 "$collector"
python3 "$collector" --routes "$routes" --output "$metrics"
cat > "$service" <<'UNIT'
[Unit]
Description=Publish PreviewSpace runtime inventory metrics
After=docker.service

[Service]
Type=oneshot
ExecStart=/usr/bin/python3 /usr/local/lib/previewspace/runtime-inventory.py --routes /home/ubuntu/previewspace-traefik-https/routes --output /var/lib/node_exporter/textfile_collector/runtime-inventory.prom
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=read-only
PrivateTmp=yes
PrivateNetwork=yes
ReadWritePaths=/var/lib/node_exporter/textfile_collector
UNIT
cat > "$timer" <<'UNIT'
[Unit]
Description=Refresh PreviewSpace runtime inventory

[Timer]
OnBootSec=15s
OnUnitActiveSec=15s
AccuracySec=1s

[Install]
WantedBy=timers.target
UNIT
cat > "$dropin" <<EOF
[Service]
ExecStart=
ExecStart=$expected --collector.textfile.directory=$(dirname "$metrics")
EOF
systemctl daemon-reload
if ! systemctl restart "$exporter" || ! systemctl is-active --quiet "$exporter"; then
    rm -f -- "$dropin"
    systemctl daemon-reload
    systemctl restart "$exporter"
    echo 'Node Exporter restart failed. Original command restored.' >&2
    exit 1
fi
systemctl start previewspace-runtime-inventory.service
systemctl enable --now previewspace-runtime-inventory.timer
systemctl is-active "$exporter" previewspace-runtime-inventory.timer
grep -E '^previewspace_(docker_running_containers|runtime_registered_previews) ' "$metrics"
RUNTIME_INVENTORY
