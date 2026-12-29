# Homepage met previewzoeker

De homepage op `https://previewspace-salase.duckdns.org/` zoekt een preview op PR-nummer. Ze vraagt in de browser `/pr-<nummer>/health` op en toont bij een gezond antwoord de link. **Online** zegt alleen dat de preview op dat moment antwoordt. Of de PR nog openstaat en of de nieuwste commit draait, is daar niet uit af te leiden.

| Onderdeel | Waarde |
| --- | --- |
| Compose-project | `previewspace-portal` |
| Map op `ps-runtime01` | `/home/ubuntu/previewspace-portal` |
| Netwerk | `previewspace-preview-internal`, bestaand |
| Interne alias en poort | `previewspace-portal:8080`, geen hostpoort |
| Routebestand | `infra/runtime/traefik/routes/portal.yml` |

## Routes

| Pad | Service |
| --- | --- |
| `/` (exact) en `/portal-assets/` | Homepage |
| `/demo/` | Bestaande Flask-app, zonder het voorvoegsel `/demo` |
| `/demo` | Tijdelijke redirect naar `/demo/` |
| `/health`, `/static/` en de rest | Bestaande Flask-app via `preview.yml` |
| `/pr-<nummer>/` | Preview via `app/preview.py` |

`portal.yml` gebruikt de service `preview` uit `preview.yml`. De nieuwe routers hebben prioriteit 100. De route in `preview.yml` heeft de standaardprioriteit 39, de lengte van de regel.

De previews delen hun origin met de homepage. Code uit een PR kan dus verzoeken doen naar alles onder dit domein. Een Jenkins-startactie hoort daarom op een apart, afgeschermd adres.

## Vormgeving

De homepage volgt de stijl van Grafana uit `monitoring/grafana/branding/`: DM Sans, de nachtblauwe achtergrond, de kaarten, de knoppen en de statuskleuren. De opmaak staat in `html/portal-assets/portal.css`. Het lettertype en de pictogrammen staan ernaast, met hun licenties. Verander je kleuren of kaarten in Grafana, pas ze dan ook hier aan.

DM Sans laadt pas als de Content Security Policy in `nginx.conf` ook `font-src 'self'` bevat. Zonder die regel gebruikt de browser het systeemlettertype.

## Uitrollen

Lars voert dit uit op `ps-runtime01`, na afstemming met Senne. Vul in `REPO` de checkout op de VM in en in `COMMIT` de gemergede commit. De bestanden in de checkout veranderen niet. Voer alle stappen uit in dezelfde Bash-sessie.

### 1. Beginsituatie vastleggen

```bash
REPO=/pad/naar/PreviewSpace
COMMIT=volledige-commit-sha
TRAEFIK=/home/ubuntu/previewspace-traefik-https
PORTAL=/home/ubuntu/previewspace-portal
URL=https://previewspace-salase.duckdns.org
RESOLVE=previewspace-salase.duckdns.org:443:192.168.0.12
BACKUP=/home/ubuntu/previewspace-backup-$(date +%Y%m%d-%H%M%S)

mkdir -m 700 "$BACKUP"
cp -a "$TRAEFIK/routes" "$BACKUP/routes"
cp -a "$TRAEFIK"/compose*.yaml "$BACKUP/"
if [ -d "$PORTAL" ]; then cp -a "$PORTAL" "$BACKUP/portal"; fi
curl -fsS --resolve "$RESOLVE" "$URL/" | grep -o '<strong>[^<]*</strong>' | tee "$BACKUP/app-version.txt"

cat "$TRAEFIK/routes/preview.yml"
sudo docker network inspect previewspace-preview-internal --format '{{range .Containers}}{{.Name}} {{end}}'
```

Ga alleen verder als de huidige versie verschijnt, `preview.yml` de service `preview` bevat met `http://previewspace-ghcr-preview-app-1:8080`, en die app en Traefik allebei op het netwerk zitten. Bestaat `routes/portal.yml` al, bekijk dan eerst waar dat vandaan komt.

### 2. Homepage starten

```bash
STAGE=$(mktemp -d)
git -C "$REPO" fetch origin main
git -C "$REPO" archive "$COMMIT" infra/runtime/portal infra/runtime/traefik/routes/portal.yml | tar -x -C "$STAGE"
mkdir -p "$PORTAL"
cp -r "$STAGE/infra/runtime/portal/." "$PORTAL/"
chmod -R a+rX "$PORTAL"

cd "$PORTAL"
sudo docker compose -p previewspace-portal -f compose.yaml config --quiet
sudo docker compose -p previewspace-portal -f compose.yaml up -d --force-recreate --wait
sudo docker run --rm --network previewspace-preview-internal --entrypoint wget \
  "$(sudo docker compose -p previewspace-portal -f compose.yaml config --images)" \
  -qO- http://previewspace-portal:8080/ | grep 'id="pr-number"'
```

De laatste opdracht moet het invoerveld tonen. De publieke site is nog niet veranderd.

### 3. Route activeren

```bash
install -m 644 "$STAGE/infra/runtime/traefik/routes/portal.yml" "$TRAEFIK/routes/.portal.new"
mv -f "$TRAEFIK/routes/.portal.new" "$TRAEFIK/routes/portal.yml"
```

