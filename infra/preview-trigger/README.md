# Afgeschermde startactie voor PR-previews

## Live inrichting op 28 december 2026

Op `ps-ci01` draait de teamapp als `previewspace-team.service`, achter de bestaande Nginx-login en de publieke teamroute. De Python-code en stylesheet zijn byte voor byte vergeleken met de pilot uit PR #38. De live toevoeging **Kopieer link** is opgenomen in deze branch. De onderstaande Compose-inrichting dient als lokale of aparte testomgeving voor deze versie.

Teamleden kunnen op deze pagina een PR-nummer aan één Jenkins-job doorgeven en de voortgang volgen. **Online** met de link verschijnt pas als de eigen build geslaagd is en de preview de commit van die build toont. De openbare homepage werkt zonder deze service.

## Keuzes

- De service heeft een eigen, intern adres en is niet gekoppeld aan de publieke homepage. PR-previews delen hun origin met die homepage. Code uit een PR zou daar met de login van een teamlid builds kunnen starten.
- De browser spreekt alleen met deze service. Het Jenkins-token blijft op de server.
- Elk teamlid heeft een eigen gegenereerd wachtwoord. Alleen de hash staat op de server. Het log toont wie welke PR startte.
- `ALLOWED_PRS` is verplicht: losse nummers, of `open`. Met `open` controleert de service bij GitHub dat de PR openstaat, naar main gaat en van een branch in onze eigen repository komt. Zo werkt ook een PR die pas tijdens de presentatie gemaakt wordt. Jenkins blijft zelf repository, branch, open PR en actuele head controleren.
- Per PR loopt er vanuit deze pagina één aanvraag tegelijk.
- De verbinding is HTTP. Gebruik ze alleen via VPN of het interne netwerk en stuur de poort nooit door in de modem.

## Af te spreken met Lars

| Onderwerp | Voorstel |
| --- | --- |
| Plaats | `ps-ci01`, dicht bij Jenkins en niet tussen de PR-containers |
| Jenkins-account | Eigen gebruiker `preview-trigger` met alleen Read en Build op de previewjob |
| Jobparameter | `PR_NUMBER` |
| Beschrijving van de build | Precies `PR <nummer> <volledige commit>` na een geslaagde uitrol |
| Toegestane PR's | `open` voor de presentatie, met dezelfde ruimere controle in de Jenkins-job |

De pipelinejob staat niet in deze repository. Voeg na de geslaagde uitrolstap deze regel toe, met de variabele die in de job de geteste PR-commit bevat:

```groovy
currentBuild.description = "PR ${params.PR_NUMBER} ${testedCommit}"
```

Zonder die beschrijving meldt de pagina **Status onbekend**.

## Uitrollen

Voer dit uit op de gekozen VM, in deze map van een checkout op de afgesproken commit.

```bash
cp .env.example .env          # vul de afgesproken waarden in
docker compose build
mkdir -m 700 secrets
docker run --rm previewspace-trigger:local python trigger.py new-user senne
```

Geef het getoonde wachtwoord persoonlijk door. Zet de regel met de hash in `secrets/users`, één regel per teamlid, en het API-token van `preview-trigger` in `secrets/jenkins_token`. Noteer de vervaldatum van het token. Start daarna de service:

```bash
sudo chown 10001 secrets/users secrets/jenkins_token
sudo chmod 400 secrets/users secrets/jenkins_token
sudo docker compose config --quiet
sudo docker compose up -d --wait
```

Controleer:

1. Zonder login geeft de pagina HTTP 401.
2. Vanaf een netwerk buiten de VPN is de poort onbereikbaar.
3. Een niet-toegestaan nummer start geen build.
4. Een toegestane PR doorloopt **In wachtrij**, **Bezig** en **Online**, en de link toont de juiste commit.
5. Een mislukte build geeft **Mislukt** en de eerdere preview blijft werken.

## Terugzetten

```bash
sudo docker compose down
```

Trek daarna het Jenkins-token in als de service niet terugkomt. Homepage, previews en Jenkins blijven werken. Lars vult het PR-nummer dan opnieuw in Jenkins in.

## Beperkingen

- Aanvragen staan in het geheugen. Na een herstart volgt de pagina een lopende build niet meer; de build zelf loopt door.
- Jenkins bewaart een wachtrij-item maar enkele minuten nadat de build start. Wie de pagina in die tijd sluit, ziet **Status onbekend**.
- Na 45 minuten stopt de pagina met volgen.

## Lokaal testen

`pytest -q` in de hoofdmap test de regels. De volledige proef start een echte Jenkins in Docker met een nagebootste uitrol:

```bash
infra/preview-trigger/trial/trigger-trial.sh
```

Nodig: Docker, OpenSSL en Playwright met Chromium.
