#!/bin/sh
set -eu
# Run only inside a dedicated disposable Docker-in-Docker engine.
test "${DISPOSABLE_DOCKER_ENGINE:-}" = yes || { echo 'Dedicated disposable engine required' >&2; exit 1; }
if docker inspect inventory-prom >/dev/null 2>&1 || docker volume inspect inventory-data >/dev/null 2>&1; then
  echo 'Test resources already exist; refusing to overwrite them' >&2; exit 1
fi
mkdir -p /lab/targets
cat > /lab/prometheus.yml <<'EOF'
global:
  scrape_interval: 2s
  evaluation_interval: 2s
scrape_configs:
  - job_name: prometheus
    static_configs:
      - targets: ['localhost:9090']
  - job_name: previews
    file_sd_configs:
      - files: ['/etc/prometheus/targets/*.json']
        refresh_interval: 2s
EOF
printf '%s\n' '[{"targets":["localhost:9090"],"labels":{"pr":"1"}}]' > /lab/targets/1.json
printf '%s\n' '[{"targets":["localhost:9090"],"labels":{"pr":"2"}}]' > /lab/targets/2.json
docker run -d --name inventory-prom -v /lab/prometheus.yml:/etc/prometheus/prometheus.yml:ro -v /lab/targets:/etc/prometheus/targets:ro -v inventory-data:/prometheus prom/prometheus:v3.17.0 >/dev/null
query() { wget -qO- "http://$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' inventory-prom):9090/api/v1/query?query=$1"; echo; }
sleep 12
echo 'BEFORE pool targets'; query 'prometheus_target_scrape_pool_targets%7Bscrape_job%3D%22previews%22%7D'
echo 'BEFORE up'; query 'up%7Bjob%3D%22previews%22%7D'
docker stop inventory-prom >/dev/null
rm /lab/targets/2.json
docker start inventory-prom >/dev/null
sleep 4
echo 'AFTER pool targets'; query 'prometheus_target_scrape_pool_targets%7Bscrape_job%3D%22previews%22%7D'
echo 'AFTER up'; query 'up%7Bjob%3D%22previews%22%7D'
echo 'AFTER start'; query 'process_start_time_seconds%7Bjob%3D%22prometheus%22%7D'
echo 'AFTER targets API'; wget -qO- "http://$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' inventory-prom):9090/api/v1/targets?state=active"; echo
sleep 20
echo 'SETTLED pool targets'; query 'prometheus_target_scrape_pool_targets%7Bjob%3D%22prometheus%22%2Cscrape_job%3D%22previews%22%7D'
echo 'SETTLED up'; query 'up%7Bjob%3D%22previews%22%7D'
echo 'SETTLED up after current process start'; query 'up%7Bjob%3D%22previews%22%7D%20and%20on%28%29%20%28timestamp%28up%7Bjob%3D%22previews%22%7D%29%20%3E%20on%28%29%20group_left%20process_start_time_seconds%7Bjob%3D%22prometheus%22%7D%29'
echo 'SETTLED targets API'; wget -qO- "http://$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' inventory-prom):9090/api/v1/targets?state=active"; echo
