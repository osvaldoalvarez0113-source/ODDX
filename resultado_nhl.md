
# NHL · medición contra el mercado

Generado: 2026-12-24T07:38:41.240Z

Ejemplo crudo de una línea (para depurar el lector):
```
{"$ref":"http://sports.core.api.espn.com/v2/sports/hockey/leagues/nhl/events/401458590/competitions/401458590/odds/1001?lang=en&region=us","provider":{"$ref":"http://sports.core.api.espn.com/v2/sports/hockey/leagues/nhl/providers/1001?lang=en&region=us","id":"1001","name":"Bet365","priority":0},"details":"NSH -115","overUnder":5.5,"spread":-1.5,"overOdds":-130,"underOdds":110,"awayTeamOdds":{"favorite":false,"underdog":true,"moneyLine":250,"spreadOdds":-150,"current":{"pointSpread":{"alternateDisplayValue":"+1.5","american":"+1.5"},"spread":{"alternateDisplayValue":"-150","american":"-150"},"moneyLine":{"alternateDisplayValue":"+250","american":"+250"}},"team":{"$ref":"http://sports.core.api.espn.com/v2/sports/hockey/leagues/nhl/seasons/2023/teams/18?lang=en&region=us"}},"homeTeamOdds":{"favorite":true,"underdog":false,"moneyLine":-115,"spreadOdds":130,"current":{"pointSpread":{"alternateDisplayValue":"-1.5","american":"-1.5"},"spread":{"alternateDisplayValue":"+130","american":"+130"},"moneyLine":{"alternateDisplayValue":"-115","american":"-115"}},"team":{"$ref":"http://sports.core.api.espn.com/v2/sports/hockey/leagues/nhl/seasons/2023/teams/27?lang=en&region=us"}},"moneylineWinner":false,"spreadWinner":false,"current":{"over":{"alternateDisplayValue":"-130","american":"-130"},"under":{"alternateDisplayValue":"+110","american":"+110"},"total":{"alternateDisplayValue":"5.5","american":"5.5"}}}
```
## 0) Datos
| Temporada | Juegos (regular) | Con moneyline | Con línea de handicap | Con total |
|---|---|---|---|---|
| 2021 | 1315 | 0 | 0 | 0 |
| 2022 | 1315 | 1312 | 1312 | 1312 |
| 2023 | 1315 | 1314 | 1314 | 1314 |
| 2024 | 1319 | 1319 | 1319 | 1319 |
| 2025 | 1312 | 1312 | 1312 | 1312 |
| 2026 | 600 | 600 | 600 | 600 |

Playoffs en el archivo (se usan para ratings, no para las pruebas): 433.

## 1) Parámetros elegidos usando SOLO temporadas anteriores
| Temporada de prueba | Parámetros |
|---|---|
| 2022 | {"kM":0.025,"kT":0.015,"carry":0.5,"H":0.2,"R":0.25,"Q":0.25,"KT":0.023,"Z":1,"kS":0.06,"Ws":0.1,"Hs":1.5,"E":1.5} |
| 2023 | {"kM":0.025,"kT":0.015,"carry":0.7,"H":0.08,"R":0.25,"Q":0.25,"KT":0.023,"Z":1,"kS":0.06,"Ws":0.1,"Hs":1.5,"E":1.5} |
| 2024 | {"kM":0.008,"kT":0.008,"carry":0.85,"H":0.2,"R":0.25,"Q":0.25,"KT":0.023,"Z":1,"kS":0.06,"Ws":0.1,"Hs":1.5,"E":1.5} |
| 2025 | {"kM":0.008,"kT":0.008,"carry":0.85,"H":0.2,"R":0.25,"Q":0.25,"KT":0.023,"Z":1,"kS":0.06,"Ws":0.1,"Hs":1.5,"E":1.5} |
| 2026 | {"kM":0.015,"kT":0.008,"carry":0.5,"H":0.08,"R":0.25,"Q":0.25,"KT":0.023,"Z":1,"kS":0.06,"Ws":0.1,"Hs":1.5,"E":1.5} |

