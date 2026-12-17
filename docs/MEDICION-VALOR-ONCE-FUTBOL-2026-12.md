# Valor de mercado del once titular en fútbol (17-dic-2026)

Pedido de Osvaldo, después de buscar datos en Hugging Face. En noviembre se midió cuántos titulares faltaban y empeoró («un suplente de un equipo grande
puede valer más que un titular de uno chico»). Faltaba saber cuánto vale cada jugador. Esta es esa prueba.

## El dato

`ngeorgea/transfermarkt-player-scores` en Hugging Face (CC0, copia de `dcaribou/transfermarkt-datasets`): alineaciones y tasaciones con fecha. Lo baja
`medir-valor-futbol.yml` (autorizado por Osvaldo) y deja un resumen por partido en la rama `datos-valor-futbol`. A cada jugador se le pone su última
tasación **anterior** al partido; el 99% de los titulares tiene. 10,696 partidos de las 5 ligas, 2020-21 a 2025-26.

## Cómo se midió

Motor real de `futbol.html` (`valor_futbol_preds.js`) y encima el valor local contra visita, en logaritmo (`valor_futbol.py`). **Regla fijada antes de
correr:** pesos escogidos en 2020-23 y probados en 2023-26, y al revés. Pasa si la pérdida 1X2 baja con t ≥ 2 en las dos direcciones y no pierde aciertos.

## Resultado

| Versión | Prueba 2023-26 | Prueba 2020-23 | Temporadas mejores | Aciertos (de 10,696) | Veredicto |
|---|---|---|---|---|---|
| Solo recalibrar (control) | +0.5 (t 2.9) | −0.9 (t −1.2) | 3 de 6 | 5,592 → 5,590 | no |
| A · El once de siempre (10 partidos anteriores) | +5.2 (t 4.7) | +2.4 (t 1.5) | 6 de 6 | 5,592 → 5,631 | **no pasa por poco** |
| A2 · Los 11 más caros de la plantilla | +4.6 (t 4.3) | +2.5 (t 1.6) | 5 de 6 | 5,592 → 5,659 | no pasa por poco |
| **B · El once confirmado (1 hora antes)** | **+6.0 (t 4.1)** | **+5.3 (t 3.1)** | **6 de 6** | **5,592 → 5,636** | **PASA** |
| B2 · El de siempre + cuánto cambia hoy | +4.6 (t 2.8) | +5.0 (t 2.9) | 6 de 6 | 5,592 → 5,627 | pasa, peor que B |

(Milésimas de pérdida; + = mejor.) B mejora también en las 5 ligas. En aciertos es poco: **52.3% → 52.7%**. De los 720 partidos en que cambia el pick,
el modelo acertaba 226 y con el valor acierta 270.

- **Contra el mercado, no.** En los mismos partidos el cierre acierta 54.0%. Cuando B y el mercado escogen distinto (1,106), gana el mercado 463 a 327.
  Sumar el valor del once al precio no mejora (t −0.7) y le quita aciertos: el precio ya lo trae.
- **Cuándo ayuda** (mirado después, no es prueba): agosto y septiembre es lo mejor (+12.8, t 4.5), cuando el modelo tiene pocos partidos; de abril a
  junio no ayuda (−1.6, t −0.7).

## Decisión

No cambia el % de la app: con precio manda el mercado. B pasa la regla, así que es candidato a **competidor de la liga de modelos** («OVA + once»).
Para eso hace falta: valores al día (hay un corte de noviembre de 2026 de las 5 ligas, `minmaxxxer/transfermarkt-player-market-values-2026-11`, CC-BY 4.0)
y cruzar los nombres de la alineación de ESPN con esa lista.

**Entró a la liga el 17-dic-2026** (aprobado por Osvaldo): `scripts/once_futbol.js`, fila «Modelo OVA + once». Pesos con las 6 temporadas: 0.62·ln(p),
local +0.15, valor 0.238. Prueba del cruce con 97 partidos reales de ESPN (3 al 17 de diciembre): reconoce a 2,122 de 2,134 titulares (99.4%) y sirve en los
97; los que faltan son juveniles que no están en la lista. No entra a la mezcla, al consenso ni puede ser titular, porque solo existe la última hora.
Con 200 partidos se puede empezar a mirar; para distinguir una mejora de 0.4 puntos hacen falta miles, así que lo que más dice es el Brier.

## Lo que podría estar mal

- El cierre se toma minutos antes del partido, cuando ya se sabe la alineación. El modelo con el once juega en igualdad con él, no con ventaja.
- El motor se corrió con la configuración de las mediciones (2 temporadas de historial, xi 1.0), igual que en el xG.
- En vivo los valores serían de hasta unos meses atrás; aquí siempre era la última tasación disponible. Ese desgaste no se midió.
