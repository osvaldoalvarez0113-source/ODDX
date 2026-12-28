'use strict';
/* EL DESGLOSE DE NBA (28-dic-2026, pedido de Osvaldo: «ellos desglosan todo parte por parte para darte una conclusión»).
   Lee de ESPN el resumen de cada juego jugado y saca, para los 30 equipos, lo que hace y lo que le hacen en cada parte del juego, con su puesto en la liga.
   No calcula ningún %: explica el partido. Lo pinta desglose.js en Equipos.
   Uso: node scripts/desglose.js <carpeta>  → desglose-nba-juegos.json (crudo, solo lo lee el robot) y desglose-nba.json (chico, lo lee la app)
   La final de la Copa no cuenta: la NBA no la mete en el récord. */
const fs = require('fs'), path = require('path'), D = 864e5, SITIO = 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/';
const num = v => { const n = parseFloat(v); return isFinite(n) ? n : null; }, par = v => String(v || '').split('-').map(Number);
/* resumen de ESPN → {t, l: [local, visita]} con {id, ab, p, q: [cuartos], s: números, j: jugadores}; null si no cuenta */
function saca(s) {
  const h = s && s.header, c = h && h.competitions && h.competitions[0]; if (!c || !h.season || h.season.type !== 2 || !/^STATUS_FINAL/.test(((c.status || {}).type || {}).name || '')) return null;
  if (/championship/i.test(h.gameNote || (s.gameInfo && s.gameInfo.note) || '')) return null;
  const l = ['home', 'away'].map(k => c.competitors.find(x => x.homeAway === k)).map(x => {
    const id = String(x.team.id), b = ((s.boxscore || {}).teams || []).find(y => String(y.team.id) === id), v = {}; ((b || {}).statistics || []).forEach(y => { v[y.name] = y.displayValue; });
    const fg = par(v['fieldGoalsMade-fieldGoalsAttempted']), t3 = par(v['threePointFieldGoalsMade-threePointFieldGoalsAttempted']), tl = par(v['freeThrowsMade-freeThrowsAttempted']), pj = ((s.boxscore || {}).players || []).find(y => String(y.team.id) === id), j = [];
    (((pj || {}).statistics || [])[0] || { athletes: [] }).athletes.forEach((a, _, z) => { const n = pj.statistics[0].names, g = k => num(a.stats[n.indexOf(k)]); if (a.didNotPlay || !(a.stats || []).length || !(g('MIN') > 0)) return; j.push([a.athlete.id, a.athlete.displayName, g('MIN'), g('PTS'), g('REB'), g('AST')]); });
    return { id, ab: x.team.abbreviation, p: num(x.score), q: (x.linescores || []).map(y => num(y.displayValue)), s: [fg[0], fg[1], t3[0], t3[1], tl[0], tl[1], num(v.offensiveRebounds), num(v.totalRebounds), num(v.totalTurnovers), num(v.turnoverPoints), num(v.pointsInPaint), num(v.fastBreakPoints), num(v.assists)], j };
  });
  return l.every(x => x.p > 0 && x.q.length >= 4 && x.s.every(v => typeof v === 'number' && isFinite(v))) ? { t: Date.parse(c.date), l } : null;
}
const med = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0, r1 = v => Math.round(v * 10) / 10;
/* [clave, función(lista de juegos del equipo) → valor, 1 si más es mejor, −1 si menos es mejor] */
const M = [
  ['of', r => med(r.map(x => x.a.p)), 1], ['de', r => med(r.map(x => x.b.p)), -1], ['ri', r => med(r.map(x => (x.a.s[1] + .44 * x.a.s[5] - x.a.s[6] + x.a.s[8] + x.b.s[1] + .44 * x.b.s[5] - x.b.s[6] + x.b.s[8]) / 2)), 1],
  ['t3', r => med(r.map(x => x.a.s[2])), 1], ['p3', r => 100 * med(r.map(x => x.a.s[2])) / med(r.map(x => x.a.s[3])), 1], ['c3', r => med(r.map(x => x.b.s[2])), -1], ['cp3', r => 100 * med(r.map(x => x.b.s[2])) / med(r.map(x => x.b.s[3])), -1], ['n3', r => med(r.map(x => x.a.s[2] - x.b.s[2])), 1],
  ['pi', r => med(r.map(x => x.a.s[10])), 1], ['cpi', r => med(r.map(x => x.b.s[10])), -1], ['npi', r => med(r.map(x => x.a.s[10] - x.b.s[10])), 1],
  ['pe', r => med(r.map(x => x.a.s[8])), -1], ['fo', r => med(r.map(x => x.b.s[8])), 1], ['ppe', r => med(r.map(x => x.b.s[9])), 1], ['npe', r => med(r.map(x => x.b.s[8] - x.a.s[8])), 1],
  ['ro', r => med(r.map(x => x.a.s[6])), 1], ['rt', r => 100 * med(r.map(x => x.a.s[7])) / med(r.map(x => x.a.s[7] + x.b.s[7])), 1],
  ['tl', r => med(r.map(x => x.a.s[5])), 1], ['ptl', r => 100 * med(r.map(x => x.a.s[4])) / med(r.map(x => x.a.s[5])), 1],
  ['m1', r => med(r.map(x => x.a.q[0] + x.a.q[1])), 1], ['c1', r => med(r.map(x => x.b.q[0] + x.b.q[1])), -1], ['n1', r => med(r.map(x => x.a.q[0] + x.a.q[1] - x.b.q[0] - x.b.q[1])), 1],
  ['q3', r => med(r.map(x => x.a.q[2] - x.b.q[2])), 1], ['q4', r => med(r.map(x => x.a.q[3] - x.b.q[3])), 1],
  ['nc', r => med(r.filter(x => x.casa).map(x => x.a.p - x.b.p)), 1], ['nf', r => med(r.filter(x => !x.casa).map(x => x.a.p - x.b.p)), 1]];
