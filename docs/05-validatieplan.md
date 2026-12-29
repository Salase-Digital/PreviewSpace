# Validatie- en opleverplan

Alle tests staan op **niet uitgevoerd** tot echte resultaten zijn vastgelegd. Deze matrix beschrijft eigen acceptatiecriteria, geen verzonnen rubric.

| ID | Fase | Scenario | Verwacht resultaat |
| --- | --- | --- | --- |
| T01 | P01 | Hostreboot | Proxmox intern bereikbaar; geen onbedoelde slaapstand. |
| T02 | P02/P03 | Heropbouw | Afgesproken project-VM uit code opgebouwd; herhaalrun zonder onverwachte wijziging. |
| T03 | P04 | Externe VPN | Andere gebruiker buiten huis bereikt toegestane diensten; ingetrokken client geweigerd. |
| T04 | P05 | Appgedrag | Routes, health en versie correct; pytest slaagt. |
| T05 | P06/P08 | Twee handmatige previews | Verschillende URL’s/versies; één verwijderen raakt de ander niet. |
| T06 | P07 | Falende pytest/build | Pipeline faalt; geen nieuwe succesvolle deployment. |
| T07 | P07 | GHCR en secrets | Juiste image per commit; geen geheimen in image of logs. |
| T08 | P09 | PR openen | Eigen URL na succesvolle build; juiste commit zichtbaar. |
| T09 | P09 | PR bijwerken | Dezelfde omgeving toont nieuwe commit; oudere run kan niet terugschrijven. |
| T10 | P09 | Sluiten en mergen | Resources en route weg; herhaalde cleanup werkt. |
| T11 | P09 | Sluiten tijdens build | Lopende build maakt geen gesloten preview opnieuw aan. |
| T12 | P09 | Derde PR / limiet | Voorspelbare melding volgens afgesproken beleid; bestaande previews blijven werken. |
| T13 | P09 | Gemist event / netwerkfout | Reconciliatie herstelt toestand; fout zichtbaar, geen ongecontroleerde verwijdering. |
| T14 | P10 | Storing en targetcleanup | Uitval zichtbaar; verwijderde preview geen blijvend fouttarget. |
| T15 | P11 | Backup en restore | Twee generaties, omvang gemeten, geïsoleerde restore werkelijk geslaagd. |
| T16 | P12 | Herstart en capaciteit | Beheer, previews en monitoring herstellen; RAM/opslag met marge. |
| T17 | P13 | Overdracht en demo | Ander groepslid volgt docs; demo en presentatie gebruiken dezelfde release. |

## Uitgevoerde voorproef T14 - 22 december 2026

