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
| `grafana/dashboards/` | Vijf dashboards: overview (startpagina), previews, servers, server details, monitoring health |
| `grafana/Dockerfile`, `grafana/branding/` | Grafana-image met PreviewSpace-logo, stylesheet, iconen en DM Sans |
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

Grafana gebruikt de actuele runtime-inventaris voor de previewteller en de actuele status. Bij een ontbrekende of verouderde inventaris blijven actuele waarden leeg. Historische grafieken behouden de gemeten probegegevens. De Prometheus-console toont de afzonderlijke probe- en scrapegegevens. Een gefaalde individuele probe-scrape geeft na twee minuten `PreviewProbeScrapeFailed`, zolang de blackbox-exporter zelf bereikbaar is. Bij exporterbrede uitval meldt de bestaande `TargetDown` de exporter, om niet voor iedere preview een identieke melding te maken. Een ontbrekende `probe_success` ondanks een geslaagde scrape is zichtbaar als `No probe data`, maar heeft nog geen aparte alert.

De status volgt de laatste Prometheus-evaluatie en gebruikt de identiteit `job`, `instance`, `pr`, `commit`. Een `up`- of `probe_success`-sample van 60 seconden of ouder krijgt status `No probe data`. Dit voorkomt een blijvend groene status voor oude samples, maar bewijst niet dat een target nog geregistreerd is. Na een Prometheus-herstart kan de `up`-gebaseerde teller een verwijderd target tot het einde van de lookback nog meetellen. Gebruik in die situatie de actieve Targets-lijst als inventaris; de precieze inventaris na een herstart is een open punt. Controleer vóór live uitrol samen met Lars de werkelijk gebruikte labels en de werkende proxyconfiguratie. Bij een mislukte of lege query tonen de aangepaste statpanelen `Monitoring unavailable`. Bij verversen kunnen vorige waarden zichtbaar blijven zolang Grafana de nieuwe query nog uitvoert; controleer de foutindicator en wacht tot het verversen klaar is.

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
| servers | Levert elke VM metingen? Een kaart opent de detailpagina van die VM. |
| server details | Heeft deze VM nog genoeg CPU, RAM en opslag? Kies de server bovenaan. |
| monitoring health | Werkt de monitoring zelf nog? |

Groen is goed, oranje is opletten, rood vraagt actie. Een kaart met een oranje of rode waarde krijgt ook een gekleurde rand. Een neutraal aantal is bijna wit en een grijs streepje (—) betekent dat er geen meting is. De status staat in de kaarten, tabellen en balken ook altijd in woorden.

Op server details heeft elke meting op elke VM dezelfde kleur: CPU cyaan, RAM blauw, opslag groen, netwerk in oranjegeel en netwerk uit blauw. Boven de grafieken staan de naam en het icoon van de gekozen server.

| Wil je dit aanpassen? | Dan zit het hier |
| --- | --- |
| Lettertype | `grafana/branding/fonts.css` en `fonts/dm-sans.woff2` (DM Sans, licentie SIL OFL 1.1) |
| Kaarten, randen, tabellen, knoppen, loginpagina | `grafana/branding/theme.css`; de basiskleuren staan bovenaan |
| Paginatitel, icoon bij een kaart of server | `grafana/branding/theme.css`, met de iconen uit `icons.svg` (Lucide, licentie ISC en MIT) |
| Kleur van een waarde of lijn, plaats of hoogte van een paneel | de JSON in `grafana/dashboards/` |

De stylesheet herkent een scherm, kaart of server aan de naam of het paneelnummer. Hernoem je er een of komt er een VM bij, pas dan ook `theme.css` aan. Vergeet je dat, dan ontbreekt alleen de titel of het icoon; de metingen blijven werken.

**Wat Grafana toelaat.** Het donkere basisthema (`tron`), de startpagina en het uitschakelen van ongebruikte app-plugins zijn gewone instellingen in `compose.yml`. Een eigen logo, naam of lettertype is in de gratis versie geen instelling. Daarom voegt `grafana/Dockerfile` een eigen map en enkele regels toe aan de paginasjabloon. Grafana vraagt overal het lettertype "Inter"; `fonts.css` laat die naam naar DM Sans wijzen, zodat ook de aslabels in de grafieken meegaan. Grafana ondersteunt dat niet officieel. De bestanden in `public/img` en `public/build` blijven ongewijzigd, en de versievermelding van Grafana blijft op de loginpagina staan. De stylesheet gebruikt alleen vaste namen van Grafana (`data-testid`, ARIA) en geen gegenereerde klassen; verdwijnt zo'n naam, dan krijgt dat onderdeel zijn standaarduiterlijk terug. Controleer bij een nieuwe Grafana-versie de loginpagina en de dashboards; de build stopt als de sjabloon veranderd is. Terug naar standaard: vervang in `compose.yml` `build`, `image` en `pull_policy` door `image: grafana/grafana:13.4.0`.

