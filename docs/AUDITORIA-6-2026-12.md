# Auditoría 6 · 21 dic 2026

Pedida por Osvaldo: «auditoría general profunda completa». Se revisó todo con datos reales (rama temporal `aud-general`: las 12 páginas abiertas en Chrome de GitHub con ESPN, Kalshi y Polymarket de verdad), los 45 robots, las ramas de datos y el código.

## Robots y datos
- 45 robots. En los últimos 2 días: 0 corridas fallidas. Los que llevan semanas sin correr son de temporada (MLB, marzo-octubre) o mensuales: está bien.
- Ramas de datos al día: liga y uno (cada 30 min), datos/lesionados (cada hora), pred, kalshi, escáner de Pinnacle y cierres (diario).
- Pinnacle del mes: fútbol 45/80, NBA 46/80, NHL 50/70, NFL 49/70 al día 21. Alcanza al ritmo de hoy.
- Grabadora en vivo: 104 partidos de fútbol y 43 de NBA. La medición de «el precio se pasa tras un gol o roja» pide 150-200: falta como 2 semanas.

## Errores encontrados y arreglados
1. **Tennis Abstract dejó de leerse el 20-dic** (la liga decía «0/0 jugadores» y salud lo marcaba). Movieron la tabla a `cgi-bin/elo-ratings.cgi`, 100 por página, y el título ahora es «Elo ▼». Arreglado: `taElo` limpia los títulos y `taCache` refresca UN circuito por corrida (hasta 6 páginas, 2.5 s entre páginas: con pedidos seguidos el sitio dejó de contestar, 200-300 ATP y 0 WTA en las primeras corridas reales) y lo guarda en `ta-elo.json` (rama liga): completo vale 20 h, a medias 3 h.
2. **Hoy recibía 429 de Kalshi**: mandaba ~25 pedidos a la vez al puente y Kalshi (no el Worker: el Worker solo pasa el pedido y guarda 45 s) contestaba «demasiados»: 57 rechazos contra 77 respuestas buenas al abrir Hoy, y esas jugadas salían sin precio. Ahora (`pedirK` en `calculadora.js`, sirve también para el robot): máximo 4 a la vez, uno cada 150 ms, tras un 429 15 s más despacio y reintento con espera creciente. Con datos reales: 11 rechazos, 61 de 61 precios llegaron. Hoy tarda unos 37 s en leer todo (lo de antes se ve mientras tanto).
3. **NBA perdía ~15 pedidos (400) al abrir**: seguía probando rangos de fechas en ESPN, que ya no los acepta. Ahora lo recuerda (`ova_nba_espn_modo`) y va directo día por día. Fútbol ya lo hacía.
4. **«Lo mejor de hoy» de la portada** solo veía las jugadas de las próximas 6 horas (las que guarda el robot). Ahora usa también el escaneo de Hoy si tiene menos de 45 min (las 24 horas, mismo cerebro).

## Lo que está bien
- Las 12 páginas abren sin errores de JavaScript con datos reales. La pantalla nueva del partido sale en fútbol, NBA, NHL y NFL; tenis y MLB siguen con la vieja (temporada).
- 1,579 pruebas pasan. Todos los archivos que cargan las apps están en el `SHELL` del service worker.
- Récord público: 634 de 1,092 (58.1%); OVA Uno: 44 de 65 (67.7%) y 18 de 26 ayer.

## Propuestas (no hechas, para decidir)
- **Marcador de Herramientas con tus picks de Hoy**: HECHO el mismo 21-dic (`normalizar` en `herramientas.js` lee `uno_picks_v1`; fila «🎯 De Hoy»).
- **Medir la grabadora en vivo** cuando llegue a 150 partidos de fútbol (~2 semanas).
- **«La racha engaña» (NBA)**: revisarla en enero con la temporada 2026-27, como estaba previsto.
- **Pantalla nueva del partido en tenis** (enero) y **MLB** (febrero-marzo).
- **Ramas de prueba para borrar** (no afectan nada): `aud-equipos`, `aud-general`, `aud-pantallas`, `aud-partido`, cada una con su `-salida`, y `auditoria`.
- `panel.html` no lo enlaza ninguna app: se deja (regla de no borrar lo viejo).
