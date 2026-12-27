# Puntos de cada equipo en NBA y NFL: el ancho (27-dic-2026)

`python3 -I scripts/medicion/ancho_equipo.py <carpeta>`. Es el «Bengals más de 20.5 puntos» de Kalshi. El % sale de una campana centrada en (total ± margen)/2.
Se probaron las líneas de medio punto que la app usaría (55-85%). El ancho de cada temporada se escogió con las otras; la z cuenta juegos, no líneas.

| | Juegos | Ancho | Decía (75-85%) | Pasó | Con el nuevo | Pérdida (milésimas) | z | Temporadas mejor |
|---|---|---|---|---|---|---|---|---|
| NBA | 7,197 | 11.18 se queda (mejor 11.2) | 80.3% | 80.3% | 80.2% | 0.00 | 0.1 | 3 de 7 |
| NFL | 1,834 | 9.8 → **9.1** | 80.3% | 82.2% | 82.0% | −0.51 | −1.9 | 6 de 7 |

En NFL, 65-75%: decía 70.1%, pasó 71.3%, ahora 71.5%. **Ahora:** `SDUS.nfl[1]` = 9.1 en `calculadora.js`, el único sitio. Aprobado por Osvaldo.

**Límites.** Corrige el %, no promete más aciertos. La z no llega a 2: la mejora es chica y podría ser suerte. No se midió con precios reales de Kalshi.

## Lo demás que se revisó ese día: fútbol, 12,911 partidos (5 ligas, 8 temporadas)

Goles sacados del 1X2 + Más/Menos de cierre, como la app (con una copia de la cuenta en Python). Jugadas de 55 a 80%: gana el local 65.3% → 66.2%; gana la visita 63.6 → 66.2;
Más de 1.5 72.9 → 73.7; Más de 2.5 62.1 → 63.9; Menos de 3.5 69.4 → 69.4; la visita mete 67.3 → 69.5; **ambos anotan 59.4 → 62.4** (z +4.0, 8 de 8 temporadas).

**Ambos anotan no se toca.** Subirlo mejora el % fuera de muestra (z −2.7, 7 de 8), pero la app daría más jugadas de ese tipo, que pasan 60.8%, y las que ya escoge la regla cuadran
(60.3% → 59.7% en 595, `MEDICION-RAZONAMIENTO-2026-12.md`). Subir ρ de 0.06 arregla esa y empeora Más de 1.5.
