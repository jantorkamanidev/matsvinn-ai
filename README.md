# Matsvinn med bildklassificering

Det här är mitt gymnasiearbete på Teknikprogrammet. Jag undersökte om en bildmodell kan skilja mellan en tallrik med **ingen, lite eller mycket mat kvar**, och om bättre träningsbilder gör någon skillnad.

[Använd modellen i webbläsaren](https://jantorkamanidev.github.io/matsvinn-ai/) · [Läs gymnasiearbetet](https://docs.google.com/document/d/1atMpCEL3v-OJPM8S1LglM8Ssp0Gg0qmy3qMwSOQdLik/view)

## Prova modellen

Öppna webbsidan och klicka på **Välj foto**. Använd en JPG-, PNG- eller WebP-bild där hela tallriken ligger ungefär mitt i bilden. Sidan visar klass och modellpoäng för version D. Fotot stannar på din enhet.

Modellpoängen gäller den enskilda bilden. En hög poäng kan också följa ett felaktigt svar.

## Vad försöket visade

| Testbilder | Version A | Version B | Version C | Version D |
|---|---:|---:|---:|---:|
| LeFood-Set, tidigare test | 24/36 | 31/36 | 28/36 | 29/36 |
| FLIC, tidigare test | 7/9 | 6/9 | 5/9 | 7/9 |
| FLIC, två andra fotodagar | – | 8/12 | 10/12 | 11/12 |

En bild med en liten matbit på en ljus tallrik och mörka bestick visade en svaghet: version C svarade *Ingen Mat*. Version D granskar hela utsnittet och fem överlappande närbilder. Den tränades även med åtta nya originalfoton och 60 bildmontage där små matbitar lades på olika tomma tallrikar. Fotot som avslöjade felet hölls utanför träningen och fick sedan svaret *Liten Mat*.

På de 57 dokumenterade bilderna gick modellen från 43 till 47 rätt i Chrome. *Liten Mat* gick från 13 till 17 rätt av 19. *Ingen Mat* gav 17 rätt av 19 i båda versionerna. Det här var en kontroll på tidigare använda testbilder. Modellen väger inte rester och har inte validerats i en svensk skolmatsal.

## Kör eller bygg vidare

För att bygga sidan från källkoden behövs Node.js och Python 3:

```sh
npm ci
npm run build
```

Öppna `dist/index.html` i webbläsaren. Filen innehåller version D och de bibliotek som behövs för att köra modellen lokalt. `src/` innehåller gränssnittet och bildbehandlingen. Modellexporterna B, C och D ligger i `models/`; klassernas ordning står i respektive `metadata.json`. Bilden beskärs till 224 × 224 RGB-pixlar och varje pixelvärde behandlas med `värde / 127 − 1`. Klass med högst modellpoäng blir svaret.

De tolv testfallen i bilaga C körs nu separat från webbsidan. Kör `npm run utvardera` (eller `npm run utvardera -- d` för bara den senaste versionen) efter `npm ci` för att se facit och svar per bild.

`examples/testfall.json` anger facit, uppmätt vikt, bildkälla och exakt beskärning för varje exempel. Se rapporten och [bildkällorna för C](examples/traningsbilder-v3.txt) respektive [för D](models/d/traningskallor.json) för träning och datarensning.

## Licenser

Projektets kod och modellexporter distribueras under [Apache 2.0](LICENSE). Modellerna använder MobileNet från [Teachable Machine](https://github.com/googlecreativelab/teachablemachine-community). [TensorFlow.js](https://github.com/tensorflow/tfjs) används för att köra modellerna i webbläsaren.

De tolv testbilderna kommer från Piccoli m.fl. (2026), [FLIC](https://doi.org/10.3390/app16115465), och delas under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Här har bilderna beskurits till en tallrik och storleksanpassats. [Bildkällor och ändringar](examples/KÄLLOR.md).
