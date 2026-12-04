# Historisch projectplan - 29 november 2026

Dit is de oorspronkelijke README, bewaard vóór de definitieve toolkeuzes. Niet de actuele uitvoeringsinstructie.

---

# PreviewSpace — Projectplan

**Team:** Salase Digital  
**Groepsleden:** Sam, Lars en Senne  
**Vak:** DevOps — Thomas More  
**Status:** Conceptplan

## 1. Projectidee

Met **PreviewSpace** willen we automatisch tijdelijke preview- en testomgevingen aanmaken voor wijzigingen aan een applicatie.

Wanneer een teamlid een pull request opent op GitHub, wordt de aangepaste applicatie automatisch gecontroleerd, gebouwd en in een afzonderlijke omgeving gestart. De andere groepsleden kunnen die versie via een eigen URL bekijken en testen.

Nieuwe wijzigingen aan dezelfde pull request werken de bijbehorende omgeving bij. Wanneer de pull request wordt gesloten of samengevoegd, wordt de tijdelijke omgeving automatisch verwijderd.

Een pull request is een voorstel om wijzigingen aan de gezamenlijke code toe te voegen. Met PreviewSpace kunnen we die wijzigingen ook als werkende applicatie beoordelen.

## 2. Probleem en doelgroep

Bij samenwerking aan software moeten wijzigingen worden getest voordat ze in de hoofdversie terechtkomen. Daarvoor moet een reviewer soms zelf de juiste code downloaden, afhankelijkheden installeren en de applicatie lokaal starten.

Een gedeelde testomgeving heeft dan weer het nadeel dat verschillende wijzigingen elkaar kunnen beïnvloeden.

PreviewSpace geeft iedere ondersteunde pull request een eigen tijdelijke omgeving. Zo kunnen teamleden dezelfde versie bekijken, feedback geven en problemen ontdekken voordat de wijzigingen worden samengevoegd.

Het project richt zich op ontwikkelteams die wijzigingen eenvoudig met collega’s of andere betrokkenen willen delen. De mogelijke meerwaarde ligt in minder handmatig opzetwerk en sneller feedback verzamelen. Tijdens het project onderzoeken we deze meerwaarde aan de hand van onze eigen werkwijze.

## 3. Wat bouwen we?

We bouwen een werkende demonstratie van de volledige levenscyclus van een previewomgeving:

1. Een groepslid maakt wijzigingen in een aparte Git-branch.
2. Het groepslid opent een pull request.
3. Een automatische pipeline controleert en bouwt de applicatie.
4. Na geslaagde controles wordt een tijdelijke omgeving gestart.
5. De URL wordt bij de pull request beschikbaar gemaakt.
6. Nieuwe wijzigingen werken dezelfde previewomgeving bij.
7. Monitoring toont de beschikbaarheid en relevante meetgegevens.
8. Na het sluiten of samenvoegen wordt de omgeving opgeruimd.

We gebruiken een eenvoudige voorbeeldapplicatie om deze werking te demonstreren. De belangrijkste uitwerking zit in de infrastructuur, automatisering en samenwerking rond die applicatie.

## 4. Afbakening

Om het project haalbaar te houden, beginnen we met:

- Eén eigen GitHub-repository.
- Eén eenvoudige webapplicatie zonder noodzakelijke database.
- Eén cloudomgeving.
- Maximaal twee gelijktijdige previewomgevingen als voorlopig uitgangspunt.
- Automatische controles, builds, deployments, updates en opruiming.
- Basisbewaking van de applicatie en de infrastructuur.
- Documentatie waarmee de groepsleden de oplossing kunnen begrijpen en opnieuw opzetten.

We beperken de uitvoering tot vertrouwde code uit onze eigen repository. Ondersteuning voor willekeurige externe projecten valt buiten de eerste versie.

Een uitgebreid gebruikersportaal, klantenbeheer en ondersteuning voor meerdere cloudproviders vallen eveneens buiten de eerste projectscope.

## 5. Technische aanpak

De precieze tools worden na een eerste haalbaarheidsproef vastgelegd. Onderstaande tabel beschrijft de voorgestelde aanpak.

