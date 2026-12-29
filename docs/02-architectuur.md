# Architectuur en verbindingen

**Ontwerp- en planningscontext.** Zie [Actuele projectstand en bewijs](13-actuele-projectstand.md) voor de opstelling en keuzes die inmiddels zijn gerealiseerd.

## Vast ontwerpprincipe

Proxmox beheert Ubuntu Server LTS-VM’s. Docker draait binnen geschikte Ubuntu-VM’s. Een preview is een Compose-project per pull request, niet automatisch een nieuwe Proxmox-VM. Terraform beheert blijvende VM-infrastructuur; Ansible configureert Ubuntu en services. Jenkins verwerkt codewijzigingen en lifecycle. GitHub/GHCR blijven externe diensten; er wordt geen AWS/Azure-hosting gebruikt.

```mermaid
flowchart LR
  Dev["Sam / Lars / Senne"] -->|code en PR| GitHub["GitHub repository"]
  GitHub <-->|webhook of periodieke controle: nog kiezen| Jenkins["Jenkins controller"]
  Jenkins --> Agent["Afzonderlijke buildagent-context"]
  Agent -->|pytest en image-build| GHCR["GHCR: image per commit"]
  Agent -->|gerichte deployment| Runtime["Ubuntu: Docker previews"]
  GHCR -->|image ophalen| Runtime
  Dev --> VPN["OpenVPN"] --> Proxy["Traefik"] --> Runtime
  Monitor["Prometheus + Grafana"] -->|metingen| Runtime
  Terraform["Terraform"] --> PVE["Proxmox: blijvende VM’s"]
  Ansible["Ansible"] -->|configuratie| Jenkins
  Ansible --> Runtime
  PVE --> Backups["Lokale backups op dezelfde Lenovo-SSD"]
```

De agentpijl stelt een functie voor, niet een al toegewezen VM. Jenkins-controller, agent, runtime, VPN en monitoring zijn logische rollen. Het definitieve aantal VM’s en de plaatsing worden pas na capaciteitsmeting gekozen.

## Twee afzonderlijke verbindingen

1. Groepsleden buiten huis -> OpenVPN -> interne diensten. Vereist routerbereikbaarheid en individuele clienttoegang.
2. GitHub -> wijzigingsdetectie -> Jenkins. Een thuis-VPN maakt GitHub niet automatisch een VPN-client. Kies een bereikbaar beperkt webhookendpoint of periodieke scanning/reconciliatie. PR-sluiting apart verwerken.

Beheer intern via VPN. Of previews ook publiek worden gemaakt, is nog open. HTTPS en DNS moeten passen bij die keuze. Geen ongevraagde publieke beheerpoorten.

## Resourceplanning

Bekende chatgegevens Lenovo: 16 GB RAM, 512 GB SSD, Ryzen 7 5700U. Meet huidige capaciteit opnieuw. Reserveer ruimte voor host, builds, images, metrics, twee backupgeneraties en herstelproef. Circa 150 GB backupopslag is een raming; geen reeds ingerichte partitie.

Begin met beperkte gelijktijdigheid en meet CPU/RAM. Eén controller met een afzonderlijke buildcontext voorkomt builds in JENKINS_HOME, maar een extra VM biedt meer scheiding dan alleen een andere gebruiker. Kies bewust en documenteer de beperking.

## Geheimen en beveiligingsgrenzen

- Jenkins Credentials: GHCR-publicatie, gerichte deployment, GitHub-feedback en eventueel vault-unlock, elk met zo beperkt mogelijke toegang.
- Ansible Vault: gevoelige configuratie, met het wachtwoord apart. Geen plaintext voorbeeldsecrets.
- Terraform-state kan gevoelige waarden bevatten: niet in Git en herstel/locking regelen.
- Docker-API-toegang kan grote hostrechten geven. Traefik alleen benodigde toegang; containers niet standaard publiceren.
- Onbeheerde forks mogen geen privileged jobs of secrets gebruiken. Alleen eigen vertrouwde code in de basis.

## Levenscycluscontract

Identiteit: repository + numeriek PR-id. Versie: commit-SHA en image-tag/digest. Resources: projectgebonden labels/namen. Update vervangt dezelfde preview; cleanup verwijdert uitsluitend die preview. Eén feedbackbericht per PR bijwerken. Oudere builds mogen nieuwere commits niet overschrijven. Afgesloten PR’s mogen geen nieuwe preview krijgen door een nog lopende build.

Bij een falende update: rapporteer fout; meld eerlijk of een vorige versie nog draait. Een healthcheck vóór publicatie van succes is onderdeel van het ontwerp. Verwijderde targets verdwijnen ook uit monitoring.

## Visuele PR-levenscyclus

Dit schema beschrijft het gewenste gedrag. Het bevestigt geen reeds werkende pipeline. Het triggertransport wordt in P07/P09 gekozen.

```mermaid
sequenceDiagram
  participant Team as Groepslid
  participant Git as GitHub
  participant CI as Jenkins
  participant Reg as GHCR
  participant Run as Docker en Traefik
  participant Mon as Prometheus
  Team->>Git: Open of update pull request
  Git-->>CI: Event of periodieke detectie
  CI->>CI: Controleer vertrouwde bron en actuele PR-status
  CI->>CI: pytest en image-build
  alt Controle of build mislukt
    CI-->>Git: Meld fout; geen nieuwe deployment
  else Build geslaagd
    CI->>Reg: Publiceer image per commit
    CI->>CI: Controleer nieuwste commit, limiet en PR-status
    CI->>Run: Maak of update uitsluitend deze preview
    Run-->>CI: HTTP-health en versie
    CI-->>Git: Werk status en preview-URL bij
    Mon->>Run: Controleer bereikbaarheid en resources
  end
  Team->>Git: Sluit of merge pull request
  Git-->>CI: Event of reconciliatie
  CI->>CI: Voorkom opnieuw deployen door oudere runs
  CI->>Run: Verwijder eigen preview en route
  CI->>Mon: Verwijder bijbehorend target
  CI-->>Git: Markeer preview als opgeruimd
```

Geen succesmelding vóór geslaagde HTTP-controle. Bij een falende update benoemt de status of een oudere versie nog draait. Een gesloten PR krijgt geen nieuwe preview door een vertraagde build.
