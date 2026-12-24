
# NFL · medición contra el mercado

Generado: 2026-12-24T07:38:46.501Z

Ejemplo crudo de una línea (para depurar el lector):
```
{"$ref":"http://sports.core.api.espn.com/v2/sports/football/leagues/nfl/events/401127928/competitions/401127928/odds/2000?lang=en&region=us","provider":{"$ref":"http://sports.core.api.espn.com/v2/sports/football/leagues/nfl/providers/2000?lang=en&region=us","id":"2000","name":"Bet 365","priority":0},"bettingOdds":{"homeTeam":{"$ref":"http://sports.core.api.espn.com/v2/sports/football/leagues/nfl/seasons/2019/teams/5?lang=en&region=us"},"awayTeam":{"$ref":"http://sports.core.api.espn.com/v2/sports/football/leagues/nfl/seasons/2019/teams/10?lang=en&region=us"},"teamOdds":{"liveSpreadAway":{"oddId":"38884777","value":"10/11","betSlipUrl":"https://www.bet365.com/dl/sportsbookredirect?affiliate=365_728986&bs=80157129-38884777~10/11&bet=1"},"liveWinningMarginAway":{"oddId":"263648832","value":"10/3","betSlipUrl":"https://www.bet365.com/dl/sportsbookredirect?affiliate=365_728986&bs=80165263-263648832~10/3&bet=1"},"liveTotalUnder":{"oddId":"38884782","value":"10/11","betSlipUrl":"https://www.bet365.com/dl/sportsbookredirect?affiliate=365_728986&bs=80157131-38884782~10/11&bet=1"},"liveTotalHandicap":{"oddId":"38884782","value":"44.0","betSlipUrl":"https://www.bet365.com/dl/sportsbookredirect?affiliate=365_728986&bs=80157131-38884782~44.0&bet=1"},"liveTotalOver":{"oddId":"38884781","value":"10/11","betSlipUrl":"https://www.bet365.com/dl/sportsbookredirect?affiliate=365_728986&bs=80157131-38884781~10/11&bet=1"},"preMatchMoneyLineHome":{"oddId":"38884780","value":"2/5","betSlipUrl":"http
```
## 0) Datos
| Temporada | Juegos (regular) | Con moneyline | Con línea de handicap | Con total |
|---|---|---|---|---|
| 2016 | 256 | 0 | 0 | 0 |
| 2017 | 256 | 0 | 0 | 0 |
| 2018 | 256 | 0 | 0 | 0 |
| 2019 | 256 | 256 | 256 | 256 |
| 2020 | 256 | 256 | 256 | 256 |
| 2021 | 272 | 272 | 272 | 272 |
| 2022 | 271 | 271 | 271 | 271 |
| 2023 | 272 | 272 | 272 | 272 |
| 2024 | 272 | 271 | 271 | 271 |
| 2025 | 272 | 272 | 272 | 272 |
| 2026 | 224 | 224 | 224 | 224 |

Playoffs en el archivo (se usan para ratings, no para las pruebas): 128.

## 1) Parámetros elegidos usando SOLO temporadas anteriores
| Temporada de prueba | Parámetros |
|---|---|
| 2019 | {"kM":0.08,"kT":0.04,"carry":0.8,"H":2.4,"Rs":0,"Bb":0.8,"Z":1} |
| 2020 | {"kM":0.08,"kT":0.04,"carry":0.5,"H":1.2,"Rs":0,"Bb":0,"Z":1} |
| 2021 | {"kM":0.08,"kT":0.04,"carry":0.5,"H":1.2,"Rs":0,"Bb":0,"Z":1} |
| 2022 | {"kM":0.05,"kT":0.02,"carry":0.8,"H":1.8,"Rs":2,"Bb":0,"Z":1} |
| 2023 | {"kM":0.08,"kT":0.04,"carry":0.5,"H":2.4,"Rs":2,"Bb":1.6,"Z":1} |
| 2024 | {"kM":0.05,"kT":0.04,"carry":0.5,"H":2.4,"Rs":0,"Bb":1.6,"Z":1} |
| 2025 | {"kM":0.08,"kT":0.04,"carry":0.65,"H":2.4,"Rs":2,"Bb":0,"Z":1} |
| 2026 | {"kM":0.11,"kT":0.04,"carry":0.5,"H":1.8,"Rs":2,"Bb":1.6,"Z":1} |

