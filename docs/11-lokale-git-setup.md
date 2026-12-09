# PreviewSpace instellen op de laptop van Sam of Senne

Vul hieronder je naam in en geef dit volledige bestand aan Codex of Claude met toegang tot je lokale bestanden en Git. De assistent moet de inrichting uitvoeren en controleren; alleen commando's voorstellen is niet genoeg als uitvoering beschikbaar is.

---

## Opdracht aan Codex / Claude

**Mijn naam: [vul Sam of Senne in]**

Richt mijn lokale Git-werkwijze voor het groepsproject PreviewSpace in. Vraag mijn naam als die hierboven niet ingevuld is. Wij zijn Lars, Sam en Senne. De pakketverdeling is op 9 december 2026 bevestigd: Lars onderdeel 1 (platform/integratie), Sam onderdeel 2 (Flask/tests/containers), Senne onderdeel 3 (Prometheus/Grafana, monitoring/validatie en oplevercoördinatie). Lees ook docs/09-werkverdeling.md en docs/10-aansluitafspraken.md. Deze setup-opdracht installeert geen applicatie- of monitoringservices.

Repository: https://github.com/Salase-Digital/PreviewSpace.git

Op GitHub bestaan de branches `main`, `dev-lars`, `dev-sam` en `dev-senne` al. Controleer de actuele toestand. Lars heeft op 9 december 2026 gecontroleerd dat `main` beschermd is met verplichte Pull Requests, twee goedkeuringen, het vervallen van goedkeuringen bij nieuwe commits en opgeloste reviewgesprekken. Beheerders moeten die regels ook volgen. Dit is gedateerde context, geen reden om instellingen opnieuw te wijzigen.

### Gewenste lokale indeling

Gebruik mijn bestaande geschikte clone als die er al is. Anders kloon je de repository onder mijn eigen `Documents\GitHub`-map, buiten OneDrive. Bepaal de werkelijke paden op mijn computer; neem geen gebruikersnaam of pad van Lars over.

Voor Sam:

```text
Documents\GitHub\
├── PreviewSpace\                eigen werk op dev-sam
├── PreviewSpace-review-lars\    lokale review/lars volgt origin/dev-lars
└── PreviewSpace-review-senne\   lokale review/senne volgt origin/dev-senne
```

Voor Senne:

```text
Documents\GitHub\
├── PreviewSpace\                eigen werk op dev-senne
├── PreviewSpace-review-lars\    lokale review/lars volgt origin/dev-lars
└── PreviewSpace-review-sam\     lokale review/sam volgt origin/dev-sam
```

Maak reviewmappen als Git-worktrees naast de hoofdmap, in dezelfde bovenliggende GitHub-map. Gebruik deze expliciet gekozen locatie, ook als je standaard worktrees onder een eigen Codex- of Claude-map zet. Maak geen reviewmappen binnen de versiebeheerbare projectbestanden.

### Eerst onderzoeken en bestaand werk behouden

1. Zoek gericht naar een bestaande PreviewSpace-clone en controleer de remote-URL. Gebruik geen repository met dezelfde naam zonder de remote te verifiëren.
2. Controleer Git, huidige branch, lokale wijzigingen inclusief untracked bestanden, bestaande lokale en remote branches, upstreams en `git worktree list`.
3. Lees `AGENTS.md` en de daarin vereiste projectdocumenten voordat je in de repository werkt. Als je Claude gebruikt, respecteer ook toepasselijke lokale instructies.
4. Voer `git fetch origin` uit. Controleer de werkelijke remote branches voordat je iets aanmaakt.
5. Behoud alle bestanden, commits en bestaande worktrees. Gebruik geen reset --hard, clean, force push, branchverwijdering of automatische stash. Overschrijf geen bestaande doelmap. Als mijn eigen branch elders uitgecheckt is of een branchwissel bestaand werk zou meenemen, stop alleen dat afhankelijke deel en leg de concrete situatie voor.

### Inrichting uitvoeren

