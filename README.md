# Snakkebrett

Et norsk kommunikasjonsbrett for barn som ikke snakker, og som bruker PECS og andre visuelle hjelpemidler. Laget for et barn på fire år, men det passer for alle som trenger bilder som snakker.

- **Trykk på et bilde, så sier appen ordet høyt** på norsk. Dyrene sier også lyden sin («Hund … voff voff»).
- **Faste plasser:** hvert bilde ligger på samme sted på alle enheter og alle skjermstørrelser, slik at barnet kan lære plasseringen i kroppen (motorisk planlegging).
- **Kjerneord** («jeg», «vil ha», «mer», «ferdig», «hjelp» …) ligger alltid på samme sted, og mappene Mat, Drikke, Leke, Dyr, Følelser, Stell, Folk og Steder har egne brett.
- **Setningsstripe** i PECS-stil: «jeg vil ha» + bilde. Trykk på stripen for å høre hele setningen.
- **Faser:** fase 1–2 (få store bilder), fase 3, fase 4 (setningsstripe, standard) og fase 5–6.
- **Rolig:** ingen blinking, ingen reklame, ingen lyder ved navigering.
- **Ingen data sendes noe sted.** Appen virker uten nett etter første besøk.

Hvorfor valgene er tatt: se [docs/forskning.md](docs/forskning.md).

## Installer

Åpne GitHub Pages-lenken for dette repoet (under «About» til høyre).

- **iPad / iPhone:** åpne siden i Safari → Del → **Legg til på Hjem-skjerm**.
- **Android / Chrome:** meny → **Installer app** (eller «Legg til på startskjermen»).
- **PC / Chromebook:** i Chrome eller Edge, trykk installer-ikonet i adressefeltet.

## Norsk stemme

Appen bruker stemmen som ligger på enheten.

- **iPad / iPhone:** Innstillinger → Tilgjengelighet → Opplest innhold → Stemmer → Norsk.
- **Android:** Innstillinger → Google Talesyntese → Norsk (bokmål).

Finner appen ingen norsk stemme, vises en advarsel.

## Tips

Bruk **Guidet tilgang** (iPad: Innstillinger → Tilgjengelighet → Guidet tilgang) eller skjermfesting på Android, så barnet ikke havner ut av appen.

## Utvikling

Ingen byggesteg og ingen npm: vanlig HTML, CSS og ES-moduler.

```sh
python3 -m http.server 8765        # åpne http://localhost:8765/
python3 -I tools/build_symbols.py  # henter Mulberry-symboler og lager data/standard.json
python3 -I tools/check.py          # validerer data/standard.json
```

Testparametere: `?board=dyr&fase=fase1-2`.

## Lisens

Koden er MIT-lisensiert, se [LICENSE](LICENSE).

**Symbolene** er [Mulberry-symboler](https://github.com/mulberrysymbols/mulberry-symbols) (CC BY-SA 4.0, © Steve Lee) og våre egne norske symboler (CC BY-SA 4.0, © Snakkebrett-bidragsytere). Alt kan gjenbrukes fritt, også kommersielt, med kreditering. Detaljer i [docs/LISENSER.md](docs/LISENSER.md).

## Bidra med symboler

Vil du tegne et symbol? Følg [docs/symbolstil.md](docs/symbolstil.md), legg SVG-filen i `symbols/egne/` og send en pull request.
