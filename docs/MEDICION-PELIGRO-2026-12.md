# El peligro: fútbol, NBA, NFL y NHL (24-dic-2026)

Pedido de Osvaldo: «necesitamos cubrir esa parte, el xG, el peligro». El 27-nov no había de dónde sacarlo al día. Sí hay: ESPN lo da por equipo en
`sports.core.api.espn.com/v2/sports/soccer/leagues/<liga>/events/<id>/competitions/<id>/competitors/<equipo>/statistics` (`expectedGoals`, `bigChanceCreated`),
no en el resumen del partido. Está desde la temporada **2026-27**; de 2022-23 a 2025-26 no lo tiene. 8 competencias.

**Sin dato no es cero.** 7 de 744 partidos de liga traen xG 0 y 0 con tiros y hasta goles (Real Madrid 4-1 Sevilla). Van como «sin dato».

## ¿Sube los aciertos? No, por ahora

Motor real (`dcAjustar`, dos temporadas de historial), cada partido solo con lo de antes. 744 partidos de las 5 ligas, 1-ago a 24-dic-2026.

| Peso de los goles | Pérdida 1X2 | Aciertos | t |
|---|---|---|---|
| 1 (app hoy) | 0.9805 | 400 (53.8%) | |
| 0.75 | 0.9795 | 397 | 0.92 |
| 0.5 | 0.9794 | 396 (53.2%) | 0.50 |
| 0.25 | 0.9803 | 400 | 0.09 |
| 0 (solo xG) | 0.9819 | 399 | −0.32 |

Afina el % un pelo y no acierta más: lo mismo que en `MEDICION-XG-FUTBOL-2026-11.md`. Los pesos solo se miraron; el 0.5 venía escogido de aquella medición.
Compite en la liga como «Modelo OVA + xG» (mitad y mitad). No entra a la mezcla, al consenso ni sube solo a titular.

## ¿Sirve para leer? Sí

¿Qué hizo cada equipo en su partido siguiente según la distancia entre goles y ocasiones hasta ese día? (8 partidos o más jugados)

| Goles menos lo que crea | Casos | Metía | Creaba | Metió después |
|---|---|---|---|---|
| −0.4 o menos (perdona) | 66 | 0.98 | 1.55 | **1.33** |
| entre −0.15 y 0.15 | 253 | 1.45 | 1.43 | 1.48 |
| +0.4 o más (le sale todo) | 87 | 2.40 | 1.80 | **1.99** |

| Le meten menos lo que le crean | Casos | Le metían | Le creaban | Le metieron después |
|---|---|---|---|---|
| −0.4 o menos (se salva) | 80 | 1.08 | 1.64 | **1.57** |
| entre −0.15 y 0.15 | 272 | 1.48 | 1.46 | 1.44 |
| +0.4 o más (castigado) | 76 | 2.24 | 1.65 | **1.83** |

El que perdona mejora y al que le sale todo baja: el siguiente partido se acerca a lo que crea. Por eso la lectura lo dice desde 0.4 de diferencia.

## NBA, NFL y NHL

Osvaldo lo pidió «también para las demás apps». Ahí no hay xG para los tres, así que se compara lo que anotó con lo que **debió** según lo que produjo:

- **NBA** (5,733 juegos, 2022-23 a dic-2026): canastas de 2 metidas, más triples y libres **tirados** al % de la liga.
- **NFL** (1,839 juegos, 2020 a dic-2026): −5.50 + 0.0552 × yardas + 0.452 × primeros intentos (recta ajustada solo con 2020-2022).
- **NHL** (4,536 juegos, 2023 a dic-2026): tiros a puerta × el % de la liga, sin el gol del shootout.

| | Se aparta | Casos | Hacía | Debía | Hizo después |
|---|---|---|---|---|---|
| NBA anota | −3 o menos | 408 | 109.8 | 113.8 | 111.2 |
| NBA anota | +3 o más | 883 | 118.0 | 114.1 | 115.8 |
| NBA recibe | −3 o menos | 201 | 111.0 | 114.8 | 113.7 |
| NBA recibe | +3 o más | 378 | 118.6 | 114.9 | 115.6 |
| NFL anota | −3 o menos | 195 | 17.5 | 21.8 | 19.4 |
| NFL anota | +3 o más | 410 | 28.0 | 23.6 | 25.5 |
| NFL recibe | −3 o menos | 220 | 18.8 | 22.9 | **22.4** |
| NFL recibe | +3 o más | 394 | 26.7 | 22.1 | 24.1 |
| NHL mete | −0.35 o menos | 1,023 | 2.55 | 3.07 | **2.81** |
| NHL mete | +0.35 o más | 1,062 | 3.56 | 3.00 | **3.16** |
| NHL recibe | −0.35 o menos | 899 | 2.58 | 3.09 | **2.97** |
| NHL recibe | +0.35 o más | 1,061 | 3.51 | 3.00 | **3.12** |

De lo que se aparta se queda: NBA 54-58% (meter triples también es talento), NFL 61% en ataque y 27% en defensa, NHL 33% y 26%.

**¿Acierta más el ganador?** Rating de margen propio, juego a juego, no el motor de la app:

| Peso de los puntos | NBA (5,416) | NFL (1,386) | NHL (4,256) |
|---|---|---|---|
| 1 | 3,556 | 896 | 2,422 |
| 0.5 | 3,534 | 882 | 2,447 |
| 0 | 3,480 | 852 | 2,463 |

En NBA y NFL empeora: **no entra ningún competidor nuevo en la liga**. En NHL ayuda, y por eso el modelo ya usa los tiros desde octubre. Aquí solo explica.
Guion: `scripts/medicion/peligro/us.py`. Los umbrales de la app (NBA 3 puntos con 15 juegos, NFL 3 con 6, NHL 0.35 con 15) son los de la tabla. El de NBA se probó también en 2 y se subió a 3 porque con 2 salía en más de la mitad de los equipos.

## Lo que podría estar mal

- Los casos de la segunda tabla se repiten por equipo (el mismo equipo sale en varias jornadas): son menos casos independientes de los que parecen.
- No se controló el rival del partido siguiente.
- Es media temporada. Repetir al final, y comparar en la liga con 200 partidos.
- ESPN puede quitar el dato: el robot avisa si más de la mitad de la última semana viene sin él, y el vigilante si el archivo se queda viejo.

Guiones: `scripts/medicion/peligro/motor.js` y `scripts/medicion/peligro/hueco.js`.
