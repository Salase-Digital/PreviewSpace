# T14 lokale voorproef - storing en targetcleanup

**Dit is een lokale voorproef, geen uitvoering van T14 op de server.** T14 in het [validatieplan](../05-validatieplan.md) blijft "niet uitgevoerd" tot de proef met echte previews op de Proxmox-omgeving is gedaan.

| Veld | Waarde |
| --- | --- |
| Datum | 15 december 2026 |
| Uitvoering | Met Claude-ondersteuning in een cloudtestcontainer, onder aansturing van Senne; zie [AI-gebruik](../08-ai-gebruik.md). Senne herhaalt de proef nog zelf op de eigen pc. |
| Reviewer | nog af te spreken |
| Omgeving | Linux-container, Docker Engine 29.9.3, Compose v2; geen Proxmox, geen echte app |
| Previews | Twee containers `traefik/whoami:v1.11` als nep-preview, health-URL `/health` |
| Commando | `monitoring/proef/t14-proef.sh` (sinds 16 december: `monitoring/trial/t14-trial.sh`) |
| Versies | Prometheus v3.17.0, Grafana 13.4.0, node-exporter v1.13.1, blackbox-exporter v0.30.0 |

## Uitvoer

| Stap | Verwacht | Werkelijk | Resultaat |
| --- | --- | --- | --- |
| 1. Twee previews: aantal actief | 2 | 2 | geslaagd |
| 1. PR 1 bereikbaar (probe_success) | 1 | 1 | geslaagd |
| 1. PR 2 bereikbaar (probe_success) | 1 | 1 | geslaagd |
| 2. Storing PR 2: probe_success | 0 | 0 | geslaagd |
| 2. Storing PR 2: alert PreviewOnbereikbaar | 2:firing | 2:firing | geslaagd |
| 2. PR 1 blijft bereikbaar | 1 | 1 | geslaagd |
| 3. Opgeruimd: target PR 2 weg | geen | geen | geslaagd |
| 3. Opgeruimd: geen alert meer |  |  | geslaagd |
| 3. Opgeruimd: aantal actief | 1 | 1 | geslaagd |
| 3. PR 1 blijft bereikbaar | 1 | 1 | geslaagd |

Resultaat: 10 geslaagd, 0 mislukt.

De uitvoer hierboven is vastgelegd met de Nederlandstalige versie van het script. Sinds 16 december zijn code en scriptuitvoer in het Engels: de alert heet nu `PreviewUnreachable`, de recording rule `previewspace:active_previews:count` en de nep-previews `trial-pr-1`/`trial-pr-2`. De werking is niet veranderd; de proef is na die hernoeming nog niet opnieuw uitgevoerd.

## Opmerkingen

- Docker Hub gaf tijdens de proef een rate limit (HTTP 429) voor `prom/blackbox-exporter:v0.30.0`. Daarom is lokaal een vervangend image gebouwd met het officiële release-binary van GitHub (sha256 gecontroleerd tegen `sha256sums.txt`). Op een normale machine gebruikt `compose.yml` gewoon het officiële image.
- Bij de eerste dashboardcontrole liep Grafana vast op de geheugenlimiet van 256 MB. Limiet verhoogd naar 512 MB; daarna laadde het dashboard normaal (ongeveer 340 MB in gebruik).
- Dashboard na de proef: één actieve preview, PR 2 zichtbaar als uitgevallen en daarna verdwenen.

![Dashboard na de lokale proef](T14-lokale-proef-2026-12-15-dashboard.png)

De opslagpanelen tonen mounts van de testcontainer, niet van de server.
