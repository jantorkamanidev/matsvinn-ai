# Matsvinn med bildklassificering

Det här är mitt gymnasiearbete på Teknikprogrammet. Jag undersökte om en bildmodell kan skilja mellan en tallrik med **ingen, lite eller mycket mat kvar**, och om bättre träningsbilder gör någon skillnad.

[Testa modellen i webbläsaren](https://jantorkamanidev.github.io/matsvinn-ai/) · [Läs gymnasiearbetet](https://docs.google.com/document/d/1atMpCEL3v-OJPM8S1LglM8Ssp0Gg0qmy3qMwSOQdLik/view)

## Prova modellen

1. Öppna testsidan. Klicka på **Testa exemplet** för att prova fall G06. Version B väljer *Mycket Mat* och version C väljer *Liten Mat*. Facit var *Liten Mat*.
2. Välj ett annat dokumenterat fall eller klicka på **Välj eget foto**. Båda modellerna körs i webbläsaren. Egna foton stannar på din enhet.
3. Välj **Kör alla 12 testfall** för att upprepa jämförelsen i bilaga C. Sidan visar antal rätt och svaren på varje bild.

G05 är ett bra motexempel: båda modellerna gav över 98 % modellpoäng till *Mycket Mat*, trots att facit var *Liten Mat*. Modellpoängen på en bild är något annat än träffsäkerheten i ett test.

## Vad försöket visade

| Testbilder | Version A | Version B | Version C |
|---|---:|---:|---:|
| LeFood-Set, tidigare test | 24/36 | 31/36 | 28/36 |
| FLIC, tidigare test | 7/9 | 6/9 | 5/9 |
| FLIC, två nya fotodagar | – | 8/12 | 10/12 |

Version C klarade fler av de nya FLIC-fallen med lite mat men fick färre rätt på de äldre bilderna. Modellen bedömer synliga rester. Den väger inte det som ligger på tallriken och den har inte validerats i en svensk skolmatsal. De tolv nya testbilderna togs ovanifrån, även om en del av de nya träningsbilderna togs från andra vinklar.

## Kör eller bygg vidare

På testsidan går det att spara sidan som en enda HTML-fil och köra den lokalt. För att bygga sidan från källkoden behövs Node.js och Python 3:

```sh
npm ci
npm run build
```

Öppna `dist/index.html` i webbläsaren. Sidan innehåller modellvikter, testbilder och de bibliotek som behövs. `src/` innehåller gränssnittet och bildbehandlingen. Exporterna av modellerna B och C ligger i `models/`; klassernas ordning står i respektive `metadata.json`. Bilden beskärs till 224 × 224 RGB-pixlar och varje pixelvärde behandlas med `värde / 127 − 1`. Klass med högst modellpoäng blir svaret.

`examples/testfall.json` anger facit, uppmätt vikt, bildkälla och exakt beskärning för varje exempel. Projektet innehåller det bildmaterial som behövs för att upprepa detta test. Se rapporten och [bildkällorna för version C](examples/traningsbilder-v3.txt) för träning och datarensning.

## Licenser

Projektets kod och modellexporter distribueras under [Apache 2.0](LICENSE). Modellerna använder MobileNet från [Teachable Machine](https://github.com/googlecreativelab/teachablemachine-community). [TensorFlow.js](https://github.com/tensorflow/tfjs) används för att köra modellerna i webbläsaren.

De tolv testbilderna kommer från Piccoli m.fl. (2026), [FLIC](https://doi.org/10.3390/app16115465), och delas under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Här har bilderna beskurits till en tallrik och storleksanpassats. [Bildkällor och ändringar](examples/KÄLLOR.md).
