# NBA y MLB en vivo: cuánto vale el marcador (15-dic-2026)

Idea de Osvaldo: hacer en la NBA y en la MLB lo mismo que en fútbol, cada deporte con sus datos. Solo se mide en aciertos.

## NBA

**Datos:** 3,705 juegos con su línea de cierre (2023-24, 2024-25 y 2025-26), punto por punto de ESPN. Se quitaron 19 que no cuadran con el marcador final.

| Al terminar… | Acierta quién gana | Total contra la línea de antes |
|---|---|---|
| Antes de empezar | 69% | 50% |
| 1.er cuarto | 73% | 66% |
| Descanso | 77% | 73% |
| 3.er cuarto | 83% | 83% |
| Quedan 6 min | 87% | 86% |

(Con los tres años. Ajustado con 2023-25 y probado en 2025-26: 73, 77, 83 y 87%. La 2026-27, que no entró en nada, 381 juegos: 70, 75, 79 y 86% contra 66% de antes.)
Cuando el reloj dice 65 ganan 64 a 66; cuando dice 85, 83 a 86.

- **Las ventajas se achican solas.** Lo que falta se inclina contra el que va arriba: −0.28 puntos por punto de ventaja tras el 1.er cuarto, −0.18 al descanso, −0.12 tras el 3.º
  (z de −7 a −9.6). Un reloj simple exageraba; el de la app ya lo cuenta.
- **El comienzo caliente no sigue.** Un juego que arranca con 15 puntos de más termina con esos 15 de más y nada extra: lo que falta se anota al ritmo de la línea.
- **Las rachas de 4 minutos y los triples calientes no adelantan nada** (solo la del 1.er cuarto llega a z 2.3, una de muchas pruebas).

**Favorito que va abajo (lo que pasó de verdad):**

| Favorito | Momento | Abajo 1-5 | 6-10 | 11-15 |
|---|---|---|---|---|
| 70% o más | Descanso | ganó 66% | 60% | 33% |
| 60-70% | Descanso | 53% | 40% | 22% |
| 70% o más | Tras el 3.º | 61% | 38% | 22% |

## MLB

**Datos:** 9,889 juegos de 2023 a 2026 (9,860 con línea), 674,219 turnos al bate. Promedio: 0.503 carreras por entrada.
El reloj sale de cuántas carreras se anotan desde cada combinación de outs y bases, llevado a las carreras que espera la línea de ese juego.

| Al empezar la… | 4.ª | 6.ª | 7.ª | 8.ª | 9.ª |
|---|---|---|---|---|---|
| Acierta quién gana (antes 57%) | 70% | 78% | 82% | 86% | 91% |
| Total contra la línea de antes | 70% | 78% | 82% | 87% | 90% |

Bien medido también con 55,043 turnos sueltos (65 → 64, 75 → 76, 85 → 86), y con tablas de 2023-24 probadas en 2025 y 2026.

- **No cambió nada de forma confiable:** que el abridor salga temprano, que un equipo acabe de anotar 2 o más, ni que el juego arranque caliente o frío.
- **El favorito perdiendo NO recupera de más.** Los de 60%+ que pierden por 1 o 2 ganan unos 4 puntos MENOS de lo que dice el reloj (z cerca de −2). **En vigilancia.**

| Favorito de 60%+ | Perdiendo por 1 | por 2 | por 3 |
|---|---|---|---|
| Tras 3 entradas | ganó 45% | 37% | 24% |
| Tras 5 | 41% | 24% | 16% |
| Tras 7 | 30% | 15% | 10% |

## Corrección del 16-dic-2026: los puntos que faltan dependen de la ventaja

Osvaldo mandó una foto de Denver 115 – Portland 100 con 3:21 por jugar: el reloj daba 51% al Más de 232.5 y Kalshi 39-45¢. Tenía razón Kalshi: en 858 juegos con 12 a 19
de ventaja a esa hora cayeron los 18 puntos que faltaban en el 35%. Con el juego decidido se baja el ritmo; apretado hay faltas y prórroga, y la campana de antes no lo veía.

Ahora los puntos que faltan salen de una tabla por tiempo y ventaja (desde el 2.º cuarto). Ajustada con dos temporadas y probada en la otra, las tres veces, en los últimos 4 minutos:

| Ventaja | Pérdida antes | Ahora | Ejemplo |
|---|---|---|---|
| 0-11 | 0.639 | 0.622 | decía 54, pasaba 47 → dice 55, pasa 56 |
| 12-19 | 0.620 | **0.514** | decía 54, pasaba 32 → dice 45, pasa 41 |
| 20 o más | 0.607 | 0.562 | decía 65, pasaba 75 → dice 65, pasa 66 |

Antes de los últimos 4 minutos casi no cambia (0.609 → 0.608). Con 12-19 todavía queda 2 a 4 puntos alto. Quién gana no se tocó: ya cuadraba. Guion: `us_tot.js`.

## Qué entró

- `relojus.js`: NBA (En vivo → ⏱️ Reloj) y MLB (tarjeta a la vista en En vivo). Antes del juego sale la tabla «si el favorito va abajo, le queda…».
- `scripts/vivo.js` graba también NBA y MLB (Kalshi + DraftKings en vivo) en la rama `vivo`, carpetas `nba/` y `mlb/`.

## Estreno con un juego real (Denver – Portland, 15-dic-2026)

33 muestras del 2.º cuarto y el descanso: el reloj y Kalshi se separaron 2.3 puntos en promedio. Al descanso (45-56): reloj 21% para Portland, Kalshi 24%, DraftKings 25%.
Ahí se vieron y se arreglaron dos fallas: ESPN repetía una copia vieja de la línea en vivo (ahora cada pedido va con su hora) y a la medianoche de Nueva York el robot
dejaba de ver el juego (ahora hasta las 5 a. m. cuenta el día anterior). **Al medir con esa rama, no usar el `dk` grabado antes del 16-dic-2026 05:01 UTC: está congelado.**

## Qué falta y qué puede estar mal

- Nada de esto dice si el **precio** en vivo se equivoca: para eso se graba. Revisar con 300 juegos de NBA o más.
- La tabla final de la NBA usa los tres años; la prueba limpia es la 2026-27 (381 juegos).
- No sabe de lesiones, faltas ni quién está en la cancha (NBA), ni de quién lanza ahora (MLB).
- ESPN llega unos 20 segundos tarde y MLB unos segundos: en un final cerrado el % ya es viejo.
- MLB no se puede ver en vivo hasta 2027. Falta probar la serie de Kalshi (`KXMLBGAME`) con juegos de verdad.
- Juegos de NBA en cancha neutral o sin línea: sin línea no hay reloj.

Repetir: `scripts/medicion/en_vivo/LEEME.md`.
