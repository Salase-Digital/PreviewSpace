# PreviewSpace-applicatie

Deze Flask-app is de demo voor de presentatie: een website in een
3D-heelal. Ze toont welke versie draait en heeft een healthcheck op
`/health`. Er is geen database en er zijn geen extra Python-pakketten nodig.

## Wat de app doet

- **Launch:** iedereen die de pagina opent, vult samen dezelfde tank. Is die
  vol, dan vertrekt de raket op alle schermen tegelijk. Reacties (emoji's)
  verschijnen ook bij iedereen.
- **Vast uiterlijk:** planeet, thema en raketkleur zijn vaste instellingen.
  Een andere commit toont dus dezelfde scène, tot iemand een instelling
  wijzigt. Alleen de commit en het build-id veranderen vanzelf.
- **Arcade:** Bug Blaster (golven, upgrades, eindbazen) en Warp Runner (3D).
  Elke preview heeft een eigen scorebord.
- **Quiz:** zes vragen over PreviewSpace, op alle schermen tegelijk. Iedereen
  kan een quiz starten. De vragen staan in `app/quiz.py`.
- **Pipeline:** een simulatie van wat er met een commit gebeurt. Dit is geen
  live weergave van Jenkins.
- **Hangar:** badges verdienen en daarmee verf en vlammen vrijspelen. Dit
  staat alleen in de browser van de bezoeker.
- **Big screen:** weergave voor de projector, met een QR-code naar de
  preview die open staat. De weergave volgt de quiz vanzelf.

De 3D-wereld draait in de browser van de bezoeker; de server verstuurt alleen
bestanden en kleine JSON-antwoorden. Een pagina is gecomprimeerd ongeveer
290 KB. Zwakke toestellen krijgen automatisch een eenvoudiger beeld. Zonder
WebGL werkt de site ook, maar zonder 3D en zonder Warp Runner.

Bemanning, brandstof, quiz en scores staan in het geheugen van één proces.
Elke preview heeft dus een eigen stand en na een nieuwe uitrol begint alles
opnieuw. Start daarom maar één Waitress-proces per container. Namen worden
gegenereerd: bezoekers kunnen geen eigen tekst op het scherm zetten.

## Demo: een commit past de draaiende preview aan

1. Open de preview van de pull request en laat ze open staan, bij voorkeur
   met **Big screen**.
2. Open op GitHub de branch van die pull request en pas één regel aan met het
   potlood:
   - raketkleur, van blauw naar groen: `--rocket: #2fd36b;` bovenaan in
     `app/static/style.css`. Alleen de neus en de vinnen veranderen;
   - alle kleuren samen: bovenaan in `app/static/style.css`, bijvoorbeeld
     `--accent: #ffb020;` en `--accent2: #ff5a36;`;
   - titel: `Fuel the rocket together` in `app/templates/index.html`;
   - versie: `Version 3.0` onderaan in datzelfde bestand.
3. Commit op dezelfde branch en laat de preview opnieuw uitrollen.
4. De open pagina merkt de nieuwe versie zelf op, herlaadt en toont de oude
   en de nieuwe versie. De rest van de
   scène blijft gelijk.

Wie in de hangar een andere verf koos, ziet de raketkleur niet veranderen in
die browser. Kies daar eerst **Classic**, of gebruik een nieuw venster.

De planeet staat als `PLANET` in `app/app.py`.

Het build-id naast de versie wordt berekend uit de bestanden in `app/`. Het
verandert dus bij elke wijziging aan de app, ook als niemand het
versienummer verhoogt.

Om een geblokkeerde pipeline te tonen, typ je een ongeldige kleur, zoals
`--accent: #zzz;`. Dan faalt pytest.

Stap 3 hangt af van de uitrol per pull request in Jenkins (P09). Zolang die
niet automatisch start, moet iemand de Jenkins-job met de hand starten.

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