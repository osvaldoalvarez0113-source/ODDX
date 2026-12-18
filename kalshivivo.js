/* KALSHI EN VIVO — encontrar el partido de ESPN en Kalshi y leer sus precios en centavos. Lo usan Tiempo de Ganar (en el teléfono, por el Worker kalshi-ova)
   y la grabadora (scripts/vivo.js). Solo lee. Un «Sí» a 64¢ paga $1 si acierta. «Gana o empata» se compra como el No del rival, y el Menos como el No del Más. */
(function (root) {
'use strict';
const PUENTE = 'https://kalshi-ova.osvaldoalvarez0113.workers.dev';
const MES = { JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06', JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12' };
const SIGLAS = { WAS: 'WSH', JAC: 'JAX', NOP: 'NO', SAS: 'SA', GSW: 'GS', NYK: 'NY', UTAH: 'UTA', LAK: 'LA', SJS: 'SJ', TBL: 'TB', NJD: 'NJ' };   // las mismas de prediccion.js
function sigla(s) { s = String(s || '').toUpperCase(); return SIGLAS[s] || s; }
function centavos(m, k) { const d = parseFloat(m[k + '_dollars']); if (isFinite(d)) return Math.round(d * 100); const c = parseFloat(m[k]); return isFinite(c) ? Math.round(c) : null; }
function fechaTicker(t) { const x = /-(\d{2})([A-Z]{3})(\d{2})/.exec(String(t || '')); return x && MES[x[2]] ? '20' + x[1] + '-' + MES[x[2]] + '-' + x[3] : null; }
function siglaTicker(t) { const p = String(t || '').split('-'); return p[p.length - 1] || ''; }
/* liga de ESPN → series de Kalshi (las de 90 minutos: «Regulation Time») */
const SERIES = {
  'eng.1': 'KXEPL', 'esp.1': 'KXLALIGA', 'ita.1': 'KXSERIEA', 'ger.1': 'KXBUNDESLIGA', 'fra.1': 'KXLIGUE1', 'uefa.champions': 'KXUCL', 'uefa.europa': 'KXUEL', 'uefa.europa.conf': 'KXUECL',
  'esp.copa_del_rey': 'KXCOPADELREY', 'eng.league_cup': 'KXEFLCUP', 'eng.fa': 'KXFACUP', 'ita.coppa_italia': 'KXCOPPAITALIA', 'ger.dfb_pokal': 'KXDFBPOKAL', 'fra.coupe_de_france': 'KXCOUPEDEFRANCE',
  'mex.1': 'KXLIGAMX', 'usa.1': 'KXMLS'
};
const FUERA = { fc: 1, cf: 1, afc: 1, sc: 1, ac: 1, as: 1, ss: 1, ssc: 1, cd: 1, ud: 1, sd: 1, rc: 1, ca: 1, de: 1, the: 1, club: 1, and: 1, la: 1, el: 1, le: 1 };
const ALIAS = { agf: 'aarhus', kobenhavn: 'copenhagen', wolves: 'wolverhampton', munchen: 'munich', spurs: 'tottenham' };
function palabras(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ø/g, 'o').replace(/ß/g, 'ss').split(/[^a-z0-9]+/).filter(w => w && !FUERA[w] && !/^\d+$/.test(w)).map(w => ALIAS[w] || w); }
/* 0 a 1: cuánto se parecen dos nombres (palabra igual, o una es el comienzo de la otra con 4+ letras) */
function parecido(a, b) {
  const x = palabras(a), y = palabras(b); if (!x.length || !y.length) return 0;
  const c = x.length <= y.length ? x : y, l = x.length <= y.length ? y : x;
  return c.filter(w => l.some(z => z === w || (Math.min(z.length, w.length) >= 4 && (z.indexOf(w) === 0 || w.indexOf(z) === 0)))).length / c.length;
}
/* «Castellon vs Albacete: Regulation Time Moneyline» → ['Castellon','Albacete'] */
function equiposTitulo(t) { const m = /^(.+?)\s+vs\.?\s+(.+?)(?::|$)/i.exec(String(t || '')); return m ? [m[1].trim(), m[2].trim()] : null; }
/* el evento de Kalshi de un partido: los dos equipos y la fecha (±1 día, porque Kalshi la pone en hora de Nueva York). Si empatan dos, ninguno.
   Si ningún evento tiene a los dos (Kalshi dice «Enschede» y ESPN «FC Twente»), vale el único donde uno de los dos calza completo en su lado: un equipo no juega dos veces ese día. */
function buscarEvento(eventos, p) {
  let mejor = null, mp = 0, empate = false; const solos = [];
  (eventos || []).forEach(ev => {
    const e = equiposTitulo(ev.title), d = fechaTicker(ev.event_ticker); if (!e || !d) return;
    if (Math.abs(Date.parse(d + 'T18:00:00Z') - p.ts) > 30 * 36e5) return;
    const a = parecido(e[0], p.h), b = parecido(e[1], p.a);
    if (a < 0.5 || b < 0.5) { if (a === 1 || b === 1) solos.push(ev); return; }
    if (a + b > mp) { mp = a + b; mejor = ev; empate = false; } else if (a + b === mp) empate = true;
  });
  return empate ? null : (mejor || (solos.length === 1 ? solos[0] : null));
}
function par(m) { const c = centavos(m, 'yes_ask'), v = centavos(m, 'yes_bid'); return [c, v]; }
/* mercados del ganador → [[compra, venta] local, empate, visita] */
function leer1x2(ms, p) {
  const o = [null, null, null];
  (ms || []).forEach(m => {
    if (/-TIE$/i.test(m.ticker || '')) { o[1] = par(m); return; }
    const n = String(m.yes_sub_title || '').replace(/^reg time:\s*/i, ''), a = parecido(n, p.h), b = parecido(n, p.a);
    if (a >= 0.5 && a > b) o[0] = par(m); else if (b >= 0.5 && b > a) o[2] = par(m);
  });
  return o.some(x => x) ? o : null;
}
/* «Ambos anotan» (serie …BTTS, un solo mercado: el Sí es que anotan los dos, a 90 minutos) → [compra, venta] */
function leerBtts(ms) { const m = (ms || []).find(x => /-BTTS$/i.test(x.ticker || '') && x.status !== 'closed'); return m ? par(m) : null; }
/* goles de cada equipo (serie …TEAMTOTAL: «Brentford over 0.5 goals», o en español «Brentford: más de 0,5 goles», como lo da el puente). p = {h, a} nombres de ESPN → {L: {0.5: [compra, venta], 1.5: …}, V: {…}} */
function leerEquipos(ms, p) {
  const o = { L: {}, V: {} }; let n = 0;
  (ms || []).forEach(m => { const x = /^(.+?)(?:\s+over\s|\s*:?\s*m[aá]s de\s)/i.exec(String(m.yes_sub_title || '')), l = parseFloat(m.floor_strike); if (!x || !isFinite(l) || l % 1 !== 0.5 || m.status === 'closed') return;
    const a = parecido(x[1], p.h), b = parecido(x[1], p.a); if (a >= 0.5 && a > b) { o.L[l] = par(m); n++; } else if (b >= 0.5 && b > a) { o.V[l] = par(m); n++; } });
  return n ? o : null;
}
/* NBA, NHL, NFL y MLB: hándicap («Cleveland wins by over 5.5 points») y puntos de cada equipo («Toronto over 2.5»). El equipo sale de la sigla del ticker (…-CLE6).
   p = {sh, sa} siglas de ESPN → {L: {5.5: [compra, venta]}, V: {…}} */
function leerLados(ms, p) {
  const o = { L: {}, V: {} }; let n = 0;
  (ms || []).forEach(m => { const x = /-([A-Z]+)\d+$/.exec(String(m.ticker || '')), l = parseFloat(m.floor_strike); if (!x || !isFinite(l) || l % 1 !== 0.5 || m.status === 'closed' || m.status === 'finalized') return;
    const s = sig(x[1]); if (s === sig(p.sh)) { o.L[l] = par(m); n++; } else if (s === sig(p.sa)) { o.V[l] = par(m); n++; } });
  return n ? o : null;
}
function leerGoles(ms) { const o = {}; (ms || []).forEach(m => { const l = parseFloat(m.floor_strike); if (isFinite(l) && l % 1 === 0.5) o[l] = par(m); }); return Object.keys(o).length ? o : null; }
const SIG2 = { CWS: 'CHW', AZ: 'ARI', OAK: 'ATH', WSN: 'WSH', SDP: 'SD', SFG: 'SF', TBR: 'TB', KCR: 'KC' };
function sig(x) { const s = sigla(x); return SIG2[s] || s; }
function buscarUS(eventos, p) {
  const l = (eventos || []).filter(ev => { const d = fechaTicker(ev.event_ticker), m = (ev.markets || []).map(x => sig(siglaTicker(x.ticker))); return d && Math.abs(Date.parse(d + 'T22:00:00Z') - p.ts) < 16 * 36e5 && m.length === 2 && m.includes(sig(p.sh)) && m.includes(sig(p.sa)); });
  return l.length === 1 ? l[0] : null;                               // doble cartelera de MLB: dos iguales, ninguno
}
function leerUS(ms, p) { const o = [null, null]; (ms || []).forEach(m => { const s = sig(siglaTicker(m.ticker)); if (s === sig(p.sh)) o[0] = par(m); else if (s === sig(p.sa)) o[1] = par(m); }); return o[0] || o[1] ? o : null; }

/* p = {us: NBA o MLB, h, a, sh, sa, ts}; eventos de la serie con sus mercados → {ev, total: ticker de los goles/puntos, g: [[compra, venta] local, empate, visita]} */
function juego(eventos, p, serie) {
  const ev = p.us ? buscarUS(eventos, p) : buscarEvento(eventos, p); if (!ev) return null;
  let g; if (p.us) { const u = leerUS(ev.markets, p); g = u && [u[0], null, u[1]]; } else { const n = equiposTitulo(ev.title); g = leer1x2(ev.markets, { h: n[0], a: n[1] }); }
  return { ev: ev.event_ticker, total: ev.event_ticker.replace(serie + 'GAME-', serie + 'TOTAL-'), g: g };
}
/* lo que cuesta cada jugada: {c: centavos, no: true si se compra el No, m: precio medio 0-1}. null si nadie vende */
function precio(k, lado, l) {
  if (!k) return null; const g = k.g || [], t = k.t || {}, q = { L: [g[0], 0], E: [g[1], 0], V: [g[2], 0], LE: [g[2], 1], VE: [g[0], 1], M: [t[l], 0], N: [t[l], 1], A: [k.b, 0], NA: [k.b, 1], H: [(k.h1 || {})[l], 0], HN: [(k.h1 || {})[l], 1], GL: [((k.e || {}).L || {})[l], 0], GV: [((k.e || {}).V || {})[l], 0], UL: [((k.e || {}).L || {})[l], 1], UV: [((k.e || {}).V || {})[l], 1],
    ML: [((k.mg || {}).L || {})[l], 0], MV: [((k.mg || {}).V || {})[l], 0], PL: [((k.mg || {}).V || {})[l], 1], PV: [((k.mg || {}).L || {})[l], 1] }[lado]; if (!q || !q[0]) return null;
  const a = q[0][0], b = q[0][1], c = q[1] ? (b == null ? null : 100 - b) : a; if (!(c >= 1 && c <= 99)) return null;
  const m = a != null && b != null ? (a + b) / 200 : null; return { c: c, no: !!q[1], m: m == null ? null : (q[1] ? 1 - m : m) };
}
const API = { PUENTE, SERIES, palabras, parecido, equiposTitulo, buscarEvento, leer1x2, leerGoles, leerEquipos, leerLados, leerBtts, sig, buscarUS, leerUS, juego, precio };
root.OVAKalshiVivo = API;
if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
