# ¿Sirve medir la motivación? (16-dic-2026)

Pregunta de Osvaldo: ¿se puede medir la motivación con datos y meterla en Tiempo de Ganar u OVA? «Motivación» aquí es lo que se juega cada equipo según la tabla de ESE día (solo con lo anterior): título, Champions, Europa o descenso todavía abiertos.

Datos: 14,006 partidos de las 5 ligas con cuota de cierre (2018-19 a 2025-26, sin la Ligue 1 2019-20), 2,244 en las últimas 6 fechas; modelo v22 desde 2020-21. NBA 2021-22 a 2025-26. Copas nacionales: 1,043 partidos con cuota de ESPN.

## Existe, y el precio ya la trae

| Últimas 6 fechas | Partidos | Ganó | Modelo OVA decía | Cierre decía |
|---|---|---|---|---|
| Con algo en juego vs sin nada | 450 | 48.4% | 40.8% (z +3.6) | 48.9% (z −0.2) |
| Peleando descenso vs quien no | 461 | 31.7% | 25.1% (z +3.4) | 29.5% (z +1.1) |
| Lo mismo, últimas 3 fechas | 196 | 37.8% | 26.6% (z +3.6) | 34.2% (z +1.1) |

Control: el de abajo no rinde de más a mitad de temporada (faltando 7-12, 13-19 o 20-28 fechas: −2.4, −0.4 y −3.2 puntos contra el modelo). Solo aparece al final.

## Fuera de muestra (se ajusta con temporadas anteriores, se prueba en la siguiente; 1,145 partidos)

| Base | Descenso: aciertos | Pérdida | Mejora |
|---|---|---|---|
| Solo modelo | 607 → 614 | −2.1 milésimas (z −1.3) | 4 de 4 |
| 65% mercado | 624 → 627 | −0.4 (z −1.0) | 1 de 4 |
| Solo mercado | 627 → 628 | +0.3 (z +0.7, peor) | 3 de 4 |

«Algo en juego» (cualquier meta): modelo 607 → 610, mejora 2 de 4; con mercado, nada.

**Decisión: no entra al %.** Las apps y Tiempo de Ganar parten del precio, que ya la trae: sumarla sería contarla dos veces. Candidato para el modelo solo: descenso en las últimas 6 fechas (empuje de 0.25 en log-odds), a probar como competidor en la liga de modelos desde abril. No pasa z todavía.

## Goles, NBA y copas

- Goles (Más 2.5): nadie se juega nada 59.2% vs 59.3% del precio; los dos se juegan algo 52.8% vs 53.4%. Nada.
- NBA, vivo contra eliminado (209): gana 81.8%, el precio decía 81.0%.
- Copas, el favorito (a 90 minutos): ganó 59.0%, el precio decía 58.6%. Favorito de visita de 65%+ (208): ganó 80.8% vs 78.1%; ganó o empató 94.7% vs 91.5%. El precio NO exagera al grande en la copa.
- De cuartos en adelante (76) el favorito ganó o empató 71.1% vs 80.6% (z −2.2): una de unas 20 comparaciones, puede ser azar.

## Cuidado

Las plazas de Champions/Europa se tomaron fijas y sin desempates ni casi ninguna sanción de puntos. En copas la cuota de ESPN no es seguro que sea la de cierre, y faltan muchos partidos chicos sin cuota. Calendario (Europa cerca) y titulares ausentes ya estaban medidos: `MEDICION-HUECOS-2026-11.md` y `MEDICION-FUTBOL-PENDIENTES-2026-11.md`.

Guiones: `scripts/medicion/motivacion.py`, `motivacion_control.py`, `motivacion_copa.py` (carpeta con `act.json` de `resultados-futbol-actual`, `v22.json` y `copas.json` de `resultados-futbol-pendientes`, `nba.json` de `resultados-nba-6t` y `box.json` de `datos-nba-box`).
