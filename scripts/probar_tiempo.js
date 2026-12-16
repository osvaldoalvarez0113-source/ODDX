'use strict';
/* TIEMPO DE GANAR con juegos de verdad: lee ESPN igual que tiempo.js y escribe lo que enseñaría la app. No guarda nada.
   Lo corre vivo.yml en modo «probar» (desde la sesión de Claude no se abre ESPN). Uso: node scripts/probar_tiempo.js */
const T = require('../tiempo.js'), R = require('../relojus.js'), K = require('../kalshivivo.js');
const pedir = u => fetch(u, { signal: AbortSignal.timeout(9000), headers: { origin: 'https://osvaldoalvarez0113-source.github.io' } });
(async () => {
  const t = Date.now(); let juegos = [], fallas = 0, cors = {};
  for (const d of [t, t + 864e5]) for (const l of T.LIGAS) { try { const r = await pedir(T.urlDia(l, T.diaJuego(d), Date.now())); cors.marcador = r.headers.get('access-control-allow-origin'); juegos = juegos.concat(T.leerJuegos(await r.json(), l)); } catch (e) { fallas++; console.log('falló ' + l.k + ' ' + e.message); } }
  const ver = juegos.filter(g => g.st === 'in').concat(juegos.filter(g => g.st === 'pre').sort((a, b) => a.ts - b.ts).slice(0, 25)); let con = 0, ck = 0; const EV = {}, http = {};
  const kal = async u => { const r = await pedir(K.PUENTE + u); http[r.status] = (http[r.status] || 0) + 1; cors.kalshi = r.headers.get('access-control-allow-origin'); return r.ok ? r.json() : null; };
  for (const g of ver) {
    const se = T.serie(g); if (!EV[se]) EV[se] = ((await kal('/events?series_ticker=' + se + 'GAME&status=open&with_nested_markets=true&limit=200').catch(() => null)) || {}).events || [];
    let kj = K.juego(EV[se], T.paraKalshi(g), se); if (kj) { const m = await kal('/markets?limit=100&event_ticker=' + kj.total).catch(() => null); kj.t = m && K.leerGoles(m.markets); if (kj.g) ck++; }
    let c = null; try { const r = await pedir(T.urlLinea(g, Date.now())); cors.linea = r.headers.get('access-control-allow-origin'); const j = await r.json(); c = T.calcular(g, g.dep === 'fut' ? R.leerLineas(j) : R.leer2(j), kj); } catch (e) { fallas++; }
    if (c) con++; const m = T.mejor(c), q = T.mejoro(g, c), z = T.reloj(g), p = x => Math.round(x * 100);
    console.log([g.liga, g.h.c + ' ' + g.h.sc + '-' + g.a.sc + ' ' + g.a.c, g.st, g.st === 'in' ? z.a + ' ' + z.b : '', g.h.logo ? 'logo' : 'SIN LOGO', c ? 'local ' + p(c.L) + ' empate ' + p(c.E) + ' visita ' + p(c.V) + (c.cL != null ? ' (casa ' + p(c.cL) + '/' + p(c.cV) + ')' : '') : 'sin línea', m ? m.t + ' ' + p(m.p) : '', c ? c.ops.map(o => o.lado + (o.l == null ? '' : o.l) + ' ' + p(o.p) + '/' + (o.kal ? o.kal.c + '¢' : '—') + (T.lejos(o) ? '⚠️' : '')).join(' ') : '', q ? 'MEJORÓ ' + q.eq.c + ' ' + p(q.antes) + '→' + p(q.p) : ''].join(' | '));
  }
  juegos.filter(g => g.st === 'post').slice(0, 20).forEach(g => console.log('final ' + g.liga + ' | ' + g.h.c + ' ' + g.h.sc + '-' + g.a.sc + ' ' + g.a.c + ' | ' + g.nom + (g.extra ? ' | a los 90: ' + (g.p90 ? g.p90.join('-') : 'no se sabe') : '') + ' | gana local ' + T.calificar({ lado: 'L' }, g)));
  console.log('Juegos ' + juegos.length + ' · revisados ' + ver.length + ' · con reloj ' + con + ' · con Kalshi ' + ck + ' · respuestas del puente ' + JSON.stringify(http) + ' · fallas ' + fallas + ' · permiso para la página: ' + JSON.stringify(cors));
})();