- Zet mijn hoofdwerkmap op mijn eigen bestaande `dev-sam` of `dev-senne` en laat die de overeenkomstige `origin/dev-…` volgen. Maak zo nodig alleen de lokale trackingbranch; de GitHub-branches bestaan al.
- Maak de twee review-worktrees op lokale branches `review/<naam>` met upstream `origin/dev-<naam>`.
- Hergebruik een bestaande correcte inrichting. Bij afwijkende paden of branches eerst beoordelen, niets blind opnieuw aanmaken.
- Blokkeer een gewone push vanuit iedere reviewbranch door `branch.review/<naam>.pushRemote` op de niet-bestaande remote `REVIEW_NO_PUSH` te zetten. Controleer vooraf dat er geen echte remote met die naam bestaat. Laat de upstream voor fetch/pull intact. Dit is bescherming tegen een gewone push, geen technische blokkade van een expliciete `git push origin …`.
- Verander geen Git-configuratie globaal. Noteer dat branchconfiguratie tussen de worktrees van deze repository wordt gedeeld.
- Maak geen nieuwe remote branches, voorbeeldcommits, Pull Requests of wijzigingen aan main voor deze setup. Verander geen rechten of branchbescherming.
- Als GitHub Desktop beschikbaar is, controleer of ik de hoofdmap en worktrees kan selecteren. Voeg bestaande lokale mappen zo nodig toe zonder dubbel te klonen. Installeer geen software tenzij ik dat expliciet vraag.
- Als authenticatie nodig is, laat mij zelf aanmelden. Lees of toon geen tokens of wachtwoorden en gebruik geen credentials van Lars.

Voorbeeld voor één nog niet bestaande review-worktree, uitgevoerd vanuit de hoofdclone:

```powershell
git worktree add -b review/lars ../PreviewSpace-review-lars origin/dev-lars
git config branch.review/lars.pushRemote REVIEW_NO_PUSH
```

Pas dit alleen toe na de controles; maak bestaande branches of mappen niet opnieuw aan.

### Controleren zonder projectwijzigingen

- Toon per map het absolute pad, de lokale branch, de upstream en de korte Git-status.
- Controleer dat iedere map de volledige gevolgde projectbestanden bevat en een eigen werkdirectory heeft.
- Controleer dat de hoofdmap mijn eigen remote ontwikkelbranch volgt en de reviewmappen de juiste andere branches volgen.
- Controleer de pushRemote-instellingen. Voer geen proefpush uit die iets op GitHub verandert.
- Controleer fetch/pull-toegang. Doe een `git pull --ff-only` alleen bij een schone reviewmap zonder lokale afwijkingen; onderzoek een fout in plaats van iets te forceren.
- Meld eerlijk wat gecontroleerd is. Een geslaagde fetch bewijst geen schrijfrechten; als pushrechten niet gecontroleerd zijn, vermeld dat. Push en peer review worden pas bewezen bij echt werk.
- Voer geen applicatie, containers, Terraform, Ansible of deployment uit voor deze Git-inrichting. Aparte mappen isoleren bestanden, maar niet automatisch poorten, containers, credentials of servers.

### Leg het dagelijkse gebruik uit

Geef mij aan het einde een korte uitleg met mijn echte paden en branchnaam:

1. **Eigen werk:** open mijn hoofdmap, wijzig bestanden, controleer de diff, selecteer alleen bedoelde bestanden, commit en push naar mijn eigen `dev-…`-branch. Geen secrets, .env, private keys of Terraform-state publiceren.
2. **Andermans werk testen:** selecteer de betreffende reviewmap, fetch en pull daar. De ander moet eerst zijn commits pushen. In een schone reviewmap volstaat `git pull --ff-only`. Lokale testwijzigingen eerst beoordelen voordat ik opnieuw pull.
3. **Naar main:** open een Pull Request van de eigen `dev-…` naar `main`; laat de twee andere groepsleden reviewen en goedkeuren. Daarna mag iemand met voldoende rechten de Pull Request mergen. Niet rechtstreeks naar main pushen. Kies bij permanente persoonlijke branches bij voorkeur **Create a merge commit** als die optie beschikbaar is; verwijder de persoonlijke branch na het mergen niet.
4. **Na een merge:** een gewone pull op mijn eigen ontwikkelbranch haalt alleen diezelfde remote branch op, niet automatisch main. Met mijn werk eerst gecommit en de werkmap schoon: haal mijn eigen branch op, fetch origin, merge origin/main in mijn eigen branch, controleer het resultaat en push de eigen branch. Bij conflicten eerst samen oplossen en testen; nooit mijn eigen werk overschrijven om gelijk te komen.

Voorbeeld voor Sam, in de eigen hoofdwerkmap:

```powershell
git switch dev-sam
git pull --ff-only
git fetch origin
git merge origin/main
# Controleer de samenvoeging en voer relevante tests uit.
# Pas na geslaagde samenvoeging en controle:
git push origin dev-sam
```

Voor Senne wordt `dev-sam` vervangen door `dev-senne`.

Sluit af met wat uitgevoerd is, wat nog ontbreekt en een overzicht van mijn werk- en reviewmappen. Claim geen uitgevoerde push, test of peer review die niet heeft plaatsgevonden.
