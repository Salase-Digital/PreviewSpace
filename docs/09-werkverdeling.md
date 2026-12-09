# PreviewSpace - werkverdeling met centraal beheer door Lars

**Bijgewerkt:** 9 december 2026. **Status:** definitieve pakketverdeling door Lars bevestigd: onderdeel 1 Lars, onderdeel 2 Sam en onderdeel 3 Senne. Dit is een taaktoewijzing, geen bewijs van uitvoering.

Deze verdeling vervangt de eerdere verdeling waarin infrastructuur en automatisering twee aparte personen waren. Lars beheert de Proxmox-omgeving, neemt de meeste complexe integratie op en bewaakt het totaal. De anderen krijgen eigen technische pakketten die grotendeels los voorbereid kunnen worden.

## 1. De drie categorieën

| Persoon / pakket | Omvang | Resultaat |
| --- | --- | --- |
| Lars - platform en centrale automatisering | Proxmox, Ubuntu-VM’s, Terraform, Ansible-basis, OpenVPN, Jenkins/GHCR, Traefik/DNS/TLS, PR-levenscyclus, backups en eindintegratie | Een beheersbaar platform dat de aangeleverde app automatisch bouwt, publiceert, bijwerkt en opruimt |
| Sam - applicatie, tests en containers | Flask-website, Python-dependencies, health/versie, pytest, Dockerfile, Compose-basis en apphandleiding | Een zelfstandig geteste containerapp die Lars op het platform kan aansluiten |
| Senne - monitoring, onafhankelijke validatie en opleverondersteuning | Prometheus/Grafana/exporters, dashboards, storingsproeven, testregistratie en samenbrengen van bewijs/presentatie | Zicht op de werking en aantoonbare controle van het project |

De centrale werking blijft bij Lars. De app- en monitoringuitvoerder schrijven en testen hun eigen onderdelen, leveren documentatie en verwerken feedback. Lars hoeft hun werk niet opnieuw te maken. Iedereen begrijpt daarnaast de algemene werking en kan zijn eigen bijdrage verdedigen.

Lars heeft 64 primaire fase-taken; de app-uitvoerder 16 en de monitoring-uitvoerder 24, plus 8 gezamenlijke starttaken. Dit is een controle op taakdekking, geen urenverhouding. Bij monitoring tellen ook coördinatietaken voor teamtests en oplevering mee; die worden niet allemaal alleen uitgevoerd.

## 2. Lars - platform, centrale werking en integratie

- **P01:** veilige Lenovo-/Proxmox-inrichting en lokale herstelroute.
- **P02:** VM-ontwerp, Ubuntu-template en Terraform/state.
- **P03:** Ansible-basis, inventory, gebruikers, netwerken, Docker-host en secretsbeleid.
- **P04:** OpenVPN-server, persoonlijke toegang en netwerkbereikbaarheid.
- **P07:** Jenkins/controller-agent, GitHub-koppeling, pipeline en GHCR-publicatie.
- **P08:** Traefik, DNS/HTTPS, gedeelde netwerken en preview-URL’s.
- **P09:** automatisch maken/updaten/opruimen van previews, limieten, fouten en racecondities.
- **P11:** host/VM-backups, state/secretherstel en geïsoleerde restore.
- **Gezamenlijke integratie:** keuzes bewaken, geleverde onderdelen aansluiten, technische blokkeringen oplossen en de gedeelde infrastructuur gecontroleerd veranderen.

Lars maakt de centrale VM’s en gedeelde basis. De monitoringuitvoerder levert zelf de monitoringconfiguratie/Ansible-rol; de app-uitvoerder de app en containerconfiguratie. Er is geen reden dat Lars ook alle dashboardcode of app-tests overneemt.

## 3. Sam (onderdeel 2) - applicatie, tests en containers

Dit pakket kan vrijwel direct op een eigen laptop beginnen. Het vraagt geen Proxmox-adminrechten.

