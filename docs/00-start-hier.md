# Start hier - projectteam

**Bron voor de oplevering:** [Actuele projectstand en bewijs](13-actuele-projectstand.md).

Start bij de [actuele projectstand](../README.md), het [testbewijs](05-validatieplan.md) en de [overdracht](06-voortgang-en-overdracht.md). Het oorspronkelijke faseplan blijft beschikbaar als referentie.

## Leesvolgorde

1. [README](../README.md): doel en vastgelegde stack.
2. [Werkafspraken](../CONTRIBUTING.md) en [AI-ondersteuning](08-ai-gebruik.md): onze werkwijze en verantwoordelijkheid.
3. [Faseplan](01-faseplan.md): taken en afhankelijkheden.
4. [Architectuur](02-architectuur.md): componenten en verbindingen.
5. [Besluiten](03-besluiten-en-open-punten.md): gekozen versus nog te onderzoeken.
6. [Installatiematrix](04-installatie-en-voorbereiding.md): wat waar nodig is.
7. [Fase-issues](07-fase-issues.md): de actuele taakchecklists en het projectbord.
8. [Validatie](05-validatieplan.md) en [overdracht](06-voortgang-en-overdracht.md): controleren en hervatten.

## Ondersteuning inschakelen met projectcontext

> We bouwen PreviewSpace voor het Thomas More DevOps-project als team Salase Digital (Sam, Lars en Senne). Lees eerst AGENTS.md en docs/00-start-hier.md in de actuele repository. Proxmox op Lars’ Lenovo vervangt cloudhosting; Lars meldt toestemming van de docent. Raadpleeg de actuele README, het validatieplan en de overdracht voor de ingerichte diensten en teststatus. Werk aan de afgesproken fase/issue, controleer eerst actuele code en voortgang en beweer niet dat geplande taken al getest zijn. Voer geen installatie of destructieve hostwijziging uit als de vraag alleen over planning gaat. Houd secrets buiten Git en werk met review.

De groepsleden blijven uitvoerder en inhoudelijk verantwoordelijk. Geef bij gebruik van Codex of Claude je eigen concrete taak en gewenste begeleiding door. Laat voorstellen toelichten, controleer wijzigingen en voer de relevante tests uit. Zie ook [AGENTS.md](../AGENTS.md) voor de aanvullende instructies aan hulpmiddelen.

Geef daarna je eigen concrete taak en gewenste werkwijze door. Een link of PDF alleen geeft geen toegang tot Lars’ lokale server of wachtwoorden.

## Gezamenlijke afspraken

Discord voor overleg; GitHub voor blijvende besluiten, code, issues en planning. Kies per actieve taak een uitvoerder en reviewer. Taken-ID’s zoals P07.03 zijn gelijk in faseplan en issuechecklists. De issue is de actuele afvinklijst; de PDF is een gedateerde export.

Kloon de repository op iedere werkcomputer buiten OneDrive. De gedeelde OneDrive-map bevat leesexports; wijzig de actuele Markdown via Git en review. Werk niet tegelijkertijd in Terraform-state zonder locking of afgesproken alleenrecht.

## Beginvolgorde

Begin met teamafspraken P00 en hostvoorbereiding P01. P05 (app/tests) kan parallel beginnen zonder server. Voer daarna een kleine Terraform-/Ansible-proef uit vóór verdere automatisering. Breng routing en handmatige containers op orde vóór de volledige PR-flow.

Een blokkerende keuze wordt als open punt vastgelegd, niet door een andere tool of extra dienst stilzwijgend vervangen. De repository is openbaar: controleer ieder bestand en bewijsstuk vóór publicatie.

## Verdeling van het werk

[Definitieve verdeling, bevestigd op 9 december 2026](09-werkverdeling.md): Lars doet platform en integratie (1), Sam applicatie/tests/containers (2) en Senne monitoring/validatie (3). Begin met de [aansluitafspraken en eerste resultaten](10-aansluitafspraken.md) en richt de [persoonlijke Git-werkmappen](11-lokale-git-setup.md) in. Reviewers per taak en werkmomenten blijven af te spreken.
