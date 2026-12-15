# Props de jugador en fútbol (14-dic-2026)

**Corrección a lo dicho en noviembre:** ESPN **sí** publica líneas de DraftKings por jugador en fútbol (`core.api` → `odds/100/propBets`).
Salen pocos días antes del partido: el 14-dic, a 85-135 h del partido, ya estaban los 10 de Italia y ninguno de Inglaterra, España ni Alemania.
Todos los partidos jugados en los 4 días anteriores en las 5 ligas y 3 de Champions que se miraron las tenían. La casa solo da el precio del Sí (`over`).

## Qué se midió

`scripts/medicion/props_futbol.js`, corrido en GitHub Actions. Precio de **apertura** (el «actual» de un partido ya jugado puede ser de en vivo)
contra lo que hizo el jugador en la alineación de ESPN. Solo los que jugaron. 978 partidos con líneas de las 5 ligas (284 de 2025-26 y 694 de
2026-27; otros 1,478 no tenían líneas guardadas), 56,028 líneas.

## Resultado, solo titulares

| Jugada | Líneas | Dice el precio | Pasó |
|---|---|---|---|
| Anota | 13,258 | 14.8% | 10.9% |
| 1+ tiro a puerta | 10,206 | 37.5% | 26.3% |
| 2+ tiros a puerta | 2,119 | 18.1% | 10.7% |
| 1+ asistencia | 12,147 | 12.3% | 8.0% |

1+ tiro a puerta por tramo: 50-60% → 39.3% · 60-70% → 50.2% · 70-80% → 61.7% · 80%+ → 70.4% (108 líneas).

La casa exagera en todos los tramos. Contando también a los suplentes que entraron es peor (anota: 15.7% → 9.2%).

## Corrección que usa la app

% = s(a·logit(precio) + b), ajustada en una temporada y probada en la otra. Mejora el error en las dos direcciones en las cuatro jugadas.

| Jugada | a | b | 25-26 → 26-27: dice / pasó | 26-27 → 25-26: dice / pasó |
|---|---|---|---|---|
| Anota | 1.094 | −0.259 | 11.4 / 11.0 | 10.2 / 10.6 |
| 1+ tiro a puerta | 0.962 | −0.618 | 26.7 / 26.6 | 25.5 / 25.6 |
| 2+ tiros a puerta | 1.222 | −0.456 | 10.1 / 10.2 | 13.2 / 12.4 |
| 1+ asistencia | 1.060 | −0.391 | 8.3 / 7.9 | 7.8 / 8.2 |

3+ tiros a puerta tiene pocas líneas y no se usa.

**Sesgo revisado:** en un partido ya jugado ESPN guarda una sola línea de tiros por jugador. Con el mismo precio de «anota», los de línea 1+
tuvieron un tiro a puerta casi igual de seguido que todos (por ejemplo 33.9% contra 34.4% y 54.4% contra 54.7%): la línea que queda no depende del resultado.

## Límites

- Vale para **titulares**. Antes de la alineación la app lo dice («si sale de titular») y después quita el % a los de banca.
- Se ajustó con el precio de apertura y la app usa el de ahora. No se midió la diferencia.
- Champions y copas usan la corrección de las 5 ligas: no están medidas aparte.
- El historial («4 de 5») es contexto: no se midió si agrega algo al precio corregido.
