'use strict';
/* EL AGENTE QUE LEE LOS PARTIDOS (24-dic-2026): lo que no necesita pensar lo hace este guion; el agente solo lee noticias y escribe. Instrucciones: docs/AGENTE-LECTURA.md
   node scripts/agente.js pendientes lecturas.json         → los partidos que tocan en esta vuelta, con lo que ya se sabe de cada uno (o «NADA»)
   node scripts/agente.js guarda lecturas.json nuevas.json → revisa lo que escribió el agente y lo junta; si algo está mal no guarda nada y dice qué
   Toca un partido si: empieza en menos de 14 horas y no tiene lectura, la suya se escribió antes de esas 14 horas (ya es vieja y puede no traer pick), o empieza en menos de 80 minutos en fútbol, 90 en los demás, y la suya es de antes (ya salió la alineación o la lista de bajas).
   Topes: 4 por vuelta (hasta 6 si son repasos de juegos que ya van a empezar) y 24 lecturas nuevas por día de Houston, para no gastar el plan.
   EL AGENTE 2, el que la ataca (24-dic-2026, instrucciones: docs/AGENTE-ATACA.md):
   node scripts/agente.js ataca ataques.json              → las jugadas que escoge OVA y le tocan (o «NADA»)
   node scripts/agente.js guardaA ataques.json nuevas.json → lo revisa y lo junta */