1. Met de groep afspreken welke minimale website de demo toont; geen uitgebreid portaal bouwen.
2. Python/Flask-structuur en dependencies opzetten, met afgesproken versies.
3. Pagina’s, configuratie, health-endpoint en commit-/versieweergave maken.
4. Pytest-tests schrijven en lokaal uitvoeren.
5. Dockerfile en .dockerignore maken; geen secrets in images.
6. Een parameteriseerbare Compose-basis maken, zonder conflicterende vaste namen of poorten.
7. Lokaal build/start/stop/update testen; serverproef met Lars zodra de runtime klaar is.
8. Foutscenario’s voor de pipeline leveren en eigen app-/containerhandleiding schrijven.

**Overdracht aan Lars:** echte werkende app, dependencybestanden, tests, Dockerfile, Compose-basis, interne poort, healthpad, configuratievariabelen, versiecontract en bewezen start/testcommando’s. Exacte waarden eerst afspreken en vastleggen; niet per persoon verzinnen.

Lars verzorgt GHCR-credentials, Jenkins en automatische deployment. De app-uitvoerder verzorgt de juistheid van het image en de werking van de app. De Traefik-koppeling wordt samen besproken, met Lars als eigenaar van de centrale routing.

## 4. Senne (onderdeel 3) - metingen, tests en opleverondersteuning

Dit is een technisch pakket, niet alleen verslagen of screenshots maken. Het kan vooraf worden voorbereid met configuratie en een lokale testomgeving; definitieve servermetingen wachten op de betreffende infrastructuur.

1. Bepalen welke beperkte metingen nuttig zijn: bereikbaarheid, CPU, RAM, opslag en actieve previews.
2. Prometheus, Grafana en passende exporters configureren, zoveel mogelijk als code.
3. Een servicegerichte Ansible-rol/Compose-configuratie leveren; Lars sluit die aan op inventory en gedeelde netwerken.
4. Dashboards maken, met afgesproken retentie en resourcelimieten.
5. Met Lars de targetregistratie afspreken: monitoringuitvoerder beheert het formaat/leesmechanisme; Lars laat deployment en cleanup het contract volgen.
6. Storing en bewust verwijderde preview onderscheiden; toegang tot metrics/dashboards controleren.
7. De bestaande testmatrix beheren en geïntegreerde scenario’s onafhankelijk herhalen.
8. Resultaten/bewijs verzamelen, eigen monitoringhandleiding schrijven en de gezamenlijke documentatie/presentatie samenbrengen.

**Overdracht aan Lars:** monitoringconfiguratie en dashboards, benodigde resources/rechten, targetcontract, geteste storingsproef en installatie-/herstelinstructies. Geen willekeurige nieuwe VM’s, netwerkregels of logbackend toevoegen.

De andere teamleden blijven hun eigen testresultaten, runbooks en presentatiestukken leveren. Monitoringuitvoerder is niet verantwoordelijk voor het achteraf schrijven van alle ontbrekende documentatie.

## 5. Hoe de pakketten op elkaar aansluiten

```mermaid
flowchart TD
  A["Sam: Flask + pytest + Docker"] -->|"Werkende app en containercontract"| L["Lars: platform + Jenkins + routing + lifecycle"]
  L -->|"Test-URL, targetcontract en beperkte toegang"| M["Senne: metrics + dashboards + validatie"]
  M -->|"Config, testresultaten en bevindingen"| L
  L --> I["Samen: integratie, restore, demo en verdediging"]
  A --> I
  M --> I
```

### Eerst drie afspraken om zelfstandig te kunnen werken

| Afspraak | Samen bepalen | Waarom |
| --- | --- | --- |
| Appcontract | Lars + Sam | Python/startproces, interne poort, health/versie, image-identiteit en Compose-parameters |
| Monitoringcontract | Lars + Senne | Targets toevoegen/verwijderen, gewenste metingen, netwerktoegang en resourcebudget |
| Werkwijze | Alle drie | Eigen branches/PR’s, reviewer, concrete taken en korte integratiemomenten |

Leg die afspraken kort vast in GitHub. Regel persoonlijke VPN/SSH-toegang vroeg. Waar mogelijk krijgt iedere persoon toegang tot zijn eigen testomgeving; niet iedere kleine app- of dashboardwijziging hoeft door Lars handmatig uitgevoerd te worden.

