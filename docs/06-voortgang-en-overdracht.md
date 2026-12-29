# Voortgang en overdracht

## Startstand - 4 december 2026

- Bestaande GitHub-repository met README en zes algemene issues is live gelezen.
- Toolkeuzes en Proxmox-richting zijn in deze documentatiestart verwerkt.
- Lars heeft gemeld dat de plan-URL in Canvas is ingediend en Proxmox door de docent is toegestaan.
- Proxmox, OpenVPN, app, pipeline en monitoring zijn nog niet door dit plan als werkend aangetoond.
- Geen installaties, deployments, wijzigingen aan thuisrouter of SSD-wisacties uitgevoerd bij deze documentatieronde.

## Na iedere werksessie aanvullen

Datum / uitvoerder / fase of issue:

1. Begintoestand en doel.
2. Gewijzigde bestanden en relevante commit/PR.
3. Wat geïnstalleerd of geconfigureerd is.
4. Welke controles werkelijk uitgevoerd zijn, met resultaat.
5. Open fouten en blokkeringen.
6. De eerstvolgende concrete taak en voorwaarden.
7. Afgesproken besluiten en reviewer.

Een gekozen tool is niet geïnstalleerd; een draaiende container is geen bewijs van externe bereikbaarheid; een backupbestand is geen geslaagde restore. Houd deze statussen apart.

## Hervatten door een ander groepslid, eventueel met AI-ondersteuning

Controleer actuele main, lokale wijzigingen en de betreffende issue. Lees de laatste overdracht en testresultaten. Werk geen onbetrouwbare oude scripts uit een chat blind af. Vraag alleen ontbrekende informatie die voor de aangewezen uitvoering nodig is.

## Aanvulling - 5 december 2026

Lars bevestigt zijn centrale rol voor Proxmox, platform en integratie. Het voorstel voor zelfstandige app-/container- en monitoring-/validatiepakketten staat in docs/09-werkverdeling.md; Sam/Senne zijn nog niet aan die pakketten toegewezen. AI ondersteunt het werkproces volgens docs/08-ai-gebruik.md. De relevante projectchat over Proxmox is geraadpleegd; de laatst gelezen stappen betreffen een Ubuntu-beheer-VM-installatie op de MSI. Daarmee is nog geen afgeronde server- of VPN-test bevestigd.

## Aanvulling - 9 december 2026: definitieve verdeling en Git-werkwijze

Lars bevestigt het groepsbesluit: onderdeel 1 platform/integratie blijft bij Lars; onderdeel 2 app/tests/containers gaat naar Sam; onderdeel 3 monitoring/validatie gaat naar Senne. Senne coördineert P12/P13; iedereen blijft verantwoordelijk voor eigen technische uitvoering, bewijs en presentatie-inhoud. De open naamtoewijzing uit de notitie van 5 december is hiermee vervallen.

De werkverdeling, startgids, fase-eigenaren, besluiten, AI-instructies en werkafspraken zijn met Codex-ondersteuning bijgewerkt op dev-lars. Aansluitafspraken zijn als open beslispunten vastgelegd, zonder poorten, versies, toegang of deadlines te verzinnen. Eerste voorbereidingsresultaten zijn beschreven; ze zijn nog niet uitgevoerd of afgevinkt.

GitHub-branches dev-lars/dev-sam/dev-senne bestaan. Op Lars’ laptop staan de eigen werkmap en afzonderlijke reviewmappen onder Documents/GitHub. Dit bewijst niet dat de laptops van Sam en Senne al ingericht zijn. Mainbeveiliging met PR en twee goedkeuringen is in Chrome gecontroleerd. De documentwijzigingen moeten via peer review naar main; GitHub-issuewijzigingen en publicatie worden apart op hun resultaat gecontroleerd. Geen services geïnstalleerd of serverrechten gewijzigd in deze sessie.

## Aanvulling - 15 december 2026: Senne, P10.01-P10.02 ([issue #5](https://github.com/Salase-Digital/PreviewSpace/issues/5))

