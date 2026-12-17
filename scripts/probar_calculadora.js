'use strict';
/* CALCULADORA DE VALOR con juegos de verdad: lee ESPN y Kalshi igual que calculadora.js y escribe lo que enseñaría. No guarda nada.
   Lo corre vivo.yml en modo «probar» (desde la sesión de Claude no se abre ESPN). Uso: node scripts/probar_calculadora.js */
const C = require('../calculadora.js'), T = require('../tiempo.js'), K = require('../kalshivivo.js');
const pedir = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(9000), headers: { origin: 'https://osvaldoalvarez0113-source.github.io' } }); if (!r.ok) throw new Error(r.status); if (!r.headers.get('access-control-allow-origin')) sinPermiso[new URL(u).host] = 1; return r.json(); };
const sinPermiso = {}, callado = p => p.catch(() => null), p1 = x => (100 * x).toFixed(1);
(async () => {
  const t = Date.now(); let gs = [];
  for (const l of C.LIGAS) for (const d of [t, t + 864e5]) { const j = await callado(pedir(C.url.dia(l, T.diaJuego(d)))); if (!j) { console.log('NO LEYÓ ' + l.n); continue; } gs = gs.concat(T.leerJuegos(j, l)); }
  gs = gs.filter(g => g.st === 'pre' && !g.anulado).sort((a, b) => a.ts - b.ts); const cu = {}, EV = {}; let con = 0, kal = 0, once = 0, nn = 0, nb = 0, eqs = 0, conF = 0;
  for (const g of gs.filter(g => (cu[g.dep] = (cu[g.dep] || 0) + 1) <= (g.dep === 'fut' ? 20 : 4))) {
    const s = C.serie(g), q = C.cuotas(await callado(pedir(C.url.linea(g)))), re = await callado(pedir(C.url.resumen(g))), pl = C.plantel(re, g);
    if (s && !EV[s]) EV[s] = ((await callado(pedir(K.PUENTE + '/events?series_ticker=' + s + 'GAME&status=open&with_nested_markets=true&limit=200'))) || {}).events || [];
    const k = s ? K.juego(EV[s], T.paraKalshi(g), s) : null; if (k) { const m = await callado(pedir(K.PUENTE + '/markets?limit=100&event_ticker=' + k.total)); k.t = m && K.leerGoles(m.markets); kal++; } if (pl.once) once++;
    let x = 'sin cuotas'; if (q) { con++; if (g.dep === 'fut') { const u = v => C.dec(v, 'us'), r = C.partido([u(q.h), u(q.d), u(q.a)], u(q.mas), u(q.menos), q.linea), mk = C.medioKalshi(k); x = r && !r.bad ? r.t.map(p1).join('/') + ' suma ' + p1(r.s) + ' goles ' + r.l.toFixed(2) + '-' + r.m.toFixed(2) + (mk ? ' | Kalshi ' + mk.map(p1).join('/') : '') + ' | pagan ' + JSON.stringify(k ? C.pagosKalshi(k) : {}) : 'no se pudo ' + JSON.stringify(q); } else x = JSON.stringify(C.dosLados(q, k, g)); }
    const no = C.noticias(await Promise.all([[g.h, false], [g.a, false], [g.h, true], [g.a, true]].map(([e, en]) => callado(pedir(C.url.noticias(g, e.id, en))).then(j => [j, en]))), [g.h.id, g.a.id], Date.now()), fa = []; nn += no.length; nb += no.filter(x => x.baja).length;
    if (g.dep === 'fut') for (const e of [g.h, g.a]) { const l = []; for (const id of C.ultimos(re)[e.id] || []) l.push(C.gente(await callado(pedir(C.url.pasado(id))), e.id)); const js = l.filter(Boolean); if (js.length && !l[0]) js[0].ultimo = false; const f = C.faltan(js, pl.once ? C.gente(re, e.id) : null); eqs++; if (f) { conF++; f.forEach(r => fa.push(e.c + ' → ' + C.faltaTxt(r))); } else fa.push(e.c + ': sin comparar (' + js.length + ' de ' + l.length + ' partidos)'); }
    fa.concat(no.map(x => (x.baja ? 'BAJA ' : 'nota ') + (x.en ? '(en) ' : '') + x.t)).forEach(x => console.log('      ' + x));
    console.log([g.liga, g.h.c + ' - ' + g.a.c, new Date(g.ts).toISOString(), q ? q.casa : '', x, pl.once ? 'CON ALINEACIÓN' : pl.news.length ? pl.news.length + ' con bajas' : ''].join(' | '));
  }
  console.log('Calculadora: por empezar ' + gs.length + ' ' + JSON.stringify(cu) + ' · con cuotas ' + con + ' · con Kalshi ' + kal + ' · con alineación ' + once + ' · noticias ' + nn + ' (' + nb + ' de bajas) · equipos comparados ' + conF + ' de ' + eqs + ' · sin permiso para la página: ' + JSON.stringify(Object.keys(sinPermiso)));
})();