/* crudo {id: {t, l}} → {ab: {n, m: {clave: [valor, puesto]}, …}} + la separación normal de la liga en cada clave */
function arma(C, ahora) {
  const E = {}, abs = {}; Object.keys(C).map(k => C[k]).filter(Boolean).sort((a, b) => a.t - b.t).forEach(g => g.l.forEach((a, i) => { (E[a.ab] = E[a.ab] || []).push({ a, b: g.l[1 - i], casa: !i, t: g.t }); }));
  const T = Object.keys(E).filter(k => E[k].length >= 5), V = {}, sd = {}, me = {}, o = {}, pct = {}; T.forEach(k => { pct[k] = E[k].filter(x => x.a.p > x.b.p).length / E[k].length; });
  M.forEach(([k, f, s]) => { V[k] = {}; T.forEach(t => { V[k][t] = f(E[t]); }); const l = T.map(t => V[k][t]), m = med(l); me[k] = r1(m); sd[k] = Math.round(100 * Math.sqrt(med(l.map(v => (v - m) * (v - m))))) / 100; });
  const rec = l => { const w = l.filter(x => x.a.p > x.b.p).length; return [w, l.length - w]; }, mit = x => x.a.q[0] + x.a.q[1] - x.b.q[0] - x.b.q[1];
  T.forEach(t => {
    const r = E[t], m = {}, J = {}; M.forEach(([k, , s]) => { m[k] = [r1(V[k][t]), 1 + T.filter(y => s * V[k][y] > s * V[k][t] + 1e-9).length]; });
    r.forEach(x => x.a.j.forEach(p => { const z = J[p[0]] = J[p[0]] || { n: p[1], g: [], u: 0 }; z.g.push(p); z.u = x.t; }));
    const ul = r[r.length - 1].t, j = Object.keys(J).map(k => J[k]).filter(z => z.g.length >= Math.max(3, r.length * .3)).map(z => ({ n: z.n, p: r1(med(z.g.map(p => p[3]))), r: r1(med(z.g.map(p => p[4]))), a: r1(med(z.g.map(p => p[5]))), u: r1(med(z.g.slice(-5).map(p => p[3]))), g: z.g.length, f: r.filter(x => x.t > z.u).length })).sort((a, b) => b.p - a.p).slice(0, 5);
    o[t] = { n: r.length, r: rec(r), m, bu: rec(r.filter(x => pct[x.b.ab] >= .55)), ce: rec(r.filter(x => Math.abs(x.a.p - x.b.p) <= 5)), ad: [r.filter(x => mit(x) > 0).length, r.filter(x => mit(x) > 0 && x.a.p > x.b.p).length], at: [r.filter(x => mit(x) < 0).length, r.filter(x => mit(x) < 0 && x.a.p > x.b.p).length], j, ul };
  });
  return { v: 1, generado: new Date(ahora).toISOString(), juegos: Object.keys(C).filter(k => C[k]).length, de: T.length, me, sd, e: o };
}
async function pide(u) { for (let i = 0; i < 3; i++) { try { const r = await fetch(u, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(25000) }); if (r.ok) return await r.json(); if (r.status === 404) return {}; } catch (e) { } await new Promise(z => setTimeout(z, 700 * (i + 1))); } return null; }
async function enFila(l, n, f) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < l.length) await f(l[i++]); })); }
const ymd = t => new Date(t).toISOString().slice(0, 10).replace(/-/g, '');
async function corre(dir, ahora) {
  const x = new Date(ahora), mes = x.getUTCMonth(), temp = x.getUTCFullYear() - (mes < 7 ? 1 : 0), f = path.join(dir, 'desglose-nba-juegos.json'); if (mes > 3 && mes < 9) { console.log('desglose: fuera de temporada regular'); return null; }
  let J = null; try { J = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { } if (!J || J.v !== 1 || J.temp !== temp) J = { v: 1, temp, listo: 0, c: {} };
  const dias = [], copa = {}, falta = []; let mal = 0, vistos = 0; for (let t = J.listo ? ahora - 5 * D : Date.UTC(temp, 9, 15); t <= ahora; t += D) dias.push(ymd(t));
  await enFila(dias, 10, async d => { const j = await pide(SITIO + 'scoreboard?dates=' + d); if (!j) { mal++; return; } vistos++; (j.events || []).forEach(e => { const c = e.competitions[0]; if ((e.season || {}).type !== 2 || !e.status.type.completed) return; if ((c.notes || []).some(n => /championship/i.test(n.headline || ''))) copa[e.id] = 1; else if (!J.c[e.id]) falta.push(e.id); }); });
  if (!vistos) throw new Error('ESPN no contestó ningún día'); let nv = 0; await enFila(falta, 8, async id => { const s = await pide(SITIO + 'summary?event=' + id), g = s && saca(s); if (g) { J.c[id] = g; nv++; } else mal += s ? 0 : 1; });
  if (!mal) J.listo = 1; Object.keys(copa).forEach(k => delete J.c[k]); fs.writeFileSync(f, JSON.stringify(J)); const o = arma(J.c, ahora); fs.writeFileSync(path.join(dir, 'desglose-nba.json'), JSON.stringify(o)); console.log('desglose: ' + o.juegos + ' juegos, ' + o.de + ' equipos, ' + nv + ' nuevos' + (mal ? ', ' + mal + ' pedidos fallidos' : '')); return o;
}
if (require.main === module) corre(process.argv[2] || '.', Date.now()).catch(e => { console.log('FALLÓ ' + e.message); process.exit(1); });
module.exports = { saca, arma, corre, M };
