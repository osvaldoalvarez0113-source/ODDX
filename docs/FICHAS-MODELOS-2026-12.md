# Fichas de los seis modelos y auditoría de los cálculos (21-dic-2026)

Lo pidió el plan de ChatGPT («auditoría técnica de los cálculos existentes, sin modificar el original»). Hecho leyendo el código y corriendo pruebas. **No cambió ningún cálculo ni ninguna app.**

## Lo que se comprobó

| Prueba | Resultado |
|---|---|
| ¿Se cuela información de después del inicio? (liga en vivo, 1,193 juegos, cada pronóstico con su hora) | **0 casos** |
| ¿Los % suman 100, el resultado cuadra con el marcador, hay juegos repetidos? | 0 fallos, 0 repetidos |
| NHL: ganador, línea de gol y totales salen de una sola distribución | Cuadran exacto |
| Tenis: ganar el partido = suma de los sets; games suman 100 | Cuadran exacto |
| Fútbol: 1X2 contra la tabla de marcadores del modelo | Cuadran exacto |
| Calculadora de fútbol: devuelve el 1X2 y el Más de 2.5 que recibió | A menos de 1.5 puntos en los dos casos probados |
| NBA: el motor escrito de nuevo contra el de la app (7,293 juegos) | Correlación 0.9999 |

## Lo que se encontró

**Arreglado el 21-dic-2026 con el sí de Osvaldo:** el 1 (`PESO_ERA`), el 2 (el Más/Menos de NHL sale solo del precio, `masMk` + `ptDeOver`) y el 4 (marcado como viejo). El 3 y el 5 se dejan a propósito; el 6 queda como idea.
Detalle del 2: antes la app tomaba la línea como si fuera la media de goles; ahora busca los goles esperados con los que el Más sale igual que el precio. En 227 juegos: línea media 6.23, goles esperados 6.27, reales 6.33 (con el gol del shootout).

1. **MLB, juego de bullpen: quedó un peso viejo.** `pinnacle.js` (`ajusteBullpen`) cambia el ERA del abridor que casi no lanza por el del bullpen con peso 0.65, el de la fórmula vieja; desde el 14-nov-2026 el ERA pesa 0.20.
   Solo afecta el número alterno del aviso «Juego de bullpen». Medido en 2,293 juegos (`scripts/medicion/juego_de_bullpen.py`): mueve 1.7 puntos en vez de 0.5 y los aciertos quedan casi iguales (58.6% contra 58.5%; sin ajuste, 58.0%). **Es una inconsistencia, no una pérdida.** Arreglo: usar `PESO_ERA`.
2. **NHL, Más/Menos: dos % distintos para lo mismo.** La app mezcla 50% del modelo (`LAM_T` en `usdeporte.js`) y «Lo más probable» usa solo el mercado desde el 17-dic-2026. En 242 juegos la diferencia es de 1.5 puntos de media y 5.3 la mayor. La medición más nueva (5,530 juegos) no apoya la mezcla: con 35% de OVA, +0.23 milésimas, z +0.6, y 19 aciertos menos. Arreglo: solo mercado en los dos sitios.
3. **Fútbol, modelo propio: los goles y la tabla de marcadores no dicen lo mismo.** El Más/Menos y Ambos anotan se jalan 50% hacia el partido promedio (medido, mejora) y la tabla de marcadores no. En partidos extremos se separan hasta 13 puntos (ej. 1.0–0.8 goles: enseña 40% de Más de 2.5 y sus marcadores suman 27%). La pantalla nueva saca el marcador del precio y no tiene ese problema; queda en la pantalla de antes.
4. **`scripts/ova_formula.py` es la fórmula vieja de MLB** (0.65 / 0.50 / 0.25 y localía 0.59) y dice ser copia de `index.html`. Ningún robot la usa. Arreglo: marcarla como vieja.
5. **NHL a 60 minutos** enseña 22% de empates y el ganador se calcula con 16%. Ya se sabía y es a propósito (meterlo empeora la línea −1.5).
6. **MLB: el total no usa el K-BB%**, solo ERA. El ganador sí. No es un error: la app reparte las carreras para que el ganador cuadre. Es una idea para medir.

## ¿El % cumple? (en vivo, desde el 21-nov-2026)

Lo que muestra la app en NBA, NHL y NFL; el modelo propio en tenis; el mercado, titular de la liga, en fútbol. z entre −2 y +2 = normal.

| Deporte | Juegos | Decía | Acertó | z |
|---|---|---|---|---|
| NBA | 190 | 65.6% | 60.0% | −1.7 |
| NHL | 227 | 59.3% | 62.6% | +1.0 |
| NFL | 71 | 68.9% | 64.8% | −0.8 |
| Fútbol | 458 | 55.5% | 52.2% | −1.5 |
| Tenis | 150 | 65.2% | 64.0% | −0.3 |

Ninguno se sale de lo normal todavía. NBA y fútbol van por debajo, y el mercado en la NBA también (60.5%): es una racha floja para todos, no un fallo del modelo. MLB no tiene juegos en vivo.