| Onderdeel | Voorgestelde invulling |
| --- | --- |
| Versiebeheer | Git en GitHub voor code, configuratie, documentatie en wijzigingsgeschiedenis. |
| Planning | GitHub Issues en een GitHub Projects-kanbanbord. |
| Voorbeeldapplicatie | Een kleine webapplicatie met een eenvoudige beschikbaarheidscontrole. |
| Containers | Docker om de applicatie op een reproduceerbare manier te bouwen en uit te voeren. |
| CI/CD | Een pipeline voor controles, builds, deployments en opruiming. De keuze tussen bijvoorbeeld Jenkins en GitHub Actions wordt nog bevestigd. |
| Cloud | Een cloudomgeving waarop de containers draaien. Provider en beschikbare middelen worden nog gekozen. |
| Infrastructure as Code | Voorgesteld: Terraform voor cloudinfrastructuur en Ansible waar zinvol voor serverconfiguratie. |
| Monitoring | Voorgesteld: Prometheus en Grafana voor beschikbaarheid en relevante meetgegevens. |
| Geheimenbeheer | Wachtwoorden en toegangssleutels worden via de daarvoor bestemde instellingen beheerd en niet in de repository opgeslagen. |

Iedere previewomgeving krijgt een eigen identificatie op basis van de pull request. Zo kunnen meerdere omgevingen naast elkaar bestaan zonder elkaar te overschrijven.

We leggen de infrastructuur en configuratie zo veel mogelijk vast in code. Handmatige voorbereidingen en eventuele uitzonderingen worden gedocumenteerd.

## 6. Samenwerking

### 6.1 Toegang en versiebeheer

Alle groepsleden krijgen volledige toegang tot de projectrepository via hun eigen GitHub-account.

We stellen de volgende werkwijze voor:

- Taken worden beschreven als GitHub Issues.
- Iedere taak krijgt een verantwoordelijke en een duidelijk verwacht resultaat.
- Wijzigingen gebeuren in aparte branches.
- Voor het samenvoegen naar `main` wordt een pull request geopend.
- Minstens één ander groepslid beoordeelt de wijzigingen.
- Zodra de pipeline is ingericht, moeten de afgesproken automatische controles slagen voordat wijzigingen worden samengevoegd.
- Bij moeilijke onderdelen gebruiken we pair programming.

Reviews controleren de werking, begrijpelijkheid, documentatie en gevolgen voor andere onderdelen.

### 6.2 Voorlopige werkverdeling

We verdelen het werk in drie samenhangende onderdelen:

| Onderdeel | Werkzaamheden |
| --- | --- |
| Applicatie en containers | Voorbeeldapplicatie, Docker-configuratie en applicatiecontroles. |
| Infrastructuur en deployment | Cloudomgeving, Infrastructure as Code en het aanmaken, bijwerken en verwijderen van previewomgevingen. |
| Monitoring en integratie | Monitoring, dashboards en het testen van de volledige werking. |

De verdeling van deze onderdelen over Sam, Lars en Senne wordt gezamenlijk afgesproken en vastgelegd in GitHub Issues.

Iedereen draagt bij aan documentatie, reviews en integratietests. We beoordelen elkaars werk, zodat kennis over de oplossing binnen de groep wordt gedeeld.

Iedereen moet de algemene werking kunnen uitleggen en de eigen bijdrage kunnen aantonen.

### 6.3 Overleg en voortgang

We stellen voor om:

- Bij gezamenlijke werkmomenten kort te bespreken wat klaar is, wat volgt en waar iemand vastloopt.
- Taken en blokkeringen bij te houden op het kanbanbord.
- Technische beslissingen en afspraken vast te leggen in GitHub.
- Na iedere belangrijke mijlpaal kort te evalueren wat goed ging en wat beter kan.

Het kanaal voor dagelijkse teamcommunicatie wordt gezamenlijk afgesproken.

### 6.4 Kanbanbord

We gebruiken de volgende kolommen om de voortgang van taken bij te houden:

- **Todo:** taken die nog moeten worden gestart.
- **In Progress:** taken waaraan actief wordt gewerkt.
- **Needs Help:** taken waarbij hulp nodig is. De verantwoordelijke beschrijft bij de taak wat vastloopt en welke hulp nodig is.
- **In Review:** taken waarvan de uitvoering klaar is en die door een ander groepslid moeten worden gecontroleerd.
- **Done:** taken die zijn gecontroleerd en voldoen aan het afgesproken resultaat.

Iedere taak heeft een verantwoordelijke. Wanneer een taak naar **Needs Help** gaat, blijft deze persoon verantwoordelijk. Zodra het probleem is opgelost, gaat de taak terug naar **In Progress**.

