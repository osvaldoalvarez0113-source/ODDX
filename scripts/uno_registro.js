'use strict';
/* EL RÉCORD DE OVA UNO (pedido por Osvaldo el 17-dic-2026: «que OVA Uno guarde sus picks él solo, por deporte, y ver cuántos acierta»).
   Lo corre la liga cada 30 minutos (liga.yml). Usa la misma regla que la app (calculadora.js → mejorDeTodas y decide), con los mismos precios de Kalshi.
   1. Juegos que empiezan en las próximas 6 horas: guarda la jugada que la app da en ese momento. Cada corrida la vuelve a escribir hasta que el juego empieza;
      así queda la última antes de empezar (con la alineación y las bajas ya fuera). Si ya no se sostiene, se borra. Una vez empezado, no se toca.
      (20-dic-2026: antes eran 75 minutos y, si GitHub se saltaba una corrida de la liga, ese juego no quedaba en el récord. Con 6 horas ya está guardado
      desde temprano; si falla la última vuelta, queda la de la vuelta anterior.)
   2. Califica los que ya terminaron con el marcador de ESPN (uno.js → nota: a 90 minutos en fútbol; total igual a la línea entera = no cuenta).
   3. Resume por deporte, por tipo de jugada, por tramo de %, y «la mejor de cada día» (C.escoger en modo aciertos: la más probable de 70¢ o menos de ese día, solo días ya terminados).
   4. La hembra del día (19-dic-2026): guarda aparte, en «hem», cada no favorito de 40 a 50% que Kalshi vende a su % o menos (C.esHembra) en los juegos por empezar,
      para ver con juegos de verdad si gana lo que dice. No cuenta en «todo»: no es una jugada de la regla.
   La ◆ Equilibrada (23-dic-2026) va igual, aparte, en «eq»: la que da C.equilibrada en cada juego por empezar. Tampoco cuenta en «todo».
   La que más sale (24-dic-2026, fútbol, NBA, NHL y NFL, cuando OVA no escoge ninguna) va igual, en «mas»: la que da C.masSale.
   Los agentes (24-dic-2026, rama lecturas): a cada jugada de OVA se le anota qué decían antes del juego (fi: 'si' los tres de acuerdo, 'div' dividido, 'es' la paran por un dato) con la misma
      función de la app (lector.js → filtros), y en «ag» va el pick propio del agente 1. No cambian qué jugada se guarda: con unas 200 se verá si las que paran fallan más.
   Las top (30-dic-2026): de esas mismas, las 5 al día que enseña Hoy (top.js → elige), con la marca tp en la fila. No son jugadas nuevas.
   Tenis (1-ene-2027) va aparte, en «ten» (tenis_registro.js): su tarjeta en la portada lee uno.json → ten.sem. No cuenta en «todo».
   5. Aparte, el historial fijo (historial_fijo.js, 21-dic-2026): anota sin borrar nunca cada jugada que sale, cambia o se retira. Si falla, el récord sigue igual.
   Uso: node scripts/uno_registro.js carpeta   (escribe uno-registro.json, todo, y uno.json, lo que lee la app, en la rama «uno») */
const fs = require('fs'), path = require('path'), f0 = global.fetch;
/* en el teléfono valores-nba.json se pide al mismo sitio; aquí se lee del repo */
global.fetch = (u, o) => /^valores-nba\.json/.test(String(u)) ? Promise.resolve(new Response(fs.readFileSync(path.join(__dirname, '../valores-nba.json')))) : f0(u, o);
const C = require('../calculadora.js'), T = require('../tiempo.js'), U = require('../uno.js'), HF = require('./historial_fijo.js'), LX = require('../lector.js'), TP = require('../top.js'), TN = require('./tenis_registro.js');
const RAMA = 'https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/lecturas/', idE = k => k.slice(k.lastIndexOf('/') + 1), leeA = async n => { const j = await C.callado(C.pedir(RAMA + n + '?v=' + Date.now())); return (j && j.partidos) || {}; };
const DIR = process.argv[2] || '.', REG = path.join(DIR, 'uno-registro.json'), VENTANA = 6 * 36e5, DIA = ts => new Date(ts - 6 * 36e5).toISOString().slice(0, 10);   /* día de Houston */
/* el lado de una fila guardada (uno.js → ladoDe) en los lados de lector.js → ladoJ */
const ladoUno = z => ({ L: 'L', ML: 'L', PL: 'L', LE: 'L', V: 'V', MV: 'V', PV: 'V', VE: 'V', M: '+', A: '+', N: '-', NA: '-', H: '+h', GL: '+L', GV: '+V', UL: '-L', UV: '-V' })[z] || z;
const leer = () => { let R; try { R = JSON.parse(fs.readFileSync(REG, 'utf8')); } catch (e) { R = { desde: Date.now(), picks: {} }; } if (!R.hem) R.hem = {}; if (!R.eq) R.eq = {}; if (!R.mas) R.mas = {}; if (!R.ag) R.ag = {}; if (!R.car) R.car = {}; if (!R.mu) R.mu = {}; if (!R.ms) R.ms = {}; return R; };

