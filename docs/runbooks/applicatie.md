# PreviewSpace-applicatie

Deze kleine Flask-app toont welke versie draait en heeft een
healthcheck op `/health`.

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