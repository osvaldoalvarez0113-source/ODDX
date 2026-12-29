# Muse (IA de Meta) en la liga de modelos

29-dic-2026, aprobado por Osvaldo.

**Qué es.** `scripts/muse.js` le pasa a Muse Ember 1.1 lo mismo que reciben los dos agentes (bajas con su peso, forma, desglose, peligro, calendario) y guarda el % que da a cada resultado, con una frase de por qué. Una lectura por juego, entre 10 y 75 minutos antes. Fútbol, NBA, NHL, NFL y MLB; tenis no.

**Va a ciegas.** No ve el precio, el favorito ni el Modelo OVA. Con el precio delante lo copiaría, casi nunca escogería distinto y no se mediría nada.

**No cambia nada.** Queda fuera del consenso, de la mezcla, de los «mismos juegos» y de los ascensos. Ningún % ni jugada de la app lo usa.

**Noticias del agente 1** (29-dic-2026, pedido por Osvaldo antes del primer juego). Recibe los hechos y las bajas que encontró el agente 1 (`n` y `f` de `lecturas.json`, de menos de 15 horas), con las horas que llevan. Nunca su lectura ni su pick. Cada juego guarda `pr` (1 = tuvo noticias).

**Cómo se mide.** Contra lo que enseña OVA (en fútbol y MLB, el mercado), en los mismos juegos y en aciertos. Herramientas → Liga → «🤖 Muse». Con menos de 200 juegos no se decide nada. Si acierta menos, se quita: borrar el paso «Muse lee los partidos» de `liga.yml`.

**Límites.** No se puede medir con juegos viejos (puede saber el resultado). Muse habla una vez y OVA se refresca hasta el último momento: eso le da a OVA una ventaja pequeña. No busca noticias por su cuenta.

**Gasto.** Prueba del 29-dic con 10 juegos reales y respuesta simulada: unas 1,900 fichas de entrada por juego. Topes: 8 juegos por vuelta, 40 al día y 3 dólares al mes. La clave va en GitHub Secrets con el nombre `MUSE_API_KEY`; sin ella el paso no hace nada.
