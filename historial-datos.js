/* OVA · Récord: las cuentas, sin pantalla (22-dic-2026). SOLO LEE lo que ya calificaron los robots: no calcula ninguna probabilidad.
   Junta tres piezas probadas: nombres y frases de Kalshi, la explicación de un partido, y las medidas (aciertos, ROI, semanas, margen). */
/* OVA SPORTS INTELLIGENCE · el Inicio (etapa 1; la ficha del partido es intel-ficha.js, etapa 2; 22-dic-2026, rama ova-redesign).
   SOLO LEE. No calcula probabilidades ni escribe nada de OVA: los % salen tal como los deja el robot.
     · liga.json (rama liga): proximos[] = {dep, ts, local, visita, tit, pick, p, pick: L local / A visita / D empate, ps:{modelo, mercado…}[local, visita, empate], jg:[[texto, grupo, %, modelo, mercado]]}
     · uno.json  (rama uno):  prox (lo mejor de ahora), ayer, todo, dep, siete
     · tuspicks.js: tus picks del teléfono (solo lectura)
   Lo único que guarda es el idioma, en su propia llave (intel_idioma). Funciones puras en OVARec; intel-pruebas.js las revisa. */
(function (root) {
'use strict';
var BASE = 'https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/';
var DEPS = ['mlb', 'futbol', 'nba', 'nhl', 'nfl', 'tenis'], NOM = { mlb: 'MLB', nba: 'NBA', nhl: 'NHL', nfl: 'NFL' };
function dep(d) { return d === 'fut' ? 'futbol' : d; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function pc(x) { return Math.round(100 * x); }
function num(x) { return typeof x === 'number' && isFinite(x); }

/* ---------- nombres y colores (solo adorno) ---------- */
var DOS = /(Blue Jackets|Golden Knights|Maple Leafs|Red Wings|Trail Blazers|Red Sox|White Sox|Blue Jays)$/;
function corto(n, d) { n = String(n || ''); if (d === 'futbol' || d === 'tenis') return n; var m = n.match(DOS); return m ? m[1] : n.split(' ').pop(); }
var EQ = { /* sigla y color de cada equipo */
  nba: 'Hawks ATL C8102E|Celtics BOS 007A33|Nets BKN 3A3F45|Hornets CHA 1D8CA0|Bulls CHI CE1141|Cavaliers CLE 860038|Mavericks DAL 0053BC|Nuggets DEN 1D428A|Pistons DET C8102E|Warriors GS 1D428A|Rockets HOU CE1141|Pacers IND 1B4E9B|Clippers LAC C8102E|Lakers LAL 6B3FA0|Grizzlies MEM 5D76A9|Heat MIA 98002E|Bucks MIL 00601F|Timberwolves MIN 236192|Pelicans NO 85714D|Knicks NY 006BB6|Thunder OKC 007AC1|Magic ORL 0077C0|76ers PHI 006BB6|Suns PHX E56020|Trail_Blazers POR E03A3E|Kings SAC 5A2D81|Spurs SA 6F7A82|Raptors TOR CE1141|Jazz UTAH 5B3A8E|Wizards WSH C8102E',
  nhl: 'Ducks ANA E8632B|Bruins BOS B98A12|Sabres BUF 1C4FA0|Flames CGY D2001C|Hurricanes CAR CC0000|Blackhawks CHI CF0A2C|Avalanche COL 8A2F47|Blue_Jackets CBJ 1F4C8F|Stars DAL 00804C|Red_Wings DET CE1126|Oilers EDM E5561B|Panthers FLA C8102E|Kings LA 6C757C|Wild MIN 1E6B4A|Canadiens MTL AF1E2D|Predators NSH C99211|Devils NJ CE1126|Islanders NYI 1A66B3|Rangers NYR 1C4FC0|Senators OTT C52032|Flyers PHI E0501B|Penguins PIT B98A12|Sharks SJ 00808A|Kraken SEA 2E8E97|Blues STL 1C55B8|Lightning TB 1E50A2|Maple_Leafs TOR 1D4FA3|Mammoth UTAH 4C8FB8|Canucks VAN 1F6F8B|Golden_Knights VGK 9A8347|Capitals WSH C8102E|Jets WPG 1F4C8F',
  nfl: 'Cardinals ARI 97233F|Falcons ATL A71930|Ravens BAL 4B3A9B|Bills BUF 1650A8|Panthers CAR 0085CA|Bears CHI C83803|Bengals CIN E0501B|Browns CLE 8A4B1F|Cowboys DAL 2B5CA6|Broncos DEN E0501B|Lions DET 0076B6|Packers GB 2D5E4C|Texans HOU A71930|Colts IND 1B4E9B|Jaguars JAX 006778|Chiefs KC E31837|Raiders LV 6F7A82|Chargers LAC 0080C6|Rams LAR 1C4FC0|Dolphins MIA 008E97|Vikings MIN 5B3FA0|Patriots NE 1F4C8F|Saints NO 9F8958|Giants NYG 1C3FA8|Jets NYJ 1E6B4A|Eagles PHI 00606B|Steelers PIT B98A12|49ers SF AA0000|Seahawks SEA 3E7A2F|Buccaneers TB D50A0A|Titans TEN 4B92DB|Commanders WSH 773141' }, MAPA = {};
Object.keys(EQ).forEach(function (d) { MAPA[d] = {}; EQ[d].split('|').forEach(function (x) { var p = x.split(' '); MAPA[d][p[0].replace('_', ' ')] = [p[1], '#' + p[2]]; }); });
function equipo(n, d) {
  var c = corto(n, d), m = MAPA[d] && MAPA[d][c]; if (m) return { n: c, s: m[0], c: m[1] };
  var pal = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\b(FC|CF|AC|AFC|SC)\b/g, '').trim(), h = 0, i; for (i = 0; i < c.length; i++) h = (h * 31 + c.charCodeAt(i)) >>> 0;
  return { n: c, s: (d === 'tenis' ? pal.split(/\s+/).pop() : pal.replace(/\s/g, '')).slice(0, 3).toUpperCase(), c: ['#1C4FA0', '#A71930', '#1E6B4A', '#6B3FA0', '#B0600F', '#1F6F8B'][h % 6] };
}

/* ---------- lecturas (puras) ---------- */
function diaDe(ts) { var d = new Date(ts); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
/* los juegos de un día (y de un deporte), por hora; a la misma hora, el más claro primero */
function juegos(liga, dia, d) {
  return ((liga && liga.proximos) || []).filter(function (x) { return x && x.ts && diaDe(x.ts) === dia && (!d || dep(x.dep) === d); }).sort(function (a, b) { return a.ts - b.ts || (b.p || 0) - (a.p || 0); });
}
/* el favorito tal como lo deja el robot: quién y su %. deMerc = en ese deporte el titular es el mercado, y así se dice */
function favorito(x) {
  var lado = x && { L: 'L', A: 'V', D: 'E' }[x.pick];   /* el robot escribe L = local, A = visita, D = empate (pickDe en scripts/liga.js) */
  if (!lado || !num(x.p)) return null;
  return { lado: lado, p: x.p, deMerc: x.tit === 'mercado' };
}
/* modelo y mercado del MISMO lado (el del favorito) y cuánto se separan, en puntos */
function contra(x) {
  var f = favorito(x), ps = (x && x.ps) || {}, i = f ? { L: 0, V: 1, E: 2 }[f.lado] : -1, a = ps.modelo && ps.modelo[i], b = ps.mercado && ps.mercado[i];
  return f && num(a) && num(b) ? { lado: f.lado, mod: a, mer: b, dif: pc(a) - pc(b) } : null;
}
function separados(l, n) {
  return l.map(function (x) { return { x: x, c: contra(x) }; }).filter(function (o) { return o.c; }).sort(function (a, b) { return Math.abs(b.c.mod - b.c.mer) - Math.abs(a.c.mod - a.c.mer); }).slice(0, n || 3);
}
/* una línea del robot dicha como la vende Kalshi: el «+6.5» de un equipo es el No de «el rival gana por más de 6.5» */
function enKalshi(t, x) {
  t = String(t || '').replace(/\s*\((alterna|alt)\)\s*$/i, ''); var d = dep(x.dep), L = corto(x.local, d), V = corto(x.visita, d), m;
  var lado = function (n) { return n === x.local || n === L ? 'L' : n === x.visita || n === V ? 'V' : x.local.indexOf(n) >= 0 ? 'L' : x.visita.indexOf(n) >= 0 ? 'V' : null; }, C = { L: L, V: V }, O = { L: V, V: L }, k;
  if ((m = t.match(/^(.+) \+(\d+(?:\.\d+)?)$/)) && (k = lado(m[1]))) return { s: 'No', k: 'ganaPor', e: O[k], l: m[2], t: C[k] + ' +' + m[2] };
  if ((m = t.match(/^(.+) o empate$/)) && (k = lado(m[1]))) return { s: 'No', k: 'gana', e: O[k], t: C[k] + ' o empate' };
  [x.local, x.visita].forEach(function (n) { t = t.split(n).join(corto(n, d)); });
  if (/(^|\s)menos de \d/i.test(t)) return { s: 'No', m: t.replace(/menos de/, 'más de').replace(/Menos de/, 'Más de'), t: t };
  if (t === 'No anotan los dos') return { s: 'No', m: 'Ambos anotan', t: t };
  return { s: 'Sí', m: t, t: t };
}
/* % de aciertos con los juegos que ya se calificaron; sin juegos, null */
function tasa(o) { return o && o.n > 0 && num(o.si) ? o.si / o.n : null; }
function dicho(o) { return o && o.n > 0 && num(o.esp) ? o.esp / o.n : null; }

/* nombre de la competencia y las frases del robot en inglés (el robot escribe en español) */
var COMP = { 'eng.1': 'Premier League', 'esp.1': 'LaLiga', 'ita.1': 'Serie A', 'ger.1': 'Bundesliga', 'fra.1': 'Ligue 1', 'uefa.champions': 'Champions League', 'uefa.europa': 'Europa League', 'uefa.europa.conf': 'Conference League', 'fra.coupe_de_france': 'Coupe de France', 'esp.copa_del_rey': 'Copa del Rey', 'eng.fa': 'FA Cup', 'eng.league_cup': 'Carabao Cup', 'ger.dfb_pokal': 'DFB-Pokal', 'ita.coppa_italia': 'Coppa Italia', wta: 'WTA', atp: 'ATP', nba: 'NBA', nhl: 'NHL', nfl: 'NFL', mlb: 'MLB' };
function comp(r) { return COMP[String(r || '').split('/').pop()] || ''; }
var EN = [[/^Gana (.+)$/, '$1 win'], [/^(.+) gana por más de /, '$1 win by over '], [/^(.+) gana$/, '$1 win'], [/ o empate$/, ' or draw'], [/^Empate$/, 'Draw'], [/Gol en el 1\.er tiempo/, 'Goal in the 1st half'], [/^No anotan los dos$/, 'Both teams to score: no'], [/^Ambos anotan$/, 'Both teams to score'], [/ mete gol$/, ' to score'], [/ mete (\d) o más$/, ' to score $1+'], [/^Más de /, 'Over '], [/^Menos de /, 'Under '], [/ más de /, ' over '], [/ menos de /, ' under '], [/ goles/, ' goals'], [/ puntos/, ' points'], [/ carreras/, ' runs'], [/ \(alterna\)/, ' (alternate)'], [/^Archivo /, 'Archive '], [/^Fuerza de copas$/, 'Cup strength'], [/^Inspector$/, 'Inspector'], [/^Lesionados$/, 'Injuries'], [/^Liga de modelos$/, 'Model league'], [/ fútbol$/, ' soccer']];
function ingles(s) { return EN.reduce(function (a, q) { return a.replace(q[0], q[1]); }, String(s == null ? '' : s)); }

var API = { comp: comp, ingles: ingles, juegos: juegos, favorito: favorito, contra: contra, separados: separados, enKalshi: enKalshi, tasa: tasa, dicho: dicho, corto: corto, equipo: equipo, diaDe: diaDe, dep: dep, esc: esc, DEPS: DEPS };
root.OVARec = API;
if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
/* OVA SPORTS INTELLIGENCE · etapa 2: la ficha del partido (22-dic-2026, rama ova-redesign).
   SOLO LEE. No calcula ninguna probabilidad: todas vienen del robot de la liga (liga.json). Lo que hace aquí es juntar y explicar:
     · cuotas de DraftKings (rama datos, odds-<dep>.json) y precio de Kalshi (rama kalshi)       · bajas y porteros (rama datos, lesiones-<dep>.json)
     · resultados ya jugados (hist-nhl/nfl.json en main, cierres-nba.json en la rama cierres)     · la jugada que escogió OVA (rama uno, uno-registro.json)
     · qué tan seguido se cumplió ese % en temporadas pasadas (liga.json → historia)
   Reutiliza OVAForma.calc (forma.js) y las conversiones de cuotas de OVAEdge (ovaedge.js): no hay una segunda versión de esas cuentas.
   Los factores EXPLICAN, no mueven el % (medido: docs/MEDICION-RAZONAMIENTO-2026-12.md). */
(function (root) {
'use strict';
var I = root.OVARec || (typeof require === 'function' ? root.OVARec : null), num = function (x) { return typeof x === 'number' && isFinite(x); }, pc = function (x) { return Math.round(100 * x); };
function forma() { return root.OVAForma || (typeof require === 'function' ? require('./forma.js') : null); }
function edge() { return root.OVAEdge || (typeof require === 'function' ? require('./ovaedge.js') : null); }
var US = { nba: 1, nhl: 1, nfl: 1 };

/* ---------- de dónde sale cada cosa: [rama, archivo] ---------- */
function fuentes(d) {
  if (!US[d]) return {};
  return { odds: ['datos', 'odds-' + d], les: ['datos', 'lesiones-' + d], kal: ['kalshi', 'kalshi-' + d], hist: d === 'nba' ? ['cierres', 'cierres-nba'] : ['main', 'hist-' + d], uno: ['uno', 'uno-registro'] };
}

/* ---------- lecturas puras ---------- */
/* resultados en un solo formato, con el NOMBRE del equipo como id: [{h, a, hs, as, ts, done, so, ot}] */
function resultados(j) {
  if (!j) return []; if (j.g && j.teams) return j.g.map(function (r) { var H = j.teams[r[2]], A = j.teams[r[3]]; return { ts: r[1], h: H && H[0], a: A && A[0], hs: r[4], as: r[5], done: true, ty: r[6], so: !!(r[7] & 1), ot: !!(r[7] & 2) }; }).filter(function (g) { return g.h && g.a && g.ty !== 1; });
  var o = []; Object.keys(j.temps || {}).forEach(function (k) { (j.temps[k].juegos || []).forEach(function (g) { if (g.done && !g.skip && g.ty !== 1) o.push({ ts: g.ts, h: g.nh, a: g.na, hs: g.hs, as: g.as, done: true, so: !!g.so, ot: !!g.ot }); }); }); return o;
}
var am = function (x) { var n = parseInt(String(x == null ? '' : x).replace(/^EVEN$/i, '100').replace('+', ''), 10); return isFinite(n) && Math.abs(n) >= 100 ? n : null; };
/* cuota de la casa del partido: ganador ahora y al abrir (americana), línea y total. null si no hay */
function cuota(j, ext) {
  var q = j && j.juegos && j.juegos[ext]; q = q && q.o; if (!q) return null; var m = q.moneyline || {}, g = function (s, k) { return am(m[s] && m[s][k] && m[s][k].odds); };
  var o = { L: g('home', 'close'), V: g('away', 'close'), L0: g('home', 'open'), V0: g('away', 'open'), linea: num(q.spread) ? q.spread : null, total: num(q.overUnder) ? q.overUnder : null }; return o.L && o.V ? o : null;
}
function justa(a, b) { return a && b ? edge().devig([a, b], 'mult').probs[0] : null; }   /* % sin la comisión de la casa */
/* precio de compra en Kalshi de cada lado, en centavos. Las siglas no siempre son iguales (GS/GSW, WSH/WAS): tienen que casar los DOS equipos */
function kalshi(j, x) {
  var d = I.dep(x.dep), L = I.equipo(x.local, d).s, V = I.equipo(x.visita, d).s, ig = function (a, b) { a = a === 'WSH' ? 'WAS' : a; b = b === 'WSH' ? 'WAS' : b; return a === b || a.indexOf(b) === 0 || b.indexOf(a) === 0; };
  var dia = new Date(x.ts - 5 * 36e5).toISOString().slice(0, 10), l = ((j && j.juegos) || []).filter(function (g) { return g.d === dia && g.e && g.e.length === 2; }), r = null;
  l.forEach(function (g) { [[0, 1], [1, 0]].forEach(function (p) { if (ig(g.e[p[0]].s, L) && ig(g.e[p[1]].s, V)) r = { L: g.e[p[0]].c, V: g.e[p[1]].c }; }); });
  return r && r.L > 0 && r.L < 100 && r.V > 0 && r.V < 100 ? r : null;
}
/* OVA EDGE de un lado: lo que cuesta, lo que eso implica, lo que dice OVA y lo que se espera por cada $100. Sin precio no hay nada que decir */
function ventaja(p, cent, amer) {
  var e = {}; if (!num(p)) return null;
  if (cent) e.kal = { precio: cent, imp: cent / 100, dif: pc(p) - cent, ve: 100 * (p / (cent / 100) - 1) };
  if (amer) { var im = edge().amToProb(amer); e.casa = { precio: amer, imp: im, dif: pc(p) - pc(im), ve: 100 * (p * edge().amToDec(amer) - 1) }; }
  return e.kal || e.casa ? e : null;
}
/* cuántas veces se cumplió ese % en temporadas pasadas: la zona la escribe el robot en cada juego */
function cumple(liga, x) {
  var D = liga && liga.historia && liga.historia.deportes, H = D && (D[I.dep(x.dep)] || D[x.dep]), z = H && H.zonas && H.zonas[x.zona]; if (!z || !(z[0] >= 100)) return null;
  return { n: z[0], w: z[1], pct: z[1] / z[0], zona: String(x.zona).split(' · ')[0], lado: /local/.test(x.zona) ? 'L' : /visita/.test(x.zona) ? 'V' : null, desde: String(H.desde || '').slice(0, 4), hasta: String(H.hasta || '').slice(0, 4) };
}
/* qué dice cada opinión que guarda el robot, del lado del favorito */
var OPI = ['ova', 'mercado', 'polymarket', 'modelo', 'espn', 'consenso', 'nfelo', 'clubelo', 'tennisabstract'];
function opiniones(x) { var f = I.favorito(x), i = f ? { L: 0, V: 1, E: 2 }[f.lado] : -1; return f ? OPI.filter(function (k) { return k !== 'ova' && x.ps && x.ps[k] && num(x.ps[k][i]); }).map(function (k) { var q = x.ps[k], may = Math.max(q[0], q[1], q[2] || 0); return { k: k, p: q[i], fav: q[i] >= may - 1e-9 }; }) : []; }
/* lo que escogió OVA para ESTE partido (solo si todavía no empezó cuando lo guardó) */
function escogida(j, x) { var k = I.dep(x.dep) === 'futbol' ? 'fut/' + String(x.ruta || '').split('/').pop() + '/' + x.ext : x.dep + '/' + x.ext, p = j && j.picks && j.picks[k]; return p && num(p.p) ? p : null; }
function bajas(j, eq) { var e = j && j.equipos && j.equipos[eq]; return e ? (e.l || []).filter(function (b) { return !/day-to-day|questionable|probable/i.test(b.s || ''); }) : null; }
function dudas(j, eq) { var e = j && j.equipos && j.equipos[eq]; return e ? (e.l || []).filter(function (b) { return /day-to-day|questionable/i.test(b.s || ''); }) : []; }
function portero(j, x) { var g = ((j && j.juegan) || []).filter(function (q) { return String(q.id) === String(x.ext); })[0]; if (!g) return null; var c = {}; (g.cambios || []).forEach(function (k) { c[k.eq === x.local ? 'L' : 'V'] = k; }); return { L: g.gh, V: g.ga, cambio: c }; }
function caraACara(l, a, b, ts) { return l.filter(function (g) { return g.ts < ts && ((g.h === a && g.a === b) || (g.h === b && g.a === a)); }).sort(function (p, q) { return q.ts - p.ts; }).slice(0, 5); }

/* ---------- por qué: factores con dirección. s = 1 a favor del favorito, −1 en contra, 0 parejo. Los textos van por clave (intel-idioma.js) ---------- */
function factores(x, D) {
  var f = I.favorito(x); if (!f || f.lado === 'E') return []; var o = [], d = I.dep(x.dep), F = f.lado, R = F === 'L' ? 'V' : 'L', n = { L: I.corto(x.local, d), V: I.corto(x.visita, d) }, full = { L: x.local, V: x.visita };
  var ops = opiniones(x), si = ops.filter(function (q) { return q.fav; }).length;
  if (ops.length > 1) o.push({ k: 'fOpi', i: '🧠', s: si === ops.length ? 1 : si * 2 < ops.length ? -1 : 0, v: { a: si, b: ops.length, e: n[F] } });
  var a = D.f && D.f[F], b = D.f && D.f[R];
  if (a && b && a.n >= 5 && b.n >= 5) {
    var dm = a.mT - b.mT, u = d === 'nhl' ? 0.25 : 2; o.push({ k: 'fMargen', i: '📊', s: dm > u ? 1 : dm < -u ? -1 : 0, v: { e: n[F], a: sg(a.mT), r: n[R], b: sg(b.mT) } });
    if (a.sede.n >= 3 && b.sede.n >= 3) { var ds = a.sede.pct - b.sede.pct; o.push({ k: F === 'L' ? 'fCasa' : 'fFuera', i: F === 'L' ? '🏠' : '✈️', s: ds > 0.08 ? 1 : ds < -0.08 ? -1 : 0, v: { e: n[F], a: a.sede.w, b: a.sede.n, r: n[R], c: b.sede.w, q: b.sede.n } }); }
    var df = a.u10.w - b.u10.w; o.push({ k: 'fForma', i: '🔥', s: df >= 2 ? 1 : df <= -2 ? -1 : 0, v: { e: n[F], a: a.u10.w, r: n[R], b: b.u10.w, n: Math.min(a.u10.n, b.u10.n) } });
    /* descanso solo si los resultados llegan hasta el día antes: si el archivo va atrasado, no se dice */
    if (D.alDia && (a.desc === 1) !== (b.desc === 1)) o.push({ k: 'fDesc', i: '😴', s: b.desc === 1 ? 1 : -1, v: { e: a.desc === 1 ? n[F] : n[R] } });
  }
  var pt = D.por; if (pt) [F, R].forEach(function (s) { var c = pt.cambio[s]; if (c) o.push({ k: 'fPortero', i: '🥅', s: s === F ? -1 : 1, v: { e: n[s], a: c.ahora, b: c.antes } }); });
  var pes = ((D.les && D.les.bajas) || []).filter(function (q) { return q.pesa; }); [F, R].forEach(function (s) { pes.filter(function (q) { return q.eq === full[s] && (bajas(D.les, q.eq) || []).some(function (w) { return w.n === q.n; }); }).slice(0, 2).forEach(function (q) { o.push({ k: 'fBaja', i: '🚑', s: s === F ? -1 : 1, v: { e: n[s], a: q.n } }); }); });
  var q = D.cuo; if (q && q.L0 && q.V0) { var p0 = justa(q.L0, q.V0), p1 = justa(q.L, q.V); if (F === 'V') { p0 = 1 - p0; p1 = 1 - p1; } var m = pc(p1) - pc(p0); if (Math.abs(m) >= 2) o.push({ k: 'fLinea', i: '📈', s: m > 0 ? 1 : -1, v: { e: n[F], a: pc(p0), b: pc(p1) } }); }
  return o;
}
function sg(x) { return (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x).toFixed(1); }

/* todo junto para un partido. A = {odds, les, kal, hist, uno} ya leídos (o null) */
function junta(x, A, liga) {
  A = A || {}; if (x.fin) A = { hist: A.hist, uno: A.uno };   /* ya jugado: las cuotas, las bajas y los porteros guardados son los de hoy, no los de ese día */
  var d = I.dep(x.dep), D = { dep: d, les: A.les, cuo: cuota(A.odds, x.ext), kal: A.kal ? kalshi(A.kal, x) : null, por: d === 'nhl' ? portero(A.les, x) : null, esc: escogida(A.uno, x), cum: cumple(liga, x) };
  var g = resultados(A.hist); if (g.length && US[d]) {
    D.hasta = g.reduce(function (m, q) { return q.ts < x.ts ? Math.max(m, q.ts) : m; }, 0); D.alDia = x.ts - D.hasta < 1.6 * 864e5;
    D.f = { L: forma().calc(g, x.local, x.ts, true, d), V: forma().calc(g, x.visita, x.ts, false, d) }; D.g = g; D.h2h = caraACara(g, x.local, x.visita, x.ts);
  }
  var f = I.favorito(x); if (f && f.lado !== 'E') { D.edge = ventaja(f.p, D.kal && D.kal[f.lado], D.cuo && D.cuo[f.lado]); }
  D.fac = factores(x, D); return D;
}
/* últimos 5 de un equipo, del más viejo al más nuevo */
function ultimos(D, eq, ts) { return (D.g || []).filter(function (g) { return g.ts < ts && (g.h === eq || g.a === eq); }).sort(function (a, b) { return b.ts - a.ts; }).slice(0, 5).reverse().map(function (g) { var L = g.h === eq; return { f: L ? g.hs : g.as, c: L ? g.as : g.hs, r: L ? g.a : g.h, loc: L, tot: g.hs + g.as - (g.so ? 1 : 0), ts: g.ts }; }); }

var API = { fuentes: fuentes, resultados: resultados, cuota: cuota, justa: justa, kalshi: kalshi, ventaja: ventaja, cumple: cumple, opiniones: opiniones, escogida: escogida, bajas: bajas, portero: portero, caraACara: caraACara, factores: factores, junta: junta, ultimos: ultimos };
root.OVARecFicha = API;
if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
/* OVA SPORTS INTELLIGENCE · etapas 3, 4 y 5: las cuentas del Lab, el Historial y Deportes (22-dic-2026, rama ova-redesign).
   SOLO LEE lo que ya calificaron los robots; no recalcula ninguna probabilidad ni ningún resultado:
     · liga-registro.json (rama liga): cada partido con el % que se guardó ANTES de empezar (p[modelo] = [local, visita, empate]), el titular de ese día (tit) y el resultado (res L/A/D; X = sin resultado)
     · uno-registro.json (rama uno): las jugadas que escogió OVA, con lo que costaban y si salieron
   Todo se pasa a filas iguales y de ahí salen las medidas. Mismo Brier que scripts/liga.js (suma sobre todos los resultados: 0 perfecto, 0.50 = moneda al aire con dos resultados). */
(function (root) {
'use strict';
var I = root.OVARec || (typeof require === 'function' ? root.OVARec : null);
function num(x) { return typeof x === 'number' && isFinite(x); }
var LETRA = 'LAD', MIN = 30, CHICA = 100;
function elegido(p) { var i = p[2] > p[0] && p[2] > p[1] ? 2 : p[0] >= p[1] ? 0 : 1; return { i: i, p: p[i] }; }   /* igual que pickDe en scripts/liga.js */
function titDe(x, liga) { return x.tit || (liga && liga.titular && liga.titular[x.dep]) || null; }

/* partidos: una fila por juego con el favorito del titular de ese día. r = 1 acertó, 0 falló, null = pendiente o sin resultado */
function partidos(reg, liga) {
  var o = []; Object.keys((reg && reg.items) || {}).forEach(function (k) {
    var x = reg.items[k], ti = titDe(x, liga), P = ti && x.p && x.p[ti]; if (!P) return; var e = elegido(P), ok = /^[LAD]$/.test(x.res || '');
    o.push({ src: 'par', id: k, dep: I.dep(x.dep), ruta: x.ruta || '', ts: x.ts, local: x.local, visita: x.visita, mer: 'gan', pick: LETRA[e.i], p: e.p, P: P, real: ok ? LETRA.indexOf(x.res) : -1, r: ok ? (LETRA[e.i] === x.res ? 1 : 0) : null, est: ok ? 'ok' : x.res === 'X' ? 'anulado' : 'pend', gl: x.gl, gv: x.gv, tit: ti, visto: x.t && x.t[ti], it: x });
  }); return o;
}
/* partidos del registro sin el % del titular (en fútbol, sin precio del mercado): el robot no los cuenta y aquí se dice cuántos son */
function sinPct(reg, liga) { return Object.keys((reg && reg.items) || {}).map(function (k) { return reg.items[k]; }).filter(function (x) { var ti = titDe(x, liga); return !(ti && x.p && x.p[ti]); }); }
/* las otras jugadas de cada partido (totales, hándicap…) que el robot escribe en jg. La de ganador ya está en partidos() */
var MER = { tot: 'tot', han: 'han', btts: 'amb' };
function lineas(reg) {
  var o = []; Object.keys((reg && reg.items) || {}).forEach(function (k) {
    var x = reg.items[k]; (x.jg || []).forEach(function (j) { var m = j.e.x === 'res' ? (String(j.e.s).length === 2 ? 'dob' : null) : MER[j.e.x]; if (!m || !num(j.p)) return; var ok = j.r === 0 || j.r === 1;
      o.push({ src: 'par', id: k, dep: I.dep(x.dep), ruta: x.ruta || '', ts: x.ts, local: x.local, visita: x.visita, mer: m, txt: j.t, p: j.p, r: ok ? j.r : null, est: ok ? 'ok' : x.res ? 'anulado' : 'pend', gl: x.gl, gv: x.gv, it: x }); });
  }); return o;
}
var LADO = { L: 'gan', V: 'gan', E: 'gan', LE: 'dob', VE: 'dob', M: 'tot', N: 'tot', PL: 'han', PV: 'han', ML: 'han', MV: 'han', GL: 'equ', GV: 'equ', UL: 'equ', UV: 'equ', A: 'amb', NA: 'amb', H: 't1' };
/* las jugadas que escogió OVA. c = lo que costaba en Kalshi (centavos); kal = false: el precio no era de Kalshi y no cuenta para el ROI */
function escogidas(uno, hem) {
  var P = (uno && (hem ? uno.hem : uno.picks)) || {}; return Object.keys(P).map(function (k) { var x = P[k], q = String(x.par || '').split(' – '), ok = x.res === 0 || x.res === 1;
    return { src: hem ? 'hem' : 'ova', id: k, dep: I.dep(x.dep), ruta: k.split('/').length > 2 ? 'soccer/' + k.split('/')[1] : '', liga: x.liga, ts: x.ts, local: q[0] || '', visita: q[1] || '', mer: LADO[x.lado] || 'otr', txt: x.t, p: x.p, r: ok ? x.res : null, est: ok ? 'ok' : x.res == null ? 'pend' : 'anulado', fin: x.fin, c: x.c, kal: !!x.kal, visto: x.visto }; }).filter(function (x) { return num(x.p); });
}
/* tus picks de este teléfono (tuspicks.js, solo lectura): no traen el % de OVA, así que solo cuentan ganados y perdidos */
function tuyos(l) {
  return (l || []).filter(function (x) { return x.ts; }).map(function (x) { return { src: 'mis', id: x.app + x.ts + x.sel, dep: I.dep(x.app), ruta: '', ts: x.ts, local: x.juego || '', visita: '', mer: LADO[x.cod] || 'otr', txt: x.sel, p: null, r: x.est === 'G' ? 1 : x.est === 'P' ? 0 : null, est: x.est === 'G' || x.est === 'P' ? 'ok' : x.est === 'E' ? 'anulado' : 'pend' }; });
}

function norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
/* f = {dep, mer, est: g/p/pend/anulado, desde, hasta (ms), q (texto), ruta} */
function filtra(l, f) {
  var q = f.q ? norm(f.q).trim() : ''; return l.filter(function (x) {
    return (!f.dep || x.dep === f.dep) && (!f.mer || x.mer === f.mer) && (!f.ruta || x.ruta === f.ruta) && (!f.desde || x.ts >= f.desde) && (!f.hasta || x.ts < f.hasta) &&
      (!f.est || (f.est === 'g' ? x.r === 1 : f.est === 'p' ? x.r === 0 : x.est === f.est)) && (!q || norm(x.local + ' ' + x.visita + ' ' + (x.txt || '')).indexOf(q) >= 0);
  });
}
/* margen de una proporción (Wilson, 95%) */
function margen(w, n) { if (!n) return null; var z = 1.96, p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), s = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)); return [(c - s) / d, (c + s) / d]; }
/* las medidas. SOLO filas calificadas: lo pendiente y lo anulado nunca entra */
function mide(l) {
  var q = l.filter(function (x) { return x.r === 0 || x.r === 1; }), n = q.length, o = { n: n, w: 0, pend: l.filter(function (x) { return x.est === 'pend'; }).length, anul: l.filter(function (x) { return x.est === 'anulado'; }).length }; if (!n) return o;
  var s = 0, np = 0, b = 0, g = 0, ri = 0, rn = 0;
  q.forEach(function (x) { o.w += x.r; if (num(x.p)) { np++; s += x.p; var P = x.P && x.real >= 0 ? x.P : [x.p, 1 - x.p], k = x.P && x.real >= 0 ? x.real : x.r ? 0 : 1; P.forEach(function (v, i) { b += Math.pow(v - (i === k ? 1 : 0), 2); }); g += -Math.log(Math.max(1e-6, P[k])); }
    if (x.kal && x.c > 0 && x.c < 100) { rn++; ri += x.r ? 100 / x.c - 1 : -1; } });
  o.pct = o.w / n; o.ic = margen(o.w, n); if (np) { o.dice = s / np; o.brier = b / np; o.log = g / np; } if (rn) { o.roi = ri / rn; o.roiN = rn; }
  o.nivel = n < MIN ? 'pocas' : n < CHICA ? 'chica' : 'bien';
  if (num(o.dice)) o.lee = o.dice > o.ic[1] ? 'abajo' : o.dice < o.ic[0] ? 'arriba' : 'normal';
  return o;
}
/* lo que decía contra lo que pasó, por franjas de 10 puntos */
function calibra(l) { var o = []; for (var a = 30; a < 100; a += 10) { var q = l.filter(function (x) { return (x.r === 0 || x.r === 1) && num(x.p) && x.p * 100 >= a - 1e-9 && x.p * 100 < a + 10 - 1e-9; }); if (q.length) { var m = mide(q); m.a = a; o.push(m); } } return o; }
function lunes(ts) { var d = new Date(ts); return +new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7); }
function dia0(ts) { var d = new Date(ts); return +new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function evolucion(l, dias) { var g = {}; l.forEach(function (x) { if (x.r === 0 || x.r === 1) { var k = dias ? dia0(x.ts) : lunes(x.ts); (g[k] = g[k] || []).push(x); } }); return Object.keys(g).map(Number).sort(function (a, b) { return a - b; }).map(function (k) { var m = mide(g[k]); m.ts = k; return m; }); }
/* OVA, su modelo y el mercado en LOS MISMOS partidos: solo los que tienen los tres. Sin eso la comparación no vale */
function iguales(l) {
  var q = l.filter(function (x) { return x.est === 'ok' && x.it && x.it.p.modelo && x.it.p.mercado; }); if (!q.length) return null;
  return { n: q.length, l: ['tit', 'modelo', 'mercado'].map(function (k) { var m = mide(q.map(function (x) { var P = k === 'tit' ? x.P : x.it.p[k], e = elegido(P); return { r: LETRA[e.i] === x.it.res ? 1 : 0, p: e.p, P: P, real: x.real }; })); m.k = k; return m; }) };
}
function grupos(l, k) { var g = {}; l.forEach(function (x) { (g[x[k]] = g[x[k]] || []).push(x); }); return Object.keys(g).map(function (q) { var m = mide(g[q]); m.k = q; return m; }).filter(function (m) { return m.n; }).sort(function (a, b) { return b.n - a.n; }); }
/* cómo son los partidos de ese deporte, con los marcadores guardados */
function deporte(l) {
  var q = l.filter(function (x) { return x.est === 'ok'; }), m = q.filter(function (x) { return num(x.gl) && num(x.gv); }); if (!q.length) return null;
  return { n: q.length, loc: q.filter(function (x) { return x.it.res === 'L'; }).length / q.length, emp: q.filter(function (x) { return x.it.res === 'D'; }).length / q.length, nm: m.length, tot: m.length ? m.reduce(function (s, x) { return s + x.gl + x.gv; }, 0) / m.length : null, cer: m.length ? m.filter(function (x) { return Math.abs(x.gl - x.gv) <= (x.dep === 'nba' ? 5 : x.dep === 'nfl' ? 7 : 1); }).length / m.length : null };
}
/* un partido ya jugado, en la misma forma que los de liga.json → proximos, para abrirlo en la ficha */
function paraFicha(x) {
  var it = x.it; return { dep: it.dep, ruta: it.ruta, ext: it.ext, ts: it.ts, local: it.local, visita: it.visita, tit: x.tit, pick: x.pick, p: x.p, ps: it.p, zona: zona(x), jg: (it.jg || []).map(function (j) { return [j.t, j.g, j.p, j.o, j.m, j.r]; }), fin: { est: x.est, res: it.res, gl: it.gl, gv: it.gv } };
}
function zona(x) { var a = Math.min(85, Math.floor(x.p * 20 + 1e-9) * 5), z = a >= 85 ? '85%+' : a + '-' + (a + 5) + '%'; return x.dep === 'tenis' ? z : z + ' · ' + { L: 'local', A: 'visita', D: 'empate' }[x.pick]; }

var API = { partidos: partidos, sinPct: sinPct, lineas: lineas, escogidas: escogidas, tuyos: tuyos, filtra: filtra, mide: mide, margen: margen, calibra: calibra, evolucion: evolucion, iguales: iguales, grupos: grupos, deporte: deporte, paraFicha: paraFicha, zona: zona, norm: norm, dia0: dia0, MIN: MIN, CHICA: CHICA };
root.OVARecDatos = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
