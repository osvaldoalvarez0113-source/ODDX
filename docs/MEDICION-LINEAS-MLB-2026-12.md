# ¿Ayuda tu fórmula en el hándicap y el Más/Menos de MLB? (25-dic-2026)

Era lo que faltaba de [`MEDICION-LINEAS-MEZCLA-2026-12.md`](MEDICION-LINEAS-MEZCLA-2026-12.md) (NFL, NHL y fútbol) y [`MEDICION-HANDICAP-NBA-2026-12.md`](MEDICION-HANDICAP-NBA-2026-12.md).

**Corrección:** la lista de pendientes decía que en MLB las líneas llevaban 35% del modelo. No es así: el robot de la liga no tiene Modelo OVA de MLB, y sin él `mezclaLinea` deja el precio solo. Las jugadas de Decidir y Jugadas (`calculadora.js`) también salen del precio. Esto se midió para saber si convendría meterlo.

`node scripts/medicion/lineas_mlb.js <carpeta>`: 2023 a 2026, desde mediados de abril, con la misma cuenta de carreras de `index.html` (abridores, ofensiva, bullpen, parque) contra el precio de cierre de DraftKings. **Regla fijada antes de correr**, la de los otros deportes: el 35% entra solo si baja la pérdida log en la mayoría de las temporadas y en las dos mitades.

| | Juegos | Con 35% de OVA (milésimas, + = peor) | z | Temporadas peor | Aciertos: precio → mezcla → OVA sola | Veredicto |
|---|---|---|---|---|---|---|
| Hándicap ±1.5 | 7,649 | +0.26 | +0.6 | 3 de 4 | 4,416 → 4,393 → 4,412 | no pasa |
| Más/Menos | 7,483 | +1.30 | +2.3 | 4 de 4 | 3,956 → 3,909 → 3,794 | no pasa |

- **Hándicap:** no ayuda. Cuando OVA y el precio escogen distinto, OVA gana 349 de 702: una moneda. Cuando OVA dice 62.4% pasa 58.6%, y cuando dice 67.9% pasa 61.2%; el precio decía 59.4% y 61.5%.
- **Más/Menos:** empeora en las 4 temporadas. Cuando escogen distinto, OVA gana 1,438 de 3,038 (47.3%). Cuando OVA dice 68% pasa 45% (265 juegos). El mejor peso de OVA es 0 en las dos mitades.

## Qué cambia

Nada en las jugadas: ya usan solo el precio. Si algún día el robot lleva un modelo de MLB, poner `mlb: { tot: 1, han: 1 }` en `SOLO_MERC` (`scripts/jugadas.js`). La «calculadora de cuotas» de Números sí usa la fórmula cuando se escriben cuotas a mano: ahí el Más/Menos y el hándicap no son una señal para jugar.

## Qué podría estar mal

- Sin clima ni bullpen cansado. El clima ya se midió sobre el total y no ayudó.
- El pitcheo del bullpen de estos datos es el del equipo entero.
- No se emparejaron 810 juegos del archivo (pretemporada, juegos dobles o sin dato).
- El ±1.5 de 2023 viene sin signo y se dedujo comparándolo con el precio del ganador; en los juegos que sí lo traen, esa regla coincidió en 5,589 de 5,596.
- Es el precio de cierre, no el de horas antes.
