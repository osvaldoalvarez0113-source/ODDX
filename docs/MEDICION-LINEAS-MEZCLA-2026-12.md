# ¿El 35% del Modelo OVA mejora las líneas? NFL, NHL y goles de fútbol (17-dic-2026)

Sigue a [`MEDICION-HANDICAP-NBA-2026-12.md`](MEDICION-HANDICAP-NBA-2026-12.md). En «Lo más probable», goles, totales y hándicap salen de
65% mercado + 35% Modelo OVA. Aquí se midió si ese 35% mejora el %.

`node scripts/medicion/lineas_mezcla.js <carpeta>`: arma cada jugada con el **mismo código del robot** (`jugadas.js`, `lineasModelo`,
`modelo-nhl.js` con tiros a puerta, `modelo-nfl.js` + FPI de ESPN, motor de `futbol.html`), prediciendo cada juego solo con lo anterior y
con el precio de cierre. NFL 2020-2026 (sin 2019, que trae líneas en vivo), NHL 2021-22 a 2026-27, fútbol 2020-21 a 2026-27 (5 ligas).

**Regla fijada antes de correr** (la de NBA): el 35% se queda solo si baja la pérdida log contra «solo mercado» en la mayoría de las
temporadas y en las dos mitades.

| Jugada | Juegos | Con 35% de OVA (milésimas, + = peor) | z | Temporadas peor | Aciertos: solo mercado → mezcla | Veredicto |
|---|---|---|---|---|---|---|
| NFL hándicap | 1,717 | +3.46 | +2.7 | 7 de 7 | 897 → 863 | no pasa |
| NFL hándicap alterno | 1,731 | +1.31 | +1.2 | 5 de 7 | 1,265 → 1,265 | no pasa |
| NFL Más/Menos | 1,735 | +3.35 | +2.4 | 6 de 7 | 843 → 840 | no pasa |
| NFL Más/Menos alterno | 1,729 | +3.07 | +2.3 | 6 de 7 | 1,136 → 1,136 | no pasa |
| **NHL hándicap ±1.5** | 5,563 | **−0.68** | −1.2 | 2 de 5 | 3,498 → 3,498 | **se queda** |
| NHL Más/Menos | 5,530 | +0.23 | +0.6 | 3 de 5 | 2,940 → 2,921 | no pasa |
| Fútbol Más/Menos 1.5 | 11,186 | +1.22 | +3.1 | 5 de 7 | 8,659 → 8,660 | no pasa |
| Fútbol Más/Menos 2.5 | 11,186 | +1.97 | +4.2 | 7 de 7 | 6,581 → 6,525 | no pasa |
| Fútbol Más/Menos 3.5 | 11,186 | +1.64 | +3.5 | 7 de 7 | 7,723 → 7,722 | no pasa |
| Fútbol Ambos anotan | 11,186 | +0.69 | +1.9 | 6 de 7 | 6,304 → 6,253 | no pasa |

- **NHL hándicap** pasa por poco: mejora en 3 de 5 temporadas y en las dos mitades (−0.42 y −0.91), y el peso ajustado en una mitad mejora
  en la otra (−0.83 y −0.42). Los aciertos quedan iguales. Sin los tiros a puerta no pasaba (+0.90): los tiros son los que aportan.
- **NHL Más/Menos** es casi neutro; no pasa la regla, pero tampoco hace mucho daño.
- Cuando OVA y el mercado escogen distinto, OVA gana menos de la mitad en todas las líneas principales: NFL hándicap 221 de 501, NFL total
  181 de 365, NHL total 506 de 1,113, fútbol 2.5 1,043 de 2,283, Ambos anotan 1,078 de 2,316.
- Mejor peso de OVA en NFL y en fútbol 2.5 / 3.5: **0** en las dos mitades.

## Qué cambia

Totales y hándicap de NFL, Más/Menos de NHL y goles de fútbol (1.5, 2.5, 3.5 y Ambos anotan): solo el mercado. Siguen igual el hándicap de
NHL, el **gane** de todos los deportes y MLB (medido después: `MEDICION-LINEAS-MLB-2026-12.md`). En fútbol, si un partido no tiene precio, queda el Modelo OVA solo.

## Qué podría estar mal

- En vivo, la liga dice lo contrario en fútbol: en 624 jugadas la mezcla va mejor que el mercado (−3.5 milésimas). Son varias jugadas de los
  mismos partidos y de tres semanas; pesan más las 11,186 de siete temporadas. NFL y NHL en vivo van como la historia.
- Se usó el precio de cierre; el robot guarda el de hasta 30 minutos antes.
- Sin bajas de jugadores ni viento. Fútbol solo en las 5 ligas: Champions y copas no se midieron.
- Aparte: las líneas alternas pegan más de lo que dice el mercado «estirado» con la normal (NFL 73.1% contra 70.2%, NBA 69.3% contra 66.8%).
  El ancho que usa la app es el del modelo, no el de la línea. Queda para medir.