1. **Begintoestand en doel:** repository nog zonder monitoringcode. Doel: beperkt meetplan, voorstel voor targets en resources, en een lokale proefopzet op dev-senne (eerste afgebakende resultaat uit [docs/10](10-aansluitafspraken.md)).
2. **Gewijzigd:** [docs/12-monitoring-meetplan.md](12-monitoring-meetplan.md), map `monitoring/`, `docs/bewijs/T14-lokale-proef-2026-12-15.md`, statuscellen van het monitoringcontract in docs/10, link in README. Pull Request vanaf dev-senne naar main.
3. **Geïnstalleerd/geconfigureerd:** niets op Proxmox of de VM's. Prometheus, Grafana, blackbox- en node-exporter zijn alleen lokaal geconfigureerd als Compose-stack.
4. **Controles:** `promtool check config/rules` geslaagd; lokale proef T14 met twee nep-previews 10/10 geslaagd; dashboard visueel gecontroleerd. Uitgevoerd met Claude-ondersteuning in een cloudtestcontainer onder aansturing van Senne; nog niet door Senne zelf op de eigen pc herhaald. T14 in het validatieplan blijft "niet uitgevoerd" tot de serverproef.
5. **Open:** geen Docker op Sennes pc; Grafana 13 heeft 512 MB nodig (256 MB liep vast); plaatsing monitoring-VM, targetschrijver en healthpad zijn nog af te spreken.
6. **Volgende taak:** review door Lars en Sam; met Lars plaatsing en targetcontract afspreken, met Sam het healthpad. Daarna Ansible-rol voor de monitoringstack en node-exporter.
7. **Besluiten en reviewer:** docs/12 is een voorstel, geen besluit. Reviewers: Lars en Sam (twee goedkeuringen voor main).

## Aanvulling - 16 december 2026: code in het Engels, documentatie in het Nederlands

Senne spreekt af dat documentatie in het Nederlands blijft en dat apps, scripts en code in het Engels zijn. Op dev-senne is de monitoringcode daarom met Claude-ondersteuning naar het Engels omgezet: commentaar, scriptuitvoer en foutmeldingen, alertnamen (`PreviewOnbereikbaar` werd `PreviewUnreachable`, `HostCPUHoog` werd `HostCPUHigh`, `HostRAMHoog` werd `HostRAMHigh`, `HostSchijfBijnaVol` werd `HostDiskAlmostFull`), de recording rule (`previewspace:active_previews:count`), het hostlabel `role` en de paneeltitels van het dashboard. Codebestanden zijn hernoemd: `monitoring/proef/` werd `monitoring/trial/` (`t14-trial.sh`, `compose.trial.yml`) en het dashboard werd `previewspace-overview.json`. Documentatiebestanden behouden hun Nederlandse namen. De regel staat ook in AGENTS.md.

Controles: `bash -n` op beide scripts, YAML- en JSON-syntax, en `preview-target.sh add/list/remove` in een tijdelijke map geslaagd. `promtool` en de T14-proef zijn na de hernoeming niet opnieuw uitgevoerd (geen Docker in deze omgeving); Senne herhaalt de proef lokaal.

## Aanvulling - 16 december 2026: monitoringinterface in PreviewSpace-stijl (P10.04)

1. **Begintoestand en doel:** één algemeen dashboard in standaardstijl. Senne vraagt een moderne, futuristische en makkelijk bruikbare interface die bij het product past.
2. **Gewijzigd:** vier dashboards (overview als startpagina, previews, servers, monitoring health), een Grafana-image met logo en stylesheet (`monitoring/grafana/Dockerfile`, `branding/`), een eigen statuspagina in Prometheus (`monitoring/prometheus/consoles/`), `compose.yml`, de monitoringhandleiding en docs/12. Alertregels en targetcontract zijn niet gewijzigd.
3. **Geïnstalleerd/geconfigureerd:** alleen lokaal op de pc van Senne; niets op Proxmox.
4. **Controles:** T14-proef lokaal 10/10 geslaagd, met de Engelstalige scripts; zie [bewijs](bewijs/P10-monitoring-ui-2026-12-16.md). Uitgevoerd door Claude in opdracht van Senne.
5. **Open:** de branding van Grafana is geen officieel ondersteunde instelling en moet na elke versie-update gecontroleerd worden. De ingebouwde interface van Prometheus kan geen eigen stijl krijgen. Lokaal geeft een WSL-mount altijd `HostDiskAlmostFull`.
6. **Volgende taak:** review door Lars en Sam. Lars houdt er bij de Ansible-rol rekening mee dat het Grafana-image op de server gebouwd wordt.
7. **Besluiten en reviewer:** nog geen review.