## 6. Eigenaarschap van bestanden en centrale acties

| Gebied | Primair eigenaar | Samenwerking |
| --- | --- | --- |
| infra/terraform/, centrale inventory, Ubuntu-basis, OpenVPN | Lars | Andere persoon controleert runbook/werking |
| Jenkinsfile, scripts/preview/, GHCR-configuratie, deploy/traefik/ | Lars | App-uitvoerder levert build/testcontract; monitoringuitvoerder controleert werking |
| app/, tests/, Dockerfile, .dockerignore | Sam | Lars reviewt integratie; ander groepslid volgt de handleiding |
| deploy/compose.preview.yml | Sam voor appbasis | Lars verwerkt/reviewt de centrale routing- en lifecyclekoppeling; niet tegelijk conflicterend wijzigen |
| monitoring/, dashboards, monitoringrol | Senne | Lars maakt VM/toegang en integreert centrale configuratie |
| Runbook en bewijs per onderdeel | Maker van dat onderdeel | Een ander controleert uitvoerbaarheid |
| Hoofddocumentatie en presentatie | Iedereen levert eigen inhoud | Monitoringuitvoerder brengt samen; Lars reviewt totaalarchitectuur |

Lars bewaakt de uiteindelijke integratie. Dat betekent niet dat alle commits onder Lars’ account moeten gebeuren: iedereen gebruikt eigen GitHub-identiteit, issues en PR’s. Ondersteuning door AI verandert die verantwoordelijkheid niet; zie het document over AI-gebruik.

## 7. Alle oorspronkelijke taken, zonder verlies of overlap

De primaire categorisering hieronder dekt alle 112 taak-ID’s precies één keer. De checklists zijn planning; huidige uitvoering en tests worden niet automatisch afgevinkt. Sam is verantwoordelijk voor P05/P06; Senne voor P10 en de coördinatie van P12/P13. Lars blijft eigenaar van centrale technische ingrepen. Reviewers en streefdata worden per taak afgesproken.

### Lars

#### P01 - Lenovo veilig voorbereiden en Proxmox installeren ([issue #7](https://github.com/Salase-Digital/PreviewSpace/issues/7))

- [ ] **P01.01** Controleer huidige hardware, vrije opslag, virtualisatie, ethernetadapter, kabel, stroomvoorziening en koeling.
- [ ] **P01.02** Maak en controleer eerst de afgesproken Windows-herstelimage; bestandenkopieën zijn geen volledige systeemimage.
- [ ] **P01.03** Leg expliciete toestemming voor het wissen van de interne SSD vast; voer pas daarna de installatie uit.
- [ ] **P01.04** Kies een ondersteunde Proxmox-versie en opslagindeling; neem ruimte voor VM’s, backups en vrije marge op.
- [ ] **P01.05** Installeer Proxmox, configureer beheeraccount, updates en tijdsynchronisatie; leg bootstrapstappen vast.
- [ ] **P01.06** Configureer vast beheeradres of DHCP-reservering en een passende netwerkbridge; voorkom IP-conflicten.
- [ ] **P01.07** Test bereikbaarheid vanaf de beheercomputer en na een herstart; controleer dat slaapstand of klepgedrag de server niet onderbreekt.
- [ ] **P01.08** Documenteer lokaal aanzetten, netjes afsluiten en herstel bij verbindingsverlies. Starten via smart plug of Wake-on-LAN is niet bewezen.

#### P02 - VM-ontwerp en provisioning met Terraform ([issue #3](https://github.com/Salase-Digital/PreviewSpace/issues/3))

