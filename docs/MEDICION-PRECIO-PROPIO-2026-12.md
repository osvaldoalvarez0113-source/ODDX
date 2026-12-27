# El precio propio de cada jugada contra la cuenta de OVA (27-dic-2026)

Pregunta de Osvaldo: si «ambos anotan» o los puntos de un equipo traen su cuota, ¿no es mejor usar esa que sacarla del ganador y el total?
`scripts/medicion/bajar_precio_propio.py` y `precio_propio.js`. Juegos de esta temporada (ESPN solo guarda `propBets` de 2026-27). Pérdida: menos es mejor.

| | Juegos | Cuenta de OVA | Precio propio | z | Aciertos | Se apartan |
|---|---|---|---|---|---|---|
| Fútbol, ambos anotan | 467 | 0.6659 | 0.6662 | 0.15 | 275 y 276 de 467 | 1.4 puntos |
| Fútbol, goles de un equipo | 238 | 0.4990 | 0.5006 | 0.17 | 208 y 207 de 270 | 1.8 |
| NHL, goles de un equipo | 592 | 0.6779 | 0.6787 | 0.72 | 677 y 689 de 1,184 | 1.6 |
| NBA, puntos de un equipo (escalera) | 458 | 0.6157 | 0.6159 | 0.34 | igual | 0.9 |
| NFL, puntos de un equipo (escalera) | 227 | 0.5831 | 0.5862 | 1.5 | igual | 1.9 |

**No entra.** Dan lo mismo: la casa saca esas cuotas de las mismas dos, ganador y total. En NBA y NFL la casa solo publica por ESPN una línea por equipo, y Kalshi vende muchas:
la cuenta hace falta igual. En NFL ESPN no trae la cuota, solo la línea. No se midió el 1er tiempo ni las líneas de tiempo o cuarto.
