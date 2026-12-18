'use strict';
/* ¿«Los números» (✅/⚠️ de numerosDe) cambian el acierto? Pedido por Osvaldo el 18-dic-2026: «mídelos a ver si así cambia el acierto, te sugiere otra o frenan».
   Uso: node scripts/medicion/numeros.js partidos_actual.json   (rama resultados-futbol-actual; los mismos 12,911 de razonamiento.js)
   Igual que razonamiento.js: cada partido solo con los 5 anteriores de cada equipo en su liga y la tabla hasta ese día; el % sale del cierre.
   Sin tiros a puerta (no están en estos datos) ni el aviso del Modelo OVA: se mide todo lo demás de «Los números».

   Reglas fijadas ANTES de mirar (como siempre):
   1. Pregunta: ¿la jugada con más ⚠️ que ✅ acierta MENOS de lo que dice su %? (si acierta lo que dice, los números no agregan nada al precio)
   2. Pasa solo si: z ≤ −2 en todo, va hacia abajo en la mayoría de las temporadas, y también abajo en las 4 últimas (2324 a 2627) por separado.
   3. Lo mismo al revés: ¿más ✅ acierta MÁS de lo que dice?
   4. «Sugerir otra»: cuando la escogida tiene más ⚠️, ¿la otra jugada que se sostiene con mejores números acierta más que su %? Misma vara.
   5. Regresión: y ~ logit(p) + (✅ − ⚠️). El peso de los números tiene que ser distinto de 0 (z) y del mismo signo en la mayoría de temporadas. */
