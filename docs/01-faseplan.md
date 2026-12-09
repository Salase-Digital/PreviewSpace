# Volledig faseplan - PreviewSpace

**Versie 1.0 - 4 december 2026.** Tools zijn vastgelegd; uitvoeringsdetails worden in de betreffende fase onderzocht en bevestigd. De 112 stappen hieronder zijn planning, geen installatie- of testbewijs. Pakketverdeling bevestigd op 9 december 2026: Lars platform/integratie, Sam P05/P06, Senne P10 en coördinatie P12/P13. Reviewers en streefdata worden door de groep afgesproken.

## Visueel overzicht

```mermaid
flowchart TD
  P00["P00 Team en scope"] --> P01["P01 Lenovo / Proxmox"]
  P01 --> P02["P02 Terraform / VM’s"] --> P03["P03 Ansible / Ubuntu"]
  P00 --> P05["P05 Flask / pytest"]
  P03 --> P04["P04 OpenVPN"]
  P03 --> P06["P06 Docker-proef"]
  P05 --> P06
  P06 --> P07["P07 Jenkins / GHCR"]
  P06 --> P08["P08 Traefik / DNS / HTTPS"]
  P04 --> P08
  P07 --> P09["P09 Previewlevenscyclus"]
  P08 --> P09
  P03 --> P10["P10 Monitoring"]
  P08 --> P10
  P03 --> P11["P11 Backup / restore"]
  P09 --> P12["P12 Integratie / heropbouw"]
  P10 --> P12
  P11 --> P12
  P12 --> P13["P13 Oplevering / demo"]
```

## Afhankelijkheden en mijlpalen

- P05 kan na P00 parallel met hostwerk lopen; de app heeft nog geen Proxmox nodig.
- P02/P03 leveren de eerste reproduceerbare Ubuntu-VM op; P06 de handmatige containerproef.
- P04 regelt gebruikerstoegang, niet het transport van GitHub-events.
- P07 bouwt images; P08 regelt routes; pas P09 maakt de volledige levenscyclus automatisch.
- P10 en P11 starten zodra de vereiste basis bestaat. Stel backups en metingen niet uit tot de verdediging.
- P12 test geïntegreerd; P13 levert een consistente release en demonstratie op.

## Uitvoeringsregel per fase

Startvoorwaarden controleren > uitvoering in kleine stappen > testresultaten bewaren > andere reviewer > documentatie/overdracht bijwerken. Stop afhankelijke uitvoering bij een blokkerende fout. Issuecheckboxes zijn leidend voor actuele voortgang; vink dit document niet automatisch af.

## P00 - Team, scope en werkafspraken

**Doel:** Een gezamenlijk startpunt en een beheersbare planning voor Sam, Lars en Senne.

**Startvoorwaarden:** teamstart.

**Primair verantwoordelijk:** Gezamenlijk. **Reviewer per taak / streefdatum:** nog samen af te spreken.

### Stappen

- [ ] **P00.01** Lees README, faseplan en besluitenregister samen; bevestig scope en verwerking van de docenttoestemming voor Proxmox.
- [ ] **P00.02** Controleer persoonlijke GitHub-toegang, projectbord en Discord; deel geen persoonlijke accounts.
- [ ] **P00.03** Leg per fase uitvoerder en reviewer vast; plan beschikbare werkmomenten en integratieoverleg. Namen en deadlines worden niet vooraf ingevuld.
- [ ] **P00.04** Bevestig de eerste versie: één vertrouwde repository, kleine Flask-app zonder database, previews per pull request, updates en opruiming.
- [ ] **P00.05** Bevestig maximaal twee previews als startvoorstel, gedrag bij een derde aanvraag en de doelgroep van de previewlinks.
- [ ] **P00.06** Leg branch- en commitafspraken vast; werk via pull requests met een review door een ander groepslid.
- [ ] **P00.07** Controleer de actuele Canvas-eisen en oplevermomenten; de eerdere planindiening is niet de eindoplevering.
- [ ] **P00.08** Houd belangrijke Discord-besluiten, blokkeringen en retrospectives ook in GitHub bij.

### Acceptatie en bewijs

- Iedere actieve taak heeft een eigenaar, reviewer en controleerbaar resultaat.
- De scope en nog open uitvoeringskeuzes zijn door het team besproken.
- Bewaar relevante uitvoer, commit/run en review; geen secrets in bewijs.

