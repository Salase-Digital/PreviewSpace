# PreviewSpace-containers

Deze handleiding beschrijft de lokale Docker-proef met twee previews van de
PreviewSpace-app. De opdrachten hieronder zijn bedoeld voor Windows PowerShell
en worden uitgevoerd vanuit de hoofdmap van de repository.

## Vereisten

- Docker Desktop is gestart.
- Docker en Docker Compose zijn beschikbaar in de terminal.
- De repository bevat het Dockerfile, .dockerignore en compose.yaml.

Controleer Docker en Compose:

```powershell
docker version
docker compose version
```

## Image bouwen

Bouw het lokale image:

```powershell
docker build -t previewspace-p06:local .
```

De punt aan het einde verwijst naar de huidige map als buildcontext.

## Twee previews starten

Stel de waarden voor de eerste preview in en start deze:

```powershell
$env:APP_VERSION = "preview-1"
$env:PREVIEW_PORT = "8081"
docker compose -p p06-preview1 up -d
```

Stel vervolgens de waarden voor de tweede preview in en start deze:

```powershell
$env:APP_VERSION = "preview-2"
$env:PREVIEW_PORT = "8082"
docker compose -p p06-preview2 up -d
```

Beide previews gebruiken hetzelfde image, maar hebben een eigen Compose-project,
container, netwerk, poort en ingestelde versienaam.

## De previews controleren

Open de pagina's in een browser:

- Preview 1: http://127.0.0.1:8081/
- Preview 2: http://127.0.0.1:8082/

De pagina's tonen respectievelijk `preview-1` en `preview-2`.

Controleer ook de healthchecks:

- Preview 1: http://127.0.0.1:8081/health
- Preview 2: http://127.0.0.1:8082/health

Beide geven `{"status":"ok"}` terug als de app correct antwoordt.

Bekijk de draaiende containers en hun actuele verbruik:

```powershell
docker ps
docker stats --no-stream p06-preview1-app-1 p06-preview2-app-1
```

De huidige voorlopige instellingen per container zijn 128 MiB geheugen,
een halve CPU en maximaal drie logbestanden van 10 MB. Docker bevestigde
deze limieten voor beide containers op de runtime-VM. De meting van het
CPU- en geheugengebruik met beide previews actief staat nog open.

## Een preview stoppen en opruimen

Ruim alleen de eerste preview op:

```powershell
docker compose -p p06-preview1 down
```

Controleer daarna dat preview 2 nog bereikbaar is. Om ook de tweede
preview op te ruimen:

```powershell
docker compose -p p06-preview2 down
```

Deze opdrachten verwijderen de containers en netwerken van de genoemde
Compose-projecten. Het image blijft bestaan.

## Na een wijziging bijwerken

Bouw na een wijziging aan de app of het Dockerfile het image opnieuw:

```powershell
docker build -t previewspace-p06:local .
```

Start daarna elke gewenste preview opnieuw met de bijbehorende
`APP_VERSION`, `PREVIEW_PORT` en Compose-projectnaam uit de stappen hierboven.
Controleer vervolgens de pagina en healthcheck opnieuw.

## Fouten onderzoeken

- Start Docker Desktop als de Docker-server niet bereikbaar is.
- Controleer met `docker ps -a` of een container bestaat en wat zijn status is.
- Bekijk de logs van een preview met:

  ```powershell
  docker logs p06-preview1-app-1
  ```

- Als een poort al in gebruik is, kies dan een andere vrije lokale poort via
  `PREVIEW_PORT` en start het betreffende Compose-project opnieuw.
- Gebruik voor elk gelijktijdig project een eigen projectnaam en poort.

## Runtimeproef op ps-runtime01

De proef op commit `ca9c03e` is geslaagd. `preview-1` draaide op poort
`8081` en `preview-2` op `8082`. Beide healthchecks gaven HTTP 200 met
`{"status":"ok"}`. Compose maakte voor elk project een apart standaardnetwerk.

Na het opruimen van preview 1 kwam poort `8081` vrij en bleef preview 2
antwoorden met HTTP 200 en `{"status":"ok"}`. Bij aanvang draaiden er geen
andere containers. De proef toont isolatie tussen de twee previews.
Na de finale opruiming waren beide poorten vrij en waren er geen actieve
Compose-projecten of draaiende containers.

Nog open:

- De instelbare netwerkkeuze met Lars afstemmen.
- Het CPU- en geheugengebruik op de VM meten met beide previews actief.
- De opruimproef met een gedeelde dienst uitvoeren.
