# Lo que falta llevar a MLB y a tenis (24-dic-2026)

Osvaldo preguntó si se estaba guardando todo para esos dos deportes. Esta es la lista única, sacada comparando el código de las 6 apps. Al terminar una línea, márcala. Regla suya: lo que se haga para una app va en todas, y las que queden fuera se anotan aquí. Antes de subir pantallas, enseñarle la muestra.

## Fechas (miradas el 24-dic-2026)

- **Tenis:** Brisbane desde el 3-ene-2027, Auckland, Hong Kong y Canberra desde el 4; Australian Open desde el 17-ene (calendario de ESPN).
- **MLB:** paro patronal desde el 2-dic-2026, sin acuerdo. En el calendario: pretemporada el 19-feb y primer juego el 24-mar-2027. Confirmar antes de trabajar en ello.

## Tenis

Tiene: modelo propio con base larga, Kalshi (ganador), Veredicto en 4 pasos, forma, memoria, Paso a paso, liga de modelos, Tennis Abstract y sus aciertos.

- [ ] Pantalla del partido con Decidir · Jugadas · Números · Equipos (aquí «Jugadores»), `partido.js`. `tenis.js` repinta todo el cuerpo en cada pestaña
- [ ] La jugada de OVA con Sí / Espera / No: `calculadora.js` no tiene tenis. Solo hay ganador; `scripts/jugadas.js` devuelve vacío
- [ ] Más jugadas (sets, juegos): primero ver qué ofrece Kalshi y medir si el % cumple
- [ ] La lectura contada (`lector.js` / `lectorus.js`) y la pantalla ordenada para leer (`lectura.js`)
- [ ] Los 3 filtros: los agentes 1 y 2 no miran tenis (`scripts/agente.js`)
- [ ] El peligro en su contexto (saque y resto): ver si hay datos y medir
- [ ] Bajas de hoy: retirados y tocados
- [ ] Diseño Noche color dentro del partido, tarjeta con marcador nuevo (`marcador.js`)
- [ ] En Hoy sale solo el % del modelo; no entra en su récord (`uno_registro.js`) ni en `tuspicks.js`
- [ ] Reloj en vivo: no existe para tenis

## MLB

Tiene: su fórmula, El análisis, memoria, forma, Observaciones, Veredicto en 4 pasos, la jugada y los 3 picks (`lajugada.js`), Jugadores (hecha el 28-nov), Paso a paso, reloj en vivo, Escáner con abridores y clima, y está en Hoy.

- [ ] Pantalla del partido con las 4 pestañas (`partido.js`). `index.html` usa `<section class="tab" data-t>` y no `.pane`
- [ ] Recuadros de Decidir: Ganador siempre, ◆ y V solo si hay jugada
- [ ] La lectura contada y la pantalla ordenada para leer
- [ ] Los 3 filtros: los agentes no miran MLB
- [ ] El peligro en su contexto (hits y bases contra carreras): medir como explicación, no para el %
- [ ] Diseño Noche color dentro del partido, tarjeta con marcador nuevo
- [ ] Comprobar con juegos de 2027: Jugadores y su cierre solo, el reloj en vivo y el cruce con Kalshi (`KXMLBGAME`)
- [ ] Medir si el 35% del modelo en las líneas de MLB ayuda (en los otros casi siempre empeoró)
- [ ] En vigilancia: favorito de 60%+ que pierde por 1 o 2 en vivo

## Ya medido: no repetir sin datos nuevos

MLB: wOBA/wRC+, xERA, zurdos y derechos, bullpen aparte, clima sobre el total, sorpresas, ajuste por rival. Tenis: corregir el % de Kalshi. Ver `INDICE.md`.
