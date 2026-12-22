'use strict';
/* EL INSPECTOR (pedido por Osvaldo el 21-dic-2026: «un robot que revise el modelo y te consulte»). Mira desde ADENTRO, sin IA y gratis, con cada cambio y una vez al día.
   Solo LEE: no toca el modelo, el récord ni las apps. Avisa por ntfy solo lo NUEVO (y cuando algo se arregla). Nació de dos errores que nadie vio por semanas:
   un peso viejo en el juego de bullpen de MLB y dos % distintos para el Más/Menos de NHL.
   A · CÓDIGO   1 pesos: el mismo peso escrito en varios sitios tiene que valer igual (tabla PESOS); pesos sueltos; constantes cambiadas que dejan copias viejas
                2 cuentas: la misma jugada con el mismo precio tiene que dar el mismo % en cada pieza (cientos de precios inventados)
   B · DATOS    3 limpieza: nada guardado después de empezar, los % suman 100, el resultado cuadra, sin repetidos ni juegos colgados
                4 pantallas: la jugada del récord contra la liga, mismo juego y misma hora
                5 % : lo que dice contra lo que acierta, por deporte (avisa con 100+ juegos y z de 3 o más; se quita al bajar de 2)
                6 historial fijo: la cadena cuadra y nadie rehízo lo de ayer; con 200 calificadas compara las retiradas con las que se quedaron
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
  L.push('', '## Qué miró', '', '- ' + PESOS.length + ' pesos que se repiten en varios archivos', '- ' + o.cu.n + ' precios inventados en todas las piezas; la mayor diferencia fue de ' + (100 * o.cu.peor).toFixed(1) + ' puntos (tope 2.5)', '- ' + o.items + ' juegos de la liga y ' + o.picks + ' jugadas del récord', '- ' + o.pa.n + ' jugadas de Hoy contra la liga a la misma hora; la mayor diferencia fue de ' + (100 * o.pa.mx).toFixed(1) + ' puntos (tope 5)', '- Historial fijo: ' + o.hi.n + ' líneas · retiradas calificadas ' + o.hi.g.retirada.n + ' y las que se quedaron ' + o.hi.g.ultima.n + ' (hacen falta ' + MIN_HIST + ' de cada una)', '', '## ¿El % cumple?', '', '| Deporte | Juegos | Dice | Acierta | z |', '|---|---|---|---|---|');
  o.cp.filas.forEach(f => L.push('| ' + [f.nom, f.n, P1(f.dice), P1(f.pasa), f.z.toFixed(1)].join(' | ') + ' |')); L.push('', 'z entre −2 y +2 es lo normal. Avisa con 100 juegos o más y z de 3.');
  return L.join('\n') + '\n';
}
function mensaje(d, nov) {
  const L = []; if (d.nuevas.length) L.push('Encontré ' + d.nuevas.length + (d.nuevas.length === 1 ? ' cosa' : ' cosas') + ' por revisar:'); d.nuevas.slice(0, 5).forEach(x => L.push('⚠️ ' + x.t)); if (d.nuevas.length > 5) L.push('… y ' + (d.nuevas.length - 5) + ' más en el informe.');
  nov.forEach(x => L.push('📌 ' + x.t)); d.listas.slice(0, 3).forEach(x => L.push('✅ Arreglado: ' + x.t)); if (d.nuevas.length || nov.length) L.push('Pásaselo a Claude para que lo revise. No cambié nada.');
  return L.join('\n');
}
function correr(dirLiga, dirUno, previo, salida, ahora, dif) {
  const prev = previo && previo !== '-' && fs.existsSync(previo) ? JSON.parse(fs.readFileSync(previo, 'utf8')) : {}, antes = prev.abiertas || {};
  const items = lista(JSON.parse(fs.readFileSync(path.join(dirLiga, 'liga-registro.json'), 'utf8')).items), R = JSON.parse(fs.readFileSync(path.join(dirUno, 'uno-registro.json'), 'utf8')), picks = lista(R.picks).concat(lista(R.hem));
  const dh = path.join(dirUno, 'historial'), hist = fs.existsSync(dh) ? fs.readdirSync(dh).filter(f => /\.jsonl$/.test(f)).sort().flatMap(f => fs.readFileSync(path.join(dh, f), 'utf8').split('\n').filter(Boolean).map(x => { try { return JSON.parse(x); } catch (e) { return {}; } })) : [];
  const arch = ['', 'scripts/'].flatMap(d => fs.readdirSync(path.join(RAIZ, d)).filter(f => /\.(js|html)$/.test(f) && f !== 'pruebas.js').map(f => d + f));
  let cu; try { cu = cuentas(leerRepo); } catch (e) { cu = { n: 0, peor: NaN, malas: [{ k: 'cuenta-rota', t: 'No pude comparar las cuentas de las piezas (' + e.message + '): alguna cambió de forma y hay que actualizar el inspector.' }] }; }
  const pa = pantallas(items, lista(R.picks)), cp = cumple(items, antes), hi = historial(dirUno, hist, prev.sello);
  const cv = copiasViejas(dif, arch, leerRepo); Object.keys(antes).forEach(k => { const m = k.match(/^copia\|(\w+)$/), x = m && antes[k].t.match(/cambió de (-?[\d.]+)/); if (m && x && !cv.some(c => c.k === k)) { const s = arch.filter(f => new RegExp('\\b' + m[1] + '\\s*[:=]\\s*' + x[1].replace(/\./g, '\\.') + '0*\\b(?!\\.)').test(leerRepo(f))); if (s.length) cv.push({ k, t: antes[k].t }); } });
  const malas = [].concat(pesos(leerRepo), cv, cu.malas, limpieza(items, picks, hist, ahora), pa.malas, cp.malas, hi.malas), d = comparar(malas, antes, ahora), dichas = prev.dichas || {}, nov = hi.nov.filter(x => !dichas[x.k]); nov.forEach(x => { dichas[x.k] = ahora; });
  fs.mkdirSync(salida, { recursive: true });
  fs.writeFileSync(path.join(salida, 'inspector.json'), JSON.stringify({ v: 1, generado: new Date(ahora).toISOString(), abiertas: d.act, dichas, sello: hi.sello, cumple: cp.filas }, null, 1));
  fs.writeFileSync(path.join(salida, 'INSPECTOR.md'), informe({ ahora, malas, nov: hi.nov, cu, items: items.length, picks: picks.length, pa, hi, cp }));
  const av = d.nuevas.length || nov.length || d.listas.length ? mensaje(d, nov) : ''; fs.writeFileSync(path.join(salida, 'aviso.txt'), av);
  console.log(malas.length ? malas.map(x => '⚠️ ' + x.t).join('\n') : '✅ Todo cuadra'); console.log(av ? 'aviso:\n' + av : 'sin novedades');
  return { malas, d, nov };
}
if (require.main === module) {
  const [, , l, u, p, s] = process.argv; if (!l || !u || !s) { console.log('Uso: node scripts/inspector.js <liga> <uno> <previo.json|-> <salida>'); process.exit(1); }
  correr(l, u, p, s, Date.now(), process.env.DIF && fs.existsSync(process.env.DIF) ? fs.readFileSync(process.env.DIF, 'utf8') : '');
}
module.exports = { pesos, copiasViejas, cuentas, limpieza, pantallas, cumple, historial, comparar, mensaje, correr, leerRepo, PESOS };
