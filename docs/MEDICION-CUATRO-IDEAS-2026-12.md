# Cuatro ideas de ChatGPT: wOBA/wRC+, xERA, zurdos y derechos (MLB) y eficiencia por posesión (NBA)

Medido el 21-dic-2026. **Ninguna pasa. No cambió nada en la app.**

Tres ya tenían una prueba vieja con otro nombre en `backtests/` (contacto xwOBA, Statcast del abridor y lineup zurdo/derecho): pocas temporadas y contra la fórmula vieja.
Aquí se repiten con seis temporadas y contra la fórmula de noviembre, que ya lleva K-BB%.

**Reglas fijadas antes de correr.** Ajustar solo con temporadas anteriores y probar en la siguiente. MLB (cuatro comparaciones principales): z ≤ −2.25, mejor en 4 de 5
temporadas y sin bajar los aciertos. NBA: z ≤ −2, mejor en 4 de 5 y sin bajar los aciertos. Pérdida = qué tan lejos quedó el % de lo que pasó; negativo = mejora.

## MLB: quién gana (10,276 juegos de prueba, 2022-2026)

Fórmula de hoy, con los pesos vueltos a ajustar: pérdida 0.6782, 56.9% de aciertos. Mercado (cierre): 0.6733, 57.9%.

| Idea | Pérdida (milésimas) | z | Aciertos | Mejor en | Veredicto |
|---|---|---|---|---|---|
| **wOBA agregado** | +0.12 | +0.8 | +4 juegos | 3 de 5 | no pasa |
| wOBA en vez de carreras por juego | −0.09 | −0.3 | +5 | 2 de 5 | informativo |
| **wRC+ agregado** (wOBA con parque) | +0.06 | +0.4 | 0 | 2 de 5 | no pasa |
| wRC+ en vez de carreras por juego | −0.15 | −0.5 | +22 | 3 de 5 | informativo |
| **xwOBA en contra del abridor, agregado** | +0.14 | +1.6 | −2 | 1 de 5 | no pasa |
| xwOBA + temporada anterior | +0.15 | +1.2 | +11 | 2 de 5 | informativo |
| xwOBA en vez de ERA | +0.18 | +1.1 | −10 | 2 de 5 | informativo |
| **Zurdos/derechos como lo hace la app** (×0.90 a ×1.10) | −0.01 | −0.1 | −1 | 3 de 5 | no pasa |
| Contra esa mano, jalado a la liga (1,000 turnos) | +0.12 | +1.5 | −19 | 2 de 5 | informativo |

- Sumadas al precio de cierre, ninguna le agrega nada (z entre +1.2 y +1.9, todas en contra).
- **Por qué:** wOBA y carreras por juego dicen casi lo mismo (correlación 0.91), y el xwOBA en contra ya está en buena parte en el K-BB% (0.71).
- **Zurdos y derechos:** el ajuste que ya usa la app ni ayuda ni estorba. Con los pesos fijos de la app: +0.03 milésimas, z +0.1, +5 juegos. Se queda como está.
- **Carreras de cada equipo** (lo que usa el total; 20,552 casos, informativo): ajuste por mano z −0.7; wOBA junto a las carreras z −1.6, mejor en 4 de 5. Apunta bien, pero no llega.
- **Control del método:** quitar el K-BB% empeora 1.57 milésimas (z +2.3) y pierde 103 aciertos. La prueba sí detecta un dato que sirve.

El xERA de Savant es el xwOBA en contra pasado a escala de ERA; no se consigue su valor de cada fecha, así que se midió el xwOBA, por semanas ya cerradas.

## NBA: eficiencia por posesión (6,210 juegos de prueba, 2021-22 a 2025-26)

Mismo motor del Modelo OVA (correlación 0.9999 con el de la app), pero aprendiendo del margen por 100 posesiones y no del margen en puntos. Modelo OVA sin ESPN: 0.6177, 65.9%. Mercado: 0.5928, 68.1%.

| Idea | Pérdida (milésimas) | z | Aciertos | Mejor en |
|---|---|---|---|---|
| Eficiencia en vez de puntos | +0.26 | +1.7 | −4 juegos | 1 de 5 |
| OVA + eficiencia | +0.42 | +2.9 | −2 | 0 de 5 |
| OVA + ataque y defensa por 100 | +1.05 | +2.9 | −9 | 2 de 5 |
| Ataque y defensa solos | +3.80 | +4.4 | −19 | 1 de 5 |

El margen en puntos ya trae casi todo: para saber quién gana, el ritmo cambia poco la diferencia. Sobre el precio tampoco agrega (z +0.5). Es distinto de lo medido en `MEDICION-MEJORAS-2026-11.md` (ritmo sobre el total).

## Lo que podría estar mal

- Los pesos de wOBA son un promedio fijo de varias temporadas, no los de cada año; el cambio es de milésimas.
- El wRC+ es una versión propia: el factor de parque sale de las carreras en casa y fuera de temporadas anteriores (2021 va sin parque).
- Contra zurdos y derechos se mira la mano del abridor, como la app; el equipo de hoy (quién batea) no entra. El lineup se midió en `MEDICION-FORMULA-PROPIA-MLB-2026-11.md` y tampoco pasó.
- La base reajusta los pesos cada año; la app los lleva fijos.
- Las posesiones de la NBA son la estimación de ESPN; faltan en 44 de 7,293 juegos.

## Datos y cómo repetirlo

- Ramas `datos-pa-mlb-2021` … `datos-pa-mlb-2026`: turnos al bate de cada juego contra zurdo y derecho (API de MLB) y xwOBA por lanzador y semana (Savant). Los dos cuadran: 1,097,198 turnos contra 1,097,197.
- `scripts/medicion/bajar_pa_mlb.js`, `scripts/medicion/ofensiva_mlb.py` (con las ramas `lu-S2021` … `lu-S2026`) y `scripts/medicion/eficiencia_nba.py` (ramas `resultados-nba-mia` y `datos-resumenes`).
