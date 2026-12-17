'use strict';
/* CALCULADORA DE VALOR con juegos de verdad: lee ESPN y Kalshi igual que calculadora.js y escribe lo que enseñaría. No guarda nada.
   Lo corre vivo.yml en modo «probar» (desde la sesión de Claude no se abre ESPN). Uso: node scripts/probar_calculadora.js */
const C = require('../calculadora.js'), T = require('../tiempo.js'), K = require('../kalshivivo.js');
const pedir = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(9000), headers: { origin: 'https://osvaldoalvarez0113-source.github.io' } }); if (!r.ok) throw new Error(r.status); if (!r.headers.get('access-control-allow-origin')) sinPermiso[new URL(u).host] = 1; return r.json(); };
const sinPermiso = {}, callado = p => p.catch(() => null), p1 = x => (100 * x).toFixed(1);
(async () => {
  const t = Date.now(); let gs = [];
  for (const l of C.LIGAS) for (const d of [t, t + 864e5]) { const j = await callado(pedir(C.url.dia(l, T.diaJuego(d)))); if (!j) { console.log('NO LEYÓ ' + l.n); continue; } gs = gs.concat(T.leerJuegos(j, l)); }
  gs = gs.filter(g => g.st === 'pre' && !g.anulado).sort((a, b) => a.ts - b.ts); const cu = {}, EV = {}; let con = 0, kal = 0, once = 0;
  for (const g of gs.filter(g => (cu[g.dep] = (cu[g.dep] || 0) + 1) <= (g.dep === 'fut' ? 20 : 4))) {
    const s = C.serie(g), q = C.cuotas(await callado(pedir(C.url.linea(g)))), pl = C.plantel(await callado(pedir(C.url.resumen(g))), g);
    if (s && !EV[s]) EV[s] = ((await callado(pedir(K.PUENTE + '/events?series_ticker=' + s + 'GAME&status=open&with_nested_markets=true&limit=200'))) || {}).events || [];
    const k = s ? K.juego(EV[s], T.paraKalshi(g), s) : null; if (k) { const m = await callado(pedir(K.PUENTE + '/markets?limit=100&event_ticker=' + k.total)); k.t = m && K.leerGoles(m.markets); kal++; } if (pl.once) once++;
    let x = 'sin cuotas'; if (q) { con++; if (g.dep === 'fut') { const u = v => C.dec(v, 'us'), r = C.partido([u(q.h), u(q.d), u(q.a)], u(q.mas), u(q.menos), q.linea), mk = C.medioKalshi(k); x = r && !r.bad ? r.t.map(p1).join('/') + ' suma ' + p1(r.s) + ' goles ' + r.l.toFixed(2) + '-' + r.m.toFixed(2) + (mk ? ' | Kalshi ' + mk.map(p1).join('/') : '') + ' | pagan ' + JSON.stringify(k ? C.pagosKalshi(k) : {}) : 'no se pudo ' + JSON.stringify(q); } else x = JSON.stringify(C.dosLados(q, k, g)); }
    console.log([g.liga, g.h.c + ' - ' + g.a.c, new Date(g.ts).toISOString(), q ? q.casa : '', x, pl.once ? 'CON ALINEACIÓN' : pl.news.length ? pl.news.length + ' con bajas' : ''].join(' | '));
  }
  console.log('Calculadora: por empezar ' + gs.length + ' ' + JSON.stringify(cu) + ' · con cuotas ' + con + ' · con Kalshi ' + kal + ' · con alineación ' + once + ' · sin permiso para la página: ' + JSON.stringify(Object.keys(sinPermiso)));
})();