/* la jugada como se guarda: lo mínimo para calificar y enseñar */
function fila(g, j, once, ahora) {
  const z = U.ladoDe(j), r = U.respuesta(j, { dep: g.dep, ts: g.ts, once }, false, ahora); if (!z) return null;
  return { key: g.key, dep: g.dep, liga: g.liga, ts: g.ts, par: U.quienes(g), t: j.n.replace(/<[^>]+>/g, ''), lado: z[0], l: z[1] == null ? null : z[1], p: Math.round(j.p * 1000) / 1000, c: Math.round(j.c), kal: !!j.kal, v: Math.round(C.valorDe(j) * 1000) / 1000, f: (j.f || []).length, k: (j.k || []).length, dice: r.k, visto: ahora, res: null };
}
/* {n, si, esp} de una lista ya calificada (sin los que no cuentan) */
function suma(l) { const f = l.filter(p => p.res === 0 || p.res === 1); return { n: f.length, si: f.reduce((s, p) => s + p.res, 0), esp: Math.round(f.reduce((s, p) => s + p.p, 0) * 10) / 10, var: Math.round(f.reduce((s, p) => s + p.p * (1 - p.p), 0) * 100) / 100 }; }
/* tipo de jugada por su lado (uno.js → ladoDe). En fútbol GL/GV es «X mete gol / 2 o más»; en EE. UU., puntos de un equipo */
const TIPOS = ['gana', 'doble', 'total', 'ambos', 't1', 'equipo', 'hand'];
function tipoDe(p) { const z = p.lado; return z === 'L' || z === 'V' ? 'gana' : z === 'LE' || z === 'VE' ? 'doble' : z === 'M' || z === 'N' ? 'total' : z === 'A' || z === 'NA' ? 'ambos' : z === 'H' ? 't1' : /^(GL|GV|UL|UV)$/.test(z) ? 'equipo' : /^(ML|MV|PL|PV)$/.test(z) ? 'hand' : null; }
/* tramo de % con el que salió: [desde, hasta) */
const TRAMOS = [[0.55, 0.6], [0.6, 0.65], [0.65, 0.7], [0.7, 0.75], [0.75, 1.01]], tramoDe = p => TRAMOS.findIndex(t => p.p >= t[0] - 1e-9 && p.p < t[1]);
/* lo que lee la app: por deporte, por tipo, por tramo, la mejor de cada día, las de punto verde, la hembra y las últimas 15 */
/* lo que dijeron los agentes. Las de antes del 30-dic-2026 se guardaron como «de acuerdo» aunque el agente 1 cubriera el empate: aquí se cuentan a medias sin tocar la fila */
const idUno = z => ({ LE: 'LX', VE: 'XV' })[z] || z, fiDe = (R, p) => { const a = p.fi === 'si' && R.ag && R.ag[p.key]; return a && LX.cubre(idUno(a.lado), p.lado) ? 'med' : p.fi; };
function resumen(R, ahora) {
  const l = Object.values(R.picks), dep = {}, dias = {}, mejor = [], tipo = {}, hem = Object.values(R.hem || {}), eq = Object.values(R.eq || {}), mas = Object.values(R.mas || {}), ag = Object.values(R.ag || {}), car = Object.values(R.car || {}), FI = (k, de) => { const x = (de || l).filter(p => fiDe(R, p) === k); return Object.assign(suma(x), { abiertos: x.filter(p => p.res == null).length }); };
  ['fut', 'nba', 'nhl', 'nfl', 'mlb'].forEach(d => { const s = suma(l.filter(p => p.dep === d)); if (s.n || l.some(p => p.dep === d)) dep[d] = Object.assign(s, { abiertos: l.filter(p => p.dep === d && p.res == null).length }); });
  TIPOS.forEach(t => { const s = suma(l.filter(p => tipoDe(p) === t)); if (s.n) tipo[t] = s; });
  const tramo = TRAMOS.map((t, i) => Object.assign(suma(l.filter(p => tramoDe(p) === i)), { de: t[0] }));
  l.forEach(p => { (dias[DIA(p.ts)] = dias[DIA(p.ts)] || []).push(p); });
  Object.keys(dias).sort().forEach(d => { const x = dias[d]; if (x.some(p => p.res == null) || d >= DIA(ahora)) return; const e = C.escoger(x.filter(p => p.res !== 'x').map(p => ({ g: { key: p.key }, j: p })), true); if (e) mejor.push(e.mejor.j); });
  const fin = l.filter(p => p.res === 0 || p.res === 1).sort((a, b) => b.ts - a.ts);
  return { hecho: ahora, desde: R.desde, todo: suma(l), dep, tipo, tramo, mejor: suma(mejor), verde: suma(l.filter(p => p.dice === 'si')), hembra: Object.assign(suma(hem), { abiertos: hem.filter(p => p.res == null).length }), equi: Object.assign(suma(eq), { abiertos: eq.filter(p => p.res == null).length }), mas: Object.assign(suma(mas), { abiertos: mas.filter(p => p.res == null).length }), caro: Object.assign(suma(car), { abiertos: car.filter(p => p.res == null).length, fil: { si: FI('si', car), div: FI('div', car), es: FI('es', car), med: FI('med', car) } }), fil: { si: FI('si'), div: FI('div'), es: FI('es'), med: FI('med') }, agente: Object.assign(suma(ag), { abiertos: ag.filter(p => p.res == null).length }), muse: museDe(R), top: TP.resumen(l, ahora), abiertos: l.filter(p => p.res == null).length,
    ayer: ayerDe(l, ahora), siete: sieteDe(l, ahora), semdep: semDep(l, ahora), ten: TN.resumen(R, ahora, suma, DIA), semana: suma(l.filter(p => p.ts > ahora - 7 * 864e5 && p.ts <= ahora)),
    ult: fin.slice(0, 15).map(p => ({ t: p.t, par: p.par, dep: p.dep, ts: p.ts, p: p.p, c: p.c, res: p.res, fin: p.fin })), prox: l.filter(p => p.res == null).sort((a, b) => a.ts - b.ts).slice(0, 10).map(p => ({ t: p.t, par: p.par, dep: p.dep, ts: p.ts, p: p.p, c: p.c, dice: p.dice })) };
}
/* Muse (rama muse): su jugada, su % y su precio de antes del juego. con/dis = cuando fue con la ★ de OVA y cuando no, en los mismos juegos */
function filaMuse(z, k) { const j = z && z[k || 'j'], l = j && j.id !== 'ninguna' && j.p ? U.ladoDe({ id: j.id, l: j.l }) : null; return l ? { key: z.key, dep: z.dep, liga: z.liga, ts: z.ts, par: z.par, t: j.n, id: j.id, lado: l[0], l: l[1] == null ? null : l[1], p: j.p, c: j.c, dice: 'mu', fin1: z.fin, sl: z.sl ? 1 : 0, visto: z.t, res: null } : null; }
function museDe(R) {
  const l = Object.values(R.mu || {}), ok = p => p && (p.res === 0 || p.res === 1), jun = l.filter(p => ok(p) && ok(R.picks[p.key])), q = x => ({ n: x.length, muse: x.reduce((s, p) => s + p.res, 0), ova: x.reduce((s, p) => s + R.picks[p.key].res, 0) });
  return Object.assign(suma(l), { abiertos: l.filter(p => p.res == null).length, sello: Object.assign(suma(l.filter(p => p.sl)), { abiertos: l.filter(p => p.sl && p.res == null).length }), sola: suma(Object.values(R.ms || {})), con: q(jun.filter(p => p.o === 'si')), dis: q(jun.filter(p => p.o !== 'si')) });
}
/* los últimos 7 días de Houston (de más viejo a hoy) y cada deporte en esos 7 días, para la portada (21-dic-2026) */
function sieteDe(l, ahora) {
  const out = [];
  for (let i = 6; i >= 0; i--) { const d = DIA(ahora - i * 864e5), x = l.filter(p => DIA(p.ts) === d && p.res !== 'x'); out.push(Object.assign(suma(x), { dia: d, abiertos: x.filter(p => p.res == null).length })); }
  return out;
}
function semDep(l, ahora) {
  const des = DIA(ahora - 6 * 864e5), o = {};
  ['fut', 'nba', 'nhl', 'nfl', 'mlb'].forEach(d => { const s = suma(l.filter(p => p.dep === d && DIA(p.ts) >= des && p.ts <= ahora)); if (s.n) o[d] = { n: s.n, si: s.si, esp: s.esp }; });
  return o;
}
/* el día de ayer (Houston) para la portada: cuántas acertó y una bolita por jugada, en orden de hora (1 sí, 0 no, null todavía sin calificar) */
function ayerDe(l, ahora) {
  const d = DIA(ahora - 864e5), x = l.filter(p => DIA(p.ts) === d && p.res !== 'x').sort((a, b) => a.ts - b.ts);
  return Object.assign(suma(x), { dia: d, r: x.map(p => p.res === 0 || p.res === 1 ? p.res : null),
    l: x.map(p => ({ t: p.t, par: p.par, dep: p.dep, ts: p.ts, p: p.p, c: p.c, res: p.res === 0 || p.res === 1 ? p.res : null, fin: p.fin || null })) });   /* la lista, para abrirla en la portada */
}
async function calificar(R, ahora) {
  const ab = Object.values(R.picks).concat(Object.values(R.hem || {}), Object.values(R.eq || {}), Object.values(R.mas || {}), Object.values(R.ag || {}), Object.values(R.car || {}), Object.values(R.mu || {}), Object.values(R.ms || {})).filter(p => p.res == null && ahora - p.ts > 90 * 6e4), q = {}; let n = 0;
  ab.forEach(p => { q[p.key.slice(0, p.key.lastIndexOf('/')) + '|' + T.diaJuego(p.ts)] = 1; });
  const g = {}; await C.enFila(Object.keys(q), 4, async k => { const [s, d] = k.split('|'), l = C.LIGAS.find(x => x.k === s); if (l) T.leerJuegos(await C.pedir(C.url.dia(l, d)), l).forEach(x => { g[x.key] = x; }); });
  ab.forEach(p => { const x = g[p.key]; if (x && x.st === 'post') { const r = U.nota(p, x); if (r != null) { p.res = r; p.fin = (x.dep === 'fut' ? [x.h, x.a] : [x.a, x.h]).map(e => e.sc).join('–'); n++; } }
    else if (ahora - p.ts > 4 * 864e5) { p.res = 'x'; p.fin = 'sin final'; n++; } });   /* 4 días sin final: suspendido */
  return n;
}
async function correr(ahora) {
  const R = leer(), x = await C.mejorDeTodas(VENTANA / 36e5, null, { caras: 1 }), nuevos = {}; let puso = 0, quito = 0;
  /* 25-dic-2026: si a Kalshi le faltó contestar algo de ese juego, lo guardado hace menos de 2 horas no se cambia ni se borra */
  const quieto = (k, v) => !!(v && x.corta && x.corta[k] && ahora - v.visto < 72e5);
  const [A1, A2] = await Promise.all([leeA('lecturas.json'), leeA('ataques.json')]);
  ((x.r && x.r.todas) || []).forEach(z => { const f = fila(z.g, z.j, z.once, ahora); if (!f) return; nuevos[f.key] = f; const i = idE(f.key), fi = LX.filtros({ j: z.j, est: 'si' }, A1[i], A2[i]); if (fi) { f.fi = fi.r; f.a1 = fi.a1.k; f.a2 = fi.a2.k; } });
  Object.keys(x.ve || {}).forEach(k => { const v = R.picks[k]; if (v && v.ts > ahora && !nuevos[k] && !quieto(k, v)) { delete R.picks[k]; quito++; } });   /* ya no se sostiene */
  Object.values(nuevos).forEach(f => { const v = R.picks[f.key]; if (!v || v.ts > ahora && !quieto(f.key, v)) { R.picks[f.key] = f; puso++; } });
  /* las top (top.js): se marcan las que siguen abiertas; la que ya empezó guarda su marca */
  TP.marca(Object.values(R.picks).map(p => { if (p.ts > ahora) p.duda = p.fi === 'es' ? 1 : 0; return p; }), ahora);
  /* la hembra: la misma vuelta de antes de empezar; si ya no es hembra (subió de precio o pasó de 50%), se quita */
  const hn = {}; (x.hems || []).forEach(z => { const f = fila(z.g, z.j, null, ahora); if (f) { f.dice = 'hem'; hn[f.key] = f; } });
  Object.keys(R.hem).forEach(k => { const v = R.hem[k]; if (v.ts > ahora && x.ve && x.ve[k] && !hn[k] && !quieto(k, v)) delete R.hem[k]; });
  Object.values(hn).forEach(f => { const v = R.hem[f.key]; if (!v || v.ts > ahora) R.hem[f.key] = f; });
  /* la equilibrada: igual que la hembra */
  const en = {}; (x.eqs || []).forEach(z => { const f = fila(z.g, z.j, z.once, ahora); if (f) en[f.key] = f; });
  Object.keys(R.eq).forEach(k => { const v = R.eq[k]; if (v.ts > ahora && x.ve && x.ve[k] && !en[k] && !quieto(k, v)) delete R.eq[k]; });
  Object.values(en).forEach(f => { const v = R.eq[f.key]; if (!v || v.ts > ahora) R.eq[f.key] = f; });
  /* la que más sale (fútbol, cuando OVA no escoge ninguna): igual, aparte, y tampoco cuenta en «todo» */
  const mn = {}; (x.mas || []).forEach(z => { const f = fila(z.g, z.j, null, ahora); if (f) { f.dice = 'mas'; mn[f.key] = f; } });
  Object.keys(R.mas).forEach(k => { const v = R.mas[k]; if (v.ts > ahora && x.ve && x.ve[k] && !mn[k] && !quieto(k, v)) delete R.mas[k]; });
  Object.values(mn).forEach(f => { const v = R.mas[f.key]; if (!v || v.ts > ahora) R.mas[f.key] = f; });
  /* la buena pero cara (28-dic-2026, donde OVA no escoge y solo la frena el precio): igual, aparte, con lo que dijeron los agentes */
  const cn = {}; (x.caras || []).forEach(z => { const j = LX.caraDe(z.d); if (!j || !j.kal) return; const f = fila(z.g, j, z.once, ahora); if (!f) return; f.dice = 'caro'; const i = idE(f.key), fi = LX.filtros({ j, est: 'si' }, A1[i], A2[i]); if (fi) { f.fi = fi.r; f.a1 = fi.a1.k; f.a2 = fi.a2.k; } cn[f.key] = f; });
  Object.keys(R.car).forEach(k => { const v = R.car[k]; if (v.ts > ahora && x.ve && x.ve[k] && !cn[k] && !quieto(k, v)) delete R.car[k]; });
  Object.values(cn).forEach(f => { const v = R.car[f.key]; if (!v || v.ts > ahora && !quieto(f.key, v)) R.car[f.key] = f; });
  /* el pick propio del agente 1, con el % y el precio de cuando lo escogió; escoja o no OVA ese juego */
  Object.values(x.jg || {}).forEach(({ g }) => { const p = (A1[idE(g.key)] || {}).p, v = R.ag[g.key]; if (v && v.ts <= ahora) return; delete R.ag[g.key]; if (!p || p.id === 'ninguna' || !p.p) return; const f = fila(g, { id: p.id, l: p.l, n: p.n || p.id, p: p.p, c: p.c, kal: true }, null, ahora); if (f) { f.dice = 'ag'; R.ag[g.key] = f; } });
  /* Muse: se escribe hasta que empieza y se anota si iba con la ★ de OVA (por lado). Lo que leyó después de empezar no entra */
  const MJ = await C.callado(C.pedir(RAMA.replace('/lecturas/', '/muse/') + 'muse.json?v=' + Date.now()));
  [['mu', 'j'], ['ms', 's']].forEach(([D, k]) => Object.values((MJ && MJ.juegos) || {}).forEach(z => { const v = R[D][z.key], f = z.t < z.ts ? filaMuse(z, k) : null; if (v && (v.res != null || v.ts <= ahora)) return; if (!f) { if (z.ts > ahora) delete R[D][z.key]; return; } R[D][z.key] = f; }));   /* ms = la que escogió sola, antes de ver a nadie */
  Object.values(R.mu).forEach(f => { if (f.res != null || f.ts <= ahora && f.o) return; const v = R.picks[f.key]; f.o = v ? (v.lado === f.lado && v.l === f.l || LX.ladoJ(f.id) === ladoUno(v.lado) && !LX.cubre(f.id, v.lado) ? 'si' : 'no') : 'nada'; });
  /* tenis: si algo falla, el récord de los demás sigue igual */
  try { const t = await TN.correr(R, ahora, u => C.pedir(u)), s = TN.resumen(R, ahora, suma, DIA); console.log('Tenis (aparte): guardé ' + t.puso + ' · quité ' + t.quito + ' · califiqué ' + t.cal + ' · ' + s.todo.si + ' de ' + s.todo.n + ', abiertas ' + s.abiertos); } catch (e) { console.log('::warning::Tenis, récord: falló ' + e.message); }
  const cal = await calificar(R, ahora), res = resumen(R, ahora);
  fs.writeFileSync(REG, JSON.stringify(R)); fs.writeFileSync(path.join(DIR, 'uno.json'), JSON.stringify(res));
  console.log('OVA Uno récord: miré ' + x.juegos + ' juegos que empiezan en 6 horas (a ' + Object.keys(x.corta || {}).length + ' les faltó algo de Kalshi) · guardé ' + puso + ' · quité ' + quito + ' · califiqué ' + cal + ' · total ' + res.todo.si + ' de ' + res.todo.n + ' (esperaba ' + res.todo.esp + ') · abiertos ' + res.abiertos + ' · equilibrada ' + res.equi.si + ' de ' + res.equi.n + ', abiertas ' + res.equi.abiertos + ' · la que más sale ' + res.mas.si + ' de ' + res.mas.n + ', abiertas ' + res.mas.abiertos + ' · tres de acuerdo ' + res.fil.si.si + ' de ' + res.fil.si.n + ', dividido ' + res.fil.div.si + ' de ' + res.fil.div.n + ', la paran ' + res.fil.es.si + ' de ' + res.fil.es.n + ' · buenas pero caras ' + res.caro.si + ' de ' + res.caro.n + ', abiertas ' + res.caro.abiertos + ' · agente ' + res.agente.si + ' de ' + res.agente.n + ', abiertas ' + res.agente.abiertos);
  try { const h = await HF.vuelta(DIR, { p: nuevos, h: hn }, x.ve, calificar, Date.now()); console.log('Historial fijo: ' + h.nuevas + ' líneas nuevas · ' + h.resultados + ' resultados · motor ' + h.ver); }
  catch (e) { console.log('::warning::Historial fijo: falló ' + e.message); }
}
if (require.main === module) correr(Date.now()).catch(e => { console.log('OVA Uno récord: falló', e.message); process.exit(1); });
module.exports = { filaMuse, museDe, ladoUno, fila, suma, resumen, ayerDe, sieteDe, semDep, VENTANA, calificar, DIA, tipoDe, tramoDe, TRAMOS };
