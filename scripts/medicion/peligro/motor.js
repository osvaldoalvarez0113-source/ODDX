// ¿El xG de ESPN sube los aciertos del modelo de fútbol? Uso: node scripts/medicion/peligro/motor.js xg.json liga-hist.json   (rama «peligro» y rama «liga»)
const fs = require('fs'), D = 864e5, { motorFutbol } = require('../../liga.js'), F = motorFutbol();
const xg = JSON.parse(fs.readFileSync(process.argv[2])).p, H = JSON.parse(fs.readFileSync(process.argv[3])), INI = Date.parse('2026-08-01'), W = [1, 0.75, 0.5, 0.25, 0], R = [];
const v = r => { const z = xg[r[0]]; return z && z[6] != null ? z : null; };
for (const l of ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1']) {
  const g = Object.values(H.rutas['soccer/' + l].g).sort((a, b) => a[1] - b[1]), act = g.filter(r => r[1] >= INI);
  for (const d of new Set(act.map(r => Math.floor(r[1] / D)))) {
    const antes = g.filter(r => Math.floor(r[1] / D) < d); let sg = 0, sx = 0; antes.forEach(r => { const z = v(r); if (z) { sg += r[6] + r[7]; sx += z[6] + z[7]; } }); const e = sx > 30 ? sg / sx : 1;
    const fits = W.map(A => F.dcAjustar(antes.map(r => { const z = v(r); return { local: r[4], visita: r[5], golesLocal: z ? A * r[6] + (1 - A) * z[6] * e : r[6], golesVisita: z ? A * r[7] + (1 - A) * z[7] * e : r[7], ts: r[1] }; }), d - 1, F.DC_CFG));
    act.filter(r => Math.floor(r[1] / D) === d).forEach(r => { const pr = { att: 0.85, def: 1.15 }; R.push({ y: r[6] > r[7] ? 0 : r[6] < r[7] ? 2 : 1, p: fits.map(f => { const a = F.buscarEnMapa(f.eq, r[4]) || pr, b = F.buscarEnMapa(f.eq, r[5]) || pr, q = F.distribucion(f.c * a.att * b.def * f.gam, f.c * b.att * a.def, F.DC_CFG.rho, false); return [q.pL, q.pD, q.pV]; }) }); });
  }
}
W.forEach((A, k) => { const ll = R.map(r => -Math.log(r.p[k][r.y])), b = R.map((r, i) => -Math.log(r.p[0][r.y]) - ll[i]), m = b.reduce((s, x) => s + x, 0) / R.length, s = Math.sqrt(b.reduce((q, x) => q + (x - m) ** 2, 0) / (R.length - 1));
  console.log('goles ' + A, 'partidos ' + R.length, 'pérdida ' + (ll.reduce((q, x) => q + x, 0) / R.length).toFixed(4), 'aciertos ' + R.filter(r => r.p[k].indexOf(Math.max(...r.p[k])) === r.y).length, s ? 't ' + (m / s * Math.sqrt(R.length)).toFixed(2) : ''); });