const C = require('../../calculadora.js'), P = JSON.parse(require('fs').readFileSync(process.argv[2])).sort((a, b) => a.d - b.d);
const IDS = ['L', 'V', 'LX', 'XV', 'o15', 'o25', 'u25', 'u35', 'o35', 'bt', 'nbt', 'Lg1', 'Lg2', 'Vg1', 'Vg2'];
const hist = {}, tab = {}, sale = [], base = [], cambio = [];
let N = 0;
for (const m of P) {
  const K = m.lg + m.t, T = tab[K] = tab[K] || {}, q = n => { const k = m.lg + '|' + n; return hist[k] = hist[k] || []; }; [m.h, m.a].forEach(n => { T[n] = T[n] || { p: 0, j: 0 }; });
  if (m.mk && m.ou) {
    const ord = Object.keys(T).sort((x, y) => T[y].p - T[x].p), e = n => ({ ult: q(n).filter(z => m.d - z.ts < 90 * 864e5).slice(0, 5), pos: T[n].j >= 6 ? ord.indexOf(n) + 1 : null, n: ord.length, g: '' });
    const eh = e(m.h), ea = e(m.a), rz = C.razones({ dep: 'fut', linea: 2.5, ts: m.d, h: { c: m.h, e: eh }, a: { c: m.a, e: ea } }), g = C.goals(m.mk, m.ou, 2.5), c = { M: C.mat(g[0], g[1]), H: C.mat(g[0] * .45, g[1] * .45) };
    const i = { dep: 'fut', eq: [{ c: m.h, e: eh }, { c: m.a, e: ea }] };
    const js = IDS.map(k => { const x = C.TODAS.find(y => y[0] === k), p = C.prob(c, x); return { id: k, k, n: k, a: C.LADO[k], p, c: 100 * p + 1.5, y: x[2](Math.min(m.gh, 9), Math.min(m.ga, 9)) ? 1 : 0 }; });
    const nums = j => { const nu = C.numerosDe(j, i); const a = nu ? nu.l.filter(x => x.m === 'a').length : 0, cc = nu ? nu.l.filter(x => x.m === 'c').length : 0; return { na: a, nc: cc, net: a - cc, hay: !!nu }; };
    N++; const r = C.decide(js, rz);
    js.filter(j => j.p >= .55 && j.c <= 75).forEach(j => base.push(Object.assign({ t: m.t }, j, nums(j))));
    if (r.va) {
      const v = Object.assign({ t: m.t, dia: m.d }, r.va, nums(r.va)); sale.push(v);
      if (v.nc > v.na) {   /* ¿había otra que se sostiene con mejores números? */
        const otras = js.filter(j => j.id !== v.id && C.entra(j)).map(j => Object.assign({ t: m.t }, j, nums(j))).filter(j => j.net > v.net).sort((x, y) => y.net - x.net || y.p - x.p);
        if (otras[0]) cambio.push({ t: m.t, de: v, a: otras[0] });
      }
    }
  }
  q(m.h).unshift({ gf: m.gh, gc: m.ga, ts: m.d }); q(m.a).unshift({ gf: m.ga, gc: m.gh, ts: m.d });
  T[m.h].j++; T[m.a].j++; T[m.h].p += m.gh > m.ga ? 3 : m.gh === m.ga ? 1 : 0; T[m.a].p += m.ga > m.gh ? 3 : m.gh === m.ga ? 1 : 0;
}
const est = l => { const p = l.reduce((s, x) => s + x.p, 0) / l.length, y = l.reduce((s, x) => s + x.y, 0) / l.length; return { n: l.length, p, y, z: (y - p) / Math.sqrt(p * (1 - p) / l.length) }; };
const r = (n, l) => { if (!l.length) { console.log(n.padEnd(40), '     0'); return null; } const s = est(l); console.log(n.padEnd(40), String(s.n).padStart(6), 'dice', (100 * s.p).toFixed(1), 'pasó', (100 * s.y).toFixed(1), 'dif', (100 * (s.y - s.p)).toFixed(1).padStart(5), 'z', s.z.toFixed(2)); return s; };
const temps = [...new Set(P.map(x => x.t))].sort(), viejas = temps.slice(0, -4), nuevas = temps.slice(-4);
const porTemp = (n, l) => { let ab = 0, ar = 0; temps.forEach(t => { const x = l.filter(z => z.t === t); if (x.length < 30) return; const s = est(x); if (s.y < s.p) ab++; else ar++; }); const a = l.filter(z => viejas.includes(z.t)), b = l.filter(z => nuevas.includes(z.t)); console.log('   ' + n + ': por debajo en ' + ab + ' de ' + (ab + ar) + ' temporadas (30+ jugadas)'); r('   ' + nuevas[0] + ' a ' + nuevas[nuevas.length - 1] + ' (aparte)', b); r('   antes', a); };
/* regresión logística y ~ logit(p) + x (IRLS) */
function logit(l) {
  const X = l.map(j => [1, Math.log(j.p / (1 - j.p)), j.net]), Y = l.map(j => j.y); let b = [0, 1, 0];
  for (let it = 0; it < 30; it++) { const H = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], g = [0, 0, 0]; X.forEach((x, k) => { const e = x.reduce((s, v, i) => s + v * b[i], 0), mu = 1 / (1 + Math.exp(-e)), w = mu * (1 - mu); for (let i = 0; i < 3; i++) { g[i] += x[i] * (Y[k] - mu); for (let jj = 0; jj < 3; jj++) H[i][jj] += w * x[i] * x[jj]; } }); const inv = inv3(H), d = [0, 1, 2].map(i => inv[i].reduce((s, v, jj) => s + v * g[jj], 0)); b = b.map((v, i) => v + d[i]); if (Math.max(...d.map(Math.abs)) < 1e-9) { return { b, se: [0, 1, 2].map(i => Math.sqrt(inv[i][i])) }; } }
  const H = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; X.forEach(x => { const e = x.reduce((s, v, i) => s + v * b[i], 0), mu = 1 / (1 + Math.exp(-e)), w = mu * (1 - mu); for (let i = 0; i < 3; i++) for (let jj = 0; jj < 3; jj++) H[i][jj] += w * x[i] * x[jj]; }); const inv = inv3(H); return { b, se: [0, 1, 2].map(i => Math.sqrt(inv[i][i])) };
}
function inv3(m) { const [a, b, c] = m[0], [d, e, f] = m[1], [g, h, i] = m[2], A = e * i - f * h, B = -(d * i - f * g), Cc = d * h - e * g, det = a * A + b * B + c * Cc; return [[A / det, -(b * i - c * h) / det, (b * f - c * e) / det], [B / det, (a * i - c * g) / det, -(a * f - c * d) / det], [Cc / det, -(a * h - b * g) / det, (a * e - b * d) / det]]; }
const reg = (n, l) => { const x = logit(l); console.log(n.padEnd(40), 'peso de (✅−⚠️):', x.b[2].toFixed(4), 'z', (x.b[2] / x.se[2]).toFixed(2), '· peso del precio', x.b[1].toFixed(3)); const s = temps.map(t => { const y = l.filter(z => z.t === t); return y.length >= 200 ? Math.sign(logit(y).b[2]) : 0; }).filter(Boolean); console.log('   mismo signo por temporada: +' + s.filter(v => v > 0).length + ' / −' + s.filter(v => v < 0).length); };

