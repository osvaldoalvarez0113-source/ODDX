'use strict';
/* ===================================================================
   QUÉ ES Y CUÁNTO PESA CADA BAJA (27-dic-2026, idea de Osvaldo: «ves los nombres pero no sabes si son importantes o qué rol son»)
   Para cada lesionado de los equipos que juegan pronto: su posición, cuánto juega y lo que hace, sacado de ESPN. Deja roles-<dep>.json en la rama «datos»:
     eq: { idEquipo: { n, j: juegos del equipo, l: { nombre limpio: [nombre, posición, nivel, texto] } } }
     nivel: 3 clave · 2 titular · 1 rotación · 0 juega poco · null no se puede medir (línea ofensiva, pateadores)
   NBA, NHL y NFL: los de lesiones-<dep>.json, un pedido por jugador; lo leído se reusa 20 horas. Fútbol: el plantel entero de los equipos que ha mirado el agente 1 o juegan pronto.
   Los cortes de nivel son de sentido común, NO están medidos: solo explican. No mueven ningún % ni la jugada.
   Las funciones puras se prueban en pruebas.js. Uso: node scripts/roles.js (después de lesiones.js; lee y escribe en salida/)
   =================================================================== */
const fs = require('fs'), RAW = 'https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/', SITE = 'https://site.api.espn.com/apis/site/v2/sports/', CORE = 'https://sports.core.api.espn.com/v2/sports/';
const DEP = { nba: ['basketball/nba', 'basketball/leagues/nba'], nhl: ['hockey/nhl', 'hockey/leagues/nhl'], nfl: ['football/nfl', 'football/leagues/nfl'] };
const LIGAS5 = ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1'], COPAS = ['uefa.champions', 'uefa.europa', 'mex.1'], VIEJO = 20 * 36e5;
const limpia = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f.'’]/g, '').toLowerCase().trim();
const POS = {
  nba: { PG: 'base', SG: 'escolta', G: 'base o escolta', SF: 'alero', PF: 'ala-pívot', F: 'alero', C: 'centro' },
  nhl: { G: 'portero', D: 'defensa', C: 'centro', LW: 'ala', RW: 'ala', W: 'ala', F: 'delantero' },
  nfl: { QB: 'mariscal', RB: 'corredor', FB: 'corredor', WR: 'receptor', TE: 'ala cerrada', OT: 'línea ofensiva', G: 'línea ofensiva', C: 'línea ofensiva', OL: 'línea ofensiva', DE: 'línea defensiva', DT: 'línea defensiva', DL: 'línea defensiva', NT: 'línea defensiva', LB: 'apoyador', CB: 'esquinero', S: 'safety', DB: 'defensivo', K: 'pateador', PK: 'pateador', P: 'despejador', LS: 'centro largo' },
  fut: { G: 'portero', D: 'defensa', M: 'mediocampista', F: 'delantero' }
};
const num = x => { const v = parseFloat(String(x == null ? '' : x).replace(/,/g, '')); return isFinite(v) ? v : 0; }, mil = v => Math.round(v).toLocaleString('en-US'), pl = (n, a, b) => n + ' ' + (n === 1 ? a : b), corte = (v, c) => v >= c[0] ? 3 : v >= c[1] ? 2 : v >= c[2] ? 1 : 0;
/* s = {nombre: valor de ESPN}; J = juegos del equipo → [nivel, texto] */
function rol(dep, p, s, J) {
  p = String(p || '').toUpperCase(); const g = num(s.gamesPlayed || s.games), falta = J >= 8 && g > 0 && g < 0.5 * J ? ', pero solo jugó ' + g + ' de ' + J : ''; if (!g) return [0, 'no ha jugado este año'];
  if (dep === 'nba') { const m = num(s.avgMinutes), t = num(s.avgPoints); return [Math.max(corte(m, [30, 24, 14]), t >= 20 ? 3 : 0), Math.round(m) + ' minutos y ' + pl(Math.round(t), 'punto', 'puntos') + ' por juego' + falta]; }
  if (dep === 'nhl') {
    if (p === 'G') return [J ? corte(g / J, [0.5, 0.35, 0.15]) : null, 'jugó ' + g + (J ? ' de ' + J : pl('', 'juego', 'juegos'))];
    const m = num(String(s.timeOnIcePerGame || '').split(':')[0]) + num(String(s.timeOnIcePerGame || '').split(':')[1]) / 60, t = num(s.points);
    return [Math.max(corte(m, p === 'D' ? [23, 19, 15] : [19.5, 15.5, 11.5]), g >= 10 && t / g >= 0.8 ? 3 : 0), Math.round(m) + ' minutos por juego y ' + pl(t, 'punto', 'puntos') + (falta || ' en ' + pl(g, 'juego', 'juegos'))];
  }
  const y = num(s.rushingYards), r = num(s.receivingYards), a = num(s.passingYards), t = num(s.totalTackles), k = num(s.sacks);
  if (p === 'QB') return [a / g >= 150 && a >= 1000 ? 3 : a >= 400 ? 1 : 0, mil(a) + ' yardas por aire' + falta];
  if (/^(RB|FB)$/.test(p)) return [corte((y + r) / g, [70, 40, 15]), mil(y + r) + ' yardas en ' + pl(g, 'juego', 'juegos')];
  if (/^(WR|TE)$/.test(p)) return [corte(r / g, p === 'TE' ? [50, 28, 10] : [65, 38, 12]), mil(r) + ' yardas en ' + pl(g, 'juego', 'juegos')];
  if (/^(DE|DT|DL|NT|LB|CB|S|DB)$/.test(p)) return [Math.max(corte(t / g, /^(LB|S)$/.test(p) ? [8, 4.5, 2] : p === 'CB' || p === 'DB' ? [6, 3.2, 1.5] : [5, 2, 1]), k >= 8 ? 3 : k / g >= 0.35 && k >= 3 ? 2 : 0), pl(Math.round(t), 'tacleada', 'tacleadas') + (k >= 2 ? ' y ' + k + ' sacks' : '') + ' en ' + pl(g, 'juego', 'juegos')];
  return [null, 'jugó ' + pl(g, 'juego', 'juegos')];
}
/* el plantel de fútbol de ESPN → {j, l}. Titular = las veces que empezó; el que hace el 25% o más de los goles del equipo (goles y pases de gol, 4 o más) es clave, y el portero titular también */
function plantel(j) {
  const L = ((j && j.athletes) || []).map(a => { const o = {}; ((((a.statistics || {}).splits || {}).categories) || []).forEach(c => (c.stats || []).forEach(s => { if (!(s.name in o)) o[s.name] = num(s.value); })); return { n: a.displayName, p: ((a.position || {}).abbreviation || '').toUpperCase(), ap: o.appearances || 0, ti: Math.max(0, (o.appearances || 0) - (o.subIns || 0)), g: o.totalGoals || 0, a: o.goalAssists || 0 }; }).filter(x => x.n);
  const J = Math.max(0, ...L.map(x => x.ap)), G = L.reduce((t, x) => t + x.g, 0), l = {};
  L.forEach(x => {
    const s = J ? x.ti / J : 0; let k, t; if (J < 3) { k = null; t = 'empieza la temporada'; }
    else {
      k = x.p === 'G' && s >= 0.6 || x.g + x.a >= 4 && x.g + x.a >= 0.25 * G ? 3 : s >= 0.55 ? 2 : s >= 0.25 || x.ap >= 0.5 * J ? 1 : 0;
      t = !x.ap ? 'no ha jugado en la liga' : x.ti ? 'titular en ' + x.ti + ' de ' + J : 'siempre desde la banca (' + pl(x.ap, 'partido', 'partidos') + ')';
      if (x.g) t += ', ' + pl(x.g, 'gol', 'goles'); if (x.a) t += (x.g ? ' y ' : ', ') + pl(x.a, 'pase de gol', 'pases de gol');
    }
    l[limpia(x.n)] = [x.n, POS.fut[x.p] || '', k, t];
  });
  return { j: J, l };
}
module.exports = { rol, plantel, limpia, POS };
if (require.main !== module) return;