Juegos de prueba (temporadas 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026): 1581.

## 2) Ganador: modelo contra el mercado (moneyline de cierre sin margen)
Pérdida logarítmica (más baja = mejor). "dif" = modelo − mercado: positivo = el mercado acierta más.
|  | Juegos | Modelo | Mercado | dif ± 2·se | Veredicto |
|---|---|---|---|---|---|
| Log-loss | 1577 | 0.6375 | 0.5960 | 0.0414 ± 0.0105 | MERCADO MEJOR (z=7.9) |
| Brier | 1577 | 0.2230 | 0.2051 | 0.0179 ± 0.0046 | MERCADO MEJOR (z=7.7) |

Apertura contra cierre (574 juegos con las dos): log-loss de la línea de APERTURA 0.6096 contra 0.5895 del cierre (dif apertura−cierre 0.0201 ± 0.0154; positivo = el cierre es mejor, el mercado aprende durante el día).
Acierto del favorito: modelo 64.0% · mercado 68.3%. Local gana: 53.5% (el mercado le daba 54.2%).

## 3) Mezcla mercado + modelo (en el espacio logit): predictor = mercado + λ·(modelo − mercado)
λ se ajusta con las demás temporadas y se prueba en la que quedó afuera.
| Temporada probada | λ ajustado con las otras | Juegos |
|---|---|---|
| 2019 | 0.00 | 191 |
| 2020 | 0.00 | 191 |
| 2021 | 0.00 | 207 |
| 2022 | 0.00 | 206 |
| 2023 | 0.00 | 208 |
| 2024 | 0.00 | 208 |
| 2025 | 0.00 | 208 |
| 2026 | 0.00 | 158 |

λ con todos los juegos: **0.00**. Mezcla fuera de muestra contra el mercado solo: dif -0.00000 ± 0.00000 (negativo = la mezcla mejora) · no se distingue (z=-0.7).

## 4) Apostar al ganador cuando el modelo discrepa del mercado (1 unidad por juego, al precio real de la casa)
"A precio justo" = la misma apuesta si pagaran el precio sin margen (aísla cuánto cuesta el margen de la casa).
| Predictor | Diferencia mínima | Apuestas | G-P | % ganadas | ROI ± 2·se | z | ROI a precio justo |
|---|---|---|---|---|---|---|---|
| Modelo puro | 2 pts | 1283 | 473-810 | 36.9% | -17.2% ± 7.0 | -4.9 | -13.8% |
| Modelo puro | 3 pts | 1148 | 411-737 | 35.8% | -17.4% ± 7.5 | -4.6 | -14.1% |
| Modelo puro | 5 pts | 883 | 291-592 | 33.0% | -20.0% ± 8.7 | -4.6 | -16.7% |
| Modelo puro | 8 pts | 568 | 172-396 | 30.3% | -20.2% ± 11.3 | -3.6 | -16.9% |
| Mezcla λ=0.00 | 2 pts | 0 | — | — | — | — | +0.0% |
| Mezcla λ=0.00 | 3 pts | 0 | — | — | — | — | +0.0% |

Para separar un ROI real de la suerte hacen falta miles de apuestas: con ~1,000 apuestas el margen de error (±2·se) ronda ±6–7 puntos de ROI.

## 5) Margen esperado: modelo contra la línea de handicap de cierre (1581 juegos)
RMSE en puntos: modelo 13.120 · mercado 12.601 · dif de cuadrados 13.368 ± 4.349 → MERCADO MEJOR (z=6.1)
Regresión: margen real = a + b·(mercado) + c·(modelo − mercado):  b = 1.054 ± 0.106 · **c = -0.076 ± 0.206** (0 = el modelo no agrega nada a la línea; 1 = vale todo).

## 6) Handicap (spread): apostar cuando la probabilidad del modelo de cubrir difiere de la del precio
| Modelo | Diferencia mínima | Apuestas | G-P-Push | % ganadas | ROI ± 2·se | z |
|---|---|---|---|---|---|---|
| Normal | 3 pts | 1171 | 552-607-12 | 47.6% | -8.6% ± 5.6 | -3.1 |
| Normal | 5 pts | 915 | 435-473-7 | 47.9% | -8.0% ± 6.3 | -2.5 |
| Normal | 8 pts | 605 | 284-317-4 | 47.3% | -9.3% ± 7.8 | -2.4 |
| Con números clave | 3 pts | 1185 | 551-623-11 | 46.9% | -10.0% ± 5.5 | -3.6 |
| Con números clave | 5 pts | 953 | 447-496-10 | 47.4% | -9.1% ± 6.2 | -3.0 |
| Con números clave | 8 pts | 624 | 298-322-4 | 48.1% | -7.9% ± 7.7 | -2.1 |