**Wat Prometheus toelaat.** De ingebouwde interface heeft geen thema- of logo-instelling; alleen de paginatitel is aanpasbaar. Wel kan Prometheus eigen pagina's serveren (console templates). Daarmee is de statuspagina gemaakt. `http://127.0.0.1:9090` zelf blijft dus de standaardinterface.

## Code en taal

Code, configuratie, commentaar in de code, alert- en metricnamen en scriptuitvoer zijn in het Engels; documentatie is in het Nederlands.

## Configuratie wijzigen

- Alertregels of scrapeconfig: pas aan en voer `curl -X POST http://127.0.0.1:9090/-/reload` uit. Controleer vooraf met `docker run --rm --entrypoint promtool -v "$PWD/prometheus:/p:ro" prom/prometheus:v3.17.0 check rules /p/rules/previewspace.rules.yml`.
- Dashboards: in Grafana zijn ze alleen-lezen. Wijzig de JSON in `grafana/dashboards/` (bijvoorbeeld via een kopie in de UI, daarna JSON exporteren) en herstart Grafana.
- Logo, lettertype, iconen of stylesheet van Grafana: pas `grafana/branding/` aan en voer `docker compose up -d` uit; het image wordt dan opnieuw gebouwd.
- Statuspagina van Prometheus: pas `prometheus/consoles/` of `prometheus/assets/` aan en ververs de pagina.

## Bekende beperkingen

- Lokaal meet node-exporter je eigen pc of WSL-VM, niet de server.
- node-exporter draait zonder `rslave`-mount zodat het ook op Docker Desktop start; mounts die later bijkomen, ziet hij pas na een herstart.
- Op Docker Desktop staat `HostDiskAlmostFull` altijd aan door een WSL-mount (`linux-headers`) die standaard 100% vol is. Het overzicht toont daardoor lokaal rood bij "Peak disk" en "Alerts".
- Na een herstart van Prometheus kan een alert die intussen opgelost is nog tot 5 minuten op de dashboards staan. `/alerts` toont meteen de juiste stand.
- De link naar Grafana op de statuspagina gaat uit van dezelfde host en poort 3000.
- Geen Alertmanager: alerts worden niet verstuurd.
- Geen HTTPS-vertrouwen ingesteld voor previews met een interne CA; zie de opmerking in `blackbox/blackbox.yml`.

## Hostoverzicht en OpenVPN: eerste reviewversie

Het Servers-dashboard behoudt de bestaande grafieken en toont vijf vaste VM-rollen, met een afzonderlijke status voor de scrape. `No current data` betekent dat een target ontbreekt of niet succesvol scraped; dit zegt niets over de energiestatus van de VM. De capaciteit en uptime zijn wat node-exporter in de guest waarneemt, geen Proxmox-toewijzing. De selector bevat alleen hosts waarvoor metrics zijn gezien. De bovenste vijf statuskaarten blijven altijd zichtbaar. Schijfmetingen betreffen het rootbestandssysteem; overige mountpoints staan in de bestaande grafiek.

Voorbeeld van het bestaande hosttargetformaat, pas na afspraak invullen:

```yaml
- targets: ["REPLACE_WITH_INTERNAL_ADDRESS:9100"]
  labels:
    host: vpn  # kies vpn, runtime, test of ci
    role: vpn
```

### Voorstel voor Lars na review

1. Vergelijk eerst de draaiende Prometheus Targets-pagina en de huidige configuratie met deze repository; dit is in deze opdracht niet op de VM gecontroleerd. Behoud vooraf de bestaande release en configuratie voor terugkeer.
2. Gebruik node-exporter per Linux-VM, alleen via interne adressen bereikbaar; beperk met firewallregels de exporterpoort 9100 tot de monitoring-VM. Grafana en Prometheus blijven intern. Voeg eerst slechts één bijkomende VM toe: maak volgens het onderstaande bestaande targetformaat een bestand onder `targets/hosts/` en vervang de placeholders met de afgesproken interne bestemming en rol en controleer Targets, actuele metrics en het Servers-dashboard. Voeg pas na die proef de andere targets toe. `monitoring.yml` blijft zoals het is.
3. Voor VPN: bevestig met Lars de werkelijke OpenVPN-statusversie en kolomkoppen. De omzetter ondersteunt status-versie 2 (CSV) en 3 (tabs), met een epoch in `TIME` of `UPDATED` en de clientkolommen `Common Name` en `Connected Since (time_t)`. Een afwijkende, oude, onvolledige of onleesbare bron geeft `read_success 0` en geen sessiemetrics. Geen publiek IP, sleutel, wachtwoord of clientprofielbestand wordt overgenomen; de Common Name is wel zichtbaar als label voor bevoegde interne dashboardgebruikers. Stem die zichtbaarheid en bewaartermijn af.
4. Op ps-vpn01: installeer Python 3 en de omzetter volgens de afgesproken beheerprocedure; maak een beperkte serviceaccount die uitsluitend het statusbestand kan lezen en de textfile-map kan schrijven. Activeer voor de node-exporter de textfile collector met `--collector.textfile.directory=/var/lib/node_exporter/textfile_collector`. Richt volgens de bestaande beheerprocedure een periodieke taak in die `python3 status_to_metrics.py --status /run/openvpn-server/status-previewspace.log --output /var/lib/node_exporter/textfile_collector/openvpn.prom --max-age 120` uitvoert. Stem daadwerkelijk account, pad, rechten en sandboxing af. De timer loopt elke 30 seconden; zowel het statusbestand als de laatste geslaagde uitlezing mag maximaal 120 seconden oud zijn. De OpenVPN-statusupdate moet daarom aantoonbaar vaker dan elke 120 seconden plaatsvinden en de VM-klokken moeten juist lopen.
5. Controleer in Prometheus `up{job="hosts",host="vpn"}`, `previewspace_openvpn_read_success`, `previewspace_openvpn_sessions` en `previewspace_openvpn_last_success_timestamp_seconds`. Bekijk in Grafana zowel een nulwaarde met actuele bron als een ontbrekende/verouderde bron. Test met toestemming een fictief testprofiel verbinden en verbreken, en apart een gecontroleerd verouderde of onleesbare bron; leg geen echte labels of adressen vast in openbaar bewijs. Controleer dat de oude sessie uit de tabel verdwijnt. Deze echte praktijktests zijn niet uitgevoerd.
6. Terugzetten: schakel alleen de nieuwe timer uit, herstel de eerder bewaarde exporterinstellingen en herstart de betrokken exporter volgens de lokale beheerprocedure; verwijder uitsluitend de voor deze wijziging toegevoegde textfile en targetbestanden. Zet op de monitoring-VM de eerder bewaarde release/dashboardbestanden terug en herlaad Prometheus/herstart Grafana volgens de bestaande procedure. Controleer Targets en de bestaande dashboards opnieuw. Laat volumes en historische data intact.

