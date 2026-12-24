'use strict';
/* EL PELIGRO (xG) DEL FÚTBOL (24-dic-2026, pedido de Osvaldo). Baja de ESPN lo que valían las ocasiones de cada equipo en cada partido jugado y las ocasiones claras.
   ESPN no lo pone en el resumen del partido: está en sports.core.api.espn.com → competitors/<equipo>/statistics (expectedGoals, bigChanceCreated). Solo hay desde la temporada 2026-27.
   Uso: node scripts/peligro.js <carpeta>   (lee y escribe <carpeta>/xg.json; la primera vez baja la temporada entera, después los últimos 4 días y lo que quedó sin dato)
   xg.json = {v, hecho, temp, listas: {liga: 1}, p: {id de ESPN: [liga, ts, idLocal, idVisita, golesLocal, golesVisita, xgLocal, xgVisita, clarasLocal, clarasVisita]}}
   SIN DATO NO ES CERO: ESPN deja algunos partidos con xG 0 y 0 aunque hubo goles y tiros (7 de 744 hasta el 24-dic-2026). Van con null y se vuelven a pedir durante 10 días. */
const fs = require('fs'), path = require('path'), D = 864e5;
const LIGAS = ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'uefa.champions', 'uefa.europa', 'uefa.europa.conf'];
const SITIO = 'https://site.api.espn.com/apis/site/v2/sports/soccer/', CORE = 'https://sports.core.api.espn.com/v2/sports/soccer/leagues/';
const temporada = t => { const d = new Date(t); return d.getUTCFullYear() - (d.getUTCMonth() < 6 ? 1 : 0); };
const ymd = t => new Date(t).toISOString().slice(0, 10).replace(/-/g, '');
async function pide(u) {
  for (let i = 0; i < 3; i++) {
    try { const r = await fetch(u, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(25000) }); if (r.ok) return await r.json(); if (r.status === 404) return {}; } catch (e) { }
    await new Promise(z => setTimeout(z, 700 * (i + 1)));
  }
  return null;
}
async function enFila(l, n, f) { const o = []; let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < l.length) { const k = i++; o[k] = await f(l[k]); } })); return o; }
/* partidos terminados de un scoreboard: [id, ts, idL, idV, gl, gv]. Con prórroga no sirve: el marcador y el xG son de 120 minutos */
function terminados(j) {
  const o = []; ((j && j.events) || []).forEach(e => {
    const c = (e.competitions || [])[0], s = ((e.status || {}).type) || {}; if (!c || s.completed !== true || !/^STATUS_(FULL_TIME|FINAL)$/.test(s.name || '')) return;
    const q = k => (c.competitors || []).find(z => z.homeAway === k), h = q('home'), a = q('away'), n = z => { const v = parseFloat(z.score && typeof z.score === 'object' ? z.score.value : z.score); return isFinite(v) ? v : null; };
    if (h && a && h.team && a.team && n(h) != null && n(a) != null && isFinite(Date.parse(e.date))) o.push([String(e.id), Date.parse(e.date), String(h.team.id), String(a.team.id), n(h), n(a)]);
  }); return o;
}
function numeros(j) { const o = {}; (((j || {}).splits || {}).categories || []).forEach(k => (k.stats || []).forEach(s => { o[s.name] = s.value; })); return o; }
/* los dos lados → [xgL, xgV, clarasL, clarasV] o null si ESPN no lo tiene */
function dato(h, a) {
  const n = v => typeof v === 'number' && isFinite(v) && v >= 0 && v < 15 ? Math.round(v * 100) / 100 : null, x = n(h.expectedGoals), y = n(a.expectedGoals);
  if (x == null || y == null || x + y === 0) return null;
  return [x, y, n(h.bigChanceCreated), n(a.bigChanceCreated)];
}
async function corre(dir, ahora) {
  const f = path.join(dir, 'xg.json'), temp = temporada(ahora); let J = null; try { J = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { }
  if (!J || J.v !== 1 || J.temp !== temp) J = { v: 1, temp, listas: {}, p: {} };
  const ini = Date.UTC(temp, 7, 1), dias = [], mal = {}; let vistos = 0;
  LIGAS.forEach(l => { for (let t = J.listas[l] ? ahora - 4 * D : ini; t <= ahora + D / 2; t += D) dias.push([l, ymd(t)]); });
  await enFila(dias, 10, async ([l, d]) => { const j = await pide(SITIO + l + '/scoreboard?dates=' + d); if (!j) { mal[l] = 1; return; } vistos++;
    terminados(j).forEach(r => { const v = J.p[r[0]]; J.p[r[0]] = [l, r[1], r[2], r[3], r[4], r[5]].concat(v ? v.slice(6) : [null, null, null, null]); }); });
  if (!vistos) throw new Error('ESPN no contestó ningún día');
  LIGAS.forEach(l => { if (!mal[l]) J.listas[l] = 1; });
  const falta = Object.keys(J.p).filter(k => J.p[k][6] == null && (ahora - J.p[k][1] < 10 * D || !J.sin || !J.sin[k])); let nuevos = 0, sin = J.sin || {};
  await enFila(falta, 10, async k => { const r = J.p[k], u = t => CORE + r[0] + '/events/' + k + '/competitions/' + k + '/competitors/' + t + '/statistics', [h, a] = await Promise.all([pide(u(r[2])), pide(u(r[3]))]);
    if (!h || !a) return; const d = dato(numeros(h), numeros(a)); if (d) { J.p[k] = r.slice(0, 6).concat(d); delete sin[k]; nuevos++; } else sin[k] = 1; });
  J.sin = sin; J.hecho = ahora; J.generado = new Date(ahora).toISOString(); const l = Object.values(J.p), con = l.filter(r => r[6] != null).length;
  /* si ESPN cambia algo y deja de darlo, se nota aquí y no en la app */
  const rec = l.filter(r => ahora - r[1] < 7 * D && ahora - r[1] > 6 * 36e5); if (rec.length >= 10 && rec.filter(r => r[6] != null).length < rec.length / 2) console.log('::warning::ESPN dejó sin xG a más de la mitad de los últimos ' + rec.length + ' partidos');
  fs.writeFileSync(f, JSON.stringify(J)); console.log('peligro: ' + l.length + ' partidos, ' + con + ' con xG, ' + nuevos + ' nuevos, ' + Object.keys(sin).length + ' que ESPN no trae'); return J;
}
if (require.main === module) corre(process.argv[2] || '.', Date.now()).catch(e => { console.log('FALLÓ: ' + e.message); process.exit(1); });
module.exports = { LIGAS, terminados, numeros, dato, temporada, corre };
