'use strict';
/* Todas las jugadas de UN partido de fútbol con su %, su precio en Kalshi y su valor, igual que la Calculadora. Solo lee, no guarda nada.
   Lo corre vivo.yml en modo «probar» cuando se le da un partido. Uso: PARTIDO="Brentford" node scripts/valor_partido.js */
const C = require('../calculadora.js'), T = require('../tiempo.js'), K = require('../kalshivivo.js');
const pedir = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(9000), headers: { origin: 'https://osvaldoalvarez0113-source.github.io' } }); if (!r.ok) throw new Error(r.status + ' ' + u.slice(0, 90)); return r.json(); }, callado = p => p.catch(() => null);
(async () => {
  const q = String(process.env.PARTIDO || '').toLowerCase().trim(); if (!q) return; let g = null;
  for (let d = 0; d < 5 && !g; d++) { const l = await Promise.all(C.LIGAS.filter(l => l.dep === 'fut').map(async l => T.leerJuegos(await callado(pedir(C.url.dia(l, T.diaJuego(Date.now() + d * 864e5)))), l))); g = l.flat().find(x => x.st === 'pre' && (x.h.n + ' ' + x.a.n).toLowerCase().includes(q)); }
  if (!g) return console.log('VALOR: no encontré ese partido en los próximos 5 días');
  const c = C.cuotas(await pedir(C.url.linea(g))), s = C.serie(g), ev = ((await callado(pedir(K.PUENTE + '/events?series_ticker=' + s + 'GAME&status=open&with_nested_markets=true&limit=200'))) || {}).events || [], k = K.juego(ev, T.paraKalshi(g), s);
  if (!c) return console.log('VALOR: todavía sin cuotas'); if (k) { const m = await callado(pedir(K.PUENTE + '/markets?limit=100&event_ticker=' + k.total)); k.t = m && K.leerGoles(m.markets); }
  const u = v => C.dec(v, 'us'), p = C.partido([c.h, c.d, c.a].map(u), u(c.mas), u(c.menos), c.linea || 2.5), pk = k ? C.pagosKalshi(k) : {};
  console.log('VALOR ' + g.h.c + ' - ' + g.a.c + ' · ' + new Date(g.ts).toISOString() + ' · ' + c.casa + ' ' + JSON.stringify(c) + ' · goles ' + p.l.toFixed(2) + '-' + p.m.toFixed(2));
  C.TODAS.map(x => ({ n: x[1], p: C.prob(p, x), c: pk[x[0]] })).filter(x => x.c).map(x => Object.assign(x, { v: x.p * C.dec(x.c, 'us', true) })).sort((a, b) => b.v - a.v).forEach(x => console.log('VALOR   ' + x.n.padEnd(26) + (100 * x.p).toFixed(1) + '%  ' + x.c + '  valor ' + x.v.toFixed(3) + '  hasta ' + C.maxCent(x.p) + '¢ para 1.05' + (C.juega(x.p) ? '' : '  (menos de 20%)')));
  console.log('VALOR sin precio: ' + C.TODAS.filter(x => !pk[x[0]]).map(x => x[1] + ' ' + (100 * C.prob(p, x)).toFixed(0) + '% hasta ' + C.maxCent(C.prob(p, x)) + '¢').join(' · '));
  console.log('VALOR kalshi crudo ' + JSON.stringify(k && { g: k.g, t: k.t }));
})().catch(e => { console.log('VALOR falló: ' + e.message); });
