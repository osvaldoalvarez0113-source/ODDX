# Movimiento de la línea, valor de la cuota y rachas: separadas y juntas (17-dic-2026)

Pregunta de Osvaldo: ¿hace falta resolver el movimiento de las líneas, el valor de las cuotas y las rachas de los equipos (día a día, semana por semana,
mes por mes) para acertar más? Ya estaban medidas por separado (`MEDICION-MOVIMIENTO`, `MEDICION-RECALIBRAR`, `MEDICION-MEMORIA`). Faltaba la racha por
**calendario** (ayer, semana, mes, temporada, seguidos), en **fútbol y MLB**, y **las tres juntas**.

`scripts/medicion/tres_cosas.py`, 32,965 juegos. Regla fijada antes de correr: pesos escogidos en una mitad de las temporadas y probados en la otra; pasa
con t ≥ 2 en las dos direcciones y sin perder aciertos.

## Veredicto: no pasa ninguna, ni juntas

| | Juegos | Solo con rachas | Solo con el precio de cierre | Precio + rachas | Precio + todo |
|---|---|---|---|---|---|
| NBA | 5,370 | 65.2% | 68.7% | 68.5% | 68.4% (sin movimiento) |
| NHL | 4,716 | 57.9% | 60.1% | 60.1% | 59.1% (de 59.3% en 3,574) |
| NFL | 1,287 | 64.5% | 68.5% | 68.8% | 69.1% (sin movimiento) |
| MLB | 9,058 | 55.2% | 56.7% | 56.7% | 56.2% (de 56.5% en 6,772) |
| Fútbol | 12,534 | 51.5% | 53.9% | 53.8% | 53.7% (sin movimiento) |

- **Las rachas sí dicen algo, pero menos que el precio** (de 1.5 a 4 puntos menos), y el precio ya las trae: sumadas no agregan. En fútbol la racha del mes
  empeora el % en las dos direcciones (t −2.5 y −2.4).
- **NFL** queda a favor (+4 y +8 aciertos de 1,287) pero no se distingue de la suerte (t −0.5 a 0.4).
- **El movimiento ayuda solo si miras el precio de la mañana:** pasar del precio de apertura al de cierre da +42 aciertos de 3,574 en NHL y +50 de 6,772 en
  MLB. Con el precio de cierre en la mano, saber cuánto se movió no agrega nada.
- Sin movimiento en NBA y fútbol (no hay apertura guardada de todas las temporadas) y en NFL (menos de 500 juegos con las dos).

**En la práctica:** lo único que sube aciertos de las tres es escoger con el precio de ahora, lo más cerca posible del juego. No cambia el modelo.

## Tablas

(Mejora de la pérdida en milésimas; + = mejor.)

## NBA · 5370 juegos, temporadas 2021 a 2025 (mitades: 2021-2023 y 2024-2025)

Escogiendo SOLO con rachas (las 6 juntas, más la localía): **65.2%** de aciertos. Escogiendo solo con el precio de cierre: **68.7%**.

| Qué se le suma al precio | Prueba 1 (milésimas) | Prueba 2 | Aciertos | ¿Pasa? |
|---|---|---|---|---|
| racha: ayer | -0.57 (t -1.3) | -0.57 (t -1.8) | 68.7% → 68.6% (-8) | no |
| racha: semana | -0.86 (t -1.9) | -1.07 (t -2.1) | 68.7% → 68.5% (-12) | no |
| racha: mes | -0.45 (t -1.3) | -0.48 (t -1.5) | 68.7% → 68.6% (-9) | no |
| racha: temporada | -0.16 (t -1.2) | -0.35 (t -0.9) | 68.7% → 68.8% (+4) | no |
| racha: seguidos | -0.58 (t -1.6) | -0.70 (t -1.7) | 68.7% → 68.5% (-13) | no |
| racha: mes_dif | -0.19 (t -1.9) | -0.70 (t -1.2) | 68.7% → 68.6% (-5) | no |
| **las 6 rachas juntas** | -0.09 (t -0.1) | -0.79 (t -0.9) | 68.7% → 68.5% (-14) | no |
| valor de la cuota (estirar o encoger el %) | +0.13 (t +1.1) | -0.15 (t -0.4) | 68.7% → 68.7% (+0) | no |
| **cuota y rachas juntas** | -0.19 (t -0.2) | -0.82 (t -1.0) | 68.7% → 68.4% (-18) | no |