Traefik leest het bestand vanzelf in. Een herstart is niet nodig.

### 4. Controleren

```bash
sleep 5
curl -fsS --resolve "$RESOLVE" "$URL/" | grep 'id="pr-number"'
curl -fsS --resolve "$RESOLVE" "$URL/demo/" | grep -oF -f "$BACKUP/app-version.txt"
curl -fsS --resolve "$RESOLVE" "$URL/health"
curl -fsS --resolve "$RESOLVE" "$URL/demo/health"
curl -sS --resolve "$RESOLVE" -o /dev/null -w '%{http_code}\n' "$URL/static/style.css"
curl -sS --resolve "$RESOLVE" -o /dev/null -w '%{http_code}\n' "$URL/pr-999998/health"
sudo docker logs --since 5m previewspace-traefik-traefik-1
```

Verwacht: het invoerveld, dezelfde versie als in stap 1, twee keer status `ok`, `200` en `404`. In het Traefik-log staan geen fouten over `portal`, `demo` of `demo-slash`. Controleer daarna in een browser, op laptop en via 5G op gsm, de demo met stijl en een actieve testpreview: zoeken, openen, kopiëren en de getoonde commit.

## Promotie en cleanup na een merge

Promotie en cleanup zijn twee aparte stappen, los van de uitrol van de homepage. Hieronder staan ze als handmatige opdrachten. De pipeline in `infra/jenkins/`, uit een aparte PR, voert ze na een merge vanzelf uit, zodra Lars die instelt.

### Promotie van main naar `/demo/`

Wacht tot Jenkins de gemergede main-commit heeft getest, gebouwd en naar GHCR gepubliceerd. Gebruik het image van main, niet dat van de PR.

```bash
APP=/home/ubuntu/previewspace-ghcr-preview
COMMIT=volledige-main-commit
IMAGE=ghcr.io/salase-digital/previewspace@sha256:digest-van-het-main-image
URL=https://previewspace-salase.duckdns.org
RESOLVE=previewspace-salase.duckdns.org:443:192.168.0.12

cd "$APP"
sudo docker pull "$IMAGE"
test "$(sudo docker image inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$IMAGE")" = "$COMMIT" && echo "image ok"
```

Ga alleen verder bij `image ok`. De vorige digest blijft bewaard in `.env.previous`.

```bash
cp -p .env .env.previous
sed -i -e "s|^PREVIEW_IMAGE=.*|PREVIEW_IMAGE=$IMAGE|" -e "s|^APP_VERSION=.*|APP_VERSION=$COMMIT|" .env
sudo docker compose -p previewspace-ghcr-preview -f compose.yaml -f compose.isolation.yaml up -d
sleep 5
curl -fsS --resolve "$RESOLVE" "$URL/demo/" | grep -oF "<strong>$COMMIT</strong>"
curl -fsS --resolve "$RESOLVE" "$URL/demo/health"
```

Terug naar de vorige versie:

```bash
cd /home/ubuntu/previewspace-ghcr-preview
cp -p .env.previous .env
sudo docker compose -p previewspace-ghcr-preview -f compose.yaml -f compose.isolation.yaml up -d
```

De container wordt vervangen. `/demo/` is daardoor enkele seconden onbereikbaar en gegevens in het geheugen, zoals scores, verdwijnen.

### Cleanup van de PR-preview

Doe dit pas nadat `/demo/` de nieuwe versie toont. Voer het uit in de checkout op `ps-runtime01`, als een gebruiker met Docker-rechten en met het nummer van de gemergede PR:

```bash
python3 infra/runtime/app/preview.py remove 36
```

Het script verwijdert container en route en controleert zelf dat de healthcheck HTTP 404 geeft. De homepage toont daarna **Geen actieve preview** voor dat nummer.

## Terugzetten

```bash
rm /home/ubuntu/previewspace-traefik-https/routes/portal.yml
```

De Flask-app staat dan opnieuw op `/` en `/demo/` vervalt. Controleer `/`, `/health` en een actieve PR-URL. Stop de homepage daarna alleen als dat nodig is:

```bash
cd /home/ubuntu/previewspace-portal
sudo docker compose -p previewspace-portal -f compose.yaml down
```

Het netwerk is extern en blijft bestaan.

## Lokaal testen

De teststack heeft een eigen Compose-project en eigen netwerken. Alleen `127.0.0.1:18443` staat open. Gebruik Linux of WSL met Docker, `curl` en Python 3, en voer de proef niet uit op `ps-runtime01`.

```bash
docker build -t previewspace-p06:local .
infra/runtime/portal/trial/portal-trial.sh
```

Deze proef test de routes, het verwijderen en terugplaatsen van een preview en de terugzetstap. Voor de browserproef is Playwright met Chromium nodig:

```bash
infra/runtime/portal/trial/portal-trial.sh --keep
node infra/runtime/portal/trial/browser-trial.js
docker compose -p previewspace-portal-trial down --volumes
```

Test een andere versie van de app met `APP_IMAGE=<image>` vóór `portal-trial.sh`.
