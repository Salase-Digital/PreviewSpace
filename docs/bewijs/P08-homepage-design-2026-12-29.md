# P08 - Homepage in de stijl van Grafana, lokale controle

**Dit is een lokale controle, geen uitvoering op de server.** De publieke bestanden van de live homepage zijn alleen gelezen. Er is geen build gestart en niets uitgerold.

| Veld | Waarde |
| --- | --- |
| Datum | 29 december 2026 |
| Uitvoering | Door Claude in een tijdelijke Linux-container, in opdracht van Senne; zie [AI-gebruik](../08-ai-gebruik.md) |
| Reviewer | Lars, nog te doen |
| Basis | main op `17c01a0`, met het Grafana-design uit [PR #45](https://github.com/Salase-Digital/PreviewSpace/pull/45) als voorbeeld |
| Geteste stylesheet | `portal.css` met SHA-256 `828a4e1b6715c3f000cea35f7927bae1ddec0183c5a9e63ccf87b4356bf98702` |
| Versies | DM Sans 4.004, Lucide 1.96.0, nginx 1.30.6 |

## Verschil tussen main en live

De live homepage is nieuwer dan main. Die versie staat in geen enkele branch of pull request.

| Bestand | Verschil op 29 december 2026 |
| --- | --- |
| `index.html` | Live heeft een kaart **Preview maken of vernieuwen** met het teampaneel. Zoeken staat in een tweede kaart, die dicht begint. De introductie is anders en de voorbeeldapp opent in een nieuw tabblad. |
| `portal.css` | Live heeft zeven regels meer, voor die twee kaarten. |
| `portal.js` | Live vraagt de status op bij het aparte previewdomein en laadt het teampaneel pas bij het openen. |
| `nginx.conf` | De Content Security Policy van live laat ook het previewdomein en het teamdomein toe. |
| `salase-icon.svg` | Gelijk. |

De nieuwe stylesheet werkt op beide versies. De screenshots tonen de live versie van `index.html` en `portal.js`, met een lokaal teampaneel uit `infra/preview-trigger` en nagebootste antwoorden.

## Schermen

![Homepage](P08-homepage-design-2026-12-29-laptop.png)

![Beide kaarten open, met het teampaneel na een geslaagde build](P08-homepage-design-2026-12-29-secties-open.png)

![Zoekresultaat](P08-homepage-design-2026-12-29-zoekresultaat.png)

![Homepage, zoekresultaat en teampaneel op gsm-formaat](P08-homepage-design-2026-12-29-mobiel.png)

## Wat er visueel verandert

- **Overal:** DM Sans, dezelfde nachtblauwe achtergrond met gloed en fijn raster als in Grafana, en het originele logo groot boven de naam.
- **Kaarten:** dezelfde vulling, rand en pictogramtegels als de serverkaarten, met iets rondere hoeken. De voorbeeldapp heeft nu ook een kaart.
- **Knoppen:** de hoofdactie is cyaan, de andere knoppen zijn rustig.
- **Status:** een gekleurd label met een stip. Groen is online, oranje is onbekend, rood is ongeldige invoer, cyaan is bezig en grijs is geen actieve preview. De tekst zelf blijft gelijk.
- **Teampaneel:** alleen het kader eromheen. De pagina erin draait op een ander domein en houdt haar eigen stijl.
- **Beweging:** kaarten verschijnen kort na elkaar en schuiven open. Wie in het besturingssysteem minder beweging kiest, ziet geen animaties.

## Controles

| Controle | Resultaat |
| --- | --- |
| Werking op de live bestanden en op die van main, telkens met de oude en de nieuwe stylesheet: zoeken, foutmeldingen, kopiëren, openen, `/demo/`, login en build in het teampaneel, tabvolgorde en wat een schermlezer krijgt | 50 van 50 waarnemingen gelijk |
| [Browserproef](../../infra/runtime/portal/trial/browser-trial.js) van deze repository, met `font-src 'self'` in `nginx.conf` | 52 van 52 geslaagd |
| Dezelfde browserproef zonder die regel | 49 van 52; de drie fouten melden het geblokkeerde lettertype |
| [Routeproef](../../infra/runtime/portal/trial/portal-trial.sh) van deze repository | 32 van 36; de vier fouten vragen `/static/style.css` op, een pad dat de app sinds versie 3.0 niet meer heeft |
| Tien schermgroottes van 320 tot 1920 pixels breed, voor live, main en main zonder DM Sans | geen horizontale schuifbalk, geen afgesneden tekst |
| Contrast, gemeten in negen schermen | tekst minstens 6,2 : 1, rand van een invoerveld 3,6 : 1, focusring 10,4 : 1 |
| Toetsenbord | focus overal zichtbaar, kaarten openen en sluiten met Enter en spatie |
| `prefers-reduced-motion` en hoog contrast | geen animaties, alle knoppen leesbaar |
| Firefox 162, op laptop- en gsm-breedte | zelfde beeld als in Chromium |
| `index.html`, `portal.js`, `nginx.conf`, Compose en routes | gelijk aan main |

**Niet gecontroleerd:** het echte teampaneel met de echte login, Safari en een echte telefoon.

## Nodig vóór een uitrol

1. **Live eerst naar main.** Anders neemt deze wijziging bij een uitrol de oudere homepage mee en verdwijnt de kaart met het teampaneel.
2. **Eén regel in `nginx.conf`.** De Content Security Policy heeft geen `font-src`, ook live niet. De browser blokkeert DM Sans daardoor en toont het systeemlettertype. Voeg `font-src 'self';` toe. Dat is geen opmaak en zit dus niet in deze wijziging.
3. **Lettertypes in `infra/runtime`.** `infra/runtime/.gitattributes` behandelt elk bestand als tekst. Git haalt dan bytes uit een lettertype. `infra/runtime/portal/.gitattributes` voorkomt dat voor `.woff2`.