## NHL · 4716 juegos, temporadas 2022 a 2026 (mitades: 2022-2023 y 2024-2026)

Escogiendo SOLO con rachas (las 6 juntas, más la localía): **57.9%** de aciertos. Escogiendo solo con el precio de cierre: **60.1%**.

| Qué se le suma al precio | Prueba 1 (milésimas) | Prueba 2 | Aciertos | ¿Pasa? |
|---|---|---|---|---|
| racha: ayer | +0.03 (t +0.4) | -0.02 (t -0.1) | 60.1% → 60.1% (-1) | no |
| racha: semana | +0.01 (t +0.1) | +0.00 (t +0.0) | 60.1% → 60.2% (+5) | no |
| racha: mes | +0.26 (t +1.6) | -0.40 (t -0.5) | 60.1% → 59.8% (-15) | no |
| racha: temporada | -0.13 (t -0.8) | -0.23 (t -0.8) | 60.1% → 60.0% (-4) | no |
| racha: seguidos | +0.03 (t +0.1) | +0.08 (t +0.4) | 60.1% → 60.0% (-4) | no |
| racha: mes_dif | +0.39 (t +1.3) | -0.11 (t -0.1) | 60.1% → 60.1% (+0) | no |
| **las 6 rachas juntas** | +0.12 (t +0.1) | -0.12 (t -0.1) | 60.1% → 60.1% (-3) | no |
| movimiento de la línea (3574 juegos) | +0.07 (t +0.2) | +0.11 (t +0.4) | 59.3% → 59.3% (+0) | no |
| valor de la cuota (estirar o encoger el %) | -0.32 (t -0.7) | -0.06 (t -1.0) | 59.3% → 59.3% (+0) | no |
| **las tres cosas juntas** | -1.21 (t -0.8) | +0.17 (t +0.1) | 59.3% → 59.1% (-5) | no |
| con el precio de APERTURA: las 6 rachas | +0.16 (t +0.3) | -0.33 (t -0.3) | 58.2% → 58.3% (+3) | no |
| con el precio de APERTURA: saber el movimiento | +3.01 (t +1.9) | +2.21 (t +1.3) | 58.2% → 59.4% (+42) | no |

## NFL · 1287 juegos, temporadas 2020 a 2026 (mitades: 2020-2022 y 2023-2026)

Escogiendo SOLO con rachas (las 6 juntas, más la localía): **64.5%** de aciertos. Escogiendo solo con el precio de cierre: **68.5%**.

| Qué se le suma al precio | Prueba 1 (milésimas) | Prueba 2 | Aciertos | ¿Pasa? |
|---|---|---|---|---|
| racha: ayer | +0.42 (t +0.4) | +0.50 (t +0.4) | 68.5% → 68.5% (+1) | no |
| racha: semana | +0.56 (t +1.1) | -0.41 (t -0.2) | 68.5% → 68.4% (-1) | no |
| racha: mes | +2.73 (t +1.2) | +1.72 (t +0.6) | 68.5% → 69.2% (+9) | no |
| racha: temporada | -0.34 (t -1.7) | -2.16 (t -0.8) | 68.5% → 68.5% (+1) | no |
| racha: seguidos | +0.65 (t +0.4) | +0.77 (t +0.5) | 68.5% → 68.5% (+1) | no |
| racha: mes_dif | +0.20 (t +1.0) | -0.50 (t -0.3) | 68.5% → 68.1% (-5) | no |
| **las 6 rachas juntas** | -2.10 (t -0.4) | +0.82 (t +0.2) | 68.5% → 68.8% (+4) | no |
| valor de la cuota (estirar o encoger el %) | +0.64 (t +0.8) | -0.03 (t -0.0) | 68.5% → 68.5% (+0) | no |
| **cuota y rachas juntas** | -2.73 (t -0.5) | +1.55 (t +0.4) | 68.5% → 69.1% (+8) | no |