**Op te leveren:** `README.md`, `CONTRIBUTING.md`, `docs/03-besluiten-en-open-punten.md`, `GitHub Issues en Projects`.

**Aandachtspunt:** Bestaande toegang en planindiening zijn door Lars gemeld; acceptatie van alle uitnodigingen en teamakkoord niet automatisch als getest afvinken.

## P01 - Lenovo veilig voorbereiden en Proxmox installeren

**Doel:** Een stabiele host als fundament, met herstelmogelijkheid en aantoonbare netwerktoegang.

**Startvoorwaarden:** P00.

**Primair verantwoordelijk:** Lars. **Reviewer per taak / streefdatum:** nog samen af te spreken.

### Stappen

- [ ] **P01.01** Controleer huidige hardware, vrije opslag, virtualisatie, ethernetadapter, kabel, stroomvoorziening en koeling.
- [ ] **P01.02** Maak en controleer eerst de afgesproken Windows-herstelimage; bestandenkopieën zijn geen volledige systeemimage.
- [ ] **P01.03** Leg expliciete toestemming voor het wissen van de interne SSD vast; voer pas daarna de installatie uit.
- [ ] **P01.04** Kies een ondersteunde Proxmox-versie en opslagindeling; neem ruimte voor VM’s, backups en vrije marge op.
- [ ] **P01.05** Installeer Proxmox, configureer beheeraccount, updates en tijdsynchronisatie; leg bootstrapstappen vast.
- [ ] **P01.06** Configureer vast beheeradres of DHCP-reservering en een passende netwerkbridge; voorkom IP-conflicten.
- [ ] **P01.07** Test bereikbaarheid vanaf de beheercomputer en na een herstart; controleer dat slaapstand of klepgedrag de server niet onderbreekt.
- [ ] **P01.08** Documenteer lokaal aanzetten, netjes afsluiten en herstel bij verbindingsverlies. Starten via smart plug of Wake-on-LAN is niet bewezen.

### Acceptatie en bewijs

- Proxmox blijft na een herstart via het afgesproken interne adres bereikbaar.
- Herstelimage en opslagindeling zijn gecontroleerd; installatie is vastgelegd.
- Bewaar relevante uitvoer, commit/run en review; geen secrets in bewijs.

**Op te leveren:** `docs/runbooks/host.md`, `docs/05-validatieplan.md`.

**Aandachtspunt:** Dit is een uitvoeringstaak, geen toestemming om nu de laptop te wissen. Proxmox-installatie is nog niet aangetoond.

## P02 - VM-ontwerp en provisioning met Terraform

**Doel:** Project-VM’s reproduceerbaar aanmaken zonder afhankelijkheid van handmatig klikken.

**Startvoorwaarden:** P01.

**Primair verantwoordelijk:** Lars. **Reviewer per taak / streefdatum:** nog samen af te spreken.

### Stappen

- [ ] **P02.01** Maak een capaciteitstabel voor host en alle VM’s; bepaal aantallen, rollen, vCPU, RAM, disks en vrije marge.
- [ ] **P02.02** Kies één ondersteunde Ubuntu Server LTS-versie, controleer download en leg versie en checksum vast.
- [ ] **P02.03** Maak een beheersbaar Ubuntu-template met cloud-init en benodigde guest-integratie; beschrijf de eerste bootstrap en templateherbouw.
- [ ] **P02.04** Test een passende Terraform-Proxmox-provider met één tijdelijke VM; controleer API- en eventuele SSH-rechten, versies en TLS-vertrouwen.
- [ ] **P02.05** Leg providerkeuze, versiebeperkingen en lockfile vast; gebruik geen ongecontroleerde latest-versies.
- [ ] **P02.06** Bepaal beveiligde opslag en herstel van Terraform-state; één aangewezen apply-uitvoerder voorkomt gelijktijdige wijzigingen totdat locking ingericht is.
- [ ] **P02.07** Schrijf modules of eenvoudige configuraties voor VM’s, netwerkaansluiting, disks en niet-gevoelige outputs voor Ansible.
- [ ] **P02.08** Voer fmt, validate en plan uit; review en apply; herhaal plan en test gecontroleerd verwijderen van alleen de proef-VM.

