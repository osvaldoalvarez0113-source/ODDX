# Fútbol en vivo: ¿qué cambia de verdad cuando empieza el juego? (15-dic-2026)

Idea de Osvaldo: al empezar el partido muere el análisis de antes; viendo cómo juegan (gol temprano, un equipo atacando, el favorito perdiendo) se puede
pensar otro pick. ¿Se puede medir?

**Datos:** 725 partidos jugada por jugada de ESPN (rama `historial-espn`, 19-oct a 14-dic-2026, 10 ligas y copas europeas; el marcador reconstruido
cuadra en los 725), 2,221 goles y 20,376 tiros con posición. 397 tienen la línea del mercado de antes del juego.

**El «reloj»:** goles esperados de cada equipo según esa línea × la parte de los goles que falta por caer a ese minuto + el marcador de ahora.

## Lo que sí cambia

| Situación | Pasó | Antes del juego | El reloj decía |
|---|---|---|---|
| Gol antes del 15 → Más 2.5 | **77%** (248) | 57% | 76% |
| 0-0 al 30 → Más 2.5 | 37% (309) | 57% | 37% |
| 0-0 al descanso → Más 2.5 / al menos un gol | 21% / 81% (188) | | 24% |
| Roja antes del 75 (71): goles del que queda con 10 | **x0.37** (20 contra 53.6) | | |
| Roja antes del 75: goles del rival | **x1.57** (89 contra 56.7) | | |

## El favorito que recibe el primer gol

| Favorito | Casos | Remonta y gana | El reloj decía | No pierde |
|---|---|---|---|---|
| 60% o más | 39 | 46% (entre 32 y 61) | 38% | 77% |
| 50-60% | 37 | 30% (entre 17 y 46) | 24% | 49% |
| Todos | 76 | 38% (entre 28 y 49) | 31% | 63% |

Salió mejor que el reloj en los dos tramos, pero son pocos casos (z 1.3 en total). **En vigilancia**, no es una señal.

## Lo que el ojo ve y no adelanta

- **Tiros y peligro (xG propio por distancia y ángulo, sin los goles):** al descanso, el cuarto de partidos con más peligro esperaba 1.77 goles más y cayeron 1.82;
  el de menos, 1.73 y 1.69. Con los 725 hay un efecto chico (z 2 a 3, más claro pasado el 70: x1.13), pero **fuera de muestra no mejora** a ningún minuto
  (z entre −1.1 y 1.4; con línea del mercado, entre −3.3 y 0.2). No entra.
- **Favorito perdiendo por uno al descanso:** remontó 28% de los que dominaban en tiros (5 de 18) y 39% de los que no (9 de 23). Dominar no ayudó.

## Qué quedó en el Reloj (`reloj.js`, En vivo → ⏱️ Reloj)

- Curva de goles por minuto; roja x0.55 / x1.4 (más suave que lo visto: 71 casos son pocos); el que pierde x1.10 y el que gana x0.90, solo para quién gana
  (mejora la pérdida en las dos mitades de la muestra; en goles la empeora, por eso ahí no va).
- Con los 397 partidos: acierta quién gana 55% al 15, 57% al 30, 65% al descanso, 69% al 60 y 77% al 75 (la línea de antes, 52%). Pérdida 0.925, 0.872, 0.811,
  0.722 y 0.553 contra 0.974. Más 2.5: 62%, 67%, 67%, 71% y 71%.
- Ojo: la curva y los ajustes salen de estos mismos partidos. Hay que repetirlo con los de enero en adelante.

## Lo que falta: el precio en vivo

Esto dice qué pasa en el juego, no si la cuota en vivo se pasa o se queda corta. No había precios en vivo guardados. Desde hoy `scripts/vivo.js`
(`vivo.yml`, rama `vivo`) graba cada minuto Kalshi (ganador y goles, a 90 minutos) y la línea en vivo de DraftKings que publica ESPN. Con 150-200 partidos se mide:
qué hace el precio en los minutos después de un gol o una roja, contra el reloj y contra lo que terminó pasando.

Estudios de afuera (no son de esta muestra): con precios de Betfair, tras el primer gol el mercado se queda corto con el equipo chico que marca tarde (Angelini, De Angelis
y Singleton, 2022), o sea, al revés de «comprar al favorito que va perdiendo»; y en la Bundesliga apostar al que acaba de empatar por «impulso» pierde dinero (arXiv 2211.06052).

Código: `scripts/medicion/en_vivo/`.
