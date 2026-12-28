'use strict';
/* EL INSPECTOR (pedido por Osvaldo el 21-dic-2026: «un robot que revise el modelo y te consulte»). Mira desde ADENTRO, sin IA y gratis, con cada cambio y una vez al día.
   Solo LEE: no toca el modelo, el récord ni las apps. Avisa por ntfy solo lo NUEVO (y cuando algo se arregla). Nació de dos errores que nadie vio por semanas:
   un peso viejo en el juego de bullpen de MLB y dos % distintos para el Más/Menos de NHL.
   A · CÓDIGO   1 pesos: el mismo peso escrito en varios sitios tiene que valer igual (tabla PESOS); pesos sueltos; constantes cambiadas que dejan copias viejas
                2 cuentas: la misma jugada con el mismo precio tiene que dar el mismo % en cada pieza (cientos de precios inventados)
   B · DATOS    3 limpieza: nada guardado después de empezar, los % suman 100, el resultado cuadra, sin repetidos ni juegos colgados
                3b ESPN: vuelve a leer los marcadores de los últimos 8 días y califica con una cuenta aparte (27-dic-2026)
                4 pantallas: la jugada del récord contra la liga, mismo juego y misma hora
                5 % : lo que dice contra lo que acierta, por deporte (avisa con 100+ juegos y z de 3 o más; se quita al bajar de 2)
                6 historial fijo: la cadena cuadra y nadie rehízo lo de ayer; con 200 calificadas compara las retiradas con las que se quedaron
   C · LO QUE NO SE SABE BUSCAR (21-dic-2026, segunda parte)
                7 foto: el resultado de ~70 cuentas fijas de los seis modelos; si una cambia más de 0.05 puntos, pregunta si fue a propósito. No hace falta saber qué error es
                8 raros: precios al revés o muy lejos entre fuentes, y jugadas cuyo costo en Kalshi no pega con su %
                9 ideas: zonas donde lo que dice y lo que pasa se separan (con corrección por mirar muchas), competidores que van ganando, y lo que quedó «en vigilancia»
                  (scripts/vigilancia.json) cuando le toca. Solo propone medir: no trae ideas de afuera
   Si agregas un peso que se repite en otro archivo, ponlo en PESOS.
   Uso: node scripts/inspector.js <carpeta liga> <carpeta uno> <previo.json|-> <salida> */
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..'), HF = require('./historial_fijo.js');
const leerRepo = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const P1 = x => (100 * x).toFixed(1) + '%';

