'use strict';
/* ¿Ayuda la fórmula OVA en el hándicap (±1.5) y el Más/Menos de MLB? (25-dic-2026). Hermano de lineas_mezcla.js (NFL, NHL, fútbol) y handicap_nba.py.
   Uso: node scripts/medicion/lineas_mlb.js <carpeta>  con luAAAA.json (ramas lu-SAAAA), paAAAA.json (juegos-AAAA.json de datos-pa-mlb-AAAA) y c.json (cierres-mlb.json).
   Las funciones de carreras (pmf, matriz) y las constantes se leen de index.html: es la misma cuenta de la app, sin clima ni cansancio del bullpen.
   REGLA FIJADA ANTES DE CORRER (la de los otros deportes): mezclar 35% de OVA vale solo si baja la pérdida log contra «solo el precio» en la mayoría de las temporadas
   Y en las dos mitades. Aparte: el mejor peso de una mitad, probado en la otra. */
const fs = require('fs'), path = require('path'), D = process.argv[2], h = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8'), J = f => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'));
const num = n => { const m = new RegExp('var ' + n + '=([\\d.]+)').exec(h); if (!m) throw new Error(n); return +m[1]; };
const DISP = num('DISP'), EXTRAS = num('EXTRAS'), ENCOGE = num('ENCOGE'), SUAVE = num('SUAVE'), i0 = h.indexOf('function pmf('), i1 = h.indexOf('function matriz('), i2 = h.indexOf('\n}', i1) + 2;
const { matriz } = new Function('DISP', h.slice(i0, i2) + ';return {matriz};')(DISP);
const ip = h.indexOf('var PARK='), PARK = new Function(h.slice(ip, h.indexOf('};', ip) + 2) + ';return PARK;')();
const Y = [2021, 2022, 2023, 2024, 2025, 2026], LU = {}, PA = {}, FIN = {}, LG = {};
Y.forEach(y => { LU[y] = J('lu' + y + '.json'); PA[y] = {}; J('pa' + y + '.json').forEach(g => { PA[y][g.pk] = g; }); FIN[y] = {}; LU[y].forEach(x => [['tH', 'hId'], ['tA', 'aId']].forEach(([s, i]) => { const t = x.v[s], o = FIN[y][x.v[i]]; if (t && t.rg != null && (!o || t.g > o.g)) FIN[y][x.v[i]] = { g: t.g, f: t.rg, c: t.rag }; })); const v = Object.values(FIN[y]); LG[y] = v.reduce((a, z) => a + z.f, 0) / v.length; });
const imp = a => a < 0 ? -a / (100 - a) : 100 / (100 + a), sin = (a, b) => { const x = imp(a), y = imp(b), s = x + y; return s > 1 && s < 1.14 ? x / s : null; };
const kb = s => s && s.x && s.x.kbb != null ? (s.x.kbb * s.ip + .12 * 60) / (s.ip + 60) : .12, k3 = s => s && s.h3 && s.h3.kp != null ? s.h3.kp - s.h3.bbp : .12;
function modelo(x, y, park) {
  const v = x.v, pv = (t, i, k) => { const p = FIN[y - 1][i], L = LG[y - 1]; return (t.g * (k === 'f' ? t.rg : t.rag) + 20 * (p ? L + .65 * (p[k] - L) : L)) / (t.g + 20); };
  const fh = pv(v.tH, v.hId, 'f'), fa = pv(v.tA, v.aId, 'f'), ch = pv(v.tH, v.hId, 'c'), ca = pv(v.tA, v.aId, 'c');
  const pct = Math.max(22, Math.min(78, 50 + 6 * ((v.eA - v.eH) * .2 + (kb(v.sH) - kb(v.sA)) * 10 + (k3(v.sH) - k3(v.sA)) * 5 + (fh - fa) * .75 + (ca - ch) * .92 * .8 + .55)));
  const L = LG[y - 1], ph = (v.eH * 6 / 9 + v.bpH * 3 / 9) * 1.08, pa = (v.eA * 6 / 9 + v.bpA * 3 / 9) * 1.08, cl = z => Math.max(1.5, Math.min(9, z)), T9 = (cl(fa * ph / L) + cl(fh * pa / L)) * (1 + ((park ? park[1] : 1) - 1) * SUAVE);
  const T = L * 2 + EXTRAS + (T9 + EXTRAS - L * 2 - EXTRAS) * ENCOGE, gan = d => { const a = Math.max(.3, (T9 - d) / 2), b = Math.max(.3, (T9 + d) / 2); return 100 * (matriz(a, b, (p, q) => q > p) + matriz(a, b, (p, q) => p === q) / 2); };
  let lo = -T9 * .9, hi = T9 * .9; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (gan(m) < pct) lo = m; else hi = m; } const d = (lo + hi) / 2, lH = Math.max(.5, (T9 + d) / 2), lA = Math.max(.5, (T9 - d) / 2);
  const T0 = Math.max(.6, T - EXTRAS), aT = Math.max(.3, (T0 - d) / 2) + EXTRAS / 2, hT = Math.max(.3, (T0 + d) / 2) + EXTRAS / 2;
  return { T, pct, h2: matriz(lA, lH, (p, q) => q - p >= 2), a2: matriz(lA, lH, (p, q) => p - q >= 2), over: l => { const o = matriz(aT, hT, (p, q) => p + q > l), e = matriz(aT, hT, (p, q) => p + q === l); return o / (1 - e); } };
}
const C = J('c.json').temps, F = []; let nb = 0, sg = [0, 0];
Object.keys(C).forEach(y => {
  y = +y; const pk = {}; Object.values(PA[y]).forEach(g => { const k = g.hs + '-' + g.as; (pk[k] = pk[k] || []).push({ t: Date.parse(g.t), pk: g.pk }); }); const lu = {}; LU[y].forEach(x => { lu[x.v.pk] = x; });
  C[y].juegos.forEach(g => {
    const n = g.linea; if (!g.done || g.skip || !n || !n.ml || !n.ml[0]) return; const c = (pk[g.hs + '-' + g.as] || []).filter(q => Math.abs(q.t - g.ts) < 54e5); if (c.length !== 1) { nb++; return; }
    const x = lu[c[0].pk]; if (!x || x.v.eH == null || x.v.eA == null || !x.v.tH || !x.v.tA || x.v.tH.rg == null || x.v.tA.rg == null || x.v.bpH == null || x.v.bpA == null) return;
    const m = modelo(x, y, PARK[PA[y][c[0].pk].v]), pML = sin(n.ml[0], n.ml[1]); if (pML == null) return; const tot = g.hs + g.as, md = g.hs - g.as;
    if (n.tot >= 5 && n.tot <= 15 && n.ou && n.ou[0] && n.ou[1]) { const p = sin(n.ou[0], n.ou[1]); if (p != null && p > .3 && p < .7 && tot !== n.tot) F.push({ k: 'tot', y, ts: g.ts, m: p, o: m.over(n.tot), r: tot > n.tot ? 1 : 0, T: m.T, l: n.tot, real: tot }); }
    if (n.spOdds && n.spOdds[0] && n.spOdds[1]) { const p = sin(n.spOdds[0], n.spOdds[1]); if (p == null || p < .15 || p > .85) return; const menos = p < pML;   /* si el local paga más que en el ganador, lleva −1.5 */
      if (n.sp && Math.abs(n.sp) === 1.5) sg[menos === (n.sp < 0) ? 0 : 1]++; F.push({ k: 'han', y, ts: g.ts, m: p, o: menos ? m.h2 : 1 - m.a2, r: menos ? +(md >= 2) : +(md >= -1) }); }
  });
});
console.log('sin emparejar', nb, '· signo del hándicap igual al de ESPN', sg.join(' / distinto '));
const ll = (p, r) => -Math.log(r ? p : 1 - p), mz = (f, w) => (1 - w) * f.m + w * f.o, ac = (l, g) => l.filter(f => (g(f) >= .5) === !!f.r).length;
const cmp = (l, w) => { const d = l.map(f => ll(mz(f, w), f.r) - ll(f.m, f.r)), n = d.length, a = d.reduce((x, y) => x + y, 0) / n, s = Math.sqrt(d.reduce((x, y) => x + (y - a) ** 2, 0) / n); return { n, mil: +(1000 * a).toFixed(2), z: +(a / s * Math.sqrt(n)).toFixed(1) }; };
const W = [0, .05, .1, .15, .2, .25, .3, .35, .5, .75, 1], mejor = l => W.reduce((b, w) => { const v = l.reduce((a, f) => a + ll(mz(f, w), f.r), 0); return v < b[1] ? [w, v] : b; }, [0, 1e9])[0];
['han', 'tot'].forEach(k => {
  const l = F.filter(f => f.k === k).sort((a, b) => a.ts - b.ts), A = l.slice(0, l.length >> 1), B = l.slice(l.length >> 1);
  console.log('\n' + (k === 'han' ? 'HÁNDICAP ±1.5' : 'MÁS/MENOS'), l.length, '\n 35%:', JSON.stringify(cmp(l, .35)), 'mitades', JSON.stringify([cmp(A, .35), cmp(B, .35)]), '\n por temporada', JSON.stringify(Object.fromEntries([2023, 2024, 2025, 2026].map(y => [y, cmp(l.filter(f => f.y === y), .35).mil]))));
  console.log(' OVA sola contra el precio', JSON.stringify(cmp(l, 1)), '\n aciertos: precio', ac(l, f => f.m), '35%', ac(l, f => mz(f, .35)), 'OVA sola', ac(l, f => f.o), 'de', l.length);
  const x = l.filter(f => (f.m >= .5) !== (f.o >= .5)); console.log(' escogen distinto', x.length, 'gana OVA', ac(x, f => f.o)); const g = x.filter(f => Math.abs(f.m - f.o) >= .08); console.log(' distinto y separados 8+', g.length, 'gana OVA', ac(g, f => f.o));
  const a = mejor(A), b = mejor(B); console.log(' mejor peso de la 1.ª mitad', a, 'en la 2.ª', JSON.stringify(cmp(B, a)), '· de la 2.ª', b, 'en la 1.ª', JSON.stringify(cmp(A, b)));
  const c = f => f.o >= .5 ? f.o : 1 - f.o; console.log(' OVA cuando se inclina: ' + [[.5, .55], [.55, .6], [.6, .65], [.65, .8]].map(([p, q]) => { const z = l.filter(f => c(f) >= p && c(f) < q); return z.length ? 'dice ' + (100 * z.reduce((s, f) => s + c(f), 0) / z.length).toFixed(1) + ' pasa ' + (100 * ac(z, f => f.o) / z.length).toFixed(1) + ' (' + z.length + '), precio ' + (100 * z.reduce((s, f) => s + (f.o >= .5 ? f.m : 1 - f.m), 0) / z.length).toFixed(1) : ''; }).join(' · '));
  if (k === 'tot') { const me = q => l.reduce((s, f) => s + q(f), 0) / l.length; console.log(' total: OVA', me(f => f.T).toFixed(2), 'línea', me(f => f.l).toFixed(2), 'real', me(f => f.real).toFixed(2), '· error medio OVA', me(f => Math.abs(f.T - f.real)).toFixed(3), 'línea', me(f => Math.abs(f.l - f.real)).toFixed(3)); }
});
