# Muse (IA de Meta), la que lo ve todo

29-dic-2026, pedida y aprobada por Osvaldo con muestra: «que busque toda la información por su cuenta… y ella decide otro pick o si está de acuerdo».

**Qué hace** (`scripts/muse.js`, robot `muse.yml`, rama `muse`). Cada juego en dos vueltas:

1. **Su punto de vista, a ciegas.** Datos de OVA, los hechos y bajas del agente 1 y, en la lectura final, hasta 3 búsquedas en internet. No ve el precio, ni a OVA, ni lo que opinan los agentes. De aquí sale su % para la liga de modelos.
2. **La decisión.** Ve todo: las jugadas de Kalshi con su % y precio (hasta 75¢), la de OVA y lo que dijeron los dos agentes. Escoge una o ninguna.

**Cuándo.** Previa: hasta 14 horas antes, sin buscar (barata). Final: de 10 a 75 minutos antes, buscando; reemplaza a la previa. La dispara la liga cada media hora (`muse.js toca`).

**En la app** (`opinion-muse.js`, en Decidir, debajo de los agentes; fútbol, NBA, NHL, NFL y MLB). Con quién está de acuerdo lo calcula la app (`rel`, `con`): en la prueba ella se equivocó al decirlo. Los enlaces son solo de páginas que abrió: en la prueba se los inventaba. No cambia la jugada de OVA ni ningún %.

**Récord.** Su jugada: `uno.json` → `muse` (`con` = cuando fue con la ★ de OVA, `dis` = cuando no, en los mismos juegos). Su % a ciegas: `liga.json` → `muse`, fuera del consenso, la mezcla, los «mismos juegos» y los ascensos. Con menos de 200 no se decide nada. Lo que importa: quién acierta cuando no van juntas, y si dice algo distinto del agente 1 (en la prueba coincidió casi siempre).

**Límites.** No se puede medir con juegos viejos. Entra también a páginas de pronósticos. Puede leer mal una noticia.

**Gasto.** Medido con 14 lecturas reales: 0.9 centavos por final. Topes: 14 finales y 6 previas por corrida, 60 juegos al día y 8 dólares al mes (desde 7, solo finales). Clave en el secreto `MUSE_API_KEY`. Para probar sin guardar: robot `muse-probar.yml` con ids de ESPN.

**Para quitarla:** borrar el paso «Disparar a Muse» de `liga.yml` y la línea de `opinion-muse.js` en las cinco apps.