Juegos de prueba (temporadas 2022, 2023, 2024, 2025, 2026): 5008.

## 2) Ganador: modelo contra el mercado (moneyline de cierre sin margen)
Pérdida logarítmica (más baja = mejor). "dif" = modelo − mercado: positivo = el mercado acierta más.
|  | Juegos | Modelo | Mercado | dif ± 2·se | Veredicto |
|---|---|---|---|---|---|
| Log-loss | 5008 | 0.6693 | 0.6606 | 0.0087 ± 0.0029 | MERCADO MEJOR (z=6.1) |
| Brier | 5008 | 0.2385 | 0.2343 | 0.0042 ± 0.0014 | MERCADO MEJOR (z=6.1) |

Apertura contra cierre (3865 juegos con las dos): log-loss de la línea de APERTURA 0.6667 contra 0.6639 del cierre (dif apertura−cierre 0.0027 ± 0.0019; positivo = el cierre es mejor, el mercado aprende durante el día).
Acierto del favorito: modelo 58.3% · mercado 60.1%. Local gana: 53.4% (el mercado le daba 53.5%).

## 3) Mezcla mercado + modelo (en el espacio logit): predictor = mercado + λ·(modelo − mercado)
λ se ajusta con las demás temporadas y se prueba en la que quedó afuera.
| Temporada probada | λ ajustado con las otras | Juegos |
|---|---|---|
| 2022 | 0.00 | 1143 |
| 2023 | 0.00 | 1146 |
| 2024 | 0.00 | 1143 |
| 2025 | 0.00 | 1145 |
| 2026 | 0.00 | 431 |

λ con todos los juegos: **0.00**. Mezcla fuera de muestra contra el mercado solo: dif 0.00000 ± 0.00000 (negativo = la mezcla mejora) · no se distingue (z=0.4).

## 4) Apostar al ganador cuando el modelo discrepa del mercado (1 unidad por juego, al precio real de la casa)
"A precio justo" = la misma apuesta si pagaran el precio sin margen (aísla cuánto cuesta el margen de la casa).
| Predictor | Diferencia mínima | Apuestas | G-P | % ganadas | ROI ± 2·se | z | ROI a precio justo |
|---|---|---|---|---|---|---|---|
| Modelo puro | 2 pts | 3398 | 1471-1927 | 43.3% | -8.0% ± 3.8 | -4.2 | -4.1% |
| Modelo puro | 3 pts | 2668 | 1137-1531 | 42.6% | -7.7% ± 4.4 | -3.5 | -3.8% |
| Modelo puro | 5 pts | 1483 | 587-896 | 39.6% | -12.1% ± 5.9 | -4.1 | -8.4% |
| Modelo puro | 8 pts | 503 | 192-311 | 38.2% | -11.0% ± 10.5 | -2.1 | -7.3% |
| Mezcla λ=0.00 | 2 pts | 0 | — | — | — | — | +0.0% |
| Mezcla λ=0.00 | 3 pts | 0 | — | — | — | — | +0.0% |

Para separar un ROI real de la suerte hacen falta miles de apuestas: con ~1,000 apuestas el margen de error (±2·se) ronda ±6–7 puntos de ROI.

## 5) Margen esperado: modelo contra el margen implícito en el moneyline y el total (5008 juegos)
RMSE en goles: modelo 2.540 · mercado 2.513 · dif de cuadrados 0.138 ± 0.044 → MERCADO MEJOR (z=6.3)
Regresión: margen real = a + b·(mercado) + c·(modelo − mercado):  b = 1.010 ± 0.108 · **c = -0.223 ± 0.250** (0 = el modelo no agrega nada a la línea; 1 = vale todo).

