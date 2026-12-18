# Hándicap y puntos de cada equipo en NBA, NHL, NFL y MLB (17-dic-2026)

Pedido de Osvaldo: «revisa qué vende Kalshi fuera del ganador y el total, y mide las que tengan sentido». Kalshi vende por juego, en los cuatro
deportes, **hándicap** (`…SPREAD`: «Cleveland wins by over 5.5 points», muchas líneas) y **puntos de cada equipo** (`…TEAMTOTAL`: «Toronto over 2.5»).
También vende mitades, cuartos y periodos: no se midieron (los datos no tienen esos marcadores).

**Cómo.** `scripts/medicion/lineas_us.js` (igual que `razonamiento_us.js`, más las jugadas nuevas). El % sale solo del precio de cierre de DraftKings:
- NBA y NFL: la diferencia de puntos ~ normal con centro en la línea del hándicap y desvío 13.6 (NBA, medido: 13.57) y 13.5 (NFL); los puntos de
  cada equipo ~ normal con centro (total ± línea)/2 y desvío 11.2 (NBA, medido: 11.18) y 9.8 (NFL).
- NHL y MLB a ±1.5: el precio de DraftKings de esa línea, sin modelo. NHL, goles de cada equipo: Poisson con el ganador y el total.
- La regla de siempre (`decide`): hándicap con las razones de ese equipo; puntos de cada equipo con las del total.

**Del precio, todas las de 55%+ y 75¢ o menos** (decía → pasó):

| | Jugada | Jugadas | Decía | Pasó |
|---|---|---|---|---|
| NBA | Favorito gana por menos de la línea | 6,263 | 63.7% | 64.9% |
| NBA | No favorito con muchos puntos | 12,404 | 68.2% | 69.4% |
| NBA | Equipo más de (línea baja) | 16,799 | 64.8% | 65.2% |
| NBA | Equipo menos de (línea alta) | 12,404 | 66.2% | 65.8% |
| NHL | No favorito +1.5 | 4,938 | 64.0% | 64.6% |
| NHL | Equipo más de 2.5 | 7,473 | 63.5% | 63.5% |
| NHL | Equipo menos de 3.5 | 7,380 | 63.9% | 62.5% |
| NFL | No favorito con muchos puntos | 2,074 | 63.1% | 66.5% |
| NFL | Equipo más / menos | 4,148 y 4,148 | 63.3 / 68.3% | 64.4 / 69.4% |
| MLB | No favorito +1.5 | 5,579 | 60.4% | 61.1% |
| MLB | Equipo más de 3.5 (Poisson) | 12,285 | 63.9% | **57.2%** |

**Con la regla, todo junto (lo que escoge):** NBA 4,228 jugadas: decía 69.0% y pasó 70.2%. NHL 2,855: decía 64.2% y pasó 64.2%.
NFL 843: decía 66.5% y pasó 68.1%. MLB 3,046: decía 61.7% y pasó 61.3%.

**Conclusión.** Entran hándicap y puntos de cada equipo en NBA, NHL y NFL, y el ±1.5 de MLB. **No entran las carreras de cada equipo en MLB**:
con Poisson exageran mucho (las carreras vienen en racimos). El % se cumple; como siempre, no es ventaja sobre el precio.
Sin medir: NHL a ±2.5 (Kalshi la vende; no hay precio de DraftKings para comparar) y mitades, cuartos y periodos.
