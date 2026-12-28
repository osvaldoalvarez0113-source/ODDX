'use strict';
/* ¿EL DESGLOSE AYUDA A ESCOGER? (28-dic-2026). Cada juego de la temporada 2026-27, con el desglose armado SOLO con los juegos de antes, contra el precio de cierre.
   Pregunta 1: ¿cuántas veces gana el que lleva más partes, contra el favorito del precio?  2: con el mismo precio, ¿gana más el favorito cuando el desglose está con él?  3: ¿sumado al precio mejora? (z del peso)
   node scripts/medicion/desglose_vale.js <carpeta desglose-*-juegos.json> <carpeta cierres> [futbol: precios.json] */
const fs = require('fs'), R = require('../desglose.js'), X = require('../../desglose.js'), [A, B] = process.argv.slice(2), us = a => a > 0 ? 100 / (a + 100) : -a / (-a + 100);
const lg = p => Math.log(p / (1 - p)), sg = x => 1 / (1 + Math.exp(-x));
/* y ~ b1·logit(p) + b2·d (con el precio fijo en 1): z de b2 */
function peso(l) { let b = 0; for (let i = 0; i < 40; i++) { let g = 0, h = 0; l.forEach(([p, d, y]) => { const q = sg(lg(p) + b * d); g += (y - q) * d; h += q * (1 - q) * d * d; }); if (!h) return [0, 0, 0]; b += g / h; if (i === 39) return [b, b * Math.sqrt(h)]; } }
for (const dep of ['nba', 'nhl', 'nfl', 'futbol']) {
  const J = JSON.parse(fs.readFileSync(A + '/desglose-' + dep + '-juegos.json')), P = {}; if (dep !== 'futbol') Object.values(JSON.parse(fs.readFileSync(B + '/' + dep + '.json')).temps).forEach(t => t.juegos.forEach(g => { P[g.id] = g; })); else JSON.parse(fs.readFileSync(B + '/futbol.json')).forEach(g => { P[g.id] = g; });
  const l = []; Object.keys(J.c).forEach(L => { const C = J.c[L], ids = Object.keys(C).sort((a, b) => C[a].t - C[b].t); let dia = 0, base = null; ids.forEach((id, i) => {
    const g = C[id], z = P[id]; if (!z) return; let p; if (dep === 'futbol') { if (g.l[0].w === .5) return; p = z.p[0] / (z.p[0] + z.p[2]); } else { const [h, a] = (z.linea && z.linea.ml) || []; if (!h || !a) return; const x = us(h), y = us(a); p = x / (x + y); if (g.l[0].w === .5) return; }
    const d = Math.floor(g.t / 864e5); if (d !== dia) { dia = d; const S = {}; ids.slice(0, i).forEach(k => { if (C[k].t < g.t - 6 * 36e5) S[k] = C[k]; }); base = Object.keys(S).length > 30 ? R.arma(S, dep) : null; } if (!base) return; const ab = [g.l[0].ab, g.l[1].ab], min = dep === 'nfl' ? 5 : 8; if (!base.e[ab[0]] || !base.e[ab[1]] || base.e[ab[0]].n < min || base.e[ab[1]].n < min) return;
    const D = X.arma(base, ab, ab, 0, dep); if (!D) return; l.push([p, (D.c[0] - D.c[1]) / D.n, g.l[0].w]); }); });
  if (!l.length) { console.log(dep, 'sin precios'); continue; } const n = l.length, fav = l.filter(x => (x[0] >= .5) === (x[2] === 1)).length, con = l.filter(x => x[1]), des = con.filter(x => (x[1] > 0) === (x[2] === 1)).length, favc = con.filter(x => (x[0] >= .5) === (x[2] === 1)).length;
  console.log(dep + ': ' + n + ' juegos. Precio acierta ' + (100 * fav / n).toFixed(1) + '%. En los ' + con.length + ' con más partes para uno: desglose ' + (100 * des / con.length).toFixed(1) + '%, precio ' + (100 * favc / con.length).toFixed(1) + '%');
  const f = l.map(x => x[0] >= .5 ? x : [1 - x[0], -x[1], 1 - x[2]]), gr = (t, q) => { const m = f.filter(q), a = m.reduce((s, x) => s + x[2], 0) / m.length, p = m.reduce((s, x) => s + x[0], 0) / m.length; console.log('   ' + t + ': ' + m.length + ' juegos, el precio dice ' + (100 * p).toFixed(1) + '% y pasó ' + (100 * a).toFixed(1) + '%'); };
  gr('el favorito gana por mucho el desglose (4 de cada 10 partes de más)', x => x[1] >= .4); gr('lo gana por poco', x => x[1] > 0 && x[1] < .4); gr('el desglose va con el otro', x => x[1] < 0); const w = peso(l); console.log('   sumado al precio: peso ' + w[0].toFixed(2) + ', z ' + w[1].toFixed(2));
}
