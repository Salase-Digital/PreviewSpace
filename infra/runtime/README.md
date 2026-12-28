# Publieke preview op ps-runtime01

De geteste opstelling gebruikt één Traefik-proxy en één appcontainer. De app zit uitsluitend op het interne netwerk en publiceert zelf geen poorten. De [homepage met previewzoeker](portal/README.md) is een aparte service met een eigen uitrol- en terugzetprocedure.

1. Maak bij een nieuwe VM de netwerken aan met `sudo docker network create previewspace-ghcr-preview_default` en `sudo docker network create --driver bridge --internal --opt com.docker.network.bridge.gateway_mode_ipv4=isolated previewspace-preview-internal`.
2. Plaats de inhoud van `traefik/` in `/home/ubuntu/previewspace-traefik-https`. Maak daar `acme/` aan met modus 700 en plaats het DuckDNS-token lokaal in `duckdns.token` met modus 600. Bewaar bestaande ACME-opslag veilig.
3. Plaats het `compose.yaml` uit de hoofdmap van de repository en `app/compose.isolation.yaml` in `/home/ubuntu/previewspace-ghcr-preview`. Maak daar een lokale `.env` met `PREVIEW_IMAGE` (GHCR-image op digest), `APP_VERSION` (Git-commit) en `PREVIEW_PORT=8081`. Haal het image zo nodig vooraf op met een GHCR-leescredential.
4. Valideer in beide mappen met `sudo docker compose -p PROJECT -f compose.yaml -f compose.isolation.yaml config --quiet`. Gebruik `previewspace-ghcr-preview` als app-projectnaam en `previewspace-traefik` als proxy-projectnaam. Start eerst de app, dan de [homepage](portal/README.md) en dan Traefik met dezelfde opties en `up -d`. Zonder draaiende homepage geeft `/` een fout zolang `routes/portal.yml` aanwezig is.
5. Installeer `duckdns/previewspace-duckdns-update` als root met modus 755 in `/usr/local/bin/` en de service en timer met modus 644 in `/etc/systemd/system/`. Voer `sudo systemctl daemon-reload` uit, start de service één keer en activeer de timer met `sudo systemctl enable --now previewspace-duckdns.timer`.
6. De modem stuurt TCP 443 door naar `192.168.0.12:443`. Controleer HTTPS lokaal met `curl -fsS --resolve previewspace-salase.duckdns.org:443:192.168.0.12 https://previewspace-salase.duckdns.org/health` en daarna extern via 5G. Controleer de timer met `systemctl list-timers --all previewspace-duckdns.timer`.

De live opstelling is getest via 5G, na een reboot en met een automatische DuckDNS-update. Heropbouw uit deze bestanden en een echte WAN-IP-wissel moeten nog worden getest.


### Geplande preview-cleanup

Installeer op een ingerichte `ps-runtime01` met `bash infra/runtime/install-preview-cleanup.sh` vanuit de checkout. Het script verwacht de bestaande SSH-wrapper, het beperkte account `previewspace-runtime-deploy` en de geïnstalleerde geïsoleerde preview-runtime. Het maakt een back-up van de wrapper en voert eerst een proefcontrole uit.

Gebruik daarna `ci/pr-preview-cleanup.Jenkinsfile` voor de Jenkins-job `previewspace-images/pr-preview-cleanup`. Die gebruikt de bestaande credential `previewspace-runtime-ssh` en de vertrouwde hostkey op de agent. De job draait elke vijf minuten. Voor een handmatige proefrun kan `APPLY_CLEANUP` uit. De cleanup verwerkt beheerde routes en vraagt de PR-status op in GitHub voordat de bestaande runtime de verwijdering uitvoert en controleert.

Controleer in een geplande run `Started by timer`, de verwijdering van de gesloten testpreview, een gezonde demo en `Finished: SUCCESS`. Herstel bij rollback de door het installatiescript gemelde wrapperback-up voordat je de aparte sudoers-regel en helper verwijdert.