## 6) Línea de gol (±1.5): apostar cuando la probabilidad del modelo de cubrir difiere de la del precio
| Modelo | Diferencia mínima | Apuestas | G-P-Push | % ganadas | ROI ± 2·se | z |
|---|---|---|---|---|---|---|
| Poisson | 3 pts | 3531 | 2092-1439 | 59.2% | -5.4% ± 2.7 | -4.0 |
| Poisson | 5 pts | 2469 | 1452-1017 | 58.8% | -5.5% ± 3.3 | -3.4 |
| Poisson | 8 pts | 1091 | 620-471 | 56.8% | -5.9% ± 5.1 | -2.3 |

Referencia: el local cubre 47.2% de las veces (sin push).

## 7) Totales (5008 juegos)
RMSE: modelo 2.310 · línea 2.323 · dif de cuadrados -0.061 ± 0.049 → MODELO MEJOR (z=2.5)
Regresión: total real = a + b·(línea) + c·(modelo − línea):  b = 0.669 · **c = 0.418 ± 0.246**
λ del total (peso del modelo sobre la línea): **0.70**; mezcla fuera de muestra contra la línea sola: -0.0731 ± 0.0344 (negativo = mejora).
Apostar Más/Menos cuando el modelo difiere del precio:
| Diferencia mínima | Apuestas | G-P-Push | % ganadas | ROI ± 2·se | z |
|---|---|---|---|---|---|
| 3 pts | 2417 | 1212-1189-16 | 50.5% | -3.6% ± 3.9 | -1.8 |
| 5 pts | 1184 | 619-557-8 | 52.6% | +0.2% ± 5.5 | 0.1 |
| 8 pts | 346 | 199-143-4 | 58.2% | +10.6% ± 10.1 | 2.1 |

Por goles de diferencia:
| Regla | Apuestas | G-P-Push | % ganadas | ROI ± 2·se | z |
|---|---|---|---|---|---|
| Más si modelo ≥ línea + 0.25 | 1557 | 795-749-13 | 51.5% | -6.9% ± 4.6 | -3.0 |
| Menos si modelo ≤ línea − 0.25 | 1196 | 675-520-1 | 56.5% | +2.5% ± 5.2 | 1.0 |
| Más si modelo ≥ línea + 0.5 | 673 | 347-323-3 | 51.8% | -7.0% ± 6.9 | -2.0 |
| Menos si modelo ≤ línea − 0.5 | 322 | 201-121 | 62.4% | +11.6% ± 9.7 | 2.4 |
| Más si modelo ≥ línea + 0.75 | 155 | 80-75 | 51.6% | -7.7% ± 14.4 | -1.1 |
| Menos si modelo ≤ línea − 0.75 | 49 | 35-14 | 71.4% | +26.7% ± 23.2 | 2.3 |


## 8) Sesgos del mercado, sin usar el modelo (apostando 1 unidad al precio real)
**Moneyline por probabilidad del mercado** (cada juego aporta sus dos lados)
| Tramo | Prob. de la casa (con margen) | Apuestas | G-P | % ganadas | ROI ± 2·se | z |
|---|---|---|---|---|---|---|
| Muy perro (<35%) | 31.0% | 1111 | 304-807 | 27.4% | -12.6% ± 8.7 | -2.9 |
| Perro (35–45%) | 42.3% | 2515 | 1053-1462 | 41.9% | -0.9% ± 4.7 | -0.4 |
| Parejo (45–55%) | 52.3% | 2764 | 1382-1382 | 50.0% | -4.5% ± 3.6 | -2.5 |
| Favorito (55–65%) | 61.7% | 2515 | 1462-1053 | 58.1% | -5.7% ± 3.2 | -3.6 |
| Favorito fuerte (65–80%) | 72.9% | 1094 | 791-303 | 72.3% | -0.9% ± 3.7 | -0.5 |
| Gran favorito (>80%) | 84.8% | 17 | 16-1 | 94.1% | +10.9% ± 13.9 | 1.6 |

