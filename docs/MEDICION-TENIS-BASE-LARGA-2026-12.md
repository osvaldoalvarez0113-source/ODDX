# Tenis con Challengers e ITF: una base larga para el Modelo OVA (17-dic-2026)

Pedido de Osvaldo: buscar en Hugging Face datos que le sirvan a OVA. El modelo de tenis era el que más lejos estaba (en la liga, 54.7%
contra 61.1% de Tennis Abstract en los mismos 95 juegos) y la batería de noviembre ya decía por qué: «el mercado conoce Challengers e ITF
y ESPN no».

## El dato

- `Aneeshers/tennis-sackmann-archive` (Hugging Face), copia del archivo de **Jeff Sackmann** (Tennis Abstract), que ya no está en línea.
  Se bajó de su copia oficial en GitHub, porque la red de la sesión no deja entrar a huggingface.co.
- 2008 a **1-jun-2026**: 952,190 partidos jugados de ATP, WTA, clasificaciones, Challengers e ITF, con superficie y puntos de saque.
- Licencia **CC BY-NC-SA 4.0**: uso no comercial y con crédito a Jeff Sackmann. Aquí se guardan los guiones y el Elo que sale de ellos, no los partidos. Si algún día
  se cobra por OVA, hay que quitarla.

## Cómo se midió

Se hizo un Elo (general + superficie) con esa base. Los ajustes se escogieron **solo con 2018-2023**. Después se probó como se usaría de
verdad: la base se corta en una fecha y desde ahí el Elo sigue **solo con los resultados de ESPN**. Cortes: 1-ene-2024, 1-ene-2025,
1-ene-2026 y 2-jun-2026. Cada partido se predice con lo de antes. Los pesos de la mezcla se escogen en 2024-25 y se prueban en 2026, y al
revés. La comparación es contra `pW` de `preds-tenis.json`, el % que enseña la app (su ajuste se escogió con 2024-25, así que ahí la app
juega con ventaja).

## Resultado: pasa

| Modelo (28,191 partidos) | Aciertos | Mejora de la pérdida | z | Bloques mejores |
|---|---|---|---|---|
| OVA de antes | 64.95% | | | |
| Solo la base larga | 66.14% (+337) | 13.3 milésimas | 11.3 | 8 de 8 |
| **OVA + base larga** | **66.12% (+331)** | **13.7 milésimas** | **14.3** | **8 de 8** |
| OVA + base larga + saque | 66.12% (+332) | 13.8 milésimas | 14.4 | 8 de 8 |

Entra **OVA + base larga**, sin saque: el saque no agrega nada que se distinga y después de junio no hay de dónde leerlo.

| OVA + base larga | 2024 | 2025 | 2026 ene-may | 2026 jun-dic |
|---|---|---|---|---|
| ATP | 63.9 → 64.9% | 64.3 → 65.3% | 64.1 → 67.0% | 65.2 → 65.4% |
| WTA | 65.5 → 66.1% | 64.7 → 66.5% | 66.0 → 67.1% | 65.9 → 67.2% |

Donde más sube: clasificaciones (ATP 61.7 → 64.0%, WTA 65.9 → 67.9%) y partidos con alguien de menos de 10 partidos en ESPN (ATP 68.2 → 70.1%,
WTA 69.9 → 73.4%). En cuadro principal sube menos (ATP 65.5 → 66.0%, WTA 65.2 → 66.0%).

