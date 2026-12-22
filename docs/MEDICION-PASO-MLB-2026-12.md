# MLB · Paso a paso: Poisson contra la curva de la app (21-dic-2026)

Salió al enseñarle al Inspector a comparar MLB entre pantallas. **📐 Paso a paso** sacaba «gana por 2 o más» y los Más/Menos vecinos con Poisson; el resto de la app usa desde la v19
una curva más ancha (binomial negativa, `DISP` 2.3). Con el mismo precio daban hasta 5 puntos de diferencia.

9,693 juegos de 2023 a 2026 con precio de cierre (rama `cierres`). `node scripts/medicion/paso_mlb.js cierres-mlb.json`

| Jugada | Pasó | Poisson decía | La curva de la app decía | Mejora (milésimas) | z |
|---|---|---|---|---|---|
| El favorito gana por 2 o más | 41.8% | 37.2% | 42.8% | −4.47 | −3.8 |
| Más de la línea menos 1 | 57.5% | 61.8% | 58.0% | −4.17 | −5.0 |
| Menos de la línea más 1 | 60.4% | 64.8% | 59.8% | −4.77 | −4.4 |

**Queda la curva de la app en los dos sitios.** El ganador y la fórmula no cambian. De paso, con línea entera (8, 6) el % de la casa se compara ahora sin contar el empate, también en la NHL, y «Menos de 8» ya no cuenta el 8 exacto.

Qué podría estar mal: `DISP` se midió con 2025 y 2026, que están dentro de estos juegos; la diferencia con Poisson es tan grande que no cambia la conclusión.