Por puntos de diferencia entre el modelo y la línea (modelo − línea):
| Diferencia | Apuestas | G-P-Push | % ganadas | ROI ± 2·se | z |
|---|---|---|---|---|---|
| 1 pts | 1161 | 546-603-12 | 47.5% | -9.2% ± 5.6 | -3.3 |
| 1.5 pts | 969 | 456-505-8 | 47.5% | -9.4% ± 6.1 | -3.1 |
| 2 pts | 796 | 379-411-6 | 48.0% | -8.4% ± 6.7 | -2.5 |
| 3 pts | 496 | 245-247-4 | 49.8% | -4.8% ± 8.6 | -1.1 |
| 4 pts | 315 | 160-152-3 | 51.3% | -2.1% ± 10.7 | -0.4 |

Referencia: el local cubre 49.1% de las veces (sin push).

## 7) Totales (1581 juegos)
RMSE: modelo 13.595 · línea 12.929 · dif de cuadrados 17.671 ± 5.189 → MERCADO MEJOR (z=6.8)
Regresión: total real = a + b·(línea) + c·(modelo − línea):  b = 0.820 · **c = -0.286 ± 0.248**
λ del total (peso del modelo sobre la línea): **0.00**; mezcla fuera de muestra contra la línea sola: 0.0000 ± 0.0000 (negativo = mejora).
Apostar Más/Menos cuando el modelo difiere del precio:
| Diferencia mínima | Apuestas | G-P-Push | % ganadas | ROI ± 2·se | z |
|---|---|---|---|---|---|
| 3 pts | 1156 | 562-583-11 | 49.1% | -4.1% ± 5.9 | -1.4 |
| 5 pts | 909 | 453-449-7 | 50.2% | -1.4% ± 6.8 | -0.4 |
| 8 pts | 576 | 276-296-4 | 48.3% | -3.7% ± 8.9 | -0.8 |

Por puntos de diferencia:
| Regla | Apuestas | G-P-Push | % ganadas | ROI ± 2·se | z |
|---|---|---|---|---|---|
| Más si modelo ≥ línea + 1.5 | 634 | 303-326-5 | 48.2% | -6.0% ± 8.0 | -1.5 |
| Menos si modelo ≤ línea − 1.5 | 348 | 180-164-4 | 52.3% | +0.7% ± 10.4 | 0.1 |
| Más si modelo ≥ línea + 3 | 358 | 157-198-3 | 44.2% | -12.6% ± 10.8 | -2.3 |
| Menos si modelo ≤ línea − 3 | 171 | 89-81-1 | 52.4% | +1.5% ± 15.3 | 0.2 |
| Más si modelo ≥ línea + 4.5 | 187 | 81-105-1 | 43.5% | -11.5% ± 15.9 | -1.4 |
| Menos si modelo ≤ línea − 4.5 | 73 | 44-29 | 60.3% | +18.3% ± 24.2 | 1.5 |


## 8) Sesgos del mercado, sin usar el modelo (apostando 1 unidad al precio real)
**Moneyline por probabilidad del mercado** (cada juego aporta sus dos lados)
| Tramo | Prob. de la casa (con margen) | Apuestas | G-P | % ganadas | ROI ± 2·se | z |
|---|---|---|---|---|---|---|
| Muy perro (<35%) | 25.3% | 809 | 184-625 | 22.7% | -12.1% ± 12.1 | -2.0 |
| Perro (35–45%) | 41.9% | 574 | 227-347 | 39.5% | -5.2% ± 9.8 | -1.1 |
| Parejo (45–55%) | 52.1% | 388 | 194-194 | 50.0% | -4.2% ± 9.8 | -0.9 |
| Favorito (55–65%) | 62.2% | 574 | 347-227 | 60.5% | -2.6% ± 6.6 | -0.8 |
| Favorito fuerte (65–80%) | 75.1% | 592 | 439-153 | 74.2% | -1.3% ± 4.8 | -0.5 |
| Gran favorito (>80%) | 89.0% | 217 | 186-31 | 85.7% | -3.8% ± 5.4 | -1.4 |