### Acceptatie en bewijs

- Proef-VM kan met code opnieuw worden gemaakt; een herhaald plan bevat geen onverwachte wijzigingen.
- State en secrets staan niet in Git; VM-capaciteit past binnen gemeten hostmiddelen.
- Bewaar relevante uitvoer, commit/run en review; geen secrets in bewijs.

**Op te leveren:** `infra/terraform/`, `infra/terraform/.terraform.lock.hcl`, `docs/runbooks/provisioning.md`, `docs/03-besluiten-en-open-punten.md`.

**Aandachtspunt:** Terraform beheert project-VM’s, niet de eigen Proxmox-installatie. Provider is nog niet gekozen; bpg/proxmox is een te toetsen kandidaat.

## P03 - Ubuntu en services configureren met Ansible

**Doel:** Herhaalbare serverconfiguratie en duidelijke scheiding tussen beheer, builds en runtime.

**Startvoorwaarden:** P02.

**Primair verantwoordelijk:** Lars. **Reviewer per taak / streefdatum:** nog samen af te spreken.

### Stappen

- [ ] **P03.01** Maak inventory, hostgroepen, rollen en voorbeeldvariabelen met de afgesproken VM-rollen.
- [ ] **P03.02** Configureer persoonlijke SSH-toegang, beheergebruikers, beperkte sudo-rechten, tijd en updates.
- [ ] **P03.03** Stel netwerktoegang en firewalls gericht in; publiceer alleen de overeengekomen services.
- [ ] **P03.04** Installeer Docker Engine en Compose op de benodigde VM’s; Docker hoort niet rechtstreeks op de Proxmox-host.
- [ ] **P03.05** Bereid rollen voor Jenkins, OpenVPN, Traefik en monitoring voor; hun functionele inrichting volgt in de betreffende fasen.
- [ ] **P03.06** Gebruik Ansible Vault voor gevoelige variabelen; houd het vault-wachtwoord apart en beschrijf hoe bevoegde teamleden toegang krijgen.
- [ ] **P03.07** Scheid voorbeeldconfiguratie van lokale echte instellingen; voorkom secrets in logs en Terraform-state-exports.
- [ ] **P03.08** Voer syntaxcontrole, gerichte playbookruns en een tweede run uit; documenteer verwachte uitzonderingen op idempotentie.

### Acceptatie en bewijs

- Een tweede run brengt geen onverklaarde wijzigingen aan.
- Software is vanuit rollen/configuratie te herstellen; onnodige poorten zijn niet bereikbaar.
- Bewaar relevante uitvoer, commit/run en review; geen secrets in bewijs.

**Op te leveren:** `infra/ansible/`, `docs/runbooks/configuratie.md`, `docs/04-installatie-en-voorbereiding.md`.

**Aandachtspunt:** Installeren is niet hetzelfde als functioneel getest. Iedere service krijgt later een eigen acceptatiecontrole.

## P04 - OpenVPN en externe toegang

**Doel:** De groep kan de interne projectomgeving veilig bereiken wanneer zij niet thuis is.

**Startvoorwaarden:** P03.

**Primair verantwoordelijk:** Lars. **Reviewer per taak / streefdatum:** nog samen af te spreken.

### Stappen

- [ ] **P04.01** Controleer routerbeheer, publieke bereikbaarheid, eventuele CGNAT, IP-wijzigingen en overlappende thuis-/VPN-subnetten.
- [ ] **P04.02** Kies de OpenVPN-VM, adressen, protocol en routerforwarding; publiceer de Proxmox-beheerinterface niet rechtstreeks.
- [ ] **P04.03** Configureer OpenVPN reproduceerbaar; beheer CA en sleutels buiten de openbare repository.
- [ ] **P04.04** Maak per persoon een eigen clientidentiteit en leg intrekken/vernieuwen vast; deel geen gezamenlijk clientprofiel.
- [ ] **P04.05** Beperk routes en firewallregels tot de projectnetwerken en benodigde diensten.
- [ ] **P04.06** Test vanaf een echte externe verbinding met minstens één ander groepslid; alleen testen op het thuis-LAN is onvoldoende.
- [ ] **P04.07** Controleer DNS en toegang tot beheer en previews via VPN; test zowel toegestane als geblokkeerde toegang.
- [ ] **P04.08** Documenteer afhankelijkheid van de Lenovo, lokale herstelroute en toegang voor de docent/demo.

