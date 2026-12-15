# Aansluitafspraken en eerste resultaten

**9 december 2026.** De pakketverdeling is bevestigd door Lars. Onderstaande technische keuzes en eerste voorbereidingsresultaten zijn nog open; ze zijn geen uitgevoerd werk of zelfstandig genomen technische besluiten.

| Onderdeel | Eigenaar | Fasen / issues |
| --- | --- | --- |
| 1. Platform en centrale automatisering | Lars | P01-P04, P07-P09, P11 |
| 2. Applicatie, tests en containers | Sam | P05 [#10](https://github.com/Salase-Digital/PreviewSpace/issues/10), P06 [#11](https://github.com/Salase-Digital/PreviewSpace/issues/11) |
| 3. Monitoring en validatie | Senne | P10 [#5](https://github.com/Salase-Digital/PreviewSpace/issues/5), coördinatie P12 [#15](https://github.com/Salase-Digital/PreviewSpace/issues/15) en P13 [#6](https://github.com/Salase-Digital/PreviewSpace/issues/6) |

Senne coördineert testregistratie en oplevermateriaal; Lars en Sam voeren hun eigen technische controles uit en leveren hun eigen bewijs en uitleg. Centrale provisioning, routing, toegangsrechten en lifecycle blijven bij Lars.

## Appcontract - Sam en Lars

Leg de keuzes in een kleine PR vast voordat app, pipeline en routing op elkaar worden aangesloten.

| Afspraak | Te bepalen | Status |
| --- | --- | --- |
| Minimale app | Pagina-inhoud en zichtbare wijziging voor demo; geen database | Open |
| Python en dependencies | Ondersteunde versie, dependencybestand en versiebeleid | Open |
| Startproces | Productie-startcommando, WSGI-keuze, bindadres en interne containerpoort | Open |
| Health | Pad, verwachte HTTP-status en antwoord | Open |
| Versie | Hoe commit/image-identiteit wordt meegegeven en zichtbaar is | Open |
| Tests en build | Reproduceerbare commando's, benodigde configuratie en testresultaat | Open |
| Compose | Imageparameter, projectnaam, poorten, netwerken en opruimen zonder gedeelde resources te raken | Open |

Sam levert appcode, tests, Dockerfile, .dockerignore, Compose-basis en het eigen runbook. Lars verzorgt aansluiting op Jenkins/GHCR, Traefik en previewbeheer. Echte credentials blijven buiten Git.

## Monitoringcontract - Senne en Lars, met input van Sam

| Afspraak | Te bepalen | Status |
| --- | --- | --- |
| Metingen | Previewbereikbaarheid, CPU, RAM, opslag en actieve previews; definitieve beperkte set | Voorstel in [meetplan](12-monitoring-meetplan.md) |
| Targets | Formaat, locatie, eigenaar en update-/verwijdergedrag bij lifecycle-events | Voorstel in [meetplan](12-monitoring-meetplan.md) |
| HTTP-proef | Gebruik van Sams healthcontract, verwacht resultaat en detectie-interval | Open |
| Services | Prometheus/Grafana/exporters: versies, deploymentvorm en locatie | Voorstel in [meetplan](12-monitoring-meetplan.md); locatie open |
| Resources | Retentie, RAM-/schijfbudget en loglimieten | Voorstel in [meetplan](12-monitoring-meetplan.md) |
| Toegang | Benodigde endpoints en beperkte service-/leesrechten; geen Proxmox-admin als standaard | Voorstel in [meetplan](12-monitoring-meetplan.md) |
| Validatie | Verschil tussen storing en bewust opgeruimde preview, met reproduceerbare proef | Lokale proef geslaagd; serverproef open |

Senne beheert monitoringconfiguratie, dashboards en monitoringrol. Lars maakt afgesproken VM's/toegang en koppelt de centrale inventory en lifecycle. Geef pas echte targets of toegang als de bedoelde services en grenzen bevestigd zijn. Een lokale proef is geen bewijs van serverintegratie.

## Eerste afgebakende resultaten

Dit zijn startvoorstellen binnen de bevestigde pakketten, zonder deadline of verzonnen taakreviewer. Kies samen het concrete werkmoment en leg bij de taak vast wie controleert. PR's naar main vereisen de twee andere goedkeuringen.

- **Sam / P05.01-P05.02:** lever eerst het minimale appvoorstel en een ingevuld voorstel voor het appcontract aan. Daarna de kleinste Flask-basis met tests en startinstructie in dev-sam; alleen echte testresultaten registreren.
- **Senne / P10.01-P10.02:** lever een beperkt meetplan, voorstel voor targets en resources en een lokale proefopzet aan in dev-senne. Definitieve dashboards en storingsproeven volgen met bereikbare diensten.
- **Lars / centrale aansluiting:** toets beide voorstellen aan actuele servercapaciteit, netwerken, image-/lifecyclecontract en benodigde beperkte toegang. Bestaande infrastructuur eerst controleren; deze afspraak autoriseert geen herinstallatie of ongeplande apply.

De groep spreekt nog reviewers per taak, testtoegang en eerste integratiemoment af. De oorspronkelijke 112 taken blijven behouden in [faseplan](01-faseplan.md) en [werkverdeling](09-werkverdeling.md). De issuechecklists blijven leidend voor actuele voortgang.

## Werken en reviewen

Iedereen werkt op zijn eigen dev-branch; anderen halen die branch op in een aparte reviewmap. Zie [Git-inrichting](11-lokale-git-setup.md) en [werkafspraken](../CONTRIBUTING.md). De mappen isoleren bestanden, niet automatisch draaiende poorten, containers, credentials of servers. Voer tests gericht uit en raak gedeelde resources alleen volgens afspraak.
