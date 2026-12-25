# El peligro en MLB: hits y bases contra carreras (25-dic-2026)

Lo mismo que en fútbol, NBA, NFL y NHL (`MEDICION-PELIGRO-2026-12.md`): lo que anotó un equipo contra lo que **debió** anotar. En béisbol lo que debió sale de hits, dobles, triples, jonrones y bases por bolas (fórmula BaseRuns), sin contar cuándo cayeron. La escala (1.0063) se fijó con 2021 y 2022; lo demás se prueba en 2023 a 2026. Cada juego usa solo lo jugado en días anteriores.

La fórmula cuadra: el error de la liga entera es de 0.03 carreras por juego o menos en las 6 temporadas, y el de cada equipo al final, de 0.1.

## ¿Se corrige? Casi todo

Equipos con 20 juegos o más; «después» es lo que hicieron en el juego siguiente.

| | Se aparta | Casos | Hacía | Debía | Hizo después |
|---|---|---|---|---|---|
| Anota | −0.25 o menos | 1,606 | 3.97 | 4.31 | **4.30** |
| Anota | +0.25 o más | 1,995 | 4.96 | 4.55 | **4.56** |
| Recibe | −0.25 o menos | 1,518 | 4.19 | 4.54 | **4.63** |
| Recibe | +0.25 o más | 2,315 | 4.89 | 4.52 | **4.59** |

Desde 0.25 sale cerca de una de cada 10 veces por lado. Con 40 juegos o más pasa parecido, aunque anotar de más se corrige un poco menos (se queda 18%).

## ¿Acierta más el ganador? No se distingue

8,487 juegos, 2023 a 2026, con un rating de margen propio (no el motor de la app):

| Peso de las carreras | Aciertos | Pérdida |
|---|---|---|
| 1 | 4,702 (55.4%) | 0.6836 |
| 0.5 | 4,720 (55.6%) | 0.6829 |
| 0 (solo lo que debió) | 4,691 (55.3%) | 0.6830 |

18 aciertos de diferencia en 8,487 juegos no dicen nada. Concuerda con `MEDICION-CUATRO-IDEAS-2026-12.md`, donde el wOBA no pasó. **No entra al %** ni cuenta como razón a favor o en contra: solo explica.

## Lo que podría estar mal

- El mismo equipo sale en muchos días seguidos: los 1,606 casos son 45 equipos-temporada. Hay menos prueba de la que parece.
- No se controló el rival, el abridor ni el parque del juego siguiente.
- El umbral de 0.25 se escogió mirando estos mismos números.

Guion: `scripts/medicion/peligro/mlb.py`. Datos: ramas `datos-pa-mlb-2021` a `2026`.
