'use strict';
/* EL PELIGRO DE NBA Y NFL (24-dic-2026): lo que debió anotar cada equipo en cada juego según sus tiros o sus yardas. Hermano de scripts/peligro.js (fútbol); la NHL no lo necesita:
   la app ya tiene los tiros a puerta de cada juego (hist-nhl.json) y lo calcula ella (lectorus.js → peligroUS).
   NBA: canastas de 2 metidas + triples TIRADOS × % de la liga × 3 + libres TIRADOS × % de la liga (quita la suerte del triple y del libre).
   NFL: recta de yardas y primeros intentos, ajustada con 2020-2022 (quita entregas, zona roja y devoluciones). En los dos se escala para que en total sume lo que de verdad anotó la liga.
   Medido: docs/MEDICION-PELIGRO-2026-12.md (scripts/medicion/peligro/us.py).
   Uso: node scripts/peligro_us.js <carpeta>  → <carpeta>/us-nba.json y us-nfl.json
   {v, hecho, generado, temp, listo, c: {id: crudo}, p: {id de ESPN: [ts, idLocal, idVisita, ptsLocal, ptsVisita, debióLocal, debióVisita, e1L, e1V, e2L, e2V]}}
   e1/e2: NBA = triples metidos y tirados; NFL = yardas y entregas */
const fs = require('fs'), path = require('path'), D = 864e5, SITIO = 'https://site.api.espn.com/apis/site/v2/sports/', CORE = 'https://sports.core.api.espn.com/v2/sports/';
const RECTA = [-5.50, 0.0552, 0.452];
const DEP = { nba: { s: 'basketball/nba', c: 'basketball/leagues/nba', mes: 9, meses: [9, 10, 11, 0, 1, 2, 3, 4, 5], k: ['fieldGoalsMade', 'threePointFieldGoalsMade', 'threePointFieldGoalsAttempted', 'freeThrowsAttempted', 'freeThrowsMade'] },
  nfl: { s: 'football/nfl', c: 'football/leagues/nfl', mes: 8, meses: [8, 9, 10, 11, 0, 1], k: ['totalYards', 'firstDowns', 'totalGiveaways'] } };
