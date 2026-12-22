# Monitoring - handleiding (onderdeel 3, P10)

Prometheus, Grafana, blackbox-exporter en node-exporter als Docker Compose-stack, met configuratie en dashboard als code. Waarom deze keuzes: zie [meetplan en monitoringcontract](../docs/12-monitoring-meetplan.md).

**Status:** lokaal getest (15 december 2026). Nog niet op de Proxmox-VM's geïnstalleerd; plaatsing en targets wachten op afspraken met Lars.

## Inhoud

| Pad | Wat |
| --- | --- |
| `compose.yml` | De stack, met vaste versies, geheugen-/CPU-limieten en logrotatie |
| `.env.example` | Voorbeeld voor `.env` (Grafana-wachtwoord, bindadres, retentie) |
| `prometheus/prometheus.yml` | Scrapeconfiguratie: hosts, previews (via blackbox), Prometheus zelf |
| `prometheus/rules/` | Recording rule voor actieve previews en de alertregels |
| `blackbox/blackbox.yml` | HTTP-proef `http_2xx` voor de health-URL van een preview |
| `targets/hosts/` | Eén bestand per VM met node-exporter |
| `targets/previews/` | Eén JSON per preview; geschreven door de lifecycle, niet in Git |
| `scripts/preview-target.sh` | `add` / `remove` / `list` van previewtargets (targetcontract) |
| `prometheus/consoles/`, `prometheus/assets/` | PreviewSpace-statuspagina die Prometheus zelf serveert |
| `grafana/provisioning/` | Datasource en dashboardprovider |
| `grafana/dashboards/` | Vier dashboards: overview (startpagina), previews, servers, monitoring health |
| `grafana/Dockerfile`, `grafana/branding/` | Grafana-image met PreviewSpace-logo en stylesheet |
| `trial/` | Twee nep-previews en het automatische proefscript T14 |

## Lokaal starten

Vereist: Docker met Compose v2. Op Windows: Docker Desktop met WSL2; voer de scripts uit in WSL of Git Bash. Voor de proef ook `curl` en `jq`.

```bash
cd monitoring
cp .env.example .env          # en kies zelf een wachtwoord
docker compose up -d
```

- Grafana: <http://127.0.0.1:3000> (admin + wachtwoord uit `.env`). Je komt meteen op het overzicht; de knoppen bovenaan wisselen van dashboard.
- Prometheus: statuspagina op <http://127.0.0.1:9090/consoles/index.html>; de gewone interface op <http://127.0.0.1:9090>, met `/targets` en `/alerts`.

De eerste start bouwt ook het Grafana-image; daarna gebruikt Docker de cache.

Stoppen: `docker compose down`. Ook de bewaarde metingen wissen: `docker compose down -v`.

## Previewtargets beheren

```bash
./scripts/preview-target.sh add 12 https://pr-12.voorbeeld.intern/health 3f2a9c1d7e8b
./scripts/preview-target.sh list
./scripts/preview-target.sh remove 12
```

Prometheus leest de map elke 15 seconden opnieuw; herstarten is niet nodig. De URL en het domein hierboven zijn voorbeelden: het echte URL-schema en healthpad komen van Lars (P08) en Sam (appcontract).

## Proef T14: storing versus opgeruimde preview

```bash
./trial/t14-trial.sh
```

Het script start de stack en twee nep-previews (`traefik/whoami`), registreert beide, stopt dan één container (storing) en ruimt hem daarna bewust op. Het controleert via de Prometheus-API dat de storing een alert geeft en dat de opgeruimde preview geen blijvend fouttarget achterlaat. Uitvoer is een Markdown-tabel voor `docs/bewijs/`. Duurt ongeveer 3 minuten.

Opruimen na de proef:

```bash
./scripts/preview-target.sh remove 1
docker compose -f trial/compose.trial.yml down
docker compose down
```

## Uiterlijk en navigatie

| Dashboard | Vraag die het beantwoordt |
| --- | --- |
| overview | Is alles in orde, en zo niet, waar moet ik kijken? |
| previews | Is mijn pull request online, en hoe snel? Filter op PR. |
| servers | Hebben de VM's nog genoeg CPU, RAM en opslag? Filter op server. |
| monitoring health | Werkt de monitoring zelf nog? |

Groen is goed, oranje is opletten, rood vraagt actie. Cyaan is een neutraal aantal. De status staat in de tabellen en balken ook altijd in woorden.

**Wat Grafana toelaat.** Het donkere basisthema (`tron`), de startpagina en het uitschakelen van ongebruikte app-plugins zijn gewone instellingen in `compose.yml`. Een eigen logo of naam is in de gratis versie geen instelling. Daarom voegt `grafana/Dockerfile` een eigen map en één stylesheetregel toe aan de paginasjabloon. Grafana ondersteunt dat niet officieel. De bestanden in `public/img` en `public/build` blijven ongewijzigd, en de versievermelding van Grafana blijft op de loginpagina staan. Controleer bij een nieuwe Grafana-versie de loginpagina en de dashboards; de build stopt als de sjabloon veranderd is. Terug naar standaard: vervang in `compose.yml` `build`, `image` en `pull_policy` door `image: grafana/grafana:13.4.0`.

**Wat Prometheus toelaat.** De ingebouwde interface heeft geen thema- of logo-instelling; alleen de paginatitel is aanpasbaar. Wel kan Prometheus eigen pagina's serveren (console templates). Daarmee is de statuspagina gemaakt. `http://127.0.0.1:9090` zelf blijft dus de standaardinterface.

## Code en taal

Code, configuratie, commentaar in de code, alert- en metricnamen en scriptuitvoer zijn in het Engels; documentatie is in het Nederlands.

## Configuratie wijzigen

- Alertregels of scrapeconfig: pas aan en voer `curl -X POST http://127.0.0.1:9090/-/reload` uit. Controleer vooraf met `docker run --rm --entrypoint promtool -v "$PWD/prometheus:/p:ro" prom/prometheus:v3.17.0 check rules /p/rules/previewspace.rules.yml`.
- Dashboards: in Grafana zijn ze alleen-lezen. Wijzig de JSON in `grafana/dashboards/` (bijvoorbeeld via een kopie in de UI, daarna JSON exporteren) en herstart Grafana.
- Logo of stylesheet van Grafana: pas `grafana/branding/` aan en voer `docker compose up -d` uit; het image wordt dan opnieuw gebouwd.
- Statuspagina van Prometheus: pas `prometheus/consoles/` of `prometheus/assets/` aan en ververs de pagina.

## Bekende beperkingen

- Lokaal meet node-exporter je eigen pc of WSL-VM, niet de server.
- node-exporter draait zonder `rslave`-mount zodat het ook op Docker Desktop start; mounts die later bijkomen, ziet hij pas na een herstart.
- Op Docker Desktop staat `HostDiskAlmostFull` altijd aan door een WSL-mount (`linux-headers`) die standaard 100% vol is. Het overzicht toont daardoor lokaal rood bij "Peak disk" en "Alerts".
- Na een herstart van Prometheus kan een alert die intussen opgelost is nog tot 5 minuten op de dashboards staan. `/alerts` toont meteen de juiste stand.
- De link naar Grafana op de statuspagina gaat uit van dezelfde host en poort 3000.
- Geen Alertmanager: alerts worden niet verstuurd.
- Geen HTTPS-vertrouwen ingesteld voor previews met een interne CA; zie de opmerking in `blackbox/blackbox.yml`.