### Acceptatie en bewijs

- Een groepslid bereikt van buitenaf de afgesproken projectdiensten.
- Een ingetrokken client werkt niet meer en overbodige thuisdiensten blijven afgeschermd.
- Bewaar relevante uitvoer, commit/run en review; geen secrets in bewijs.

**Op te leveren:** `infra/ansible/roles/openvpn/`, `docs/runbooks/toegang.md`.

**Aandachtspunt:** OpenVPN is gekozen maar nog niet ingericht. Bij CGNAT of geblokkeerde forwarding wordt het team geïnformeerd; geen ongevraagde toolwissel. VPN ontvangt niet automatisch GitHub-webhooks.

## P05 - Voorbeeldapplicatie en pytest

**Doel:** Een kleine, testbare Flask-app die duidelijk laat zien welke versie in een preview draait.

**Startvoorwaarden:** P00.

**Primair verantwoordelijk:** Sam. **Reviewer per taak / streefdatum:** nog samen af te spreken.

### Stappen

- [ ] **P05.01** Bepaal een minimale pagina-inhoud en één zichtbare wijziging voor de demo; bouw geen uitgebreid beheerportaal.
- [ ] **P05.02** Maak appstructuur, dependencybestand en ontwikkel/testinstructies voor een ondersteunde Python-versie.
- [ ] **P05.03** Implementeer Flask-routes en HTML/CSS; houd configuratie buiten de code.
- [ ] **P05.04** Voeg een health-endpoint en een versie-/commitweergave toe zonder interne secrets of persoonlijke gegevens te lekken.
- [ ] **P05.05** Gebruik pytest en de Flask-testclient voor hoofdroute, healthcheck, versiegedrag en relevante foutafhandeling.
- [ ] **P05.06** Voer tests lokaal uit en voeg een tijdelijk bewust falend testscenario toe voor latere pipelinevalidatie; laat de definitieve main-versie slagen.
- [ ] **P05.07** Leg het productie-startproces vast; de Flask-ontwikkelserver is niet de deploymentserver. Toets een passende WSGI-server tijdens uitwerking.
- [ ] **P05.08** Laat een ander groepslid de app en tests vanaf een schone clone starten.

### Acceptatie en bewijs

- App en tests werken op een tweede ontwikkelomgeving.
- De getoonde versie is controleerbaar en de healthcheck heeft een eenduidig antwoord.
- Bewaar relevante uitvoer, commit/run en review; geen secrets in bewijs.

**Op te leveren:** `app/`, `tests/`, `app/requirements.txt of pyproject.toml`, `docs/runbooks/applicatie.md`.

**Aandachtspunt:** Python/Flask en pytest zijn gekozen; exacte versies en de WSGI-invulling volgen bij implementatie. Geen database nodig voor de basis.

## P06 - Docker-image en handmatige containerproef

**Doel:** Een reproduceerbaar image en een Compose-basis voordat CI/CD wordt aangesloten.

**Startvoorwaarden:** P05, P03.

**Primair verantwoordelijk:** Sam. **Reviewer per taak / streefdatum:** nog samen af te spreken.

### Stappen

- [ ] **P06.01** Schrijf Dockerfile en .dockerignore; gebruik passende vaste versies en draai de app waar mogelijk als niet-root.
- [ ] **P06.02** Neem geen tokens, .env, private keys, ontwikkelcaches of backups in het image op.
- [ ] **P06.03** Bouw lokaal, voer tests uit en start de container met het afgesproken productieproces.
- [ ] **P06.04** Maak Compose-configuratie met parameters voor image, previewidentiteit en netwerk; voorkom vaste conflicterende containernamen.
- [ ] **P06.05** Stel resource- en loglimieten voor en test beschikbare capaciteit met twee containers.
- [ ] **P06.06** Test healthcheck en HTTP-antwoord van buiten de container; controleer versie-identiteit.
- [ ] **P06.07** Verwijder één Compose-project gericht en controleer dat de tweede preview en gedeelde services blijven werken.
- [ ] **P06.08** Documenteer build, start, stop, update en foutopsporing; laat de proef op de runtime-VM herhalen.

