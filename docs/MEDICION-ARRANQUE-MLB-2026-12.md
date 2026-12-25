# MLB: el arranque de la temporada, cuando casi no hay datos (24-dic-2026)

Lo preguntó Osvaldo: probar con temporadas pasadas en vez de esperar a que empiece una nueva, porque al empezar no hay datos.

## 1. El favorito del precio cumple desde el primer día

Cierre de 2023 a 2026 (temporada regular).

| Tramo | Juegos | Decía | Ganó |
|---|---|---|---|
| Días 1 a 14 | 727 | 57.7% | 58.7% |
| Días 15 a 30 | 812 | 57.6% | 59.6% |
| Mes 2 | 1,634 | 57.3% | 55.7% |
| Meses 3 y 4 | 2,977 | 57.3% | 56.5% |
| Resto | 3,541 | 57.9% | 57.5% |

## 2. Lo que falla al arrancar son los números del equipo

La app usa las carreras por juego de la temporada actual tal cual (`rgUsado`) y las que permite desde el juego 10 (`raEq`; antes, el ERA del equipo). Con pocos juegos eso es ruido. Solo con esos números del equipo, sin abridores, 2024 a 2026:

| Primeras dos semanas (544 juegos) | Acierta | Error (log) |
|---|---|---|
| Temporada actual tal cual | 50.7% | 0.7311 |
| Jalada a la liga (30 juegos) | 53.9% | 0.6920 |
| Mezclada con la temporada pasada (60 juegos) | 56.4% | 0.6852 |

Contra lo actual: +31 aciertos de 544, z 3.8 (por temporada 0, +23, +8). En los primeros 30 días, +51 de 1,151, z 3.8.

## 3. Con la fórmula completa (abridores incluidos)

10,276 juegos de 2022 a 2026. Los datos empiezan a mediados de abril: NO cubren las dos primeras semanas. Peso escogido sin ver la temporada que se prueba: 20 juegos de la pasada en las cinco.

- 56.99% a 57.22%: +24 aciertos, z 1.7. El error baja en 5 de 5 temporadas.
- Por tramo del equipo: hasta 30 juegos +5; de 30 a 60, −3; de 60 a 100, +21; después, +1.
- El precio sigue mejor: 57.86%.

## 4. Las primeras semanas con la fórmula completa (abridores incluidos, 2022 a 2026)

1,756 juegos de los primeros 30 días, copiando los cálculos de la app (ERA y FIP jalados, K-BB% de este año y de 3 años).

| Tramo | Juegos | Como hoy | Con 20 juegos de la pasada | |
|---|---|---|---|---|
| Días 1 a 14 | 912 | 52.3% | 55.0% | +25, z 5.0 |
| Días 15 a 30 | 844 | 57.0% | 58.2% | +10, z 1.1 |
| Los 30 días | 1,756 | 54.6% | 56.5% | +35, z 5.1 |

El error baja en 5 de 5 temporadas en las dos primeras semanas (z 2.1, 2.2, 0.7, 3.1 y 3.2); los aciertos suben en 4 de 5 (en 2024, −3).

**La app no daba número en 427 de esos 912 juegos** (en los cinco primeros días, en ninguno): pide el ERA de este año y el abridor todavía no ha lanzado. En «como hoy» esos juegos se cuentan con el ERA de la liga.

El precio sigue por delante: 59.2% en las dos primeras semanas, contra 54.5% de la fórmula arreglada en los mismos 692 juegos.

## Lectura

Ayuda mucho en las primeras dos semanas, cuando la app mira promedios de tres o cuatro juegos, y muy poco después. **Pasa la medición, pendiente del sí de Osvaldo para subirla a la app:** se propone mezclar la ofensiva y las carreras permitidas con 20 juegos de la temporada pasada, jalada 35% a la liga.

Límites: el peso 0.65 de la temporada pasada se fijó de antemano; el simulador no lleva el 30% de los últimos 14 días que sí usa la app; no sabe de cambios de jugadores en el invierno.

`scripts/medicion/arranque_mlb.py` y `scripts/medicion/arranque_mlb_formula.py`.
