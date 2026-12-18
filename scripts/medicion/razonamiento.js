'use strict';
/* ¿La jugada que escoge el razonamiento de la calculadora acierta lo que dice su %? Uso: node scripts/medicion/razonamiento.js partidos.json
   partidos.json: cinco ligas europeas (t temporada, lg, d fecha, h, a, gh, ga, mk = % de cierre local/empate/visita, ou = % del Más de 2.5).
   Las razones salen solo de los 5 partidos anteriores de cada equipo en su liga y de la tabla hasta ese día. Sin bajas: no están en estos datos. */
const C = require('../../calculadora.js'), P = JSON.parse(require('fs').readFileSync(process.argv[2])).sort((a, b) => a.d - b.d);
const hist = {}, tab = {}, N = {}, sale = [], base = [];
for (const m of P) {
  const K = m.lg + m.t, T = tab[K] = tab[K] || {}, q = n => { const k = m.lg + '|' + n; return hist[k] = hist[k] || []; }; [m.h, m.a].forEach(n => { T[n] = T[n] || { p: 0, j: 0 }; });
  if (m.mk && m.ou) {
    const ord = Object.keys(T).sort((x, y) => T[y].p - T[x].p), e = n => ({ ult: q(n).filter(z => m.d - z.ts < 90 * 864e5).slice(0, 5), pos: T[n].j >= 6 ? ord.indexOf(n) + 1 : null, n: ord.length, g: '' });
    const rz = C.razones({ dep: 'fut', linea: 2.5, ts: m.d, h: { c: m.h, e: e(m.h) }, a: { c: m.a, e: e(m.a) } }), g = C.goals(m.mk, m.ou, 2.5), c = { M: C.mat(g[0], g[1]), H: C.mat(g[0] * .45, g[1] * .45) };
    const js = ['L', 'V', 'LX', 'XV', 'o15', 'o25', 'u25', 'u35', 'o35', 'bt', 'nbt', 'Lg1', 'Lg2', 'Vg1', 'Vg2'].map(k => { const x = C.TODAS.find(y => y[0] === k), p = C.prob(c, x); return { k, n: k, a: C.LADO[k], p, c: 100 * p + 1.5, y: x[2](Math.min(m.gh, 9), Math.min(m.ga, 9)) ? 1 : 0 }; });
    N.n = (N.n || 0) + 1; const r = C.decide(js, rz); if (r.va) sale.push(Object.assign({ t: m.t, dia: m.d }, r.va));
    js.filter(j => j.p >= .55 && j.c <= 75).forEach(j => base.push(j));
  }
  q(m.h).unshift({ gf: m.gh, gc: m.ga, ts: m.d }); q(m.a).unshift({ gf: m.ga, gc: m.gh, ts: m.d });
  T[m.h].j++; T[m.a].j++; T[m.h].p += m.gh > m.ga ? 3 : m.gh === m.ga ? 1 : 0; T[m.a].p += m.ga > m.gh ? 3 : m.gh === m.ga ? 1 : 0;
}
const r = (n, l) => { if (!l.length) return; const p = l.reduce((s, x) => s + x.p, 0) / l.length, y = l.reduce((s, x) => s + x.y, 0) / l.length; console.log(n.padEnd(34), String(l.length).padStart(6), 'dice', (100 * p).toFixed(1), 'pasó', (100 * y).toFixed(1), 'z', ((y - p) / Math.sqrt(p * (1 - p) / l.length)).toFixed(2)); };
console.log('partidos', N.n, '· con jugada', sale.length, (100 * sale.length / N.n).toFixed(0) + '%'); r('todas las de 55%+ y 75¢ o menos', base); r('lo que escoge', sale);
['L', 'V', 'LX', 'XV', 'o15', 'o25', 'u25', 'u35', 'o35', 'bt', 'nbt', 'Lg1', 'Lg2', 'Vg1', 'Vg2'].forEach(k => r('  ' + k, sale.filter(x => x.n === k))); [2, 3, 4, 5].forEach(n => r('  ' + n + ' razones' + (n === 5 ? ' o más' : ''), sale.filter(x => n === 5 ? x.f.length >= 5 : x.f.length === n)));
/* la mejor de cada día: entre las que se sostienen, la más probable */
const D = {}; sale.forEach(x => { const k = new Date(x.dia).toISOString().slice(0, 10); if (!D[k] || x.p > D[k].p) D[k] = x; }); r('la más probable de cada día', Object.values(D));
const D7 = {}; sale.filter(x => x.c <= 70).forEach(x => { const k = new Date(x.dia).toISOString().slice(0, 10); if (!D7[k] || x.p > D7[k].p) D7[k] = x; }); r('  y a 70¢ o menos', Object.values(D7));
[...new Set(sale.map(x => x.t))].sort().forEach(t => r('  temporada ' + t, sale.filter(x => x.t === t)));
