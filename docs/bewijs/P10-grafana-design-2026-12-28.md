# P10 - Grafana-design met DM Sans, lokale controle

**Dit is een lokale controle met verzonnen metingen, geen uitvoering op de VM's.** Er was geen toegang tot `ps-test01` of `ps-monitor01`, en er is niets uitgerold.

| Veld | Waarde |
| --- | --- |
| Datum | 28 december 2026 |
| Uitvoering | Door Claude in een tijdelijke Linux-container, in opdracht van Senne; zie [AI-gebruik](../08-ai-gebruik.md) |
| Reviewer | Lars, nog te doen voor deze versie |
| Basis | main op `d257515`, met de monitoringbasis uit [PR #41](https://github.com/Salase-Digital/PreviewSpace/pull/41) |
| Versies | Grafana 13.4.0 met eigen branding, Prometheus v3.17.0, DM Sans 4.004, Lucide 1.96.0 |
| Metingen | Drie uur verzonnen geschiedenis en nagebootste exporters voor vier VM's en vier previews |

Lars en Senne vonden een eerste versie te veel op standaard-Grafana lijken. Dit document beschrijft de tweede versie.

## Schermen

De voorbeelddata toont bewust elke status: Test valt uit, CI is niet ingesteld, PR 38 is onbereikbaar en PR 39 is opgeruimd. Monitoring gebruikt meer dan 70% RAM en is daarom oranje.

![Servers](P10-grafana-design-2026-12-28-servers.png)

![Server details](P10-grafana-design-2026-12-28-server-details.png)

![Overview](P10-grafana-design-2026-12-28-overview.png)

![Previews](P10-grafana-design-2026-12-28-previews.png)

![Monitoring health](P10-grafana-design-2026-12-28-monitoring-health.png)

## Wat er visueel verandert

- **Overal:** DM Sans, ook in de aslabels van de grafieken. Een nachtblauwe achtergrond met een zachte gloed, kaarten met een fijne rand, een smaller menu en één groep tabs voor de dashboards. Elke pagina krijgt een grote titel met de bestaande beschrijving van het dashboard.
- **Cijfers:** een rustig label met icoon en daaronder een groot getal. Een neutraal aantal is bijna wit. Een kaart met een oranje of rode waarde krijgt ook een gekleurde rand.
- **Servers:** elke kaart toont een icoon, de rol, de hostnaam en de status als label. Alle vijf de kaarten passen op een scherm van 1280 bij 590 pixels.
- **Server details:** de naam en het icoon van de gekozen server staan bovenaan. De meters zijn een fijne schaal, en elke meting heeft op elke VM dezelfde kleur.
- **Previews en Monitoring health:** rustigere tabellen en tijdlijn; lange adressen eindigen op puntjes in plaats van midden in een letter.
- **Loginpagina:** het logo en de naam groot in beeld, met het formulier in een kaart.

De volgorde en de breedte van de panelen zijn gelijk aan main; de hoogte is aangepast. Lijnen zijn vloeiend getekend, op dezelfde meetpunten.

Vijf zaken gaan verder dan kleur, lettertype en maat:

1. "Firing alerts" en "VM targets down" op Overview worden rood vanaf 1, met dezelfde drempel als op Monitoring health.
2. De tabel "Preview status" toont de technische kolommen `__name__` en `job` niet meer; die hadden op elke rij dezelfde waarde. Bij "Monitoring targets" heet de kolom `service` nu "Service".
3. De rij "VPN session details" opende met twee kaarten onder de tabel. De drie kaarten staan nu naast elkaar.
4. Percentages op de assen staan zonder decimaal, en de reactietijd in de tabel zonder drie nullen.
5. Een serverkaart is overal aanklikbaar, ook op de rol en het pijltje. De twee links erachter zijn dezelfde.

## Controles

| Controle | Resultaat |
| --- | --- |
| Dashboards vergeleken met main: paneel-id's en -types, queries, databronnen, eenheden, minimum en maximum, waardeteksten, links, tijdvenster, refresh en verversopties | gelijk in alle vijf dashboards |
| Doorklikken in Chromium: vijf kaarten, beide links per kaart, terug naar Servers, vier tabs, 5s en 15s in de verversknop | 26 van 26 geslaagd |
| Alle vijf VM-pagina's en de rij "VPN session details" bekeken | geslaagd |
| Breedtes 1280, 1440 en 1920 pixels bekeken in Chromium | geslaagd |
| Servers, Server details, Overview, Previews en de loginpagina bekeken in Firefox 162 | geslaagd, zelfde beeld als in Chromium |
| Kleur van de meters net onder en net boven 70, 85 en 90% | wisselt op de drempel |
| Tijdkiezer, serverkeuze, kaartmenu, tooltips en toetsenbordfocus bekeken | geslaagd |
| Geladen lettertypes in de browser | alleen DM Sans |
| Contrast van alle tekst op zes schermen en de loginpagina | minstens 5,5 : 1 |
| Gewone Compose-stack zonder voorbeelddata: build, start en [T14-proef](T14-lokale-proef-2026-12-15.md) | geslaagd; T14-proef 10 van 10 |
| Servers en Server details met de nieuwe dashboards op het Grafana-image van main | werken, zonder de nieuwe stijl |
| `python -m unittest discover -s monitoring/tests` | 3 geslaagd |

**Niet gecontroleerd:** de live Grafana, echte metingen van de VM's en Safari.
