# El peligro (xG) en el fútbol (24-dic-2026)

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

## Lo que podría estar mal

- Los casos de la segunda tabla se repiten por equipo (el mismo equipo sale en varias jornadas): son menos casos independientes de los que parecen.
- No se controló el rival del partido siguiente.
- Es media temporada. Repetir al final, y comparar en la liga con 200 partidos.
- ESPN puede quitar el dato: el robot avisa si más de la mitad de la última semana viene sin él, y el vigilante si el archivo se queda viejo.

Guiones: `scripts/medicion/peligro/motor.js` y `scripts/medicion/peligro/hueco.js`.
