# PreviewSpace

**Voor documentatie en presentatie:** [Actuele projectstand en bewijs](docs/13-actuele-projectstand.md).

**Salase Digital - Sam, Lars en Senne - DevOps, Thomas More**  
De publieke demo en het teamportaal draaien. Voor een goedgekeurde PR start een teamlid de preview vanuit het portaal. Jenkins test de gekozen commit, bouwt en publiceert een image naar GHCR en rolt de preview uit. De cleanup controleert gesloten en gemergede pull requests.

PreviewSpace maakt tijdelijke previewomgevingen voor pull requests: controleren, image bouwen, eigen URL aanbieden, bijwerken bij nieuwe commits en opruimen bij sluiten of samenvoegen.

## Start hier

- [Startgids voor groepsleden](docs/00-start-hier.md)
- [Volledig faseplan: 14 fasen, 112 concrete taken](docs/01-faseplan.md)
- [Architectuur en verbindingen](docs/02-architectuur.md)
- [Besluiten en open uitvoeringskeuzes](docs/03-besluiten-en-open-punten.md)
- [Installatie- en voorbereidingsmatrix](docs/04-installatie-en-voorbereiding.md)
- [Validatie- en opleverplan](docs/05-validatieplan.md)
- [Voortgang en overdracht](docs/06-voortgang-en-overdracht.md)
- [Fase-issues en actuele taakchecklists](docs/07-fase-issues.md)
- [Definitieve werkverdeling: Lars, Sam en Senne](docs/09-werkverdeling.md)
- [Aansluitafspraken en eerste resultaten](docs/10-aansluitafspraken.md)
- [Lokale Git-setup voor Sam en Senne](docs/11-lokale-git-setup.md)
- [Monitoring: meetplan en voorstel monitoringcontract](docs/12-monitoring-meetplan.md)
- [AI als ondersteuning: werkwijze en verantwoordelijkheid](docs/08-ai-gebruik.md)
- [Projectbord](https://github.com/orgs/Salase-Digital/projects/1)
- [Werkafspraken](CONTRIBUTING.md) en [aanvullende instructies voor AI-hulpmiddelen](AGENTS.md)

## Doel, doelgroep en scope

Ontwikkelteams kunnen wijzigingen bekijken zonder zelf iedere branch lokaal op te zetten. Onze eigen groep demonstreert dit met één kleine Flask-website zonder database. Een eigen URL en versie-identificatie maken zichtbaar welke wijziging draait. Mogelijke tijdwinst en vraag zijn hypotheses, geen bewezen commerciële resultaten.

De basis omvat vertrouwde code uit deze repository, tests, build, deployment, updates, cleanup, monitoring, reproduceerbare infrastructuur en documentatie. Voor de demo werken we met maximaal twee gelijktijdige previews. Willekeurige externe repositories, onbetrouwbare forks en een uitgebreid beheerdashboard vallen buiten de basis.

## Vastgelegde toolset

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

## Hostingkeuze en docentafspraak

Proxmox vervangt publieke cloudhosting. **Lars heeft op 4 december 2026 gemeld dat de docent dit toestaat.** Dit is een door de student gerapporteerde afspraak; geen nieuwe schriftelijke docentbron. AWS en Azure zijn geen vereiste onderdelen van ons ontwerp meer. GitHub en GHCR blijven externe diensten.

De Lenovo is eerder beschreven als model 82R4, Ryzen 7 5700U, 16 GB RAM en 512 GB SSD. Dit is context, geen actuele capaciteitsmeting. De Proxmox-host is operationeel en OpenVPN is eerder extern getest. Voor Senne is Jenkins via OpenVPN zonder SSH-tunnel bevestigd.

## Fasen en samenwerking

```mermaid
flowchart TD
  P00["P00 Team en scope"] --> P01["P01 Lenovo / Proxmox"]
  P01 --> P02["P02 Terraform / VM’s"] --> P03["P03 Ansible / Ubuntu"]
  P00 --> P05["P05 Flask / pytest"]
  P03 --> P04["P04 OpenVPN"]
  P03 --> P06["P06 Docker-proef"]
  P05 --> P06
  P06 --> P07["P07 Jenkins / GHCR"]
  P06 --> P08["P08 Traefik / DNS / HTTPS"]
  P04 --> P08
  P07 --> P09["P09 Previewlevenscyclus"]
  P08 --> P09
  P03 --> P10["P10 Monitoring"]
  P08 --> P10
  P03 --> P11["P11 Backup / restore"]
  P09 --> P12["P12 Integratie / heropbouw"]
  P10 --> P12
  P11 --> P12
  P12 --> P13["P13 Oplevering / demo"]
```

Iedere actieve taak heeft een uitvoerder, reviewer en controleerbaar resultaat. Op 9 december 2026 bevestigt Lars de verdeling: Lars beheert platform en integratie, Sam applicatie/tests/containers en Senne monitoring/validatie. Reviewers en werkmomenten worden per taak afgesproken. Discord dient voor overleg; besluiten, code, tests en voortgang blijven in GitHub.

Bordstatussen: **Todo**, **In Progress**, **Needs Help**, **In Review**, **Done**. Een taak is pas Done na geslaagde relevante controle, review en documentatie. Branchbescherming van main is op 9 december 2026 gecontroleerd: Pull Request, twee goedkeuringen, vervallen van goedkeuringen bij nieuwe commits, opgeloste reviewgesprekken en geen beheerder-bypass. Automatische functionele checks zijn daarmee nog niet ingericht.

## AI-ondersteuning

We gebruiken AI voor uitleg, voorstellen, foutanalyse en ondersteuning bij documentatie. Sam, Lars en Senne voeren het project uit en sturen eventuele toolhandelingen aan; zij beslissen, controleren, testen en verdedigen hun eigen werk. Zie de [werkwijze en transparantieafspraken](docs/08-ai-gebruik.md).

## Oplevering

- Open de [publieke PreviewSpace-homepage](https://previewspace-salase.duckdns.org/) voor de demo en het teamportaal.
- Bekijk het [testbewijs](docs/05-validatieplan.md#eindvalidatie-op-basis-van-0c7ef05) en de [overdracht](docs/06-voortgang-en-overdracht.md) voor de uitgevoerde proeven en beperkingen.
- Volg [issue #6](https://github.com/Salase-Digital/PreviewSpace/issues/6) voor de documentatie, PowerPoint, demorepetitie en indiening.

De backups staan lokaal op de Proxmox-host. Volledig herstel na hostverlies, volledige live heropbouw en een derde gelijktijdige preview zijn niet aangetoond.

## Later mogelijke extra’s

n8n-meldingen, beheerdashboard, vervaltijden, databases, centrale logs en meerdere repositories komen pas na een geslaagde basisversie. Het oorspronkelijke plan is bewaard in [historisch-projectplan-2026-11-29.md](docs/historisch-projectplan-2026-11-29.md).