- [ ] **P02.01** Maak een capaciteitstabel voor host en alle VM’s; bepaal aantallen, rollen, vCPU, RAM, disks en vrije marge.
- [ ] **P02.02** Kies één ondersteunde Ubuntu Server LTS-versie, controleer download en leg versie en checksum vast.
- [ ] **P02.03** Maak een beheersbaar Ubuntu-template met cloud-init en benodigde guest-integratie; beschrijf de eerste bootstrap en templateherbouw.
- [ ] **P02.04** Test een passende Terraform-Proxmox-provider met één tijdelijke VM; controleer API- en eventuele SSH-rechten, versies en TLS-vertrouwen.
- [ ] **P02.05** Leg providerkeuze, versiebeperkingen en lockfile vast; gebruik geen ongecontroleerde latest-versies.
- [ ] **P02.06** Bepaal beveiligde opslag en herstel van Terraform-state; één aangewezen apply-uitvoerder voorkomt gelijktijdige wijzigingen totdat locking ingericht is.
- [ ] **P02.07** Schrijf modules of eenvoudige configuraties voor VM’s, netwerkaansluiting, disks en niet-gevoelige outputs voor Ansible.
- [ ] **P02.08** Voer fmt, validate en plan uit; review en apply; herhaal plan en test gecontroleerd verwijderen van alleen de proef-VM.

#### P03 - Ubuntu en services configureren met Ansible ([issue #8](https://github.com/Salase-Digital/PreviewSpace/issues/8))

- [ ] **P03.01** Maak inventory, hostgroepen, rollen en voorbeeldvariabelen met de afgesproken VM-rollen.
- [ ] **P03.02** Configureer persoonlijke SSH-toegang, beheergebruikers, beperkte sudo-rechten, tijd en updates.
- [ ] **P03.03** Stel netwerktoegang en firewalls gericht in; publiceer alleen de overeengekomen services.
- [ ] **P03.04** Installeer Docker Engine en Compose op de benodigde VM’s; Docker hoort niet rechtstreeks op de Proxmox-host.
- [ ] **P03.05** Bereid rollen voor Jenkins, OpenVPN, Traefik en monitoring voor; hun functionele inrichting volgt in de betreffende fasen.
- [ ] **P03.06** Gebruik Ansible Vault voor gevoelige variabelen; houd het vault-wachtwoord apart en beschrijf hoe bevoegde teamleden toegang krijgen.
- [ ] **P03.07** Scheid voorbeeldconfiguratie van lokale echte instellingen; voorkom secrets in logs en Terraform-state-exports.
- [ ] **P03.08** Voer syntaxcontrole, gerichte playbookruns en een tweede run uit; documenteer verwachte uitzonderingen op idempotentie.

#### P04 - OpenVPN en externe toegang ([issue #9](https://github.com/Salase-Digital/PreviewSpace/issues/9))

- [ ] **P04.01** Controleer routerbeheer, publieke bereikbaarheid, eventuele CGNAT, IP-wijzigingen en overlappende thuis-/VPN-subnetten.
- [ ] **P04.02** Kies de OpenVPN-VM, adressen, protocol en routerforwarding; publiceer de Proxmox-beheerinterface niet rechtstreeks.
- [ ] **P04.03** Configureer OpenVPN reproduceerbaar; beheer CA en sleutels buiten de openbare repository.
- [ ] **P04.04** Maak per persoon een eigen clientidentiteit en leg intrekken/vernieuwen vast; deel geen gezamenlijk clientprofiel.
- [ ] **P04.05** Beperk routes en firewallregels tot de projectnetwerken en benodigde diensten.
- [ ] **P04.06** Test vanaf een echte externe verbinding met minstens één ander groepslid; alleen testen op het thuis-LAN is onvoldoende.
- [ ] **P04.07** Controleer DNS en toegang tot beheer en previews via VPN; test zowel toegestane als geblokkeerde toegang.
- [ ] **P04.08** Documenteer afhankelijkheid van de Lenovo, lokale herstelroute en toegang voor de docent/demo.

#### P07 - Jenkins CI en GHCR ([issue #12](https://github.com/Salase-Digital/PreviewSpace/issues/12))