Als bij een review aanpassingen nodig blijken, gaat de taak terug naar **In Progress**. Een taak gaat pas naar **Done** wanneer het afgesproken resultaat is bereikt, een ander groepslid het werk heeft goedgekeurd en de nodige documentatie is bijgewerkt.

## 7. Planning in fasen

We plannen op basis van onderstaande mijlpalen. Concrete werkmomenten en verantwoordelijken worden in GitHub bijgehouden.

| Fase | Werkzaamheden | Verwacht resultaat |
| --- | --- | --- |
| 1. Voorbereiding en plan | Repository, toegangen, projectplan en eerste taken in orde brengen. | Een gedeelde projectbasis en duidelijke werkafspraken. |
| 2. Technische haalbaarheidsproef | Voorbeeldapplicatie containeriseren en één omgeving opzetten. | Aantonen dat de gekozen technische basis werkt. |
| 3. Automatisering | Controles, builds en deployment koppelen aan pull requests. | Een pull request levert automatisch een bereikbare previewomgeving op. |
| 4. Levenscyclus en monitoring | Updates, opruiming, limieten en monitoring toevoegen. | Omgevingen worden automatisch beheerd en opgevolgd. |
| 5. Validatie en oplevering | Volledige werking testen, documentatie aanvullen en demo voorbereiden. | Een aantoonbaar werkende en uitlegbare oplossing. |

We bouwen eerst één volledige basisflow. Uitbreidingen volgen pas wanneer die betrouwbaar werkt.

## 8. Beoogde oplevering en controle

Voor de uiteindelijke projectuitwerking streven we naar:

- Een repository met applicatiecode, infrastructuurcode en configuratie.
- Een werkende pipeline.
- Tijdelijke previewomgevingen die automatisch worden aangemaakt, bijgewerkt en verwijderd.
- Monitoring en een dashboard met relevante meetgegevens.
- Documentatie over installatie, gebruik, technische keuzes en samenwerking.
- Een presentatie en live demonstratie van de oplossing.

We controleren de werking aan de hand van de volgende punten:

- Een pull request start automatisch de ingestelde controles en build.
- Een mislukte controle of build leidt niet tot een nieuwe deployment.
- Een geslaagde build leidt tot een bereikbare previewomgeving met een eigen URL.
- Twee previewomgevingen kunnen naast elkaar bestaan zonder elkaar te overschrijven.
- Nieuwe commits werken de bijbehorende previewomgeving bij.
- Monitoring toont de beschikbaarheid en relevante meetgegevens.
- Het sluiten of samenvoegen van een pull request ruimt de bijbehorende omgeving op.
- De infrastructuur kan met de opgeslagen code en documentatie opnieuw worden opgezet.

Deze punten beschrijven onze eigen beoogde resultaten voor het project.

## 9. Risico’s en aanpak

| Risico | Aanpak |
| --- | --- |
| De technische scope wordt te groot. | Eerst één volledige basisflow bouwen en uitbreidingen pas daarna toevoegen. |
| Tijdelijke omgevingen blijven onbedoeld draaien. | Automatische opruiming voorzien en controleren op achtergebleven omgevingen. |
| Cloudgebruik veroorzaakt onnodige kosten. | Kleine middelen gebruiken, het aantal omgevingen beperken en het verbruik opvolgen. |
| Gelijktijdige omgevingen gebruiken dezelfde namen of poorten. | Iedere omgeving identificeren op basis van de pull request en afzonderlijke configuratie gebruiken. |
| Kennis blijft bij één groepslid. | Onderlinge reviews, gezamenlijke integratiemomenten en documentatie gebruiken. |
| Toegangssleutels komen in Git terecht. | Geheimen buiten de repository beheren en wijzigingen hierop controleren. |
| De gekozen tools blijken moeilijk te combineren. | Vroeg een haalbaarheidsproef uitvoeren en de technische keuzes daarop afstemmen. |

## 10. Mogelijke uitbreiding na de opdracht

Na de eerste versie kan PreviewSpace worden uitgebreid met:

- Ondersteuning voor meerdere repositories en teams.
- Een dashboard met actieve omgevingen en hun status.
- Tijdelijke databases met testgegevens.
- Automatische vervaltijden en geplande opruiming.
- Toegangscontrole voor previewomgevingen.
- Meer applicatietypes en uitgebreidere integratietests.
- Inzicht in het verbruik en de kosten per omgeving.

Deze uitbreidingen vallen buiten de eerste projectscope.