console.log('partidos', N, '· con jugada', sale.length, '· con números', sale.filter(x => x.hay).length);
console.log('\n=== LA QUE ESCOGE LA APP, según los números ===');
r('todas', sale);
r('más ⚠️ que ✅', sale.filter(x => x.nc > x.na)); r('igual', sale.filter(x => x.nc === x.na)); r('más ✅ que ⚠️', sale.filter(x => x.na > x.nc));
[-3, -2, -1, 0, 1, 2, 3].forEach(k => r('  ✅−⚠️ = ' + (k <= -3 ? '≤ −3' : k >= 3 ? '≥ +3' : (k > 0 ? '+' : '') + k), sale.filter(x => k <= -3 ? x.net <= -3 : k >= 3 ? x.net >= 3 : x.net === k)));
[2, 3].forEach(k => r('  con ' + k + ' o más ⚠️', sale.filter(x => x.nc >= k)));
porTemp('más ⚠️ que ✅', sale.filter(x => x.nc > x.na)); porTemp('más ✅ que ⚠️ (¿por debajo?)', sale.filter(x => x.na > x.nc));
reg('regresión (las que escoge)', sale.filter(x => x.hay));
console.log('\n=== TODAS LAS DE 55%+ Y 75¢ O MENOS (más muestra) ===');
r('todas', base); r('más ⚠️ que ✅', base.filter(x => x.nc > x.na)); r('igual', base.filter(x => x.nc === x.na)); r('más ✅ que ⚠️', base.filter(x => x.na > x.nc));
porTemp('más ⚠️ que ✅', base.filter(x => x.nc > x.na)); porTemp('más ✅ que ⚠️ (¿por debajo?)', base.filter(x => x.na > x.nc));
reg('regresión (todas)', base.filter(x => x.hay));
console.log('\n=== POR TIPO DE JUGADA (las que escoge): más ⚠️ / más ✅ ===');
IDS.forEach(k => { const l = sale.filter(x => x.id === k); if (l.length < 100) return; r(k + '  más ⚠️', l.filter(x => x.nc > x.na)); r(k + '  más ✅', l.filter(x => x.na > x.nc)); });
console.log('\n=== FRENAR: si se quitan las de más ⚠️ ===');
r('se quedan', sale.filter(x => !(x.nc > x.na))); r('se quitan', sale.filter(x => x.nc > x.na));
console.log('\n=== SUGERIR OTRA: la escogida con más ⚠️ contra la otra que se sostiene con mejores números (mismo partido) ===');
r('la escogida', cambio.map(z => z.de)); r('la otra', cambio.map(z => z.a)); porTemp('la otra', cambio.map(z => z.a));
