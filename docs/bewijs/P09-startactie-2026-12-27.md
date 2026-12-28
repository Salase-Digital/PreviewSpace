# Startactie, promotie en cleanup: lokale proeven van 27 december 2026

Uitgevoerd door Claude in opdracht van Senne, in een Linux-testcontainer en, voor de pipeline, op de laptop van Senne. De Jenkins-server van het team en de VM's zijn niet gebruikt.

- `pytest -q`: 66 geslaagd, waarvan 8 bestaande apptests.
- `promote.py` met echte containers: promotie naar een tweede image, rollback, weigering bij een verkeerd revisielabel en herstel na een image dat niet start. Hostnaam, HTTPS-verzoek en GHCR-digest waren vervangen.
- `merged_pr.py` met de echte GitHub-API: main-commit `0d49bd2` gaf PR 31 en `56c6a4a` gaf PR 30.
- `after-merge.Jenkinsfile` als pipeline in een tijdelijke Jenkins 2.580.3 op de laptop van Senne, met een nagebootste `ssh`. Normaal verloop: promotie en daarna `remove 31`. Mislukte promotie: job mislukt, geen cleanup. Ongeldig image: job mislukt, geen enkele opdracht.
- Startactie met Jenkins 2.580.3 en Chromium: 10 van 10 controles geslaagd. De uitrol zelf was nagebootst. Token en wachtwoord stonden niet in het log.

| Check | Expected | Actual | Result |
| --- | --- | --- | --- |
| No login | 401 | 401 | PASS |
| Invalid number | ["Vul een PR-nummer van 1 tot 999999 in, zonder voorloopnul.",0] | ["Vul een PR-nummer van 1 tot 999999 in, zonder voorloopnul.",0] | PASS |
| PR not allowed | "Voor deze PR mag geen preview gestart worden. Is de PR open en is het nummer juist?" | "Voor deze PR mag geen preview gestart worden. Is de PR open en is het nummer juist?" | PASS |
| Queued, no link | true | true | PASS |
| Building | ["Bezig",true] | ["Bezig",true] | PASS |
| Build done, old version still online | ["Bezig",true] | ["Bezig",true] | PASS |
| New commit online | ["Online",false] | ["Online",false] | PASS |
| Link | "http://preview:8080/pr-36/" | "http://preview:8080/pr-36/" | PASS |
| Failed build | ["Mislukt",true] | ["Mislukt",true] | PASS |
| Success with old version | ["Mislukt",true,true] | ["Mislukt",true,true] | PASS |

![Teampagina na een geslaagde build](P09-startactie-2026-12-27-online.png)

## Nog te testen

- De bestaande previewjob, een Jenkins-account met beperkte rechten en toegang via VPN.
- De volledige keten na een merge op `ps-runtime01`.