- [ ] **P07.01** Installeer een ondersteunde Jenkins LTS met passende Java-versie en een beperkte, gedocumenteerde pluginset.
- [ ] **P07.02** Scheid controller en buildagent; voer builds niet uit in de controllercontext. Kies haalbare proces-/VM-isolatie binnen de capaciteit.
- [ ] **P07.03** Richt persoonlijke gebruikers, noodzakelijke rollen en Jenkins Credentials in; beheerconfiguratie zoveel mogelijk reproduceerbaar bewaren.
- [ ] **P07.04** Koppel GitHub en configureer discovery van vertrouwde branches/PR’s; werk webhookbereikbaarheid of periodieke scanning uit.
- [ ] **P07.05** Schrijf Jenkinsfile voor checkout van de bedoelde commit, dependencies, pytest, JUnit-rapportage en Docker-build.
- [ ] **P07.06** Configureer GHCR-packagekoppeling en passende toegang: publicatie vanuit Jenkins met beperkt token, ophalen met alleen leesrecht of anoniem bij bewust publiek package.
- [ ] **P07.07** Publiceer immutable commit-tags of digests; koppel commit, run, image en PR aan elkaar. Gebruik latest niet als enige deploymentidentiteit.
- [ ] **P07.08** Test succes, falende test, falende build en foutieve registry-authenticatie; controleer dat secrets niet in output staan.

#### P08 - Traefik, DNS en preview-URL’s ([issue #13](https://github.com/Salase-Digital/PreviewSpace/issues/13))

- [ ] **P08.01** Leg vast of previews alleen via VPN bereikbaar zijn of bewust publiek; beheer blijft intern.
- [ ] **P08.02** Kies domein/subdomein of interne DNS-oplossing en beschrijf naamresolutie voor alle groepsleden.
- [ ] **P08.03** Kies passende HTTPS-aanpak: publieke certificaten vereisen geschikte domeinvalidatie; een interne CA vraagt expliciete clienttrust.
- [ ] **P08.04** Configureer Traefik met alleen bewust ingeschakelde Docker-services en beheersbare toegang tot de Docker-API.
- [ ] **P08.05** Definieer een stabiel URL-schema per PR en labels/netwerkconfiguratie in Compose; pas geen centrale proxyconfig handmatig per preview aan.
- [ ] **P08.06** Start twee versies handmatig en controleer routes, certificaatvertrouwen en getoonde commit.
- [ ] **P08.07** Test een onbekende URL, ontbrekende container en verwijderde route; verwijder geen gedeelde proxyresources.
- [ ] **P08.08** Documenteer DNS-, routing- en TLS-keuzes en het gedrag bij een gewijzigd thuis-IP.

#### P09 - Previewlevenscyclus automatiseren ([issue #4](https://github.com/Salase-Digital/PreviewSpace/issues/4))

- [ ] **P09.01** Definieer een beperkte invoercontract: toegestane repository, numeriek PR-id, commit-SHA en gecontroleerde image-identiteit; valideer invoer.
- [ ] **P09.02** Maak create/update/delete/status-scripts of modules met herhaalbaar gedrag en uitsluitend projectgebonden resources.
- [ ] **P09.03** Koppel PR-open/update aan tests, imagepublicatie, gerichte deployment en HTTP-controle via de echte preview-URL.
- [ ] **P09.04** Schrijf één herbruikbare GitHub-status/reactie met URL en commit; werk die bij in plaats van onbeperkt nieuwe meldingen te plaatsen.
- [ ] **P09.05** Gebruik een afzonderlijke cleanup-/reconciliatiestap voor gesloten en gemergede PR’s; vertrouw niet op alleen het verdwijnen van een multibranch-job.
- [ ] **P09.06** Voorkom racecondities: een oudere build mag een nieuwe commit niet overschrijven; sluiten tijdens een build mag geen preview laten herrijzen.
- [ ] **P09.07** Handhaaf het afgesproken maximum en herstartbeleid; meld limiet/fouten duidelijk en beperk builds aanvankelijk tot één tegelijk.
- [ ] **P09.08** Test herhaalde events, verwijderde branch, gemiste sluiting, netwerkfout en gedeeltelijk mislukte deployment; bewaar vorige werkende versie waar mogelijk.

#### P11 - Backups en herstel ([issue #14](https://github.com/Salase-Digital/PreviewSpace/issues/14))

