'use strict';
/* EL HISTORIAL FIJO (autorizado por Osvaldo el 21-dic-2026). El récord (uno-registro.json) reescribe la jugada hasta que empieza el juego y la borra si ya
   no se sostiene: cuenta solo la última. Aquí queda TODO lo que OVA dijo y cuándo: solo se agregan líneas, nunca se cambia ni se borra una.
   Rama «uno», carpeta historial/, un archivo por día de Houston (AAAA-MM-DD.jsonl). Una línea por suceso:
     motor      cambió la versión del motor (huella de los archivos que calculan + commit)
     sale       primera vez que OVA da una jugada para ese juego
     cambia     da OTRA jugada en ese juego, u otra respuesta, % (1 punto o más) o precio (1¢ o más)
     retira     salió del récord (por: «no» = la regla ya no la sostiene; «sin» = no se pudo leer el precio en esa vuelta)
     resultado  cómo terminó CADA jugada que se dio, también las cambiadas y las retiradas (1 sí, 0 no, x no cuenta)
   tipo «p» = la jugada de la regla; «h» = la hembra. a = cuándo se anotó, ts = a qué hora empieza el juego (las dos en UTC).
   Cada línea lleva h = huella de la línea anterior + la suya: si alguien cambia, borra o mete una línea en el medio, «revisar» lo dice.
   (No protege de rehacer el archivo entero desde un punto; para eso está la historia de git de la rama.)
   No calcula nada: recibe lo que ya calculó uno_registro.js. No toca el récord ni lo que lee la app.
   Uso a mano: node scripts/historial_fijo.js revisar carpeta */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const RAIZ = path.join(__dirname, '..');
/* lo que decide la jugada y su %; si uno de estos cambia, cambia la versión */
const MOTOR = ['calculadora.js', 'uno.js', 'tiempo.js', 'kalshivivo.js', 'reloj.js', 'relojus.js', 'valores-nba.json'];
const sha = t => crypto.createHash('sha256').update(t).digest('hex');
const iso = t => new Date(t).toISOString().replace(/\.\d+Z$/, 'Z'), dia = t => new Date(t - 6 * 36e5).toISOString().slice(0, 10);
const version = (raiz) => sha(MOTOR.map(f => f + ':' + sha(fs.readFileSync(path.join(raiz || RAIZ, f)))).join('\n')).slice(0, 10);
const carpeta = dir => path.join(dir, 'historial');
const archivos = dir => { try { return fs.readdirSync(carpeta(dir)).filter(f => /^\d{4}-\d\d-\d\d\.jsonl$/.test(f)).sort(); } catch (e) { return []; } };
const lineas = (dir, f) => fs.readFileSync(path.join(carpeta(dir), f), 'utf8').split('\n').filter(Boolean);
const huella = (ant, o) => sha(ant + JSON.stringify(o)).slice(0, 16);
const idDe = o => o.tipo + '|' + o.key + '|' + o.lado + '|' + (o.l == null ? '' : o.l);