const espera = ms => new Promise(r => setTimeout(r, ms));
async function pide(u) { for (let i = 0; i < 3; i++) { try { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (r.ok) return await r.json(); if (r.status === 404) return null; } catch (e) { } await espera(1200 * (i + 1)); } return null; }
const fila = async (l, n, f) => { const c = l.slice(); await Promise.all(Array.from({ length: n }, async () => { while (c.length) await f(c.shift()); })); };
const lee = f => { try { return JSON.parse(fs.readFileSync('salida/' + f, 'utf8')); } catch (e) { return null; } };
const idDe = a => ((a.links || []).map(l => /\/id\/(\d+)/.exec(l.href || '')).find(Boolean) || [])[1];
async function us(dep, ahora) {
  const L = lee('lesiones-' + dep + '.json') || await pide(RAW + 'datos/lesiones-' + dep + '.json?v=' + ahora), prev = await pide(RAW + 'datos/roles-' + dep + '.json?v=' + ahora); if (!L) return;
  const juega = new Set((L.juegan || []).flatMap(g => [g.h, g.a])), eqs = Object.keys(L.equipos || {}).filter(k => juega.has(k)), out = {}, inj = await pide(SITE + DEP[dep][0] + '/injuries'), ids = {}; let nuevos = 0, mal = 0;
  ((inj && inj.injuries) || []).forEach(t => (t.injuries || []).forEach(x => { if (x.athlete) ids[t.id + '|' + limpia(x.athlete.displayName)] = idDe(x.athlete); }));
  const y = new Date(ahora), T = dep === 'nfl' ? y.getUTCFullYear() - (y.getUTCMonth() < 6 ? 1 : 0) : y.getUTCFullYear() + (y.getUTCMonth() > 6 ? 1 : 0), tareas = [];
  await fila(eqs, 5, async k => {
    const e = L.equipos[k], v = prev && prev.eq && prev.eq[e.id], fr = v && ahora - v.t < VIEJO, o = out[e.id] = { n: k, j: v && v.j || 0, t: fr ? v.t : ahora, l: {} };
    if (!fr) { const t = await pide(SITE + DEP[dep][0] + '/teams/' + e.id), it = (((t || {}).team || {}).record || {}).items || [], s = ((it.find(z => z.type === 'total') || it[0] || {}).stats || []).find(z => z.name === 'gamesPlayed'); if (s) o.j = s.value; }
    e.l.forEach(x => { const q = limpia(x.n); if (fr && v.l[q]) o.l[q] = v.l[q]; else if (ids[e.id + '|' + q]) tareas.push([o, x, ids[e.id + '|' + q]]); else o.l[q] = [x.n, POS[dep][String(x.p || '').toUpperCase()] || '', null, '']; });
  });
  await fila(tareas, 6, async ([o, x, id]) => {
    const r = await pide(CORE + DEP[dep][1] + '/seasons/' + T + '/types/2/athletes/' + id + '/statistics/0'), s = {}; if (r === null) mal++; nuevos++;
    (((r || {}).splits || {}).categories || []).forEach(c => (c.stats || []).forEach(z => { if (!(z.name in s)) s[z.name] = z.displayValue; })); const [k, t] = rol(dep, x.p, s, o.j); o.l[limpia(x.n)] = [x.n, POS[dep][String(x.p || '').toUpperCase()] || '', k, t];
  });
  fs.writeFileSync('salida/roles-' + dep + '.json', JSON.stringify({ v: 1, dep, generado: new Date(ahora).toISOString(), eq: out })); console.log('roles ' + dep + ': ' + eqs.length + ' equipos, ' + Object.values(out).reduce((a, e) => a + Object.keys(e.l).length, 0) + ' bajas, ' + nuevos + ' pedidas (' + mal + ' sin estadísticas este año)');
}
async function fut(ahora) {
  const prev = await pide(RAW + 'datos/roles-fut.json?v=' + ahora), eq = (prev && prev.eq) || {}, casa = {}, hacen = {};
  await fila(LIGAS5, 5, async l => { const j = await pide(SITE + 'soccer/' + l + '/teams'); (((((j || {}).sports || [])[0] || {}).leagues || [])[0] || { teams: [] }).teams.forEach(t => { casa[t.team.id] = l; }); });
  const dias = [0, 1, 2].map(d => new Date(ahora + d * 864e5 - 5 * 36e5).toISOString().slice(0, 10).replace(/-/g, ''));
  await fila(LIGAS5.concat(COPAS).flatMap(l => dias.map(d => [l, d])), 5, async ([l, d]) => { const j = await pide(SITE + 'soccer/' + l + '/scoreboard?dates=' + d + '&limit=100'); ((j && j.events) || []).forEach(e => (((e.competitions || [])[0] || {}).competitors || []).forEach(c => { const t = c.team || {}; hacen[t.id] = [t.shortDisplayName || t.displayName, casa[t.id] || l]; })); });
  const out = {}; let n = 0; Object.keys(eq).forEach(k => { if (ahora - eq[k].t < 5 * 864e5) out[k] = eq[k]; });
  await fila(Object.keys(hacen), 4, async id => { if (out[id] && ahora - out[id].t < VIEJO) return; const j = await pide(SITE + 'soccer/' + hacen[id][1] + '/teams/' + id + '/roster'), p = plantel(j); if (!Object.keys(p.l).length) return; n++; out[id] = { n: hacen[id][0], j: p.j, t: ahora, l: p.l }; });
  fs.writeFileSync('salida/roles-fut.json', JSON.stringify({ v: 1, dep: 'fut', generado: new Date(ahora).toISOString(), eq: out })); console.log('roles fut: ' + Object.keys(out).length + ' equipos, ' + n + ' planteles leídos');
}
(async () => { fs.mkdirSync('salida', { recursive: true }); const ahora = Date.now(); for (const d of ['nba', 'nhl', 'nfl']) { try { await us(d, ahora); } catch (e) { console.log('roles ' + d + ': ' + e.message); } } try { await fut(ahora); } catch (e) { console.log('roles fut: ' + e.message); } })();
