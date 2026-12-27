# Un solo ancho para el hándicap de NBA y NFL (22-dic-2026)

`python3 -I scripts/medicion/ancho_handicap.py <carpeta>`. Salió de la revisión completa del modelo. El % de «gana por más de 5.5» sale de una campana
centrada en la línea de DraftKings, y cada pantalla usaba un ancho distinto (NBA: Hoy 13.57, Paso a paso 12.5, «Lo más probable» 12; NFL: 13.5, 13.5 y el
del modelo). La misma jugada (+6 en NBA) salía 67% en una y 69% en otra.

Se probaron todas las líneas de medio punto que la app consideraría (55-85%), con el ancho ajustado en las otras temporadas. La z cuenta juegos, no líneas.

| | Juegos | Decía (65-75%) | Pasó | Con el ancho nuevo | Pérdida (milésimas) | z | Temporadas mejor |
|---|---|---|---|---|---|---|---|
| NBA, 13.57 → 12.75 | 6,739 | 70.5% | 71.7% | 71.7% | −0.34 | −2.2 | 6 de 6 |
| NFL, 13.5 → 11.75 | 1,833 | 70.6% | 73.7% | 73.3% | −2.22 | −3.0 | 6 de 7 |

**Ahora:** 12.75 (NBA) y 11.75 (NFL) en `calculadora.js` (`SDUS`), `pasoapaso.js` (`SD`) y `scripts/jugadas.js` (`ALT.sMm`). El inspector los compara. El centro cambió el 27-dic-2026: `MEDICION-CENTRO-HANDICAP-2026-12.md`.

**Esto corrige el %, no sube los aciertos.** Con la regla completa y el mismo precio de Kalshi para los dos anchos, lo que escoge acierta casi igual:
NBA 68.7% y 68.8% (4,228 jugadas); NFL 67.7% y 67.4% (896). Ojo con `lineas_us.js`: ahí el precio se inventa a partir del mismo %, y por eso
parece que los aciertos bajan (NBA 70.2 → 68.8, NFL 67.7 → 64.7). Es el tope de 75¢ cortando otras jugadas, no el ancho.

- La alterna de NBA +6 estaba en 12 (`MEDICION-ALTERNAS-2026-12.md`). Con 12.75 dice 68.1% y pasa 69.2%: no se distingue de 12 (z +1.0), y a cambio hay un solo número.
- La alterna de NFL +7 usaba el ancho del modelo y no había pasado con el ancho de cada mitad. Con 11.75 mejora 6 de 7 temporadas (z −1.9): dice 72.4% y pasa 73.1%.
- Los puntos por equipo no se tocaron ese día. El 27-dic-2026 se midieron aparte: NBA se queda y NFL pasa de 9.8 a 9.1 (`MEDICION-ANCHO-EQUIPO-2026-12.md`).

## Los otros dos arreglos del mismo día

- **«Lo más probable», el gane:** mandaba la «Mezcla que aprende». Sus pesos se quedan casi iguales (300 pasos no alcanzan; si se deja converger, NBA y fútbol
  le dan 99% al mercado) y tu modelo entra tres veces en NBA. Rehaciendo el camino juego a juego: NBA 86 de 140 contra 90 del mercado; NHL 108 y 110 de 171;
  fútbol 96 y 94 de 194. Ahora enseña el mismo % que la app. La mezcla sigue compitiendo en la liga.
- **Polymarket viejo:** el 22-dic la copia dio 57.5% a Golden State de 20:58 a 22:30 UTC, con Curry ya fuera y DraftKings en 43%. Ahora la liga lo baja en cada
  vuelta y dispara `pred.yml` para las apps.
