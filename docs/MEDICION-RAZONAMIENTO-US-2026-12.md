# El razonamiento en NBA, NHL, NFL y MLB (17-dic-2026)

La misma regla de fútbol (`razones` y `decide` de `calculadora.js`, ver `MEDICION-RAZONAMIENTO-2026-12.md`), medida en los otros cuatro deportes antes de ponerla en OVA Uno.

**Cómo.** `scripts/medicion/razonamiento_us.js`. Cada juego solo con lo de antes de esa temporada: últimos 5, récord, casa y fuera, si jugó ayer y puntos. El % sale de la línea de cierre, sin el recorte.
Precio supuesto: 1.5¢ por encima del %. Datos: ramas `resultados-nba-6t`, `datos-nba-box`, `datos-nhl-nfl` y `cierres`.

| | Juegos | Jugadas que escoge | Decía | Pasó | z | La más probable de cada día (70¢ o menos) |
|---|---|---|---|---|---|---|
| NBA | 6,205 | 1,508 | 65.2% | 65.1% | −0.1 | 63.9% → 61.4% (607 días) |
| NHL | 5,922 | 1,780 | 62.7% | 62.8% | 0.0 | 63.4% → 62.2% (640) |
| NFL | 2,074 | 329 | 65.1% | 68.1% | 1.1 | 63.5% → 67.8% (118) |
| MLB | 9,866 | 2,260 | 61.9% | 61.2% | −0.8 | 63.6% → 63.6% (679) |

**Conclusión.** El % se cumple en los cuatro: ninguna diferencia pasa de lo que da la suerte. Las razones explican, no suben el %: escoger con razones acierta lo mismo que cualquier otra del mismo %
(NHL con 4 razones o más: 65.4% → 61.0%; NBA con 3: 65.8% → 68.4%; no hay patrón). No es ventaja sobre el precio: es un número de fiar.

**Sin medir:** las bajas (no están en esos datos) y los precios de Kalshi de verdad. De 2 razones a 4 no cambia nada, así que no se enseña «más razones = más segura».
