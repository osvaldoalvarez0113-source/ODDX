/* TUS PICKS, TODOS JUNTOS (20-dic-2026, pedido por Osvaldo: «arregla el punto uno»).
   Antes cada app guardaba sus picks en su propio cajón y Hoy en otro (uno_picks_v1): la portada solo veía una parte.
   Esta pieza los lee todos (MLB, fútbol, NBA, NHL, NFL y Hoy), sin cambiar cómo los guarda cada app, y los deja en un solo formato:
     {src:'hoy'|'app', app, juego, sel, loc, vis, ts, est:'G'|'P'|'E'|null, cod, l, ev, slug, hid, aid}
   Tenis no entra: sus picks los guarda la app sola, no son tuyos.
   También dice cómo va cada pick con el marcador de ESPN mientras se juega (va(), misma regla que partido.js) y lo busca en ESPN (vivos()).
   Solo lee. No avisa con la app cerrada (Osvaldo no lo quiso). */
(function (root) {
'use strict';
var REG = { mlb: 'ventaja_picks_v1', fut: 'ova_futbol_registro_v1', nba: 'ova_nba_registro_v1', nhl: 'ova_nhl_registro_v1', nfl: 'ova_nfl_registro_v1' }, HOY = 'uno_picks_v1';
var SLUG = { pl: 'eng.1', laliga: 'esp.1', seriea: 'ita.1', bundesliga: 'ger.1', ligue1: 'fra.1', cl: 'uefa.champions', europa: 'uefa.europa', conference: 'uefa.europa.conf',
  facup: 'eng.fa', dfbpokal: 'ger.dfb_pokal', copaitalia: 'ita.coppa_italia', coupefrance: 'fra.coupe_de_france', copadelrey: 'esp.copa_del_rey' };
var RUTA = { nba: 'basketball/nba', nhl: 'hockey/nhl', nfl: 'football/nfl', mlb: 'baseball/mlb' };
var ESPN = 'https://site.api.espn.com/apis/site/v2/sports/';

function lee(ls, k) { try { var v = JSON.parse(ls.getItem(k) || 'null'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
function estDe(e) { return e === 'ganado' || e === 'G' ? 'G' : e === 'perdido' || e === 'P' ? 'P' : e === 'push' || e === 'E' ? 'E' : null; }
function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, ''); }
/* "20.12.2026" o "2026-12-20" → mediodía de ese día (solo para saber de qué día es) */
function fechaTs(f) {
  var m = String(f || '').match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/); if (m) return new Date(+m[3], +m[2] - 1, +m[1], 12).getTime();
  m = String(f || '').match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return new Date(+m[1], +m[2] - 1, +m[3], 12).getTime();
  return null;
}
/* jugadas de la pantalla nueva (partido.js) en fútbol → el código común */
var FUTJ = { L: ['L'], V: ['V'], E: ['E'], LX: ['LE'], XV: ['VE'], Ldnb: ['ML', 0], Vdnb: ['MV', 0], o15: ['M', 1.5], o25: ['M', 2.5], o35: ['M', 3.5], u15: ['N', 1.5], u25: ['N', 2.5], u35: ['N', 3.5],
  bt: ['A'], nbt: ['NA'], Lg1: ['GL', 0.5], Lg2: ['GL', 1.5], Vg1: ['GV', 0.5], Vg2: ['GV', 1.5] };

/* todos tus picks, de la más nueva a la más vieja */
function todos(ls) {
  ls = ls || root.localStorage; if (!ls) return [];
  var out = [];
  lee(ls, REG.mlb).forEach(function (p) { if (!p) return; out.push({ src: 'app', app: 'mlb', juego: p.juego || '', sel: p.m || '', ts: fechaTs(p.f), est: estDe(p.res), cod: null, l: null }); });
  lee(ls, REG.fut).forEach(function (p) {
    if (!p) return; var cod = null, l = null, s = p.seleccion;
    if (p.mercado === '1X2') cod = s === p.local ? 'L' : s === p.visita ? 'V' : s === 'Empate' ? 'E' : null;
    else if (p.mercado === 'OU2.5') { cod = /^Más/.test(s) ? 'M' : /^Menos/.test(s) ? 'N' : null; l = 2.5; }
    else if (p.mercado === 'BTTS') cod = s === 'Sí' ? 'A' : s === 'No' ? 'NA' : null;
    else if (p.mercado === 'J' && FUTJ[p.jid]) { cod = FUTJ[p.jid][0]; l = FUTJ[p.jid][1] == null ? null : FUTJ[p.jid][1]; }
    out.push({ src: 'app', app: 'fut', juego: (p.local || '') + ' – ' + (p.visita || ''), sel: p.mercado === '1X2' && s && s !== 'Empate' ? s + ' gana' : s || '', loc: p.local || '', vis: p.visita || '', ts: p.ts || fechaTs(p.fecha), est: estDe(p.estado), cod: cod, l: l, slug: SLUG[p.liga] || null });
  });
  ['nba', 'nhl', 'nfl'].forEach(function (ap) {
    lee(ls, REG[ap]).forEach(function (p) {
      if (!p) return; var cod = null, l = null, ln = +p.linea;
      if (p.mercado === 'J') { cod = p.jid || null; l = isFinite(ln) ? ln : null; }
      else if (p.mercado === 'ML') cod = p.side === 'H' ? 'L' : p.side === 'A' ? 'V' : null;
      else if (p.mercado === 'SPR' && isFinite(ln)) { if (p.side === 'H') { cod = 'PL'; l = ln; } else if (p.side === 'A') { cod = 'PV'; l = -ln; } }
      else if (isFinite(ln)) { cod = p.side === 'O' ? 'M' : p.side === 'U' ? 'N' : null; l = ln; }
      out.push({ src: 'app', app: ap, juego: (p.aN || '') + ' @ ' + (p.hN || ''), sel: p.seleccion || '', loc: p.hN || '', vis: p.aN || '', ts: p.ts || null, est: estDe(p.estado), cod: cod, l: l, hid: p.hId == null ? null : String(p.hId), aid: p.aId == null ? null : String(p.aId) });
    });
  });
  lee(ls, HOY).forEach(function (p) {
    if (!p || typeof p.key !== 'string') return;
    var k = p.key.split('/'), ev = k[k.length - 1], slug = p.dep === 'fut' ? k.slice(1, -1).join('/') : null, nm = String(p.par || '').split(' – '), fut = p.dep === 'fut';
    out.push({ src: 'hoy', app: p.dep, juego: p.par || '', sel: p.t || '', loc: fut ? nm[0] : nm[1] || '', vis: fut ? nm[1] || '' : nm[0], ts: p.ts || null, est: p.res === 1 ? 'G' : p.res === 0 ? 'P' : p.res === 'x' ? 'E' : null, cod: p.lado || null, l: p.l == null ? null : +p.l, ev: ev, slug: slug, p: p.p || null });
  });
  /* el mismo pick guardado en Hoy y en la app no son dos: se queda el de Hoy, que trae el id del juego de ESPN */
  var visto = {};
  out = out.filter(function (x) { return x.src === 'hoy'; }).concat(out.filter(function (x) { return x.src !== 'hoy'; })).filter(function (x) { if (!x.cod) return true; var k = x.app + '|' + norm(x.loc) + '|' + norm(x.vis) + '|' + x.cod + '|' + x.l + '|' + (x.ts ? Math.round(x.ts / 864e5) : ''); if (visto[k]) return false; visto[k] = 1; return true; });
  return out.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
}
/* {g, p, e, pend, n}: ganados, perdidos, devueltos (o que no cuentan), por terminar, total */
function record(l, desde) {
  var o = { g: 0, p: 0, e: 0, pend: 0, n: 0 };
  (l || []).forEach(function (x) { if (desde && x.ts && x.ts < desde) return; o.n++; if (x.est === 'G') o.g++; else if (x.est === 'P') o.p++; else if (x.est === 'E') o.e++; else o.pend++; });
  return o;
}
/* cómo va el pick si el juego terminara ahora: 'G' va ganando, 'P' va perdiendo, 'E' justa, null no se sabe. h = local, a = visita (misma regla que partido.js).
   fut = fútbol: ahí «gana» con empate es perder (1X2); en EE. UU. el empate en el reloj es justa (se va a tiempo extra) */
function va(cod, l, h, a, fut) {
  h = +h; a = +a; if (!cod || !isFinite(h) || !isFinite(a)) return null; l = +l; var t = h + a, m = h - a, r = function (x) { return x > 1e-9 ? 'G' : x < -1e-9 ? 'P' : 'E'; };
  switch (cod) {
    case 'L': return m > 0 ? 'G' : m < 0 || fut ? 'P' : 'E';
    case 'V': return m < 0 ? 'G' : m > 0 || fut ? 'P' : 'E';
    case 'E': return m === 0 ? 'G' : 'P';
    case 'LE': return m >= 0 ? 'G' : 'P';
    case 'VE': return m <= 0 ? 'G' : 'P';
    case 'A': return h >= 1 && a >= 1 ? 'G' : 'P';
    case 'NA': return h >= 1 && a >= 1 ? 'P' : 'G';
    case 'M': return isFinite(l) ? r(t - l) : null; case 'N': return isFinite(l) ? r(l - t) : null;
    case 'ML': return isFinite(l) ? r(m - l) : null; case 'MV': return isFinite(l) ? r(-m - l) : null;
    case 'PL': return isFinite(l) ? r(m + l) : null; case 'PV': return isFinite(l) ? r(-m + l) : null;
    case 'GL': return isFinite(l) ? r(h - l) : null; case 'GV': return isFinite(l) ? r(a - l) : null;
    case 'UL': return isFinite(l) ? r(l - h) : null; case 'UV': return isFinite(l) ? r(l - a) : null;
  }
  return null;   /* primer tiempo y MLB: sin cuenta en vivo */
}
/* el día del marcador de ESPN (los juegos del oeste siguen pasada la medianoche de Nueva York: 5 horas antes, como scripts/vivo.js) */
function diaJuego(ts) { var d = new Date(ts - 5 * 36e5); return d.getUTCFullYear() + ('0' + (d.getUTCMonth() + 1)).slice(-2) + ('0' + d.getUTCDate()).slice(-2); }
function ruta(x) { return x.app === 'fut' ? (x.slug ? 'soccer/' + x.slug : null) : RUTA[x.app] || null; }
/* los que pueden estar jugándose (o empiezan hoy): por terminar, de hoy */
function candidatos(l, ahora) {
  ahora = ahora || Date.now();
  return (l || []).filter(function (x) { return !x.est && x.ts && ruta(x) && x.ts > ahora - 6 * 36e5 && x.ts < ahora + 20 * 36e5 && (x.app !== 'fut' || x.ts > ahora - 864e5); });
}
function leerEv(e) {
  var c = (e.competitions || [])[0] || {}, x = c.competitors || [], h = x.filter(function (y) { return y.homeAway === 'home'; })[0], a = x.filter(function (y) { return y.homeAway === 'away'; })[0]; if (!h || !a) return null;
  var s = e.status || c.status || {}, ty = s.type || {}, eq = function (y) { var t = y.team || {}; return { id: String(t.id || ''), n: t.shortDisplayName || t.displayName || '', l: t.displayName || '', ab: t.abbreviation || '', sc: y.score == null ? null : +y.score }; };
  return { id: String(e.id), ts: Date.parse(e.date) || 0, st: ty.state || 'pre', det: String(ty.shortDetail || ty.detail || ''), h: eq(h), a: eq(a) };
}
function casa(x, g) {
  if (x.ev) return x.ev === g.id;
  if (x.hid && x.aid) return x.hid === g.h.id && x.aid === g.a.id;
  var n = function (a, b) { a = norm(a); return a && (a === norm(b.n) || a === norm(b.l) || norm(b.l).indexOf(a) >= 0 || a.indexOf(norm(b.n)) >= 0); };
  return n(x.loc, g.h) && n(x.vis, g.a);
}
/* busca en ESPN los juegos de tus picks de hoy. cb([{x, g, va}]) con g = {st, det, h, a, ts}. pedir(url) → promesa del JSON */
function vivos(l, ahora, pedir) {
  ahora = ahora || Date.now();
  pedir = pedir || function (u) { return root.fetch(u, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }); };
  var cs = candidatos(l, ahora), urls = {};
  cs.forEach(function (x) { urls[ESPN + ruta(x) + '/scoreboard?limit=200&dates=' + diaJuego(x.ts)] = 1; });
  var lista = Object.keys(urls).slice(0, 8);
  return Promise.all(lista.map(function (u) { return pedir(u + '&_=' + Math.floor(ahora / 3e4)).then(function (j) { return ((j && j.events) || []).map(leerEv).filter(Boolean); }).catch(function () { return []; }); }))
    .then(function (rs) {
      var gs = [].concat.apply([], rs), out = [];
      cs.forEach(function (x) { var g = gs.filter(function (y) { return casa(x, y); })[0]; if (g) out.push({ x: x, g: g, va: g.st === 'pre' ? null : va(x.cod, x.l, g.h.sc, g.a.sc, x.app === 'fut') }); });
      return out;
    });
}

var API = { todos: todos, record: record, va: va, vivos: vivos, candidatos: candidatos, diaJuego: diaJuego, leerEv: leerEv, casa: casa, REG: REG, HOY: HOY };
root.OVAPicks = API;
if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
