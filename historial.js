/* OVA · Récord (22-dic-2026): lo que lleva OVA, todas sus jugadas con buscador y los partidos terminados que se abren.
   SOLO LEE: liga-registro.json y liga.json (rama liga), uno-registro.json (rama uno) y los resultados guardados. No guarda nada ni cambia ningún %.
   Las cuentas son de historial-datos.js; aquí solo se pinta, con el estilo de la portada Noche. */
(function () {
'use strict';
var I = window.OVARec, M = window.OVARecDatos, F = window.OVARecFicha, esc = I.esc, $ = function (i) { return document.getElementById(i); }, num = function (x) { return typeof x === 'number' && isFinite(x); }, pc = function (x) { return Math.round(100 * x); };
var BASE = 'https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/', DEP = { futbol: ['Fútbol', '⚽', '#3DD68C'], nba: ['NBA', '🏀', '#FF8A3D'], nhl: ['NHL', '🏒', '#7FB7FF'], nfl: ['NFL', '🏈', '#C98A52'], mlb: ['MLB', '⚾', '#FF6B5E'], tenis: ['Tenis', '🎾', '#C9D64B'] };
var MER = { gan: 'Ganador', han: 'Hándicap', equ: 'Goles o puntos de un equipo', dob: 'Gana o empata', tot: 'Más/Menos del juego', amb: 'Ambos anotan', t1: 'Gol en el 1er tiempo', otr: 'Otras' };
var D = { liga: null, reg: null, uno: null, foto: false, listo: false, par: [], ova: [] }, V = 'rec', R = { src: 'ova', dep: '' }, J = { q: '', est: '', dep: '', mer: '', cu: '', n: 30 }, P = { q: '', dep: '', n: 25 }, memo = {};
function lee(rama, a) { var k = rama + a; if (memo[k] && Date.now() - memo[k].t < 3e5) return memo[k].p; memo[k] = { t: Date.now(), p: fetch(BASE + rama + '/' + a + '.json?v=' + Math.floor(Date.now() / 3e5)).then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function () { return fetch('foto/' + a + '.json').then(function (r) { if (!r.ok) throw 0; D.foto = true; return r.json(); }).catch(function () { return null; }); }) }; return memo[k].p; }
function carga() { return Promise.all([lee('liga', 'liga'), lee('liga', 'liga-registro'), lee('uno', 'uno-registro')]).then(function (r) { D.liga = r[0]; D.reg = r[1]; D.uno = r[2]; D.par = M.partidos(D.reg, D.liga); D.ova = M.escogidas(D.uno); D.listo = true; pinta(); }); }
var MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], SEM = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
function corta(ts) { var d = new Date(ts); return d.getDate() + ' ' + MES[d.getMonth()].slice(0, 3); }
function larga(ts) { var d = new Date(ts), s = SEM[d.getDay()]; return s[0].toUpperCase() + s.slice(1) + ', ' + d.getDate() + ' de ' + MES[d.getMonth()]; }
function hora(ts) { var d = new Date(ts), h = d.getHours(); return (h % 12 || 12) + ':' + ('0' + d.getMinutes()).slice(-2) + (h < 12 ? ' am' : ' pm'); }
function mil(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function aro(p, c) { var L = 2 * Math.PI * 40; return '<div class="aro"><svg viewBox="0 0 88 88" aria-hidden="true"><circle cx="44" cy="44" r="40"/><circle class="v" cx="44" cy="44" r="40" style="stroke:' + c + '" stroke-dasharray="' + (L * p).toFixed(1) + ' ' + L.toFixed(1) + '"/></svg><b>' + pc(p) + '%</b></div>'; }
function tar(ti, der, h, k, o) { return '<section class="t ' + (k || '') + '"><div class="k ' + (o ? 'o' : '') + '"><h2>' + ti + '</h2>' + (der ? '<span>' + der + '</span>' : '') + '</div>' + h + '</section>'; }
function deps(id, v) { return '<div class="dep ' + (v ? 'uno' : '') + '" role="group" aria-label="Deportes">' + Object.keys(DEP).map(function (d) { return '<button type="button" data-d="' + id + '" data-w="' + d + '" aria-pressed="' + (v === d) + '" style="--c:' + DEP[d][2] + '"><i aria-hidden="true">' + DEP[d][1] + '</i>' + DEP[d][0] + '</button>'; }).join('') + '</div>'; }
function chips(id, l, v) { return '<div class="ch" role="group">' + l.map(function (q) { return '<button type="button" data-d="' + id + '" data-w="' + q[0] + '" aria-pressed="' + (q[0] === v) + '">' + q[1] + '</button>'; }).join('') + '</div>'; }
function busca(id, v) { return '<label class="bus"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 4.500 4.500"/></svg><input type="search" data-q="' + id + '" value="' + esc(v) + '" placeholder="Buscar equipo o jugador" aria-label="Buscar equipo o jugador" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></label>'; }
function sel(id, l, v, et) { return '<select data-s="' + id + '" aria-label="' + et + '">' + l.map(function (q) { return '<option value="' + q[0] + '"' + (q[0] === v ? ' selected' : '') + '>' + q[1] + '</option>'; }).join('') + '</select>'; }
function pocas(n) { return n < 10 ? ' · pocas' : ''; }

/* ---------- 1 · Récord ---------- */
function vRec() {
  var ov = R.src === 'ova', b = ov ? D.ova : D.par, l = M.filtra(b, { dep: R.dep }), m = M.mide(l), h = chips('R.src', [['ova', 'Jugadas de OVA'], ['par', 'Todos los partidos']], R.src) + deps('R.dep', R.dep);
  if (!m.n) return h + '<div class="t va">' + (R.dep ? 'Todavía no hay nada terminado de ' + DEP[R.dep][0] + '.' : 'Todavía no hay nada terminado.') + '</div>';
  var c = m.lee === 'abajo' ? '#FF6B5E' : m.lee === 'arriba' ? '#3DD68C' : '#F0CE6B', a = pc(m.ic[0]), z = pc(m.ic[1]);
  h += tar(ov ? 'Lo que ha escogido OVA' : 'El favorito de OVA', 'desde el ' + corta(Math.min.apply(null, l.map(function (x) { return x.ts; }))), '<div class="g">' + aro(m.pct, '#3DD68C') + '<div><h3>Acertó ' + mil(m.w) + ' de ' + mil(m.n) + '</h3><p>Decía ' + pc(m.dice) + '%</p></div></div><p class="sem" style="--c:' + (m.n < 30 ? '#B8AD95' : c) + '"><i></i><span>' + (m.n < 30 ? 'Son pocas para saber. Lo real puede estar entre ' + a + '% y ' + z + '%.' : m.lee === 'normal' ? 'Va como se esperaba. Con esta cantidad, lo real puede estar entre ' + a + '% y ' + z + '%.' : m.lee === 'abajo' ? 'Va por debajo de lo que decía, más de lo que explica la mala suerte.' : 'Va por encima de lo que decía, más de lo que explica la suerte.') + '</span></p>', '', 1);
  if (ov && num(m.roi)) { var g = m.roi * m.roiN * 10; h += tar('Si pones $10 en cada una', m.roiN + ' con precio', '<div class="pl"><b class="' + (g >= 0 ? 's' : 'm') + '">' + (g < 0 ? '−' : '+') + '$' + Math.abs(g).toFixed(2) + '</b><span>de $' + mil(m.roiN * 10) + ' puestos · ' + (m.roi < 0 ? '−' : '+') + Math.abs(100 * m.roi).toFixed(1) + '%</span></div><p class="n">Con el precio de Kalshi al guardar cada una, sin contar su comisión.' + (m.roiN < 100 ? ' Con menos de 100 esto todavía cambia mucho de un día a otro.' : '') + '</p>'); }
  var e = M.evolucion(l); h += tar('Semana por semana', '- - lo que decía', '<div class="ba" style="grid-template-columns:repeat(' + Math.max(4, e.length) + ',minmax(0,1fr))">' + e.map(function (q) { return '<div class="' + (q.n < 10 ? 'po' : '') + '"><b>' + pc(q.pct) + '%</b><span class="c"><i style="height:' + pc(q.pct) + '%"></i><u style="bottom:' + pc(q.dice) + '%"></u></span><small>' + corta(q.ts) + '<br>' + q.w + '/' + q.n + '</small></div>'; }).join('') + '</div><p class="n">Cada barra empieza el lunes de esa fecha.' + (ov ? ' OVA guarda sus jugadas desde el 17 de diciembre, por eso hay pocas semanas.' : '') + '</p>');
  if (!R.dep) h += tar('Por deporte', '', '<div class="q">' + M.grupos(b, 'dep').map(function (q) { return '<div style="--c:' + DEP[q.k][2] + '"><div><span>' + DEP[q.k][1] + ' ' + DEP[q.k][0] + '</span><b>' + pc(q.pct) + '%</b></div><span class="l"><i style="width:' + pc(q.pct) + '%"></i></span><small>' + q.w + ' de ' + q.n + ' · decía ' + pc(q.dice) + '%' + pocas(q.n) + '</small></div>'; }).join('') + '</div>');
  var fila = function (q, n) { return '<div class="f"><span>' + n + '<small>' + mil(q.w) + ' de ' + mil(q.n) + pocas(q.n) + '</small></span><span>' + pc(q.dice) + '%</span><b>' + pc(q.pct) + '%</b></div>'; }, cab = '<div class="f h"><span></span><span>Decía</span><span>Acertó</span></div>';
  if (ov) h += tar('Por tipo de jugada', '', cab + M.grupos(l, 'mer').map(function (q) { return fila(q, MER[q.k]); }).join(''));
  return h + tar('¿Se cumple el %?', '', cab + M.calibra(l).map(function (q) { return fila(q, 'De ' + q.a + ' a ' + (q.a + 9) + '%'); }).join('') + '<p class="n">Si «Acertó» se parece a «Decía», el % es de fiar.</p>');
}

/* ---------- 2 · Jugadas ---------- */
function desde(c) { var h = M.dia0(D.foto && D.liga ? Date.parse(D.liga.generado) : Date.now()), d = function (n) { var x = new Date(h); return +new Date(x.getFullYear(), x.getMonth(), x.getDate() + n); }; return c === 'hoy' ? [h, 0] : c === 'ayer' ? [d(-1), h] : c === '7' ? [d(-6), 0] : [0, 0]; }
function kal(x) { return I.enKalshi(x.txt, { dep: x.dep, local: x.local, visita: x.visita }); }
function frase(k) { return 'En Kalshi: el ' + k.s + ' de «' + (k.k === 'gana' ? 'Gana ' + k.e : k.k ? k.e + ' gana por más de ' + k.l : k.m) + '»'; }
function est(x) { return x.r === 1 ? ['s', 'Acertó'] : x.r === 0 ? ['m', 'Falló'] : ['', x.est === 'pend' ? 'Por jugarse' : 'No cuenta']; }
function dias(l, n, f, k) { var k0 = '', h = '', ab = false; l.slice(0, n).forEach(function (x) { var d = I.diaDe(x.ts); if (d !== k0) { k0 = d; h += (ab ? '</div>' : '') + '<h3 class="di">' + larga(x.ts) + '</h3><div class="t li ' + (k || '') + '">'; ab = true; } h += f(x); }); return h + (ab ? '</div>' : ''); }
function lJug() {
  var c = desde(J.cu), l = M.filtra(D.ova, { q: J.q, est: J.est, dep: J.dep, mer: J.mer, desde: c[0], hasta: c[1] }).sort(function (a, b) { return b.ts - a.ts; }), m = M.mide(l); if (!l.length) return '<div class="t va">' + (D.uno ? 'Nada con esos filtros.' : 'No se pudo leer el registro.') + '</div>';
  return '<div class="t r3' + (m.pend ? ' r4' : '') + '"><div><b>' + l.length + '</b>jugadas</div><div class="s"><b>' + m.w + '</b>acertó</div><div class="m"><b>' + (m.n - m.w) + '</b>falló</div>' + (m.pend ? '<div><b>' + m.pend + '</b>por jugarse</div>' : '') + '</div>' + dias(l, J.n, function (x) { var k = kal(x), e = est(x), p = casa(x); return '<button type="button" class="fi" ' + (p ? 'data-p="' + esc(p.id) + '"' : 'disabled') + '><i aria-hidden="true">' + DEP[x.dep][1] + '</i><span><b>' + esc(k.t) + '</b><span>' + esc(x.local) + ' – ' + esc(x.visita) + (x.fin ? ' · ' + esc(x.fin) : '') + '</span></span><em class="' + e[0] + '">' + e[1] + '<small>' + pc(x.p) + '%' + (x.kal ? ' · ' + x.c + '¢' : '') + '</small></em></button>'; }) + (l.length > J.n ? '<button type="button" class="bt" data-mas="J">Ver más</button>' : '');
}
/* el partido de una jugada: mismo id de ESPN */
function casa(x) { var id = String(x.id).split('/').pop(); return D.par.filter(function (p) { return p.dep === x.dep && String(p.it.ext) === id; })[0]; }
function vJug() { return busca('J', J.q) + chips('J.est', [['', 'Todas'], ['g', 'Acertó'], ['p', 'Falló']], J.est) + '<div class="se">' + sel('J.dep', [['', 'Todos los deportes']].concat(['futbol', 'nba', 'nhl', 'nfl', 'mlb'].map(function (d) { return [d, DEP[d][0]]; })), J.dep, 'Deporte') + sel('J.cu', [['', 'Desde siempre'], ['hoy', 'Hoy'], ['ayer', 'Ayer'], ['7', 'Últimos 7 días']], J.cu, 'Cuándo') + '</div><div class="se" style="grid-template-columns:1fr">' + sel('J.mer', [['', 'Todo tipo de jugada']].concat(['gan', 'han', 'equ', 'dob', 'tot', 'amb', 't1'].map(function (k) { return [k, MER[k]]; })), J.mer, 'Tipo de jugada') + '</div><div id="l" aria-live="polite">' + lJug() + '</div>'; }

/* ---------- 3 · Partidos terminados ---------- */
var US = /^(nba|nhl|nfl|mlb)$/;
function lados(x) { var L = { n: I.corto(x.local, x.dep), g: x.gl, w: x.it.res === 'L', i: 0 }, A = { n: I.corto(x.visita, x.dep), g: x.gv, w: x.it.res === 'A', i: 1 }; return US.test(x.dep) ? [A, L] : [L, A]; }
function pick(x) { return x.pick === 'D' ? 'Empate' : I.corto(x.pick === 'L' ? x.local : x.visita, x.dep); }
function lPar() {
  var l = M.filtra(D.par, { q: P.q, dep: P.dep }).filter(function (x) { return x.est !== 'pend'; }).sort(function (a, b) { return b.ts - a.ts; }); if (!l.length) return '<div class="t va">' + (D.reg ? 'Nada terminado con ese nombre.' : 'No se pudo leer el registro.') + '</div>';
  return dias(l, P.n, function (x) { var e = est(x); return '<button type="button" class="fi" data-p="' + esc(x.id) + '"><i aria-hidden="true">' + DEP[x.dep][1] + '</i><span>' + lados(x).map(function (q) { return '<span class="e ' + (q.w ? 'w' : '') + '" style="font-size:16.500px;margin:0;' + (q.w ? 'color:var(--tx)' : '') + '"><span style="all:unset">' + esc(q.n) + '</span><span style="all:unset">' + (num(q.g) ? q.g : q.w ? '✓' : '') + '</span></span>'; }).join('') + '</span><em class="' + e[0] + '">' + e[1] + '<small>' + esc(pick(x)) + ' ' + pc(x.p) + '%</small></em></button>'; }, 'pa') + (l.length > P.n ? '<button type="button" class="bt" data-mas="P">Ver más</button>' : '');
}
function vPar() { return busca('P', P.q) + deps('P.dep', P.dep) + '<div id="l" aria-live="polite">' + lPar() + '</div>'; }

/* ---------- el partido abierto ---------- */
var OPI = { mercado: 'Mercado', polymarket: 'Polymarket', modelo: 'Tu modelo', espn: 'ESPN', consenso: 'Consenso', nfelo: 'nfelo', clubelo: 'ClubElo', tennisabstract: 'Tennis Abstract' };
var FA = { fOpi: '{a} de {b} fuentes veían ganando a {e}', fMargen: 'Diferencia por juego: {e} {a}, {r} {b}', fCasa: '{e} había ganado {a} de {b} en casa; {r}, {c} de {q} de visita', fFuera: '{e} había ganado {a} de {b} de visita; {r}, {c} de {q} en casa', fForma: 'Últimos {n}: {e} ganó {a} y {r} {b}', fDesc: '{e} había jugado el día antes' };
function pon(s, v) { return s.replace(/\{(\w+)\}/g, function (m, k) { return v[k] == null ? '' : esc(v[k]); }); }
var abierto = null;
function abre(id) {
  var x = D.par.filter(function (q) { return q.id === id; })[0]; if (!x) return; abierto = id; var f = M.paraFicha(x), S = F.fuentes(x.dep), ver = function (hist) {
    if (abierto !== id) return; var pe = x.est === 'pend', Z = F.junta(f, { hist: hist }, D.liga), l = lados(x), ov = D.ova.filter(function (o) { return casa(o) === x; })[0], fa = Z.fac || [], op = F.opiniones(f);
    var h = '<header><button type="button" class="vu" data-c aria-label="Volver">‹</button><strong>OVA</strong><span>' + esc(I.comp(x.ruta) || DEP[x.dep][0]) + ' · ' + corta(x.ts) + ', ' + hora(x.ts) + '</span></header><section class="t mc">' + '<div class="' + (l[0].w ? 'w' : '') + '"><b>' + (num(l[0].g) ? l[0].g : l[0].w ? '✓' : pe ? pc(x.P[l[0].i]) + '%' : '·') + '</b><span>' + esc(l[0].n) + '</span></div><p>' + (x.est === 'ok' ? 'Final' : pe ? hora(x.ts) : 'No cuenta') + '</p><div class="' + (l[1].w ? 'w' : '') + '"><b>' + (num(l[1].g) ? l[1].g : l[1].w ? '✓' : pe ? pc(x.P[l[1].i]) + '%' : '·') + '</b><span>' + esc(l[1].n) + '</span></div></section>';
    if (ov) { var k = kal(ov), e = est(ov); h += tar('OVA escogió · ' + e[1], '', '<div class="g">' + aro(ov.p, ov.r === 1 ? '#3DD68C' : ov.r === 0 ? '#FF6B5E' : '#F0CE6B') + '<div><h3>' + esc(k.t) + '</h3><p>' + (ov.kal ? esc(frase(k)) + (ov.r == null ? '. Cuesta ' : '. Costaba ') + ov.c + '¢' : 'Sin precio de Kalshi') + '</p></div></div>', ov.r === 1 ? 'rs' : ov.r === 0 ? 'rs no' : 'rs pe'); }
    h += x.est === 'ok' ? tar('Su favorito · ' + (x.r ? 'ganó' : 'no ganó'), '', '<div class="g">' + aro(x.p, x.r ? '#3DD68C' : '#FF6B5E') + '<div><h3>' + (x.pick === 'D' ? 'Empate' : 'Gana ' + esc(pick(x))) + '</h3><p>' + (ov ? 'Antes del juego' : 'OVA no escogió jugada aquí') + '</p></div></div>', ov ? '' : 'rs ' + (x.r ? '' : 'no')) : pe ? '' : '<div class="t va">Se aplazó, se suspendió o no quedó con un resultado claro.</div>';
    var ff = fa.filter(function (q) { return FA[q.k]; }); if (ff.length) h += tar(pe ? 'Lo que se sabe' : 'Lo que se sabía antes', '', '<div class="pq">' + [[1, 'A favor de ' + pick(x)], [-1, 'En contra'], [0, 'Parejo']].map(function (g) { var q = ff.filter(function (y) { return y.s === g[0]; }); return q.length ? '<h3>' + esc(g[1]) + '</h3>' + q.map(function (y) { return '<p><span aria-hidden="true">' + y.i + '</span><span>' + pon(pe ? FA[y.k].replace('veían', 'ven').replace('había ganado', 'ganó').replace('había jugado el día antes', 'jugó ayer') : FA[y.k], y.v) + '</span></p>'; }).join('') : ''; }).join('') + '</div>');
    if (op.length) h += tar(pe ? 'Qué dice cada uno' : 'Qué decía cada uno', esc(pick(x)), op.map(function (q) { return '<div class="ob"><span>' + (OPI[q.k] || q.k) + '</span><i><u style="width:' + pc(q.p) + '%"></u></i><b>' + pc(q.p) + '%</b></div>'; }).join(''));
    var jg = (f.jg || []).filter(function (q) { return num(q[2]) && !/^Gana /.test(q[0]); }).sort(function (a, b) { return b[2] - a[2]; }); if (jg.length) h += tar('Las otras jugadas', '', jg.map(function (q) { var k = I.enKalshi(q[0], f); return '<div class="f" style="grid-template-columns:minmax(0,1fr) auto"><span>' + esc(k.t) + '<small>' + (pe ? '' : 'decía ') + pc(q[2]) + '%</small></span><b class="' + (q[5] === 1 ? 's' : q[5] === 0 ? 'm' : '') + '">' + (q[5] === 1 ? 'Salió' : q[5] === 0 ? 'No salió' : '') + '</b></div>'; }).join(''));
    $('p').innerHTML = h; if (!$('p').open) $('p').showModal();
  };
  ver(null); $('p').scrollTop = 0; if (S.hist) lee(S.hist[0], S.hist[1]).then(function (h) { if (h) ver(h); });
}

/* ---------- pintar y tocar ---------- */
var VS = { rec: ['Récord', vRec], jug: ['Jugadas', vJug], par: ['Partidos', vPar] };
function pinta() {
  $('tabs').innerHTML = Object.keys(VS).map(function (k) { return '<button type="button" role="tab" data-v="' + k + '" aria-selected="' + (k === V) + '">' + VS[k][0] + '</button>'; }).join('');
  $('v').innerHTML = !D.listo ? '<div class="t va">Leyendo el registro…</div>' : (!D.reg && !D.uno ? '<div class="t va">No se pudo leer el récord. Revisa el internet y vuelve a abrir.</div>' : VS[V][1]()) + (D.foto && D.liga ? '<p class="n" style="text-align:center">Foto de los datos del ' + corta(Date.parse(D.liga.generado)) + ', ' + hora(Date.parse(D.liga.generado)) + '</p>' : '');
}
var Z = { R: R, J: J, P: P }, L = { J: lJug, P: lPar };
function cambia(id, w) { var p = id.split('.'), o = Z[p[0]]; if (p[1] === 'dep' && p[0] !== 'J' && o.dep === w) w = ''; o[p[1]] = w; if (o.n) o.n = p[0] === 'J' ? 30 : 25; pinta(); var n = document.querySelector('[data-d="' + id + '"][data-w="' + w + '"],[data-s="' + id + '"]'); if (n) n.focus({ preventScroll: true }); }
document.addEventListener('click', function (ev) {
  var b = ev.target.closest && ev.target.closest('button'); if (!b) return; var g = function (k) { return b.getAttribute(k); };
  if (g('data-v')) { V = g('data-v'); pinta(); window.scrollTo(0, 0); } else if (g('data-d')) cambia(g('data-d'), g('data-w')); else if (g('data-p')) abre(g('data-p')); else if (b.hasAttribute('data-c')) { abierto = null; $('p').close(); }
  else if (g('data-mas')) { var k = g('data-mas'); Z[k].n += 30; $('l').innerHTML = L[k](); }
});
document.addEventListener('change', function (ev) { var k = ev.target.getAttribute('data-s'); if (k) cambia(k, ev.target.value); });
document.addEventListener('input', function (ev) { var k = ev.target.getAttribute('data-q'); if (k) { Z[k].q = ev.target.value; $('l').innerHTML = L[k](); } });
/* ‹ vuelve a donde estabas (la portada o Hoy → Más) */
var vu = $('vuelve'); if (vu) vu.addEventListener('click', function (ev) { if (history.length > 1 && document.referrer.indexOf(location.origin) === 0) { ev.preventDefault(); history.back(); } });
$('p').addEventListener('close', function () { abierto = null; });
pinta(); carga();
})();