Lars herhaalde T14 op `ps-test01` met Ubuntu 24.04 LTS, Docker Engine 29.10.2 en Compose v5.8.1. Getest is commit `59556f927d1644f9d010fe32f571e39f9e914696` uit [PR #18](https://github.com/Salase-Digital/PreviewSpace/pull/18). Resultaat: **10 geslaagd, 0 mislukt**, exitcode 0.

Met twee testpreviews gaf het stoppen van PR 2 de alert `PreviewUnreachable`. Na het verwijderen van de preview en het target verdwenen target en alert. PR 1 bleef bereikbaar. T14 met echte previews en automatische targetupdates blijft open.

## Aanvullende lokale voorproef T14 - 27 december 2026

Codex herhaalde in opdracht van Senne de proef op een afzonderlijke Docker-engine met twee fictieve previews en een lokale pollingcorrectie op basis van main `0d49bd2`. De eerste proef gaf 10 geslaagde controles; een hertest met aanvullende controles op `up` en de actieve targetlijst gaf **14 geslaagd, 0 mislukt**, exitcode 0. De gewijzigde code was bij de proef nog niet gecommit; de scripthashes, omgeving en beperkingen staan in het [testbewijs](bewijs/T14-lokale-proef-2026-12-27.md). T14 met echte previews, herstel vóór cleanup en automatische targetupdates blijft open.

## Resultaatregistratie per test

- Test-ID, datum, tester en reviewer.
- Commit, pipeline-run, VM/preview en imageversie.
- Voorwaarden, uitgevoerde stappen, verwacht en werkelijk resultaat.
- Geslaagd / mislukt / geblokkeerd / niet uitgevoerd.
- Verwijzing naar log/bewijs, issue en eventueel hertest.

Bewaar publieke, opgeschoonde samenvattingen onder `docs/bewijs/` zodra ze bestaan. Grote ruwe logs en gevoelig materiaal buiten de openbare repository; deel alleen noodzakelijke fragmenten.

## Aanvullende lokale statusproef - 27 december 2026

Codex testte in opdracht van Senne de voorgestelde previewstatus op een afzonderlijke Docker-engine: geen previews, gezonde en gestopte preview, HTTP 500, ontbrekende probe-metric, exporteruitval, herstel en cleanup. De individuele waarschuwing en onderdrukking bij exporteruitval zijn ook getest. Zie het [testbewijs](bewijs/preview-status-2026-12-27.md). Een herstartproef toonde nog een afwijking in de actuele inventaris; die moet worden opgelost en hertest. Dit is geen live integratieproef. De wijziging staat als concept in [PR #34](https://github.com/Salase-Digital/PreviewSpace/pull/34).

## Oplevercontrole

- [ ] Actuele opdrachtcriteria en indienwijze gecontroleerd.
- [ ] Basisflow en foutscenario’s aantoonbaar getest.
- [ ] Heropbouw en restore door een ander groepslid gecontroleerd.
- [ ] Businessplan, architectuur en runbooks actueel.
- [ ] Individuele bijdragen en reviews traceerbaar.
- [ ] Presentatie en live demo geoefend; beperkingen eerlijk benoemd.
- [ ] Release/commit en links vastgelegd; indiening afzonderlijk bevestigd.

## Eindvalidatie op basis van `0c7ef05`

| Proef | Resultaat en bewijs | Beperking |
| --- | --- | --- |
| T02 – heropbouw | Terraform maakte één proef-VM (9104) aan uit template 9000. Het volgende plan gaf `No changes`. Ubuntu startte geïsoleerd en kreeg na herstart een nieuwe boot-ID. Op de management-VM gaf Ansible een geldige syntax en selecteerde alleen `ps-t02-rebuild`. | De APT-update op de geïsoleerde VM en volledige heropbouw van alle diensten zijn niet uitgevoerd. De APT-proef is buiten de resterende demonstratiescope geplaatst. |
| T06 – falende tests | [Test-PR #48](https://github.com/Salase-Digital/PreviewSpace/pull/48), Jenkins-build 24. Pytest faalde bewust. Imagebouw, publicatie en uitrol werden overgeslagen en beide preview-healthroutes gaven 404. | De proef gebruikte een bewust falende pytest. |
| T11 – sluiten tijdens build | [Test-PR #49](https://github.com/Salase-Digital/PreviewSpace/pull/49). De job weigerde de gesloten PR bij de controle vlak vóór uitrol. Beide preview-healthroutes gaven 404. | Het venster tussen de laatste controle en uitrol is niet apart getest. |
| T12 – derde preview | Voor de demo werken we met hoogstens twee gelijktijdige previews. | Een derde preview is bewust niet getest en er is geen technische limiet aangetoond. |
| T15 – backup en restore | Geplande nachtelijke job gaf TASK OK. Op de lokale opslag stonden twee generaties per project-VM. Een backup van VM 103 werd eerder teruggezet als geïsoleerde VM. Het herstelde systeem startte en de lokale Grafana-healthcheck gaf database OK. | De backups staan op dezelfde Proxmox-host. Volledig herstel na verlies van de host is niet getest. |
| T16 – herstart en capaciteit | Senne rapporteerde in een geïsoleerde monitoringstack 6/6 geslaagde controles na containerherstart, met behouden samples en één gemiste scrape. Proxmox-uitvoer toont boot en reboot van de afzonderlijke proef-VM en 2,7 GiB beschikbaar RAM op de host na die herstart. | Een herstart van de volledige live stack en belasting met een derde preview zijn niet getest. |
| Teamtoegang | Senne bevestigde toegang tot Jenkins na de VPN-wijziging en kon met zijn teamlogin het PR-formulier openen. Sam kreeg dezelfde rechten en VPN-inrichting. | Sams persoonlijke controle en een previewstart met een nieuw teamaccount zijn nog niet bevestigd. |

Bij de afsluitende alleen-lezen controle antwoordden de homepage, demo-health, Grafana-health en Jenkins-login met HTTP 200. Het teampaneel gaf zonder login HTTP 401. Codex voerde die HTTP-controles uit en bundelde de testresultaten op basis van de door het team aangeleverde uitvoer.
