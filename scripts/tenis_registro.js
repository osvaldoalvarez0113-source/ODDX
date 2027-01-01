'use strict';
/* EL RÉCORD DE TENIS EN LA PORTADA (1-ene-2027, pedido por Osvaldo: «el tenis empezó y no me sale abajo para medir el %»).
   Lo llama uno_registro.js en cada vuelta de la liga. Guarda la jugada de OVA en tenis (quién gana) con la misma regla que la pantalla del partido
   (partidotenis.js → decide): precio de Kalshi, 55% o más, 75¢ o menos y hasta 3¢ sobre su %. Solo entra si está en «si», o sea, si la app dice que se juega.
   - El partido, el % del modelo y el resultado salen de la liga (liga-registro.json); el precio, de la rama kalshi (kalshi-tenis.json).
   - El % es el de tenis.js (analisis): Kalshi sin margen + 5% del modelo. Los nombres se cruzan con las mismas reglas (hay prueba que compara las dos copias).
   - Se reescribe hasta que empieza y se borra si ya no se sostiene. Después no se toca.
   - Va APARTE (R.ten): no cuenta en «todo», ni en «Ayer OVA acertó», ni en los últimos 7 días, ni en Las top.
   La semilla (tenis-semilla.json) son los partidos del 31-dic-2026, con el precio de las velas de Kalshi de justo antes de empezar: se pone una sola vez y cada fila lleva rec: 1. */
const fs = require('fs'), path = require('path'), T = require('../modelo-tenis.js'), PT = require('../partidotenis.js');
const VENTANA = 6 * 36e5, FRESCO = 45 * 6e4, LAM_M = 0.05;
const apellido = s => { const p = T.normNombre(s).split(' '); return p[p.length - 1] || ''; };
const mismoJ = (n1, n2) => { const a = T.normNombre(n1), b = T.normNombre(n2); return !!a && (apellido(a) === apellido(b) || a.split(' ').sort().join(' ') === b.split(' ').sort().join(' ') || dentro(a, b) || dentro(b, a)); };
const dentro = (x, y) => { const s = x.split(' '), l = y.split(' '); return s.length >= 2 && s.length < l.length && s[0] === l[0] && s.every(z => l.includes(z)); };
/* el precio de Kalshi de ese partido, con A = local */
function kalshiDe(it, KAL) {
  const a = apellido(it.local), b = apellido(it.visita); if (!a || !b || a === b) return null;
  const d0 = Date.parse(new Date(it.ts).toISOString().slice(0, 10)), nA = it.local, nB = it.visita;
  const g = (KAL || []).find(x => Math.abs(Date.parse(x.d) - d0) <= 864e5 && x.e.length === 2 && ((mismoJ(x.e[0].n, nA) && mismoJ(x.e[1].n, nB)) || (mismoJ(x.e[1].n, nA) && mismoJ(x.e[0].n, nB))));
  if (!g) return null;
  const der = mismoJ(g.e[0].n, nA) && mismoJ(g.e[1].n, nB), eA = der ? g.e[0] : g.e[1], eB = der ? g.e[1] : g.e[0];
  return { cA: eA.c, cB: eB.c, pA: Math.min(Math.max((eA.c + 100 - eB.c) / 200, 0.01), 0.99) };
}
/* la jugada de un partido, o null si la app no la da */
function jugada(it, KAL, visto) {
  const m = it.p && it.p.modelo, k = kalshiDe(it, KAL); if (!m || !(m[0] > 0) || !k) return null;
  const lg = x => Math.log(x / (1 - x)), cl = x => Math.min(Math.max(x, 0.01), 0.99), pG = 1 / (1 + Math.exp(-((1 - LAM_M) * lg(cl(k.pA)) + LAM_M * lg(cl(m[0])))));
  const favA = pG >= 0.5, d = PT.decide({ k, favA, pFav: Math.max(pG, 1 - pG) }); if (d.est !== 'si') return null;
  return { key: 'ten/' + it.ext, dep: 'ten', ts: it.ts, par: it.local + ' – ' + it.visita, t: 'Gana ' + (favA ? it.local : it.visita), lado: favA ? 'L' : 'V', l: null, p: Math.round(d.p * 1000) / 1000, c: Math.round(d.c), kal: true, dice: 'si', visto, res: null };
}
/* una vuelta: R.ten queda al día. items = lo de la liga, K = kalshi-tenis.json */
function vuelta(R, items, K, ahora, semilla) {
  if (!R.ten) { R.ten = {}; (semilla || []).forEach(f => { R.ten[f.key] = Object.assign({}, f); }); }
  const gen = K && Date.parse(K.generado), al = gen && ahora - gen < 2 * 36e5; let puso = 0, quito = 0, cal = 0;
  const l = (Array.isArray(items) ? items : Object.values(items || {})).filter(it => it && it.dep === 'tenis');
  l.forEach(it => {
    const key = 'ten/' + it.ext, v = R.ten[key];
    /* la liga solo refresca el % mientras ESPN dice que no ha empezado: si lleva rato sin refrescar, ya se juega y ese precio no vale */
    if (!it.res && it.ts > ahora) { if (al && it.ts - ahora <= VENTANA && ahora - ((it.t || {}).modelo || 0) < FRESCO) { const f = jugada(it, K.juegos, ahora); if (f) { R.ten[key] = f; puso++; } else if (v && kalshiDe(it, K.juegos)) { delete R.ten[key]; quito++; } } return; }
    if (v && v.res == null && it.res) { v.res = it.res === 'L' ? (v.lado === 'L' ? 1 : 0) : it.res === 'A' ? (v.lado === 'V' ? 1 : 0) : 'x'; cal++; }
  });
  Object.values(R.ten).forEach(v => { if (v.res == null && ahora - v.ts > 4 * 864e5) { v.res = 'x'; cal++; } });
  return { puso, quito, cal };
}
/* lo que lee la portada: los mismos 7 días de Houston que los demás deportes, y todo lo que lleva */
function resumen(R, ahora, suma, DIA) {
  const l = Object.values(R.ten || {}), des = DIA(ahora - 6 * 864e5), s = suma(l.filter(p => DIA(p.ts) >= des && p.ts <= ahora));
  return { sem: { n: s.n, si: s.si, esp: s.esp }, todo: suma(l), abiertos: l.filter(p => p.res == null).length };
}
const lee = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
async function correr(R, ahora, pedir) {
  const RR = 'https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/';
  const L = lee(path.join(process.env.LIGA_DIR || '/tmp/liga', 'liga-registro.json')) || await pedir(RR + 'liga/liga-registro.json?v=' + ahora), K = await pedir(RR + 'kalshi/kalshi-tenis.json?v=' + ahora).catch(() => null);
  return vuelta(R, (L && L.items) || [], K, ahora, lee(path.join(__dirname, 'tenis-semilla.json')) || []);
}
module.exports = { jugada, kalshiDe, mismoJ, vuelta, resumen, correr, VENTANA };
