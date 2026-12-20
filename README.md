# Snakkebrett

**Bilder som snakker.** Et gratis norsk kommunikasjonsbrett (ASK) for barn som ikke snakker ennå, og som bruker PECS og andre visuelle hjelpemidler. Laget for et barn på fire år, men det passer for alle som trenger bilder som snakker.

**[Åpne appen](https://sjoenh.github.io/snakkebrett/)** · **[Om produktet](https://sjoenh.github.io/snakkebrett/info/)** · [Forskningen bak](docs/forskning.md)

> Dette er en videreutvikling av [Snakkebrett fra ahmedoabdi](https://github.com/ahmedoabdi/snakkebrett) ([originalen](https://ahmedoabdi.github.io/snakkebrett/)). Nytt her: brettet [Ringer](#ringer-prøveversjon) og småordene i talen.

Virker på iPad, iPhone, Android, Chromebook og PC. Ingen konto, ingen reklame, og ingen data forlater enheten.

<p>
  <img src="info/bilder/brett.png" width="68%" alt="Snakkebrett på nettbrett: setningsstripe, kjerneord og store bilder for spise, drikke, leke og mappene Mat, Drikke, Dyr og Følelser.">
  <img src="info/bilder/mobil.png" width="22%" alt="Det samme brettet på mobil.">
</p>

## Hva appen gjør

- **Trykk på et bilde, så sier appen ordet høyt** på norsk, med en innspilt norsk stemme som høres lik ut på alle enheter. Dyrene sier også lyden sin («Hund … voff voff»).
- **Faste plasser:** hvert bilde ligger på samme sted på alle enheter og alle skjermstørrelser, slik at barnet kan lære plasseringen i kroppen (motorisk planlegging).
- **Kjerneord** («jeg», «vil ha», «mer», «ferdig», «hjelp» …) ligger alltid på samme sted, og mappene Mat, Drikke, Leke, Dyr, Følelser, Stell, Folk og Steder har egne brett.
- **Setningsstripe** i PECS-stil: «jeg vil ha» + bilde. Trykk på stripen for å høre hele setningen.
- **Faser:** fase 1–2 (få store bilder), fase 3, fase 4 (setningsstripe, standard) og fase 5–6.
- **Hudfarge:** velg lys eller mørk hud (med svart krøllete hår) på alle bilder med mennesker, så barnet kjenner seg igjen (Innstillinger → Hudfarge på personer).
- **Rolig:** ingen blinking, ingen reklame, ingen lyder ved navigering.
- **Ingen data sendes noe sted.** Appen virker uten nett etter første besøk.
- **Lærer barnet å kommunisere:** en veileder for alle seks PECS-fasene, modellering for voksne, kommunikasjonsfristelser, treningsøkter med hint-nedtrapping og fremgang som kan deles med logoped.
- **Dagtavle:** visuelt dagsprogram med «nå» og «så», tidtaker og TV-visning.
- **Utskrift:** PECS-kort i 5 cm og dagplan med de samme symbolene.

Hvorfor valgene er tatt: se [docs/forskning.md](docs/forskning.md).

<img src="info/bilder/dag.png" width="49%" alt="Dagtavle på nettbrett med nå-bilde, så-bilde og resten av dagen."> <img src="info/bilder/kort.png" width="49%" alt="Utskrift av PECS-kort med setningsstripe.">

## Installer

Åpne **https://sjoenh.github.io/snakkebrett/** på enheten barnet skal bruke.

- **iPad / iPhone:** åpne siden i Safari → Del → **Legg til på Hjem-skjerm**.
- **Android / Chrome:** meny → **Installer app** (eller «Legg til på startskjermen»).
- **PC / Chromebook:** i Chrome eller Edge, trykk installer-ikonet i adressefeltet.

## Norsk stemme

Appen har en innspilt norsk stemme som følger med og virker på alle enheter, også uten nett. Egne innspillinger går foran. Ord dere legger til selv uten innspilling, bruker stemmen på enheten. Vil du heller bruke stemmen på enheten: Innstillinger → Stemme → Stemmen på enheten. Den trenger en norsk stemme installert:

- **iPad / iPhone:** Innstillinger → Tilgjengelighet → Opplest innhold → Stemmer → Norsk.
- **Android:** Innstillinger → Google Talesyntese → Norsk (bokmål).

Finner appen ingen norsk stemme, vises en advarsel.

## Kom i gang (for foreldre)

1. **Finn favorittene.** Legg frem noen ting og se hva barnet vil ha. Merk dem med ★ i voksenmodus.
2. **Start i fase 1 med to voksne.** Åpne **Veileder** (bok-knappen i voksenmodus) og følg trinnene. Start en **trening** og trykk Selvstendig, Litt hjelp eller Full hjelp etter hvert forsøk.
3. **Modeller hele dagen.** Snakk og pek på brettet selv. To fingre samtidig på kjerneordene eller bunnlinjen slår på «Voksen modellerer», uten lås.
4. **Skriv ut kortene** til PECS-permen hjemme og i barnehagen: Veileder → Skriv ut PECS-kort (`skriv-ut.html`).
5. **Del fremgangen** med logoped/PPT: Veileder → Fremgang → Del med logoped. Snakkebrett erstatter ikke logoped/PPT.

## Dagtavle

Et visuelt dagsprogram med samme symboler, stemme og eksportfil som brettet.

1. **Sett opp uken:** voksenmodus → **Dagtavle** → fanen **Uke**. Velg ukedag, legg til bilder (5–8 holder), og sett eventuelt tid og minutter. Et eksempel er lagt inn første gang. «Nytt bilde» lar deg bruke egne bilder, for eksempel barnehagedøren.
2. **Endre én dag:** fanen **Dag**. Endrede steg får et lite endringsmerke, og du kan tilbakestille dagen til malen.
3. **Barnet** åpner dagen med «Dagtavle» nederst på brettet (eller `?vis=dag`). Hele dagen vises i rekkefølge og hvert steg blir på sin plass: ferdige bilder får en grønn ✓, «nå» har tykk ramme, og en stor «ferdig»-knapp ligger alltid nederst til høyre.
4. **Vegg-nettbrett eller TV:** åpne `?vis=tavle`. Samme oversikt, laget for å leses på 3 meters avstand, med dato og ukedagsfarge og skjermen på. Slå på **Følg klokka** (og sett starttider) så alle skjermer viser samme steg uten synkronisering.
5. **Skriv ut** dagplan eller ukeplan fra Dagtavle → Skriv ut (`skriv-ut.html`).

### For barnehagen

Eksportfilen (Innstillinger → Eksporter) inneholder dagtavlen. Barnehagen importerer den på sin enhet. Avkryssing ligger bare på enheten og følger ikke med.

## Ringer (prøveversjon)

Et alternativ til rutenettet: Innstillinger → Brett → **Ringer**. Tre ringer fra midten og ut, **hvem → vil eller gjøre → hva**. Dra fra midten og ut («jeg» → «spise» → «brød»), så sies setningen når du slipper. Barnet kan også trykke ett ord om gangen. Når et ord i den ytterste ringen er valgt, leses setningen av seg selv etter et sekund, eller med 🔊 i midten (det første kan slås av i Innstillinger). Setningen vises i ringene selv, så stripen øverst er borte her: trykk på et valgt ord for å ta det bort, og et drag som starter i midten begynner en ny setning. Ordene ligger alltid på samme sted. Ringene virker også med tastatur og skjermleser (Tab mellom ringene, piltaster rundt, Enter velger). Hjørnene har nei og stopp til venstre, ja og ferdig til høyre. Voksenmodus viser rutenettet, og oppsettet står i `data/ringer.json`. Hvorfor: se [Ringer i forskningsnotatet](docs/forskning.md#ringer-prøveversjon).

## For voksne

**Åpne voksenmodus:** hold fingeren på det lille tannhjulet nederst til høyre i 3 sekunder (ringen fylles), og trykk så 3 – 1 – 4 i riktig rekkefølge. Barnet kommer ikke inn ved et uhell. Trykk **Ferdig** for å gå ut igjen.

**Rediger et ord:** trykk på et bilde. Du kan endre ordet, ordklasse (fargen), lydord, merke det som favoritt (★), bytte bilde, ta bilde med kameraet, eller spille inn din egen stemme (inntil 5 sekunder). Tomme plasser (+) kan få et nytt ord eller en ny mappe. **Skjul** beholder plassen som et tomt hull, og **Tøm rute** fjerner ordet. **Flytt** bytter plass på to ruter, så bruk den sjelden: barnet lærer seg hvor ordene står.

**Bildesøk:** søket i symbolene virker uten nett. Et eget søk i ARASAAC (krever nett, kun ikke-kommersiell bruk) finnes også. Det er det eneste nettkallet i appen, og det skjer bare i voksenmodus.

**Først–så:** ⏵-knappen åpner en skjerm med to store plasser. Velg bilder, og trykk «Ferdig, gi til barnet».

**Flytt oppsettet til en annen enhet:** Innstillinger → Eksporter lager en fil (`snakkebrett-<dato>.json`). På den andre enheten: Innstillinger → Importer. Eksporter etter endringer, for nettleseren kan slette lokale data (særlig på iOS).

**Tips:** bestem oppsettet sammen med barnehagen og logopeden, og endre det sjelden.

## Tips

Bruk **Guidet tilgang** (iPad: Innstillinger → Tilgjengelighet → Guidet tilgang) eller skjermfesting på Android, så barnet ikke havner ut av appen.

## Utvikling

Ingen byggesteg og ingen npm: vanlig HTML, CSS og ES-moduler.

```sh
python3 -m http.server 8765        # åpne http://localhost:8765/
python3 -I tools/build_symbols.py  # henter Mulberry-symboler og lager data/standard.json
python3 -I tools/check.py          # validerer data/standard.json
<venv>/bin/python tools/lydfiler.py <no_NO-talesyntese-medium.onnx>  # lager lyd/*.mp3 og data/lyd.json (krever piper-tts og ffmpeg)
<venv>/bin/python tools/lydfiler.py <modell> --nye [--igjen "Setning."]  # bare det som er nytt, eller dårlige opptak på nytt
# setningene på Ringer: rediger data/setninger.tsv, se og hør dem med analyse på http://localhost:8765/tools/setninger.html
python3 -I tools/hudfarge.py       # lager hudfarge-variantene i symbols/hud-*/ og data/hud.json
# tester: åpne http://localhost:8765/tools/test_export.html, tools/test_dagtavle.html, tools/test_hud.html og tools/test_lyd.html (tittelen blir «ALLE BESTÅTT»)
# produktsiden ligger i info/ (http://localhost:8765/info/)
```

Testparametere: `?board=dyr&fase=fase1-2`, `?vis=dag`, `?vis=tavle`.

GitHub Pages publiseres av `.github/workflows/pages.yml`, som kopierer en fast liste med filer og mapper. Nye filer i roten må legges til der.

## Lisens

Koden er MIT-lisensiert, se [LICENSE](LICENSE).

**Symbolene** er [Mulberry-symboler](https://github.com/mulberrysymbols/mulberry-symbols) (CC BY-SA 4.0, © Steve Lee) og våre egne norske symboler (CC BY-SA 4.0, © Snakkebrett-bidragsytere). Alt kan gjenbrukes fritt, også kommersielt, med kreditering. Detaljer i [docs/LISENSER.md](docs/LISENSER.md).

## Bidra med symboler

Vil du tegne et symbol? Følg [docs/symbolstil.md](docs/symbolstil.md), legg SVG-filen i `symbols/egne/` og send en pull request.
