# T14 lokale voorproef — afzonderlijke Docker-engine

Dit is een proef met fictieve previews, geen test van de gedeelde VM's of echte PR-lifecycle. De uitvoering gebeurde door Codex in opdracht van Senne; een reviewer is nog niet afgesproken.

| Onderdeel | Waarde |
| --- | --- |
| Tijd | 27 december 2026, 07:29–07:31 UTC |
| Code | Main `0d49bd2629b6960115ac47d255436b7f3e070acb` met ongecommitte wijzigingen op `monitoring/t14-polling`; geen Jenkins-run |
| Getest script | SHA-256 na normalisatie naar LF: `454d6388994c05bc1347c27b834de99fe39663f4157686a1b48cabfdfc904124` |
| Omgeving | Tijdelijke Docker-in-Docker-engine 29.10.2 binnen Docker Desktop; Compose v5.8.1; Bash 5.3.9; jq 1.8.2 |
| Fixtures | Twee `traefik/whoami:v1.11`-containers met PR 1 en PR 2; Prometheus v3.17.0, Grafana 13.4.0, blackbox-exporter v0.30.0 en node-exporter v1.13.1 |
| Afzondering | Eigen engine met Unix-socket, eigen netwerk, containers en volumes. Geen poorten of volumes van de bestaande stack gebruikt. De testkopie had een tijdelijk wachtwoord en LF-regelafbrekingen. |

## Uitvoer

| Stap | Verwacht | Werkelijk | Resultaat |
| --- | --- | --- | --- |
| Twee previews: aantal actief | 2 | 2 | geslaagd |
| PR 1 bereikbaar | 1 | 1 | geslaagd |
| PR 2 bereikbaar | 1 | 1 | geslaagd |
| Gestopte PR 2: probe_success | 0 | 0 | geslaagd |
| Gestopte PR 2: PreviewUnreachable | 2:firing | 2:firing | geslaagd |
| PR 1 blijft bereikbaar | 1 | 1 | geslaagd |
| PR 2 na cleanup: probe_success | none | none | geslaagd |
| PR 2 na cleanup: actuele alert | leeg | leeg | geslaagd |
| Aantal actief na cleanup | 1 | 1 | geslaagd |
| PR 1 blijft bereikbaar na cleanup | 1 | 1 | geslaagd |

Resultaat: **10 geslaagd, 0 mislukt; exitcode 0**. Tijdens de storing gaf een afzonderlijke query voor beide previews `up=1`. `PreviewUnreachable` was om 07:29:56 UTC pending, met `activeAt` 07:29:46 UTC; de proef zag daarna firing. Om 07:31:24 UTC was de PR 2-probereeks leeg en was de actuele alertlijst leeg. De precieze starttijd van de stop en het eerste firing-moment zijn niet vastgelegd.

De proef testte de aangepaste polling: elke poging leest opnieuw; queryfouten en dubbele reeksen worden als fout gemeld; alertselectie betreft alleen PR 2. Aanvullende mocktests voor overgang, aanhoudende afwijking, dubbele reeksen, queryfout en alertfiltering zijn geslaagd. De helpers bewijzen niet afzonderlijk de complete liveketen.

Na afloop zijn alleen de eigen testtargets, containers, netwerken, volumes en de tijdelijke engine opgeruimd. De vóór de proef bestaande Docker Desktop-containers hadden na afloop dezelfde namen en gestopte toestand.

## Nog open

De test bevat geen herstart van de gestopte preview vóór cleanup. De gezamenlijke proef met Lars moet nog een echte preview, gezondheids- en herstelfase, actuele commit en Jenkins-run aantonen. Ook blijven scrape-uitval, ontbrekende probegegevens en de bijbehorende dashboardweergave afzonderlijk te testen. Er is geen externe alertmelding getest.

## Aanvullende T14-hertest: actieve targetlijst

Na de eerste proef is het script uitgebreid met controles van de actieve targetlijst, `up` tijdens de storing en het verdwijnen van zowel de actieve target als de `up`-reeks na cleanup. Een nieuwe volledige proef op een afzonderlijke Docker-engine begon om 12:23 UTC en eindigde omstreeks 12:26 UTC: **14 geslaagd, 0 mislukt, exitcode 0**. De extra helpertests voor filtering van actieve targets en ongeldige API-antwoorden slaagden ook. De uitgevoerde scriptkopie had SHA-256 `16afa4582818d4f1e5c9c9f873cce57060df9f0bd0319549da46475a3c292c5c`; de helpertestkopie had SHA-256 `862c1203c12c7fe6bc97cf6526618476e35eb75bd66238bab711e375087e2d1d`. Beide hashes zijn van LF-bestanden op basis van ongecommitte wijzigingen op `monitoring/t14-polling`.

Deze proef omvatte geen Prometheus-herstart. Een afzonderlijke herstartproef voor de andere monitoringbranch vond wel een oude reeks die tijdelijk bleef bestaan; zie die branch zijn eigen testbewijs. De resultaten van de 14 T14-checks bewijzen geen correcte herstartinventaris.

## Herhaling op ps-test01

Lars herhaalde de proef op 28 december 2026 met PR #33 op commit `c8332dc`. De pollingproef gaf zeven geslaagde controles. De geïsoleerde T14-stack gaf **14 geslaagd, 0 mislukt**. Na het stoppen van testpreview 2 werd `PreviewUnreachable` actief, terwijl testpreview 1 bereikbaar bleef. Na het opruimen verdwenen het target, de actuele meetreeksen en de alert voor preview 2. De tijdelijke containers en het aparte netwerk zijn aan het einde gestopt en opgeruimd.

De proef gebruikte twee fictieve previews en een afzonderlijke Prometheus. De live preview-levenscyclus is apart getest met PR #42 en #44.
