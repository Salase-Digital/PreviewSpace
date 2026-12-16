# Monitoring: meetplan en voorstel monitoringcontract (P10.01-P10.02)

**15 december 2026. Status: voorstel van Senne (onderdeel 3), nog niet met Lars afgesproken.** Dit document vult de open rijen van het [monitoringcontract](10-aansluitafspraken.md#monitoringcontract---senne-en-lars-met-input-van-sam) in als voorstel. Pas na akkoord van Lars (en Sam voor het healthpad) wordt het een besluit. De bijhorende configuratie staat in [`monitoring/`](../monitoring/README.md) en is alleen lokaal getest; dat is geen bewijs van serverintegratie.

## 1. Wat meten we, en waarom

Bewust een kleine set: genoeg om te tonen dat previews werken en de server niet overbelast raakt, zonder een tweede loggingproject.

| Meting | Bron | Waarom | Dashboardpaneel |
| --- | --- | --- | --- |
| Previewbereikbaarheid | blackbox-exporter, HTTP GET op health-URL per preview | Kernvraag van het project: werkt de preview van deze PR? | overview en previews: Preview status, Preview reachability, response time |
| Actieve previews | Aantal targets in `targets/previews/` | Toont hoeveel previews er zijn en of opruimen werkt | overview: Previews |
| CPU | node-exporter per VM | Builds en previews delen een kleine host (Ryzen 7 5700U) | overview: Peak CPU; servers: CPU usage |
| RAM | node-exporter per VM | 16 GB voor alle VM's samen is de krapste resource | overview: Peak RAM; servers: RAM usage |
| Opslag | node-exporter per VM | Images, metrics en backups vullen de 512 GB SSD | overview: Peak disk; servers: Storage in use |
| Targetstatus | Prometheus `up` | Ziet of een exporter of VM zelf wegvalt | monitoring health: Targets down, Monitoring targets |

Niet in de basis: Proxmox-hostmetingen (zie 6), containermetingen via cAdvisor, logs in Grafana (Loki valt buiten scope, zie AGENTS.md) en meldingen via Alertmanager.

## 2. Alerts

Alerts zijn zichtbaar in Prometheus (`/alerts` en de statuspagina) en op de dashboards overview en monitoring health; er wordt nog niets verstuurd.

| Alert | Voorwaarde | Wachttijd |
| --- | --- | --- |
| PreviewUnreachable | `probe_success == 0` voor een bestaand previewtarget | 1 min |
| TargetDown | exporter of Prometheus niet bereikbaar | 2 min |
| HostCPUHigh | CPU > 90% | 10 min |
| HostRAMHigh | RAM > 90% | 5 min |
| HostDiskAlmostFull | bestandssysteem > 85% vol | 5 min |

Detectietijd voor een uitgevallen preview: scrape-interval 15 s + 1 min wachttijd, dus binnen ongeveer 75 s zichtbaar als "firing". Meldingen naar Discord kunnen later via Grafana-alerting of Alertmanager met de bestaande webhook, maar dat is een aparte afspraak.

## 3. Storing versus bewust opgeruimde preview (P10.06)

Het verschil zit in het targetbestand, niet in een uitzonderingsregel:

- **Storing:** de preview bestaat nog, dus het targetbestand staat er nog. De proef faalt, `probe_success` wordt 0 en na 1 minuut gaat `PreviewUnreachable` af.
- **Bewust opgeruimd:** de lifecycle verwijdert het targetbestand samen met de preview. Prometheus stopt met proeven, de reeks verdwijnt en er blijft geen alert hangen.

Dit is lokaal nagespeeld met [`monitoring/trial/t14-trial.sh`](../monitoring/trial/t14-trial.sh); zie [bewijs](bewijs/T14-lokale-proef-2026-12-15.md).

## 4. Targetcontract (voorstel voor Lars, P10.05)

| Afspraak | Voorstel |
| --- | --- |
| Formaat | Prometheus `file_sd`: één JSON-bestand per preview, `pr-<nummer>.json` |
| Inhoud | `targets`: volledige health-URL van de preview; `labels`: `pr` (numeriek) en `commit` (eerste 12 tekens SHA) |
| Locatie | Map `targets/previews/` op de monitoringhost, alleen-lezen gemount in Prometheus |
| Eigenaar formaat | Senne (monitoring) |
| Schrijver | Previewlifecycle van Lars (P09), via `monitoring/scripts/preview-target.sh` of een gelijkwaardige Ansible-taak |
| Wanneer schrijven | `add` pas na een geslaagde deployment en HTTP-controle; bij een update opnieuw `add` met de nieuwe commit |
| Wanneer verwijderen | `remove` als onderdeel van cleanup en reconciliatie van gesloten/gemergede PR's |
| Gedrag | Idempotent; schrijven gebeurt atomisch (tijdelijk bestand + `mv`), zodat Prometheus nooit een half bestand leest |
| Hosts | Statische lijst in `targets/hosts/<host>.yml` met labels `host` en `role`; Lars levert de VM-namen/adressen via inventory |

Open vraag voor Lars: draait de lifecycle op een andere VM dan monitoring? Dan moet het script via SSH/Ansible op de monitoring-VM uitgevoerd worden, of schrijft Jenkins naar een gedeelde map. Een HTTP-gebaseerde service discovery kan later, maar is voor twee previews onnodig complex.

## 5. Services, versies en resources (P10.01)

| Service | Image (vast gepind) | Geheugenlimiet | CPU-limiet |
| --- | --- | --- | --- |
| Prometheus | `prom/prometheus:v3.17.0` | 512 MB | 0,5 |
| Grafana | `previewspace/grafana:13.4.0`, lokaal gebouwd op `grafana/grafana:13.4.0` | 512 MB | 0,5 |
| blackbox-exporter | `prom/blackbox-exporter:v0.30.0` | 64 MB | 0,2 |
| node-exporter | `prom/node-exporter:v1.13.1` | 64 MB | 0,2 |

- **Gemeten in de lokale proef:** Prometheus ongeveer 40 MB, Grafana 340 MB na opstart, exporters elk 8-11 MB. Grafana 13 liep vast met een limiet van 256 MB; daarom 512 MB.
- **Retentie:** 15 dagen, met een harde grens van 2 GB (`--storage.tsdb.retention.size`). Wat eerst bereikt wordt, telt. Bij deze kleine set blijft dat ruim onder 1 GB.
- **Logs:** Docker `json-file` met 3 × 10 MB per container.
- **Voorstel plaatsing:** een kleine eigen monitoring-VM (2 vCPU, 1,5 GB RAM, 20 GB schijf). Monitoring blijft dan werken als de runtime-VM vastloopt, en het verbruik is apart zichtbaar. Alternatief bij te weinig RAM: monitoring op de Jenkins-controller-VM, niet op de runtime-VM. Lars beslist op basis van de capaciteitstabel (P02.01).
- **node-exporter** komt op elke blijvende VM (runtime, Jenkins, VPN, monitoring) op poort 9100, alleen bereikbaar vanaf de monitoring-VM.

## 6. Toegang (P10.03, P10.07)

- Prometheus en Grafana luisteren standaard alleen op `127.0.0.1`. Op de server bindt `BIND_ADDRESS` aan het interne/VPN-adres dat Lars afspreekt; nooit publiek.
- Grafana: geen anonieme toegang, geen zelfregistratie, adminwachtwoord alleen in `monitoring/.env` (staat in `.gitignore`). Later per persoon een eigen account met de rol Viewer.
- Dashboards en configuratie worden geprovisioned uit Git en zijn in de UI alleen-lezen; wijzigen gaat via een PR.
- Proxmox zelf monitoren (P10.03) is optioneel. Voorstel: pas na de basis, met `prometheus-pve-exporter` en een eigen Proxmox-gebruiker met alleen de rol `PVEAuditor`, nooit met root of een admin-token.
- Geen interne adressen, tokens of hostnamen in screenshots die in de openbare repository komen.

## 7. Logs (P10.08, nog uit te werken)

Jenkins-buildlogs blijven in Jenkins, containerlogs via `docker logs` met de rotatie hierboven. Correlatie met PR en commit loopt via de labels `pr` en `commit` op het target en de gelijknamige Compose-projectnaam. Uitwerking volgt zodra Lars' pipeline en Sams Compose-basis bestaan.

## 8. Volgende stappen

1. Lars en Sam reviewen dit voorstel; afspraken overnemen in [docs/10](10-aansluitafspraken.md).
2. Sam bevestigt het healthpad en de verwachte status (appcontract).
3. Lars bevestigt plaatsing, VM-grootte, netwerk en wie `preview-target.sh` aanroept.
4. Daarna: Ansible-rol voor de monitoringstack en node-exporter (P10.02 op de server), echte storingsproef T14 op de server.