**Local contra visitante**
| Grupo | Apuestas | G-P | % ganadas | ROI ± 2·se | z |
|---|---|---|---|---|---|
| Todos los locales · apostar al local | 1577 | 843-734 | 53.5% | -6.6% ± 5.2 | -2.5 |
| Todos los locales · apostar al visitante | 1577 | 734-843 | 46.5% | -4.4% ± 6.3 | -1.4 |
| Locales favoritos · apostar al local | 921 | 632-289 | 68.6% | -3.5% ± 4.5 | -1.6 |
| Locales favoritos · apostar al visitante | 921 | 289-632 | 31.4% | -7.4% ± 10.0 | -1.5 |
| Locales perros · apostar al local | 656 | 211-445 | 32.2% | -11.0% ± 10.9 | -2.0 |
| Locales perros · apostar al visitante | 656 | 445-211 | 67.8% | -0.2% ± 5.5 | -0.1 |

**Handicap por tamaño** (apostar siempre al favorito, al perro, al local favorito o al local perro)
| Grupo | Apuestas | G-P-Push | % ganadas | ROI ± 2·se | z |
|---|---|---|---|---|---|
| Línea 0–3 · favorito | 531 | 270-252-9 | 51.7% | -2.1% ± 8.2 | -0.5 |
| Línea 0–3 · perro | 531 | 252-270-9 | 48.3% | -7.1% ± 8.3 | -1.7 |
| Línea 0–3 · local favorito | 281 | 133-142-6 | 48.4% | -8.2% ± 11.2 | -1.5 |
| Línea 0–3 · local perro | 250 | 110-137-3 | 44.5% | -14.0% ± 12.1 | -2.3 |
| Línea 3.5–6 · favorito | 459 | 214-242-3 | 46.9% | -9.7% ± 8.9 | -2.2 |
| Línea 3.5–6 · perro | 459 | 242-214-3 | 53.1% | +0.8% ± 8.8 | 0.2 |
| Línea 3.5–6 · local favorito | 267 | 120-146-1 | 45.1% | -12.9% ± 11.8 | -2.2 |
| Línea 3.5–6 · local perro | 192 | 96-94-2 | 50.5% | -3.9% ± 13.7 | -0.6 |
| Línea 6.5–10 · favorito | 404 | 197-202-5 | 49.4% | -5.8% ± 9.4 | -1.2 |
| Línea 6.5–10 · perro | 404 | 202-197-5 | 50.6% | -3.3% ± 9.5 | -0.7 |
| Línea 6.5–10 · local favorito | 247 | 125-119-3 | 51.2% | -2.3% ± 12.1 | -0.4 |
| Línea 6.5–10 · local perro | 157 | 83-72-2 | 53.5% | +2.3% ± 15.2 | 0.3 |
| Línea 10.5+ · favorito | 181 | 93-86-2 | 52.0% | -0.7% ± 14.2 | -0.1 |
| Línea 10.5+ · perro | 181 | 86-93-2 | 48.0% | -8.2% ± 14.1 | -1.2 |
| Línea 10.5+ · local favorito | 137 | 73-62-2 | 54.1% | +3.6% ± 16.3 | 0.4 |
| Línea 10.5+ · local perro | 44 | 24-20 | 54.5% | +3.9% ± 28.9 | 0.3 |

