'use strict';
/* «Los números» (✅/⚠️ de numerosDe) en NBA, NHL, NFL y MLB: ¿la jugada con más ⚠️ acierta menos de lo que dice su %? Misma vara que scripts/medicion/numeros.js.
   Base: razonamiento_us.js (¿La jugada que escoge el razonamiento acierta lo que dice su % en NBA, NHL, NFL y MLB?) Uso: node scripts/medicion/razonamiento_us.js carpeta
   carpeta: cierres-mlb.json, cierres-nba.json (rama cierres), datos-nhl.json, datos-nfl.json (rama datos-nhl-nfl), filas_nba.json (rama resultados-nba-6t) y nba-box.json (rama datos-nba-box).
   Cada juego solo con lo de antes de esa temporada: últimos 5, récord, casa y fuera, si jugó ayer y puntos. Sin bajas: no están en estos datos. */
const fs = require('fs'), C = require('../../calculadora.js'), D = process.argv[2] + '/', J = f => JSON.parse(fs.readFileSync(D + f));
const us = v => C.dec(v, 'us'), deTemps = j => Object.entries(j.temps).flatMap(([t, x]) => x.juegos.filter(g => g.done && !g.skip).map(g => ({ t, id: g.id, ts: g.ts, h: g.h, a: g.a, hs: g.hs, as: g.as, ml: g.linea && g.linea.ml, tot: g.linea && g.linea.tot, ou: g.linea && g.linea.ou })));
const L = {}; L.mlb = deTemps(J('cierres-mlb.json')); L.nhl = deTemps(J('datos-nhl.json')); L.nfl = deTemps(J('datos-nfl.json'));
{ const F = {}; J('filas_nba.json').forEach(f => { F[f.id] = f; }); const b = J('nba-box.json').g, v = {}; L.nba = b.map(g => { const f = F[g.id] || {}; return { t: String(g.sk || ''), id: String(g.id), ts: g.ts, h: String(g.h), a: String(g.a), hs: g.hs, as: g.as, ml: f.mlH && f.mlA ? [f.mlH, f.mlA] : null, tot: f.total, ou: [-110, -110] }; }); L.nba.forEach(g => { v[g.id] = 1; }); L.nba = L.nba.concat(deTemps(J('cierres-nba.json')).filter(g => !v[g.id])); }
const RANGO = { mlb: [6, 14], nhl: [4.5, 8], nfl: [30, 62], nba: [190, 260] }, gana = v => v && v.length === 2 && us(v[0]) && us(v[1]);
const r = (n, l) => { if (!l.length) return; const p = l.reduce((s, x) => s + x.p, 0) / l.length, y = l.reduce((s, x) => s + x.y, 0) / l.length; console.log(n.padEnd(34), String(l.length).padStart(6), 'dice', (100 * p).toFixed(1), 'pasó', (100 * y).toFixed(1), 'z', ((y - p) / Math.sqrt(p * (1 - p) / l.length)).toFixed(2)); };
for (const dep of ['nba', 'nhl', 'nfl', 'mlb']) {
  const E = {}, sale = [], base = []; let n = 0, ult = 0, T = 0;
  L[dep].sort((a, b) => a.ts - b.ts).forEach(g => {
    if (g.ts - ult > 60 * 864e5) { T++; Object.keys(E).forEach(k => delete E[k]); } ult = g.ts;   /* temporada nueva: más de 60 días sin juegos */
    const e = k => E[k] = E[k] || { ult: [], r: [0, 0], c: [0, 0], f: [0, 0] }, H = e(g.h), A = e(g.a), m = x => x[0] + x[1] >= 8 ? x.slice() : null, st = x => ({ ult: x.ult.slice(0, 5), pos: null, n: 0, rec: m(x.r), casa: m(x.c), fuera: m(x.f) });
    if (gana(g.ml) && g.hs !== g.as) {
      const s = 1 / us(g.ml[0]) + 1 / us(g.ml[1]), tot = g.tot >= RANGO[dep][0] && g.tot <= RANGO[dep][1] && gana(g.ou) ? g.tot : null;
      if (s > 1 && s < 1.12 && (dep !== 'nfl' || tot)) {
        n++; const sH = st(H), sA = st(A), rz = C.razones({ dep, linea: tot, ts: g.ts, h: { c: 'H', e: sH, sin: [] }, a: { c: 'A', e: sA, sin: [] } }), js = [{ id: 'L', n: 'gana', a: 'l', p: 1 / us(g.ml[0]) / s, y: g.hs > g.as ? 1 : 0 }, { id: 'V', n: 'gana', a: 'v', p: 1 / us(g.ml[1]) / s, y: g.as > g.hs ? 1 : 0 }], I = { dep, eq: [{ c: 'H', e: sH }, { c: 'A', e: sA }] };
        if (tot && g.hs + g.as !== tot) { const z = 1 / us(g.ou[0]) + 1 / us(g.ou[1]); js.push({ id: 'M', l: tot, n: 'más', a: '+' + tot, p: 1 / us(g.ou[0]) / z, y: g.hs + g.as > tot ? 1 : 0 }, { id: 'N', l: tot, n: 'menos', a: '-' + tot, p: 1 / us(g.ou[1]) / z, y: g.hs + g.as < tot ? 1 : 0 }); }
        const nums = j => { const nu = C.numerosDe(j, I); return { na: nu ? nu.l.filter(x => x.m === 'a').length : 0, nc: nu ? nu.l.filter(x => x.m === 'c').length : 0, hay: !!nu }; };
        js.forEach(j => { j.c = 100 * j.p + 1.5; if (j.p >= .55 && j.c <= 75) base.push(Object.assign({ T }, j, nums(j))); }); const d = C.decide(js, rz); if (d.va) sale.push(Object.assign({ T, dia: new Date(g.ts - 18e6).toISOString().slice(0, 10) }, d.va, nums(d.va)));
      }
    }
    const gh = g.hs > g.as ? 0 : 1; if (g.hs !== g.as) { H.r[gh]++; H.c[gh]++; A.r[1 - gh]++; A.f[1 - gh]++; } H.ult.unshift({ gf: g.hs, gc: g.as, ts: g.ts }); A.ult.unshift({ gf: g.as, gc: g.hs, ts: g.ts });
  });
  const pt = (nn, l) => { let ab = 0, ar = 0; [...new Set(l.map(x => x.T))].forEach(t => { const x = l.filter(z => z.T === t); if (x.length < 30) return; const p = x.reduce((q, v) => q + v.p, 0) / x.length, y = x.reduce((q, v) => q + v.y, 0) / x.length; if (y < p) ab++; else ar++; }); console.log('     ' + nn + ': por debajo de su % en ' + ab + ' de ' + (ab + ar) + ' temporadas'); };
  console.log('\n=== ' + dep.toUpperCase() + ' · juegos ' + n + ' · con jugada ' + sale.length + ' · con números ' + sale.filter(x => x.hay).length);
  r('lo que escoge', sale); r('  más ⚠️ que ✅', sale.filter(x => x.nc > x.na)); r('  igual', sale.filter(x => x.nc === x.na)); r('  más ✅ que ⚠️', sale.filter(x => x.na > x.nc)); r('  2 o más ⚠️', sale.filter(x => x.nc >= 2)); pt('más ⚠️', sale.filter(x => x.nc > x.na)); pt('más ✅', sale.filter(x => x.na > x.nc));
  r('todas las de 55%+ y 75¢ o menos', base); r('  más ⚠️ que ✅', base.filter(x => x.nc > x.na)); r('  igual', base.filter(x => x.nc === x.na)); r('  más ✅ que ⚠️', base.filter(x => x.na > x.nc)); pt('más ⚠️ (todas)', base.filter(x => x.nc > x.na)); pt('más ✅ (todas)', base.filter(x => x.na > x.nc));
  ['gana', 'más', 'menos'].forEach(k => { r('  ' + k + ' · más ⚠️', base.filter(x => x.n === k && x.nc > x.na)); r('  ' + k + ' · más ✅', base.filter(x => x.n === k && x.na > x.nc)); });
}
