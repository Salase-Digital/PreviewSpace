# Previewstatus — geïsoleerde proef op 27 december 2026

Codex voerde deze lokale proef uit in opdracht van Senne. Het is geen test op de gedeelde VM's. Reviewer: nog af te spreken.

| Onderdeel | Waarde |
| --- | --- |
| Code | Basis `0d49bd2629b6960115ac47d255436b7f3e070acb`, met ten tijde van de proeven ongecommitte wijzigingen op `monitoring/preview-status`; geen Jenkins-run. Vervolgens vastgelegd in concept [PR #34](https://github.com/Salase-Digital/PreviewSpace/pull/34). |
| Omgeving | Tijdelijke afzonderlijke Docker-in-Docker-engine 29.10.2, Compose v5.8.1, Prometheus v3.17.0, Grafana 13.4.0 en blackbox-exporter v0.30.0 |
| Fixtures | `traefik/whoami:v1.11`; PR 4 kreeg in de testkopie een succesvolle scrape van Prometheus zelf zonder `probe_success`. Voor PR 5 wees de scrape naar een doelbewust ongeldige host. Deze twee relabelregels zijn uitsluitend testconfiguratie. |
| Isolatie | Eigen engine, containers, netwerken en volumes; bestaande Docker Desktop-containers zijn niet gewijzigd. De tijdelijke resources zijn na afloop opgeruimd. |

De SHA-256 van de geteste regels, console en dashboards in de testkopie was respectievelijk `c5a65fb897f655c05837af5db84085c42f3b792226923de6e8adf0a98f368384`, `7b29b1582f145de48acfb89fa50fd5e9833f752cd14c25eabd4f92961fe0c2a2`, `20193b42a5b00b3648cdce805e77015e3283c192ee2a8ec48f5a8f3f8b5c1554` en `eb56eeb550c8c1a6bd4107361f92e454435f34f6402f810de6b6b4cae617a3a1`. De testkopie van YAML en JSON had LF-regelafbrekingen. De waarschuwing is toegevoegd na de statusproef en afzonderlijk getest; de definities van de geteste statusregels bleven gelijk.

## Resultaten

| Situatie | Geregistreerd | Onbereikbaar | Geen probegegevens | Resultaat |
| --- | ---: | ---: | ---: | --- |
| Geen previews | 0 | 0 | 0 | geslaagd |
| Twee gezonde previews | 2 | 0 | 0 | geslaagd |
| PR 2 gestopt, exporter bereikbaar | 2 | 1 | 0 | geslaagd |
| PR 2 herstart | 2 | 0 | 0 | geslaagd |
| PR 4: scrape geslaagd zonder probe-metric | 3 | 0 | 1 | geslaagd |
| Exporter gestopt, PR 4 nog zonder probe-metric | 3 | 0 | 3 | geslaagd |
| Exporter hersteld | 3 | 0 | 1 | geslaagd |
| PR 2 en PR 4 opgeruimd | 1 | 0 | 0 | geslaagd; PR 1 bereikbaar |

De Prometheus-console toonde de relevante statusteksten; voor PR 5 is de afzonderlijke tabelrij `No probe data` expliciet gecontroleerd. De dashboards werden door Grafana geladen met hun bestaande UID's. Grafana's datasourcequery gaf de geregistreerde teller 2 terug en tijdens exporteruitval de teller 3 voor ontbrekende probegegevens.

## Aanvullende visuele controle in Chrome

Op een opnieuw geïsoleerd opgestarte teststack zijn Overview en Previews bekeken met geen previews, twee gezonde previews, één gestopte preview, een gestopte exporter, herstel en cleanup. De tabel toonde de statussen `Reachable`, `Unreachable` en `No probe data`; na cleanup bleef alleen PR 1 zichtbaar. Bij uitval van test-Prometheus toonden de aangepaste statpanelen op Overview en Monitoring Health na voltooiing van de query oranje `Monitoring unavailable`; de alerttabel toonde neutraal `No alert data`. Na herstel toonde Monitoring Health opnieuw waarden.

De screenshots hieronder zijn later opnieuw gemaakt in een aparte tijdelijke testengine, met uitsluitend fictieve preview-URL's en testcommits. Voor die tijdelijke Grafana was anonieme Viewer-toegang uitsluitend via een lokale poort ingeschakeld; de gedeelde installatie is niet aangepast.

- [Geen previews](preview-empty-20261227.jpg)
- [Twee gezonde previews](preview-healthy-20261227.jpg)
- [Eén preview onbereikbaar](preview-unreachable-20261227.jpg)
- [Exporteruitval: geen probegegevens](preview-no-probe-20261227.jpg)
- [Prometheus onbereikbaar](preview-prometheus-down-20261227.jpg)
- [Na cleanup: één gezonde preview](preview-cleanup-20261227.jpg)
- [Herstartafwijking: opgeruimde preview nog groen in de teller](preview-stale-after-restart-20261227.jpg)
- [Na gedeeltelijke verbetering: oude reeks oranje en oude responstijd verborgen](preview-stale-mitigated-20261227.jpg)

De visuele proef vond twee afwijkingen: een afgekorte titel en een tijdelijk ontbrekende statuscel die ten onrechte `No active previews` zei. De overzichtskaart is verbreed en lege tabelcellen tonen nu neutraal `No data`. Ook zijn foutteksten aangepast nadat de oorspronkelijke kaarten bij databronuitval groen `No data` en de alerttabel `All clear` vertoonden. Tijdens het laden van nieuwe queries bleven kort oude waarden zichtbaar en liepen de statusregel en andere meetwaarden tijdelijk uiteen; dit is een resterende beperking, niet als exacte vertraging gemeten.

De SHA-256 van de later visueel gecontroleerde dashboardkopieën met LF-regelafbrekingen: Overview `c15e7f26b15f75007f09b0a8491909d4c7354a6318a8520e170aee322797f311`, Previews `f8dd1f619c3ceb68a1f4d0f4fa543b6b4242a5b67b495e06bc222a0b74ce46e5`, Monitoring Health `0edc4f733c947271eed8b6c60c04488b5b785b6a8275e7736b7101eee7df7c9a`.

## Aanvullende herstartproef: nog openstaande afwijking

Op 27 december om 12:15:42 UTC is test-Prometheus gestopt, terwijl twee testpreviews waren geregistreerd. Tijdens die stop zijn testtarget en container van PR 2 verwijderd; om 12:15:44 UTC is test-Prometheus opnieuw gestart. Om 12:15:52 UTC bevatte de actieve targetlijst alleen PR 1, maar `up` bevatte nog PR 1 én PR 2 met waarde 1 en de recording rule telde 2. Grafana toonde de verwijderde PR 2 daardoor tijdelijk als `Reachable`. Om 12:20:35 UTC verdween de oude reeks uit de instant query, circa 4 minuten en 51 seconden na de herstart. Dit is een **mislukte actuele inventariscontrole** en blokkeert acceptatie van de wijziging als volledig betrouwbaar. De screenshot hierboven toont de dashboardzijde; de aantallen komen uit de afzonderlijk gecontroleerde Prometheus-API.

De statusregel is daarna aangepast: zodra een `up`- of probe-sample 60 seconden oud is, toont de preview `No probe data`. Een herhaalde proef en promtool-fixtures bevestigden dat de oude reeks na die grens oranje werd; de tabelquery onderdrukte daarbij de oude responstijd. Dit beperkt de misleidende groene status, maar de eerste minuut kan een oude waarde nog groen zijn en de geregistreerde teller kan tot het verlopen van de reeks te hoog blijven. Om 12:23:30 UTC telde de regel bijvoorbeeld 2, terwijl de actieve targetlijst alleen PR 1 bevatte en de oude PR 2-status 2 was. De later visueel geteste regelkopie had SHA-256 `f0656f1ec33f14fd54bc421be339f7090225a42b2bd8c6372ee4eaed3c2d2649`; de toen geteste dashboardkopieën hadden SHA-256 `d3a2da63c584df9083b6a88187bcb8ea2b971606c7fbbac11fef433471e19a90` (Overview) en `5cd93b4ff939cbe9b230794387726497b5c5f527fb2c7c107aced5686ddae08a` (Previews). Een latere tekstwijziging verduidelijkt de panelbeschrijving.

De volledige lokale statusproef is na deze regelwijziging herhaald: alle acht situaties uit de tabel en de consolecontroles slaagden opnieuw. Ook de aparte HTTP-500-proef met herstel en cleanup slaagde opnieuw met de aangepaste regel. De drie aangepaste tabelqueries zijn ook rechtstreeks door test-Prometheus geaccepteerd. Aanvullende promtool-fixtures voor oude samples en een probe met een afwijkende commit slaagden. Bij die hertest hadden de dashboardkopieën na de tekstwijziging SHA-256 `b7f645f7fdf1982b8f586149a5115263742ecb4f0baf690f24f2a1472f2e477b` (Overview) en `98347b2c59f03d83bd3fa248d111316e54106b9e2474ccc2632a7d4beca38c82` (Previews); de regelhash bleef gelijk.

Een losse proefquery die `up`-samples ouder dan 60 seconden uitsloot gaf later 1, gelijk aan de targetlijst. Dit is nog geen goedgekeurde oplossing: bij vertraagde scrapes kan zo'n filter ook een werkelijk geregistreerd target laten verdwijnen. Er is een inventaris nodig die de actieve targetlijst betrouwbaar onderscheidt van oude meetreeksen; dit moet eerst ontworpen en opnieuw getest worden.

Een aanvullende geïsoleerde proef met een Python-testfixture gaf daadwerkelijk HTTP 500: `up=1`, `probe_http_status_code=500`, `probe_success=0` en status `Unreachable`; de tellers waren twee geregistreerd en één onbereikbaar. Na omschakeling naar HTTP 200 werd de status `Reachable` en de teller onbereikbaar nul. Na cleanup verdween PR 2 en bleef PR 1 bereikbaar. De proef eindigde met exitcode 0. SHA-256 van het uitgevoerde proefscript met LF-regelafbrekingen: `e3d30e18fbc96e8c725750d2be9b2e4f97adf75b4850560d290dc20ddd09471e`; de regelbestandhash was gelijk aan die hierboven.

Een doelbewust mislukte scrape van PR 5, terwijl de exporter UP was, gaf status 2. `PreviewProbeScrapeFailed` werd pending om 07:43:46 UTC en daarna firing. Na het stoppen van de exporter verdween de per-previewwaarschuwing; na cleanup waren target en alert van PR 5 verdwenen en bleef PR 1 bereikbaar. De fixturewijziging werd eerst niet ingelezen omdat het testbestand via een afzonderlijke bindmount was vervangen; de test-Prometheus is daarop opnieuw aangemaakt. Geen gedeelde service is herstart.

De configuratie en tien regels zijn met `promtool` van Prometheus v3.17.0 gecontroleerd. Regeltests voor lege inventaris, bereikbaarheid, mislukte scrape, ontbrekende metric, herstel, cleanup en onderdrukking van per-previewalerts bij exporteruitval slaagden. Alle vier dashboardbestanden zijn als JSON geparseerd; dashboard- en datasource-UID's zijn behouden. Compose-configuratie van de teststack was geldig.

## Grenzen en open punten

- Bij het stoppen van test-Prometheus gaf Grafana's datasourcequery een fout. De aangepaste statpanelen tonen `Monitoring unavailable` na de query; oude waarden kunnen tijdens de lopende query kort zichtbaar blijven. Niet alle historische grafieken en hostkaarten zijn apart visueel op uitval getest.
- Een afzonderlijke alert voor een ontbrekende `probe_success` bij een geslaagde scrape ontbreekt; deze toestand is wel zichtbaar in de status.
- Na een herstart kan de actuele teller een verdwenen preview blijven meetellen tot de achtergebleven meetreeks verloopt. De aangepaste statusregel markeert oude data vanaf 60 seconden als onbekend, maar daarvoor kan de vroegere groene status nog zichtbaar zijn. De actieve targetlijst en de dashboardinventaris spreken elkaar dan tegen. Los dit op en herhaal de herstart- en cleanupproef voordat de wijziging als reviewklaar wordt beschouwd.
- De live previewlabels, de echte proxyroute en de alertcyclus met een tijdelijke preview moeten nog met Lars worden gevalideerd. Er zijn geen externe meldingen getest.
- De publieke hoofddemo gaf bij een afzonderlijke leescontrole op 27 december 2026 HTTP 200 en `{"status":"ok"}`. Die controle bewijst niet de bereikbaarheid vanaf de monitoring-VM of de live alertcyclus.
# Aanvullende herstartverkenning

In een afzonderlijke Docker-in-Docker-engine is Prometheus v3.17.0 met twee
testtargets gestart; tijdens de stop is target PR 2 verwijderd en daarna is
Prometheus met hetzelfde opslagvolume herstart. Deze verkenning gebruikte een
scrape-interval van twee seconden, niet de productie-instelling van 15 seconden.
Vier seconden na het starten gaf de Targets-API tijdelijk een lege lijst, terwijl
zowel `up` als `prometheus_target_scrape_pool_targets` nog twee targets meldden.
Na verdere opstart meldde de actieve Targets-API alleen PR 1 en gaf de
scrape-poolmetric het aantal één; `up` bevatte nog PR 1 én PR 2. Het filter op
de tijd van de laatste `up`-sample ten opzichte van `process_start_time_seconds`
liet in deze proef eveneens beide targets zien. Geen van deze losse signalen
bewijst dus tijdens alle opstartfasen een juiste actuele inventaris. De teller
en tabel zijn daarom niet als opgelost of reviewklaar aangemerkt.

Het [reproduceerscript](prometheus-inventaris-verkenning.sh) en de [ruwe uitvoer](prometheus-inventaris-verkenning-uitvoer.txt) staan bij dit bewijs. Het script bevat nu een extra beveiliging tegen gebruik zonder expliciet aangewezen wegwerpengine en tegen bestaande testresources. De API-uitvoer bevat
uitsluitend gegevens van de lokale testengine. Een vervolgontwerp moet ook de
gereedheid en versheid van de inventarisbron aantonen voordat nul of groen wordt
getoond, en de identiteit van verwijderde targets toetsen, niet alleen het aantal.