## MLB · `index.html`

- **Variables:** ERA del abridor (70% temporada, 30% últimas 5, jalado a su FIP y a la liga), K-BB% de la temporada (jalado a 12% con 60 innings), K-BB% de 3 años, carreras por juego (con ajuste de zurdos y derechos de ±10%), carreras que permite el equipo, localía y bullpen cansado.
- **Fórmula:** ventaja en carreras = ERA × 0.20 + K-BB% × 10 + K-BB% de 3 años × 5 + ofensiva × 0.75 + pitcheo × 0.80 + 0.55 de local. % = 50 + ventaja × 6, entre 22 y 78.
- **Fuente:** API oficial de MLB. **Si falta** el ERA de un abridor que aún no ha lanzado este año, usa el de la liga (desde el 24-dic-2026); si faltan las carreras o el bullpen, no calcula y lo dice; sin K-BB% usa 12%. **Arranque:** los números del equipo se mezclan con 20 juegos de la temporada pasada, jalada 35% a la liga (`previa`, `conPrevia`; `MEDICION-ARRANQUE-MLB-2026-12.md`).
- **Medido:** 10,276 juegos (2022-2026, pesos reajustados): 56.9% contra 57.9% del mercado.
- **Límite:** separa abridor y equipo, pero las carreras que permite el equipo incluyen las del propio abridor.

## Fútbol · `futbol.html`

- **Variables:** ataque y defensa de cada equipo con dos temporadas y lo que va de esta (lo viejo pesa menos), local, y corrección de marcadores bajos (ρ −0.06).
- **Fórmula:** Dixon-Coles: goles esperados = nivel × ataque × defensa rival × local. De la cuadrícula salen el 1X2 y los marcadores.
- **Fuente:** ESPN. **Si falta** un equipo (recién ascendido) entra con ataque 0.85 y defensa 1.15; sin ajuste, responde el Poisson básico.
- **Medido:** 7,082 partidos: 52.3% contra 54.1%.
- **Límite:** sin xG (no pasó por poco) ni bajas dentro del %.

## NBA · `nba.html`

- **Variables:** rating de margen en puntos, local 2.4, segundo día seguido 1.5, bajas por jugador y pronóstico de ESPN (peso 0.70).
- **Fórmula:** margen esperado = rating local − visita + ajustes; el % sale de la curva normal. Con cuota: 95% mercado y 5% modelo.
- **Medido:** 6,748 juegos: 65.8% solo y 67.2% con ESPN. En la prueba de 6,210 juegos el mercado hizo 68.1%.
- **Límite:** hándicap y totales del modelo son moneda al aire (50.0% y 49.6%).

## NHL · `modelo-nhl.js`

- **Variables:** rating de goles, rating de tiros a puerta, local 0.2 goles, segundo día seguido 0.25.
- **Fórmula:** goles de cada equipo con Poisson; el tiempo extra se inclina un poco hacia el mejor.
- **Medido:** 4,577 juegos: 58.2% contra 60.0%.
- **Arreglado el 24-dic-2026:** la app perdía los tiros de los últimos 3 días (ESPN no los trae en el marcador) y el robot no. Movía 1.1 puntos de media y 3.4 como máximo.
- **Límite:** el portero no entra. Se midió y no mejoró; Decidir avisa cuando falta.

## NFL · `modelo-nfl.js`

- **Variables:** rating de margen, local 2.0, semana corta −1.0, semana libre +0.8, viento y techo en el total, pronóstico de ESPN (0.80).
- **Fórmula:** margen con curva normal, corregida en los números clave (3, 7, 10) para el hándicap.
- **Medido:** 1,591 juegos: 63.9% solo y 65.2% con ESPN. En otra prueba de 1,462 juegos el mercado hizo 68.1%.
- **¿Depende mucho del último juego?** No: cada juego mueve el rating 8% de la diferencia, con tope de 35 puntos.
- **Límite:** es el modelo más lejos del precio.

## Tenis · `modelo-tenis.js`

- **Variables:** Elo general y por superficie, partidos recientes, mejor nivel, y la base larga con Challengers e ITF.
- **Fórmula:** Elo → % → ventaja por punto → sets y games.
- **Medido:** 28,191 partidos: 66.1%.
- **Límite:** la base larga es de uso no comercial y se apaga sola en julio de 2027 (ATP) y junio de 2028 (WTA).

## Lo que podría estar mal en esta auditoría

- Se leyó el código y se probaron las partes puras. No se abrieron las apps con juegos reales; eso fue la sexta auditoría, este mismo día.
- La fuga de información se comprobó en la liga en vivo. En las mediciones viejas se confía en sus guiones, menos en las de MLB y NBA de hoy, que se escribieron de nuevo.
- Los juegos en vivo son pocos: con 71 de NFL el acierto real puede estar unos 11 puntos arriba o abajo.
- Los % medidos de cada ficha vienen de documentos con muestras distintas; no sirven para comparar un deporte con otro.