/* cómo está todo según las líneas de los últimos días: la jugada viva de cada juego y las que faltan por calificar */
function estado(ls) {
  const E = { viva: {}, abierta: {}, motor: null, h: '' };
  ls.forEach(o => {
    E.h = o.h; const k = o.tipo + '|' + o.key;
    if (o.e === 'motor') E.motor = o.ver;
    else if (o.e === 'sale' || o.e === 'cambia') { E.viva[k] = o; const id = idDe(o); E.abierta[id] = Object.assign({}, o, { res: null }); }
    else if (o.e === 'retira') delete E.viva[k];
    else if (o.e === 'resultado') delete E.abierta[idDe(o)];
  });
  return E;
}
const DIAS = 12;   /* un juego sale 6 h antes y se deja de esperar a los 4 días: 12 archivos sobran */
const leer = dir => archivos(dir).slice(-DIAS).flatMap(f => lineas(dir, f).map(x => JSON.parse(x)));
const datos = f => ({ dep: f.dep, liga: f.liga, par: f.par, t: f.t, lado: f.lado, l: f.l, p: f.p, c: f.c, kal: f.kal, dice: f.dice });
/* las líneas nuevas de esta vuelta. nuevas = { p: {key: fila}, h: {key: fila} }, ve = lo que se miró de verdad (un juego que no se pudo leer no es «retirada») */
function sucesos(E, nuevas, ve, ver, commit, ahora) {
  const out = [], a = iso(ahora);
  if (E.motor !== ver) out.push({ e: 'motor', a, ver, commit: commit || null });
  ['p', 'h'].forEach(tipo => {
    const N = nuevas[tipo] || {};
    Object.keys(N).sort().forEach(key => {
      const f = N[key], v = E.viva[tipo + '|' + key]; if (!(f.ts > ahora)) return;
      const o = Object.assign({ e: v ? 'cambia' : 'sale', a, tipo, key, ts: iso(f.ts) }, datos(f), { ver });
      if (!v || idDe(v) !== idDe(o) || v.dice !== o.dice || v.ts !== o.ts || v.ver !== ver || Math.abs(v.p - o.p) >= 0.01 - 1e-9 || Math.abs(v.c - o.c) >= 1) out.push(o);
    });
    Object.keys(E.viva).filter(k => k[0] === tipo).sort().forEach(k => {
      const v = E.viva[k]; if (Date.parse(v.ts) > ahora && ve && ve[v.key] && !N[v.key]) out.push({ e: 'retira', a, tipo, key: v.key, ts: v.ts, t: v.t, lado: v.lado, l: v.l, por: ve[v.key], ver });
    });
  });
  return out;
}
/* agrega al final del archivo del día; nunca abre uno para escribir encima */
function agregar(dir, ls, h, ahora) {
  if (!ls.length) return h;
  fs.mkdirSync(carpeta(dir), { recursive: true });
  const txt = ls.map(o => { h = huella(h, o); return JSON.stringify(Object.assign({}, o, { h })) + '\n'; }).join('');
  fs.appendFileSync(path.join(carpeta(dir), dia(ahora) + '.jsonl'), txt);
  return h;
}
/* una vuelta completa. calificar = la misma de uno_registro.js (ESPN + uno.js → nota) */
async function vuelta(dir, nuevas, ve, calificar, ahora, op) {
  op = op || {};
  const E = estado(leer(dir)), ver = op.ver || version(), ls = sucesos(E, nuevas, ve, ver, op.commit || process.env.GITHUB_SHA, ahora);
  let h = agregar(dir, ls, E.h, ahora);   /* primero lo de antes del juego: si ESPN falla al calificar, esto ya quedó */
  const ab = Object.values(E.abierta).map(o => Object.assign({}, o, { ts: Date.parse(o.ts), ini: o.ts }));
  if (ab.length) await calificar({ picks: Object.fromEntries(ab.map((o, i) => [i, o])), hem: {} }, ahora);
  const rs = ab.filter(o => o.res != null).map(o => ({ e: 'resultado', a: iso(ahora), tipo: o.tipo, key: o.key, ts: o.ini, t: o.t, lado: o.lado, l: o.l, res: o.res, fin: o.fin || null }));
  agregar(dir, rs, h, ahora);
  return { nuevas: ls.length, resultados: rs.length, ver };
}
/* la cadena entera: cada huella sale de la anterior. mal = primera línea que no cuadra */
function revisar(dir) {
  let h = '', n = 0;
  for (const f of archivos(dir)) for (const x of lineas(dir, f)) {
    n++; let o; try { o = JSON.parse(x); } catch (e) { return { ok: false, n, mal: f + ' línea rota' }; }
    const g = o.h; delete o.h; h = huella(h, o); if (h !== g) return { ok: false, n, mal: f + ' ' + (o.e || '') + ' ' + (o.key || '') };
  }
  return { ok: true, n };
}
/* para cuando haya muestra: la primera que se dio, la última antes de empezar, las que se cambiaron por otra, las retiradas por la regla y las que se cayeron por no poder leer el precio, cada grupo con su % de ese momento */
function grupos(ls) {
  const J = {}, R = {};
  ls.forEach(o => { if (o.tipo !== 'p') return; const k = o.key, id = idDe(o);
    if (o.e === 'sale' || o.e === 'cambia') { const g = J[k] = J[k] || { v: [], viva: null }; g.v.push(o); g.viva = o; } else if (o.e === 'retira' && J[k]) { J[k].viva = null; J[k].por = o.por; } else if (o.e === 'resultado') R[id] = o.res; });
  const G = { primera: [], ultima: [], cambiada: [], retirada: [], sinprecio: [] };
  Object.values(J).forEach(g => { const ul = g.v[g.v.length - 1]; G.primera.push(g.v[0]); if (g.viva) G.ultima.push(g.viva); else G[g.por === 'sin' ? 'sinprecio' : 'retirada'].push(ul);
    const vis = {}; g.v.forEach(o => { vis[idDe(o)] = o; }); Object.values(vis).filter(o => idDe(o) !== idDe(ul)).forEach(o => G.cambiada.push(o)); });
  return Object.fromEntries(Object.entries(G).map(([k, l]) => { const c = l.filter(o => R[idDe(o)] === 0 || R[idDe(o)] === 1); return [k, { n: c.length, si: c.reduce((s, o) => s + R[idDe(o)], 0), esp: Math.round(c.reduce((s, o) => s + o.p, 0) * 10) / 10 }]; }));
}
if (require.main === module) {
  const dir = process.argv[3] || '.', r = revisar(dir); if (process.argv[2] !== 'revisar') { console.log('Uso: node scripts/historial_fijo.js revisar carpeta'); process.exit(1); }
  console.log(r.ok ? 'Historial fijo: ' + r.n + ' líneas, todas cuadran' : 'Historial fijo: NO CUADRA en ' + r.mal);
  if (r.ok) console.log(JSON.stringify(grupos(archivos(dir).flatMap(f => lineas(dir, f).map(x => JSON.parse(x))))));
  process.exit(r.ok ? 0 : 1);
}
module.exports = { version, estado, sucesos, vuelta, revisar, grupos, idDe, dia, MOTOR };
