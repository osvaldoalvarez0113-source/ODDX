# Lo que falta llevar a MLB y a tenis (24-dic-2026)

Osvaldo preguntó si se estaba guardando todo para esos dos deportes. Esta es la lista única, sacada comparando el código de las 6 apps. Al terminar una línea, márcala. Regla suya: lo que se haga para una app va en todas, y las que queden fuera se anotan aquí. Antes de subir pantallas, enseñarle la muestra.

## Fechas (miradas el 24-dic-2026)

- **Tenis:** Brisbane desde el 3-ene-2027, Auckland, Hong Kong y Canberra desde el 4; Australian Open desde el 17-ene (calendario de ESPN).
- **MLB:** paro patronal desde el 2-dic-2026, sin acuerdo. En el calendario: pretemporada el 19-feb y primer juego el 24-mar-2027. Confirmar antes de trabajar en ello.

## Tenis

Tiene: modelo propio con base larga, Kalshi (ganador), Veredicto en 4 pasos, forma, memoria, Paso a paso, liga de modelos, Tennis Abstract y sus aciertos.

- [x] Pantalla del partido con Decidir · Jugadas · Números · Jugadores (24-dic-2026, `partidotenis.js`). Comprobarla con partidos en directo desde el 3-ene
- [x] La jugada de OVA (solo ganador, `decide` en `partidotenis.js`). `calculadora.js` y Hoy siguen sin tenis
- [x] Precio de Kalshi en los WTA 125 (`KXWTACHALLENGERMATCH`) y nombres volteados («Zhang Shuai»)
- [x] El «#» junto al nombre era el cabeza de serie, no el ranking (`curatedRank` de ESPN; el máximo en toda la base es 33). Quitado de la pantalla el 31-dic-2026
- [ ] Ese mismo número entra en `T.prior(rk)` cuando un jugador no está en la base. Medir antes de tocarlo
- [ ] La conclusión primero y «Buen pick, pero caro» en Decidir: están en las otras apps y en tenis no
- [ ] Precio de sets y games: Kalshi vende `KXATPSETWINNER`, `KXATPGTOTAL` y `KXATPGSPREAD` (vistos en nov y dic de 2026; en la WTA no salió ninguno). Leerlos y medir si el % cumple
- [x] La lectura contada (`lectura` en `partidotenis.js`)
- [ ] Los 3 filtros: los agentes 1 y 2 no miran tenis (`scripts/agente.js`)
- [ ] El peligro en su contexto (saque y resto): ver si hay datos y medir
- [ ] Bajas de hoy: retirados y tocados
- [x] Diseño Noche color dentro del partido
- [x] Tarjeta de la lista como las demás, con marcador nuevo (1-ene-2027, `filaJug`/`pctMedio`/`chipHora` en `tenis.js`, CSS en `interior.js`). Falta verla con un partido en vivo de verdad
- [x] Su récord y su tarjeta en la portada, aparte del total (1-ene-2027, `scripts/tenis_registro.js`)
- [ ] En Hoy sale solo el % del modelo; tampoco está en `tuspicks.js`
- [ ] Reloj en vivo: no existe para tenis

## MLB

Tiene: su fórmula, El análisis, memoria, forma, Observaciones, Veredicto en 4 pasos, la jugada y los 3 picks (`lajugada.js`), Jugadores (hecha el 28-nov), Paso a paso, reloj en vivo, Escáner con abridores y clima, y está en Hoy.

- [x] Pantalla del partido con las 4 pestañas (24-dic-2026, `partidomlb.js`), probada con juegos de 2026 y precios de Kalshi simulados
- [x] Recuadros de Decidir: Ganador siempre, ◆ y V solo si hay jugada
- [x] La lectura contada (titular y razones en `partidomlb.js`). Sin `lectura.js`
- [x] Los 3 filtros: los agentes miran MLB (25-dic-2026). Falta verlos con juegos en directo
- [x] El peligro en su contexto (hits y bases contra carreras): medido, solo explica (`MEDICION-PELIGRO-MLB-2026-12.md`)
- [x] Diseño Noche color dentro del partido
- [x] Tarjeta con marcador nuevo (Noche, `tarjeta` en `partidomlb.js`)
- [ ] Comprobar con juegos de 2027: Jugadores y su cierre solo, el reloj en vivo y el cruce con Kalshi (`KXMLBGAME`)
- [x] Mezclar los números del equipo con 20 juegos de la temporada pasada (`previa`/`conPrevia` en `index.html`, 24-dic-2026, `MEDICION-ARRANQUE-MLB-2026-12.md`). No sabe de los cambios del invierno
- [x] Cambios del invierno: quién batea hoy contra quién bateó el año pasado, días 1 a 14 (25-dic-2026, `invierno.js`, `MEDICION-INVIERNO-MLB-2026-12.md`). Verlo con juegos de 2027
- [x] La pantalla y la lectura se prueban con juegos de 2026, sin esperar a la temporada (pedido el 24-dic-2026)
- [x] Medir si el modelo ayuda en las líneas de MLB: no (`MEDICION-LINEAS-MLB-2026-12.md`). El robot ya usaba solo el precio
- [ ] Posición y peso de cada baja (`scripts/roles.js`, 27-dic-2026): está en fútbol, NBA, NHL y NFL. En MLB falta (turnos al bate, abridor o relevista)
- [ ] En vigilancia: favorito de 60%+ que pierde por 1 o 2 en vivo

## Ya medido: no repetir sin datos nuevos

MLB: wOBA/wRC+, xERA, zurdos y derechos, bullpen aparte, clima sobre el total, sorpresas, ajuste por rival. Tenis: corregir el % de Kalshi. Ver `INDICE.md`.
