# Installatie- en voorbereidingsmatrix

Dit is een checklist voor latere uitvoering. Geen van deze tools is door het schrijven van dit plan automatisch geïnstalleerd.

| Waar | Nodig | Controle vóór gebruik |
| --- | --- | --- |
| Werkcomputer van ieder groepslid | Git, GitHub Desktop, VS Code, eigen GitHub-account | Clone/pull, branch, commit en push via eigen account |
| Lokale appontwikkeling | Ondersteunde Python, virtualenv, Flask en pytest | App starten en tests op schone clone |
| Windows-beheerwerkplek | Geschikte Linux-omgeving zoals Ubuntu-VM of WSL voor Ansible, Terraform op de afgesproken beheerplek | Kies beheerlocatie; installeer niet overal alle servertools |
| Lenovo-host | Proxmox, bekabeld netwerk, lokale herstelroute | Image gecontroleerd; installatie en reboot getest |
| Ubuntu-template | Ubuntu Server LTS, cloud-init en passende guest-integratie | Clone, netwerk en SSH bewezen |
| Beheerplek / IaC | Terraform met geteste provider; Ansible; veilige state en inventory | fmt/validate/plan, syntaxcheck en herhaalbare playbooks |
| CI-controller | Jenkins LTS, passende Java, beperkte plugins | Inloggen, configherstel en controller/agent-scheiding |
| Buildcontext | Git, passende Python, Docker-buildmogelijkheid, registry-auth | pytest, build en GHCR-push zonder geheimen in logs |
| Runtime-VM | Docker Engine, Compose, gerichte deploymenttoegang | Twee projecten starten en gericht opruimen |
| Routing | Traefik, gekozen DNS en TLS | Twee URL’s, geldige trust en niet-openbaar beheer |
| VPN-VM | OpenVPN, certificaatbeheer en routerbereikbaarheid | Externe client en intrekken getest |
| Monitoring | Prometheus, Grafana en gekozen exporters | Targets, storing, retentie en toegangsbeperking |
| Backups | Proxmox-backupjob naar lokale hostopslag | Omvang, twee generaties, vrije marge en restore |
| Externe diensten | GitHub, GHCR en Discord | Toegangsrechten en overdracht naar groep controleren |

## Versieregister tijdens uitvoering

Leg per tool gekozen versie, installatiebron, beheerder, configuratiepad, updatewijze en validatiedatum vast in het relevante runbook. Leg imageversies en Terraform-lockfile in Git vast. Geen uitvoerbare configuratie met placeholder-tokens of ongeteste versies publiceren.

## Nog te maken runbooks

Maak bij implementatie onder `docs/runbooks/`: host.md, provisioning.md, configuratie.md, toegang.md, applicatie.md, containers.md, pipeline.md, geheimen.md, routing.md, previewbeheer.md, monitoring.md en backup-herstel.md.

Ieder runbook beschrijft: voorwaarden, gekozen versies, concrete stappen, controle, herstel/rollback en actuele beperkingen. De genoemde paden zijn een uitvoeringscontract; lege bestanden zijn geen voltooide handleidingen.
