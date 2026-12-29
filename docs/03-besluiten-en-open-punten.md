# Besluiten en open uitvoeringskeuzes

**Ontwerp- en planningscontext.** Zie [Actuele projectstand en bewijs](13-actuele-projectstand.md) voor de opstelling en keuzes die inmiddels zijn gerealiseerd.

## Vastgelegd door Lars in het projectgesprek

| Onderdeel | Vastgelegde keuze |
| --- | --- |
| Editor / Git-interface | VS Code + GitHub Desktop |
| Code, taken en documentatie | Git + GitHub, Issues, Projects en Markdown |
| Hosting / gasten | Proxmox op Lenovo; Ubuntu Server LTS in VM’s |
| Applicatie / tests | Python + Flask; pytest en HTTP-controle na deployment |
| Containers / registry | Docker Engine + Docker Compose; GHCR |
| Infrastructuur / configuratie | Terraform + Ansible |
| CI/CD / routing | Jenkins + Traefik |
| Monitoring / logs | Prometheus + Grafana; Jenkins- en Docker-logs |
| Toegang / geheimen | OpenVPN; Jenkins Credentials + Ansible Vault |
| Backups | Proxmox-backups op Lenovo; twee recente geslaagde backuprondes |
| Communicatie | Discord; blijvende beslissingen ook in GitHub |

- Proxmox in plaats van publieke cloud; docenttoestemming door Lars gemeld op 4 december 2026.
- Backups lokaal op Lenovo; twee recente geslaagde generaties. Later externe opslag toevoegen indien beschikbaar.
- Grafana-logoptimalisatie is later onderzoek; geen extra logbackend gekozen.
- Pakketverdeling op 9 december 2026 door Lars bevestigd: onderdeel 1 Lars; onderdeel 2 Sam; onderdeel 3 Senne. Zie [werkverdeling](09-werkverdeling.md).
- App- en monitoringcontract blijven open; zie [aansluitafspraken](10-aansluitafspraken.md).
- Details worden per fase uitgewerkt; deze documentatie autoriseert geen SSD-wisactie of serverinstallatie.

## Open keuzes die de uitvoering nog moet oplossen

| ID | Keuze / proef | Uiterlijk vóór |
| --- | --- | --- |
| O01 | Herstelimage, wisopdracht, ethernetadapter, klep/koeling en beschikbare middelen | P01 |
| O02 | VM-rollen, aantallen, groottes en Ubuntu/Proxmox-versies | P02 |
| O03 | Terraform-provider, minimale rechten, state-opslag/herstel en gelijktijdigheid | P02 |
| O04 | Router, CGNAT, subnetten, OpenVPN-configuratie en individuele clients | P04 |
| O05 | Python-versie, dependencybeheer en WSGI-startproces | P05/P06 |
| O06 | Jenkins-controller/agent-scheiding, Java/plugins en GHCR-rechten | P07 |
| O07 | Webhook of scanning, cleanup/reconciliatie en feedbackrechten | P07/P09 |
| O08 | VPN-only of publieke previews, domein/DNS en vertrouwde HTTPS | P08 |
| O09 | Maximumaantal (voorstel twee), derde aanvraag en update-/retrybeleid | P09 |
| O10 | Exporters, monitoringplaatsing, retentie en resourcelimieten | P10 |
| O11 | Backupschema, gastconsistentie, werkelijke omvang en host/secretherstel | P11 |
| O12 | Reviewers per taak, planning en actuele Canvas-eisen; pakketverdeling is bevestigd | P00/P13 |

Keuzes vastleggen met datum, reden, betrokken issue en validatie. Een voorstel is niet automatisch een teamakkoord. Vul geen namen, adressen, domeinen of deadlines in op basis van aannames.

## Aansluiting bij de opdracht

De lokale Project Kickoff v2026.pptx is op 4 december opnieuw gelezen. Dia 3-9: kort businessplan, aanpak/kanban, communicatie, status in Git, stack, monitoring, IaC voor bijna alles, cloud en Git. Cloud wordt voor dit team vervangen door de gemelde Proxmox-afspraak. Dia 11-12: stand-ups, teamwork, planning en retrospectief. Dia 14-15: presentatie, vragen en live demo; de exacte actuele afspraken blijven te controleren.

De titel van die presentatie bevat het afwijkende jaartal 2027-2027. Dit document verzint daarom geen academiejaar, einddeadline of extra beoordelingsrubric. Het plan bevat ook eigen kwaliteitscontroles; niet ieder checklistpunt is een afzonderlijke docenteneis.

## Technische primaire bronnen

- [Proxmox-backups](https://github.com/proxmox/pve-docs/blob/master/vzdump.adoc)
- [Terraform Proxmox-providerkandidaat](https://registry.terraform.io/providers/bpg/proxmox/latest/docs)
- [Ansible Vault](https://docs.ansible.com/projects/ansible/latest/vault_guide/index.html)
- [Jenkins multibranch](https://www.jenkins.io/doc/book/pipeline/multibranch/)
- [Jenkins controllerisolatie](https://www.jenkins.io/doc/book/security/controller-isolation/)
- [GHCR-authenticatie en packages](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry)
- [Traefik Docker-provider](https://doc.traefik.io/traefik/reference/install-configuration/providers/docker/)
- [Flask-testen](https://flask.palletsprojects.com/en/stable/testing/)

Controleer versiegebonden details opnieuw vóór installatie. Deze links zijn uitleg, geen toestemming voor wijzigingen.