**Local contra visitante**
| Grupo | Apuestas | G-P | % ganadas | ROI ± 2·se | z |
|---|---|---|---|---|---|
| Todos los locales · apostar al local | 5008 | 2672-2336 | 53.4% | -4.4% ± 2.7 | -3.3 |
| Todos los locales · apostar al visitante | 5008 | 2336-2672 | 46.6% | -4.4% ± 3.1 | -2.9 |
| Locales favoritos · apostar al local | 3170 | 1922-1248 | 60.6% | -4.1% ± 2.8 | -2.9 |
| Locales favoritos · apostar al visitante | 3170 | 1248-1922 | 39.4% | -5.3% ± 4.3 | -2.4 |
| Locales perros · apostar al local | 1838 | 750-1088 | 40.8% | -5.0% ± 5.5 | -1.8 |
| Locales perros · apostar al visitante | 1838 | 1088-750 | 59.2% | -2.8% ± 3.8 | -1.5 |

**Línea de gol por tamaño** (apostar siempre al favorito, al perro, al local favorito o al local perro)
| Grupo | Apuestas | G-P-Push | % ganadas | ROI ± 2·se | z |
|---|---|---|---|---|---|
| Todas · favorito | 5008 | 1898-3110 | 37.9% | -5.9% ± 3.5 | -3.4 |
| Todas · perro | 5008 | 3110-1898 | 62.1% | -3.6% ± 2.2 | -3.3 |
| Todas · local favorito | 3148 | 1200-1948 | 38.1% | -7.4% ± 4.3 | -3.5 |
| Todas · local perro | 1860 | 1162-698 | 62.5% | -5.1% ± 3.5 | -3.0 |

**Totales por línea** (3 líneas con 60+ juegos)
| Grupo | Apuestas | G-P-Push | % ganadas | ROI ± 2·se | z |
|---|---|---|---|---|---|
| Total 5.5 · Más | 1704 | 883-821 | 51.8% | -4.9% ± 4.5 | -2.2 |
| Total 5.5 · Menos | 1704 | 821-883 | 48.2% | -3.1% ± 4.9 | -1.3 |
| Total 6 · Más | 227 | 90-107-30 | 45.7% | -11.4% ± 11.8 | -1.9 |
| Total 6 · Menos | 227 | 107-90-30 | 54.3% | +4.0% ± 11.9 | 0.7 |
| Total 6.5 · Más | 3052 | 1413-1639 | 46.3% | -10.3% ± 3.5 | -5.9 |
| Total 6.5 · Menos | 3052 | 1639-1413 | 53.7% | +1.2% ± 3.4 | 0.7 |

**Más y Menos, por temporada** (¿el mercado de totales se corrige con los años?)
| Temporada | Lado | Apuestas | G-P-Push | % ganadas | ROI ± 2·se | z |
|---|---|---|---|---|---|---|
| 2022 | Más | 1143 | 541-569-33 | 48.7% | -8.3% ± 5.5 | -3.0 |
| 2023 | Más | 1146 | 544-602 | 47.5% | -9.5% ± 5.7 | -3.3 |
| 2024 | Más | 1143 | 529-614 | 46.3% | -11.4% ± 5.7 | -4.0 |
| 2025 | Más | 1145 | 556-589 | 48.6% | -7.9% ± 5.6 | -2.8 |
| 2026 | Más | 431 | 223-208 | 51.7% | -1.8% ± 9.2 | -0.4 |
| 2022 | Menos | 1143 | 569-541-33 | 51.3% | -1.4% ± 5.6 | -0.5 |
| 2023 | Menos | 1146 | 602-544 | 52.5% | +1.5% ± 5.7 | 0.5 |
| 2024 | Menos | 1143 | 614-529 | 53.7% | +2.9% ± 5.7 | 1.0 |
| 2025 | Menos | 1145 | 589-556 | 51.4% | -0.9% ± 5.7 | -0.3 |
| 2026 | Menos | 431 | 208-223 | 48.3% | -6.8% ± 9.4 | -1.5 |


