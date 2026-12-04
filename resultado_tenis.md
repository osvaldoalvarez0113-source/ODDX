# Tenis: la misma batería de pruebas que las otras apps

Partidos terminados con predicción: 28447 (ATP 11460, WTA 16987), del 2024-01-01 al 2026-12-02. Retiros y W.O. fuera.

## 1) Lo que el modelo no lee (huecos)

Cada factor se agrega a la predicción del modelo con una logística elegida en 2024-2025 y se prueba en 2026. Mejora = cuánto baja la pérdida log ×1000 (positivo = ayuda). Con 9 pruebas hace falta z > 2.8 (Holm) para creerle.

| Factor | Partidos 2026 | Mejora ×1000 | z | Coeficiente | Veredicto |
|---|---|---|---|---|---|
| Días de descanso (tope 30) | 10028 | +0.82 | 1.7 | -0.011 | no se distingue |
| Jugó ayer (o hace menos de 30 h) | 10028 | -0.20 | -1.6 | -0.077 | no se distingue |
| Games del partido anterior si fue hace ≤2 días (cansancio) | 10028 | +0.13 | 1.1 | -0.002 | no se distingue |
| Cara a cara previo | 10028 | +0.05 | 0.3 | 0.215 | no se distingue |
| Forma: % ganado en sus últimos 10 | 10028 | -0.16 | -0.8 | -0.201 | no se distingue |
| Vuelve tras 45+ días sin jugar | 10028 | -0.25 | -0.8 | -0.208 | no se distingue |
| Caída desde su mejor Elo (lesión, bajón) | 10028 | +0.00 | 0.3 | -0.000 | no se distingue |
| Más peso a la superficie (Elo de superficie vs general) | 10028 | -0.06 | -2.0 | -0.013 | empeora |
| Pocos partidos en la base (los dos) | 10028 | -0.00 | -1.0 | -0.002 | no se distingue |
| Todo junto | 10028 | +0.60 | 0.9 | — | no se distingue |

Favorito que jugó ayer un partido de 30+ games: 959 partidos, dijo 62.2%, ganó 58.4%.
Rival que jugó ayer un partido de 30+ games: 1209 partidos, el favorito dijo 62.8%, ganó 65.3%.

## 2) Fórmula calibrada: logit(p) = a + b·logit(modelo)

- ATP: a = -0.031, b = 1.035 (1 = el modelo ya está bien inclinado). En 2026: mejora 0.04 ×1000, z 0.3 (3757 partidos).
- WTA: a = -0.006, b = 1.006 (1 = el modelo ya está bien inclinado). En 2026: mejora 0.02 ×1000, z 0.9 (6271 partidos).

## 3) Contra el mercado (Kalshi)

ATP (KXATPMATCH): eventos resueltos 5261, cruzados con ESPN 3858
  cruzados con ESPN y con precio antes de empezar: 3826 · sin cruce 7 · sin precio 25
WTA (KXWTAMATCH): eventos resueltos 5268, cruzados con ESPN 3769
  cruzados con ESPN y con precio antes de empezar: 3733 · sin cruce 4 · sin precio 32

Precio: la última vela de 1 hora antes de la hora de ESPN. Comprar los dos lados cuesta de más (mediana) 1.0 centavos. ROI con comisión 0.07 × P × (1 − P).

### Quién predice mejor

| | Partidos | Pérdida log modelo | Pérdida log mercado | Acierto modelo | Acierto mercado | Diferencia ×1000 (z) |
|---|---|---|---|---|---|---|
| Todos | 7559 | 0.6092 | 0.5768 | 66.2% | 69.0% | mercado +32.4 (12.9) |
| ATP | 3826 | 0.6205 | 0.5859 | 65.0% | 68.5% | mercado +34.6 (9.3) |
| WTA | 3733 | 0.5976 | 0.5675 | 67.4% | 69.6% | mercado +30.1 (8.9) |
| Dura | 5027 | 0.6071 | 0.5789 | 66.5% | 68.5% | mercado +28.3 (9.9) |
| Arcilla | 1810 | 0.6201 | 0.5734 | 65.1% | 70.6% | mercado +46.7 (8.0) |
| Hierba | 722 | 0.5964 | 0.5712 | 66.6% | 68.6% | mercado +25.1 (2.8) |
| Clasificación | 2315 | 0.6216 | 0.5679 | 64.9% | 69.6% | mercado +53.7 (9.6) |
| Grand Slam | 1784 | 0.5884 | 0.5450 | 68.8% | 72.8% | mercado +43.4 (7.3) |
| Alguno con pocos partidos | 790 | 0.5741 | 0.5043 | 70.9% | 74.7% | mercado +69.9 (6.2) |

λ (peso del modelo sobre el mercado) elegido en la primera mitad: **0.00**. En la segunda mitad la mezcla cambia la pérdida log en 0.00 ×1000 contra el mercado solo (z 4.9; negativo = mejora).

### Apostar donde el modelo ve más que el precio de compra