- [ ] **P11.01** Bepaal de blijvende VM’s, gegevens en secrets die herstel vereisen; tijdelijke previews niet afzonderlijk backuppen.
- [ ] **P11.02** Reserveer passende lokale backupopslag op de Lenovo; 150 GB is een eerste raming, geen vast partitiebesluit.
- [ ] **P11.03** Configureer Proxmox-backups met twee recente geslaagde backuprondes per geselecteerde VM en voldoende tijdelijke vrije ruimte.
- [ ] **P11.04** Controleer gastconsistentie, schema, retentie en het gedrag bij volle schijf of mislukte backup; verwijder niet eerst het laatste bruikbare herstelpunt.
- [ ] **P11.05** Bepaal herstel van hostconfiguratie, Terraform-state, Jenkins-configuratie/credential-sleutels en VPN-CA; VM-backups dekken niet automatisch de hele host.
- [ ] **P11.06** Voorkom backuprecursie: de backupopslag niet opnieuw meenemen in VM-datadisks of backups.
- [ ] **P11.07** Herstel een VM naar nieuw id en geïsoleerd netwerk; voorkom dubbele IP’s, dubbele pipelines en dubbele VPN-services.
- [ ] **P11.08** Test app/configuratie na herstel, noteer tijd en beperkingen; beschrijf hoe later een externe kopie wordt toegevoegd.

### Sam - applicatie, tests en containers

#### P05 - Voorbeeldapplicatie en pytest ([issue #10](https://github.com/Salase-Digital/PreviewSpace/issues/10))

- [ ] **P05.01** Bepaal een minimale pagina-inhoud en één zichtbare wijziging voor de demo; bouw geen uitgebreid beheerportaal.
- [ ] **P05.02** Maak appstructuur, dependencybestand en ontwikkel/testinstructies voor een ondersteunde Python-versie.
- [ ] **P05.03** Implementeer Flask-routes en HTML/CSS; houd configuratie buiten de code.
- [ ] **P05.04** Voeg een health-endpoint en een versie-/commitweergave toe zonder interne secrets of persoonlijke gegevens te lekken.
- [ ] **P05.05** Gebruik pytest en de Flask-testclient voor hoofdroute, healthcheck, versiegedrag en relevante foutafhandeling.
- [ ] **P05.06** Voer tests lokaal uit en voeg een tijdelijk bewust falend testscenario toe voor latere pipelinevalidatie; laat de definitieve main-versie slagen.
- [ ] **P05.07** Leg het productie-startproces vast; de Flask-ontwikkelserver is niet de deploymentserver. Toets een passende WSGI-server tijdens uitwerking.
- [ ] **P05.08** Laat een ander groepslid de app en tests vanaf een schone clone starten.

#### P06 - Docker-image en handmatige containerproef ([issue #11](https://github.com/Salase-Digital/PreviewSpace/issues/11))

- [ ] **P06.01** Schrijf Dockerfile en .dockerignore; gebruik passende vaste versies en draai de app waar mogelijk als niet-root.
- [ ] **P06.02** Neem geen tokens, .env, private keys, ontwikkelcaches of backups in het image op.
- [ ] **P06.03** Bouw lokaal, voer tests uit en start de container met het afgesproken productieproces.
- [ ] **P06.04** Maak Compose-configuratie met parameters voor image, previewidentiteit en netwerk; voorkom vaste conflicterende containernamen.
- [ ] **P06.05** Stel resource- en loglimieten voor en test beschikbare capaciteit met twee containers.
- [ ] **P06.06** Test healthcheck en HTTP-antwoord van buiten de container; controleer versie-identiteit.
- [ ] **P06.07** Verwijder één Compose-project gericht en controleer dat de tweede preview en gedeelde services blijven werken.
- [ ] **P06.08** Documenteer build, start, stop, update en foutopsporing; laat de proef op de runtime-VM herhalen.

### Senne - monitoring, validatie en oplevercoördinatie

#### P10 - Prometheus en Grafana ([issue #5](https://github.com/Salase-Digital/PreviewSpace/issues/5))

