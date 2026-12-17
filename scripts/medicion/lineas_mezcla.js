'use strict';
/* ¿El 35 % del Modelo OVA mejora las líneas de «Lo más probable» en NFL, NHL y goles de fútbol? (17-dic-2026; NBA: handicap_nba.py)
   Uso: node scripts/medicion/lineas_mezcla.js <carpeta>   con datos-nfl.json y datos-nhl.json (rama datos-nhl-nfl), nhl-box.json (datos-nhl-box),
   espn-nfl.json (espn-pred-nfl.json de resultados-publicos) y futact.json (partidos_actual.json de resultados-futbol-actual).
   Arma cada jugada con el MISMO código del robot (jugadas.js → calcular, liga.js → lineasModelo, modelo-nhl/nfl.js, motor de futbol.html), prediciendo
   cada juego solo con lo anterior, y con el precio de cierre. REGLA FIJADA ANTES DE CORRER (la de NBA): el 35 % se queda solo si baja la pérdida log
   contra «solo mercado» en la mayoría de las temporadas Y en las dos mitades. Aparte: el mejor peso de una mitad, probado en la otra. */
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..'), J = require(path.join(R, 'scripts/jugadas.js')), LG = require(path.join(R, 'scripts/liga.js'));
const dir = process.argv[2], leer = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const W0 = J.W_MERC, imp = J.sinMargen;
const am = p => p >= 0.5 ? -100 * p / (1 - p) : 100 * (1 - p) / p;
const filas = [];                                        // {dep, g (grupo), t (temporada), o, m, r}
function tipo(dep, j) {
  const e = j.e;
  if (e.x === 'btts') return 'Ambos anotan';
  if (dep === 'futbol') return 'Más/Menos ' + e.l;
  return (e.x === 'tot' ? 'Más/Menos' : 'Hándicap') + (/alterna/.test(j.t) ? ' alterno' : ' de la casa');
}
function anotar(dep, t, p, ps, lm, dist, rho, gl, gv) {
  const res = gl > gv ? 'L' : gv > gl ? 'A' : 'D';
  J.calcular(dep, p, ps, lm, dist, rho).forEach(j => {
    if (j.g === 'res' || j.o == null || j.m == null) return;
    const r = J.calificarJugada(j.e, res, gl, gv); if (r === null) return;
    filas.push({ dep, g: tipo(dep, j), t, o: j.o, m: j.m, r });
  });
}
function us(dep) {
  const M = require(path.join(R, 'modelo-' + dep + '.js')), P = Object.assign({}, M.PDEF), C = leer('datos-' + dep + '.json'), G = [];
  Object.keys(C.temps).forEach(y => C.temps[y].juegos.forEach(g => { if (g.done && !g.skip && g.hs != null && g.as != null) G.push(Object.assign({ y }, g)); }));
  G.sort((a, b) => a.ts - b.ts);
  if (dep === 'nhl') ponerTiros(G, leer('nhl-box.json'));
  const E = {}; if (dep === 'nfl') leer('espn-nfl.json').forEach(x => { if (x.h != null) E[x.id] = x.h; });
  const ult = {}, cnt = {}; let sinE = 0;
  M.correr(G, P, (g, x) => {
    const dk = M.dayKey(g.ts), l = g.linea, uH = ult[g.h], uA = ult[g.a], nH = cnt[g.h] || 0, nA = cnt[g.a] || 0;
    ult[g.h] = dk; ult[g.a] = dk; cnt[g.h] = nH + 1; cnt[g.a] = nA + 1;
    if (!l || !l.ml || !l.ml[0] || !l.ml[1] || nH < 8 || nA < 8 || g.ty !== 2 || /live/i.test(l.prov || '')) return;
    if (dep === 'nfl' && (g.y === '2019' || l.tot < 33 || l.tot > 62)) return;          // NFL 2019 trae líneas en vivo
    if (dep === 'nhl' && !(l.tot >= 4.5 && l.tot <= 8.5)) return;
    let mo, e = null;
    if (dep === 'nhl') {
      const pr = M.predecir(x.S, P, g, { dH: uH, dA: uA });
      mo = { _lin: { tipo: 'nhl', over: L => { const r = M.pOver(pr.D, L); return r.p < 1 ? r.w / (1 - r.p) : null; }, cubre: S => { const r = M.pCoverM(pr.D, S); return r.p < 1 ? r.w / (1 - r.p) : null; } } };
    } else {
      const pr = M.predecir(x.S, P, g, { gH: uH === undefined ? undefined : dk - uH, gA: uA === undefined ? undefined : dk - uA });
      mo = { _lin: { tipo: 'normal', pm: pr.pm, sM: pr.sM, pt: pr.pt, sT: pr.sT, pML: M.pML, pCover: M.pCover } };
      if (E[g.id] != null) e = Math.min(0.997, Math.max(0.003, E[g.id])); else { sinE++; return; }
    }
    const q = imp(l.ml[0], l.ml[1]), ou = l.ou || [], so = l.spOdds || [];
    anotar(dep, g.y, { local: 'L', visita: 'V', lineas: { total: l.tot, toO: ou[0], toU: ou[1], spread: l.sp, spH: so[0], spA: so[1] } }, { ova: [q, 1 - q, 0], mercado: [q, 1 - q, 0] }, LG.lineasModelo(dep, mo, e), null, null, g.hs, g.as);
  });
  if (sinE) console.log(dep + ': ' + sinE + ' juegos fuera por no tener el pronóstico de ESPN');
}
/* tiros a puerta: la caja de la NHL trae sus propios números de juego, así que se cruza por día (±1) y siglas */
const SIGLA = { NJ: 'NJD', SJ: 'SJS', TB: 'TBL', LA: 'LAK', UTAH: 'UTA', WAS: 'WSH', MON: 'MTL', VEG: 'VGK', ARI: 'ARI' };
function ponerTiros(G, B) {
  const m = {}; B.g.forEach(x => { if (x.fin && x.hsog != null && x.asog != null) m[x.h + x.a + Math.round(x.ts / 432e5)] = x; });
  const sg = a => SIGLA[a] || a; let mal = 0;
  G.forEach(g => { const k = sg(g.abH) + sg(g.abA), n = Math.round(g.ts / 432e5), x = m[k + n] || m[k + (n - 1)] || m[k + (n + 1)]; if (!x) return; if (x.hs !== g.hs || x.as !== g.as) { mal++; return; } g.sh = x.hsog; g.sa = x.asog; });
  console.log('NHL: con tiros a puerta ' + G.filter(g => g.sh != null).length + ' de ' + G.length + ' (marcador distinto: ' + mal + ')');
}
function futbol() {
  const F = LG.motorFutbol(), X = leer('futact.json'), temps = [...new Set(X.map(x => x.t))].sort(), rho = F.DC_CFG.rho;
  const lgs = [...new Set(X.map(x => x.lg))], pr = F.DC_CFG.promo ? { att: 0.85, def: 1.15 } : { att: 1, def: 1 };
  lgs.forEach(lg => temps.forEach((t, i) => {
    if (i < 2) return;                                   // el robot usa 2 temporadas + la actual
    const L = X.filter(x => x.lg === lg && temps.slice(i - 2, i + 1).indexOf(x.t) >= 0).map(x => ({ local: x.h, visita: x.a, golesLocal: x.gh, golesVisita: x.ga, ts: x.d }));
    const act = X.filter(x => x.lg === lg && x.t === t && x.ou != null && x.mk);
    [...new Set(act.map(x => x.d))].sort((a, b) => a - b).forEach(d => {
      const fit = F.dcAjustar(L.filter(q => q.ts < d), Math.floor(d / 864e5), F.DC_CFG); if (!fit) return;
      act.filter(x => x.d === d).forEach(x => {
        const a = F.buscarEnMapa(fit.eq, x.h) || pr, b = F.buscarEnMapa(fit.eq, x.a) || pr, D = F.distribucion(fit.c * a.att * b.def * fit.gam, fit.c * b.att * a.def, rho, false);
        anotar('futbol', t, { local: x.h, visita: x.a, lineas: { total: 2.5, toO: am(x.ou), toU: am(1 - x.ou) } }, { mercado: [x.mk[0], x.mk[2], x.mk[1]], modelo: [D.pL, D.pV, D.pD] }, null, { o15: D.o15, o25: D.o25, o35: D.o35, btts: D.btts }, rho, x.gh, x.ga);
      });
    });
  }));
}
const ll = (p, r) => -Math.log(Math.min(1, Math.max(1e-4, r ? p : 1 - p))), mez = (f, w) => (1 - w) * f.m + w * f.o;
const dif = (fs, w) => { const d = fs.map(f => ll(mez(f, w), f.r) - ll(f.m, f.r)), n = d.length, m = d.reduce((a, b) => a + b, 0) / n, s = Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)); return { m: 1000 * m, z: s ? m / (s / Math.sqrt(n)) : 0 }; };
const mejor = fs => { let b = 0, v = 0; for (let w = 0.05; w <= 1.0001; w += 0.05) { const x = dif(fs, w).m; if (x < v) { v = x; b = +w.toFixed(2); } } return b; };
const ac = (fs, f) => fs.filter(x => (f(x) >= 0.5) === (x.r === 1)).length, sg = x => (x > 0 ? '+' : '') + x.toFixed(2);
us('nfl'); us('nhl'); futbol();
['nfl', 'nhl', 'futbol'].forEach(dep => {
  const D = filas.filter(f => f.dep === dep), T = [...new Set(D.map(f => f.t))].sort();
  console.log('\n== ' + dep.toUpperCase() + ' · temporadas ' + T.join(' '));
  [...new Set(D.map(f => f.g))].sort().forEach(g => {
    const G = D.filter(f => f.g === g), mid = T[Math.floor(T.length / 2)], A = G.filter(f => f.t < mid), B = G.filter(f => f.t >= mid);
    const peor = T.filter(t => dif(G.filter(f => f.t === t), 0.35).m > 0).length, d = dif(G, 0.35), a = dif(A, 0.35).m, b = dif(B, 0.35).m, wA = mejor(A), wB = mejor(B), p = f => G.reduce((s, x) => s + f(x), 0) / G.length;
    const pasa = peor < T.length / 2 && a < 0 && b < 0, dis = G.filter(f => (f.o >= .5) !== (f.m >= .5) && Math.abs(f.m - .5) > 1e-6);
    console.log(g.padEnd(21) + String(G.length).padStart(6) + ' | 35% OVA: ' + sg(d.m) + ' (z ' + sg(d.z) + '), peor en ' + peor + '/' + T.length + ', mitades ' + sg(a) + ' / ' + sg(b) + ' → ' + (pasa ? 'SE QUEDA' : 'no pasa') +
      ' | mejor peso ' + wA + ' y ' + wB + ', probado en la otra ' + sg(dif(B, wA).m) + ' / ' + sg(dif(A, wB).m) +
      '\n' + ''.padEnd(27) + ' | pega ' + (100 * p(x => x.r)).toFixed(1) + '%, decía mercado ' + (100 * p(x => x.m)).toFixed(1) + '% mezcla ' + (100 * p(x => mez(x, .35))).toFixed(1) + '% OVA ' + (100 * p(x => x.o)).toFixed(1) + '% | aciertos mercado ' + ac(G, x => x.m) + ' mezcla ' + ac(G, x => mez(x, .35)) + ' OVA ' + ac(G, x => x.o) + ' | distinto lado: OVA gana ' + ac(dis, x => x.o) + ' de ' + dis.length);
  });
});
