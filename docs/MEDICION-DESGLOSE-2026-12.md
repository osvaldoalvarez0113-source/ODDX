# ¿El desglose ayuda a escoger? (28-dic-2026)

Osvaldo preguntó si OVA puede usar «El partido, parte por parte» para dar mejores picks. Se midió con cada juego de la temporada 2026-27 y el desglose armado SOLO con los juegos de antes, contra el precio (NBA, NHL y NFL: cierre de DraftKings; fútbol: el mercado de la liga de modelos, sin empates).

| | Juegos | Acierta el precio | Acierta el que lleva más partes | Precio, en esos mismos | Sumado al precio (z) |
|---|---|---|---|---|---|
| NBA | 341 | 64.8% | 65.1% (318) | 65.1% | 0.17 |
| NHL | 464 | 60.6% | 56.9% (443) | 60.5% | −0.53 |
| NFL | 148 | 69.6% | 63.8% (141) | 70.2% | 0.69 |
| Fútbol | 188 | 66.5% | 66.7% (183) | 66.1% | −0.17 |

**Conclusión:** explica el partido, no lo acierta mejor. En NBA y fútbol empata con el precio, en NHL y NFL se queda corto, y sumado al precio no agrega nada en ninguno. No entra al % ni a la regla de `calculadora.js` (razones). Sí va a los dos agentes, para que cuenten y ataquen con hechos.

**En vigilancia:** cuando el desglose va contra el favorito, en NBA el precio decía 58.1% y pasó 50.0% (48 juegos) y en fútbol 59.5% y 48.3% (29); en NHL y NFL salió al revés. Son pocos: puede ser suerte. Volver a correr en abril.

Guion: `scripts/medicion/desglose_vale.js`. Las partes se repiten entre ellas (el que defiende bien también gana la primera mitad): «9 de 10» no es 90%.