### Acceptatie en bewijs

- Twee geïsoleerde Compose-projecten draaien naast elkaar.
- Gericht opruimen beïnvloedt de andere preview niet.
- Bewaar relevante uitvoer, commit/run en review; geen secrets in bewijs.

**Op te leveren:** `app/Dockerfile`, `app/.dockerignore`, `deploy/compose.preview.yml`, `docs/runbooks/containers.md`.

**Aandachtspunt:** Compose scheidt resources logisch, maar is geen sandbox voor willekeurige externe code. Alleen vertrouwde eigen wijzigingen uitvoeren.

## P07 - Jenkins CI en GHCR

**Doel:** Iedere ondersteunde codewijziging automatisch testen, bouwen en traceerbaar publiceren.

**Startvoorwaarden:** P06, P03.

**Primair verantwoordelijk:** Lars. **Reviewer per taak / streefdatum:** nog samen af te spreken.

### Stappen

- [ ] **P07.01** Installeer een ondersteunde Jenkins LTS met passende Java-versie en een beperkte, gedocumenteerde pluginset.
- [ ] **P07.02** Scheid controller en buildagent; voer builds niet uit in de controllercontext. Kies haalbare proces-/VM-isolatie binnen de capaciteit.
- [ ] **P07.03** Richt persoonlijke gebruikers, noodzakelijke rollen en Jenkins Credentials in; beheerconfiguratie zoveel mogelijk reproduceerbaar bewaren.
- [ ] **P07.04** Koppel GitHub en configureer discovery van vertrouwde branches/PR’s; werk webhookbereikbaarheid of periodieke scanning uit.
- [ ] **P07.05** Schrijf Jenkinsfile voor checkout van de bedoelde commit, dependencies, pytest, JUnit-rapportage en Docker-build.
- [ ] **P07.06** Configureer GHCR-packagekoppeling en passende toegang: publicatie vanuit Jenkins met beperkt token, ophalen met alleen leesrecht of anoniem bij bewust publiek package.
- [ ] **P07.07** Publiceer immutable commit-tags of digests; koppel commit, run, image en PR aan elkaar. Gebruik latest niet als enige deploymentidentiteit.
- [ ] **P07.08** Test succes, falende test, falende build en foutieve registry-authenticatie; controleer dat secrets niet in output staan.

### Acceptatie en bewijs

- De juiste commit levert een traceerbaar GHCR-image op.
- Een mislukte test/build publiceert of deployt geen nieuwe succesvolle versie; testresultaten staan in Jenkins.
- Bewaar relevante uitvoer, commit/run en review; geen secrets in bewijs.

**Op te leveren:** `Jenkinsfile`, `infra/ansible/roles/jenkins/`, `docs/runbooks/pipeline.md`, `docs/runbooks/geheimen.md`.

**Aandachtspunt:** De GitHub-repository is openbaar: geen builds met secrets voor onbeheerde forks. Een GitHub Actions GITHUB_TOKEN bestaat niet automatisch in Jenkins. GHCR-tokenvoorwaarden bij implementatie opnieuw controleren.

## P08 - Traefik, DNS en preview-URL’s

**Doel:** Elke handmatig gestarte preview via de juiste eigen URL bereikbaar maken.

**Startvoorwaarden:** P06, P04.

**Primair verantwoordelijk:** Lars. **Reviewer per taak / streefdatum:** nog samen af te spreken.

### Stappen

- [ ] **P08.01** Leg vast of previews alleen via VPN bereikbaar zijn of bewust publiek; beheer blijft intern.
- [ ] **P08.02** Kies domein/subdomein of interne DNS-oplossing en beschrijf naamresolutie voor alle groepsleden.
- [ ] **P08.03** Kies passende HTTPS-aanpak: publieke certificaten vereisen geschikte domeinvalidatie; een interne CA vraagt expliciete clienttrust.
- [ ] **P08.04** Configureer Traefik met alleen bewust ingeschakelde Docker-services en beheersbare toegang tot de Docker-API.
- [ ] **P08.05** Definieer een stabiel URL-schema per PR en labels/netwerkconfiguratie in Compose; pas geen centrale proxyconfig handmatig per preview aan.
- [ ] **P08.06** Start twee versies handmatig en controleer routes, certificaatvertrouwen en getoonde commit.
- [ ] **P08.07** Test een onbekende URL, ontbrekende container en verwijderde route; verwijder geen gedeelde proxyresources.
- [ ] **P08.08** Documenteer DNS-, routing- en TLS-keuzes en het gedrag bij een gewijzigd thuis-IP.

