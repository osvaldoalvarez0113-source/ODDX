'use strict';
/* Todas las jugadas de UN partido de fútbol con su %, su precio en Kalshi y su valor, igual que la Calculadora. Solo lee, no guarda nada.
   Lo corre vivo.yml en modo «probar» cuando se le da un partido. Uso: PARTIDO="Brentford" node scripts/valor_partido.js */
const C = require('../calculadora.js'), T = require('../tiempo.js'), K = require('../kalshivivo.js');
const pedir = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(9000), headers: { origin: 'https://osvaldoalvarez0113-source.github.io' } }); if (!r.ok) throw new Error(r.status + ' ' + u.slice(0, 90)); return r.json(); }, callado = p => p.catch(() => null);
(async () => {
  const q = String(process.env.PARTIDO || '').toLowerCase().trim(); if (!q) return; let g = null;
  if (q === 'mejor') {   /* la mejor de todas, igual que el botón */
    const f0 = global.fetch; global.fetch = (u, o) => String(u).startsWith('valores-nba') ? Promise.resolve(new Response(require('fs').readFileSync(__dirname + '/../valores-nba.json'))) : f0(u, o);
    const t = Date.now(), x = await C.mejorDeTodas(24); console.log('VALOR mejor en ' + Math.round((Date.now() - t) / 1000) + ' s: ' + C.tarjetaMejor(x, 24).replace(/<\/(p|li|h3)>/g, ' / ').replace(/<[^>]+>/g, '')); return;
  }
  if (q === 'ligas') {   /* qué ligas y copas de ESPN existen y cuántos partidos traen en los próximos 5 días */
    const mas = ['por.taca.portugal', 'por.1', 'ned.1', 'ned.cup', 'esp.super_cup', 'ita.super_cup', 'fra.super_cup', 'ger.super_cup', 'eng.2', 'eng.trophy', 'esp.2', 'conmebol.libertadores', 'conmebol.sudamericana', 'concacaf.champions', 'fifa.cwc', 'fifa.intercontinental_cup', 'caf.nations', 'tur.1', 'sco.1', 'sco.cis', 'sco.tennents', 'bel.1', 'bra.1', 'arg.1', 'arg.copa', 'mex.copa_mx', 'ksa.1', 'ksa.kings.cup', 'uefa.nations', 'fifa.worldq.uefa'];
    for (const l of C.LIGAS.filter(l => l.dep === 'fut').concat(mas.map(s => ({ dep: 'fut', slug: s, n: s, k: 'fut/' + s })))) { let n = 0, pr = '', err = ''; for (let d = 0; d < 5; d++) { const j = await pedir(C.url.dia(l, T.diaJuego(Date.now() + d * 864e5))).catch(e => { err = e.message.slice(0, 4); return null; }); const x = T.leerJuegos(j, l).filter(g => g.st === 'pre'); n += x.length; if (x[0] && !pr) { const c = C.cuotas(await callado(pedir(C.url.linea(x[0])))); pr = x[0].h.c + ' - ' + x[0].a.c + (c ? ' con cuota' : ' sin cuota'); } } console.log('VALOR liga ' + l.slug.padEnd(26) + n + ' ' + pr + (err ? ' ERROR ' + err : '') + (K.SERIES[l.slug] ? ' · Kalshi' : '')); }
    return;
  }
  for (let d = 0; d < 5 && !g; d++) { const l = await Promise.all(C.LIGAS.filter(l => l.dep === 'fut').map(async l => T.leerJuegos(await callado(pedir(C.url.dia(l, T.diaJuego(Date.now() + d * 864e5)))), l))); g = l.flat().find(x => x.st === 'pre' && (x.h.n + ' ' + x.a.n).toLowerCase().includes(q)); }
  if (!g) return console.log('VALOR: no encontré ese partido en los próximos 5 días');
  const c = C.cuotas(await pedir(C.url.linea(g))), s = C.serie(g), ev = ((await callado(pedir(K.PUENTE + '/events?series_ticker=' + s + 'GAME&status=open&with_nested_markets=true&limit=200'))) || {}).events || [], k = K.juego(ev, T.paraKalshi(g), s);
  if (!c) return console.log('VALOR: todavía sin cuotas'); if (k) { const q = t => callado(pedir(K.PUENTE + '/markets?limit=100&event_ticker=' + t)), [m, b, h, e] = await Promise.all([q(k.total), q(k.ev.replace(s + 'GAME-', s + 'BTTS-')), q(k.ev.replace(s + 'GAME-', s + '1HTOTAL-')), q(k.ev.replace(s + 'GAME-', s + 'TEAMTOTAL-'))]); k.t = m && K.leerGoles(m.markets); k.b = b && K.leerBtts(b.markets); k.h1 = h && K.leerGoles(h.markets); k.e = e && K.leerEquipos(e.markets, { h: g.h.n, a: g.a.n }); } console.log('VALOR equipos crudo ' + JSON.stringify(e && (e.markets || []).slice(0, 2).map(m => ({ t: m.ticker, s: m.yes_sub_title, f: m.floor_strike, st: m.status }))) + ' · ' + JSON.stringify(e && Object.keys(e)));
  const u = v => C.dec(v, 'us'), p = C.partido([c.h, c.d, c.a].map(u), u(c.mas), u(c.menos), c.linea || 2.5), pk = k ? C.pagosKalshi(k) : {};
  console.log('VALOR ' + g.h.c + ' - ' + g.a.c + ' · ' + new Date(g.ts).toISOString() + ' · ' + c.casa + ' ' + JSON.stringify(c) + ' · goles ' + p.l.toFixed(2) + '-' + p.m.toFixed(2));
  C.TODAS.map(x => ({ n: x[1], p: C.prob(p, x), c: pk[x[0]] })).filter(x => x.c).map(x => Object.assign(x, { v: x.p * C.dec(x.c, 'us', true) })).sort((a, b) => b.v - a.v).forEach(x => console.log('VALOR   ' + x.n.padEnd(26) + (100 * x.p).toFixed(1) + '%  ' + x.c + '  valor ' + x.v.toFixed(3) + '  hasta ' + C.maxCent(x.p) + '¢ para 1.05' + (C.juega(x.p) ? '' : '  (menos de 40%: no cuenta)')));
  console.log('VALOR sin precio: ' + C.TODAS.filter(x => !pk[x[0]]).map(x => x[1] + ' ' + (100 * C.prob(p, x)).toFixed(0) + '% hasta ' + C.maxCent(C.prob(p, x)) + '¢').join(' · '));
  console.log('VALOR kalshi crudo ' + JSON.stringify(k && { ev: k.ev, g: k.g, t: k.t, b: k.b, h1: k.h1, e: k.e }));
})().catch(e => { console.log('VALOR falló: ' + e.message); });
