/* OVA · EL LECTOR DE NBA, NHL Y NFL (24-dic-2026). Hermano de lector.js (fútbol): Osvaldo pidió lo mismo para todas las apps.
   Lee los juegos de la temporada que la app ya tiene, el precio y lo de ESPN del juego (lesionados, porteros, líderes) y lo cuenta.

   NO CAMBIA NINGÚN % NI LA REGLA QUE ESCOGE (calculadora.js → decide). Está medido que las razones no suben el acierto (docs/MEDICION-RAZONAMIENTO-US-2026-12.md).
   Devuelve lo mismo que OVALector.leer ({x, hs, T, jg, pj, tx, pq}) con us: true, y lo pinta partido.js.

   El guion (cuánto queda si uno se va arriba): NBA con relojus.js; NFL al descanso y NHL tras el 1.er periodo con GUION de abajo,
   ajustado y probado en docs/MEDICION-GUION-US-2026-12.md. */
(function (root) {
  'use strict';
  var DIA = 864e5, GUION = { nfl: [0.830, 0.0834], nhl: [0.930, 0.4407] };
  var D = {   /* lo propio de cada deporte. gr = diferencia de margen que ya es grande; ven = la ventaja del guion */
    nba: { u: 'puntos', mete: 'anota', le: 'recibe', meten: 'le anotan', sd: 12.75, gr: 5, apr: 1.5, seg: 4, ven: 8, cuando: 'al descanso', dec: 1 },
    nfl: { u: 'puntos', mete: 'anota', le: 'recibe', meten: 'le anotan', sd: 11.75, gr: 5, apr: 1.5, seg: 3, ven: 7, cuando: 'al descanso', dec: 1 },
    nhl: { u: 'goles', mete: 'mete', le: 'recibe', meten: 'le meten', sd: 0, gr: 0.6, apr: 0.2, seg: 4, ven: 1, cuando: 'tras el primer periodo', dec: 1 }
  };
  function X() { return root.OVALector; }
  function pc(x) { return Math.round(100 * x); }
  function n1(x) { return (Math.round(x * 10) / 10).toFixed(1); }
  function mas1(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  function y2(l) { return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1]; }
  function sum(l, k) { return l.reduce(function (s, x) { return s + x[k]; }, 0); }
  function phi(z) { var t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2), q = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - q : q; }
  function probit(p) { p = Math.min(Math.max(p, 0.02), 0.98); var a = -3, b = 3; for (var i = 0; i < 40; i++) { var c = (a + b) / 2; if (phi(c) < p) a = c; else b = c; } return (a + b) / 2; }
  function limpia(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f.'’]/g, '').toLowerCase().trim(); }
  function suerte(x) { var t = x.l.c + '|' + x.v.c, n = 7; for (var i = 0; i < t.length; i++) n = (n * 31 + t.charCodeAt(i)) % 9973; return n; }
  function elige(l, n, sal) { var h = Math.abs(Math.floor(((n + 1) * 2654435761 + (sal || 0) * 40503) / 65536)); return l[h % l.length]; }

  /* ---------- los números ---------- */
  function resumen(l) { var o = { n: l.length, g: 0, p: 0, gf: sum(l, 'gf'), gc: sum(l, 'gc') }; l.forEach(function (m) { if (m.gf > m.gc) o.g++; else if (m.gf < m.gc) o.p++; }); return o; }
  function equipo(l, casa) {
    var a = l.filter(function (m) { return m.casa === casa; }), cu = function (f) { var n = 0; while (n < l.length && f(l[n])) n++; return n; };
    return { l: l, la: a, todo: resumen(l), aqui: resumen(a), alla: resumen(l.filter(function (m) { return m.casa !== casa; })), u10: resumen(l.slice(0, 10)), gan: cu(function (m) { return m.gf > m.gc; }), per: cu(function (m) { return m.gf < m.gc; }) };
  }
  /* los juegos ya jugados de esta temporada, sin pretemporada. so = el gol del shootout no cuenta como gol */
  function jugados(c) { var t = c.temp ? c.temp(c.ts) : null; return (c.juegos || []).filter(function (x) { return x.hs != null && x.as != null && x.done !== false && x.ty !== 1 && !x.skip && !(x.ts >= c.ts) && (t === null || c.temp(x.ts) === t); }); }
  function de(l, id) { return l.filter(function (x) { return x.h === id || x.a === id; }).map(function (x) { var L = x.h === id; return { casa: L, gf: +(L ? x.hs : x.as), gc: +(L ? x.as : x.hs), so: !!x.so, ts: +x.ts, riv: L ? x.a : x.h }; }).sort(function (a, b) { return b.ts - a.ts; }); }
  function tot(m) { return m.gf + m.gc - (m.so ? 1 : 0); }
  /* en qué puesto va de la liga en lo que mete, lo que recibe y la diferencia (1 = el mejor) */
  function puestos(l, ids) {
    var m = {}, o = {}; l.forEach(function (x) { [[x.h, +x.hs, +x.as], [x.a, +x.as, +x.hs]].forEach(function (z) { var q = m[z[0]] = m[z[0]] || { n: 0, f: 0, c: 0 }; q.n++; q.f += z[1]; q.c += z[2]; }); });
    var k = Object.keys(m).filter(function (i) { return m[i].n >= 5; }), v = function (f) { return function (i) { return k.filter(function (j) { return f(m[j]) > f(m[i]) + 1e-9; }).length + 1; }; };
    var F = v(function (q) { return q.f / q.n; }), C = v(function (q) { return -q.c / q.n; }), N = v(function (q) { return (q.f - q.c) / q.n; });
    ids.forEach(function (i) { o[i] = m[i] && m[i].n >= 5 ? { f: F(i), c: C(i), m: N(i), de: k.length } : null; }); return o;
  }

  /* ---------- EL PELIGRO (24-dic-2026): lo que debió anotar según sus tiros (NBA, NHL) o sus yardas (NFL) contra lo que anotó ----------
     NBA y NFL: rama «peligro», us-nba.json y us-nfl.json (scripts/peligro_us.js). NHL: los tiros a puerta que la app ya tiene de cada juego × el % de la liga.
     l = jugados(); P = us-<dep>.json → p. → {id de equipo: {n, x, xc, gf, gc, ex: [[qué, número]]}} por juego.
     Medido (docs/MEDICION-PELIGRO-2026-12.md): lo que se aparta suele corregirse, en la NBA solo la mitad. El ganador no se acierta más: aquí solo explica. */
  var PEL = { nba: { min: 15, h: 3, ve: 1.5 }, nfl: { min: 6, h: 3, ve: 2 }, nhl: { min: 15, h: 0.35, ve: 0.25 } };
  function peligroUS(dep, l, P) {
    var o = {}, q = 0, f = [], su = function (t, k, v) { t[k] = (t[k] || 0) + v; };
    if (dep === 'nhl') { var a = 0, b = 0; l.forEach(function (m) { var tl = m.sh, tv = m.sa; if (!(tl > 0) || !(tv > 0)) return; var gh = m.hs - (m.so && m.hs > m.as ? 1 : 0), ga = m.as - (m.so && m.as > m.hs ? 1 : 0); a += gh + ga; b += tl + tv; f.push([m.h, m.a, gh, ga, tl, tv, tl, tv, 0, 0]); }); if (!b) return o; q = a / b; f.forEach(function (r) { r[4] *= q; r[5] *= q; }); }
    else { if (!P) return o; l.forEach(function (m) { var r = P[String(m.id)]; if (r) f.push([m.h, m.a, r[3], r[4], r[5], r[6], r[7], r[8], r[9], r[10]]); }); }
    var jg = {}; l.forEach(function (m) { su(jg, m.h, 1); su(jg, m.a, 1); });
    f.forEach(function (r) { [0, 1].forEach(function (i) { var t = o[r[i]] = o[r[i]] || { n: 0 }, k = 1 - i; su(t, 'n', 1); su(t, 'gf', r[2 + i]); su(t, 'gc', r[2 + k]); su(t, 'x', r[4 + i]); su(t, 'xc', r[4 + k]); su(t, 'a', r[6 + i]); su(t, 'ac', r[6 + k]); su(t, 'b', r[8 + i]); su(t, 'bc', r[8 + k]); }); });
    Object.keys(o).forEach(function (id) { var t = o[id], n = t.n, p1 = function (u, v) { return v ? n1(100 * u / v) + '%' : '—'; }; if (n < 5 || n < 0.7 * jg[id]) { delete o[id]; return; }
      t.ex = dep === 'nba' ? [['Triples que mete', p1(t.a, t.b)], ['Triples que le meten', p1(t.ac, t.bc)]] : dep === 'nfl' ? [['Yardas por juego', String(Math.round(t.a / n))], ['Yardas que permite', String(Math.round(t.ac / n))], ['Balones que pierde', n1(t.b / n)], ['Balones que quita', n1(t.bc / n)]] : [['Tiros a puerta', n1(t.a / n)], ['Tiros que permite', n1(t.ac / n)], ['De cada 100 mete', n1(100 * t.gf / t.a)], ['De cada 100 le meten', n1(100 * t.gc / t.ac)]];
      ['gf', 'gc', 'x', 'xc'].forEach(function (k) { t[k] /= n; }); }); return o;
  }
  /* cómo se dice. da < 0 = anota menos de lo que debió */
  function vaPel(dep, z, k, largo) { var g = n1(k === 'crea' ? z.gf : z.gc), x = n1(k === 'crea' ? z.x : z.xc), m = (k === 'crea' ? z.gf - z.x : z.gc - z.xc) < 0;
    if (k === 'crea') return dep === 'nhl' ? 'mete ' + g + ' con tiros para ' + x + (largo ? (m ? ', así que le falta puntería' : ', y esa puntería suele bajar') : '') : dep === 'nfl' ? 'anota ' + g + ' con yardas para ' + x + (largo ? (m ? ', o sea que mueve el balón y no lo termina' : ', y parte de eso suele bajar') : '') : 'anota ' + g + ' con tiros para ' + x + (largo ? (m ? ', porque le entran menos de lo normal' : ', porque le entran más de lo normal') : '');
    return dep === 'nfl' ? 'recibe ' + g + ' y por yardas ' + (m ? 'debían ser ' : 'eran ') + x + (largo ? (m ? ', y eso casi siempre se paga' : ', un castigo exagerado') : '') : 'recibe ' + g + ' y por los tiros ' + (m ? 'debían ser ' : 'eran ') + x + (largo ? (m ? dep === 'nhl' ? ', o sea que lo salva el portero' : ', porque los rivales han fallado más de lo normal' : dep === 'nhl' ? ', o sea que le entra demasiado' : ', porque a los rivales les entran más de lo normal') : ''); }
  function delPeligro(x, hs, T) { var h = hs.filter(function (q) { return (q.k === 'crea' || q.k === 'deja') && q !== T.pro && q !== T.con; })[0]; if (!h) return ''; var z = x[h.q].pe, m = h.k === 'crea' ? z.gf < z.x : z.gc < z.xc;
    return x[h.q].c + ' ' + vaPel(x.dep, z, h.k, false) + ': ' + (h.k === 'crea' ? (m ? 'puede subir' : 'puede bajar') : m ? 'ha tenido suerte' : 'mala suerte') + '.'; }
  /* la frase de la tarjeta de Números */
  function dicePeligro(dep, T) { var z = T.pe, v = PEL[dep].ve, a = Math.abs(z.gf - z.x) >= v, d = Math.abs(z.gc - z.xc) >= v; return a || d ? [a ? vaPel(dep, z, 'crea', true) : '', d ? vaPel(dep, z, 'deja', true) : ''].filter(Boolean) : []; }
  var ARCH = {};
  function peligro(dep) { if (dep === 'nhl' || !PEL[dep] || !root.fetch) return Promise.resolve(null); var m = ARCH[dep]; if (!m || Date.now() - m.t > 18e5) { m = ARCH[dep] = { t: Date.now(), p: pide('https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/peligro/us-' + dep + '.json?v=' + Math.floor(Date.now() / 18e5)) }; m.p.then(function (j) { if (!j) delete ARCH[dep]; }); } return m.p.then(function (j) { return j && j.p && Date.now() - j.hecho < 8 * DIA ? j.p : null; }); }

  /* ---------- lo de ESPN: quién falta, porteros y líderes ----------
     → {baj: [{n, d: en duda, v: cuánto pesa 0-1, t: qué hace}], pt: portero de hoy {n, sv, gaa, g, conf}, lid: [{k, n, v}]} */
  function bajas(j, id, dep, val, ts) {
    var x = ((j && j.injuries) || []).filter(function (z) { return String((z.team || {}).id || '') === id; })[0], eq = (val && val.eq) || {}, V = eq[id] || [], L = lideres(j, id), gJ = {}, gM = 1e9;
    if (dep === 'nhl') { porteros(j, id).forEach(function (z) { gJ[limpia(z.displayName)] = est(z, 'games') || 0; }); gM = Math.max.apply(null, [1].concat(Object.keys(gJ).map(function (k) { return gJ[k]; }))); }   /* solo pesa si es el que más ha jugado */
    return ((x && x.injuries) || []).map(function (i) {
      var s = String(i.status || ''), a = i.athlete || {}, n = String(a.displayName || ''), po = String((a.position || {}).abbreviation || ''), fuera = /^(out|injured reserve|ir\b|suspen|doubtful)/i.test(s), d = /^(day|quest)/i.test(s) || !!(root.OVACalculadora && root.OVACalculadora.vuelve && root.OVACalculadora.vuelve(i, ts)), v = 0, t = '';
      if (!n || !(fuera || d)) return null;
      if (dep === 'nba') { var z = V.filter(function (q) { return limpia(q[1]) === limpia(n); })[0]; if (z) { v = z[2] < 10 ? 0.1 : Math.min(1, (z[2] - 6) / 28); t = 'juega ' + Math.round(z[3]) + ' minutos'; } }
      else if (dep === 'nfl') { var y = L.filter(function (q) { return limpia(q.n) === limpia(n); }); if (y.some(function (q) { return q.k === 'passingYards'; })) { v = y[0].num >= 1500 ? 1 : 0.45; t = 'mariscal'; } else if (y.length) { v = 0.4; t = { rushingYards: 'su mejor corredor', receivingYards: 'su mejor receptor', sacks: 'el que más sacks tiene', totalTackles: 'el que más tacklea' }[y[0].k] || ''; } else v = 0.08; }
      else { var w = L.filter(function (q) { return limpia(q.n) === limpia(n); }); v = w.length ? 0.45 : po === 'G' && gJ[limpia(n)] >= gM ? 0.5 : 0.1; t = w.length ? 'de los que más producen' : po === 'G' && gJ[limpia(n)] >= gM ? 'su portero' : ''; }
      return { n: n, d: d, v: v, t: t };
    }).filter(Boolean).sort(function (a, b) { return (a.d ? 1 : 0) - (b.d ? 1 : 0) || b.v - a.v; });
  }
  function lideres(j, id) {
    var x = ((j && j.leaders) || []).filter(function (z) { return String((z.team || {}).id || '') === id; })[0];
    return ((x && x.leaders) || []).map(function (l) { var a = (l.leaders || [])[0]; if (!a || !a.athlete) return null; var s = String(a.displayValue || ''), m = /([\d,.]+) YDS/.exec(s) || /([\d.]+)/.exec(s); return { k: l.name, n: a.athlete.displayName, v: s, num: m ? parseFloat(m[1].replace(/,/g, '')) : 0 }; }).filter(Boolean);
  }
  function porteros(j, id) { var g = (j && j.goalies) || {}, t = [g.homeTeam, g.awayTeam].filter(function (z) { return z && String(z.teamId) === id; })[0]; return (t && t.athletes) || []; }
  function est(a, k) { var z = (a.statistics || []).filter(function (y) { return y.name === k; })[0]; return z ? parseFloat(z.displayValue) : NaN; }
  function portero(j, id, pro) {
    var l = porteros(j, id), q = pro && pro[id], a = q ? l.filter(function (z) { return String(z.id) === q.id; })[0] : null;
    if (!a) return null; var s = function (k) { return est(a, k); }, n = s('games');
    var otro = l.filter(function (z) { return z !== a; }).map(function (z) { return est(z, 'games') || 0; });
    return { n: a.displayName, sv: s('savePct'), gaa: s('avgGoalsAgainst'), g: n, conf: q.conf, sup: otro.length > 0 && Math.max.apply(null, otro) > 1.4 * n };
  }
  var RUTA = { nba: 'basketball/nba', nhl: 'hockey/nhl', nfl: 'football/nfl' }, MEM = {};
  function pide(u) { return root.fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(function () { return null; }); }
  function arma(c, r, val, pro) { var u = function (id) { return { baj: bajas(r, id, c.dep, val, c.ts), lid: lideres(r, id), pt: c.dep === 'nhl' ? portero(r, id, pro) : null }; }; return { l: u(String(c.idL)), v: u(String(c.idV)), once: false }; }
  function extra(c) {
    var id = String(c._id || ''), k = c.dep + '|' + id, m = MEM[k]; if (!id || !RUTA[c.dep] || !root.fetch) return Promise.resolve(null); if (m && Date.now() - m.t < 6e5) return m.p;
    var S = 'https://site.api.espn.com/apis/site/v2/sports/' + RUTA[c.dep] + '/', d = new Date(c.ts - 5 * 36e5), ymd = d.getUTCFullYear() * 1e4 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
    var p = Promise.all([pide(S + 'summary?event=' + id).then(function (r) { var C = root.OVACalculadora; return r && C && C.conBajas ? C.conBajas({ dep: c.dep }, r) : r; }), c.dep === 'nba' ? pide('valores-nba.json?v=' + Math.floor(Date.now() / 36e5)) : null, c.dep === 'nhl' ? pide(S + 'scoreboard?dates=' + ymd + '&limit=300') : null]).then(function (z) {
      if (!z[0]) return null; var pro = {}, e = ((z[2] && z[2].events) || []).filter(function (q) { return String(q.id) === id; })[0];
      ((((e && e.competitions) || [])[0] || {}).competitors || []).forEach(function (q) { var g = (q.probables || [])[0]; if (g && g.playerId) pro[String((q.team || {}).id || q.id)] = { id: String(g.playerId), conf: /confirm/i.test((g.status || {}).name || '') }; });
      return arma(c, z[0], z[1], pro);
    }).catch(function () { return null; });
    MEM[k] = { t: Date.now(), p: p }; p.then(function (v) { if (!v) delete MEM[k]; }); return p;
  }
  /* lo que confirmó el agente en las noticias manda sobre ESPN. Devuelve otra copia */
  function conAgente(e, l) {
    if (!l || !l.length) return e; var o = {}, k; for (k in e) o[k] = e[k]; var ya = {}, ap = function (n) { return limpia(n).split(' ').pop(); };
    o.baj = e.baj.map(function (b) { var m = l.filter(function (p) { return ap(p[0]) === ap(b.n); })[0]; if (!m) return b; ya[ap(m[0])] = 1; return /^disponible/i.test(m[1]) ? null : { n: b.n, v: b.v, t: b.t, d: /duda/i.test(m[1]) }; }).filter(Boolean);
    l.forEach(function (p) { if (!ya[ap(p[0])] && !/^disponible/i.test(p[1])) o.baj.push({ n: p[0], v: 0.1, t: '', d: /duda/i.test(p[1]) }); }); o.baj.sort(function (a, b) { return (a.d ? 1 : 0) - (b.d ? 1 : 0) || b.v - a.v; }); return o;
  }

  /* ---------- LO QUE SE SALE DE LO NORMAL ----------
     {k, q: quién ('l','v'), a: a quién ayuda, f: fuerza, v: frase completa sin sujeto, c: corta, o: [maneras de abrir con ella]} */
  function hechos(x) {
    var S = D[x.dep], o = [], pon = function (k, q, a, f, v, c, ab) { o.push({ k: k, q: q, a: a, f: Math.min(3, f), v: v, c: c || v, o: ab || null }); }, nfl = x.dep === 'nfl', min = nfl ? 6 : 10;
    ['l', 'v'].forEach(function (yo) {
      var T = x[yo], el = yo === 'l' ? 'v' : 'l', R = x[el], d = T.d, t = d.todo, q = d.aqui, casa = yo === 'l', donde = casa ? 'en casa' : 'fuera', E = T.ex || {}, P = T.p, mg = (t.gf - t.gc) / t.n, w = t.g / t.n, N = T.c;
      if (d.gan >= S.seg) pon('racha', yo, yo, 0.9 + (d.gan - S.seg + 1) * (nfl ? 0.3 : 0.2), 'ganó sus últimos ' + d.gan, 'viene de ganar ' + d.gan + ' seguidos', [N + ' viene encendido, con ' + d.gan + ' victorias seguidas', N + ' llega en su mejor momento: ganó los últimos ' + d.gan]);
      else if (d.per >= S.seg) pon('racha', yo, el, 0.9 + (d.per - S.seg + 1) * (nfl ? 0.3 : 0.2), 'perdió sus últimos ' + d.per, 'viene de perder ' + d.per + ' seguidos', [N + ' viene cayendo, con ' + d.per + ' derrotas seguidas', N + ' llega golpeado: perdió los últimos ' + d.per]);
      else if (!nfl && d.u10.n === 10 && d.u10.g >= 8) pon('racha', yo, yo, 0.6 + (d.u10.g - 7) * 0.4, 'ganó ' + d.u10.g + ' de sus últimos 10', '', [N + ' viene bien, ganó ' + d.u10.g + ' de los últimos 10']);
      else if (!nfl && d.u10.n === 10 && d.u10.g <= 2) pon('racha', yo, el, 0.6 + (3 - d.u10.g) * 0.4, 'ganó solo ' + d.u10.g + ' de sus últimos 10', '', [N + ' anda perdido, ganó solo ' + d.u10.g + ' de los últimos 10']);
      if (q.n >= (nfl ? 5 : 7)) { var wq = q.g / q.n;
        if (wq >= 0.72) pon('campo', yo, yo, 1 + (wq - 0.72) * 4, 'lleva ' + q.g + '-' + (q.n - q.g) + ' ' + donde, (casa ? 'se hace fuerte en su casa' : 'viaja bien') + ' (' + q.g + '-' + (q.n - q.g) + ')', [N + (casa ? ' en su casa casi no perdona: ' : ' viaja bien: ') + q.g + '-' + (q.n - q.g)]);
        else if (wq <= 0.36) pon('campo', yo, el, 1 + (0.36 - wq) * 4, 'lleva ' + q.g + '-' + (q.n - q.g) + ' ' + donde, (casa ? 'sufre hasta en su casa' : 'lo pasa mal fuera') + ' (' + q.g + '-' + (q.n - q.g) + ')', [N + (casa ? ' sufre en su propia casa: ' : ' lo pasa mal cuando viaja: ') + q.g + '-' + (q.n - q.g)]); }
      if (t.n >= min) {
        if (mg >= S.gr) pon('margen', yo, yo, 1 + (mg / S.gr - 1) * 0.8, 'le saca ' + n1(mg) + ' ' + S.u + ' por juego a sus rivales', 'gana por ' + n1(mg) + ' de promedio', [mg >= 1.5 * S.gr ? N + ' no solo gana, gana cómodo: ' + n1(mg) + ' ' + S.u + ' por juego de diferencia' : N + ' es mejor que la mayoría: saca ' + n1(mg) + ' ' + S.u + ' por juego']);
        else if (mg <= -S.gr) pon('margen', yo, el, 1 + (-mg / S.gr - 1) * 0.8, 'pierde por ' + n1(-mg) + ' ' + S.u + ' por juego en promedio', 'pierde por ' + n1(-mg) + ' de promedio', [N + ' es de los flojos: pierde por ' + n1(-mg) + ' de promedio']);
        else if (w >= 0.6 && mg <= S.apr) pon('apretado', yo, el, 1.1, 'tiene mejor récord que juego: va ' + t.g + '-' + (t.n - t.g) + ', pero ' + (mg < 0 ? 'le anotan más de lo que ' + S.mete : 'solo saca ' + n1(mg) + ' por juego'), 'gana casi todo apretado');
        else if (w <= 0.45 && mg >= S.apr / 2) pon('apretado', yo, yo, 1, 'es mejor que su récord: va ' + t.g + '-' + (t.n - t.g) + ' y aun así ' + S.mete + ' más de lo que ' + S.le, 'es mejor de lo que dice su récord');
        if (P) { var top = Math.max(3, Math.round(P.de / 6)), bajo = P.de - top;
          if (P.f <= top) pon('ataque', yo, yo, 1.1 + (top - P.f) * 0.1, 'es el ' + (P.f === 1 ? 'que más ' : P.f + '.º que más ') + S.mete + ' de la liga (' + n1(t.gf / t.n) + ')', S.mete + ' mucho, ' + n1(t.gf / t.n) + ' por juego', [N + ' tiene de los mejores ataques: ' + n1(t.gf / t.n) + ' por juego']); else if (P.f > bajo) pon('ataque', yo, el, 1.1 + (P.f - bajo - 1) * 0.1, 'es de los que menos ' + S.mete + 'n (' + n1(t.gf / t.n) + ' por juego)', 'le cuesta anotar, ' + n1(t.gf / t.n) + ' por juego', ['A ' + N + ' le cuesta anotar: ' + n1(t.gf / t.n) + ' por juego']);
          if (P.c <= top) pon('defensa', yo, yo, 1.1 + (top - P.c) * 0.1, 'es ' + (P.c === 1 ? 'la mejor defensa' : 'la ' + P.c + '.ª mejor defensa') + ' (recibe ' + n1(t.gc / t.n) + ')', 'defiende como pocos, recibe ' + n1(t.gc / t.n), [N + ' defiende como pocos: recibe ' + n1(t.gc / t.n) + ' por juego']); else if (P.c > bajo) pon('defensa', yo, el, 1.1 + (P.c - bajo - 1) * 0.1, 'es de las peores defensas (recibe ' + n1(t.gc / t.n) + ')', 'defiende mal, recibe ' + n1(t.gc / t.n), ['A ' + N + ' ' + S.meten + ' demasiado: ' + n1(t.gc / t.n) + ' por juego']); }
      }
      /* el peligro: lo que anota contra lo que debió, y lo mismo atrás */
      var pe = T.pe, G = PEL[x.dep]; if (pe && pe.n >= G.min) { var da = pe.gf - pe.x, dd = pe.gc - pe.xc, fz = function (z) { return Math.min(2, 1 + (Math.abs(z) / G.h - 1) * 0.6); }, vp = function (k) { return vaPel(x.dep, pe, k, true); };
        if (Math.abs(da) >= G.h) pon('crea', yo, da < 0 ? yo : el, fz(da), vp('crea'), da < 0 ? 'produce más de lo que anota' : 'anota más de lo que produce', [da < 0 ? N + ' produce más de lo que anota' : N + ' anota más de lo que produce, y parte de eso suele bajar']);
        if (Math.abs(dd) >= G.h) pon('deja', yo, dd < 0 ? el : yo, fz(dd), vp('deja'), dd < 0 ? 'defiende peor de lo que dicen los puntos' : 'defiende mejor de lo que dicen los puntos', [N + (dd < 0 ? ' defiende peor de lo que parece' : ' defiende mejor de lo que parece')]); }
      /* el descanso */
      var u = d.l[0], z = R.d.l[0]; if (u && z && x.ts) { var a = (x.ts - u.ts) / DIA, b = (x.ts - z.ts) / DIA;
        if (nfl) { if (a - b >= 3 && a < 25) pon('descanso', yo, yo, a - b >= 6 ? 1 : 0.8, 'descansó ' + Math.round(a - b) + ' días más'); }
        else if (a > 0 && a < 1.3 && b >= 1.6) { var tres = d.l.filter(function (m) { return x.ts - m.ts < 3.4 * DIA; }).length >= 2; pon('descanso', yo, el, tres ? 1.4 : 1.15, tres ? 'jugó ayer y es su tercer juego en 4 noches' : 'jugó ayer y ' + R.c + ' descansó', 'jugó ayer y el otro descansó'); }
        else if (a - b >= 2 && b < 3 && a < 9) pon('descanso', yo, yo, 0.8, 'descansó ' + Math.round(a - b) + ' días más'); }
      /* quién falta */
      (E.baj || []).filter(function (p) { return p.v >= 0.28; }).slice(0, 3).forEach(function (p) { pon('falta', yo, el, (0.8 + 1.7 * p.v) * (p.d ? 0.6 : 1), (p.d ? 'puede no tener a ' : 'no tiene a ') + p.n + (p.t ? ', ' + p.t : ''), (p.d ? 'tiene en duda a ' : 'no tiene a ') + p.n); });
      var chi = (E.baj || []).filter(function (p) { return !p.d; }); if (chi.length >= (nfl ? 9 : 5)) pon('muchas', yo, el, 0.9, 'tiene ' + chi.length + ' fuera', 'tiene ' + chi.length + ' fuera');
      var ptD = E.pt && (E.baj || []).some(function (p) { return limpia(p.n) === limpia(E.pt.n); });   /* si el portero de hoy está en duda, no se cuenta como ventaja */
      if (E.pt && E.pt.sup) pon('portero', yo, el, 1.1, 'va con su segundo portero, ' + E.pt.n, 'va con el portero suplente');
      else if (E.pt && !ptD && E.pt.g >= 10 && E.pt.sv >= 0.912) pon('portero', yo, yo, 1 + (E.pt.sv - 0.912) * 30, 'tiene a ' + E.pt.n + ' en la portería, que para ' + n1(100 * E.pt.sv) + ' de cada 100', 'tiene buen portero, ' + E.pt.n); else if (E.pt && E.pt.g >= 8 && E.pt.sv <= 0.885) pon('portero', yo, el, 1 + (0.885 - E.pt.sv) * 25, 'su portero ' + E.pt.n + ' para solo ' + n1(100 * E.pt.sv) + ' de cada 100', 'no anda bien en la portería');
      /* entre ellos, esta temporada */
      var h = d.l.filter(function (m) { return m.riv === x[el].id; }), gh = h.filter(function (m) { return m.gf > m.gc; }).length; if (h.length && gh === h.length) pon('entre', yo, yo, 0.6 + 0.2 * Math.min(3, gh), gh === 1 ? 'ya le ganó este año, ' + h[0].gf + ' a ' + h[0].gc : 'le ganó los ' + gh + ' de este año', 'ya le ganó este año');
    });
    /* NBA, medido en 501 juegos: si el no favorito viene 2 victorias o más mejor en los últimos 10, el favorito gana más de lo que parece (la misma señal de forma.js) */
    if (x.dep === 'nba') { var fv = x.u[0] >= x.u[2] ? 'l' : 'v', no = fv === 'l' ? 'v' : 'l', A = x[fv].d.u10, B = x[no].d.u10; if (A.n === 10 && B.n === 10 && B.g - A.g >= 2) { o = o.filter(function (h) { return !(h.k === 'racha' && h.q === no && h.a === no); }); pon('engana', no, fv, 1.3, 'viene mejor en los últimos 10 (' + B.g + '-' + (10 - B.g) + ' contra ' + A.g + '-' + (10 - A.g) + '), y eso engaña: medido en 501 juegos así, el favorito cumplió más de lo normal', 'viene mejor, pero esa racha engaña', [x[no].c + ' viene mejor en los últimos 10, pero esa racha suele engañar']); } }
    return o.sort(function (a, b) { return b.f - a.f; });
  }
  function dicho(h, x) { return (h.k === 'portero' && /^su portero/.test(h.v) ? 'a ' + x[h.q].c + ' le preocupa el arco: ' : x[h.q].c + ' ') + h.v; }
  function abre(h, x, n) { return h.o ? elige(h.o, n, h.k.length) : x[h.q].c + ' ' + h.c; }

  /* ---------- la frase de arriba ---------- */
  function titular(x, hs) {
    var u = x.u, fav = u[0] >= u[2] ? 'l' : 'v', otro = fav === 'l' ? 'v' : 'l', pf = Math.max(u[0], u[2]), F = x[fav], O = x[otro], n = suerte(x), t;
    var B = hs.filter(function (h) { return h.f >= 1 && h.k !== 'entre'; }), pro = B.filter(function (h) { return h.a === fav; })[0], con = B.filter(function (h) { return h.a === otro && !(pro && h.k === pro.k && h.k === 'racha'); })[0], S = con && pro && con.q === pro.q ? '' : con ? x[con.q].c + ' ' : '';
    if (pro && con) { t = abre(pro, x, n); t += (/: |, pero /.test(t) ? '. Pero ' : ', pero ') + S + con.c; }
    else if (pro) t = abre(pro, x, n) + (pf < 0.55 ? '. Aun así, este está casi parejo' : pro.q === fav ? ', y no le veo nada fuerte en contra' : '. Eso ayuda a ' + F.c + ', y no le veo nada fuerte en contra');
    else if (con) t = 'El precio va con ' + F.c + ', pero ' + x[con.q].c + ' ' + con.c;
    else t = pf < 0.55 ? 'Ninguno llega con ventaja clara: esto lo decide un detalle' : F.c + ' es mejor en el papel, pero no encuentro nada que se salga de lo normal';
    return { t: (mas1(t) + '.').replace(/\.\.$/, '.'), pro: pro || null, con: con || null, fav: fav, pf: pf, nivel: pf < 0.55 ? 'Parejo' : pf < 0.62 ? 'Favorito leve' : pf < 0.75 ? 'Favorito' : 'Favorito claro' };
  }

  /* ---------- el guion: [antes, la visita se va arriba, el local se va arriba, van iguales] ---------- */
  function guion(x) {
    var S = D[x.dep], R = root.OVAReloj, p = x.u[0], T = x.pt > 0 ? x.pt : 225, f;
    if (x.dep === 'nba') { if (!R || !R.nba) return null; f = function (d) { return R.nba({ p: p, T: T, t: 1440, h: T / 4 + d / 2, a: T / 4 - d / 2 }); }; }
    else { var G = GUION[x.dep]; f = function (d) { var L = phi(G[0] * probit(p) + G[1] * d); return { L: L, V: 1 - L }; }; }
    var e = function (k, d) { var r = f(d); return { k: k, d: d, p: [r.L, 0, r.V], r: r }; };
    return [{ k: 'antes', d: 0, p: x.u.slice() }, e('v', -S.ven), e('l', S.ven), e('cero', 0)];
  }
  function enEscena(j, e) {
    if (e.k === 'antes') return j.p; var r = e.r, l = +j.l; if (j.id === 'L') return e.p[0]; if (j.id === 'V') return e.p[2]; if (!r || !r.cubre) return null;
    switch (j.id) { case 'M': return r.mas(l); case 'N': return 1 - r.mas(l); case 'ML': return r.cubre(-l); case 'PL': return r.cubre(l); case 'MV': return 1 - r.cubre(l); case 'PV': return 1 - r.cubre(-l); } return null;
  }

  /* ---------- la jugada: a favor y en contra ---------- */
  function pasoEn(j, x, cal) {
    var c = function (l, loc) { var n = 0, s = 0; l.forEach(function (m) { var k = m.so && /^[MNGU]/.test(j.id) && !/^M[LV]$/.test(j.id) ? 1 : 0, f = m.gf - (k && m.gf > m.gc ? 1 : 0), g = m.gc - (k && m.gc > m.gf ? 1 : 0), r = cal(j.id, j.l, loc ? f : g, loc ? g : f); if (r === 'ganado' || r === 'perdido') { n++; if (r === 'ganado') s++; } }); return [s, n]; };
    var a = c(x.l.d.la, true), b = c(x.v.d.la, false); return a[1] >= 4 && b[1] >= 4 ? { l: a, v: b, si: a[0] + b[0], n: a[1] + b[1] } : null;
  }
  function paraJugada(j, x, hs, cal) {
    var S = D[x.dep], id = j.id, s = /^(L|ML|PL)$/.test(id) ? 'l' : /^(V|MV|PV)$/.test(id) ? 'v' : null, m = /^([GU])([LV])$/.exec(id), fa = [], co = [], A = function (l, f, t) { l.push({ f: f, t: t }); }, p = pasoEn(j, x, cal), prom = function (T) { return sum(T.d.l.map(function (z) { return { t: tot(z) }; }), 't') / T.d.l.length; }, pa = function (T, k) { return T.d.todo[k] / T.d.todo.n; };
    if (p) { var r = p.si / p.n, q = function (z, T, d) { return z[0] ? 'en ' + z[0] + ' de ' + z[1] + ' de ' + T.c + ' ' + d : 'en ninguno de los ' + z[1] + ' de ' + T.c + ' ' + d; }, a1 = q(p.l, x.l, 'en casa'), b1 = q(p.v, x.v, 'fuera'), t = !p.l[0] ? 'no pasó ' + a1 + (p.v[0] ? ', y sí ' + b1 : ' ni ' + b1) : !p.v[0] ? 'no pasó ' + b1 + ', y sí ' + a1 : 'pasó ' + a1 + ' y ' + b1; if (r >= j.p - 0.04) A(fa, 1.15 + (r - j.p) * 3, t); else if (r <= j.p - 0.1) A(co, 1.15 + (j.p - r) * 3, (p.l[0] && p.v[0] ? 'solo ' : '') + t); }
    if (id === 'M' || id === 'N') { var e = (prom(x.l) + prom(x.v)) / 2, d = (e - j.l) * (id === 'M' ? 1 : -1), g = S.gr; if (Math.abs(d) >= g * 0.5) A(d > 0 ? fa : co, 1 + Math.abs(d) / g * 0.5, 'los juegos de ' + x.l.c + ' promedian ' + n1(prom(x.l)) + ' ' + S.u + ' y los de ' + x.v.c + ' ' + n1(prom(x.v)) + ', y la línea es ' + j.l); }
    if (m) { var Q = m[2] === 'L' ? x.l : x.v, O = m[2] === 'L' ? x.v : x.l, es = (pa(Q, 'gf') + pa(O, 'gc')) / 2, dd = (es - j.l) * (m[1] === 'G' ? 1 : -1); if (Math.abs(dd) >= S.gr * 0.4) A(dd > 0 ? fa : co, 1 + Math.abs(dd) / S.gr * 0.5, 'juntando lo que ' + S.mete + ' ' + Q.c + ' (' + n1(pa(Q, 'gf')) + ') y lo que recibe ' + O.c + ' (' + n1(pa(O, 'gc')) + '), salen ' + (x.dep === 'nhl' ? n1(es) : 'unos ' + Math.round(es))); }
    hs.forEach(function (h) {
      if (s) { A(h.a === s ? fa : co, h.f, dicho(h, x)); return; }
      var up = h.k === 'ataque' || h.k === 'crea' ? h.a === h.q : h.k === 'defensa' || h.k === 'deja' ? h.a !== h.q : h.k === 'portero' ? h.a !== h.q : h.k === 'falta' ? null : undefined; if (up === undefined) return;
      if (m) { var mio = h.q === m[2].toLowerCase(); if (h.k === 'falta') { if (mio) A(m[1] === 'G' ? co : fa, h.f * 0.8, dicho(h, x)); return; } if ((h.k === 'ataque' || h.k === 'crea') !== mio) return; A(up === (m[1] === 'G') ? fa : co, h.f * 0.9, dicho(h, x)); }
      else if (h.k !== 'falta') A(up === (id === 'M') ? fa : co, h.f * 0.9, dicho(h, x));
    });
    var top = function (l) { return l.sort(function (a, b) { return b.f - a.f; }).map(function (z) { return mas1(z.t) + '.'; }); }, cof = co.length ? Math.max.apply(null, co.map(function (z) { return z.f; })) : 0;
    return { fa: top(fa), co: top(co), cof: cof, paso: p };
  }

  /* ---------- la lectura completa ---------- */
  function texto(x, hs, T, jg, pj) {
    var S = D[x.dep], o = [], pon = function (t, p) { if (p) o.push({ t: t, p: p.replace(/\s+/g, ' ').replace(/\.\.(?!\.)/g, '.').trim() }); }, n = suerte(x), kf = T.fav, ko = kf === 'l' ? 'v' : 'l', F = x[kf], O = x[ko], pf = T.pf, f = F.d.todo, c = O.d.todo, nhl = x.dep === 'nhl', pm = Math.abs(x.pm || 0);
    /* 1 · quién manda */
    var p1 = pf >= 0.75 ? elige([F.c + ' debe ganar este sin sudar mucho.', 'Aquí manda ' + F.c + ', y ' + O.c + ' necesita una noche grande.'], n, 1) : pf >= 0.62 ? elige([F.c + ' sale con ventaja, pero ' + O.c + ' tiene con qué complicarlo.', 'Le doy la ventaja a ' + F.c + ', sin que sea regalado.'], n, 1) : pf >= 0.55 ? elige(['Le doy un poco más a ' + F.c + ', pero esto puede caer de cualquier lado.', 'Si tengo que escoger uno es ' + F.c + ', y por poco.'], n, 1) : 'Este no tiene dueño: cualquiera de los dos se lo lleva.';
    if (!nhl && pm >= 1) p1 += ' Lo espero por unos ' + Math.round(pm) + ' puntos' + (x.pt > 0 ? ', con cerca de ' + Math.round(x.pt) + ' entre los dos.' : '.'); else if (x.pt > 0) p1 += ' En total espero ' + (nhl ? 'unos ' + Math.round(x.pt) + ' goles.' : 'cerca de ' + Math.round(x.pt) + ' puntos entre los dos.');
    if (f.n >= 6 && c.n >= 6) { var P = F.p, Q = O.p, med = P ? P.de / 2 : 16;
      p1 += ' ' + (P && Q && P.f <= med * 0.5 && Q.c > med * 1.4 ? 'El cruce le conviene: ' + F.c + ' ' + S.mete + ' ' + n1(f.gf / f.n) + ' por juego y a ' + O.c + ' ' + S.meten + ' ' + n1(c.gc / c.n) + '.' : P && Q && P.f <= med * 0.6 && Q.c <= med * 0.6 ? 'Lo bonito es el choque: ' + F.c + ' ' + S.mete + ' ' + n1(f.gf / f.n) + ' por juego y ' + O.c + ' solo recibe ' + n1(c.gc / c.n) + '.' : P && Q && Q.f <= med * 0.5 && P.c > med * 1.3 ? 'Ojo atrás: ' + O.c + ' ' + S.mete + ' ' + n1(c.gf / c.n) + ' y a ' + F.c + ' ' + S.meten + ' ' + n1(f.gc / f.n) + '.' : F.c + ' ' + S.mete + ' ' + n1(f.gf / f.n) + ' y ' + S.le + ' ' + n1(f.gc / f.n) + '; ' + O.c + ' ' + S.mete + ' ' + n1(c.gf / c.n) + ' y ' + S.le + ' ' + n1(c.gc / c.n) + '.'); }
    pon('Cómo lo veo', p1);
    /* 1b · el peligro */
    if (F.pe && O.pe) { var fp = function (Q) { var z = dicePeligro(x.dep, Q); return z.length ? Q.c + ' ' + z.join('. Atrás ') + '.' : ''; }, z1 = fp(F), z2 = fp(O); pon('El peligro', z1 || z2 ? [z1, z2].filter(Boolean).join(' ') : 'Los dos anotan y reciben más o menos lo que producen: sus números no engañan.'); }
    /* 2 · la clave: quién se va arriba, unido a cómo llega cada uno */
    var g = x.guion; if (g) { var i = kf === 'l' ? 0 : 2, up = pc(g[kf === 'l' ? 2 : 1].p[i]), dn = pc(g[kf === 'l' ? 1 : 2].p[i]), ven = nhl ? '1 gol' : S.ven, de = hs.filter(function (h) { return h.q === ko && h.a === ko && /ataque|racha/.test(h.k); })[0];
      pon('La clave', elige(['Mira cómo va ' + S.cuando + '.', 'El juego se empieza a decidir temprano.'], n, 4) + ' Si ' + F.c + ' gana por ' + ven + ' ' + S.cuando + ', sube a ' + up + '%. Si es ' + O.c + ' el que va arriba por ' + ven + ', ' + (dn >= 50 ? F.c + ' baja a ' + dn + '%, y sigue con más.' : 'pasa a mandar con ' + (100 - dn) + '%.') + (de && dn < 50 ? ' Y ' + O.c + ' tiene con qué hacerlo: ' + de.v + '.' : '') + (x.dep === 'nba' ? ' En NBA esas ventajas se achican solas, así que no te asustes temprano.' : '')); }
    /* 3 · quién falta */
    var fal = function (Q) { var E = Q.ex; if (!E) return ''; var a = E.baj.filter(function (p) { return !p.d; }), b = E.baj.filter(function (p) { return p.d && (p.v >= 0.2 || x.dep !== 'nfl'); }).slice(0, 3), big = a.filter(function (p) { return p.v >= 0.28; }).slice(0, 3), r = a.length - big.length, t = '';
      if (big.length) t = Q.c + ' no tiene a ' + y2(big.map(function (p) { return p.n + (p.t ? ' (' + p.t + ')' : ''); })) + (r ? ', ni a ' + (r === 1 ? 'otro' : 'otros ' + r) + ' que pesan menos'.replace(/pesan/, r === 1 ? 'pesa' : 'pesan') : '') + '.'; else if (a.length) t = Q.c + ' tiene ' + a.length + ' fuera: ' + (a.length > 3 ? a.slice(0, 2).map(function (p) { return p.n; }).join(', ') + ' y ' + (a.length - 2) + ' más' : y2(a.map(function (p) { return p.n; }))) + '.'; else t = 'Con ' + Q.c + ' no hay nadie seguro fuera.';
      if (b.length) t += (b[0].v >= 0.6 ? ' Ojo, en duda: ' : ' En duda: ') + y2(b.map(function (p) { return p.n + (p.v >= 0.6 && p.t ? ' (' + p.t + ')' : ''); })) + '.'; return t; };
    pon('Quién falta', F.ex && O.ex ? fal(F) + ' ' + fal(O) + (nhl || x.dep === 'nba' ? ' Las bajas de última hora salen cerca del juego.' : '') : '');
    /* 4 · los que pesan */
    var fuera = function (Q, nm) { return Q.ex.baj.some(function (p) { return !p.d && limpia(p.n) === limpia(nm); }); }, lid = function (Q, k) { return Q.ex.lid.filter(function (z) { return z.k === k; })[0]; };
    var pesa = function (Q) { if (!Q.ex) return ''; var a, b;
      if (x.dep === 'nba') { a = lid(Q, 'pointsPerGame'); return a && !fuera(Q, a.n) ? 'En ' + Q.c + (a.num >= 25 ? ' todo pasa por ' : ' el que más anota es ') + a.n + ', con ' + a.v + ' puntos por juego' + (Q.ex.baj.some(function (p) { return p.d && limpia(p.n) === limpia(a.n); }) ? ', y está en duda.' : '.') : a ? 'A ' + Q.c + ' le falta su anotador: ' + a.n + ' (' + a.v + ' por juego).' : ''; }
      if (x.dep === 'nfl') { a = lid(Q, 'passingYards'); b = lid(Q, 'rushingYards'); var ya = function (z) { return z.num.toLocaleString('en-US'); }, r = lid(Q, 'receivingYards'); return (a && !fuera(Q, a.n) ? a.n + ' lleva ' + ya(a) + ' yardas por aire con ' + Q.c : a ? 'A ' + Q.c + ' le falta ' + a.n + ', el que más yardas ha lanzado' : '') + (b && !fuera(Q, b.n) ? (a ? '; ' : '') + b.n + ' lleva ' + ya(b) + ' corriendo' : r && !fuera(Q, r.n) ? (a ? '; ' : '') + r.n + ' lleva ' + ya(r) + ' recibiendo' : '') + (a || b ? '.' : ''); }
      a = lid(Q, 'points') || lid(Q, 'goals'); var pt = Q.ex.pt; return (pt ? 'En la portería de ' + Q.c + (pt.conf ? ' va ' : ' se espera a ') + pt.n + (Q.ex.baj.some(function (p) { return limpia(p.n) === limpia(pt.n); }) ? ', pero está en duda' : pt.sv > 0.5 ? ', que para ' + n1(100 * pt.sv) + ' de cada 100 tiros' + (pt.g < 8 ? ' (en solo ' + pt.g + (pt.g === 1 ? ' juego)' : ' juegos)') : '') : '') + '. ' : 'Falta saber el portero de ' + Q.c + '. ') + (a && !fuera(Q, a.n) ? 'El que más produce es ' + a.n + ', con ' + a.v + (a.k === 'points' ? ' puntos.' : ' goles.') : ''); };
    pon('Los que pesan', F.ex && O.ex ? pesa(F) + ' ' + pesa(O) : '');
    /* 5 · lo que me frena */
    var con = hs.filter(function (h) { return h.a === ko && h.k !== 'falta' && h.k !== 'muchas'; }), c0 = con.filter(function (h) { return h.k !== 'crea' && h.k !== 'deja'; }); con = (c0.length ? c0 : con).slice(0, 3); var C = ['', ' Además, ', ' Y '];
    pon('Lo que me frena con ' + F.c, con.length ? con.map(function (h, i) { var t = i && con[i - 1].q === h.q && !/^su portero/.test(h.v) ? h.v : dicho(h, x); return (i ? C[i] + t : mas1(t)) + '.'; }).join('') : 'No le encuentro un punto débil claro, pero con ' + pc(pf) + '% pierde ' + (100 - pc(pf)) + ' de cada 100 veces.');
    /* 6 · con qué me quedo */
    if (jg) { var j = jg.j, nm = String(j.n).replace(/<[^>]*>/g, '').replace(/&#(\d+);/g, function (m, z) { return String.fromCharCode(+z); }).replace(/&amp;/g, '&'), fa = pj && pj.fa[0], fu = pj && pj.co[0], ch = pj && pj.cof >= 1.6, mi = function (t) { return /^(Solo|No|Pasó|Los|Juntando)/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t; };
      var P2 = /^P([LV])$/.exec(j.id), n2 = Math.ceil(+j.l), como = P2 ? (P2[1] === 'L' ? x.v.c : x.l.c) + ' no gana por ' + n2 + ' o más' : /^M[LV]$/.test(j.id) ? (j.id === 'ML' ? x.l.c : x.v.c) + ' gana por ' + n2 + ' o más' : nm;
      pon('Con qué me quedo', (jg.ova ? (jg.caro ? 'Es buen pick, pero caro: «' + como + '» cuesta ' + Math.round(j.c) + '¢. ' : jg.est === 'casi' ? 'A OVA le gusta «' + como + '», pero espera que baje a ' + Math.min(75, Math.floor(100 * j.p + 3.05)) + '¢. ' : 'OVA escoge «' + como + '». ') + (ch ? 'Yo iría con cuidado: ' + mi(fu) : 'Me cuadra' + (fa ? ': ' + mi(fa) : '.')) : (jg.caro ? 'Buen pick, pero caro: «' + como + '» cuesta ' + Math.round(j.c) + '¢' : 'OVA no escoge ninguna. La que más sale es «' + como + '»') + (fa ? ': ' + mi(fa) : '.') + (ch ? ' Pero ojo: ' + mi(fu) : '')) + ' Sale ' + pc(j.p) + ' de cada 100, así que también falla ' + (100 - pc(j.p)) + '.' + (jg.est === 'casi' || jg.caro ? '' : ' Si sale una baja o el precio pasa de ' + Math.min(75, Math.floor(100 * j.p + 3.05)) + '¢, la vuelvo a mirar.')); }
    return o;
  }
  function preguntas(x, T, jg) {
    var F = x[T.fav], o = [{ q: '¿Y el Sí a que gana ' + F.c + '?', r: 'Sale ' + pc(T.pf) + '%: falla ' + (100 - pc(T.pf)) + ' de cada 100.' + (x.dep === 'nba' ? '' : x.dep === 'nhl' ? ' Cuenta también si gana en tiempo extra o en penales.' : ' El tiempo extra también cuenta.') }], g = x.guion, S = D[x.dep], i = T.fav === 'l' ? 0 : 2;
    if (g) { var e = g[T.fav === 'l' ? 1 : 2]; o.push({ q: '¿Y si ' + F.c + ' empieza perdiendo?', r: 'Si va ' + (x.dep === 'nhl' ? '1 gol' : S.ven + ' puntos') + ' abajo ' + S.cuando + ', le queda ' + pc(e.p[i]) + '% de ganar.' + (jg && jg.j.id !== 'L' && jg.j.id !== 'V' && enEscena(jg.j, e) != null ? ' Y a la jugada, ' + pc(enEscena(jg.j, e)) + '%.' : '') }); }
    return o;
  }

  /* c = contexto de partido.js (idL, idV, juegos, temp, u, pm, pt, dep, ts); d = la jugada; ex = extra(); cal = calificarUS; ag = lo del agente */
  function leer(c, d, ex, cal, ag, pel) {   /* pel = us-<dep>.json → p (la NHL no lo necesita) */
    if (!c || !c.u || !D[c.dep] || !X()) return null; var l = jugados(c), a = de(l, c.idL), b = de(l, c.idV); if (a.length < 5 || b.length < 5) return null;
    var g = d && d.g, p = puestos(l, [c.idL, c.idV]), e = function (k) { return ex ? conAgente(ex[k], ag && ag.f && ag.f[k]) : null; };
    var x = { dep: c.dep, l: { id: c.idL, c: g ? g.h.c : c.local, d: equipo(a, true), ex: e('l'), p: p[c.idL] }, v: { id: c.idV, c: g ? g.a.c : c.visita, d: equipo(b, false), ex: e('v'), p: p[c.idV] }, u: c.u, pm: c.pm, pt: c.pt, ts: c.ts, once: false };
    var pu = peligroUS(c.dep, l, pel); x.l.pe = pu[c.idL] || null; x.v.pe = pu[c.idV] || null;
    x.guion = guion(x); var hs = hechos(x), T = titular(x, hs), jg = X().jugada(d), pj = jg ? paraJugada(jg.j, x, hs, cal) : null;
    return { us: true, x: x, hs: hs, T: T, jg: jg, pj: pj, tx: texto(x, hs, T, jg, pj), pq: preguntas(x, T, jg) };
  }

  var API = { PEL: PEL, peligro: peligro, peligroUS: peligroUS, delPeligro: delPeligro, dicePeligro: dicePeligro, D: D, GUION: GUION, leer: leer, extra: extra, arma: arma, bajas: bajas, conAgente: conAgente, hechos: hechos, titular: titular, guion: guion, enEscena: enEscena, pasoEn: pasoEn, paraJugada: paraJugada, puestos: puestos, equipo: equipo, dicho: dicho };
  root.OVALectorUS = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
