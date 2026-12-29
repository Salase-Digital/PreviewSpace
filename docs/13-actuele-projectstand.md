# Actuele projectstand en bewijs

Deze pagina beschrijft de opstelling die het team heeft aangetoond. Gebruik haar samen met het [validatieplan](05-validatieplan.md#eindvalidatie-op-basis-van-0c7ef05) en [issue #6](https://github.com/Salase-Digital/PreviewSpace/issues/6) als startpunt voor documentatie en presentatie. De oorspronkelijke ontwerp- en faseplannen blijven beschikbaar als historische context.

## Van pull request tot preview

1. Een teamlid opent het afgeschermde teampaneel via de [publieke homepage](https://previewspace-salase.duckdns.org/) en vraagt een preview aan voor een open, goedgekeurde PR uit de eigen repository.
2. Jenkins-job `pr-preview-build` test de gekozen commit, bouwt de containerimage en publiceert de geverifieerde image naar GHCR. Vóór de uitrol controleert de pipeline opnieuw of de PR nog in aanmerking komt.
3. De runtime draait per PR een apart Docker Compose-project. Traefik leidt de preview-URL naar die omgeving. Het portaal controleert de publieke versie vóór het de preview als online toont.
4. Een afzonderlijke periodieke cleanup reconcilieert gesloten of gemergede PR’s. Prometheus verzamelt hostmetingen en HTTP-probes. Grafana toont bereikbaarheid, alerts en servermetingen.

| Rol | Opstelling |
| --- | --- |
| Host | Proxmox op Lenovo met Ubuntu Server LTS-gasten. |
| VPN | OpenVPN voor afgebakende toegang tot interne diensten. |
| Runtime | Docker Compose, Traefik, publiek portaal en demo. |
| CI | Jenkins-controller op de CI-VM en uitvoering van de previewbuild op de afzonderlijke test-VM. |
| Monitoring | Prometheus en Grafana op een eigen VM. |
| IaC | Terraform voor VM-infrastructuur en Ansible voor delen van de Ubuntu-configuratie. |

## Bewijs en grenzen

- **Homepage.** De uitrol van het homepageontwerp is bevestigd op `0c7ef05` na [PR #46](https://github.com/Salase-Digital/PreviewSpace/pull/46). Dit is de vastgelegde homepagecommit en staat los van latere documentatiecommits.
- **Monitoring.** [Grafana-ontwerpbewijs](bewijs/P10-grafana-design-2026-12-28.md) en het validatieplan tonen de dashboards en de geïsoleerde monitoringherstart. Een volledige herstart van de live stack is niet aangetoond.
- **Previewflow.** [Voorbeeld van een geslaagde teamaanvraag](bewijs/P09-startactie-2026-12-27.md). [PR #48](https://github.com/Salase-Digital/PreviewSpace/pull/48) toont blokkade na falende pytest. [PR #49](https://github.com/Salase-Digital/PreviewSpace/pull/49) toont blokkade vóór uitrol na sluiten tijdens de build. Twee gelijktijdige previews vormen de demoafspraak. Een derde preview en technische limiet zijn niet aangetoond.
- **Heropbouw en backup.** De Terraform-proef omvat één geïsoleerde VM, een herhaalplan en een geslaagde boot en herstart. Ansible is gecontroleerd op syntax en één doelhost. De APT-run en volledige heropbouw zijn niet uitgevoerd. Twee lokale backupgeneraties per project-VM en de geïsoleerde restore van VM 103 zijn aangetoond. De backups staan op dezelfde host.
- **Toegang.** De publieke preview gebruikt een aparte teamlogin voor aanvragen. Jenkins-leestoegang is individueel ingesteld. Senne bevestigde Jenkins via OpenVPN zonder SSH-tunnel en toegang tot het teampaneel. Sams persoonlijke eindcontrole is open.

## Oplevering

Het projectplan staat als ingediend in Canvas. Einddocumentatie en PowerPoint zijn afzonderlijke uploads met deadline **6 januari 2027 om 23:59**. De kickoff voorziet **10 minuten presentatie en 5 minuten vragen**. Behandel team, kort businessplan, setup en DevOps-bewijs, samenwerking en leerpunten. Oefen de live demo en maak uitwijkmateriaal met bestaand bewijs. Volg de resterende stappen in [issue #6](https://github.com/Salase-Digital/PreviewSpace/issues/6).
