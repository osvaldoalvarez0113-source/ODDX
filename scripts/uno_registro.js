'use strict';
/* EL RÉCORD DE OVA UNO (pedido por Osvaldo el 17-dic-2026: «que OVA Uno guarde sus picks él solo, por deporte, y ver cuántos acierta»).
   Lo corre la liga cada 30 minutos (liga.yml). Usa la misma regla que la app (calculadora.js → mejorDeTodas y decide), con los mismos precios de Kalshi.
   1. Juegos que empiezan en los próximos 75 minutos: guarda la jugada que la app da en ese momento. Cada corrida la vuelve a escribir hasta que el juego empieza;
      así queda la última antes de empezar (con la alineación y las bajas ya fuera). Si ya no se sostiene, se borra. Una vez empezado, no se toca.
   2. Califica los que ya terminaron con el marcador de ESPN (uno.js → nota: a 90 minutos en fútbol; total igual a la línea entera = no cuenta).
   3. Resume por deporte y «la mejor de cada día» (C.escoger con las jugadas de ese día, solo días ya terminados).
   Uso: node scripts/uno_registro.js carpeta   (escribe uno-registro.json, todo, y uno.json, lo que lee la app, en la rama «uno») */
const fs = require('fs'), path = require('path'), f0 = global.fetch;
/* en el teléfono valores-nba.json se pide al mismo sitio; aquí se lee del repo */
global.fetch = (u, o) => /^valores-nba\.json/.test(String(u)) ? Promise.resolve(new Response(fs.readFileSync(path.join(__dirname, '../valores-nba.json')))) : f0(u, o);
const C = require('../calculadora.js'), T = require('../tiempo.js'), U = require('../uno.js');
const DIR = process.argv[2] || '.', REG = path.join(DIR, 'uno-registro.json'), VENTANA = 75 * 6e4, DIA = ts => new Date(ts - 6 * 36e5).toISOString().slice(0, 10);   /* día de Houston */
const leer = () => { try { return JSON.parse(fs.readFileSync(REG, 'utf8')); } catch (e) { return { desde: Date.now(), picks: {} }; } };

/* la jugada como se guarda: lo mínimo para calificar y enseñar */
function fila(g, j, once, ahora) {
  const z = U.ladoDe(j), r = U.respuesta(j, { dep: g.dep, ts: g.ts, once }, false, ahora); if (!z) return null;
  return { key: g.key, dep: g.dep, liga: g.liga, ts: g.ts, par: U.quienes(g), t: j.n.replace(/<[^>]+>/g, ''), lado: z[0], l: z[1] == null ? null : z[1], p: Math.round(j.p * 1000) / 1000, c: Math.round(j.c), kal: !!j.kal, v: Math.round(C.valorDe(j) * 1000) / 1000, f: j.f.length, k: j.k.length, dice: r.k, visto: ahora, res: null };
}
/* {n, si, esp} de una lista ya calificada (sin los que no cuentan) */
function suma(l) { const f = l.filter(p => p.res === 0 || p.res === 1); return { n: f.length, si: f.reduce((s, p) => s + p.res, 0), esp: Math.round(f.reduce((s, p) => s + p.p, 0) * 10) / 10, var: Math.round(f.reduce((s, p) => s + p.p * (1 - p.p), 0) * 100) / 100 }; }
/* lo que lee la app: por deporte, la mejor de cada día, las de punto verde y las últimas 15 */
function resumen(R, ahora) {
  const l = Object.values(R.picks), dep = {}, dias = {}, mejor = [];
  ['fut', 'nba', 'nhl', 'nfl', 'mlb'].forEach(d => { const s = suma(l.filter(p => p.dep === d)); if (s.n || l.some(p => p.dep === d)) dep[d] = Object.assign(s, { abiertos: l.filter(p => p.dep === d && p.res == null).length }); });
  l.forEach(p => { (dias[DIA(p.ts)] = dias[DIA(p.ts)] || []).push(p); });
  Object.keys(dias).sort().forEach(d => { const x = dias[d]; if (x.some(p => p.res == null) || d >= DIA(ahora)) return; const e = C.escoger(x.filter(p => p.res !== 'x').map(p => ({ g: { key: p.key }, j: p }))); if (e) mejor.push(e.mejor.j); });
  const fin = l.filter(p => p.res === 0 || p.res === 1).sort((a, b) => b.ts - a.ts);
  return { hecho: ahora, desde: R.desde, todo: suma(l), dep, mejor: suma(mejor), verde: suma(l.filter(p => p.dice === 'si')), abiertos: l.filter(p => p.res == null).length,
    ult: fin.slice(0, 15).map(p => ({ t: p.t, par: p.par, dep: p.dep, ts: p.ts, p: p.p, c: p.c, res: p.res, fin: p.fin })), prox: l.filter(p => p.res == null).sort((a, b) => a.ts - b.ts).slice(0, 10).map(p => ({ t: p.t, par: p.par, dep: p.dep, ts: p.ts, p: p.p, c: p.c, dice: p.dice })) };
}
async function calificar(R, ahora) {
  const ab = Object.values(R.picks).filter(p => p.res == null && ahora - p.ts > 90 * 6e4), q = {}; let n = 0;
  ab.forEach(p => { q[p.key.slice(0, p.key.lastIndexOf('/')) + '|' + T.diaJuego(p.ts)] = 1; });
  const g = {}; await C.enFila(Object.keys(q), 4, async k => { const [s, d] = k.split('|'), l = C.LIGAS.find(x => x.k === s); if (l) T.leerJuegos(await C.pedir(C.url.dia(l, d)), l).forEach(x => { g[x.key] = x; }); });
  ab.forEach(p => { const x = g[p.key]; if (x && x.st === 'post') { const r = U.nota(p, x); if (r != null) { p.res = r; p.fin = (x.dep === 'fut' ? [x.h, x.a] : [x.a, x.h]).map(e => e.sc).join('–'); n++; } }
    else if (ahora - p.ts > 4 * 864e5) { p.res = 'x'; p.fin = 'sin final'; n++; } });   /* 4 días sin final: suspendido */
  return n;
}
async function correr(ahora) {
  const R = leer(), x = await C.mejorDeTodas(VENTANA / 36e5), nuevos = {}; let puso = 0, quito = 0;
  ((x.r && x.r.todas) || []).forEach(z => { const f = fila(z.g, z.j, z.once, ahora); if (f) nuevos[f.key] = f; });
  Object.keys(x.ve || {}).forEach(k => { const v = R.picks[k]; if (v && v.ts > ahora && !nuevos[k]) { delete R.picks[k]; quito++; } });   /* ya no se sostiene */
  Object.values(nuevos).forEach(f => { const v = R.picks[f.key]; if (!v || v.ts > ahora) { R.picks[f.key] = f; puso++; } });
  const cal = await calificar(R, ahora), res = resumen(R, ahora);
  fs.writeFileSync(REG, JSON.stringify(R)); fs.writeFileSync(path.join(DIR, 'uno.json'), JSON.stringify(res));
  console.log('OVA Uno récord: miré ' + x.juegos + ' juegos que empiezan en 75 min · guardé ' + puso + ' · quité ' + quito + ' · califiqué ' + cal + ' · total ' + res.todo.si + ' de ' + res.todo.n + ' (esperaba ' + res.todo.esp + ') · abiertos ' + res.abiertos);
}
if (require.main === module) correr(Date.now()).catch(e => { console.log('OVA Uno récord: falló', e.message); process.exit(1); });
module.exports = { fila, suma, resumen, calificar, DIA };