**Totales por línea** (9 líneas con 60+ juegos)
| Grupo | Apuestas | G-P-Push | % ganadas | ROI ± 2·se | z |
|---|---|---|---|---|---|
| Total 40.5 · Más | 64 | 32-32 | 50.0% | +1.1% ± 27.6 | 0.1 |
| Total 40.5 · Menos | 64 | 32-32 | 50.0% | -3.7% ± 24.3 | -0.3 |
| Total 41.5 · Más | 105 | 55-50 | 52.4% | +0.1% ± 18.7 | 0.0 |
| Total 41.5 · Menos | 105 | 50-55 | 47.6% | -9.8% ± 18.6 | -1.1 |
| Total 42.5 · Más | 64 | 34-30 | 53.1% | +0.8% ± 23.9 | 0.1 |
| Total 42.5 · Menos | 64 | 30-34 | 46.9% | -10.1% ± 24.2 | -0.8 |
| Total 43.5 · Más | 98 | 53-45 | 54.1% | +3.8% ± 19.5 | 0.4 |
| Total 43.5 · Menos | 98 | 45-53 | 45.9% | -12.1% ± 19.4 | -1.2 |
| Total 44.5 · Más | 114 | 63-51 | 55.3% | +5.8% ± 17.9 | 0.6 |
| Total 44.5 · Menos | 114 | 51-63 | 44.7% | -14.9% ± 17.8 | -1.7 |
| Total 45.5 · Más | 90 | 47-43 | 52.2% | -0.5% ± 20.2 | -0.0 |
| Total 45.5 · Menos | 90 | 43-47 | 47.8% | -8.4% ± 20.3 | -0.8 |
| Total 46.5 · Más | 84 | 43-41 | 51.2% | -2.5% ± 20.9 | -0.2 |
| Total 46.5 · Menos | 84 | 41-43 | 48.8% | -0.1% ± 26.8 | -0.0 |
| Total 47.5 · Más | 94 | 49-45 | 52.1% | +0.2% ± 19.9 | 0.0 |
| Total 47.5 · Menos | 94 | 45-49 | 47.9% | -9.7% ± 19.6 | -1.0 |
| Total 48.5 · Más | 76 | 39-37 | 51.3% | -2.1% ± 22.0 | -0.2 |
| Total 48.5 · Menos | 76 | 37-39 | 48.7% | -7.3% ± 22.0 | -0.7 |

**Más y Menos, por temporada** (¿el mercado de totales se corrige con los años?)
| Temporada | Lado | Apuestas | G-P-Push | % ganadas | ROI ± 2·se | z |
|---|---|---|---|---|---|---|
| 2019 | Más | 191 | 92-99 | 48.2% | -1.0% ± 16.3 | -0.1 |
| 2020 | Más | 191 | 90-98-3 | 47.9% | -8.4% ± 13.7 | -1.2 |
| 2021 | Más | 208 | 98-107-3 | 47.8% | -8.6% ± 13.2 | -1.3 |
| 2022 | Más | 207 | 92-112-3 | 45.1% | -13.7% ± 13.1 | -2.1 |
| 2023 | Más | 208 | 95-110-3 | 46.3% | -11.4% ± 13.1 | -1.7 |
| 2024 | Más | 208 | 117-91 | 56.3% | +7.7% ± 13.2 | 1.2 |
| 2025 | Más | 208 | 111-97 | 53.4% | +1.9% ± 13.2 | 0.3 |
| 2026 | Más | 160 | 89-71 | 55.6% | +6.1% ± 15.0 | 0.8 |
| 2019 | Menos | 191 | 99-92 | 51.8% | +3.5% ± 16.4 | 0.4 |
| 2020 | Menos | 191 | 98-90-3 | 52.1% | -0.3% ± 13.7 | -0.0 |
| 2021 | Menos | 208 | 107-98-3 | 52.2% | -0.5% ± 13.1 | -0.1 |
| 2022 | Menos | 207 | 112-92-3 | 54.9% | +4.8% ± 13.1 | 0.7 |
| 2023 | Menos | 208 | 110-95-3 | 53.7% | +2.5% ± 13.2 | 0.4 |
| 2024 | Menos | 208 | 91-117 | 43.8% | -16.5% ± 13.2 | -2.5 |
| 2025 | Menos | 208 | 97-111 | 46.6% | -10.8% ± 13.3 | -1.6 |
| 2026 | Menos | 160 | 71-89 | 44.4% | -14.8% ± 15.1 | -2.0 |


