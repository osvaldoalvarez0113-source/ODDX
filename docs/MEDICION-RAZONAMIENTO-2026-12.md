# El razonamiento: qué jugada, por qué y si va o no (17-dic-2026)

Osvaldo pidió que la app haga sola el razonamiento. Está en la Calculadora y arriba del Veredicto de OVA (`lajugada.js`).

**Regla (`decide` en `calculadora.js`).** Entre las jugadas con precio: sale 55% o más, cuesta 75¢ o menos, no más de 3¢ por encima de su %, y tiene 2 razones
o más y más que las que hay en contra. Gana la de más razones a favor; si empatan, la más probable. Si solo falla el precio por poco: «Espera el precio» con el tope.

**Razones (`razones`).** Últimos 5 de cada equipo, ataque contra defensa, tabla o récord, casa y fuera, titulares fijos o bajas que pesan, jugó ayer (NBA, NHL) y goles o puntos.
Cada línea de goles lleva su propia cuenta y solo es razón si se sale de lo normal (en estos partidos pasan de 1.5 el 77%, de 2.5 el 53% y de 3.5 el 31%).

**Medición.** 12,911 partidos de cinco ligas, 2019-20 a 2026-27, cada uno solo con lo de antes. El % sale de la línea de cierre. `scripts/medicion/razonamiento.js`.

| | Jugadas | Decía | Pasó |
|---|---|---|---|
| Todas las de 55%+ y 75¢ o menos | 32,607 | 64.4% | 65.2% |
| **La que escoge** | **5,280** | **64.9%** | **66.6%** |

**«Menos de 2.5» quedó fuera.** Con 2 razones a favor (los dos vienen con pocos goles) decía 62.4% y pasó 52.2% en 389 partidos, z −4.1; por debajo en 6 de 8 temporadas.
Con 0 o 1 razones sí cumple. «Menos de 3.5» no tiene ese problema (68.0% → 67.1%). Como se quitó mirando estos mismos datos, el 66.6% sale un poco inflado: con ella era 65.7%.

**Conclusión.** Acierta lo que dice su %: se puede confiar en el número. Las razones EXPLICAN la jugada, no le suben el %: con más razones no sube parejo (2: 65.9%, 3: 68.4%, 4: 65.9%).

**Sin medir:** las bajas (no están en esos datos), los otros deportes, y los precios de Kalshi de verdad (se supuso 1.5¢ por encima del %).

**Ambos anotan (17-dic-2026).** Kalshi lo vende (serie `…BTTS`, a 90 minutos), así que entró a la regla. Medido igual: «Ambos anotan» con la regla decía 60.3% y pasó 59.7% (595), cumple.
«Ambos anotan: no» con 2 razones o más decía 58.8% y pasó 52.1% (357, z −2.6): el mismo problema que «Menos de 2.5», queda fuera. Con «Más de 3.5» y «Ambos anotan» dentro,
lo que escoge es 5,506 jugadas: decía 64.8% y pasó 66.4%.

**Goles de cada equipo (17-dic-2026).** Kalshi vende «X over 0.5/1.5 goals» (serie `…TEAMTOTAL`). Del precio salen bien: «local mete gol» decía 66.6%
y pasó 66.9% (4,776), «local mete 2 o más» 63.0 → 64.2 (2,563), «visita mete gol» 64.8 → 67.2 (6,864), «visita mete 2 o más» 62.1 → 64.3 (1,249).
Con la regla (las razones de goles, lado «+2.5»): 68.5 → 70.6 (350), 69.3 → 69.6 (135), 67.6 → 71.2 (624) y 70.1 → 71.1 (45). Entran.
Con todo dentro, lo que escoge es 5,787 jugadas: decía 65.9% y pasó 67.8%.

**La mejor de todas (`mejorDeTodas`, `escoger`).** Mira los juegos de 24 horas. Entre las que se sostienen a 70¢ o menos, las mejor pagadas (a 1¢ de la mejor) y de esas la más probable.
Medido sin el precio de Kalshi (no hay histórico): la más probable de cada día hasta 70¢ decía 65.0% y acertó 67.6% (929 días); hasta 75¢, 69.5% y 71.3% (1,040 días). Solo fútbol.

**Valor desde 40%.** La cuota infla al no favorito: los que decían 27.5% ganaron 24.8%, los de 32.5% ganaron 30.3%, y «no favorito o empate» de 32.6% pasó 29.5%. Marcar valor ahí era engañoso
(17-dic-2026: «Bremen o empate» 32% a 28¢ salía 1.07). De 40% para arriba cumple.
