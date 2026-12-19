# Stilguide for egne symboler

Våre egne symboler ligger i `symbols/egne/` og skal se ut som de hører sammen med Mulberry-symbolene. Tegn alltid ut fra selve begrepet. Ikke kopier, tegn av eller etterlign bilder fra andre symbolsett (for eksempel ARASAAC). Mulberry er stilreferansen, men tegn nye streker i stedet for å redigere Mulberry-filer.

## Tekniske regler

- `viewBox="0 0 100 100"`, ingen `width`/`height`.
- Ingen tekst, gradienter, filtre eller eksterne referanser. Under 4 KB per fil.
- Omriss `#231f20`, `stroke-width="2"` (tynne detaljer 1), `stroke-linejoin="round" stroke-linecap="round"`.
- Motivet fyller omtrent 80 % av ruten, midtstilt, minst 6 enheter marg. Én idé per symbol, ingen bakgrunn.

## Farger

| Bruk | Farge |
| --- | --- |
| hud | `#f6cc9b` (andre tone `#c68642` for bilder av folk senere) |
| hår | `#6b4423` |
| rød | `#e0403a` |
| grønn | `#4caf50` |
| blå | `#5668af` |
| gul | `#f6cc4b` |
| hvit | `#ffffff` |
| lysegrå | `#d9d9d9` |
| snø / bakgrunnsaksent | `#eaf2fb` |

## Barnefiguren

Brukes i jeg (peker på egen brystkasse), vil-ha (begge armer ut, åpne hender, ivrig ansikt), glad, lei-meg, sint, redd, trott, vondt, liker, ikke-liker, ha-det og venn. Et fireårings proporsjoner (hodet cirka 40 % av høyden), rundt ansikt, kort hår, enkel t-skjorte, kjønnsnøytral. Samme hodeform og trekk i alle symboler. Bare uttrykk og kroppsholdning endres. Overdriv følelsen med øyenbryn og munn pluss en kroppshint (redd: hendene opp ved ansiktet, sint: knyttnever og brynene ned, lei meg: tåre, trøtt: halvlukkede øyne og gjesp, vondt: hånd på magen med smertestreker).

## Test

Tegn ut hvert symbol i 64 px og 200 px og sjekk at det er gjenkjennelig i 64 px:

```sh
magick -background white -density 300 symbols/egne/ja.svg -resize 64x64 ja64.png
```

Navn: små bokstaver uten æøå (`knekkebrod.svg`, `sno.svg`). Legg symbolet inn i `tools/ordliste.json` med `"src": "egen:<navn>"`.
