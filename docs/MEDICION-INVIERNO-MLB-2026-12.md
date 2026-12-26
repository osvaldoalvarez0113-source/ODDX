# MLB: los cambios del invierno en las primeras semanas (25-dic-2026)

La app mezcla los números del equipo con 20 juegos de la temporada pasada, pero no sabía quién se fue y quién llegó. Osvaldo dijo que sí a medirlo.

**PASA en los días 1 a 14 y está en la app desde el 25-dic-2026, con el sí de Osvaldo** (`invierno.js` + `invierno-mlb.json`).

En la app: peso 1.5; se apaga cuando los equipos llevan 11.7 juegos de promedio (cubre exactamente los mismos 2,169 juegos de la prueba: +37). Usa la alineación del día y, si no ha salido, la del último juego. Solo mueve el % de ganar de «Tu modelo»: el Más/Menos no se tocó porque ahí no está medido. Comprobado: en los 362 equipos-juego de 2026 la app da el mismo ajuste que la medición (diferencia máxima 0.002 carreras), y con un juego real del 2-abr-2026 abierto en la app (TOR en CWS: 45.1% a 46.0%). En agosto, sin el archivo o con el de otro año, todo queda igual.

**Cada invierno hay que rehacer el archivo** con `genera.py` (vale para un solo año).

## Regla (escrita antes de correr: `scripts/medicion/invierno_mlb/REGLA.txt`)

A la previa de carreras se le suma lo que valen los nueve que batean hoy menos lo que valían los que batearon el año pasado. Valor de cada bateador = su wOBA de los 3 años anteriores (5/4/3), jalado a la liga con 1,200 turnos pesados; sin historia, el novato medio de temporadas anteriores. Todo lo demás es la fórmula de la app. 12 temporadas (2013-2019 y 2022-2026) con las jugadas de Retrosheet. Peso escogido sin ver la temporada que se prueba. Para pasar: el error baja en 8 de 12 o más, z ≥ 2, los aciertos suben y 2022-2026 no va al revés.

## Resultado

| Con la alineación del día | Juegos | Hoy | Con el ajuste | Aciertos | z | Años mejor |
|---|---|---|---|---|---|---|
| Días 1 a 14 | 2,169 | 55.6% | 57.3% | +37 | 2.6 | 10 de 12 |
| — solo 2022-2026 | 912 | 55.4% | 57.2% | +17 | 1.5 | |
| Días 15 a 30 | 2,506 | 57.0% | 57.2% | +4 | 1.3 | 6 de 12 |

- Con la alineación del juego anterior (lo que se sabe por la mañana), días 1 a 14: 56.7%, +24, z 2.2, 10 de 12.
- Agregar los lanzadores que cambiaron no sube los aciertos (56.9%, y eso mirando 14 días al futuro). No entra.
- El 25% de juegos con más cambios gana más: 54.5% a 57.3% (con peso 1).

## Tratando de tumbarlo

- **Barajado:** con los ajustes repartidos al azar entre equipos, 60 veces: +4.8 aciertos de media, máximo +22. Ninguna llegó a +37 ni a z 2.6.
- **Picks que cambian:** 147; 92 mejor y 55 peor (z 3.0).
- **Mitades:** 2013-2018 +19; 2019-2026 +18.
- **El peso:** la prueba escoge 1.5, el tope de lo que se probó. Con peso 1 (el valor tal cual) da +25, z 2.8. De 0.5 a 2.5 siempre mejora: no depende de afinar.

## Límites

- **El precio sigue mejor:** en 625 juegos de 2023-2026 con precio, 60.2% contra 57.0%. Sumado al precio no ayuda (baja). Solo mejora «Tu modelo», no el % grande.
- No separa los cambios del invierno de una baja del día: compara quién batea hoy con quién bateó el año pasado, por la razón que sea.
- Los días 15 a 30 no pasan: ahí se apaga.
- La fórmula se copió en Python con ERA de liga fijo (4.15), sin el 30% de los últimos 14 días ni el ajuste por mano.

Guiones: `scripts/medicion/invierno_mlb/` (`lee.py`, `mide2.py`, `ver.py`, `duda.py`); datos: `seasons/` de `chadwickbureau/retrosheet` en GitHub (en 2024 el archivo se llama `gl2024.txt`) y la rama `cierres`.

The information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at "www.retrosheet.org".
