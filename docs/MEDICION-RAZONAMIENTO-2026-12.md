# El razonamiento de la Calculadora de valor (17-dic-2026)

Osvaldo pidió que la app haga sola el razonamiento: qué jugada, por qué, qué va en contra y cómo se pierde.

**Regla (`decide` en `calculadora.js`).** Entre las jugadas con precio: sale 55% o más, cuesta 75¢ o menos, no más de 3¢ por encima de su %, y tiene 2 razones
o más y más que las que hay en contra. Gana la de más razones a favor; si empatan, la más probable. Si ninguna pasa, dice que no.

**Razones (`razones`).** Últimos 5 de cada equipo, ataque contra defensa, tabla o récord, casa y fuera, titulares fijos o bajas que pesan, jugó ayer (NBA, NHL) y goles o puntos de sus últimos partidos.

**Medición.** 12,911 partidos de cinco ligas, 2019-20 a 2026-27, cada uno solo con lo de antes. El % sale de la línea de cierre. `scripts/medicion/razonamiento.js`.

| | Jugadas | Decía | Pasó |
|---|---|---|---|
| Todas las de 55%+ y 75¢ o menos | 32,607 | 64.4% | 65.2% |
| **La que escoge** | **5,556** | **64.8%** | **65.7%** |

Escoge jugada en 43% de los partidos. La diferencia con su % no es clara (z 1.4) y con más razones no sube de forma pareja (2: 64.6%, 3: 68.5%, 4: 65.9%).

**Conclusión.** Acierta lo que dice su %: se puede confiar en el número. Las razones EXPLICAN la jugada, no le suben el %: el precio ya las trae. No decir que «más razones = más seguro».

**Sin medir:** las bajas (no están en esos datos), los otros deportes, y los precios de Kalshi de verdad (se supuso 1.5¢ por encima del %).
