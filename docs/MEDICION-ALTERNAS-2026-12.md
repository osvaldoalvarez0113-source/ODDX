# Líneas alternas: ¿por qué pegan más de lo que dice el %? (17-dic-2026)

`python3 -I scripts/medicion/alternas_ancho.py <carpeta>`. El % de una alterna (el no favorito con 6 o 7 puntos más, el total con 7 o 6 menos)
sale de una campana centrada en la línea. La app usa el ancho del **modelo**; aquí se buscó el ancho que de verdad cuadra con las alternas,
ajustado en una mitad de las temporadas y probado en la otra. Pasa si baja la pérdida log en las dos mitades y en la mayoría de las temporadas.

| Alterna | Juegos | Pega | Hoy dice | Con el ancho nuevo | Pérdida (milésimas, − = mejor) | Temporadas mejor | Veredicto |
|---|---|---|---|---|---|---|---|
| **NBA hándicap +6** | 6,680 | 69.2% | 66.8% | 69.2% (ancho 11.75 y 12.25; todas 12) | −0.78 / −1.79 (z −2.0) | 6 de 6 | **pasa** |
| NBA total ∓7 | 6,702 | 65.7% | 64.4% | 65.7% | +0.17 / −0.52 | 3 de 6 | no pasa |
| NFL hándicap +7 | 1,743 | 73.0% | 69.8% | 73.3% | +4.38 / −2.59 | 3 de 7 | no pasa |
| NFL total ∓6 | 1,736 | 68.6% | 67.6% | 68.3% | +0.29 / +1.18 | 2 de 7 | no pasa |

- En NBA el ancho de 12 sirve igual con líneas chicas, medianas y grandes (68.6%, 70.2% y 68.7%).
- El desvío real del margen en NBA es 13.4, pero cerca de la línea hay más juegos que en la campana; por eso a 6 puntos cuadra 12.
- En NFL el hándicap depende del tamaño de la línea (77.6% con líneas de hasta 3, 69.0% con 7.5 o más) y cambia de una mitad a otra: un solo
  ancho no lo arregla.
- Corrige el %, **no los aciertos**: la jugada es la misma.
- Ojo: en la NBA las filas viejas no traen el precio de cada lado (se tomó 50/50) y en la NFL el ancho de hoy se puso fijo en 13.5 (la app usa 12.9 y 14.3).
