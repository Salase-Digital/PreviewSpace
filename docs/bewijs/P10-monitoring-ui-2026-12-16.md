# P10 - Monitoringinterface in PreviewSpace-stijl, lokale controle

**Dit is een lokale controle, geen uitvoering op de server.** T14 in het [validatieplan](../05-validatieplan.md) blijft "niet uitgevoerd" tot de proef met echte previews op Proxmox.

| Veld | Waarde |
| --- | --- |
| Datum | 16 december 2026 |
| Uitvoering | Door Claude op de pc van Senne, in opdracht van Senne; zie [AI-gebruik](../08-ai-gebruik.md) |
| Reviewer | nog af te spreken |
| Omgeving | Windows 11, Docker Desktop met WSL2; twee `traefik/whoami`-containers als nep-preview |
| Commando | `monitoring/trial/t14-trial.sh` (`jq` via een tijdelijke container, want niet geïnstalleerd op deze pc) |
| Versies | Prometheus v3.17.0, Grafana 13.4.0 met eigen branding, node-exporter v1.13.1, blackbox-exporter v0.30.0 |

## Uitvoer van de proef (16 december, 12:17 UTC)

| Step | Expected | Actual | Result |
| --- | --- | --- | --- |
| 1. Two previews: number active | 2 | 2 | passed |
| 1. PR 1 reachable (probe_success) | 1 | 1 | passed |
| 1. PR 2 reachable (probe_success) | 1 | 1 | passed |
| 2. Outage PR 2: probe_success | 0 | 0 | passed |
| 2. Outage PR 2: alert PreviewUnreachable | 2:firing | 2:firing | passed |
| 2. PR 1 stays reachable | 1 | 1 | passed |
| 3. Cleaned up: target PR 2 gone | none | none | passed |
| 3. Cleaned up: no alert anymore |  |  | passed |
| 3. Cleaned up: number active | 1 | 1 | passed |
| 3. PR 1 stays reachable | 1 | 1 | passed |

Result: 10 passed, 0 failed.

## Andere controles

- `promtool check rules`: 6 regels, geslaagd. `docker compose config`: geslaagd.
- De vier dashboards en de statuspagina zijn bekeken met twee previews, deels tijdens de gesimuleerde storing. De dashboards zijn bekeken in een tijdelijke tweede Grafana met hetzelfde image en dezelfde provisioning, maar zonder login. Op de gewone Grafana is de loginpagina bekeken.
- Geheugen van Grafana: kort na een herstart tot 483 MB van de 512 MB, daarna ongeveer 240 tot 270 MB.

De schermafbeeldingen zijn tijdens de storing van PR 2 gemaakt. `HostDiskAlmostFull` en "Peak disk 100%" komen van een WSL-mount op deze pc, niet van een volle schijf.

![Overzicht in Grafana tijdens de storing](P10-monitoring-ui-2026-12-16-overview.png)

![Statuspagina in Prometheus tijdens de storing](P10-monitoring-ui-2026-12-16-prometheus.png)
