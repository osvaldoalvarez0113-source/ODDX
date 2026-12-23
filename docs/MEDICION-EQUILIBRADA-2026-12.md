# La equilibrada: entre acertar y que pague (23-dic-2026)

Osvaldo pidió «la normal la que siempre me da y otra entre valor y acierto», para no tener que combinar dos.

**Regla (`equilibrada` en `calculadora.js`).** Sale de 55 a 61.5%, cuesta 62¢ o menos, no más de 3¢ sobre su %, con 2 razones o más y más que en contra. Gana la de más razones; si empatan, la más probable. No entran «Menos de 2.5» ni «Ambos anotan: no».

| | Jugadas | Decía | Pasó |
|---|---|---|---|
| Fútbol | 2,408 | 58.0% | 58.6% |
| NBA | 355 | 57.9% | 57.2% |
| NHL | 1,232 | 57.6% | 59.1% |
| NFL | 86 | 57.7% | 52.3% |
| MLB | 1,375 | 57.5% | 56.4% |
| **Todas** | **5,456** | **57.8%** | **58.0%** |

Con $10 (precio supuesto = % + 1.5¢, sin comisión): la ★ acierta 66% y deja unos $5; la equilibrada 58% y unos $7; combinar las dos ★ más probables del día 48-49% y unos $10.

**No da más ganancia a la larga.** Con la comisión de Kalshi las tres quedan entre −$0.30 y −$0.50 por cada $10. De 45 a 75% ningún tramo se sostiene en los cinco deportes: el % cumple en todos y por eso ninguno regala nada.

**La ★ no adivina entre parecidas.** En 3,734 partidos de fútbol con otra jugada a 3 puntos o menos: la escogida 67.1%, las parecidas 66.5% (z 0.5). Salen las dos 45.5%, solo la escogida 21.6%, solo la otra 21.1%, ninguna 11.9%.

**Escoger la de más % hasta 75¢** en vez de la de más razones acierta más (fútbol 67.8 → 70.6, NBA 68.8 → 72.8, NHL 64.5 → 68.3, NFL 64.7 → 69.4), pero cuesta 4 a 6¢ más: compra jugadas más fáciles, no escoge mejor. No se cambió.

**Límites:** precios supuestos, sin bajas; NFL y NBA con pocas. Su récord con juegos de verdad va aparte en la rama `uno` (`eq` en `uno-registro.json`, `equi` en `uno.json`). Volver a mirar con 200.

`scripts/medicion/equilibrada_futbol.js` y `scripts/medicion/equilibrada_us.js`.
