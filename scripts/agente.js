'use strict';
/* EL AGENTE QUE LEE LOS PARTIDOS (24-dic-2026): lo que no necesita pensar lo hace este guion; el agente solo lee noticias y escribe. Instrucciones: docs/AGENTE-LECTURA.md
   node scripts/agente.js pendientes lecturas.json         → los partidos que tocan en esta vuelta, con lo que ya se sabe de cada uno (o «NADA»)
   node scripts/agente.js guarda lecturas.json nuevas.json → revisa lo que escribió el agente y lo junta; si algo está mal no guarda nada y dice qué
   Toca un partido si: empieza en menos de 14 horas y no tiene lectura, o empieza en menos de 100 minutos y la suya tiene más de 70 (ya salió la alineación o la lista de bajas).
   Topes: 4 por vuelta y 24 lecturas nuevas por día de Houston, para no gastar el plan. */
process.env.TZ = 'America/Chicago';
const fs = require('fs'), path = require('path'), { execFile } = require('child_process'), H = 36e5, MAXV = 4, MAXD = 24;
/* curl y no fetch: en la nube de Claude el internet pasa por un proxy que node no siempre usa */
if (require.main === module) global.fetch = u => new Promise((r, x) => execFile('curl', ['-sSL', '-m', '25', String(u)], { maxBuffer: 9e7 }, (e, o) => e ? x(new Error('sin internet: ' + e.message.split('\n').pop())) : r({ ok: !/^\s*\{"(code|error)":/.test(o.slice(0, 40)), status: 200, json: () => new Promise(q => q(JSON.parse(o))), text: () => Promise.resolve(o) })));
const R = path.join(__dirname, '..'), C = require(R + '/calculadora.js'), T = require(R + '/tiempo.js'), P = require(R + '/partido.js');
global.OVACalculadora = C; global.OVAReloj = global.OVAReloj || require(R + '/reloj.js'); global.OVAPartido = P;
const X = require(R + '/lector.js'), dia = t => new Date(t).toLocaleDateString('en-CA'), RAW = 'https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/';
const GRANDES = { 'uefa.champions': 5, 'eng.1': 5, 'esp.1': 5, 'ita.1': 4, 'ger.1': 4, 'fra.1': 3, 'uefa.europa': 3, 'mex.1': 2, 'eng.fa': 1, 'esp.copa_del_rey': 1 }, PESO = { nfl: 6, nba: 4, nhl: 3 };
const leer = f => { try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); return j && j.partidos ? j : { partidos: {} }; } catch (e) { return { partidos: {} }; } };
/* ¿le toca? 'nueva' | 'fresca' | '' */
function toca(ts, z, ahora) { const f = ts - ahora; if (f < 6e5) return ''; if (!z || !z.t) return f < 14 * H ? 'nueva' : ''; return f < 100 * 6e4 && ahora - z.t > 70 * 6e4 ? 'fresca' : ''; }
/* primero lo que está por empezar y ya tenía lectura; después lo que escogió OVA, y luego por tamaño y hora */
function orden(l) { const v = g => (g.toca === 'fresca' ? 100 : 0) + (g.ova ? 20 : 0) + (g.falta < 3 ? 6 : 0) + g.peso; return l.sort((a, b) => v(b) - v(a) || a.ts - b.ts); }
async function datosFut(g) {
  const S = 'https://site.api.espn.com/apis/site/v2/sports/soccer/', y = new Date(g.ts - 180 * 24 * H).getFullYear(), v = {}, ter = [];
  (await Promise.all([g.h, g.a].map(e => C.callado(C.pedir(S + g.slug + '/teams/' + e.id + '/schedule?season=' + y))))).forEach(j => ((j && j.events) || []).forEach(e => { const c = e.competitions[0]; if (v[e.id] || !c.status.type.completed) return; v[e.id] = 1; const q = k => c.competitors.find(z => z.homeAway === k), s = z => +(z.score && z.score.value != null ? z.score.value : z.score), h = q('home'), a = q('away'); if (h && a) ter.push({ id: e.id, local: h.team.id, visita: a.team.id, golesLocal: s(h), golesVisita: s(a), ts: Date.parse(e.date) }); }));
  const q = C.cuotas(await C.callado(C.pedir(C.url.linea(g)))); if (!q || q.d == null) return null; const us = x => C.dec(x, 'us'), pt = C.partido([q.h, q.d, q.a].map(us), us(q.mas), us(q.menos), q.linea || 2.5); if (!pt || pt.bad) return null;
  const o = pt.q ? C.prob(pt, C.TODAS.find(z => z[0] === 'o25')) : null, gl = global.OVAReloj.goles(pt.t[0], pt.t[2], 2.5, o), c = { p: { id: g.id }, slug: g.slug, local: g.h.id, visita: g.a.id, terminados: ter, mismo: (a, b) => a === b, u: pt.t.slice(), gL: gl && gl.l, gV: gl && gl.v, ts: g.ts, empate: true };
  const ex = await X.extra(c), r = X.leer(c, null, ex, P.calificar); if (!r) return null;
  [r.x.l, r.x.v].forEach((t, i) => { t.c = [g.h, g.a][i].c; }); const r2 = X.titular(r.x, r.hs);
  return { titular: r2.t, hechos: r.hs.map(h => X.dicho(h, r.x)), alineacion: !!(ex && ex.once), suspendidos: ex ? { [g.h.c]: ex.l.sus.map(s => s.n), [g.a.c]: ex.v.sus.map(s => s.n) } : null };
}
async function datosUS(g) {
  const r = await C.callado(C.pedir(C.url.resumen(g))); if (!r) return null; const o = {};
  [g.h, g.a].forEach(e => { const s = C.estado(r, e.id), b = ((r.injuries || []).find(z => String((z.team || {}).id) === e.id) || {}).injuries || []; o[e.c] = { record: s.rec, enCasa: s.casa, fuera: s.fuera, ultimos5: s.ult.map(u => (u.gf > u.gc ? 'G' : 'P') + ' ' + u.gf + '-' + u.gc), descanso: s.ult[0] ? Math.round((g.ts - s.ult[0].ts) / (24 * H)) + ' días' : null, bajas: b.slice(0, 14).map(i => ((i.athlete || {}).displayName || '') + ' (' + (i.status || '') + ')') }; });
  return o;
}
async function pendientes(f, ahora) {
  const J = leer(f), hoy = Object.values(J.partidos).filter(z => z.n1 && dia(z.n1) === dia(ahora)).length, dias = [...new Set([ahora, ahora + 14 * H].map(T.diaJuego))], g = {};
  const l = C.LIGAS.filter(x => x.dep !== 'fut' ? PESO[x.dep] : GRANDES[x.slug]); let leidas = 0;
  await C.enFila(l.flatMap(x => dias.map(d => [x, d])), 5, async ([x, d]) => { const j = await C.callado(C.pedir(C.url.dia(x, d))); if (!j) return; leidas++; T.leerJuegos(j, x).forEach(z => { if (z.st === 'pre' && !z.anulado) g[z.key] = z; }); });
  if (!leidas) throw new Error('ESPN no contestó'); const u = await C.callado(C.pedir(RAW + 'uno/uno.json')), ova = ((u && u.prox) || []).map(p => p.dep + p.ts);
  let q = Object.values(g).map(z => ({ g: z, ts: z.ts, falta: (z.ts - ahora) / H, toca: toca(z.ts, J.partidos[z.id], ahora), ova: ova.includes(z.dep + z.ts), peso: z.dep === 'fut' ? GRANDES[z.slug] : PESO[z.dep] })).filter(z => z.toca);
  const total = q.length, cupo = Math.max(0, MAXD - hoy); let nv = 0; q = orden(q).filter(z => z.toca === 'fresca' || nv++ < cupo).slice(0, MAXV);
  const out = []; for (const z of q) { const s = await (z.g.dep === 'fut' ? datosFut(z.g) : datosUS(z.g)).catch(() => null); out.push({ id: z.g.id, deporte: z.g.dep, liga: z.g.liga, local: z.g.h.n, visita: z.g.a.n, empieza: new Date(z.ts).toLocaleString('es-US', { weekday: 'long', hour: 'numeric', minute: '2-digit' }), que: z.toca === 'nueva' ? 'escribir' : 'refrescar: mira alineación y bajas de última hora', antes: z.toca === 'fresca' ? J.partidos[z.g.id].l : undefined, datos: s }); }
  return { total, hoy, out };
}
/* revisa lo que escribió el agente: nada de %, enlaces https, textos cortos. Devuelve la lista de problemas */
function revisa(N) {
  const m = [], tx = (k, t, a, b) => { if (typeof t !== 'string' || t.trim().length < a || t.length > b) m.push(k + ': texto de ' + a + ' a ' + b + ' letras'); else if (/%|\d\s?¢|apuesta segura/i.test(t)) m.push(k + ': sin % ni precios («' + t.slice(0, 50) + '…»)'); else if (/[<>]/.test(t)) m.push(k + ': sin < ni >'); };
  if (!N || !N.partidos || !Object.keys(N.partidos).length) return ['no trae partidos'];
  Object.keys(N.partidos).forEach(id => { const z = N.partidos[id]; if (!/^\d{5,}$/.test(id)) m.push(id + ': el id es el de ESPN'); if (!Array.isArray(z.l) || z.l.length < 2 || z.l.length > 4) m.push(id + ': l lleva 2 a 4 párrafos'); else z.l.forEach((t, i) => tx(id + ' l' + i, t, 40, 620));
    (z.n || []).forEach((n, i) => { tx(id + ' n' + i, n.t, 10, 220); if (!/^https:\/\/[^\s"<>]+$/.test(n.u || '')) m.push(id + ' n' + i + ': falta el enlace https'); if (!n.f) m.push(id + ' n' + i + ': falta la fuente'); }); if ((z.n || []).length > 4) m.push(id + ': hasta 4 noticias');
    ['l', 'v'].forEach(k => ((z.f || {})[k] || []).forEach(p => { if (!Array.isArray(p) || p.length !== 2 || p.some(q => typeof q !== 'string' || !q || q.length > 60 || /[<>]/.test(q))) m.push(id + ' f.' + k + ': cada uno es [nombre, motivo]'); })); });
  return m;
}
function junta(J, N, ahora) { Object.keys(J.partidos).forEach(k => { if (!(ahora - J.partidos[k].t < 4 * 24 * H)) delete J.partidos[k]; }); Object.keys(N.partidos).forEach(k => { const z = N.partidos[k], v = J.partidos[k]; J.partidos[k] = { t: ahora, n1: v && v.n1 || ahora, l: z.l, f: z.f || { l: [], v: [] }, n: z.n || [] }; }); J.hecho = ahora; return J; }
if (require.main === module) (async () => {
  const [q, f, n] = process.argv.slice(2), ahora = process.env.AHORA ? Date.parse(process.env.AHORA) : Date.now();   /* AHORA=… solo para probar otra hora */
  if (q === 'pendientes') { const r = await pendientes(f, ahora); console.log(r.out.length ? JSON.stringify(r.out, null, 1) : 'NADA'); console.log('(' + r.total + ' tocan · ' + r.out.length + ' en esta vuelta · ' + r.hoy + ' lecturas nuevas hoy de ' + MAXD + ')'); }
  else if (q === 'guarda') { const N = JSON.parse(fs.readFileSync(n, 'utf8')), m = revisa(N); if (m.length) { console.log('NO GUARDÉ:\n- ' + m.join('\n- ')); process.exit(1); } fs.writeFileSync(f, JSON.stringify(junta(leer(f), N, ahora), null, 1)); console.log('Guardado: ' + Object.keys(N.partidos).length); }
  else { console.log('uso: pendientes lecturas.json | guarda lecturas.json nuevas.json'); process.exit(1); }
})().catch(e => { console.log('FALLÓ: ' + e.message); process.exit(1); });
module.exports = { toca, orden, revisa, junta, MAXV, MAXD };
