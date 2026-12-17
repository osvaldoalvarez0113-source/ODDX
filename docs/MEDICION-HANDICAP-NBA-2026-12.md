# ¿Sirve el Modelo OVA para el hándicap de la NBA? (17-dic-2026)

En la liga de modelos, cuando el Modelo OVA y el mercado escogen distinto en el hándicap de NBA, OVA iba **19 de 64** (z −3.25), y en todos
los juegos **65 de 161**. Se midió si es un error, una mala racha o que el modelo no sirve ahí.

`python3 -I scripts/medicion/handicap_nba.py <carpeta>` con `filas_nba.json` (rama `resultados-nba-6t`), `espn-pred-nba.json`
(rama `resultados-publicos`) y `liga-registro.json` (rama `liga`). 6,743 juegos de temporada regular, 2020-21 a 2025-26, con el **mismo
modelo de la app**: su margen (sin mirar el futuro) + el BPI de ESPN con peso 0.70, pasado a margen. No incluye las bajas de jugadores.

## No es un error

- Los 161 resultados recalculados dan igual y el favorito del mercado coincide con el de la línea en todos.
- En 3 juegos casi parejos la línea se volteó entre la guardada y la del cierre (±1.5). Con la de cierre: 62 de 148.

## Es una moneda al aire

| Cubre el hándicap | 6 temporadas | 2020 | 2021 | 2022 | 2023 | 2024 | 2025 |
|---|---|---|---|---|---|---|---|
| OVA solo | 49.9% | 48.9 | 51.3 | 49.4 | 49.2 | 51.6 | 48.8 |
| ESPN solo | 50.2% | 48.6 | 50.5 | 53.1 | 49.3 | 51.2 | 48.5 |
| **Modelo OVA de la app** | **50.0%** (3,335 de 6,668) | 48.4 | 50.4 | 52.2 | 50.5 | 52.0 | 46.3 |

- Da igual cuánto se aparte de la línea: 49.5% si es menos de 1 punto, 52.4% entre 4 y 6, 49.3% con 6 o más.
- Da igual si escoge al favorito (50.4%) o al otro (49.7%).
- Por cada punto que el modelo se aparta de la línea, el margen real se mueve **+0.03 ± 0.12**: nada. La línea ya trae lo que sabe el modelo.
- Error medio: línea 10.49 puntos, modelo 10.73.
- Más/Menos: 49.6% (3,317 de 6,684), lo mismo.

## Lo de esta temporada es mala racha (rara)

En 6,508 tramos de 161 juegos seguidos, 65 aciertos o menos salió el 0.9% de las veces (el peor, 62). Los favoritos solo han cubierto
65 de 161 y al modelo le tocó escogerlos 87 veces (28 aciertos); con los no favoritos va 37 de 74. No quiere decir que haya que llevarle
la contraria: en 6 temporadas es 50/50, así que lo contrario también es 50/50.

## Qué cambia: el peso de OVA en las líneas de NBA de «Lo más probable»

Hoy el % de totales y hándicap es 65% mercado + 35% OVA. Regla fijada antes de correr: OVA se queda solo si baja la pérdida log contra
«solo mercado» en la mayoría de las temporadas y en las dos mitades. (Mercado = normal centrada en la línea: las filas viejas no traen el
precio de cada lado.)

| Con 35% de OVA | Pérdida log (milésimas, + = peor) | z | Temporadas peor |
|---|---|---|---|
| Hándicap de la casa | +1.38 | +2.1 | 4 de 6 |
| Hándicap alterno (+6) | +0.72 | +1.2 | 5 de 6 |
| Total de la casa | +2.83 | +3.7 | 6 de 6 |
| Total alterno (−7) | +2.37 | +3.2 | 6 de 6 |

**No pasa:** en las cuatro empeora, y en las dos mitades. En NBA, las líneas deben salir solo del mercado. El **ganador** no se toca: ahí el
modelo con ESPN sí aporta (65.8% → 67.2%, `NUTRIR-MODELO-2026-11.md`).

## Qué podría estar mal

- Es NBA nada más. NFL, NHL y los goles de fútbol siguen con 65/35 sin medir así.
- Sin bajas de jugadores: el modelo en vivo las resta, pero la línea también las sabe.