- [ ] **P10.01** Kies deploymentlocatie en bewaartermijn op basis van RAM en schijf; configureer versies en provisioning als code.
- [ ] **P10.02** Configureer Prometheus en passende exporters: hostbelasting en HTTP-bereikbaarheid zijn de eerste doelen.
- [ ] **P10.03** Kies of Proxmox zelf ook gemonitord wordt; geef daarvoor alleen de benodigde leesrechten.
- [ ] **P10.04** Maak dashboards voor previewbereikbaarheid, CPU, RAM, opslag en actieve omgevingen.
- [ ] **P10.05** Laat deployment/cleanup de targets reproduceerbaar bijwerken; controleer dat oude targets verdwijnen.
- [ ] **P10.06** Test een gestopte app en een onbereikbare preview; controleer het verschil met een opzettelijk verwijderde omgeving.
- [ ] **P10.07** Beperk toegang tot dashboards en metrics; bewaar geen tokens of interne adressen in openbare screenshots.
- [ ] **P10.08** Documenteer Jenkins- en Docker-loglocaties, rotatie en correlatie met commit/PR. Loki is geen onderdeel van de basis.

#### P12 - Integratie, heropbouw en foutscenario’s ([issue #15](https://github.com/Salase-Digital/PreviewSpace/issues/15))

Coördinatie bij de monitoringuitvoerder; technische uitvoering en eigen bijdragen blijven teamwerk, zoals verder hieronder beschreven.

- [ ] **P12.01** Doorloop alle acceptatietests uit het validatieplan; verbind resultaat aan commit, run en omgeving.
- [ ] **P12.02** Test twee gelijktijdige PR’s en een derde aanvraag volgens het gekozen limietbeleid.
- [ ] **P12.03** Test falende pytest, Docker-build, registrytoegang, deployment en HTTP-controle; verifieer dat fouten zichtbaar blijven.
- [ ] **P12.04** Test updates, gelijktijdige events, sluiten tijdens build, gemiste events en opnieuw uitvoeren van cleanup.
- [ ] **P12.05** Herstart services/VM’s gecontroleerd en controleer bereikbaarheid, targets, secrets en hervatting van jobs.
- [ ] **P12.06** Bouw een afgesproken project-VM opnieuw op met Terraform/Ansible vanaf de gedocumenteerde bootstrap.
- [ ] **P12.07** Laat een ander groepslid het runbook volgen; registreer afwijkingen en herstel ze via een pull request.
- [ ] **P12.08** Controleer resourceverbruik, logs, backupmarge, toegangsrechten en afwezigheid van secrets in Git en bewijsstukken.

#### P13 - Einddocumentatie, demo en overdracht ([issue #6](https://github.com/Salase-Digital/PreviewSpace/issues/6))

Coördinatie bij de monitoringuitvoerder; technische uitvoering en eigen bijdragen blijven teamwerk, zoals verder hieronder beschreven.

- [ ] **P13.01** Werk README, architectuur, versies, besluiten en as-built runbooks bij naar werkelijk geteste toestand.
- [ ] **P13.02** Schrijf het korte businessplan af: doelgroep, probleem, meerwaarde, kosten en beperkingen; presenteer mogelijke vraag niet als bewezen verkoop.
- [ ] **P13.03** Maak individuele bijdragen, reviews, stand-ups en retrospectives traceerbaar via issues/commits.
- [ ] **P13.04** Bereid PowerPoint voor met team, businessplan, setup, tooling, teamwork en lessons learned.
- [ ] **P13.05** Oefen een live demo: PR, tests, preview, update, tweede preview, storing/monitoring en cleanup; houd het binnen de bevestigde tijd.
- [ ] **P13.06** Voorzie een uitwijkdemonstratie met echte recente uitvoer en screenshots, zonder die als actuele live werking voor te stellen.
- [ ] **P13.07** Controleer actuele Canvas-eisen, links, inleverdata en vereiste bestandsformaten; maak een geteste release/tag na groepsreview.
- [ ] **P13.08** Leg dagelijks gebruik, veilig afsluiten, herstel, toegang intrekken en vervolgstappen vast; kies extras pas na geslaagde basis.

### Gezamenlijk - P00

