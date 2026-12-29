# Muse (IA de Meta), la que lo ve todo

29-dic-2026, pedida y aprobada por Osvaldo con muestra: «que busque toda la información por su cuenta… y ella decide otro pick o si está de acuerdo».

**Qué hace** (`scripts/muse.js`, robot `muse.yml`, rama `muse`). La detective:

1. **Sola.** Datos de los equipos y, en la lectura final, hasta 3 búsquedas suyas, que van a lo que falta: las dudas con nombre, lo que dijo el técnico, quién descansa. Escoge su jugada (`s`) de la lista de Kalshi sin ver %, precio, OVA ni agentes, y sin las noticias del agente 1 (solo las recibe en la previa, que no busca). En la final lo piensa tres veces (`voto`, `cuenta`): queda la que más repite y `vt` dice cuántas coinciden.
2. **La decisión** (`j`). Ve todo: precios, OVA y los dos agentes. La mantiene, la cambia por un dato nuevo (`ap`) o dice ninguna. Trae su dato con enlace (`d`), la trampa de la jugada (`x`) y la duda que la tumbaría (`du`).

**El sello** (`sl`, función `sello`). Es una regla, no lo pone ella: lectura final, las tres veces el mismo lado y lo mantuvo, 60% o más, dos hechos o más con página que abrió, sin una duda que la tumbe y su propio % no contradice la jugada. En la prueba salió en 2 de 10. NO está probado que acierte más: récord aparte.

**Por qué así.** La primera versión veía las noticias del agente 1 y su pick antes de escoger: fue por el mismo lado en 7 de 9 juegos. Sola primero, en 4 de 10. Y si se le pregunta dos veces a veces cambia de jugada: por eso las tres.

**Cuándo.** Previa: hasta 14 horas antes, sin buscar (barata). Final: de 10 a 75 minutos antes, buscando; reemplaza a la previa. En fútbol, si se leyó sin alineación, mira otra vez a menos de 45 minutos. La dispara la liga cada media hora (`muse.js toca`).

**En la app** (`opinion-muse.js`, en Decidir, debajo de los agentes; fútbol, NBA, NHL, NFL y MLB). Con quién está de acuerdo lo calcula la app (`rel`, `con`): ella se equivocaba. Los enlaces son solo de páginas que abrió: se los inventaba. No cambia la jugada de OVA ni ningún %.

**Cómo se ve** (29-dic-2026, idea B escogida por Osvaldo entre cuatro). Cabecera con luz: el ojo (`ojo`, se abre una sola vez por partido), con quién va y tres puntitos = `vt`. Verde va con OVA, ámbar prefiere otra, rojo en contra, dorado con su sello. Cada lectura dice de quién es: «El análisis de Muse», «Leer el partido completo · Lo escribió el agente 1» (`quienLee` en `partido.js`) y la barra de abajo, «La jugada de OVA».

**Récord** (`uno.json` → `muse`). Todas sus jugadas, `sello` (las que lo llevan), `sola` (la que escogió antes de ver a nadie), `con` y `dis` (cuando fue o no con la ★ de OVA, en los mismos juegos). Su % a ciegas compite en la liga (`liga.json` → `muse`), fuera del consenso, la mezcla, los «mismos juegos» y los ascensos. Con menos de 200 no se decide nada; del sello, con menos de 50.

**Límites.** No se puede medir con juegos viejos. Entra también a páginas de pronósticos. Puede leer mal una noticia.

**Gasto.** Medido con 10 lecturas reales: 1.1 centavos por final. Topes: 14 finales y 6 previas por corrida, 60 juegos al día y 8 dólares al mes (desde 7, solo finales). Clave en el secreto `MUSE_API_KEY`. Para probar sin guardar: robot `muse-probar.yml` con ids de ESPN.

**Para quitarla:** borrar el paso «Disparar a Muse» de `liga.yml` y la línea de `opinion-muse.js` en las cinco apps.
