# Samenwerken aan PreviewSpace

1. Lees de startgids en neem een issue op. Spreek uitvoerder en een andere reviewer af.
2. Synchroniseer main vóór een nieuwe branch. Bewaar de clone lokaal buiten OneDrive; GitHub synchroniseert code.
3. Werk op je persoonlijke ontwikkelbranch: `dev-lars`, `dev-sam` of `dev-senne`. Andere branches per taak kunnen later in overleg. Zie [lokale Git-setup](docs/11-lokale-git-setup.md).
4. Maak kleine commits met een duidelijk doel, bijvoorbeeld `docs: beschrijf VPN-toegang`.
5. Test passend bij de wijziging. Voor documentatie: links, consistentie en render; voor code/infrastructuur: relevante functionele controles.
6. Open een pull request, verwijs naar de issue en vul de template in. Vermeld niet-uitgevoerde tests eerlijk.
7. Laat de twee andere groepsleden de Pull Request goedkeuren; main vereist twee goedkeuringen. Nieuwe commits laten eerdere goedkeuringen vervallen. Merge via GitHub en behoud de persoonlijke branch. Een aanpassing die later nog nodig is, is geen Done-taak.
8. Werk besluiten, documentatie en overdracht mee bij; voeg geen secrets of echte clientprofielen toe.

## Kanban

- Todo: nog niet gestart.
- In Progress: actief werk; één verantwoordelijke.
- Needs Help: beschrijf probleem, verwachte hulp en laatst bekende toestand; eigenaar blijft toegewezen.
- In Review: uitvoering klaar, controle door een ander nodig.
- Done: resultaat bereikt, relevante controles geslaagd, review en documentatie bijgewerkt.

```mermaid
stateDiagram-v2
  state "To-do" as Todo
  state "In Progress" as Working
  state "Needs Help" as Help
  state "In Review" as Review
  state "Done" as Done
  [*] --> Todo
  Todo --> Working: Uitvoerder pakt taak op
  Working --> Help: Blokkering of hulpvraag
  Help --> Working: Hulp of besluit beschikbaar
  Working --> Review: Resultaat en bewijs gereed
  Review --> Working: Aanpassing nodig
  Review --> Done: Controle en documentatie akkoord
  Done --> Working: Heropenen bij vastgesteld probleem
```

Dit is de afgesproken werkwijze, geen bewijs dat alle overgangen al geautomatiseerd zijn.

Discord is voor overleg. Reproduceerbare beslissingen horen in GitHub. Assignees, streefdata en review zijn teamafspraken; een Codex mag die niet verzinnen. Eén infrastructuurwijziging tegelijk zolang geen veilige state-locking geregeld is.

## Technische mappen tijdens implementatie

`app/` applicatie; `tests/` tests; `infra/terraform/` VM’s; `infra/ansible/` serverconfiguratie; `deploy/` Compose/Traefik; `scripts/preview/` lifecycle; `monitoring/` metrics/dashboards. Maak bestanden zodra ze echte inhoud hebben. Voeg geen niet-werkende pipeline toe alleen voor een groene badge.

## Ondersteuning door AI

AI kan uitleg geven, voorstellen doen en op verzoek helpen bij bestanden of controles. Het groepslid blijft verantwoordelijk voor besluiten, uitvoering, begrip en testresultaten. Vermeld relevant gebruik kort en feitelijk; een wijziging door een hulpmiddel wordt niet als uitsluitend handwerk gepresenteerd. Zie [AI-gebruik](docs/08-ai-gebruik.md).