process.env.TZ = 'America/Chicago';
const fs = require('fs'), path = require('path'), { execFile } = require('child_process'), H = 36e5, MAXV = 4, MAXF = 6, MAXD = 24, MAXA = 5;
/* curl y no fetch: en la nube de Claude el internet pasa por un proxy que node no siempre usa */
/* el puente de Kalshi no se abre desde la nube de Claude: se le pregunta a Kalshi directo; valores-nba.json se lee del repo */
const directo = u => { u = String(u); if (!/kalshi-ova\./.test(u)) return u; const p = new URL(u); return 'https://api.elections.kalshi.com/trade-api/v2' + p.pathname + p.search; };
if (require.main === module) global.fetch = u => /^valores-nba\.json/.test(String(u)) ? Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(fs.readFileSync(path.join(__dirname, '../valores-nba.json'), 'utf8'))) }) : new Promise((r, x) => execFile('curl', ['-sSL', '-m', '25', directo(u)], { maxBuffer: 9e7 }, (e, o) => e ? x(new Error('sin internet: ' + e.message.split('\n').pop())) : r({ ok: !/^\s*\{"(code|error)":/.test(o.slice(0, 40)), status: /too_many_requests/.test(o.slice(0, 120)) ? 429 : 200, json: () => new Promise(q => q(JSON.parse(o))), text: () => Promise.resolve(o) })));
const R = path.join(__dirname, '..'), C = require(R + '/calculadora.js'), T = require(R + '/tiempo.js'), P = require(R + '/partido.js');
global.OVACalculadora = C; global.OVAReloj = global.OVAReloj || require(R + '/reloj.js'); global.OVAPartido = P;
const K = require('./contexto.js'), X = require(R + '/lector.js'), dia = t => new Date(t).toLocaleDateString('en-CA'), RAW = 'https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/';
const GRANDES = { 'uefa.champions': 5, 'eng.1': 5, 'esp.1': 5, 'ita.1': 4, 'ger.1': 4, 'fra.1': 3, 'uefa.europa': 3, 'mex.1': 2, 'eng.fa': 1, 'esp.copa_del_rey': 1 }, PESO = { nfl: 6, nba: 4, nhl: 3, mlb: 3 };
const leer = f => { try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); return j && j.partidos ? j : { partidos: {} }; } catch (e) { return { partidos: {} }; } };
/* cerca del juego: una sola vez en los últimos 80 minutos. Con una vuelta por hora siempre cae una ahí dentro, y a los 80 ya salió la alineación (con 100, el de las 9:00 se refrescaba a las 7:37, antes de la alineación, y a las 8:37 ya no) */
const cerca = (ts, t, ahora, min) => { const w = (min || 80) * 6e4; return ts - ahora < w && t < ts - w && ahora - t > 40 * 6e4; };
/* el agente 1 pasa a los :37 y casi todos los juegos de EE. UU. son en punto: con 80 se quedaban fuera por 3 minutos y el repaso salía 20 minutos antes. Con 90 sale 80 antes. En fútbol siguen 80: antes no hay alineación (29-dic-2026) */
const minutos = dep => dep && dep !== 'fut' ? 90 : 80;
/* ¿le toca? 'nueva' | 'fresca' | '' */
function toca(ts, z, ahora, dep) { const f = ts - ahora; if (f < 6e5) return ''; if (!z || !z.t || z.t < ts - 14.5 * H) return f < 14 * H ? 'nueva' : ''; return cerca(ts, z.t, ahora, minutos(dep)) ? 'fresca' : ''; }
/* primero lo que está por empezar y ya tenía lectura; después lo que escogió OVA, y luego por tamaño y hora */
function orden(l) { const v = g => (g.toca === 'fresca' ? 100 + (g.falta < 7 / 6 ? 50 : 0) : 0) + (g.ova ? 20 : 0) + (g.falta < 3 ? 6 : 0) + g.peso; return l.sort((a, b) => v(b) - v(a) || a.ts - b.ts); }
async function datosFut(g) {
  const S = 'https://site.api.espn.com/apis/site/v2/sports/soccer/', y = new Date(g.ts - 180 * 24 * H).getFullYear(), v = {}, ter = [];
  (await Promise.all([g.h, g.a].map(e => C.callado(C.pedir(S + g.slug + '/teams/' + e.id + '/schedule?season=' + y))))).forEach(j => ((j && j.events) || []).forEach(e => { const c = e.competitions[0]; if (v[e.id] || !c.status.type.completed) return; v[e.id] = 1; const q = k => c.competitors.find(z => z.homeAway === k), s = z => +(z.score && z.score.value != null ? z.score.value : z.score), h = q('home'), a = q('away'); if (h && a) ter.push({ id: e.id, local: h.team.id, visita: a.team.id, golesLocal: s(h), golesVisita: s(a), ts: Date.parse(e.date) }); }));
  const q = C.cuotas(await C.callado(C.pedir(C.url.linea(g)))); if (!q || q.d == null) return null; const us = x => C.dec(x, 'us'), pt = C.partido([q.h, q.d, q.a].map(us), us(q.mas), us(q.menos), q.linea || 2.5); if (!pt || pt.bad) return null;
  const o = pt.q ? C.prob(pt, C.TODAS.find(z => z[0] === 'o25')) : null, gl = global.OVAReloj.goles(pt.t[0], pt.t[2], 2.5, o), c = { p: { id: g.id }, slug: g.slug, local: g.h.id, visita: g.a.id, terminados: ter, mismo: (a, b) => a === b, u: pt.t.slice(), gL: gl && gl.l, gV: gl && gl.v, ts: g.ts, empate: true };
  const pel = await C.callado(C.pedir(RAW + 'peligro/xg.json')), ex = await X.extra(c), r = X.leer(c, null, ex, P.calificar, null, pel && g.ts - pel.hecho < 8 * 24 * H ? pel.p : null); if (!r) return null;
  [r.x.l, r.x.v].forEach((t, i) => { t.c = [g.h, g.a][i].c; }); const r2 = X.titular(r.x, r.hs);
  /* el peligro: lo que valían sus ocasiones contra los goles, por partido */
  const d1 = v => v == null ? null : Math.round(v * 10) / 10, pg = t => t.pe ? { partidos: t.pe.n, crea: d1(t.pe.x), mete: d1(t.pe.gf), le_crean: d1(t.pe.xc), le_meten: d1(t.pe.gc), ocasiones_claras: d1(t.pe.b), ocasiones_claras_que_permite: d1(t.pe.bc), crea_donde_juega_hoy: t.pe.aqui ? d1(t.pe.aqui.x) : null, le_crean_donde_juega_hoy: t.pe.aqui ? d1(t.pe.aqui.xc) : null } : null;
  return { peligro: r.x.l.pe && r.x.v.pe ? { [g.h.c]: pg(r.x.l), [g.a.c]: pg(r.x.v) } : null, titular: r2.t, hechos: r.hs.map(h => X.dicho(h, r.x)), alineacion: !!(ex && ex.once), suspendidos: ex ? { [g.h.c]: ex.l.sus.map(s => s.n), [g.a.c]: ex.v.sus.map(s => s.n) } : null };
}
async function datosUS(g) {
  const r = await C.callado(C.pedir(C.url.resumen(g)).then(x => C.conBajas(g, x))); if (!r) return null; const o = {};
  [g.h, g.a].forEach(e => { const s = C.estado(r, e.id), b = ((r.injuries || []).find(z => String((z.team || {}).id) === e.id) || {}).injuries || []; o[e.c] = { record: s.rec, enCasa: s.casa, fuera: s.fuera, ultimos5: s.ult.map(u => (u.gf > u.gc ? 'G' : 'P') + ' ' + u.gf + '-' + u.gc), descanso: s.ult[0] ? Math.round((g.ts - s.ult[0].ts) / (24 * H)) + ' días' : null, bajas: b.slice(0, 18).map(i => ((i.athlete || {}).displayName || '') + ' (' + (i.status || '') + (C.vuelve(i, g.ts) ? ', pero puede volver hoy: confírmalo' : '') + ')') }; });
  /* el peligro: lo que anota contra lo que debió según sus tiros o yardas. NBA y NFL de la rama «peligro»; NHL de los tiros de hist-nhl.json */
  try { const U = require(R + '/lectorus.js'); let l = [], P = null; const tp = t => { const d = new Date(t); return d.getUTCFullYear() - (d.getUTCMonth() < 7 ? 1 : 0); };
    if (g.dep === 'mlb') { const M = require(R + '/partidomlb.js'), d1 = v => Math.round(v * 10) / 10, pr = (((r.header || {}).competitions || [])[0] || {}).competitors || [];
      await Promise.all([g.h, g.a].map(async e => {
        const q = ((pr.find(z => String(z.id) === e.id) || {}).probables || [])[0], y = q && q.athlete; if (y) { const s = {}; [].concat((q.statistics || {}).splits && q.statistics.splits.categories || q.statistics || []).forEach(k => { if (k && k.name && k.displayValue != null) s[k.name] = k.displayValue; }); o[e.c].abridor = { nombre: y.displayName, mano: (y.throws || {}).abbreviation === 'L' ? 'zurdo' : (y.throws || {}).abbreviation === 'R' ? 'derecho' : undefined, ERA: s.ERA, ganados: s.wins, perdidos: s.losses }; } else o[e.c].abridor = 'por confirmar';
        const j = await C.callado(C.pedir('https://site.api.espn.com/apis/site/v2/sports/baseball/mlb/teams/' + e.id + '/statistics?seasontype=2&season=' + new Date(g.ts).getFullYear()))   /* sin seasontype ESPN da solo la postemporada cuando ya pasó */, c = {}; (((j && j.results || {}).stats || {}).categories || []).forEach(k => { c[k.name] = Object.fromEntries((k.stats || []).map(z => [z.name, z.value])); });
        const f = (z, h) => z && { g: z.teamGamesPlayed, r: z.runs, ab: z.atBats, h: z.hits, d2: z.doubles, d3: z.triples, hr: z.homeRuns, bb: z.walks, hbp: z[h] }, z = M.peligroDe(f(c.batting, 'hitByPitch'), f(c.pitching, 'battersHit'));
        if (!o[e.c].ultimos5.length) { const h = await C.callado(C.pedir('https://site.api.espn.com/apis/site/v2/sports/baseball/mlb/teams/' + e.id + '/schedule?seasontype=2&season=' + new Date(g.ts).getFullYear())); o[e.c].ultimos5 = ((h && h.events) || []).filter(v => Date.parse(v.date) < g.ts - 36e5 && ((v.competitions[0].status || {}).type || {}).completed).sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 5).map(v => { const q = v.competitions[0].competitors, y = q.find(k => String(k.id) === e.id), x = q.find(k => String(k.id) !== e.id), n = k => +((k.score || {}).value != null ? k.score.value : k.score); return (n(y) > n(x) ? 'G ' : 'P ') + n(y) + '-' + n(x); }); }
        if (z) o[e.c].peligro = Object.assign({ juegos: z.n, anota: d1(z.gf), debio_anotar: d1(z.x), recibe: d1(z.gc), debio_recibir: d1(z.xc) }, Object.fromEntries(z.ex)); })); return o; }
    if (g.dep === 'nhl') l = JSON.parse(fs.readFileSync(R + '/hist-nhl.json', 'utf8')).g.filter(z => z.length > 10 && z[6] !== 1 && z[4] != null && tp(z[1]) === tp(g.ts)).map(z => ({ id: z[0], h: z[2], a: z[3], hs: z[4], as: z[5], so: !!(z[7] & 1), sh: z[9], sa: z[10] }));
    else { const j = await C.callado(C.pedir(RAW + 'peligro/us-' + g.dep + '.json')); if (j && j.p && g.ts - j.hecho < 8 * 24 * H) { P = j.p; l = Object.keys(P).map(k => ({ id: k, h: P[k][1], a: P[k][2] })); } }
    const pu = U.peligroUS(g.dep, l, P), d1 = v => Math.round(v * 10) / 10; [g.h, g.a].forEach(e => { const z = pu[e.id]; if (z) o[e.c].peligro = Object.assign({ juegos: z.n, anota: d1(z.gf), debio_anotar: d1(z.x), recibe: d1(z.gc), debio_recibir: d1(z.xc) }, Object.fromEntries(z.ex)); }); } catch (e) { }
  return o;
}
/* las jugadas que se pueden escoger, sin decir cuál escogió OVA: la clave es la clase y la línea (MV3.5) */
const clave = j => j.id + (j.l == null ? '' : j.l);
function deClave(k) { k = String(k || ''); if (k === 'ninguna') return { id: 'ninguna', l: null }; const f = /^(o|u|h)(\d+)$/.exec(k) || /^([LV]g[12]|[LV]dnb|LX|XV|bt|nbt|L|V|E)$/.exec(k); if (f) return { id: k, l: null }; const m = /^(M|N|ML|MV|PL|PV|GL|GV|UL|UV)(\d+(?:\.\d)?)$/.exec(k); return m ? { id: m[1], l: +m[2] } : null; }
const enK = (g, j) => { const k = C.enKalshi(g, j); return k ? k.s + ' a «' + k.m + '»' : String(j.n).replace(/<[^>]+>/g, ''); };
const jugadaDe = g => C.callado(C.jugadaDatos({ dep: g.dep, slug: g.slug || '', id: g.id, local: g.h.n, visita: g.a.n, ts: g.ts }));
const opciones = z => (z && z.js || []).filter(j => j.kal && j.p >= 0.5 && j.p <= 0.85 && j.c <= 80 && j.a !== '-2.5' && j.id !== 'nbt' && X.ladoJ(j.id)).sort((a, b) => b.p - a.p).slice(0, 16);
/* los juegos con ★ de OVA, por el id de ESPN. Antes se cruzaba por deporte y hora y marcaba todos los de las 6:00 (29-dic-2026) */
const deOva = u => new Set(Object.entries((u && u.picks) || {}).filter(([, p]) => p && p.res == null).map(([k]) => k.split('/').pop()));
/* los de esta vuelta: 4, o hasta 6 si son repasos (5 juegos a la misma hora dejaban uno con la lectura de la mañana). El que no alcanza otra vuelta va primero */
function tanda(q, cupo) { let nv = 0; const l = orden(q).filter(z => z.toca === 'fresca' || nv++ < cupo), fr = l.filter(z => z.toca === 'fresca').length; return l.slice(0, Math.max(MAXV, Math.min(MAXF, fr))); }
async function pendientes(f, ahora) {
  const J = leer(f), hoy = Object.values(J.partidos).filter(z => z.n1 && dia(z.n1) === dia(ahora)).length, dias = [...new Set([ahora, ahora + 14 * H].map(T.diaJuego))], g = {};
  const l = C.LIGAS.filter(x => x.dep !== 'fut' ? PESO[x.dep] : GRANDES[x.slug]); let leidas = 0;
  await C.enFila(l.flatMap(x => dias.map(d => [x, d])), 5, async ([x, d]) => { const j = await C.callado(C.pedir(C.url.dia(x, d))); if (!j) return; leidas++; T.leerJuegos(j, x).forEach(z => { if (z.st === 'pre' && !z.anulado) g[z.key] = z; }); });
  if (!leidas) throw new Error('ESPN no contestó'); const ova = deOva(await C.callado(C.pedir(RAW + 'uno/uno-registro.json')));
  let q = Object.values(g).map(z => ({ g: z, ts: z.ts, falta: (z.ts - ahora) / H, toca: toca(z.ts, J.partidos[z.id], ahora, z.dep), ova: ova.has(String(z.id)), peso: z.dep === 'fut' ? GRANDES[z.slug] : PESO[z.dep] })).filter(z => z.toca);
  const total = q.length, cupo = Math.max(0, MAXD - hoy); q = tanda(q, cupo);
  const LG = q.length ? await C.callado(C.pedir(RAW + 'liga/liga.json')) : null, reg = q.length ? await K.registro() : null;
  const out = [], jg = {}; for (const z of q) { const jd = await jugadaDe(z.g), op = opciones(jd), ex = await K.expediente(z.g).catch(() => ({})); jg[z.g.id] = op.map(j => ({ k: clave(j), n: enK(z.g, j), p: Math.round(j.p * 1000) / 1000, c: Math.round(j.c), t: String(j.n).replace(/<[^>]+>/g, '') })); const s = await (z.g.dep === 'fut' ? datosFut(z.g) : datosUS(z.g)).catch(() => null); out.push({ id: z.g.id, deporte: z.g.dep, liga: z.g.liga, local: z.g.h.n, visita: z.g.a.n, empieza: new Date(z.ts).toLocaleString('es-US', { weekday: 'long', hour: 'numeric', minute: '2-digit' }), que: z.toca === 'nueva' ? 'escribir' : 'refrescar: mira alineación y bajas de última hora', antes: z.toca === 'fresca' ? J.partidos[z.g.id].l : undefined, datos: s, expediente: ex, modelo_OVA_quien_gana: modeloDe(((LG && LG.proximos) || []).find(y => String(y.ext) === String(z.g.id))), tu_record: K.record(reg, 1, z.g.dep), numeros_de_las_jugadas: Object.fromEntries(op.slice(0, 8).map(j => [clave(j), K.numeros(j, jd.i)]).filter(y => y[1])), jugadas: jg[z.g.id].map(j => j.k + ' = ' + j.n + ' (sale ' + Math.round(100 * j.p) + ' de 100, cuesta ' + j.c + ' centavos)') }); }
  try { fs.writeFileSync(f + '.jg', JSON.stringify(jg)); } catch (e) { }   /* para guardar el % con que lo escogió; no se sube */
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
/* el pick del agente 1: {j: clave, t: por qué, una frase} */
function revisaP(N, JG) {
  const m = []; Object.keys((N && N.partidos) || {}).forEach(id => { const p = N.partidos[id].p; if (p == null) return; const d = deClave(p.j), op = JG && JG[id]; if (!d) m.push(id + ' p: la clave «' + p.j + '» no existe'); else if (op && d.id !== 'ninguna' && !op.some(o => o.k === p.j)) m.push(id + ' p: «' + p.j + '» no está en sus jugadas');
    if (typeof p.t !== 'string' || p.t.trim().length < 15 || p.t.length > 170 || /%|\d\s?¢|[<>]|apuesta segura/i.test(p.t)) m.push(id + ' p.t: una frase de 15 a 170 letras, sin % ni precios'); }); return m;
}
const pickDe = (p, op) => { if (!p) return undefined; const d = deClave(p.j), o = (op || []).find(z => z.k === p.j) || {}; return Object.assign({ id: d.id, l: d.l, t: p.t }, o.p ? { p: o.p, c: o.c, n: o.t } : {}); };
/* ---------- el agente 2 ---------- */
/* ¿le toca atacarla? nueva (menos de 14 h), cambio (OVA ahora va por otro lado) o fresca (cerca del juego y la suya ya tiene rato) */
function tocaA(ts, z, id, ahora) { const f = ts - ahora; if (f < 6e5 || f > 14 * H) return ''; if (!z || !z.t) return 'nueva'; if (X.ladoJ(z.j.id) !== X.ladoJ(id) || z.v === 'pasa' && X.cubre(z.j.id, id)) return 'cambio';   /* también si dejó pasar «gana o empata» y ahora OVA necesita que gane */
  if (z.v === 'dato' && ahora - z.t > 4 * H) return 'fresca';   /* la paró por algo sin confirmar: se vuelve a mirar cada 4 horas */
  return cerca(ts, z.t, ahora) ? 'fresca' : ''; }
/* lo que dice el Modelo OVA contra el precio, en palabras (liga.json), y si ese modelo cuenta las bajas: el agente lo necesita para la duda */
function modeloDe(p) {
  const s = p && p.ps, a = s && s.mercado, b = s && s.modelo; if (!a || !b) return undefined; const n = [p.local, p.visita, 'el empate'], mx = v => v.indexOf(Math.max(...v)), i = mx(a), j = mx(b);
  return (i !== j ? 'el precio va con ' + n[i] + ' y el modelo le da más a ' + n[j] : Math.abs(a[i] - b[i]) <= 0.05 ? 'los dos ven casi lo mismo, con ' + n[i] + ' arriba' : 'los dos van con ' + n[i] + ', pero el modelo le da ' + (b[i] > a[i] ? 'más' : 'menos') + ' que el precio') + (p.dep === 'nba' ? '. El modelo cuenta las bajas' : p.dep === 'futbol' ? '. El modelo NO cuenta las bajas; el precio sí' : '');
}
/* las «Buen pick, pero caro» (28-dic-2026, pedido por Osvaldo): donde OVA no escoge ninguna y solo la frena el precio. Van detrás de las ★ y gastan del mismo tope */
function carasDe(x) { return (x.caras || []).map(z => ({ g: z.g, j: X.caraDe(z.d), cara: 1 })).filter(z => z.j && z.j.kal); }
async function ataca(f, ahora) {
  const LG = await C.callado(C.pedir(RAW + 'liga/liga.json')), pm = id => modeloDe(((LG && LG.proximos) || []).find(z => String(z.ext) === String(id)));
  const J = leer(f), hoy = Object.values(J.partidos).filter(z => z.n1 && dia(z.n1) === dia(ahora)).length, x = await C.mejorDeTodas(14, null, { caras: 1 }); let l = ((x.r && x.r.todas) || []).concat(carasDe(x)).map(z => ({ g: z.g, j: z.j, cara: z.cara, toca: tocaA(z.g.ts, J.partidos[z.g.id], z.j.id, ahora) })).filter(z => z.toca);
  const total = l.length, v = { fresca: 0, cambio: 1, nueva: 2 }; let nv = 0; l = l.sort((a, b) => v[a.toca] - v[b.toca] || !!a.cara - !!b.cara || a.g.ts - b.g.ts || b.j.p - a.j.p).filter(z => z.toca !== 'nueva' || nv++ < Math.max(0, MAXD - hoy)).slice(0, MAXA);
  const reg = l.length ? await K.registro() : null;
  const out = []; for (const z of l) { const g = z.g, ex = await K.expediente(g).catch(() => ({})), jd = await jugadaDe(g), s = await (g.dep === 'fut' ? datosFut(g) : datosUS(g)).catch(() => null), d = Math.round(z.j.c - 100 * z.j.p); out.push({ id: g.id, deporte: g.dep, liga: g.liga, local: g.h.n, visita: g.a.n, empieza: new Date(g.ts).toLocaleString('es-US', { weekday: 'long', hour: 'numeric', minute: '2-digit' }), clave: clave(z.j), jugada: enK(g, z.j), se_pierde_si: z.j.pierde, cara: z.cara ? 'OVA NO la escogió, solo por el precio: los datos van con ella. Ya se sabe que paga poco: eso no es razón. Busca lo que la puede tumbar hoy' : undefined, por_que_la_escogio_OVA: (z.j.f || []).map(r => r.t), en_contra_segun_OVA: (z.j.k || []).map(r => r.t), modelo_OVA_quien_gana: pm(g.id), precio: d <= -4 ? 'Kalshi la vende bastante más barata de lo que vale: casi siempre hay una noticia detrás, búscala' : 'normal', que: z.toca === 'nueva' ? 'atacar' : z.toca === 'cambio' ? 'OVA cambió de lado: atacar la nueva' : 'mirar otra vez: lo que quedó sin confirmar, alineación y bajas de última hora', antes: J.partidos[g.id] ? J.partidos[g.id].m : undefined, numeros_de_la_jugada: K.numeros(z.j, jd && jd.i), datos: s, expediente: ex, tu_record: K.record(reg, 2) }); }
  return { total, hoy, out };
}
function revisaA(N) {
  const m = [], tx = (k, t, a, b) => { if (typeof t !== 'string' || t.trim().length < a || t.length > b) m.push(k + ': texto de ' + a + ' a ' + b + ' letras'); else if (/%|\d\s?¢|apuesta segura/i.test(t)) m.push(k + ': sin % ni precios'); else if (/[<>]/.test(t)) m.push(k + ': sin < ni >'); };
  if (!N || !N.partidos || !Object.keys(N.partidos).length) return ['no trae partidos'];
  Object.keys(N.partidos).forEach(id => { const z = N.partidos[id], d = deClave(z.j); if (!/^\d{5,}$/.test(id)) m.push(id + ': el id es el de ESPN'); if (!d || d.id === 'ninguna') m.push(id + ' j: la clave de la jugada, como salió'); if (!/^(pasa|opinion|dato)$/.test(z.v || '')) m.push(id + ' v: pasa, opinion o dato'); tx(id + ' c', z.c, 10, 80); tx(id + ' m', z.m, 20, 200);
    if (!Array.isArray(z.d) || !z.d.length || z.d.length > 4) m.push(id + ' d: de 1 a 4 cosas revisadas'); else z.d.forEach((p, i) => { if (!Array.isArray(p) || p.length !== 2) m.push(id + ' d' + i + ': es [título, texto]'); else { tx(id + ' d' + i + ' título', p[0], 3, 32); tx(id + ' d' + i, p[1], 10, 220); } });
    /* una figura en duda es «Espera», no un «no» (29-dic-2026) */
    if (z.v === 'opinion' && /en duda|son duda|es duda|esperar a que|falta (saber|confirmar)|por confirmar|sin confirmar|puede no jugar/i.test(z.c + ' ' + z.m)) m.push(id + ' v: si la razón es que no se sabe si alguien juega, es «dato» (la app dice Espera). Si la razón es otra y ya es segura, dila en c y m sin la duda, que va en d');
    if (z.v === 'dato' && !(z.n || []).length) m.push(id + ' n: si la paras por un dato, pon de dónde salió'); (z.n || []).forEach((n, i) => { if (!/^https:\/\/[^\s"<>]+$/.test(n.u || '') || !n.f || n.f.length > 40) m.push(id + ' n' + i + ': fuente (f) y enlace https (u)'); }); if ((z.n || []).length > 4) m.push(id + ': hasta 4 enlaces'); });
  return m;
}
function juntaA(J, N, ahora) { Object.keys(J.partidos).forEach(k => { if (!(ahora - J.partidos[k].t < 4 * 24 * H)) delete J.partidos[k]; }); Object.keys(N.partidos).forEach(k => { const z = N.partidos[k], v = J.partidos[k]; J.partidos[k] = { t: ahora, n1: v && v.n1 || ahora, j: deClave(z.j), v: z.v, c: z.c, m: z.m, d: z.d, n: z.n || [] }; }); J.hecho = ahora; return J; }
function junta(J, N, ahora, JG) { Object.keys(J.partidos).forEach(k => { if (!(ahora - J.partidos[k].t < 4 * 24 * H)) delete J.partidos[k]; }); Object.keys(N.partidos).forEach(k => { const z = N.partidos[k], v = J.partidos[k]; J.partidos[k] = { t: ahora, n1: v && v.n1 && ahora - v.n1 < 15 * H ? v.n1 : ahora, l: z.l, f: z.f || { l: [], v: [] }, n: z.n || [], p: pickDe(z.p, JG && JG[k]) }; }); J.hecho = ahora; return J; }
if (require.main === module) (async () => {
  const [q, f, n] = process.argv.slice(2), ahora = process.env.AHORA ? Date.parse(process.env.AHORA) : Date.now();   /* AHORA=… solo para probar otra hora */
  if (process.env.AHORA) Date.now = () => ahora;
  if (q === 'pendientes') { const r = await pendientes(f, ahora); console.log(r.out.length ? JSON.stringify(r.out, null, 1) : 'NADA'); console.log('(' + r.total + ' tocan · ' + r.out.length + ' en esta vuelta · ' + r.hoy + ' lecturas nuevas hoy de ' + MAXD + ')'); }
  else if (q === 'guarda') { const N = JSON.parse(fs.readFileSync(n, 'utf8')), JG = (() => { try { return JSON.parse(fs.readFileSync(f + '.jg', 'utf8')); } catch (e) { return null; } })(), m = revisa(N).concat(revisaP(N, JG)); if (m.length) { console.log('NO GUARDÉ:\n- ' + m.join('\n- ')); process.exit(1); } fs.writeFileSync(f, JSON.stringify(junta(leer(f), N, ahora, JG), null, 1)); console.log('Guardado: ' + Object.keys(N.partidos).length); }
  else if (q === 'ataca') { const r = await ataca(f, ahora); console.log(r.out.length ? JSON.stringify(r.out, null, 1) : 'NADA'); console.log('(' + r.total + ' tocan · ' + r.out.length + ' en esta vuelta · ' + r.hoy + ' nuevas hoy de ' + MAXD + ')'); }
  else if (q === 'guardaA') { const N = JSON.parse(fs.readFileSync(n, 'utf8')), m = revisaA(N); if (m.length) { console.log('NO GUARDÉ:\n- ' + m.join('\n- ')); process.exit(1); } fs.writeFileSync(f, JSON.stringify(juntaA(leer(f), N, ahora), null, 1)); console.log('Guardado: ' + Object.keys(N.partidos).length); }
  else { console.log('uso: pendientes lecturas.json | guarda lecturas.json nuevas.json | ataca ataques.json | guardaA ataques.json nuevas.json'); process.exit(1); }
})().catch(e => { console.log('FALLÓ: ' + e.message); process.exit(1); });
module.exports = { opciones, jugadaDe, enK, carasDe, datosFut, datosUS, GRANDES, PESO, toca, tocaA, orden, tanda, deOva, revisa, revisaP, revisaA, modeloDe, junta, juntaA, deClave, clave, MAXV, MAXF, MAXD, MAXA };
