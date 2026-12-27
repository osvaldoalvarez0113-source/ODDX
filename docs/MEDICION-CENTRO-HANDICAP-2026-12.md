# El centro del hándicap en NBA y NFL (27-dic-2026)

`python3 -I scripts/medicion/centro_handicap.py <carpeta>`. Quedó «por medir» desde el 24-dic (76ers–Lakers: la línea daba 71% y el precio del ganador 67%).
El % de «gana por más de N» salía de una campana centrada en la línea. Se probó centrarla en el margen que dice el precio del ganador y en la mitad de los dos,
con todas las líneas de medio punto que la app consideraría (55-85%) y los mismos anchos (12.75 y 11.75). La z cuenta juegos, no líneas.

| | Juegos | Pérdida con la mitad (milésimas) | z | Temporadas mejor |
|---|---|---|---|---|
| NBA, 2020-21 a 2026-27 | 7,197 | −0.33 | −1.7 | 6 de 7 |
| NFL, 2020 a 2026 | 1,834 | −0.66 | −1.7 | 7 de 7 |

Escogiendo el peso en las otras temporadas sale entre 0.6 y 0.8 en NBA y 0.8 y 1.0 en NFL, y mejora 6 de 7 en los dos (z −1.2 y −1.1). Se dejó la mitad:
un número redondo, igual para los dos y sin ajustar a los datos.

**Donde no cuadran** (líneas de 60-80% en que el precio del ganador dice 2 puntos menos o más; 1 de cada 3 juegos):

| | Juegos | Decía | Con la mitad | Pasó |
|---|---|---|---|---|
| NBA | 2,306 | 69.7% | 68.2% | 68.3% |
| NFL | 664 | 68.8% | 67.2% | 67.5% |

**Ahora:** `centroUS` en `calculadora.js`, `centro` en `pasoapaso.js` y la alterna de `scripts/jugadas.js`, los tres con `PESO_GANE` 0.5. El inspector compara el
peso y el resultado. También lo usan los puntos de cada equipo (NBA 6 de 7 temporadas, z −1.5; NFL 5 de 7, z −1.0) y los que espera el precio en «Los puntos».
Sin precio del ganador, o con uno de 2% o menos, manda la línea como antes.

**Límites.** Es una mejora chica y ninguna z llega sola a 2. Corrige el %, no sube los aciertos. No hay precios viejos de Kalshi: no se sabe cuántas jugadas «De valor» cambian.
Con 4 puntos o más de diferencia hay pocos juegos (323 y 117) y no apuntan al mismo lado.
