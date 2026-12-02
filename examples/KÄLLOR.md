# Bildkällor till testet

Testbilderna är hämtade från **FLIC: A Real-World Dataset for Visual Estimation of Food Leftovers in Canteens** av Flavio Piccoli, Damiano Callegaro, Davide Marelli, Marco Buzzelli, Cinzia Franchini, Lorenzo Stella, Simone Bianco, Gianluigi Ciocca, Raimondo Schettini och Francesca Scazzina (2026). [Artikel och dataset](https://doi.org/10.3390/app16115465), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

En tallrik per bricka har beskurits ut och skalats till 224 × 224 pixlar. I [`testfall.json`](testfall.json) finns originalfilens namn och länk under `sourceFile` och `source`. `crop` anger `[x, y, bredd, höjd]` i originalbilden. Modellens facit kombinerar uppgifterna om vald rätt med visuell granskning av det utsnitt vi testade. Exemplen kommer från den 15 och 22 juli 2024 och användes inte i träningen.
