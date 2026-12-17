# Tenis con Challengers e ITF: una base larga para el Modelo OVA (17-dic-2026)

Pedido de Osvaldo: buscar en Hugging Face datos que le sirvan a OVA. El modelo de tenis era el que más lejos estaba (en la liga, 54.7%
contra 61.1% de Tennis Abstract en los mismos 95 juegos) y la batería de noviembre ya decía por qué: «el mercado conoce Challengers e ITF
y ESPN no».

## El dato

- `Aneeshers/tennis-sackmann-archive` (Hugging Face), copia del archivo de **Jeff Sackmann** (Tennis Abstract), que ya no está en línea.
  Se bajó de su copia oficial en GitHub, porque la red de la sesión no deja entrar a huggingface.co.
- 2008 a **1-jun-2026**: 952,190 partidos jugados de ATP, WTA, clasificaciones, Challengers e ITF, con superficie y puntos de saque.
- Licencia **CC BY-NC-SA 4.0**: uso no comercial y con crédito a Jeff Sackmann. Aquí solo se guardan los guiones, no los datos.

## Cómo se midió

Se hizo un Elo (general + superficie) con esa base. Los ajustes se escogieron **solo con 2018-2023**. Después se probó como se usaría de
verdad: la base se corta en una fecha y desde ahí el Elo sigue **solo con los resultados de ESPN**. Cortes: 1-ene-2024, 1-ene-2025,
1-ene-2026 y 2-jun-2026. Cada partido se predice con lo de antes. Los pesos de la mezcla se escogen en 2024-25 y se prueban en 2026, y al
revés. La comparación es contra `pW` de `preds-tenis.json`, el % que enseña la app (su ajuste se escogió con 2024-25, así que ahí la app
juega con ventaja).

## Resultado: pasa

| Modelo (28,352 partidos) | Aciertos | Mejora de la pérdida | z | Bloques mejores |
|---|---|---|---|---|
| OVA de hoy | 65.03% | | | |
| Solo la base larga | 66.13% (+312) | 9.8 milésimas | 7.4 | 7 de 8 |
| **OVA + base larga** | **66.03% (+283)** | **11.8 milésimas** | **13.2** | **8 de 8** |
| OVA + base larga + saque | 66.09% (+301) | 11.8 milésimas | 13.1 | 8 de 8 |

Se escoge **OVA + base larga**, sin saque: mejora en los 8 bloques y el saque no agrega nada que se distinga (y después de junio no hay de dónde
leerlo).

| OVA + base larga | 2024 | 2025 | 2026 ene-may | 2026 jun-dic |
|---|---|---|---|---|
| ATP | 63.9 → 64.9% | 64.3 → 64.5% | 64.1 → 67.2% | 65.2 → 65.4% |
| WTA | 65.6 → 66.6% | 64.8 → 66.1% | 66.0 → 66.8% | 66.2 → 67.2% |

Donde más sube: clasificaciones (ATP 61.7 → 64.5%, WTA 66.3 → 68.8%) y partidos con alguien de menos de 10 partidos en ESPN (ATP 68.2 → 70.3%,
WTA 70.3 → 73.6%). En cuadro principal sube poco (ATP 65.5 → 65.8%, WTA 65.2 → 65.7%).

## Lo que no hace

- **No le gana al mercado.** En los 7,546 partidos con precio de Kalshi: OVA 66.2%, mezcla nueva 66.9%, mercado 68.9%. Sumada al precio no
  mejora (z 0.0 y 1.1). Con precio, la app sigue con 95% mercado y casi no cambia.
- **Se gasta.** El archivo terminó el 1-jun-2026. La mejora baja con la edad de la base: ATP 8 a 12 milésimas el primer año (5 con el corte de
  jul-2025) y 1 a 4 el segundo (ya no se distingue de cero); WTA 14 a 15 el primer año, 7 a 13 el segundo y 5 a 8 el tercero. Hay que volver a
  medirla a mitad de 2027 y quitarla en ATP si ya no suma, salvo que aparezca otra fuente con Challengers e ITF.
- En ATP de junio a diciembre de 2026 la mejora es chiquita (+4 aciertos de 1,883, z 0.2).
- En ATP 2026 sin precio de Kalshi no se nota (64.4 → 64.0% en 658, z 0.4). En WTA sin precio sí: 64.8 → 66.5% en 3,169 (z 5.7).
- La edad de la base y los grupos se sacaron con pesos fijos redondeados (.46/.51 y .36/.64), no cruzados: sirven para ver dónde ayuda, no como
  prueba.

## Cómo repetirla

Guiones en `scripts/medicion/tenis_base/`. En esa carpeta: clonar el archivo como `sack/` (carpetas `atp` y `wta`), poner en `ova/`
`partidos-tenis.json` y `preds-tenis.json` (rama `datos-tenis`) y `kalshi.json` (= `filas_tenis_kalshi.json`, rama `resultados-tenis`), y correr:
`gcc -O3 -shared -fPIC -o elo.so elo.c -lm`, `node espn.js`, `datos.py`, `ajustar2.py`, `mezcla.py`, `ataque.py`.

## Otros datos vistos en Hugging Face (sin medir)

- `ngeorgea/transfermarkt-player-scores` (CC0): alineaciones y valor de mercado de cada jugador de fútbol con fecha. Candidato siguiente: ¿el
  valor del once titular mejora el modelo de fútbol? Solo está en Hugging Face, hay que bajarlo de ahí.
- `minmaxxxer/*` y `oliviersportsdata/*`: cuotas de cierre. OVA ya guarda las suyas.
- `jjerlee/nhl-analytics`, `cdechoch/nba-data-archive`: jugada por jugada de NHL y NBA. Lo parecido (xG de NHL, ritmo de NBA) ya se midió y no entró.