De omzetter schrijft atomair een `.prom`-bestand. Bij fout blijven alleen `read_success 0` en de laatste geslaagde uitlezing over; een stilgevallen timer wordt door de tijdscontrole in het dashboard zichtbaar. Een exporter die zelf wegvalt, levert ook geen actuele sessiegegevens. De tabel kan bij nul clients leeg zijn: onderscheid dit via de bronstatus en de sessieteller. De implementatie veronderstelt dat gelijktijdige sessies van dezelfde Common Name niet in dezelfde seconde beginnen; bij een dubbele combinatie weigert de omzetter de volledige uitlezing. Dan moet het sessiecontract worden uitgebreid zonder IP-adressen te publiceren.

Lokale fixturetests: `python -m unittest discover -s monitoring/tests -v`. De fixtures gebruiken verzonnen labels, geen netwerk of echte VPN. Dit bewijst de weergave in een draaiende Grafana niet.

### Vervolg buiten deze eerste wijziging

- Containers: bepaal samen met Sam en Lars welke PreviewSpace-containers zichtbaar zijn en kies een bron voor status, image, CPU, geheugen en limieten. Een Docker-API/socket heeft gevoelige rechten; stem die eerst af. Eerste proef: één draaiende en één gestopte container vergelijken met een afzonderlijk onbereikbaar HTTP-target. De bestaande blackbox-job levert alleen preview-HTTP-status en responstijd.
- Jenkins: bevestig een beperkte bron voor controllerstatus, agentstatus en laatste build, inclusief rechten en agentlocatie op ps-test01. Test eerst controller en agent afzonderlijk; er zijn hier geen bewezen CI-metrics beschikbaar.
- Proxmox-powerstatus en toegewezen hardware vereisen eventueel een afzonderlijke alleen-lezen bron na akkoord van Lars. Een weggevallen exporter kan geen onderscheid maken tussen een stilgelegde VM en een netwerk- of exporterstoring.


### Actieve inventaris en servicechecks

- De Prometheus-job `services` controleert de portal en `/demo/health`. Controleer beide resultaten met `probe_success{job="services"}`.
- Voer bij een nieuwe inrichting op `ps-runtime01` eerst `bash monitoring/scripts/install-runtime-inventory.sh` uit vanuit de checkout. Het script verwacht de bestaande Node Exporter, Docker en de Traefik-routemap. De timer publiceert elke 15 seconden de container- en preview-inventaris.
- Zorg op `ps-monitor01` dat Prometheus de vier extra hosttargets en de servicejob heeft geladen. Voer daar daarna `bash monitoring/scripts/install-preview-target-sync.sh` uit. De timer zet actuele runtime-inventaris om in dynamische healthchecktargets. Controleer `job="previews"` in Prometheus tijdens het aanmaken en opruimen van een testpreview.
- Voor `ps-vpn01` staan de gebruikte systemd-units onder `monitoring/openvpn/`. De service verwacht de parser op `/usr/local/lib/previewspace/openvpn-status-to-metrics.py` en Node Exporter met textfile collector op de bij de service ingestelde map.

De twee installatiescripts zijn voor een eerste inrichting en stoppen als de installatiebestanden al bestaan. Het door de timer geschreven `runtime-inventory.json` wordt op de monitoring-VM beheerd.
