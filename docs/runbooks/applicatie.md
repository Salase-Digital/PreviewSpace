# PreviewSpace-applicatie

Deze Flask-app is de demo voor de presentatie. Ze toont welke versie draait
en heeft een healthcheck op `/health`. Er is geen database en er zijn geen
extra Python-pakketten nodig.

## Wat de app doet

- **Raket lanceren:** iedereen die de pagina opent, vult samen dezelfde
  tank. Is de tank vol, dan vertrekt de raket op alle schermen tegelijk.
- **Planeet per commit:** naam, soort en kleur volgen uit `APP_VERSION`.
  Een andere commit geeft een andere planeet.
- **Bug Blaster:** een minigame met een scorebord per preview.
- **Big screen:** weergave voor de projector, met een QR-code naar de
  preview die open staat.
- **Versie onderaan:** `Version 2.0, build <id>`. Het build-id wordt berekend
  uit de bestanden in `app/` en verandert dus vanzelf bij elke wijziging aan
  de app. `RELEASE` in `app/build.py` verhoog je met de hand.
- **Live updates:** een open pagina meldt een nieuwe versie en herlaadt. Is
  de preview opgeruimd (HTTP 404), dan meldt de pagina dat ook.

Bemanning, brandstof en scores staan in het geheugen van één proces. Elke
preview heeft dus een eigen stand en na een nieuwe uitrol begint alles
opnieuw. Start daarom maar één Waitress-proces per container. Namen worden
gegenereerd: bezoekers kunnen geen eigen tekst op het scherm zetten.

## Een zichtbare wijziging voor de demo

Pas in `app/mission.py` één regel aan, bijvoorbeeld `THEME = "solar"` of
`HEADLINE`. De mogelijke thema's staan in hetzelfde bestand. Een onbekend
thema laat pytest falen; daarmee toon je dat de pipeline een fout tegenhoudt.

## Afspraken waar het platform op steunt

- `/health` geeft HTTP 200 met `{"status":"ok"}`.
- De startpagina bevat `<strong>APP_VERSION</strong>`; `preview.py` zoekt
  daarnaar bij de controle na een uitrol.
- De pagina gebruikt alleen relatieve URL's, omdat een preview onder
  `/pr-<nummer>/` draait en Traefik dat voorvoegsel verwijdert.

De tests bewaken deze drie punten.

## Vereisten

- Python 3.12 met pip
- Een terminal in de hoofdmap van PreviewSpace

## Installatie op Windows met PowerShell

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r app/requirements.txt -r tests/requirements.txt
```

## Tests uitvoeren

```powershell
.\.venv\Scripts\python.exe -m pytest -q
```

## Lokaal ontwikkelen

```powershell
.\.venv\Scripts\python.exe -m flask --app app.app:app run
```

Open `http://127.0.0.1:5000/` voor de website en
`http://127.0.0.1:5000/health` voor de healthcheck.
Stop de server met Ctrl+C.

## Waitress lokaal testen

```powershell
.\.venv\Scripts\python.exe -m waitress --listen=127.0.0.1:8080 app.app:app
```

Open `http://127.0.0.1:8080/` voor de website en
`http://127.0.0.1:8080/health` voor de healthcheck.
Stop de server met Ctrl+C.

## Versie instellen

Zet in dezelfde PowerShell-terminal vóór het starten:

```powershell
$env:APP_VERSION = "test-versie-123"
```

Zonder deze instelling toont de website `lokaal`. Verwijder de
tijdelijke instelling nadat je de server hebt gestopt:

```powershell
Remove-Item Env:APP_VERSION
```

De definitieve afspraken over de versie, poort en deployment worden
nog met het team bevestigd.