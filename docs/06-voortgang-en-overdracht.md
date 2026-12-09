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
