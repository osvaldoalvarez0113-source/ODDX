# «Los números» (✅/⚠️): ¿cambian el acierto? (18-dic-2026)

Osvaldo pidió medir si los ✅ y ⚠️ de «Los números» (`numerosDe` en `calculadora.js`, en OVA y OVA Uno) cambian el acierto, si deberían frenar el «Sí» o sugerir otra jugada.

**Cómo.** Lo mismo que la medición del razonamiento: cada partido solo con los 5 anteriores de cada equipo y la tabla hasta ese día, % del precio de cierre, la jugada que escoge `decide` y, para tener más muestra, todas las de 55%+ y 75¢ o menos.
Fútbol: 12,911 partidos de 5 ligas, 2018-19 a 2026-27 (`scripts/medicion/numeros.js`, rama `resultados-futbol-actual`). NBA, NHL, NFL y MLB: los datos de `razonamiento_us.js` (`scripts/medicion/numeros_us.js`).
Reglas fijadas antes: pasa solo si las de más ⚠️ aciertan menos de su % con z ≤ −2, en la mayoría de las temporadas y también en las 4 últimas por separado.

## Fútbol

| La que escoge la app | Jugadas | Decía | Pasó |
|---|---|---|---|
| Más ⚠️ que ✅ | 196 | 64.4% | 66.8% |
| Igual | 387 | 65.3% | 67.2% |
| Más ✅ que ⚠️ | 5,204 | 66.0% | 67.9% |

Todas las de 55%+ (54,433): más ⚠️ 62.9 → 64.2, más ✅ 64.7 → 65.2. Si algo, las de más ⚠️ pasan un poco MÁS por encima de su %. Regresión con el precio: el peso de (✅ − ⚠️) es −0.007 (z −1.1).

- **Frenar** las de más ⚠️: se quitarían 196 que acertaron 66.8% (decían 64.4%). No.
- **Sugerir otra** (la que se sostiene con mejores números en el mismo partido): 68.2% contra 66.7% de la escogida, en 192 casos. La diferencia es chica y no se distingue de la suerte. No.
- **Tiros a puerta y Modelo OVA** no están en estos datos, pero ya se habían medido: metidos al modelo, el peso óptimo junto al precio es 0 en las 6 temporadas (rama `resultados-tiros`). El precio ya los trae.

## NBA, NHL, NFL y MLB (todas las de 55%+)

| | Más ⚠️: decía → pasó | Más ✅: decía → pasó |
|---|---|---|
| NBA | 62.6 → 65.8 (722) | 64.3 → 64.9 (2,073) |
| NHL | 59.8 → 59.0 (912) | 61.2 → 60.8 (2,817) |
| NFL | 61.3 → 54.7 (179, z −1.8) | 64.3 → 65.5 (606) |
| MLB | 59.4 → 58.1 (1,657) | 60.8 → 59.8 (3,789) |

Con la que escoge la app, las de más ⚠️ son pocas (97, 74, 11 y 89) y ninguna se aparta de su %.
**En vigilancia:** NFL, ganador con más ⚠️ (167: decía 61.1%, pasó 55.1%, z −1.6). No llega a la regla (z −2, solo 2 temporadas con 30+ juegos). Volver a medir con la temporada 2026 completa.

## Conclusión

**No pasa.** Los ✅/⚠️ no cambian el acierto: una jugada con más ⚠️ acierta lo mismo que dice su %, igual que una con más ✅. El precio ya trae esos números.
No frenan el «Sí» ni cambian la jugada. Se quedan como lo que son: para entender el pick, no para escogerlo. La app lo dice debajo del título «Los números».
No repetir sin datos nuevos (por ejemplo, alineaciones o bajas históricas, que no están en estos datos).
