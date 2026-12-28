# Na een merge: promotie en cleanup

## Live inrichting op 28 december 2026

De bestaande Jenkins-job `previewspace-images/main-image-build-publish` bouwt en publiceert het main-image, promoot het naar `/demo/` en ruimt de preview van de gemergede PR op. Run #10 bevestigde promotie en verwijdering voor PR #45. De runtime-wrapper en de SSH-opdrachten in die job zijn leidend voor de draaiende installatie.

De onderstaande aparte job en `ssh-command.sh` beschrijven een alternatief integratievoorstel. Ze zijn geen installatie-instructies voor de draaiende VM. Voor gesloten PR's draait daarnaast `previewspace-images/pr-preview-cleanup` volgens [de runtimehandleiding](../runtime/README.md).

Na het accepteren van een PR volgen twee zichtbare stappen in één pipeline:

1. **Promote main to /demo/** zet het geteste main-image op de vaste demo en controleert de commit via HTTPS.
2. **Clean up PR preview** verwijdert de container en de route van de gemergede PR. Deze stap loopt alleen als de promotie gelukt is.

Mislukt de promotie, dan start `promote.py` de vorige versie opnieuw en blijft de PR-preview staan. `/demo/` is tijdens de wissel enkele seconden onbereikbaar. Een PR die zonder merge gesloten wordt, valt buiten deze pipeline.

Bij een merge test, bouwt en publiceert Jenkins eerst het image van main. `/demo/` verandert dus pas na die build, niet op het moment van de merge.

## Voorstel voor een aparte integratie

De jobs die het main-image bouwen en publiceren, staan niet in deze repository. Lars beslist en stelt in:

| Onderwerp | Nodig |
| --- | --- |
| Start van de keten | Een merge naar main start vanzelf test, build en publicatie |
| Nieuwe pipelinejob | Script `infra/jenkins/after-merge.Jenkinsfile` van main |
| Koppeling | De publicatiejob start deze job met `COMMIT` en `IMAGE` (de digest) |
| Image op de runtime | Ophalen uit GHCR vóór de promotie; het script haalt zelf niets op |
| Toegang | SSH-alias `previewspace-runtime` op de Jenkins-agent |
| Toegestane opdrachten | De SSH-sleutel van Jenkins vastzetten op `infra/runtime/app/ssh-command.sh`, dat alleen `deploy`, `remove`, `promote` en `rollback` doorgeeft; vergelijk dit eerst met de huidige beperking op de VM |
| Volgorde | Eerst de homepage uitrollen, want `promote.py` controleert `/demo/` |

Koppelen vanuit de publicatiejob kan zo, met de namen die Lars kiest:

```groovy
build job: 'JOBNAAM', wait: false, parameters: [
    string(name: 'COMMIT', value: testedCommit),
    string(name: 'IMAGE', value: publishedImage)
]
```

## Met de hand

Op `ps-runtime01`, in de checkout en als gebruiker met Docker-rechten:

```bash
python3 infra/runtime/app/promote.py promote COMMIT IMAGE
python3 infra/runtime/app/preview.py remove NUMMER
```

Terug naar de vorige versie:

```bash
python3 infra/runtime/app/promote.py rollback
```

Schakel de pipelinejob in Jenkins uit om de automatische stappen te stoppen. De handmatige opdrachten blijven werken.