/* ---------- 1) pesos ---------- */
const fila = n => new RegExp('^\\| `' + n + '` \\| ([\\d.]+)', 'm');
const PESOS = [
  ['cuánto pesa el modelo cuando hay precio', [['nba.html', /const LAM_M=([\d.]+)/], ['usdeporte.js', /stepTot: 2,[^}]*?LAM_M: ([\d.]+)/], ['usdeporte.js', /stepTot: 0\.5,[^}]*?LAM_M: ([\d.]+)/], ['scripts/liga.js', /const LAM_M = ([\d.]+)/], ['index.html', /var W_MODELO=([\d.]+)/], ['README.md', fila('W_MODELO')]]],
  ['peso del pronóstico de ESPN en la NBA', [['publico.js', /var W = \{ nba: ([\d.]+)/], ['scripts/liga.js', /const W_BPI = ([\d.]+)/]]],
  ['peso del pronóstico de ESPN en la NFL', [['publico.js', /var W = \{ nba: [\d.]+, nfl: ([\d.]+)/], ['scripts/liga.js', /const W_FPI = ([\d.]+)/]]],
  ['ajuste de marcadores bajos del fútbol (ρ)', [['futbol.html', /DC_CFG = \{[^}]*?rho:-([\d.]+)/], ['reloj.js', /var RHO=-([\d.]+)/], ['partido.js', /var rho = -([\d.]+)/], ['scripts/jugadas.js', /rho == null \? -([\d.]+)/], ['calculadora.js', /i\+j===0\)p\*=1\+([\d.]+)\*l\*m/]]],
  ['ancho del hándicap de la NBA', [['calculadora.js', /const SDUS=\{nba:\[([\d.]+)/], ['pasoapaso.js', /var SD = \{ nba: \{ m: ([\d.]+)/], ['scripts/jugadas.js', /const ALT = \{ nba: \{[^}]*?sMm: ([\d.]+)/]]],
  ['ancho del hándicap de la NFL', [['calculadora.js', /const SDUS=\{nba:[^\]]*\],nfl:\[([\d.]+)/], ['pasoapaso.js', /var SD = \{ nba: \{[^}]*\}, nfl: \{ m: ([\d.]+)/], ['scripts/jugadas.js', /nfl: \{ tot: 6[^}]*?sMm: ([\d.]+)/]]],
  ['cuánto pesa el precio del ganador en el centro del hándicap', [['calculadora.js', /const PESO_GANE=([\d.]+)/], ['pasoapaso.js', /var PESO_GANE = ([\d.]+)/], ['scripts/jugadas.js', /const PESO_GANE = ([\d.]+)/]]],
  ['ventaja de local de la NBA', [['nba.html', /const PDEF=\{[^}]*?H:([\d.]+)/], ['scripts/correr_deportes.js', /const CFG0 = \{[^}]*?H: ([\d.]+)/]]],
  ['aprendizaje por juego de la NBA', [['nba.html', /const PDEF=\{kM:([\d.]+)/], ['scripts/correr_deportes.js', /const CFG0 = \{ kM: ([\d.]+)/]]],
  ['MLB: puntos de % por carrera', [['index.html', /^var MULT=([\d.]+)/m], ['README.md', fila('MULT')]]],
  ['MLB: localía', [['index.html', /var BONO_LOCAL=([\d.]+)/], ['README.md', fila('BONO_LOCAL')]]],
  ['MLB: peso del ERA', [['index.html', /var PESO_ERA=([\d.]+)/], ['index.html', /Abridores \(ERA × ([\d.]+)/], ['pinnacle.js', /\?PESO_ERA:([\d.]+)/], ['README.md', /^\| `PESO_ERA`[^|]*\| ([\d.]+)/m]]],
  ['MLB: peso del K-BB%', [['index.html', /PESO_KBB=([\d.]+)/], ['README.md', /^\| `PESO_ERA`[^|]*\| [\d.]+ \/ ([\d.]+)/m]]],
  ['MLB: peso del K-BB% de 3 años', [['index.html', /PESO_KBB3=([\d.]+)/], ['README.md', /^\| `PESO_ERA`[^|]*\| [\d.]+ \/ [\d.]+ \/ ([\d.]+)/m]]],
  ['MLB: peso de la ofensiva', [['index.html', /PESO_OF=([\d.]+)/], ['index.html', /Ofensivas × ([\d.]+)/], ['README.md', /^\| `PESO_OF`[^|]*\| ([\d.]+)/m]]],
  ['MLB: peso del pitcheo del equipo', [['index.html', /PESO_PIT=([\d.]+)/], ['index.html', /Pitcheo del equipo × ([\d.]+)/], ['README.md', /^\| `PESO_OF`[^|]*\| [\d.]+ \/ ([\d.]+)/m]]],
  ['MLB: innings para creerle al ERA', [['index.html', /var PRIOR_ERA=([\d.]+)/], ['README.md', fila('PRIOR_ERA')]]],
  ['MLB: variación de las carreras', [['index.html', /^var DISP=([\d.]+)/m], ['README.md', fila('DISP')]]],
  ['MLB: cuánto se encoge el total', [['index.html', /var ENCOGE=([\d.]+)/], ['README.md', fila('ENCOGE')]]],
  ['MLB: parte de las carreras en 5 innings', [['index.html', /var F5_FRAC=([\d.]+)/], ['README.md', fila('F5_FRAC')]]],
];
function pesos(leer) {
  const out = [], T = {}, txt = f => T[f] !== undefined ? T[f] : (T[f] = leer(f));
  PESOS.forEach(([n, s]) => {
    const v = s.map(([f, re]) => { const m = txt(f).match(re); return { f, v: m ? parseFloat(m[1]) : null }; }), falta = v.filter(x => x.v === null);
    if (falta.length) out.push({ k: 'peso-perdido|' + n, t: 'No encuentro «' + n + '» en ' + falta.map(x => x.f).join(', ') + ': cambió de sitio y el inspector ya no lo puede comparar.' });
    const h = v.filter(x => x.v !== null); if (new Set(h.map(x => x.v)).size > 1) out.push({ k: 'peso|' + n, t: 'El peso «' + n + '» no es igual en todos lados: ' + h.map(x => x.f + ' ' + x.v).join(' · ') + '.' });
  });
  ['pinnacle.js', 'mlbextra.js'].forEach(f => { const m = txt(f).match(/delta\s*[-+]?=\s*\d*\.\d+\s*\*/); if (m) out.push({ k: 'suelto|' + f, t: f + ' mueve el % con un número suelto («' + m[0] + '») en vez del peso de la fórmula.' }); });
  /* donde se midió que manda solo el mercado, la app no puede mezclar el modelo */
  const J = require('./jugadas.js').SOLO_MERC, lt = txt('usdeporte.js').match(/stepTot: 0\.5,[^}]*?LAM_T: ([\d.]+)/);
  if (J.nhl && J.nhl.tot && (!lt || +lt[1] !== 0)) out.push({ k: 'nhl-total', t: 'NHL: «Lo más probable» saca el Más/Menos solo del precio y la app mezcla el modelo (LAM_T ' + (lt ? lt[1] : 'no aparece') + ').' });
  ['tenis.js', 'scripts/liga.js', 'scripts/tenis_datos.js'].forEach(f => { if (!/T\.conBase\(/.test(txt(f))) out.push({ k: 'tenis-base|' + f, t: 'Tenis: ' + f + ' ya no mezcla la base larga como los otros dos sitios.' }); });
  return out;
}
/* constantes que cambiaron en la última subida: ¿quedó otra con el mismo nombre y el valor viejo? difs = texto de git diff */
function copiasViejas(dif, archivos, leer) {
  const re = /\b([A-Z][A-Z0-9_]{3,})\s*[:=]\s*(-?\d*\.?\d+)\b/g, menos = {}, mas = {}, out = [];
  String(dif || '').split('\n').forEach(l => { if (/^(---|\+\+\+)/.test(l)) return; const D = l[0] === '-' ? menos : l[0] === '+' ? mas : null; if (!D) return; let m; re.lastIndex = 0; while ((m = re.exec(l))) (D[m[1]] = D[m[1]] || new Set()).add(+m[2]); });
  Object.keys(menos).forEach(n => menos[n].forEach(v => {
    if (!mas[n] || mas[n].has(v)) return;
    const s = archivos.filter(f => new RegExp('\\b' + n + '\\s*[:=]\\s*' + String(v).replace(/^0(?=\.)/, '0?').replace(/\./g, '\\.') + '0*\\b(?!\\.)').test(leer(f)));
    if (s.length) out.push({ k: 'copia|' + n, t: n + ' cambió de ' + v + ' a ' + [...mas[n]].join('/') + ', pero el valor viejo sigue en ' + s.join(', ') + '.' });
  }));
  return out;
}

/* ---------- 2) la misma jugada, el mismo % ---------- */
function sacar(t, n) { const i = t.indexOf('function ' + n + '('); if (i < 0) throw new Error('no encuentro ' + n); let d = 0; for (let k = t.indexOf('{', i); k < t.length; k++) { if (t[k] === '{') d++; else if (t[k] === '}' && !--d) return t.slice(i, k + 1); } throw new Error('no cierra ' + n); }
function appNhl(us) {
  const lt = us.match(/stepTot: 0\.5,[^}]*?LAM_T: ([\d.]+)/), M = require('../modelo-nhl.js');
  return new Function('M', 'odds', 'mk', 'mod', "const DEP='nhl',ESTADO={},PARAMS=M.PDEF,SP={},PIN=null,LAM_M=0.05,LAM_T=" + (lt ? lt[1] : 'NaN') + ",ESC_SIG=1,pinDe=()=>null,mkPk=()=>mk,diasDesde=()=>3,ultimoDia=()=>0,predecir=()=>Object.assign({},mod);" + ['impProb', 'masMk', 'prediccion'].map(f => sacar(us, f)).join('\n') + ';return prediccion({odds});').bind(null, M);
}
function mlb(ix) {
  const v = n => { const m = ix.match(new RegExp('(?:var |, *)' + n + '=(-?[\\d.]+)')); if (!m) throw new Error('no encuentro ' + n); return n + '=' + m[1]; };
  return new Function('var ' + ['DISP', 'MULT', 'BONO_LOCAL', 'PESO_ERA', 'PESO_KBB', 'PESO_KBB3', 'PESO_OF', 'PESO_PIT', 'KBB_LIGA'].map(v).join(',') + ';' + ['pmf', 'matriz', 'ventaja'].map(f => sacar(ix, f)).join('\n') + ';return {pmf,matriz,ventaja};')();
}
function tenis(leer) {
  const T = require('../modelo-tenis.js'), R = JSON.parse(leer('ratings-tenis.json')), tn = leer('tenis.js'), ts = Date.UTC(2026, 11, 22);
  const app = new Function('T', 'R', "const LAM_M=0,kalshiDe=()=>null,MER_BANDAS=[],LS={get:()=>null},K={},esQ=r=>/qualif/i.test(r||'');" + ['jugador', 'supDe', 'historico', 'analisis'].map(f => sacar(tn, f)).join('\n') + ';return m=>analisis(m).pMod;')(T, R);
  const robot = new Function('fs', 'path', 'RAIZ', 'require', sacar(leer('scripts/liga.js'), 'modeloTenis') + ';return modeloTenis();')({ readFileSync: () => JSON.stringify(R) }, path, RAIZ, () => T);
  const porTour = t => Object.keys(R.jug).filter(i => R.jug[i][2] === t).sort((a, b) => (R.jug[a][11] || 9999) - (R.jug[b][11] || 9999)), pares = [];
  ['a', 'w'].forEach(t => { const l = porTour(t).slice(0, 60); [['Australian Open', true], ['Madrid Open', false], ['Wimbledon', true]].forEach(([ev, mj], q) => { for (let i = 0; i < 12 && l.length > 20; i++) pares.push([l[(i * 5 + q) % l.length], l[(i * 7 + 11 + q) % l.length], t, ev, mj]); }); });
  const J = i => R.jug[i];
  return { pares: pares.filter(p => p[0] !== p[1]), nom: i => J(i)[0], app: (a, b, t, ev, mj) => app({ a: { id: a, nombre: J(a)[0], rk: 0 }, b: { id: b, nombre: J(b)[0], rk: 0 }, tour: t, ts, ronda: '', ev: { id: 'x', n: ev, mj } }), robot: (a, b, t, ev, mj) => robot({ hId: a, aId: b, local: J(a)[0], visita: J(b)[0], hRk: 0, aRk: 0, tour: t, ts, ronda: '', evNombre: ev, mj }).modelo };
}
/* ---------- 7) la foto: cuentas fijas de cada modelo. Si una cambia, alguien tocó el cálculo ---------- */
function foto(leer) {
  const f = {}, pon = (k, v) => { f[k] = typeof v === 'number' && isFinite(v) ? Math.round(v * 1e5) / 1e5 : null; };
  const NH = require('../modelo-nhl.js'), NF = require('../modelo-nfl.js'), T = require('../modelo-tenis.js'), C = require('../calculadora.js'), J = require('./jugadas.js'), PS = require('../pasoapaso.js'), fu = leer('futbol.html'), nb = leer('nba.html'), B = mlb(leer('index.html'));
  const G = []; for (let i = 0; i < 60; i++) G.push({ id: 'f' + i, ts: Date.UTC(2026, 9, 20) + i * 432e5, h: 't' + i % 6, a: 't' + (i * 5 + 1 + (i / 6 | 0)) % 6, i }); const L = G.filter(g => g.h !== g.a), pt = (k, b, s) => L.map(g => Object.assign({}, g, { hs: b + (g.i * 7) % s + (g.h === 't1' ? k : 0), as: b + (g.i * 11 + 3) % s, sh: 28 + g.i % 9, sa: 27 + g.i % 7 }));
  const g0 = { h: 't1', a: 't2', ts: Date.UTC(2026, 10, 25) };
  { const r = NH.predecir(NH.correr(pt(1, 2, 3), NH.PDEF), NH.PDEF, g0, {}); pon('NHL: gana el local', r.pH); pon('NHL: Más de 6.5', NH.pOver(r.D, 6.5).w); pon('NHL: local −1.5', NH.pCoverM(r.D, -1.5).w); pon('NHL: goles que salen de un precio', NH.ptDeOver(.47, 6.5, .3, NH.PDEF)); }
  { const r = NF.predecir(NF.correr(pt(6, 14, 17), NF.PDEF), NF.PDEF, g0, { gH: 7, gA: 5 }); pon('NFL: gana el local', r.pH); pon('NFL: total', r.pt); pon('NFL: cubre −3.5', NF.pCoverK(3, 13.3, -3.5, null).w); pon('NFL: viento de 15 mph', NF.ajusteClima(false, 15)); }
  { const m = nb.match(/<script id="modelo">([\s\S]*?)<\/script>/); if (!m) throw new Error('no encuentro el modelo de la NBA'); const N = new Function(m[1] + ';return {PDEF,correr,predecir,pCover};')(), r = N.predecir(N.correr(pt(6, 100, 23), N.PDEF), N.PDEF, g0, {}); pon('NBA: gana el local', r.pH); pon('NBA: margen', r.pm); pon('NBA: total', r.pt); pon('NBA: cubre −4.5', N.pCover(r.pm, r.sM, 4.5).w); }
  { const F = new Function(fu.slice(fu.indexOf('var MAXG = 8;'), fu.indexOf('function lambdas(')) + sacar(fu, 'lambdas') + sacar(fu, 'distribucion') + sacar(fu, 'gol1T') + ';return {distribucion,gol1T,lambdas};')(), d = F.distribucion(1.6, 1.1, -.06, false); ['pL', 'pD', 'pV', 'o15', 'o25', 'o35', 'btts'].forEach(k => pon('Fútbol: ' + k, d[k])); pon('Fútbol: gol en el 1.er tiempo', F.gol1T(.55)); }
  { const S = (b, x) => Object.assign({ eraA: 4.4, eraH: 3.6, rgA: 4.2, rgH: 4.8, raA: 4.5, raH: 4, kbbA: .11, kbbH: .17, k3A: .12, k3H: .15 }, x); pon('MLB: gana el local', B.ventaja(S()).pct / 100); pon('MLB: gana el local (al revés)', B.ventaja(S(0, { eraH: 5.2, rgH: 3.9, kbbH: .07 })).pct / 100); pon('MLB: por 2 o más', B.matriz(4, 4.6, (v, l) => l - v >= 2)); const g = PS.golesDe2(.57, 8.5, .48, true); pon('MLB: Paso a paso, carreras del local', g.L); }
  { const j = (a, h, c, g, n) => ({ all: a, sup: { H: h, C: c, G: g }, n, pico: a + 40, largo: [a + 30, h + 30, c + 30, g + 30, n, a + 60] }), A = j(1850, 1880, 1790, 1810, 40), D = j(1760, 1700, 1830, 1750, 6), lar = { b: [.58, .4, .14, -.1], mez: [.27, .69] }; ['H', 'C', 'G'].forEach(s => { const e = T.ajustar(T.probElo(T.rating(A, s, .25), T.rating(D, s, .25)), T.rasgos(A, D), { b: .86, cn: .42, cp: .1 }); pon('Tenis: gana A en ' + T.SUP_TXT[s], T.conBase(e, A.largo, D.largo, s, lar, 0)); }); const m = T.analizar(A, D, { sup: 'H', w: .25, bestOf: 3 }); pon('Tenis: primer set', m.set1A); pon('Tenis: games', m.media); }
  { const g = C.goals([.5, .26, .24], .54, 2.5); pon('Hoy: goles del local', g[0]); pon('Hoy: goles de la visita', g[1]); const l = C.lamUS(.58, 6.5, .47); pon('Hoy: goles NHL del local', l[0]); const js = C.candFut([{ k: 'L', n: 'Gana X', p: .62 }], { L: 1 / .63 }, {}, 'X', 'Y'); pon('Hoy: jugadas que arma', js.length); const rz = [{ a: 'l', t: 'a' }, { a: 'l', t: 'b' }], q = (p, c) => C.decide([{ n: 'Gana X', a: 'l', p, c, pierde: '' }], rz).va ? 1 : 0; [[.55, 56], [.545, 54], [.65, 68], [.65, 69], [.74, 75], [.76, 76]].forEach(([p, c]) => pon('Hoy: ¿va una de ' + P1(p) + ' a ' + c + '¢?', q(p, c))); }
  { const p = { local: 'X', visita: 'Y', lineas: { total: 220.5, toO: -110, toU: -110, spread: -4.5, spH: -110, spA: -110 } }; [['nba', [.62, .38, 0]], ['nfl', [.62, .38, 0]], ['nhl', [.58, .42, 0]]].forEach(([d, m]) => { const q = Object.assign({}, p, d === 'nfl' ? { lineas: Object.assign({}, p.lineas, { total: 44.5 }) } : d === 'nhl' ? { lineas: { total: 6.5, toO: 110, toU: -130, spread: -1.5, spH: 170, spA: -200 } } : {}); J.calcular(d, q, { mercado: m, modelo: [.55, .45, 0], ova: m }, null, null, null).forEach((x, i) => pon('Lo más probable, ' + d.toUpperCase() + ' ' + (i + 1), x.p)); }); }
  return f;
}
function compararFoto(hoy, antes) {
  if (!antes) return [];
  const c = Object.keys(hoy).filter(k => k in antes && (hoy[k] === null || antes[k] === null ? hoy[k] !== antes[k] : Math.abs(hoy[k] - antes[k]) > 5e-4)), f = Object.keys(antes).filter(k => !(k in hoy)), n = v => v === null ? 'no sale' : Math.abs(v) <= 1 && v % 1 ? P1(v) : String(Math.round(v * 100) / 100);
  if (!c.length && !f.length) return [];
  const grupos = [...new Set(c.concat(f).map(k => k.split(':')[0].split(',')[0]))].join(', ');
  return [{ k: 'foto', t: 'Cambió el cálculo de ' + grupos + ': ' + c.slice(0, 3).map(k => k + ' ' + n(antes[k]) + ' → ' + n(hoy[k])).concat(f.slice(0, 2).map(k => k + ' ya no sale')).join(' · ') + (c.length > 3 ? ' (y ' + (c.length - 3) + ' más)' : '') + '. Si fue a propósito, no hay que hacer nada.' }];
}

/* ---------- 8) cosas raras en los datos de los últimos 3 días ---------- */
function raros(items, picks, ahora) {
  const D = 864e5, m = [], out = [];
  items.filter(i => ahora - i.ts < 3 * D && i.p && i.p.mercado && i.p.polymarket).forEach(i => { const a = i.p.mercado, b = i.p.polymarket, d = Math.abs(a[0] - b[0]), rev = Math.abs(a[0] - b[1]); if (Math.abs((i.t || {}).mercado - (i.t || {}).polymarket) > 36e5) return; if (d >= .25 || (d >= .12 && rev <= .03)) m.push({ i, rev: rev < d }); });
  if (m.length) out.push({ k: 'raro|' + m[0].i.id, t: 'Precio raro en ' + m.map(x => x.i.visita + ' – ' + x.i.local).slice(0, 2).join(' y ') + ': DraftKings dice ' + P1(m[0].i.p.mercado[0]) + ' para el local y Polymarket ' + P1(m[0].i.p.polymarket[0]) + (m[0].rev ? '. Parece que uno está al revés.' : '.') });
  const k = picks.filter(p => ahora - p.ts < 3 * D && p.kal && Math.abs(p.c - 100 * p.p) > 12); if (k.length) out.push({ k: 'costo|' + k[0].key, t: 'Costo raro: «' + k[0].t + '» sale ' + P1(k[0].p) + ' y Kalshi la vende a ' + k[0].c + '¢. Puede que se esté leyendo otro mercado.' });
  return out;
}

/* ---------- 9) ideas para medir (sin IA): lo que dicen los datos y lo que quedó pendiente ---------- */
const GRUPO = { res: 'el gane', gol: 'los goles', lin: 'totales y hándicap' }, cola = z => { const x = Math.abs(z), t = 1 / (1 + .2316419 * x); return 2 * .3989423 * Math.exp(-x * x / 2) * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); };
function ideas(items, deportes, vig, ahora, cuentaVivo) {
  const Z = {}, out = [], mete = (k, id, p, y) => { const g = Z[k] = Z[k] || {}; (g[id] = g[id] || []).push([p, y]); };
  items.forEach(i => {
    const nm = (MUESTRA[i.dep] || [i.dep])[0]; (i.jg || []).forEach(j => { if (j.r !== 0 && j.r !== 1) return; const b = j.p < .6 ? 'menos de 60%' : j.p < .7 ? '60 a 70%' : '70% o más'; mete(nm + ', ' + GRUPO[j.g], i.id, j.p, j.r); mete(nm + ', ' + GRUPO[j.g] + ' con ' + b, i.id, j.p, j.r); });
    const mod = (MUESTRA[i.dep] || [])[1], p = mod && i.p && i.p[mod]; if (p && /^[LAD]$/.test(i.res || '') && i.dep !== 'tenis') { const j = p.indexOf(Math.max(...p)); mete(nm + ', favorito ' + ['local', 'visita', 'empate'][j], i.id, p[j], 'LAD'[j] === i.res ? 1 : 0); }
  });
  /* las jugadas de un mismo juego van juntas: se cuenta un juego, no varias jugadas */
  const l = Object.entries(Z).map(([k, g]) => { const x = Object.values(g).map(v => [v.reduce((a, b) => a + b[0], 0) / v.length, v.reduce((a, b) => a + b[1], 0) / v.length]), n = x.length, d = x.map(v => v[1] - v[0]), m = d.reduce((a, b) => a + b, 0) / n, s = Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / n / n); return { k, n, z: s > 0 ? m / s : 0, dice: x.reduce((a, b) => a + b[0], 0) / n, pasa: x.reduce((a, b) => a + b[1], 0) / n }; }).filter(x => x.n >= 80).sort((a, b) => Math.abs(b.z) - Math.abs(a.z));
  for (let i = 0; i < l.length; i++) { if (cola(l[i].z) > .01 / (l.length - i)) break; out.push({ k: 'idea|' + l[i].k, t: l[i].k + ': dice ' + P1(l[i].dice) + ' y pasa ' + P1(l[i].pasa) + ' en ' + l[i].n + ' juegos (z ' + l[i].z.toFixed(1) + '). Vale la pena medirlo con el archivo de temporadas.' }); }
  Object.entries(deportes || {}).forEach(([d, x]) => Object.entries(x.duelos || {}).forEach(([m, q]) => { if (q.n >= 20 && q.z >= 2) out.push({ k: 'rival|' + d + '|' + m, t: (x.nombre || d) + ': «' + ((x.modelos || {})[m] || {}).nombre + '» le va ganando al titular cuando no coinciden (' + q.gana + ' a ' + q.pierde + '). Vale la pena ver qué sabe que OVA no.' }); }));
  (vig || []).forEach(v => { const q = v.duelos ? (((deportes || {})[v.duelos[0]] || {}).duelos || {})[v.duelos[1]] : null; if ((v.desde && ahora >= Date.parse(v.desde)) || (q && q.n >= v.duelos[2]) || (v.vivo && cuentaVivo >= v.vivo)) out.push({ k: 'toca|' + v.id, t: 'Ya toca: ' + v.que + (v.doc ? ' (' + v.doc + ')' : '') + '.' }); });
  return { lista: out, zonas: l.length, cerca: l.slice(0, 3) };
}

function cuentas(leer) {
  const out = [], C = require('../calculadora.js'), J = require('./jugadas.js'), us = leer('usdeporte.js'), pj = leer('partido.js'), am = p => p >= 0.5 ? -Math.round(100 * p / (1 - p)) : Math.round(100 * (1 - p) / p);
  const peor = {}, ve = (k, d, x) => { if (!(d <= (peor[k] ? peor[k].d : -1))) peor[k] = { d: d, x: x }; }; let n = 0;
  const app = appNhl(us), marc = new Function(sacar(pj, 'poi') + sacar(pj, 'marcadores') + ';return marcadores')();
  [5.5, 6, 6.5].forEach(L => [.4, .45, .5, .55, .6].forEach(po => [.35, .5, .62, .72].forEach(pH => {
    const o = { total: L, toO: am(po + .02), toU: am(1 - po + .02), mlH: am(pH), mlA: am(1 - pH) }, m = J.sinMargen(o.toO, o.toU), r = app(o, { p: pH }, { pm: .3, pt: 7.4, pH: .55 }), c = r.over(L), x = 'línea ' + L + ', Más ' + P1(m); n++;
    ve('NHL: el Más/Menos de la app contra «Lo más probable»', Math.abs(c.w / (1 - c.p) - m), x);
    ve('NHL: quién gana en la app contra el precio (el modelo pesa 5%)', Math.max(0, Math.abs(r.pH - pH) - .015), 'gana ' + P1(pH));
    const l = C.lamUS(pH, L, m), S = l[0] + l[1]; let q = Math.exp(-S), w = 0, e = 0; for (let i = 0; i < 40; i++) { if (i) q *= S / i; if (i > L) w += q; else if (i === L) e += q; }
    ve('NHL: los goles de Hoy y la Calculadora contra el precio', Math.abs(w / (1 - e) - m), x);
  })));
  [[.55, .2, .25], [.42, .3, .28], [.33, .38, .29], [.7, .11, .19], [.2, .57, .23]].forEach(t => [.42, .5, .58, .66].forEach(ov => {
    const a = J.ajustarGoles(t, 2.5, ov), d = J.distFut(a.lamL, a.lamV), g = C.goals([t[0], t[2], t[1]], ov, 2.5), M = C.mat(g[0], g[1]), Q = marc(g[0], g[1]), s = (A, f) => { let z = 0; A.forEach((r, i) => r.forEach((p, j) => { if (f(i, j)) z += p; })); return z; }, x = 'local ' + P1(t[0]) + ', Más de 2.5 ' + P1(ov); n++;
    [['Más de 1.5', d.o15, (i, j) => i + j > 1], ['Más de 2.5', d.o25, (i, j) => i + j > 2], ['Más de 3.5', d.o35, (i, j) => i + j > 3], ['Ambos anotan', d.btts, (i, j) => i && j], ['gana el local', d.pL, (i, j) => i > j]].forEach(([nm, p, f]) => {
      ve('Fútbol, ' + nm + ': «Lo más probable» contra Hoy', Math.abs(p - s(M, f)), x); ve('Fútbol, ' + nm + ': el marcador más probable contra Hoy', Math.abs(s(Q, f) - s(M, f)), x); });
  }));
  /* NBA y NFL: el hándicap alterno en Hoy, Paso a paso y «Lo más probable», también cuando la línea y el precio del ganador no cuadran */
  const PU = require('../pasoapaso.js');
  [['nba', 6], ['nfl', 7]].forEach(([d, am2]) => [2.5, 5.5, 9.5].forEach(l => [.52, .62, .7, .8].forEach(pH => {
    const q = l + am2, g = { dep: d, h: { c: 'L' }, a: { c: 'V' } }, z = C.candLineas(g, { h: am(pH), a: am(1 - pH), hl: -l, hh: -110, ha: -110 }, { mg: { L: { [q]: [30, 29] }, V: {} }, e: {} }).find(x => x.id === 'PV'), x = d.toUpperCase() + ', línea ' + l + ', gana ' + P1(pH);
    const y = J.calcular(d, { local: 'L', visita: 'V', lineas: { spread: -l, spH: -110, spA: -110 } }, { ova: [pH, 1 - pH, 0], mercado: [pH, 1 - pH, 0] }, null, null).find(t => /alterna/.test(t.t)), w = PU.opcionesUS(d, 'L', 'V', pH, -l, null, null).find(t => /^V gana o pierde por menos/.test(t[0])); n++;
    ve(d.toUpperCase() + ', hándicap alterno: Paso a paso contra «Lo más probable»', Math.abs(w[1] - y.p), x); if (z) ve(d.toUpperCase() + ', hándicap alterno: Hoy contra «Lo más probable»', Math.abs(z.p - y.p), x);
  })));
  /* MLB: la curva de carreras de la app contra Paso a paso, y que cada dato empuje para su lado */
  const ix = leer('index.html'), B = mlb(ix), PS = require('../pasoapaso.js');
  [.42, .5, .58, .67].forEach(p => [7.5, 8, 8.5, 9.5].forEach(T => {
    let a = .2, b = .8; for (let i = 0; i < 30; i++) { const f = (a + b) / 2, e = B.matriz(T * (1 - f), T * f, (v, l) => v === l); if (B.matriz(T * (1 - f), T * f, (v, l) => l > v) + e / 2 < p) a = f; else b = f; }
    const la = T * (1 - a), lh = T * a, P = f => B.matriz(la, lh, f), g = PS.golesDe2(p, T, null, true), o = {}, x = 'local ' + P1(p) + ', total ' + T, fav = p >= .5; n++;
    PS.opcionesUS('mlb', 'L', 'V', p, null, T, PS.matriz(g.L, g.V, 28, true)).forEach(z => { o[z[0]] = z[1]; });
    [[(fav ? 'L' : 'V') + ' gana por 2 o más', 'gana por 2 o más', P((v, l) => fav ? l - v >= 2 : v - l >= 2)], ['Más de ' + T + ' carreras', 'Más de la línea', P((v, l) => v + l > T)], ['Menos de ' + T + ' carreras', 'Menos de la línea', P((v, l) => v + l < T)], ['Más de ' + (T - 1) + ' carreras', 'Más de la línea menos 1', P((v, l) => v + l > T - 1)]].forEach(([k, nm, q]) => ve('MLB, ' + nm + ': Paso a paso contra la app', Math.abs(o[k] - q), x));
  }));
  const base = { eraA: 4, eraH: 4, rgA: 4.5, rgH: 4.5, raA: 4.2, raH: 4.2, kbbA: .14, kbbH: .14, k3A: .14, k3H: .14 }, p0 = B.ventaja(base).pct;
  [['eraH', -1], ['eraA', 1], ['rgH', .5], ['rgA', -.5], ['raH', -.5], ['raA', .5], ['kbbH', .05], ['kbbA', -.05], ['k3H', .05], ['k3A', -.05]].forEach(([k, d]) => { n++; if (!(B.ventaja(Object.assign({}, base, { [k]: base[k] + d })).pct > p0)) out.push({ k: 'mlb-signo|' + k, t: 'MLB: mejorar «' + k + '» para el local no le sube el %: la fórmula tiene un signo al revés.' }); });
  /* tenis: la app contra el robot, con jugadores de verdad */
  const te = tenis(leer); te.pares.forEach(([a, b, t, ev, mj]) => { n++; ve('Tenis, quién gana: la app contra el robot de la liga', Math.abs(te.app(a, b, t, ev, mj) - te.robot(a, b, t, ev, mj)), te.nom(a) + ' – ' + te.nom(b) + ', ' + ev); });
  Object.keys(peor).forEach(k => { if (!(peor[k].d <= TOL)) out.push({ k: 'cuenta|' + k, t: k + ': hasta ' + (100 * peor[k].d).toFixed(1) + ' puntos de diferencia (' + peor[k].x + ').' }); });
  return { malas: out, n: n, peor: Math.max(...Object.values(peor).map(x => x.d)) };
}
const TOL = 0.025;   // 2.5 puntos: lo que separan dos ajustes distintos del mismo precio; más es otra cosa

/* ---------- 3) limpieza de los datos ---------- */
const lista = x => Array.isArray(x) ? x : Object.values(x || {});
function limpieza(items, picks, hist, ahora) {
  const c = {}, pon = (k, t, id) => { (c[k] = c[k] || { t: t, ids: [] }).ids.push(id); }, D = 864e5, vistos = {};
  items.forEach(i => {
    Object.entries(i.p || {}).forEach(([m, p]) => { if (!Array.isArray(p) || Math.abs(p.reduce((a, b) => a + b, 0) - 1) > 0.004 || p.some(x => !(x >= 0 && x <= 1))) pon('suma', 'pronósticos cuyos % no suman 100', i.id); if ((i.t || {})[m] > i.ts) pon('tarde', 'pronósticos de la liga guardados DESPUÉS de empezar el juego', i.id); });
    if (i.jgt > i.ts || (i.mk && i.mk.t > i.ts)) pon('tarde-jg', 'jugadas de la liga guardadas DESPUÉS de empezar el juego', i.id);
    if (/^[LAD]$/.test(i.res || '') && i.gl != null && i.gv != null && i.res !== (i.gl > i.gv ? 'L' : i.gl < i.gv ? 'A' : 'D')) pon('res', 'juegos cuyo resultado no cuadra con el marcador', i.id);
    if (i.res == null && ahora - i.ts > 9.5 * D) pon('colgado', 'juegos de la liga sin calificar después de 9 días', i.id);
    const v = i.dep + '|' + i.ext; if (i.ext != null) { if (vistos[v]) pon('doble', 'juegos repetidos en la liga', i.id); vistos[v] = 1; }
  });
  picks.forEach(p => { if (p.visto > p.ts) pon('uno-tarde', 'jugadas del récord guardadas DESPUÉS de empezar el juego', p.key); if (p.res == null && ahora - p.ts > 4.5 * D) pon('uno-colgado', 'jugadas del récord sin calificar después de 4 días', p.key); });
  hist.forEach(o => { if (/^(sale|cambia|retira)$/.test(o.e) && Date.parse(o.a) > Date.parse(o.ts)) pon('hist-tarde', 'líneas del historial fijo anotadas DESPUÉS de empezar el juego', o.key); });
  return Object.entries(c).map(([k, v]) => ({ k: 'dato|' + k, t: 'Hay ' + v.ids.length + ' ' + v.t + ' (ej. ' + v.ids[0] + ').' }));
}
/* ---------- 3b) los resultados contra ESPN (27-dic-2026): se vuelve a leer el marcador y se califica con una cuenta aparte, no con la de la liga ni la de Hoy ---------- */
const DIAS_ESPN = 8, RUTA_ESPN = { nba: 'basketball/nba', nhl: 'hockey/nhl', nfl: 'football/nfl', mlb: 'baseball/mlb' };
const rutaDe = k => { const s = String(k).split('/'); return s[0] === 'fut' ? 'soccer/' + s[1] : RUTA_ESPN[s[0]]; }, diaEspn = ts => new Date(ts - 5 * 36e5).toISOString().slice(0, 10).replace(/-/g, '');
function pedidosEspn(items, picks, ahora) {
  const s = new Set(), va = ts => ahora - ts < DIAS_ESPN * 864e5 && ts < ahora;
  items.forEach(i => { if (i.res != null && i.dep !== 'tenis' && i.ruta && va(i.ts)) s.add(i.ruta + '|' + diaEspn(i.ts)); });
  picks.forEach(p => { const r = rutaDe(p.key); if (p.res != null && r && va(p.ts)) s.add(r + '|' + diaEspn(p.ts)); }); return [...s];
}
/* de la respuesta de ESPN: {id: {h, a (en fútbol a los 90 minutos), h1, a1 (1.er tiempo)}}; sin terminar o sin los 90 no entra */
function leerEspn(j, ruta) {
  const o = {}, fut = /^soccer/.test(ruta), N = x => { const v = parseFloat(x); return isFinite(v) ? v : null; };
  ((j && j.events) || []).forEach(e => {
    const c = (e.competitions || [])[0] || {}, s = ((e.status || {}).type) || {}, X = l => (c.competitors || []).find(z => z.homeAway === l) || {}, H = X('home'), A = X('away'); if (!s.completed || /POSTPONED|CANCEL|ABANDON|FORFEIT/.test(s.name || '')) return;
    const p = z => (z.linescores || []).map(k => N(k.value)), lh = p(H), la = p(A), medio = lh.length >= 2 && la.length >= 2; let h = N(H.score), a = N(A.score);
    if (fut && /AET|PEN/.test(s.name || '')) { if (!medio) return; h = lh[0] + lh[1]; a = la[0] + la[1]; }
    if (h === null || a === null) return; o[e.id] = { h, a, h1: medio ? lh[0] : null, a1: medio ? la[0] : null };
  });
  return o;
}
function notaAparte(p, m) {
  const h = m.h, a = m.a, l = p.l, d = h - a, sobre = (x, y) => x === y ? null : x > y ? 1 : 0, no = x => x === null ? null : 1 - x;
  switch (p.lado) {
    case 'L': return +(d > 0); case 'V': return +(d < 0); case 'E': return +(d === 0); case 'LE': return +(d >= 0); case 'VE': return +(d <= 0);
    case 'M': return sobre(h + a, l); case 'N': return no(sobre(h + a, l)); case 'A': return +(h > 0 && a > 0); case 'NA': return +!(h > 0 && a > 0); case 'H': return m.h1 === null ? null : sobre(m.h1 + m.a1, l);
    case 'ML': return sobre(d, l); case 'MV': return sobre(-d, l); case 'PL': return no(sobre(-d, l)); case 'PV': return no(sobre(d, l));
    case 'GL': return sobre(h, l); case 'GV': return sobre(a, l); case 'UL': return no(sobre(h, l)); case 'UV': return no(sobre(a, l));
  }
  return null;
}
function contraEspn(items, picks, M) {
  let n = 0; const mi = [], mp = [];
  items.forEach(i => { const m = M[i.ext]; if (!m || !/^[LAD]$/.test(i.res || '') || i.dep === 'tenis') return; n++; const r = m.h > m.a ? 'L' : m.h < m.a ? 'A' : 'D'; if (r !== i.res) mi.push(i.visita + ' – ' + i.local + ': la liga dice ' + i.res + ' y ESPN ' + m.h + '–' + m.a); });
  picks.forEach(p => { const m = M[String(p.key).split('/').pop()]; if (!m || (p.res !== 0 && p.res !== 1)) return; const r = notaAparte(p, m); if (r === null) return; n++; if (r !== p.res) mp.push('«' + p.t + '» (' + p.par + ')'); });
  const o = []; if (mi.length) o.push({ k: 'espn-liga', t: mi.length + (mi.length === 1 ? ' juego de la liga no cuadra' : ' juegos de la liga no cuadran') + ' con ESPN (ej. ' + mi[0] + ').' });
  if (mp.length) o.push({ k: 'espn-uno', t: mp.length + (mp.length === 1 ? ' jugada del récord está mal calificada' : ' jugadas del récord están mal calificadas') + ' según ESPN (ej. ' + mp[0] + ').' });
  return { n, malas: o };
}
async function bajarEspn(l, pedir) {
  const M = {}; let mal = 0, i = 0; const uno = async () => { while (i < l.length) { const [r, d] = l[i++].split('|'); let j = null; for (let k = 0; k < 2 && !j; k++) { try { j = await pedir('https://site.api.espn.com/apis/site/v2/sports/' + r + '/scoreboard?dates=' + d + '&limit=200'); } catch (e) { } } if (j && j.events) Object.assign(M, leerEspn(j, r)); else mal++; } };
  await Promise.all([1, 2, 3, 4].map(uno)); return { M, pedidos: l.length, mal };
}
/* ---------- 4) el récord contra la liga: mismo juego, misma hora ---------- */
function pantallas(items, picks) {
  const I = {}, mal = []; let n = 0, mx = 0; items.forEach(i => { if (i.ext != null) I[i.ext] = i; });
  picks.forEach(p => {
    const i = I[String(p.key).split('/').pop()]; if (!i) return; const m = i.p && i.p.mercado, tt = i.mk && i.mk.tot; let q = null, t = 0;
    if (m && /^(L|V|LE|VE)$/.test(p.lado)) { q = { L: m[0], V: m[1], LE: m[0] + m[2], VE: m[1] + m[2] }[p.lado]; t = (i.t || {}).mercado; }
    else if (tt && tt.p && tt.p.mercado != null && /^[MN]$/.test(p.lado) && tt.l === p.l) { q = p.lado === 'M' ? tt.p.mercado : 1 - tt.p.mercado; t = i.mk.t; }
    if (q === null || !(Math.abs(t - p.visto) <= 20 * 6e4)) return; n++; const d = Math.abs(p.p - q); mx = Math.max(mx, d); if (d > 0.05) mal.push({ p, q });
  });
  return { n, mx, malas: mal.length ? [{ k: 'pantallas', t: mal.length + ' de ' + n + ' jugadas salen con 5 puntos o más de diferencia entre Hoy y la liga, a la misma hora (ej. ' + mal[0].p.t + ': ' + P1(mal[0].p.p) + ' y ' + P1(mal[0].q) + ').' }] : [] };
}
/* ---------- 5) ¿el % cumple? ---------- */
const MUESTRA = { nba: ['NBA', 'ova'], nhl: ['NHL', 'ova'], nfl: ['NFL', 'ova'], mlb: ['MLB', 'modelo'], futbol: ['Fútbol', 'mercado'], tenis: ['Tenis', 'modelo'] };
function zDe(l) { const n = l.length, e = l.reduce((a, x) => a + x[0], 0), s = l.reduce((a, x) => a + x[1], 0), v = l.reduce((a, x) => a + x[0] * (1 - x[0]), 0); return { n, dice: n ? e / n : 0, pasa: n ? s / n : 0, z: v > 0 ? (s - e) / Math.sqrt(v) : 0 }; }
function cumple(items, previas) {
  const filas = [], malas = [];
  Object.entries(MUESTRA).forEach(([dep, [nom, mod]]) => {
    const junta = m => zDe(items.filter(i => i.dep === dep && /^[LAD]$/.test(i.res || '') && i.p && i.p[m]).map(i => { const p = i.p[m], j = p.indexOf(Math.max(...p)); return [p[j], 'LAD'[j] === i.res ? 1 : 0]; }));
    const r = junta(mod), k = 'cumple|' + dep, corte = previas[k] ? 2 : 3; if (!r.n) return; filas.push(Object.assign({ nom }, r));
    if (r.n >= 100 && Math.abs(r.z) >= corte) { const m = mod === 'mercado' ? null : junta('mercado'); malas.push({ k, t: nom + ': el % no cumple. Dice ' + P1(r.dice) + ' y acierta ' + P1(r.pasa) + ' en ' + r.n + ' juegos' + (m && m.n ? ' (el precio en los suyos: ' + P1(m.dice) + ' y ' + P1(m.pasa) + ')' : '') + '. Toca medirlo antes de cambiar nada.' }); }
  });
  return { filas, malas };
}
/* ---------- 6) historial fijo ---------- */
const MIN_HIST = 200;
function historial(dirUno, hist, prev) {
  const r = HF.revisar(dirUno), malas = [], nov = [], g = HF.grupos(hist);
  if (!r.ok) malas.push({ k: 'cadena', t: 'El historial fijo no cuadra: alguien cambió o borró una línea (' + r.mal + ').' });
  if (prev && prev.n) { const x = hist[prev.n - 1]; if (!x || x.h !== prev.h) malas.push({ k: 'rehecho', t: 'El historial fijo se rehízo: lo que estaba guardado en la última revisión ya no es igual.' }); }
  const a = g.retirada, b = g.ultima;
  if (a.n >= MIN_HIST && b.n >= MIN_HIST) { const da = (a.si - a.esp) / a.n, db = (b.si - b.esp) / b.n, pa = a.si / a.n, pb = b.si / b.n, z = (da - db) / Math.sqrt(pa * (1 - pa) / a.n + pb * (1 - pb) / b.n);
    nov.push({ k: 'muestra-historial', t: 'Ya se puede medir: las jugadas retiradas acertaron ' + P1(pa) + ' (decían ' + P1(a.esp / a.n) + ', ' + a.n + ') y las que se quedaron ' + P1(pb) + ' (decían ' + P1(b.esp / b.n) + ', ' + b.n + '). ' + (Math.abs(z) >= 2 ? 'La diferencia es clara (z ' + z.toFixed(1) + ').' : 'No hay diferencia clara (z ' + z.toFixed(1) + ').') }); }
  /* si algo no cuadra se conserva el sello anterior: así el aviso no se apaga solo al día siguiente */
  return { malas, nov, g, n: r.n, sello: malas.length && prev ? prev : (hist.length ? { n: hist.length, h: hist[hist.length - 1].h } : null) };
}

/* ---------- juntar, comparar con lo de antes y escribir ---------- */
function comparar(hoy, antes, ahora) {
  const v = antes || {}, act = {}; hoy.forEach(x => { act[x.k] = { t: x.t, desde: v[x.k] ? v[x.k].desde : ahora }; });
  return { act, nuevas: hoy.filter(x => !v[x.k]), listas: Object.keys(v).filter(k => !act[k]).map(k => ({ k, t: v[k].t })) };
}
function informe(o) {
  const L = ['# Inspector de OVA', '', 'Revisado: ' + new Date(o.ahora).toLocaleString('es-US', { timeZone: 'America/Chicago' }) + ' (Houston). Solo mira; no cambia nada.', '', o.malas.length ? '## ⚠️ ' + o.malas.length + ' por revisar' : '## ✅ Todo cuadra', ''];
  o.malas.forEach(x => L.push('- ' + x.t)); if (o.nov.length) { L.push('', '## 📌 Para medir', ''); o.nov.forEach(x => L.push('- ' + x.t)); }
  if (o.cambios.length) { L.push('', '## 🔧 Cambió desde la última revisión', ''); o.cambios.forEach(x => L.push('- ' + x.t)); }
  L.push('', '## Qué miró', '', '- ' + PESOS.length + ' pesos que se repiten en varios archivos', '- ' + o.cu.n + ' precios inventados en todas las piezas; la mayor diferencia fue de ' + (100 * o.cu.peor).toFixed(1) + ' puntos (tope 2.5)', '- ' + o.fotos + ' cuentas fijas de los seis modelos, comparadas con la última foto', '- ' + o.id.zonas + ' zonas de juego buscando dónde falla el %' + (o.id.cerca.length ? '; la que más se separa: ' + o.id.cerca[0].k + ' (dice ' + P1(o.id.cerca[0].dice) + ', pasa ' + P1(o.id.cerca[0].pasa) + ', z ' + o.id.cerca[0].z.toFixed(1) + (o.id.lista.some(x => x.k === 'idea|' + o.id.cerca[0].k) ? ')' : ': puede ser suerte)') : ''), '- ' + o.items + ' juegos de la liga y ' + o.picks + ' jugadas del récord', '- ' + (!o.es ? 'Resultados contra ESPN: esta vez no se miraron' : o.es.n + ' resultados de los últimos ' + DIAS_ESPN + ' días calificados otra vez con ESPN' + (o.es.mal ? ' (' + o.es.mal + ' de ' + o.es.pedidos + ' días no contestaron)' : '')), '- ' + o.pa.n + ' jugadas de Hoy contra la liga a la misma hora; la mayor diferencia fue de ' + (100 * o.pa.mx).toFixed(1) + ' puntos (tope 5)', '- Historial fijo: ' + o.hi.n + ' líneas · retiradas calificadas ' + o.hi.g.retirada.n + ' y las que se quedaron ' + o.hi.g.ultima.n + ' (hacen falta ' + MIN_HIST + ' de cada una)', '', '## ¿El % cumple?', '', '| Deporte | Juegos | Dice | Acierta | z |', '|---|---|---|---|---|');
  o.cp.filas.forEach(f => L.push('| ' + [f.nom, f.n, P1(f.dice), P1(f.pasa), f.z.toFixed(1)].join(' | ') + ' |')); L.push('', 'z entre −2 y +2 es lo normal. Avisa con 100 juegos o más y z de 3.');
  return L.join('\n') + '\n';
}
function mensaje(d, nov) {
  const L = []; if (d.nuevas.length) L.push('Encontré ' + d.nuevas.length + (d.nuevas.length === 1 ? ' cosa' : ' cosas') + ' por revisar:'); d.nuevas.slice(0, 5).forEach(x => L.push('⚠️ ' + x.t)); if (d.nuevas.length > 5) L.push('… y ' + (d.nuevas.length - 5) + ' más en el informe.');
  nov.forEach(x => L.push((x.k === 'foto' ? '🔧 ' : '📌 ') + x.t)); d.listas.slice(0, 3).forEach(x => L.push('✅ Arreglado: ' + x.t)); if (d.nuevas.length || nov.length) L.push('Pásaselo a Claude para que lo revise. No cambié nada.');
  return L.join('\n');
}
function correr(dirLiga, dirUno, previo, salida, ahora, dif, vivo, espn) {
  const prev = previo && previo !== '-' && fs.existsSync(previo) ? JSON.parse(fs.readFileSync(previo, 'utf8')) : {}, antes = prev.abiertas || {};
  const items = lista(JSON.parse(fs.readFileSync(path.join(dirLiga, 'liga-registro.json'), 'utf8')).items), R = JSON.parse(fs.readFileSync(path.join(dirUno, 'uno-registro.json'), 'utf8')), picks = lista(R.picks).concat(lista(R.hem));
  const dh = path.join(dirUno, 'historial'), hist = fs.existsSync(dh) ? fs.readdirSync(dh).filter(f => /\.jsonl$/.test(f)).sort().flatMap(f => fs.readFileSync(path.join(dh, f), 'utf8').split('\n').filter(Boolean).map(x => { try { return JSON.parse(x); } catch (e) { return {}; } })) : [];
  const arch = ['', 'scripts/'].flatMap(d => fs.readdirSync(path.join(RAIZ, d)).filter(f => /\.(js|html)$/.test(f) && f !== 'pruebas.js').map(f => d + f));
  let cu; try { cu = cuentas(leerRepo); } catch (e) { cu = { n: 0, peor: NaN, malas: [{ k: 'cuenta-rota', t: 'No pude comparar las cuentas de las piezas (' + e.message + '): alguna cambió de forma y hay que actualizar el inspector.' }] }; }
  const ag = lista(R.picks).concat(lista(R.hem), lista(R.eq), lista(R.mas), lista(R.ag), lista(R.car)), es = espn ? Object.assign({ mal: espn.mal, pedidos: espn.pedidos }, contraEspn(items, ag, espn.M)) : null;
  if (es) Object.keys(antes).forEach(k => { if (/^espn-/.test(k) && es.mal && !es.malas.some(x => x.k === k)) es.malas.push({ k, t: antes[k].t }); });   /* si ESPN no contestó todo, no se da por arreglado */
  const pa = pantallas(items, lista(R.picks)), cp = cumple(items, antes), hi = historial(dirUno, hist, prev.sello);
  const cv = copiasViejas(dif, arch, leerRepo); Object.keys(antes).forEach(k => { const m = k.match(/^copia\|(\w+)$/), x = m && antes[k].t.match(/cambió de (-?[\d.]+)/); if (m && x && !cv.some(c => c.k === k)) { const s = arch.filter(f => new RegExp('\\b' + m[1] + '\\s*[:=]\\s*' + x[1].replace(/\./g, '\\.') + '0*\\b(?!\\.)').test(leerRepo(f))); if (s.length) cv.push({ k, t: antes[k].t }); } });
  const LJ = (() => { try { return JSON.parse(fs.readFileSync(path.join(dirLiga, 'liga.json'), 'utf8')); } catch (e) { return {}; } })(), id = ideas(items, LJ.deportes, JSON.parse(leerRepo('scripts/vigilancia.json')).lista, ahora, +vivo || 0);
  let ft = null, fr = []; try { ft = foto(leerRepo); fr = compararFoto(ft, prev.foto); } catch (e) { cu.malas.push({ k: 'foto-rota', t: 'No pude sacar la foto de los cálculos (' + e.message + '): alguna pieza cambió de forma.' }); ft = prev.foto || null; }
  const malas = [].concat(pesos(leerRepo), cv, cu.malas, limpieza(items, picks, hist, ahora), raros(items, lista(R.picks), ahora), pa.malas, cp.malas, hi.malas, es ? es.malas : Object.keys(antes).filter(k => /^espn-/.test(k)).map(k => ({ k, t: antes[k].t }))), d = comparar(malas, antes, ahora), dichas = prev.dichas || {}, todas = hi.nov.concat(id.lista), nov = todas.filter(x => !dichas[x.k]).concat(fr); nov.forEach(x => { if (x.k !== 'foto') dichas[x.k] = ahora; });
  fs.mkdirSync(salida, { recursive: true });
  fs.writeFileSync(path.join(salida, 'inspector.json'), JSON.stringify({ v: 1, generado: new Date(ahora).toISOString(), abiertas: d.act, dichas, sello: hi.sello, foto: ft, cumple: cp.filas }, null, 1));
  fs.writeFileSync(path.join(salida, 'INSPECTOR.md'), informe({ ahora, malas, nov: todas, cambios: fr, id, fotos: Object.keys(ft || {}).length, cu, items: items.length, picks: picks.length, pa, hi, cp, es }));
  const av = d.nuevas.length || nov.length || d.listas.length ? mensaje(d, nov) : ''; fs.writeFileSync(path.join(salida, 'aviso.txt'), av);
  console.log(malas.length ? malas.map(x => '⚠️ ' + x.t).join('\n') : '✅ Todo cuadra'); console.log(av ? 'aviso:\n' + av : 'sin novedades');
  return { malas, d, nov };
}
if (require.main === module) {
  const [, , l, u, p, s] = process.argv; if (!l || !u || !s) { console.log('Uso: node scripts/inspector.js <liga> <uno> <previo.json|-> <salida>'); process.exit(1); }
  (async () => {
    const ahora = Date.now(); let espn = null;
    try {
      const it = lista(JSON.parse(fs.readFileSync(path.join(l, 'liga-registro.json'), 'utf8')).items), R = JSON.parse(fs.readFileSync(path.join(u, 'uno-registro.json'), 'utf8')), pk = ['picks', 'hem', 'eq', 'mas', 'ag'].flatMap(k => lista(R[k]));
      espn = await bajarEspn(pedidosEspn(it, pk, ahora), async x => { const r = await fetch(x, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(r.status); return r.json(); });
    } catch (e) { console.log('ESPN: ' + e.message); }
    correr(l, u, p, s, ahora, process.env.DIF && fs.existsSync(process.env.DIF) ? fs.readFileSync(process.env.DIF, 'utf8') : '', process.env.VIVO, espn);
  })();
}
module.exports = { pesos, copiasViejas, cuentas, limpieza, pantallas, cumple, historial, pedidosEspn, leerEspn, notaAparte, contraEspn, bajarEspn, comparar, mensaje, foto, compararFoto, raros, ideas, correr, leerRepo, PESOS };