**Correcciones del mismo día.** La primera versión decía +283 y z 13.2. Al pasarla a la app salieron tres errores: (1) los partidos de ESPN entraban en
orden de número y no siempre de fecha; (2) varios nombres no se cruzaban (Wang Xinyu es «Xin Yu Wang» en el archivo, O'Connell, Merida) y el modelo los
trataba como desconocidos, lo que **empeoraba** esos partidos; (3) la primera versión del robot contaba dos veces los torneos que empezaron el 1 de
junio. Los tres están arreglados y los números de arriba ya son los buenos. Los partidos con alguien que de verdad no está en la base (unos 160) quedan
fuera: ahí la app deja el % de siempre.

## Lo que no hace

- **No le gana al mercado.** En los partidos con precio de Kalshi (unos 7,500): OVA 66.2%, mezcla nueva 67.0%, mercado 68.9%. Sumada al precio no
  mejora (z −0.6 y 1.1). Con precio, la app sigue con 95% mercado y casi no cambia.
- **En ATP ayuda menos:** de junio a diciembre de 2026, +4 aciertos de 1,879 (z 1.4).
- **Sin precio de Kalshi en 2026:** WTA 64.4 → 66.6% en 3,104 (z 8.4); en ATP no se distingue (64.4 → 64.7% en 658, z 0.7).
- **Se gasta.** El archivo terminó el 1-jun-2026. Mejora según la edad de la base, en milésimas y aciertos (los cortes comparten partidos, no son
  pruebas independientes):

| Meses desde el corte | ATP | WTA |
|---|---|---|
| 0 a 6 | +10.0 (+145 de 11,817) | +17.9 (+244 de 17,345) |
| 6 a 12 | +5.8 (+72 de 9,020) | +14.1 (+156 de 14,046) |
| 12 a 18 | +2.8 (+41 de 7,514) | +9.8 (+89 de 11,809) |
| 18 a 24 | −1.6 (+33 de 5,220) | +5.8 (+63 de 8,881) |

La edad de la base y los grupos se sacaron con pesos fijos, no cruzados: sirven para ver dónde ayuda, no como prueba.

## Cómo quedó en la app (17-dic-2026)

- `scripts/tenis-base.json`: nivel de cada jugador al 2-jun-2026 (8,785 jugadores), con crédito y licencia. Solo lo lee el robot.
- `scripts/tenis_datos.js` lo sigue con los resultados de ESPN y escribe `largo` (por jugador) y `params[circuito].larga` en `ratings-tenis.json`.
- `conBase()` en `modelo-tenis.js` hace la mezcla. La usan igual `tenis.js`, la liga (`scripts/liga.js`, fila «Modelo OVA») y el robot. Si uno de los
  dos jugadores no está en la base, no toca nada.
- `preds-tenis.json` trae `pW` (con la base) y `pOva` (sin ella) desde el 2 de junio, y la Medición de la app enseña las dos.
- En la liga, la fila «Modelo OVA» de tenis junta lo de antes del cambio con lo de después.
- **Se apaga sola:** ATP el 1-jul-2027, WTA el 1-jun-2028. Antes hay que volver a medirla o conseguir otra fuente con Challengers e ITF.

## Cómo repetirla

Guiones en `scripts/medicion/tenis_base/`. En esa carpeta: clonar el archivo como `sack/` (carpetas `atp` y `wta`), poner en `ova/`
`partidos-tenis.json` y `preds-tenis.json` (rama `datos-tenis`) y `kalshi.json` (= `filas_tenis_kalshi.json`, rama `resultados-tenis`), y correr:
`gcc -O3 -shared -fPIC -o elo.so elo.c -lm`, `node espn.js`, `datos.py`, `ajustar2.py`, `mezcla.py`, `ataque.py`, `edad6.py`; `semilla.py` hace `tenis-base.json`.

## Otros datos vistos en Hugging Face (sin medir)

- `ngeorgea/transfermarkt-player-scores` (CC0): alineaciones y valor de mercado de cada jugador de fútbol con fecha. Candidato siguiente: ¿el
  valor del once titular mejora el modelo de fútbol? Solo está en Hugging Face, hay que bajarlo de ahí.
- `minmaxxxer/*` y `oliviersportsdata/*`: cuotas de cierre. OVA ya guarda las suyas.
- `jjerlee/nhl-analytics`, `cdechoch/nba-data-archive`: jugada por jugada de NHL y NBA. Lo parecido (xG de NHL, ritmo de NBA) ya se midió y no entró.