| Regla | Ganó | ROI |
|---|---|---|
| Todo (referencia) | 50.0% | -7.2% ±1.9 (15118) |
| Modelo 0+ pts encima de la compra | 36.8% | -12.9% ±3.4 (7059) |
| Modelo 3+ pts encima de la compra | 34.7% | -12.8% ±4.0 (5265) |
| Modelo 5+ pts encima de la compra | 33.1% | -14.2% ±4.5 (4139) |
| Modelo 8+ pts encima de la compra | 32.1% | -13.6% ±5.6 (2722) |
| Modelo 12+ pts encima de la compra | 29.0% | -16.8% ±7.7 (1482) |
| Modelo 5+ pts encima, solo 2026 | 33.2% | -14.2% ±4.9 (3531) |
| Modelo 5+ pts encima, solo favoritos del mercado | 57.2% | -9.7% ±5.9 (740) |
| Modelo 5+ pts encima, solo perros del mercado | 27.8% | -15.2% ±5.3 (3399) |

### Picks ganadores (lo que pidió Osvaldo: acertar)

| Filtro | Partidos | Mercado dice | Ganó | ROI a precio de compra |
|---|---|---|---|---|
| Favorito del mercado (todos) | 7559 | 68.5% | 69.2% | -2.4% ±1.6 (7559) |
| Favorito 60-70% | 2276 | 64.7% | 66.6% | -0.5% ±3.0 (2276) |
| Favorito 70-80% | 1664 | 74.6% | 74.3% | -3.0% ±2.8 (1664) |
| Favorito 80-90% | 1011 | 84.4% | 86.4% | 0.6% ±2.5 (1011) |
| Favorito 90-100% | 439 | 93.4% | 95.9% | 1.5% ±2.0 (439) |
| Favorito 60%+ | 5390 | 73.8% | 75.1% | -0.9% ±1.6 (5390) |
| 60%+ y el modelo de acuerdo | 4994 | 74.3% | 75.5% | -1.2% ±1.6 (4994) |
| 60%+ y el modelo le da más | 1180 | 69.9% | 69.7% | -3.3% ±3.8 (1180) |
| 60%+ y el modelo en contra | 396 | 66.9% | 70.5% | 2.2% ±6.7 (396) |
| Perro que el modelo da ganador | 1166 | 41.1% | 40.3% | -8.2% ±6.8 (1166) |
| ⭐ El más seguro de cada día (ATP y WTA aparte) | 803 | 83.5% | 83.7% | -1.9% ±3.2 (803) |
| ⭐ El más seguro de cada día según el MODELO | 803 | 80.4% | 80.7% | -1.9% ±3.6 (803) |
| Favorito del modelo 75%+ | 1453 | 82.9% | 83.8% | -1.3% ±2.4 (1453) |

### Por precio de compra

| Compra | Ganó | ROI |
|---|---|---|
| 5-20¢ | 9.5% | -36.7% ±11.3 (1325) |
| 20-35¢ | 27.8% | -4.7% ±6.3 (2480) |
| 35-50¢ | 40.7% | -6.9% ±3.8 (3475) |
| 50-60¢ | 53.2% | -6.2% ±3.9 (2066) |
| 60-70¢ | 65.4% | -0.8% ±3.0 (2339) |
| 70-80¢ | 73.1% | -3.3% ±2.8 (1733) |
| 80-90¢ | 84.9% | -0.1% ±2.6 (1098) |
| 90-99¢ | 93.0% | -0.8% ±2.4 (528) |

### Patrones (favorito del mercado)

| Situación | Partidos | Mercado dice | Ganó | ROI |
|---|---|---|---|---|
| ATP | 3826 | 68.1% | 68.6% | -2.5% ±2.2 (3826) |
| WTA | 3733 | 68.9% | 69.8% | -2.2% ±2.2 (3733) |
| Dura | 5027 | 68.2% | 68.7% | -2.8% ±1.9 (5027) |
| Arcilla | 1810 | 69.1% | 70.8% | -0.4% ±3.1 (1810) |
| Hierba | 722 | 68.7% | 68.6% | -3.8% ±5.1 (722) |
| Clasificación | 2315 | 68.1% | 69.8% | -1.1% ±2.8 (2315) |
| Grand Slam | 1784 | 70.7% | 73.0% | 0.3% ±3.0 (1784) |
| Final / semifinal | 1537 | 66.1% | 66.3% | -2.8% ±3.6 (1537) |
| El favorito jugó ayer | 1740 | 65.7% | 66.7% | -1.8% ±3.4 (1740) |
| El favorito jugó ayer 30+ games | 276 | 64.7% | 64.9% | -4.0% ±8.7 (276) |
| El favorito viene de 30+ días sin jugar | 515 | 67.8% | 69.3% | -1.5% ±6.0 (515) |
| El rival viene de 30+ días sin jugar | 831 | 71.2% | 72.9% | -1.4% ±4.4 (831) |
| Alguno con pocos partidos en la base | 790 | 74.2% | 74.8% | -2.3% ±4.3 (790) |

Con muchas filas, alguna sale bien por azar: solo cuenta si ROI/margen ≥ 2 y se repite por año.

Por año: 2025: favorito 60%+ -3.0% ±3.8 (976), modelo 5+ pts -14.5% ±11.7 (608) · 2026: favorito 60%+ -0.5% ±1.8 (4414), modelo 5+ pts -14.2% ±4.9 (3531)