### Acceptatie en bewijs

- Twee URL’s tonen aantoonbaar de bedoelde versies.
- Verwijderen van één preview laat geen werkende oude route naar de verkeerde versie achter.
- Bewaar relevante uitvoer, commit/run en review; geen secrets in bewijs.

**Op te leveren:** `deploy/traefik/`, `deploy/compose.preview.yml`, `docs/runbooks/routing.md`.

**Aandachtspunt:** Domein, DNS, TLS en extern/publiek beleid zijn nog open. HTTP-only is geen stilzwijgende definitieve keuze. Read-only mount van Docker-socket beperkt niet automatisch de Docker-API-rechten.

## P09 - Previewlevenscyclus automatiseren

**Doel:** Openen, updaten en sluiten van pull requests correct koppelen aan de runtime.

**Startvoorwaarden:** P07, P08.

**Primair verantwoordelijk:** Lars. **Reviewer per taak / streefdatum:** nog samen af te spreken.

### Stappen

- [ ] **P09.01** Definieer een beperkte invoercontract: toegestane repository, numeriek PR-id, commit-SHA en gecontroleerde image-identiteit; valideer invoer.
- [ ] **P09.02** Maak create/update/delete/status-scripts of modules met herhaalbaar gedrag en uitsluitend projectgebonden resources.
- [ ] **P09.03** Koppel PR-open/update aan tests, imagepublicatie, gerichte deployment en HTTP-controle via de echte preview-URL.
- [ ] **P09.04** Schrijf één herbruikbare GitHub-status/reactie met URL en commit; werk die bij in plaats van onbeperkt nieuwe meldingen te plaatsen.
- [ ] **P09.05** Gebruik een afzonderlijke cleanup-/reconciliatiestap voor gesloten en gemergede PR’s; vertrouw niet op alleen het verdwijnen van een multibranch-job.
- [ ] **P09.06** Voorkom racecondities: een oudere build mag een nieuwe commit niet overschrijven; sluiten tijdens een build mag geen preview laten herrijzen.
- [ ] **P09.07** Handhaaf het afgesproken maximum en herstartbeleid; meld limiet/fouten duidelijk en beperk builds aanvankelijk tot één tegelijk.
- [ ] **P09.08** Test herhaalde events, verwijderde branch, gemiste sluiting, netwerkfout en gedeeltelijk mislukte deployment; bewaar vorige werkende versie waar mogelijk.

### Acceptatie en bewijs

- PR openen/update/sluiten werkt zonder handmatige containeracties.
- Na een sluiting bestaat geen bijbehorende preview meer, ook niet na afloop van een oudere build.
- Bewaar relevante uitvoer, commit/run en review; geen secrets in bewijs.

**Op te leveren:** `scripts/preview/`, `Jenkinsfile`, `docs/runbooks/previewbeheer.md`, `docs/05-validatieplan.md`.

**Aandachtspunt:** Triggertransport en cleanup-interval moeten worden gekozen. Periodieke reconciliatie is een mogelijke basis zonder publiek Jenkins-endpoint; leg detectievertraging en GitHub-API-limieten vast.

## P10 - Prometheus en Grafana

**Doel:** Beschikbaarheid en serverbelasting aantonen zonder een tweede loggingproject op te bouwen.

**Startvoorwaarden:** P03, P08.

**Primair verantwoordelijk:** Senne. **Reviewer per taak / streefdatum:** nog samen af te spreken.

### Stappen