## 9) Lo propio de hockey
Juegos de temporada regular: 7176. Llegan a tiempo extra: **22.3%** (se deciden en OT 67.3% · en shootout 32.7%). El modelo supone 67% de goles en OT entre los empates a 60 min.
Local gana (incluye OT/SO): 53.6% · en 60 min: 41.8% · quien gana en OT/SO es el local el 52.6% de las veces.
Goles por juego: media 6.183 · varianza 5.443 (Poisson puro daría varianza ≈ media; razón 0.880).
**Back-to-back**: 1050 juegos en los que solo uno jugó ayer. Margen real − margen del mercado, por cada back-to-back del visitante (positivo = el local rinde más de lo que el mercado dice): 0.145 ± 0.177 goles (el modelo usa R=0.25). Cero = el mercado ya lo tiene en el precio.
| Regla | Apuestas | G-P | % ganadas | ROI ± 2·se | z |
|---|---|---|---|---|---|
| Visitante en back-to-back (local descansado) · apostar al descansado | 784 | 472-312 | 60.2% | +1.3% ± 6.2 | 0.4 |
| Local en back-to-back (visitante descansado) · apostar al descansado | 266 | 143-123 | 53.8% | +4.7% ± 13.0 | 0.7 |

Empates a 60 minutos (llegan a OT): modelo 15.9% · real 22.5%. Local gana en OT/SO: real 52.6% · modelo 51.1%.
Calibración de P(Más 5.5) del modelo:
| Tramo del modelo | Juegos | Modelo dijo | Real |
|---|---|---|---|
| 0.00–0.40 | 5 | 38.8% | 40.0% |
| 0.40–0.46 | 92 | 44.2% | 54.3% |
| 0.46–0.52 | 558 | 49.5% | 52.3% |
| 0.52–0.58 | 846 | 54.7% | 51.4% |
| 0.58–1.00 | 203 | 59.8% | 51.2% |

Calibración de P(Más 6.5) del modelo:
| Tramo del modelo | Juegos | Modelo dijo | Real |
|---|---|---|---|
| 0.00–0.40 | 229 | 37.8% | 36.2% |
| 0.40–0.46 | 1127 | 43.5% | 45.3% |
| 0.46–0.52 | 1300 | 48.6% | 46.6% |
| 0.52–0.58 | 363 | 54.1% | 52.9% |
| 0.58–1.00 | 33 | 60.0% | 66.7% |

Línea de 6 (con push): el modelo daba Más 43.1% · real 39.6% · push real 13.2% (modelo 13.6%).

## 10) Calibración de la probabilidad de que gane el local
| Tramo | Modelo: juegos | Dijo | Ganó | Mercado: juegos | Dijo | Ganó |
|---|---|---|---|---|---|---|
| 0.00–0.30 | 99 | 26.2% | 33.3% | 103 | 27.1% | 29.1% |
| 0.30–0.40 | 455 | 36.0% | 37.4% | 501 | 35.8% | 36.5% |
| 0.40–0.50 | 1344 | 45.8% | 46.3% | 1234 | 44.9% | 43.5% |
| 0.50–0.60 | 1799 | 54.8% | 53.5% | 1708 | 55.0% | 54.2% |
| 0.60–0.70 | 1037 | 64.0% | 64.6% | 1053 | 64.2% | 63.8% |
| 0.70–1.00 | 274 | 74.4% | 78.1% | 409 | 74.1% | 79.2% |


## 11) Resumen para decidir
```
Parámetros de la última temporada de prueba (2026): {"kM":0.015,"kT":0.008,"carry":0.5,"H":0.08,"R":0.25,"Q":0.25,"KT":0.023,"Z":1,"kS":0.06,"Ws":0.1,"Hs":1.5,"E":1.5}
λ ganador (peso del modelo sobre el mercado): medido 0.00 → recomendado en la app 0.05
λ total: 0.70 → 0.5
El mercado se equivoca 0.011 (relativo) menos que el modelo en el margen → ESC_SIG 0.989
```