## 9) Lo propio de fútbol americano
Juegos de temporada regular: 2863. Empates: 12 (0.42%). Tiempo extra: 5.6%. Local gana: 54.2%.
Margen medio (local − visitante) 1.70 · desviación 14.15. Total medio 45.63 · desviación 13.91.
**Números clave**: frecuencia real de cada margen exacto contra lo que daría una curva normal con la misma desviación
| Margen | Real | Normal | Real / Normal |
|---|---|---|---|
| 0 | 0.42% | 2.82% | 0.15 |
| 1 | 4.61% | 5.58% | 0.83 |
| 2 | 4.75% | 5.54% | 0.86 |
| 3 | 14.57% | 5.47% | 2.66 |
| 4 | 4.68% | 5.38% | 0.87 |
| 5 | 4.40% | 5.26% | 0.84 |
| 6 | 6.78% | 5.12% | 1.32 |
| 7 | 8.45% | 4.96% | 1.70 |
| 8 | 4.51% | 4.78% | 0.94 |
| 9 | 1.68% | 4.59% | 0.37 |
| 10 | 4.82% | 4.38% | 1.10 |
| 11 | 1.99% | 4.16% | 0.48 |
| 12 | 1.92% | 3.93% | 0.49 |
| 13 | 1.96% | 3.69% | 0.53 |
| 14 | 4.96% | 3.46% | 1.44 |
| 15 | 1.75% | 3.22% | 0.54 |
| 16 | 2.20% | 2.98% | 0.74 |
| 17 | 3.74% | 2.75% | 1.36 |
| 20 | 2.10% | 2.09% | 1.00 |
| 21 | 2.27% | 1.89% | 1.20 |

Pesos clave medidos con todo el historial (para |margen| = 0..45): 0.35 0.78 0.86 2.79 0.85 0.85 1.34 1.74 1.02 0.41 1.13 0.51 0.52 0.59 1.42 0.56 0.73 1.37 0.91 0.54 0.91 1.09
**Push en líneas enteras** (lo que pasa cuando el margen cae justo en la línea)
| Línea | Juegos | Push real | Push que daría la normal | Push con números clave |
|---|---|---|---|---|
| 1 | 44 | 0.0% | 3.0% | 2.3% |
| 2 | 35 | 2.9% | 3.0% | 2.3% |
| 3 | 172 | 4.7% | 3.0% | 7.7% |
| 4 | 40 | 5.0% | 3.0% | 2.2% |
| 6 | 39 | 2.6% | 3.0% | 3.8% |
| 7 | 68 | 2.9% | 3.0% | 5.3% |
| 10 | 27 | 11.1% | 3.0% | 3.3% |

**Descanso**: margen real − margen de la línea (positivo = el local rinde más de lo que la línea dice)
| Situación | Juegos | Margen real − línea |
|---|---|---|
| Local viene de bye (11+ días) | 117 | -0.42 ± 1.90 |
| Visitante viene de bye | 118 | 0.18 ± 2.45 |

**Totales por situación**: total real − línea, y ROI de apostar siempre Más
| Situación | Juegos | Total real − línea | ROI de Más ± 2·se |
|---|---|---|---|
| Techo cerrado | 433 | 2.63 ± 1.27 | +7.7% ± 9.6 |
| Al aire libre | 1148 | 0.11 ± 0.75 | -8.0% ± 5.7 |
| Semanas 5–12 | 915 | 0.01 ± 0.82 | -7.4% ± 6.5 |
| Semanas 13–18 | 666 | 1.87 ± 1.05 | +1.4% ± 7.4 |
| Juego de noche (jueves/domingo/lunes, 8pm ET o después) | 324 | -0.97 ± 1.50 | -15.5% ± 10.5 |


## 10) Calibración de la probabilidad de que gane el local
| Tramo | Modelo: juegos | Dijo | Ganó | Mercado: juegos | Dijo | Ganó |
|---|---|---|---|---|---|---|
| 0.00–0.30 | 119 | 22.8% | 29.4% | 208 | 22.6% | 18.3% |
| 0.30–0.40 | 172 | 35.7% | 30.8% | 206 | 35.3% | 36.9% |
| 0.40–0.50 | 296 | 45.2% | 41.2% | 242 | 44.2% | 40.1% |
| 0.50–0.60 | 350 | 55.1% | 52.9% | 267 | 55.8% | 55.1% |
| 0.60–0.70 | 312 | 65.0% | 62.5% | 252 | 64.5% | 63.9% |
| 0.70–1.00 | 328 | 78.3% | 77.1% | 402 | 78.8% | 80.6% |


## 11) Resumen para decidir
```
Parámetros de la última temporada de prueba (2026): {"kM":0.11,"kT":0.04,"carry":0.5,"H":1.8,"Rs":2,"Bb":1.6,"Z":1}
λ ganador (peso del modelo sobre el mercado): medido 0.00 → recomendado en la app 0.05
λ total: 0.00 → 0.05
El mercado se equivoca 0.040 (relativo) menos que el modelo en el margen → ESC_SIG 0.96
```