- [ ] **P00.01** Lees README, faseplan en besluitenregister samen; bevestig scope en verwerking van de docenttoestemming voor Proxmox.
- [ ] **P00.02** Controleer persoonlijke GitHub-toegang, projectbord en Discord; deel geen persoonlijke accounts.
- [ ] **P00.03** Leg per fase uitvoerder en reviewer vast; plan beschikbare werkmomenten en integratieoverleg. Namen en deadlines worden niet vooraf ingevuld.
- [ ] **P00.04** Bevestig de eerste versie: één vertrouwde repository, kleine Flask-app zonder database, previews per pull request, updates en opruiming.
- [ ] **P00.05** Bevestig maximaal twee previews als startvoorstel, gedrag bij een derde aanvraag en de doelgroep van de previewlinks.
- [ ] **P00.06** Leg branch- en commitafspraken vast; werk via pull requests met een review door een ander groepslid.
- [ ] **P00.07** Controleer de actuele Canvas-eisen en oplevermomenten; de eerdere planindiening is niet de eindoplevering.
- [ ] **P00.08** Houd belangrijke Discord-besluiten, blokkeringen en retrospectives ook in GitHub bij.

## 8. Teamtests, review en oplevering

- **Appuitvoerder:** app-/containerchecks, schone-cloneproef, test-/buildfouten demonstreren en eigen deel van demo/documentatie.
- **Monitoringuitvoerder:** externe bereikbaarheid en dashboardcontroles, geïntegreerde scenario’s onafhankelijk herhalen, testresultaten registreren en oplevermateriaal samenbrengen.
- **Lars:** centrale herstarts, heropbouw, restore, rechten/state, lifecycle-races en netwerk-/infrastructuurwijzigingen begeleiden/uitvoeren op expliciet gekozen testmiddelen.
- **Samen:** twee previews, derde aanvraag/limiet, falende build, update, PR sluiten, monitoring, heropbouw en restore aantonen. Iemand anders controleert Lars’ runbooks/resultaten; Lars blijft niet de enige die het totaal kan uitleggen.
- **Iedereen:** eigen documentatie/bewijs en presentatie-inhoud aanleveren. Niemand krijgt uitsluitend de presentatie omdat de techniek bij Lars zit.

Een technische review van Lars’ werk kan beginnen met het runbook volgen, verwachte resultaten vergelijken en vragen stellen. Bij complexe onderdelen samen uitvoeren. De review mag geen afgevinkt formaliteitje worden omdat één persoon meer context heeft.

## 9. Context tussen projectchats en hulpmiddelen

Deze chat wordt gebruikt voor overkoepelend plan, inrichting en integratie. Detailwerk kan in andere projectchats gebeuren. Vóór relevante vervolgstappen de actuele projectdocumentatie en relevante projectchats raadplegen, voor zover toegankelijk.

Op 5 december is de chat **Zet Proxmox op Lenovo op** gelezen: de laatste gelezen stappen betreffen de installatie van een Ubuntu-beheer-VM in VMware op de MSI. Dat is geen bevestiging van een voltooide Proxmox-server of werkende SSH/VPN. Controleer actuele voortgang opnieuw vóór uitvoering.

Sam/Senne en hun hulpmiddelen hebben niet vanzelf toegang tot Lars’ chats. Leg daarom blijvende besluiten, interfaceafspraken, uitgevoerde controles en eerstvolgende stappen in GitHub vast. Een grotere chatcontext bij Lars is handig voor coördinatie, maar geen vervanging voor gedeelde documentatie.

## 10. Te bevestigen met de groep

1. Pakketverdeling is bevestigd: Sam doet onderdeel 2 en Senne onderdeel 3. Spreek nog reviewers per taak en werkmomenten af.
2. Welke eerste afgebakende taak neemt ieder op en wie reviewt?
3. Wat is het appcontract en monitoringcontract?
4. Wanneer is de testomgeving bereikbaar, en wat kunnen de anderen tot dan lokaal voorbereiden?
5. Wanneer komen jullie samen voor integratie, en wie bewaakt actiepunten?

De bevestigde pakketverdeling bepaalt de fase-eigenaren. Vul geen deadlines of taakreviewers in zonder afspraak. Zie [aansluitafspraken](10-aansluitafspraken.md) voor de nog open technische keuzes en eerste resultaten. De actuele GitHub-assignees worden apart gecontroleerd; een tekstwijziging bewijst geen toegewezen issue.
