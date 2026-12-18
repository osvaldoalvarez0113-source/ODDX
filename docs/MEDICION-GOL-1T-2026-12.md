# ¿Hay gol en el primer tiempo? La cuenta con el precio contra 414 partidos (17-dic-2026)

Pregunta de Osvaldo: «¿cómo saber si habrá un gol en el primer tiempo con el precio?». La cuenta: del 1X2 y la línea de 2.5 salen los goles
esperados del partido (`jugadas.js` → `ajustarGoles`, Dixon-Coles rho −0.06); en el primer tiempo cae una parte fija (0.45 en `calculadora.js`);
gol en el 1T = 1 − e^(−0.45 × goles esperados).

**Datos:** rama `historial-espn` (jugada por jugada, 743 partidos de 10 ligas y copas, 19-oct a 14-dic-2026, el marcador cuadra en todos),
con la línea de antes del juego en 414 (`liga-registro.json` y `partidos_actual.json`). Se rehízo con `scripts/medicion/en_vivo/prep.py` y `lam.js`.

| | Partidos | Decía | Pasó | z |
|---|---|---|---|---|
| Gol en el 1er tiempo (0.45) | 414 | 72.5% | 78.0% | 2.5 |
| Con 0.42 | 414 | 70.0% | 78.0% | 3.6 |
| Más de 2.5 (mismos partidos) | 414 | 54.8% | 58.2% | — |

- De los 2,276 goles, 43.4% cayeron en el 1er tiempo (44.8% en los 414 con línea): el 0.45 está bien.
- Pasó más de lo que decía, pero en estos partidos cayeron más goles que los que esperaba el precio (3.14 contra 2.88): parte es una temporada
  con muchos goles. Es una sola temporada y 3 meses.
- **Conclusión:** la cuenta no exagera; si algo, se queda corta. No se cambia nada con 414 partidos de una sola temporada. Volver a mirar con
  la temporada completa. OVA Uno no ofrece esta jugada (OVA sí, en el Veredicto de fútbol).
