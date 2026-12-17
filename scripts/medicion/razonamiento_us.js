'use strict';
/* ¿La jugada que escoge el razonamiento acierta lo que dice su % en NBA, NHL, NFL y MLB? Uso: node scripts/medicion/razonamiento_us.js carpeta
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
        n++; const rz = C.razones({ dep, linea: tot, ts: g.ts, h: { c: 'H', e: st(H), sin: [] }, a: { c: 'A', e: st(A), sin: [] } }), js = [{ n: 'gana', a: 'l', p: 1 / us(g.ml[0]) / s, y: g.hs > g.as ? 1 : 0 }, { n: 'gana', a: 'v', p: 1 / us(g.ml[1]) / s, y: g.as > g.hs ? 1 : 0 }];
        if (tot && g.hs + g.as !== tot) { const z = 1 / us(g.ou[0]) + 1 / us(g.ou[1]); js.push({ n: 'más', a: '+' + tot, p: 1 / us(g.ou[0]) / z, y: g.hs + g.as > tot ? 1 : 0 }, { n: 'menos', a: '-' + tot, p: 1 / us(g.ou[1]) / z, y: g.hs + g.as < tot ? 1 : 0 }); }
        js.forEach(j => { j.c = 100 * j.p + 1.5; if (j.p >= .55 && j.c <= 75) base.push(j); }); const d = C.decide(js, rz); if (d.va) sale.push(Object.assign({ T, dia: new Date(g.ts - 18e6).toISOString().slice(0, 10) }, d.va));
      }
    }
    const gh = g.hs > g.as ? 0 : 1; if (g.hs !== g.as) { H.r[gh]++; H.c[gh]++; A.r[1 - gh]++; A.f[1 - gh]++; } H.ult.unshift({ gf: g.hs, gc: g.as, ts: g.ts }); A.ult.unshift({ gf: g.as, gc: g.hs, ts: g.ts });
  });
  console.log('\n=== ' + dep.toUpperCase() + ' · juegos ' + n + ' · con jugada ' + sale.length); r('todas las de 55%+ y 75¢ o menos', base); r('lo que escoge', sale); ['gana', 'más', 'menos'].forEach(k => r('  ' + k, sale.filter(x => x.n === k))); [2, 3, 4].forEach(k => r('  ' + k + ' razones' + (k === 4 ? ' o más' : ''), sale.filter(x => k === 4 ? x.f.length >= 4 : x.f.length === k))); r('  sin nada en contra', sale.filter(x => !x.k.length));
  const B = {}; sale.filter(x => x.c <= 70.5).forEach(x => { if (!B[x.dia] || x.p > B[x.dia].p) B[x.dia] = x; }); r('la más probable de cada día', Object.values(B)); [...new Set(sale.map(x => x.T))].forEach(t => r('  temporada ' + t, sale.filter(x => x.T === t)));
}