const temporada = (d, t) => { const x = new Date(t); return x.getUTCFullYear() - (x.getUTCMonth() < 7 ? 1 : 0); };
const ymd = t => new Date(t).toISOString().slice(0, 10).replace(/-/g, '');
async function pide(u) { for (let i = 0; i < 3; i++) { try { const r = await fetch(u, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(25000) }); if (r.ok) return await r.json(); if (r.status === 404) return {}; } catch (e) { } await new Promise(z => setTimeout(z, 700 * (i + 1))); } return null; }
async function enFila(l, n, f) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < l.length) await f(l[i++]); })); }
/* juegos terminados que cuentan (ni pretemporada ni All-Star) */
function terminados(j) {
  const o = []; ((j && j.events) || []).forEach(e => { const c = (e.competitions || [])[0], s = ((e.status || {}).type) || {}, ty = +((e.season || {}).type) || 2; if (!c || s.completed !== true || ty === 1 || !/^STATUS_FINAL/.test(s.name || '') || /all.?star|rising stars|celebrity|pro bowl/i.test(e.name || '')) return;
    const q = k => (c.competitors || []).find(z => z.homeAway === k), h = q('home'), a = q('away'), n = z => parseFloat(z.score); if (h && a && h.team && a.team && isFinite(n(h)) && isFinite(n(a)) && n(h) + n(a) > 0) o.push([String(e.id), Date.parse(e.date), String(h.team.id), String(a.team.id), n(h), n(a)]); }); return o;
}
/* un nombre puede salir en varias categorías (en la NFL una de ellas en 0): manda el primero que no sea 0 */
function numeros(j, ks) { const o = {}; (((j || {}).splits || {}).categories || []).forEach(k => (k.stats || []).forEach(s => { if (typeof s.value === 'number' && !o[s.name]) o[s.name] = s.value; })); const l = ks.map(k => o[k]); return l[0] > 0 && l.every(v => typeof v === 'number') ? l : null; }
/* crudo {id: [ts, h, a, ph, pa, [local], [visita]]} → p */
function arma(dep, c) {
  const l = Object.keys(c).filter(k => c[k][5] && c[k][6]), s = i => l.reduce((t, k) => t + c[k][5][i] + c[k][6][i], 0), p = {}; let f;
  if (dep === 'nba') { const L3 = s(1) / s(2), LF = s(4) / s(3); f = z => 2 * (z[0] - z[1]) + 3 * z[2] * L3 + z[3] * LF; } else f = z => RECTA[0] + RECTA[1] * z[0] + RECTA[2] * z[1];
  let g = 0, x = 0; l.forEach(k => { g += c[k][3] + c[k][4]; x += f(c[k][5]) + f(c[k][6]); }); const e = x > 0 ? g / x : 1, r = v => Math.round(v * 10) / 10, i1 = dep === 'nba' ? 1 : 0, i2 = 2;
  l.forEach(k => { const z = c[k]; p[k] = z.slice(0, 5).concat([r(f(z[5]) * e), r(f(z[6]) * e), z[5][i1], z[6][i1], z[5][i2], z[6][i2]]); }); return p;
}
async function corre(dep, dir, ahora) {
  const S = DEP[dep], f = path.join(dir, 'us-' + dep + '.json'), temp = temporada(dep, ahora); let J = null; if (S.meses.indexOf(new Date(ahora).getUTCMonth()) < 0) { console.log(dep + ': fuera de temporada'); return null; }
  try { J = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { } if (!J || J.v !== 1 || J.temp !== temp) J = { v: 1, temp, listo: 0, c: {} };
  const dias = []; let vistos = 0, mal = 0; for (let t = J.listo ? ahora - 5 * D : Date.UTC(temp, S.mes, 1); t <= ahora + D / 2; t += D) dias.push(ymd(t));
  await enFila(dias, 10, async d => { const j = await pide(SITIO + S.s + '/scoreboard?limit=300&dates=' + d); if (!j) { mal++; return; } vistos++; terminados(j).forEach(r => { const v = J.c[r[0]]; J.c[r[0]] = r.slice(1).concat(v ? [v[5], v[6]] : [null, null]); }); });
  if (!vistos) throw new Error(dep + ': ESPN no contestó ningún día'); if (!mal) J.listo = 1; let nv = 0;
  await enFila(Object.keys(J.c).filter(k => !J.c[k][5] && (ahora - J.c[k][0] < 10 * D || !J.c[k][7])), 12, async k => { const r = J.c[k], u = t => CORE + S.c + '/events/' + k + '/competitions/' + k + '/competitors/' + t + '/statistics', [h, a] = await Promise.all([pide(u(r[1])), pide(u(r[2]))]); if (!h || !a) return; const x = numeros(h, S.k), y = numeros(a, S.k); if (x && y) { J.c[k] = r.slice(0, 5).concat([x, y]); nv++; } else J.c[k] = r.slice(0, 5).concat([null, null, 1]); });
  J.p = arma(dep, J.c); J.hecho = ahora; J.generado = new Date(ahora).toISOString(); fs.writeFileSync(f, JSON.stringify(J)); console.log(dep + ': ' + Object.keys(J.c).length + ' juegos, ' + Object.keys(J.p).length + ' con números, ' + nv + ' nuevos'); return J;
}
if (require.main === module) (async () => { let mal = 0; for (const d of Object.keys(DEP)) try { await corre(d, process.argv[2] || '.', Date.now()); } catch (e) { mal++; console.log('FALLÓ ' + e.message); } if (mal) process.exit(1); })();
module.exports = { DEP, terminados, numeros, arma, corre };