## Aanvulling - 22 december 2026: platform en onafhankelijke reviews

- Proxmox draait met de bestaande VPN en de via Terraform aangemaakte runtime- en test-VM. SSH en Ansible zijn vanaf de Management-VM getest. De Ubuntu-updates en de daaropvolgende herstart van de runtime zijn gecontroleerd. De Terraform- en Ansible-configuratie staat voorlopig op de Management-VM.
- Op de test-VM zijn Docker Engine 29.10.2 en Compose v5.8.1 geïnstalleerd en functioneel gecontroleerd. Lars herhaalde T14 op deze VM voor [PR #18](https://github.com/Salase-Digital/PreviewSpace/pull/18). De monitoringstack is gemerged.
- Lars testte de Flask-app van [PR #19](https://github.com/Salase-Digital/PreviewSpace/pull/19) vanuit een schone Windows-kopie van commit `422fb81` met Python 3.12.10. Pytest gaf 5 geslaagde tests. De hoofdpagina, versie en healthcheck zijn via Flask en Waitress gecontroleerd.
- Volgende stappen: Docker en persoonlijke toegang voor Sam op de runtime-VM. Daarna de monitoring-VM provisionen en Sennes toegang testen. De koppeling van monitoring aan echte previews volgt tijdens integratie.

## Aanvulling - 27 december 2026: voorstel previewstatus

Codex bereidde in opdracht van Senne op basis van main `0d49bd2` een wijziging voor waarmee Grafana en de Prometheus-console dezelfde inventaris- en statusdefinities gebruiken. Een afzonderlijke waarschuwing signaleert individuele probe-scrapefouten wanneer de exporter bereikbaar is. De wijziging staat als concept in [PR #34](https://github.com/Salase-Digital/PreviewSpace/pull/34) en is niet uitgerold. De scenario's op een afzonderlijke testengine, inclusief een echte HTTP-500-respons en screenshots in Chrome, staan in het [testbewijs](bewijs/preview-status-2026-12-27.md). Een aanvullende herstartproef vond een **blokkerende afwijking**: een target dat tijdens de Prometheus-stop werd opgeruimd bleef na herstart tijdelijk groen in de teller, hoewel het uit de actieve targetlijst verdwenen was. Los dit op en hertest vóór review. De live alertproef en controle van previewlabels en proxyconfiguratie blijven open met Lars. Niet alle bestaande grafieken en hostkaarten zijn op databronuitval gecontroleerd.

## Aanvulling - Jenkins, publieke runtime en previewproef

- **P06:** De containerproef uit [PR #24](https://github.com/Salase-Digital/PreviewSpace/pull/24) startte op de runtime-VM twee Compose-projecten met resource- en loglimieten. Beide gaven HTTP 200. Na het opruimen van één project bleef het tweede bereikbaar. Duurbelasting is nog niet gemeten.
- **P07:** Na [PR #28](https://github.com/Salase-Digital/PreviewSpace/pull/28) startte Jenkins-build `previewspace-main-check #6` via een SCM-wijziging. Acht tests slaagden, JUnit verwerkte de resultaten en de console-uitrol op de test-VM werd via HTTP gecontroleerd. De vervolgjob `dashboard-deploy-verify #3` verifieerde het reeds draaiende Servers-dashboard voor dezelfde commit. De aparte jobs `previewspace-image-build-test #3` en `publish-tested-image #2` bouwden, testten en publiceerden het image voor commit `6481845` naar GHCR. De runtime haalde het image handmatig op met een leescredential.
- **P08:** [PR #29](https://github.com/Salase-Digital/PreviewSpace/pull/29) legt de runtimeconfiguratie vast. De hoofddemo was via 5G bereikbaar na een herstart van de runtime-VM. De automatische DuckDNS-update is bevestigd. Een volledige heropbouw vanuit Git en een echte WAN-IP-wissel zijn nog te testen.
- **P09:** [PR #30](https://github.com/Salase-Digital/PreviewSpace/pull/30) voegt het beheerscript voor PR-previews toe. Een update naar een tweede image en herstel bij een gesimuleerde verificatiefout zijn op de runtime-VM getest met scriptcommit `44e5679`. Jenkins-job `previewspace-images/runtime-ssh-check #2` weigerde een niet-toegestane opdracht, rolde testpreview `999999` met een reeds opgehaald image uit en verifieerde de URL via HTTPS. De job ruimde de route en container daarna op. De hoofddemo gaf aan het einde status ok.
- **Volgende integratie:** Laat Jenkins handmatig een echte PR-preview uitrollen met de commit en digest uit de bijbehorende geteste build. Test daarna automatisch ophalen uit GHCR, koppeling aan openen/bijwerken/sluiten van PR's en het toevoegen en opruimen van monitoringtargets.

## Aanvulling - 27 december 2026: uitgebreide demo-app (P05, voorbereiding P13)

1. **Begintoestand en doel:** de app toonde alleen een versie. Senne vraagt een leukere, uitgebreide app om het project mee voor te stellen.
2. **Gewijzigd:** `app/`, `tests/test_app.py` en [de handleiding van de app](runbooks/applicatie.md). Dockerfile, `compose.yaml`, `preview.py` en `requirements.txt` zijn niet gewijzigd. De QR-code gebruikt `qrcode-generator` 2.0.4 (MIT), opgenomen in `app/static/vendor/`.
3. **Geïnstalleerd/geconfigureerd:** niets op de servers.
4. **Controles:** pytest met Python 3.12: 37 geslaagd. In een testcontainer met de limieten van de server (128 MB, 0,5 CPU, geen capabilities) draaiden drie versies achter Traefik v3.5 onder `/`, `/pr-12/` en `/pr-13/`. Met 60 gelijktijdige gebruikers gaven 2280 verzoeken geen fouten; de container gebruikte ongeveer 23 MB. Uitgevoerd door Claude in opdracht van Senne.
5. **Opgelost:** de vorige app laadde `/static/style.css` vanaf de hoofdmap. Onder `/pr-<nummer>/` kwam die stijl daardoor van de hoofddemo en niet van de preview.
6. **Open:** nog niet uitgerold op `ps-runtime01`. De app valt onder het onderdeel van Sam; review door Sam en Lars.

## Aanvulling - 27 december 2026: demo-app 3.0 met 3D-wereld (P05, voorbereiding P13)

1. **Begintoestand en doel:** vervolg op de uitgebreide demo-app hierboven. Senne vraagt een gekker ontwerp als volledige website, en een eenvoudige codewijziging waarmee je toont dat een commit de draaiende preview aanpast.
2. **Gewijzigd:** `app/`, `tests/test_app.py` en [de handleiding van de app](runbooks/applicatie.md), met daarin een demoscenario. Nieuw in `app/static/`: three.js 0.188.0 (MIT) en de lettertypes Unbounded en Figtree (OFL). Dockerfile, `compose.yaml`, `preview.py` en `requirements.txt` zijn niet gewijzigd.
3. **Geïnstalleerd/geconfigureerd:** niets op de servers.
4. **Controles:** pytest met Python 3.12: 42 geslaagd. Twee verschillende commits tonen in Chromium pixel voor pixel dezelfde scène; alleen `--rocket` wijzigen verandert alleen de raket. In testcontainers met de limieten van de server achter Traefik v3.5: 60 gelijktijdige gebruikers, 3800 verzoeken zonder fouten, ongeveer 31 MB geheugen. In Chromium: lancering, beide games, quiz, pipeline-simulatie en een nieuwe versie terwijl de pagina open stond. Uitgevoerd door Claude in opdracht van Senne.
   Na Sennes test op een echte gsm is de gsm-weergave verbeterd en nagekeken met gesimuleerde schermen van een iPhone 14 (rechtop en gekanteld) en een Galaxy S9+.
5. **Open:** vloeiendheid op echte gsm's en laptops is niet gemeten; de testomgeving heeft geen grafische kaart. Nog niet uitgerold op `ps-runtime01`.

## Aanvulling - 27 december 2026: homepage met previewzoeker (P08/P09)

1. **Begintoestand en doel:** `/` toonde de Flask-app. Bezoekers moeten een actieve preview op PR-nummer kunnen vinden.
2. **Gewijzigd:** nieuwe service in `infra/runtime/portal/`, routebestand `infra/runtime/traefik/routes/portal.yml` en de runtimehandleiding. De Flask-app verhuist op de publieke site naar `/demo/`. `/health` en de PR-routes blijven gelijk.
3. **Geïnstalleerd/geconfigureerd:** niets op de VM's.
4. **Controles:** route-, browser- en terugzetproef lokaal geslaagd; zie [bewijs](bewijs/P08-homepage-2026-12-27.md). Uitgevoerd door Claude in opdracht van Senne.
5. **Open:** uitrol en live controles op `ps-runtime01`. Controleer of een Jenkins-job of monitor buiten deze repository op `/` de versie van de app verwacht; die moet dan `/demo/` gebruiken.
6. **Volgende taak:** Lars en Senne stemmen de uitrol af volgens de [handleiding](../infra/runtime/portal/README.md).
7. **Besluiten en reviewer:** nog geen review.

## Aanvulling - 28 december 2026: Grafana-design met DM Sans (P10.04)

1. **Begintoestand en doel:** de monitoringbasis van Lars staat in main ([PR #41](https://github.com/Salase-Digital/PreviewSpace/pull/41)): vijf dashboards en een hosts-scrape om de 5 seconden. Lars vraagt één consistente visuele afwerking van alle vijf schermen, met de DM Sans-demo als referentie en zonder wijziging aan de werking.
2. **Gewijzigd:** `monitoring/grafana/branding/` (stylesheet, DM Sans, iconen), `monitoring/grafana/Dockerfile`, de presentatie-instellingen in de vijf dashboards en de [monitoringhandleiding](../monitoring/README.md). Panelen, queries, databronnen, links, tijdvensters en verversopties zijn gelijk aan main. Prometheus, Compose, Jenkins en de homepage zijn niet gewijzigd.
3. **Geïnstalleerd/geconfigureerd:** niets op de VM's. Alles draaide in een tijdelijke testcontainer.
4. **Controles:** alle schermen bekeken in een echte Grafana 13.4.0 met Chromium en Firefox, doorklikken getest en de dashboards automatisch vergeleken met main; zie [bewijs](bewijs/P10-grafana-design-2026-12-28.md). Uitgevoerd door Claude in opdracht van Senne.
5. **Open:** beoordeling door Lars. Na een merge start `previewspace-main-check` de Jenkins-job `dashboard-deploy-verify` met de nieuwe hash van `previewspace-servers.json`. Die job staat niet in deze repository; Lars kijkt vóór de merge na of de job enkel controleert of ook uitrolt. Het volledige ontwerp vraagt ook een nieuwe build van het Grafana-image. De kaarten "Homepage" en "Main demo" vragen de Prometheus-job `services` op; die komt met [PR #43](https://github.com/Salase-Digital/PreviewSpace/pull/43) van Lars.
6. **Volgende taak:** Lars beoordeelt het ontwerp. Daarna volgt dezelfde stijl op de homepage, in een aparte wijziging.
7. **Besluiten en reviewer:** Lars en Senne vonden een eerste versie te veel op standaard-Grafana lijken; dit is de tweede versie. Reviewer is Lars. Nog geen review van deze versie.

## Aanvulling - 29 december 2026: homepage in de stijl van Grafana (P08)

1. **Begintoestand en doel:** het Grafana-design uit [PR #45](https://github.com/Salase-Digital/PreviewSpace/pull/45) staat in main. De homepage krijgt dezelfde stijl, zonder wijziging aan de werking. De live homepage is nieuwer dan main: `index.html`, `portal.css`, `portal.js` en `nginx.conf` verschillen, en die versie staat in geen enkele branch.
2. **Gewijzigd:** `portal.css`, met DM Sans, pictogrammen en licenties in `infra/runtime/portal/html/portal-assets/`. Een `.gitattributes` in de portalmap beschermt het lettertype. De [handleiding](../infra/runtime/portal/README.md) kreeg een stuk over de vormgeving. `index.html`, `portal.js`, `nginx.conf`, Compose, routes, Jenkins, Grafana en het teampaneel zijn niet gewijzigd.
3. **Geïnstalleerd/geconfigureerd:** niets op de VM's.
4. **Controles:** werking vergeleken met de oude stijl, browser- en routeproef, contrast, toetsenbord en schermgroottes; zie [bewijs](bewijs/P08-homepage-design-2026-12-29.md). Uitgevoerd door Claude in opdracht van Senne.
5. **Open:** de live bestanden moeten eerst in main staan, anders verdwijnt bij een uitrol de kaart met het teampaneel. DM Sans heeft `font-src 'self'` nodig in `nginx.conf`. Het teampaneel op het andere domein houdt zijn eigen stijl; dat is een aparte wijziging in `infra/preview-trigger/static/`.
6. **Volgende taak:** Lars beoordeelt de screenshots en de diff. Daarna spreken Lars en Senne de PR, de merge en de uitrol af.
7. **Besluiten en reviewer:** reviewer is Lars. Nog geen review.

## Aanvulling - 27 december 2026: monitoringreview en T14

- Codex controleerde in opdracht van Senne Grafana en Prometheus live: één geregistreerd hosttarget voor monitoring was UP; VPN, runtime, test en CI ontbraken in de actieve hostlijst. Er waren geen actieve previewtargets; vijf alertregels waren inactief. Dit is een momentopname en bewijst niet dat ontbrekende VM's uitstaan.
- De Prometheus-consolelink naar Grafana op poort 3000 liep vast; toegang via de interne HTTPS-proxy werkte. Stem live wijzigingen aan configuratie en proxy af met Lars.
- De lokale T14-pollingcorrectie is met twee fictieve previews op een afzonderlijke Docker-engine getest: eerst 10 controles en na uitbreiding met actieve targets en `up` 14 controles geslaagd; zie het [testbewijs met hashes en beperkingen](bewijs/T14-lokale-proef-2026-12-27.md). De oorspronkelijke Docker Desktop-containers zijn ongemoeid gelaten.
- Open: gezamenlijke alertcyclus met Lars voor een echte tijdelijke preview, inclusief herstel en cleanup, commit en Jenkins-run. Test daarna apart scrape-uitval en ontbrekende probegegevens voordat de previewtellers en statusweergave als correct worden beschouwd.

## Overdracht na de technische eindvalidatie

- De geteste homepageversie is `0c7ef05`. [PR #50](https://github.com/Salase-Digital/PreviewSpace/pull/50) legde de resultaten en beperkingen vast in het [validatieplan](05-validatieplan.md#eindvalidatie-op-basis-van-0c7ef05).
- De demonstratie gebruikt maximaal twee gelijktijdige previews. T02 omvat een geïsoleerde Terraform-proef met een herhaalplan en Ansible-syntax- en doelcontrole. De volledige APT-run valt buiten de opleverproef.
- Senne bevestigde Jenkins-toegang en zijn teamlogin. Voor Sam blijft eigen verificatie open. De opruiming van de tijdelijke Terraform-rechten en proef-VM is nog niet bevestigd.
- Werk eerst de opleverdocumentatie en PowerPoint af onder [issue #6](https://github.com/Salase-Digital/PreviewSpace/issues/6). Bereid daarna in een aparte sessie de presentatievolgorde, sprekers, demoaccounts, laptop en tabbladen, repetitie en uitwijkmateriaal voor.
- Controleer de inleververeisten en bevestig de daadwerkelijke indiening afzonderlijk in issue #6.
