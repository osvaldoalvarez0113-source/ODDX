# ¿Cuánto cambia el juego si uno se va arriba? NHL y NFL (24-dic-2026)

Para el guion del lector (`lectorus.js`). NBA no hace falta: ya está medida (`MEDICION-EN-VIVO-US-2026-12.md`, `relojus.js`).

**Cuenta:** % de ganar = Φ(a · probit(% del precio de cierre) + b · ventaja), con la ventaja al descanso en NFL y tras el primer periodo en NHL.
**Datos:** marcador por periodo de ESPN y precio de cierre de la rama `datos-nhl-nfl`. NFL 2,085 juegos (se ajusta hasta 2021 y se prueba en 2022-2026). NHL 5,257 (se ajusta hasta la 2024-25 y se prueba en 2025-26 y 2026-27). Guion: `scripts/medicion/guion_us.py`.

| | Error (Brier) solo con el precio | Con la ventaja | a y b con todo |
|---|---|---|---|
| NFL | 0.2105 | 0.1621 | 0.830 y 0.0834 |
| NHL | 0.2444 | 0.2098 | 0.930 y 0.4407 |

En la prueba (desde el favorito, con lo ajustado en las viejas):

| | Dice | Pasó | Juegos |
|---|---|---|---|
| NFL, favorito 7 abajo | 38% | 46% | 56 |
| NFL, favorito 7 arriba | 85% | 76% | 110 (z −2.7) |
| NHL, favorito 1 abajo | 40% | 38% | 258 |
| NHL, favorito 1 arriba | 74% | 73% | 292 |

- NHL cumple bien. En NFL lo ajustado en las viejas se pasaba en las temporadas nuevas; por eso la app usa el ajuste con todas, que es más suave. Ese ajuste final no está probado fuera de muestra.
- Es solo para explicar («si va 7 arriba al descanso, sube a…»): no toca el % de antes del juego ni la regla.