- [ ] **P10.01** Kies deploymentlocatie en bewaartermijn op basis van RAM en schijf; configureer versies en provisioning als code.
- [ ] **P10.02** Configureer Prometheus en passende exporters: hostbelasting en HTTP-bereikbaarheid zijn de eerste doelen.
- [ ] **P10.03** Kies of Proxmox zelf ook gemonitord wordt; geef daarvoor alleen de benodigde leesrechten.
- [ ] **P10.04** Maak dashboards voor previewbereikbaarheid, CPU, RAM, opslag en actieve omgevingen.
- [ ] **P10.05** Laat deployment/cleanup de targets reproduceerbaar bijwerken; controleer dat oude targets verdwijnen.
- [ ] **P10.06** Test een gestopte app en een onbereikbare preview; controleer het verschil met een opzettelijk verwijderde omgeving.
- [ ] **P10.07** Beperk toegang tot dashboards en metrics; bewaar geen tokens of interne adressen in openbare screenshots.
- [ ] **P10.08** Documenteer Jenkins- en Docker-loglocaties, rotatie en correlatie met commit/PR. Loki is geen onderdeel van de basis.

### Acceptatie en bewijs

- Dashboard toont correcte targets en serverbelasting.
- Een storing wordt zichtbaar en opruiming veroorzaakt geen blijvende foutmelding voor een verwijderde preview.
- Bewaar relevante uitvoer, commit/run en review; geen secrets in bewijs.

**Op te leveren:** `monitoring/`, `docs/runbooks/monitoring.md`.

**Aandachtspunt:** Grafana slaat Jenkins/Docker-logs niet vanzelf op. Alleen bij een later goedgekeurde uitbreiding een logbackend toevoegen.

## P11 - Backups en herstel

**Doel:** Twee lokale herstelpunten en minstens één aantoonbaar geslaagde restore.

**Startvoorwaarden:** P03.

**Primair verantwoordelijk:** Lars. **Reviewer per taak / streefdatum:** nog samen af te spreken.

### Stappen

- [ ] **P11.01** Bepaal de blijvende VM’s, gegevens en secrets die herstel vereisen; tijdelijke previews niet afzonderlijk backuppen.
- [ ] **P11.02** Reserveer passende lokale backupopslag op de Lenovo; 150 GB is een eerste raming, geen vast partitiebesluit.
- [ ] **P11.03** Configureer Proxmox-backups met twee recente geslaagde backuprondes per geselecteerde VM en voldoende tijdelijke vrije ruimte.
- [ ] **P11.04** Controleer gastconsistentie, schema, retentie en het gedrag bij volle schijf of mislukte backup; verwijder niet eerst het laatste bruikbare herstelpunt.
- [ ] **P11.05** Bepaal herstel van hostconfiguratie, Terraform-state, Jenkins-configuratie/credential-sleutels en VPN-CA; VM-backups dekken niet automatisch de hele host.
- [ ] **P11.06** Voorkom backuprecursie: de backupopslag niet opnieuw meenemen in VM-datadisks of backups.
- [ ] **P11.07** Herstel een VM naar nieuw id en geïsoleerd netwerk; voorkom dubbele IP’s, dubbele pipelines en dubbele VPN-services.
- [ ] **P11.08** Test app/configuratie na herstel, noteer tijd en beperkingen; beschrijf hoe later een externe kopie wordt toegevoegd.

### Acceptatie en bewijs

- Eerste backupronde is gemeten en twee herstelpunten passen met marge.
- Een restore is werkelijk getest; alleen een geslaagde backupmelding volstaat niet.
- Bewaar relevante uitvoer, commit/run en review; geen secrets in bewijs.

**Op te leveren:** `docs/runbooks/backup-herstel.md`, `docs/05-validatieplan.md`.

**Aandachtspunt:** Bewust gekozen beperking: dezelfde Lenovo-SSD bevat bron en backups. SSD-/hostverlies blijft ongedekt; GitHub-code en GHCR-images vervangen secrets en VM-data niet.

## P12 - Integratie, heropbouw en foutscenario’s

**Doel:** Objectief aantonen dat de hele oplossing werkt en reproduceerbaar is.

**Startvoorwaarden:** P09, P10, P11.

**Primair verantwoordelijk:** Senne (coördinatie; uitvoering door het team). **Reviewer per taak / streefdatum:** nog samen af te spreken.

### Stappen

