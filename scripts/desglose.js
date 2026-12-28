'use strict';
/* EL DESGLOSE (28-dic-2026, pedido de Osvaldo: «ellos desglosan todo parte por parte para darte una conclusión»). NBA, NHL, NFL y las 5 ligas de fútbol.
   Lee de ESPN el resumen de cada juego jugado y saca, para cada equipo de la liga, lo que hace y lo que le hacen en cada parte del juego, con su puesto.
   No calcula ningún %: explica el partido. Lo pinta desglose.js en Equipos y lo leen los dos agentes (scripts/agente.js).
   Uso: node scripts/desglose.js <carpeta> [nba nhl nfl futbol]  → desglose-<dep>-juegos.json (crudo, solo lo lee el robot) y desglose-<dep>.json (chico, lo lee la app)
   La final de la Copa de la NBA no cuenta: la NBA no la mete en el récord. En NHL los goles son sin la tanda de penales; en NFL y NHL el tiempo extra sí cuenta. */
const fs = require('fs'), path = require('path'), D = 864e5, SITIO = 'https://site.api.espn.com/apis/site/v2/sports/';
const num = v => { const n = parseFloat(v); return isFinite(n) ? n : null; }, par = v => String(v || '').split(/[-\/]/).map(Number), suma = l => l.reduce((a, b) => a + b, 0);
const med = l => l.length ? suma(l) / l.length : 0, r1 = v => Math.round(v * 10) / 10, pc = (a, b) => b > 0 ? 100 * a / b : 0;
const S = i => r => med(r.map(x => x.a.s[i])), O = i => r => med(r.map(x => x.b.s[i])), N = (i, j) => r => med(r.map(x => x.a.s[i] - x.b.s[j == null ? i : j])), TA = l => r => suma(r.map(x => x.a.s[l])), TB = l => r => suma(r.map(x => x.b.s[l]));
const Q = f => r => med(r.map(x => f(x.a.q) - f(x.b.q))), mitad = q => q[0] + q[1];
const f1 = v => r1(v).toFixed(1).replace(/\.0$/, ''), dic = (v, u) => Math.abs(u - v) < .06 * Math.max(v, 1) ? 'igual en sus últimos 5' : f1(u) + ' en sus últimos 5';
/* jugadores por promedio: [id, nombre, valor] → los 3 que más */
const porJuego = (J, r, uni) => Object.keys(J).map(k => J[k]).filter(z => z.g.length >= Math.max(3, r.length * .3)).map(z => { const v = med(z.g.map(p => p[2])), u = med(z.g.slice(-5).map(p => p[2])); return { n: z.n, o: v, b: f1(v), s: (uni ? uni + ' · ' : '') + dic(v, u), f: r.filter(x => x.t > z.u).length }; }).sort((a, b) => b.o - a.o).slice(0, 3);
const atl = (s, id) => ((((s.boxscore || {}).players || []).find(y => String(y.team.id) === id) || {}).statistics || []);
/* cada deporte: dónde, cuándo, qué números salen de un juego (s) y qué se compara (M: clave, cuenta, 1 si más es mejor o −1) */
const DEP = {
  nba: { ligas: ['basketball/nba'], ini: [9, 15], meses: [9, 10, 11, 0, 1, 2, 3], min: 5, per: 4, corto: 5, tipo: 2,
    s: v => { const fg = par(v['fieldGoalsMade-fieldGoalsAttempted']), t3 = par(v['threePointFieldGoalsMade-threePointFieldGoalsAttempted']), tl = par(v['freeThrowsMade-freeThrowsAttempted']); return [fg[0], fg[1], t3[0], t3[1], tl[0], tl[1], num(v.offensiveRebounds), num(v.totalRebounds), num(v.totalTurnovers), num(v.turnoverPoints), num(v.pointsInPaint), num(v.fastBreakPoints), num(v.assists)]; },
    j: l => { const o = []; (l[0] ? l[0].athletes : []).forEach(a => { const g = k => num((a.stats || [])[l[0].names.indexOf(k)]); if (!a.didNotPlay && g('MIN') > 0) o.push([a.athlete.id, a.athlete.displayName, g('PTS')]); }); return o; }, quien: (J, r) => porJuego(J, r, ''),
    M: [['t3', S(2), 1], ['p3', r => pc(TA(2)(r), TA(3)(r)), 1], ['cp3', r => pc(TB(2)(r), TB(3)(r)), -1], ['n3', N(2), 1], ['pi', S(10), 1], ['cpi', O(10), -1], ['npi', N(10), 1], ['pe', S(8), -1], ['fo', O(8), 1], ['ppe', O(9), 1], ['npe', r => -N(8)(r), 1], ['ro', S(6), 1], ['rt', r => pc(TA(7)(r), TA(7)(r) + TB(7)(r)), 1], ['n1', Q(mitad), 1], ['q4', Q(q => q[3]), 1]] },
  nhl: { ligas: ['hockey/nhl'], ini: [9, 1], meses: [9, 10, 11, 0, 1, 2, 3], min: 5, per: 3, corto: 1, tipo: 2, desc: q => q[0],
    s: v => [num(v.shotsTotal), num(v.powerPlayGoals), num(v.powerPlayOpportunities), num(v.faceoffsWon), num(v.giveaways), num(v.takeaways), num(v.penaltyMinutes)], goles: q => suma(q.slice(0, 4)),
    j: l => { const o = []; l.forEach(g => { if (!/^(forwards|defenses|skaters)$/.test(g.name)) return; const n = g.names || g.keys; (g.athletes || []).forEach(a => { const v = k => num((a.stats || [])[n.indexOf(k)]) || 0; if (parseFloat(String((a.stats || [])[n.indexOf('timeOnIce')]).replace(':', '.')) > 0 && !o.some(p => p[0] === a.athlete.id)) o.push([a.athlete.id, a.athlete.displayName, v('goals') + v('assists')]); }); }); return o; },
    quien: (J, r) => porJuego(J, r, 'puntos'),
    M: [['ti', S(0), 1], ['cti', O(0), -1], ['nti', N(0), 1], ['ef', r => pc(suma(r.map(x => x.a.p)), TA(0)(r)), 1], ['sv', r => 100 - pc(suma(r.map(x => x.b.p)), TB(0)(r)), 1], ['pp', r => pc(TA(1)(r), TA(2)(r)), 1], ['pk', r => 100 - pc(TB(1)(r), TB(2)(r)), 1], ['npp', r => pc(TA(1)(r), TA(2)(r)) - pc(TB(1)(r), TB(2)(r)), 1], ['fa', r => pc(TA(3)(r), TA(3)(r) + TB(3)(r)), 1], ['pe', S(4), -1], ['q1', Q(q => q[0]), 1], ['q4', Q(q => q[2]), 1]] },
  nfl: { ligas: ['football/nfl'], ini: [8, 1], meses: [8, 9, 10, 11, 0, 1], min: 4, per: 4, corto: 7, tipo: 2,
    s: v => { const t = par(v.thirdDownEff), z = par(v.redZoneAttempts), k = par(v.sacksYardsLost), p = String(v.possessionTime || '').split(':').map(Number); return [num(v.totalYards), num(v.netPassingYards), num(v.rushingYards), t[0], t[1], z[0], z[1], num(v.turnovers), k[0], p[0] + (p[1] || 0) / 60]; },
    j: l => { const o = []; [['passing', 'passingYards', 'por aire'], ['rushing', 'rushingYards', 'corriendo'], ['receiving', 'receivingYards', 'recibiendo']].forEach(([g, k, t]) => { const x = l.find(y => y.name === g); ((x || {}).athletes || []).forEach(a => { const v = num((a.stats || [])[(x.names || x.keys).indexOf(k)]); if (v != null) o.push([a.athlete.id + g[0], a.athlete.displayName, v, t]); }); }); return o; },
    quien: (J, r) => ['por aire', 'corriendo', 'recibiendo'].map(t => { const K = {}; Object.keys(J).forEach(k => { if (J[k].g[0][3] === t) K[k] = J[k]; }); return porJuego(K, r, 'yardas ' + t)[0]; }).filter(Boolean),
    M: [['pa', S(1), 1], ['cpa', O(1), -1], ['npa', N(1), 1], ['ru', S(2), 1], ['cru', O(2), -1], ['nru', N(2), 1], ['t3', r => pc(TA(3)(r), TA(4)(r)), 1], ['ct3', r => pc(TB(3)(r), TB(4)(r)), -1], ['n3', r => pc(TA(3)(r), TA(4)(r)) - pc(TB(3)(r), TB(4)(r)), 1], ['rz', r => pc(TA(5)(r), TA(6)(r)), 1], ['crz', r => pc(TB(5)(r), TB(6)(r)), -1], ['nrz', r => pc(TA(5)(r), TA(6)(r)) - pc(TB(5)(r), TB(6)(r)), 1], ['pe', S(7), -1], ['fo', O(7), 1], ['npe', r => -N(7)(r), 1], ['sk', S(8), -1], ['csk', O(8), 1], ['nsk', r => -N(8)(r), 1], ['n1', Q(mitad), 1], ['q4', Q(q => q[3]), 1]] },
  futbol: { ligas: ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1'].map(l => 'soccer/' + l), ini: [7, 1], meses: [7, 8, 9, 10, 11, 0, 1, 2, 3, 4], min: 5, per: 2, corto: 1, fut: 1, desc: q => q[0],
    s: v => [num(v.totalShots), num(v.shotsOnTarget), num(v.wonCorners), num(v.possessionPct)],
    j: (l, s, id) => { const x = (s.rosters || []).find(y => String(y.team.id) === id), o = []; ((x || {}).roster || []).forEach(a => { const v = k => ((a.stats || []).find(z => z.name === k) || {}).value || 0; if (v('appearances') > 0) o.push([a.athlete.id, a.athlete.displayName, v('totalGoals'), v('goalAssists')]); }); return o; },
    quien: (J, r) => Object.keys(J).map(k => J[k]).map(z => { const g = suma(z.g.map(p => p[2])), a = suma(z.g.map(p => p[3])), u = suma(z.g.slice(-5).map(p => p[2])); return { n: z.n, o: g + a / 10, b: String(g), s: (g === 1 ? 'gol' : 'goles') + (a ? ' y ' + a + (a > 1 ? ' asistencias' : ' asistencia') : '') + ' · ' + u + ' en sus últimos 5', f: r.filter(x => x.t > z.u).length }; }).filter(z => z.o >= 1).sort((a, b) => b.o - a.o).slice(0, 3),
    M: [['ti', S(0), 1], ['cti', O(0), -1], ['tp', S(1), 1], ['ctp', O(1), -1], ['ntp', N(1), 1], ['ef', r => pc(suma(r.map(x => x.a.p)), TA(1)(r)), 1], ['cef', r => pc(suma(r.map(x => x.b.p)), TB(1)(r)), -1], ['nef', r => pc(suma(r.map(x => x.a.p)), TA(1)(r)) - pc(suma(r.map(x => x.b.p)), TB(1)(r)), 1], ['po', S(3), 1], ['co', S(2), 1], ['cco', O(2), -1], ['nco', N(2), 1], ['q1', Q(q => q[0]), 1], ['q4', Q(q => q[1]), 1], ['ce0', r => pc(r.filter(x => !x.b.p).length, r.length), 1], ['sg', r => pc(r.filter(x => !x.a.p).length, r.length), -1]] }
};
const COM = [['of', r => med(r.map(x => x.a.p)), 1], ['de', r => med(r.map(x => x.b.p)), -1], ['nc', r => med(r.filter(x => x.casa).map(x => x.a.p - x.b.p)), 1], ['nf', r => med(r.filter(x => !x.casa).map(x => x.a.p - x.b.p)), 1]];
/* resumen de ESPN → {t, l: [local, visita]} con {id, ab, p, w: ganó 1 / empató .5 / perdió 0, q, s, j}; null si no cuenta */
function saca(s, dep) {
  const F = DEP[dep || 'nba'], h = s && s.header, c = h && h.competitions && h.competitions[0]; if (!c || !h.season || (F.tipo && h.season.type !== F.tipo) || !/^STATUS_(FINAL|FULL_TIME)/.test(((c.status || {}).type || {}).name || '')) return null;
  if (/championship/i.test(h.gameNote || '') && dep !== 'nfl') return null;
  const l = ['home', 'away'].map(k => c.competitors.find(x => x.homeAway === k)).map(x => {
    const id = String(x.team.id), b = ((s.boxscore || {}).teams || []).find(y => String(y.team.id) === id), v = {}; ((b || {}).statistics || []).forEach(y => { if (!(y.name in v)) v[y.name] = y.displayValue; });
    const q = (x.linescores || []).map(y => num(y.displayValue) || 0); return { id, ab: x.team.abbreviation, m: num(x.score), p: F.goles ? F.goles(q) : num(x.score), q, s: F.s(v), j: F.j(atl(s, id), s, id) };
  });
  if (!l.every(x => x.p != null && x.q.length >= F.per && x.s.every(v => typeof v === 'number' && isFinite(v)))) return null;
  l.forEach((x, i) => { const o = l[1 - i].m; x.w = x.m > o ? 1 : x.m < o ? 0 : .5; }); l.forEach(x => { delete x.m; }); return { t: Date.parse(c.date), l };
}
/* crudo {id: {t, l}} → {e: {ab: {n, m: {clave: [valor, puesto]}, …}}, me y sd: lo normal en la liga y cuánto se separan} */
function arma(C, dep) {
  const F = DEP[dep], M = COM.concat(F.M), E = {}, V = {}, sd = {}, me = {}, o = {}, pct = {}, desc = F.desc || mitad; Object.keys(C).map(k => C[k]).filter(Boolean).sort((a, b) => a.t - b.t).forEach(g => g.l.forEach((a, i) => { (E[a.ab] = E[a.ab] || []).push({ a, b: g.l[1 - i], casa: !i, t: g.t }); }));
  const T = Object.keys(E).filter(k => E[k].length >= F.min); T.forEach(k => { pct[k] = med(E[k].map(x => F.fut ? (x.a.w === 1 ? 1 : x.a.w ? 1 / 3 : 0) : x.a.w)); });
  M.forEach(([k, f]) => { V[k] = {}; T.forEach(t => { V[k][t] = f(E[t]); }); const l = T.map(t => V[k][t]), m = med(l); me[k] = Math.round(100 * m) / 100; sd[k] = Math.round(1000 * Math.sqrt(med(l.map(v => (v - m) * (v - m))))) / 1000; });
  const rec = l => { const w = l.filter(x => x.a.w === 1).length, e = l.filter(x => x.a.w === .5).length; return F.fut ? [w, e, l.length - w - e] : e ? [w, l.length - w - e, e] : [w, l.length - w]; }, mit = x => desc(x.a.q) - desc(x.b.q), dec = F.per < 4 ? 100 : 10;
  T.forEach(t => {
    const r = E[t], m = {}, J = {}; M.forEach(([k, , s]) => { m[k] = [Math.round(V[k][t] * dec) / dec, 1 + T.filter(y => s * V[k][y] > s * V[k][t] + 1e-9).length]; });
    r.forEach(x => x.a.j.forEach(p => { const z = J[p[0]] = J[p[0]] || { n: p[1], g: [], u: 0 }; z.g.push(p); z.u = x.t; }));
    o[t] = { n: r.length, r: rec(r), m, bu: rec(r.filter(x => pct[x.b.ab] >= .55)), ce: rec(r.filter(x => Math.abs(x.a.p - x.b.p) <= F.corto)), ad: [r.filter(x => mit(x) > 0).length, r.filter(x => mit(x) > 0 && x.a.w === 1).length], j: F.quien(J, r).map(z => { const y = { n: z.n, b: z.b, s: z.s }; if (z.f) y.f = z.f; return y; }) };
  });
  return { juegos: Object.keys(C).filter(k => C[k]).length, de: T.length, me, sd, e: o };
}
async function pide(u) { for (let i = 0; i < 3; i++) { try { const r = await fetch(u, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(25000) }); if (r.ok) return await r.json(); if (r.status === 404) return {}; } catch (e) { } await new Promise(z => setTimeout(z, 700 * (i + 1))); } return null; }
async function enFila(l, n, f) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < l.length) await f(l[i++]); })); }
const ymd = t => new Date(t).toISOString().slice(0, 10).replace(/-/g, '');
const vale = dep => DEP[dep] && dep;
async function corre(dep, dir, ahora) {
  const F = DEP[dep], x = new Date(ahora), mes = x.getUTCMonth(), temp = x.getUTCFullYear() - (mes < 7 ? 1 : 0), f = path.join(dir, 'desglose-' + dep + '-juegos.json'); if (F.meses.indexOf(mes) < 0) { console.log(dep + ': fuera de temporada'); return null; }
  let J = null; try { J = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { } if (!J || J.v !== 2 || J.temp !== temp) J = { v: 2, temp, c: {}, listo: {}, no: {} };
  const sal = { v: 2, generado: new Date(ahora).toISOString(), ligas: {} }; let nv = 0, bien = 0, malT = 0;
  for (const L of F.ligas) {
    const C = J.c[L] = J.c[L] || {}, no = J.no[L] = J.no[L] || {}, dias = [], falta = {}; let mal = 0, vistos = 0; for (let t = J.listo[L] ? ahora - 5 * D : Date.UTC(temp, F.ini[0], F.ini[1]); t <= ahora + D / 4; t += D) dias.push(ymd(t));
    await enFila(dias, 10, async d => { const j = await pide(SITIO + L + '/scoreboard?limit=300&dates=' + d); if (!j) { mal++; return; } vistos++; (j.events || []).forEach(e => { const c = e.competitions[0]; if ((F.tipo && (e.season || {}).type !== F.tipo) || !e.status.type.completed) return; if (dep === 'nba' && (c.notes || []).some(n => /championship/i.test(n.headline || ''))) no[e.id] = 9; else if (!C[e.id] && (no[e.id] || 0) < 5) falta[e.id] = 1; }); });
    if (!vistos) { malT++; continue; }
    await enFila(Object.keys(falta), 8, async id => { const s = await pide(SITIO + L + '/summary?event=' + id); if (!s) { mal++; return; } const g = saca(s, dep); if (g) { C[id] = g; nv++; } else no[id] = (no[id] || 0) + 1; });
    if (!mal) J.listo[L] = 1; malT += mal; bien++; const o = arma(C, dep); if (o.de >= 10) sal.ligas[L.split('/')[1]] = o;
  }
  if (!bien) throw new Error(dep + ': ESPN no contestó ningún día'); fs.writeFileSync(f, JSON.stringify(J)); fs.writeFileSync(path.join(dir, 'desglose-' + dep + '.json'), JSON.stringify(sal));
  console.log(dep + ': ' + Object.keys(sal.ligas).map(l => l + ' ' + sal.ligas[l].juegos + ' juegos y ' + sal.ligas[l].de + ' equipos').join(', ') + '; ' + nv + ' nuevos' + (malT ? ', ' + malT + ' pedidos fallidos' : '')); return sal;
}
if (require.main === module) (async () => { const l = process.argv.slice(3).filter(vale); let mal = 0; for (const d of l.length ? l : Object.keys(DEP)) try { await corre(d, process.argv[2] || '.', Date.now()); } catch (e) { mal++; console.log('FALLÓ ' + e.message); } if (mal) process.exit(1); })();
module.exports = { saca, arma, corre, DEP };