## MLB · 9058 juegos, temporadas 2023 a 2026 (mitades: 2023-2024 y 2025-2026)

Escogiendo SOLO con rachas (las 6 juntas, más la localía): **55.2%** de aciertos. Escogiendo solo con el precio de cierre: **56.7%**.

| Qué se le suma al precio | Prueba 1 (milésimas) | Prueba 2 | Aciertos | ¿Pasa? |
|---|---|---|---|---|
| racha: ayer | -0.09 (t -0.4) | +0.04 (t +1.0) | 56.7% → 56.7% (+0) | no |
| racha: semana | -0.22 (t -1.0) | -0.13 (t -1.2) | 56.7% → 56.8% (+6) | no |
| racha: mes | -0.05 (t -0.5) | -0.04 (t -0.6) | 56.7% → 56.7% (+3) | no |
| racha: temporada | -0.10 (t -1.0) | -0.19 (t -1.0) | 56.7% → 56.7% (+4) | no |
| racha: seguidos | -0.30 (t -1.0) | -0.09 (t -1.5) | 56.7% → 56.7% (-2) | no |
| racha: mes_dif | -0.01 (t -0.1) | +0.02 (t +0.5) | 56.7% → 56.7% (+3) | no |
| **las 6 rachas juntas** | -0.72 (t -1.7) | -0.52 (t -1.6) | 56.7% → 56.7% (-2) | no |
| movimiento de la línea (6772 juegos) | -0.01 (t -0.3) | -0.01 (t -0.1) | 56.5% → 56.5% (-3) | no |
| valor de la cuota (estirar o encoger el %) | +0.00 (t +0.6) | -0.04 (t -0.2) | 56.5% → 56.5% (+0) | no |
| **las tres cosas juntas** | -1.55 (t -1.8) | -0.14 (t -0.3) | 56.5% → 56.2% (-24) | no |
| con el precio de APERTURA: las 6 rachas | -1.49 (t -1.7) | -0.09 (t -0.2) | 55.9% → 56.0% (+2) | no |
| con el precio de APERTURA: saber el movimiento | +2.91 (t +2.9) | +1.66 (t +1.3) | 55.9% → 56.7% (+50) | no |

## Fútbol (5 ligas) · 12534 juegos, temporadas 1819 a 2627 (mitades: 1819-2122 y 2223-2627)

Escogiendo SOLO con rachas (las 6 juntas, más la localía): **51.5%** de aciertos. Escogiendo solo con el precio de cierre: **53.9%**.

| Qué se le suma al precio | Prueba 1 (milésimas) | Prueba 2 | Aciertos | ¿Pasa? |
|---|---|---|---|---|
| racha: ayer | -0.23 (t -1.1) | -0.07 (t -1.6) | 53.9% → 53.8% (-14) | no |
| racha: semana | -0.31 (t -1.5) | -0.21 (t -1.7) | 53.9% → 53.9% (-5) | no |
| racha: mes | -0.65 (t -2.5) | -0.63 (t -2.4) | 53.9% → 53.8% (-18) | no |
| racha: temporada | -0.07 (t -2.1) | -0.33 (t -1.1) | 53.9% → 53.8% (-11) | no |
| racha: seguidos | -0.24 (t -1.6) | -0.24 (t -1.5) | 53.9% → 53.8% (-9) | no |
| racha: mes_dif | -0.33 (t -2.6) | -0.63 (t -1.8) | 53.9% → 53.8% (-7) | no |
| **las 6 rachas juntas** | -0.40 (t -1.0) | -0.38 (t -0.9) | 53.9% → 53.8% (-18) | no |
| valor de la cuota (estirar o encoger el %) | +0.29 (t +3.1) | -0.58 (t -1.0) | 53.9% → 53.9% (+0) | no |
| **cuota y rachas juntas** | -0.14 (t -0.3) | -0.63 (t -1.0) | 53.9% → 53.7% (-23) | no |