- [ ] **P12.01** Doorloop alle acceptatietests uit het validatieplan; verbind resultaat aan commit, run en omgeving.
- [ ] **P12.02** Test twee gelijktijdige PR’s en een derde aanvraag volgens het gekozen limietbeleid.
- [ ] **P12.03** Test falende pytest, Docker-build, registrytoegang, deployment en HTTP-controle; verifieer dat fouten zichtbaar blijven.
- [ ] **P12.04** Test updates, gelijktijdige events, sluiten tijdens build, gemiste events en opnieuw uitvoeren van cleanup.
- [ ] **P12.05** Herstart services/VM’s gecontroleerd en controleer bereikbaarheid, targets, secrets en hervatting van jobs.
- [ ] **P12.06** Bouw een afgesproken project-VM opnieuw op met Terraform/Ansible vanaf de gedocumenteerde bootstrap.
- [ ] **P12.07** Laat een ander groepslid het runbook volgen; registreer afwijkingen en herstel ze via een pull request.
- [ ] **P12.08** Controleer resourceverbruik, logs, backupmarge, toegangsrechten en afwezigheid van secrets in Git en bewijsstukken.

### Acceptatie en bewijs

- Testmatrix bevat echte resultaten en open fouten met issues; geen verzonnen groene checks.
- Team heeft een heropbouw en een restore aangetoond en kan de beperkingen uitleggen.
- Bewaar relevante uitvoer, commit/run en review; geen secrets in bewijs.

**Op te leveren:** `docs/05-validatieplan.md`, `docs/bewijs/README.md`, `GitHub Issues`.

**Aandachtspunt:** Voer heropbouw- en destroy-tests alleen uit op expliciet gekozen testmiddelen. Raak de enige werkende VPN/beheerroute niet onvoorbereid kwijt.

## P13 - Einddocumentatie, demo en overdracht

**Doel:** Een begrijpelijke oplevering die de groep kan presenteren, verdedigen en later voortzetten.

**Startvoorwaarden:** P12.

**Primair verantwoordelijk:** Senne (coördinatie; uitvoering door het team). **Reviewer per taak / streefdatum:** nog samen af te spreken.

### Stappen

- [ ] **P13.01** Werk README, architectuur, versies, besluiten en as-built runbooks bij naar werkelijk geteste toestand.
- [ ] **P13.02** Schrijf het korte businessplan af: doelgroep, probleem, meerwaarde, kosten en beperkingen; presenteer mogelijke vraag niet als bewezen verkoop.
- [ ] **P13.03** Maak individuele bijdragen, reviews, stand-ups en retrospectives traceerbaar via issues/commits.
- [ ] **P13.04** Bereid PowerPoint voor met team, businessplan, setup, tooling, teamwork en lessons learned.
- [ ] **P13.05** Oefen een live demo: PR, tests, preview, update, tweede preview, storing/monitoring en cleanup; houd het binnen de bevestigde tijd.
- [ ] **P13.06** Voorzie een uitwijkdemonstratie met echte recente uitvoer en screenshots, zonder die als actuele live werking voor te stellen.
- [ ] **P13.07** Controleer actuele Canvas-eisen, links, inleverdata en vereiste bestandsformaten; maak een geteste release/tag na groepsreview.
- [ ] **P13.08** Leg dagelijks gebruik, veilig afsluiten, herstel, toegang intrekken en vervolgstappen vast; kies extras pas na geslaagde basis.

### Acceptatie en bewijs

- Alle groepsleden kunnen architectuur, keuzes, werking en eigen bijdrage uitleggen.
- Documentatie, presentatie en demo verwijzen naar dezelfde release; indiening apart bevestigd.
- Bewaar relevante uitvoer, commit/run en review; geen secrets in bewijs.

**Op te leveren:** `README.md`, `docs/runbooks/`, `docs/bewijs/`, `presentatie en release`.

**Aandachtspunt:** Kickoff vermeldt 10 minuten presenteren en 5 minuten vragen met live demo; actuele praktische afspraken nog controleren. Geen einddeadline verzinnen.

## Taakverdeling en extra’s

Werkstromen voor overleg: applicatie/tests/containers; host/netwerk/IaC; pipeline/lifecycle; monitoring/backup/validatie. Verdeel deze over drie personen zonder kennis bij één persoon te laten blijven. Iedereen documenteert en reviewt ook werk buiten zijn eigen onderdeel.

Pas na P12: n8n-meldingen, centrale logs met een aparte backend, dashboard, databases, vervaltijden of meerdere repositories. Maak daarvoor aparte issues en herbeoordeel RAM/opslag. Dit zijn geen voorwaarden voor de basisoplevering.
