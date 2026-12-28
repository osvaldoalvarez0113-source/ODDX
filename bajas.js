/* OVA · BAJAS DE HOY (24-dic-2026). Reemplaza al «Escáner del día» en fútbol, NBA, NHL y NFL (Osvaldo: ¿para qué nos sirve ahora?). MLB se queda con el suyo (asistente.js):
   allá también revisa los abridores y el clima.
   Una barra encima de los juegos que SOLO sale cuando hay algo: bajas nuevas (últimas 36 h), un jugador que pesa en duda, o cambio de portero. Al tocarla, juego por juego, quién falta,
   con los que más pesan primero.
   Datos: NBA, NHL y NFL = lesiones-<dep>.json (rama datos, scripts/lesiones.js; «bajas» = las nuevas de 36 h) y valores-nba.json para los minutos. Fútbol = lo que confirmó el agente 1
   (lecturas.json, rama lecturas), porque ESPN no da lista de fútbol.
   No calcula ningún % ni cambia nada: solo lee. Todo el texto entra con textContent. */
(function (root) {
  'use strict';
  var doc = root.document, H = 36e5, RAW = 'https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/';
  var LES = { knee: 'rodilla', ankle: 'tobillo', concussion: 'golpe en la cabeza', 'lower body': 'parte baja del cuerpo', 'upper body': 'parte alta del cuerpo', hamstring: 'muslo (atrás)', shoulder: 'hombro', foot: 'pie', groin: 'ingle', achilles: 'tendón de Aquiles', calf: 'pantorrilla', back: 'espalda', illness: 'enfermo', neck: 'cuello', quadriceps: 'muslo (adelante)', personal: 'asunto personal', hip: 'cadera', hand: 'mano', wrist: 'muñeca', thumb: 'pulgar', pectoral: 'pecho', chest: 'pecho', ribs: 'costillas', toe: 'dedo del pie', finger: 'dedo', 'lower leg': 'pierna', leg: 'pierna', oblique: 'costado', abdomen: 'abdomen', elbow: 'codo', heel: 'talón', forearm: 'antebrazo', jaw: 'mandíbula', shin: 'espinilla', arm: 'brazo', triceps: 'brazo', biceps: 'brazo', collarbone: 'clavícula', nose: 'nariz', teeth: 'dientes', undisclosed: 'no dicen qué tiene', 'plantar fasciitis': 'planta del pie' };
  var POS = { QB: 'mariscal', RB: 'corredor', FB: 'corredor', WR: 'receptor', TE: 'ala cerrada', OT: 'línea ofensiva', G: 'línea ofensiva', C: 'línea ofensiva', OL: 'línea ofensiva', DE: 'línea defensiva', DT: 'línea defensiva', DL: 'línea defensiva', NT: 'línea defensiva', LB: 'apoyador', CB: 'esquinero', S: 'safety', DB: 'defensivo', K: 'pateador', PK: 'pateador', P: 'despejador', LS: 'centro largo' }, POSH = { G: 'portero', D: 'defensa', C: 'centro', LW: 'ala', RW: 'ala', W: 'ala', F: 'delantero' };
  function limpia(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f.'’]/g, '').toLowerCase().trim(); }
  function lesion(d) { var p = String(d || '').split(' · ')[0].toLowerCase(), t = LES[p] || LES[p.split(' - ')[0]] || ''; return t + (/surgery/i.test(d || '') && t ? ', operado' : ''); }
  function y2(l) { return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1]; }
  function pl(n, a, b) { return n + ' ' + (n === 1 ? a : b); }

  /* ---------- QUÉ ES Y CUÁNTO PESA (27-dic-2026, idea de Osvaldo): roles-<dep>.json de la rama datos (scripts/roles.js) ----------
     x = {p: posición, k: 3 clave · 2 importante · 1 rotación · 0 juega poco (suplente o lleva tiempo fuera) · null sin medir, t: lo que hace}. Se busca por nombre: dentro del equipo si se sabe cuál es; si no, solo si hay uno que cuadre.
     Con un nombre dudoso no se dice nada. No mueve ningún % */
  var NIV = { 3: 'Clave', 2: 'Importante', 1: 'Rotación', 0: 'Juega poco' }, ROL = null;
  function rolEn(R, n, id) {
    if (!R || !R.eq || !n) return null; var q = limpia(n), pal = q.split(/[\s-]+/), v = [], ks = id && R.eq[id] ? [String(id)] : Object.keys(R.eq), z;
    ks.forEach(function (k) { if ((z = R.eq[k].l[q])) v.push(z); });
    if (!v.length) ks.forEach(function (k) { var l = R.eq[k].l; Object.keys(l).forEach(function (m) { var w = m.split(/[\s-]+/), s = function (a, b) { return a.every(function (x) { return b.indexOf(x) >= 0; }); }; if (s(pal, w) || s(w, pal)) v.push(l[m]); }); });
    return v.length === 1 ? { p: v[0][1], k: v[0][2], t: v[0][3] } : null;
  }
  function rolTxt(r) { return r ? [r.p, r.t].filter(Boolean).join(' · ') : ''; }
  /* un hueco que se llena cuando llega el archivo: lo usa lectura.js en «Quién falta» */
  function hueco(n) { var r = rolEn(ROL, n), E = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }; return '<small class="bjRo' + (r && r.k === 3 ? ' cl' : '') + '" data-rol="' + E(n) + '">' + (r ? E(dice(r)) : '') + '</small>'; }
  function dice(r) { var p = r.p ? r.p.charAt(0).toUpperCase() + r.p.slice(1) : ''; return [p, NIV[r.k] && !/^no ha jugado/.test(r.t) ? NIV[r.k].toLowerCase() : ''].filter(Boolean).join(', ') + (r.t ? '. ' + r.t.charAt(0).toUpperCase() + r.t.slice(1) : ''); }
  function nivel(n) { var r = rolEn(ROL, n); return r && r.k != null ? r.k : -1; }

  /* ---------- un equipo: {id de ESPN} → [{n, t: qué es, e: 'fuera' | 'duda', nueva, v: cuánto pesa 0-1}], los que más pesan primero ----------
     Lo que se puede medir: NBA los minutos; NHL el portero; NFL el mariscal. De los demás no se dice nada. La lista larga (IR) solo cuenta si es reciente (7 días) */
  function deEquipo(dep, les, val, id, ahora, R) {
    var k = Object.keys((les && les.equipos) || {}).filter(function (q) { return String(les.equipos[q].id) === String(id); })[0]; if (!k) return null;
    var nv = {}; (les.bajas || []).forEach(function (b) { if (b.eq === k && !(ahora - Date.parse(b.v) > 36 * H)) nv[b.n] = 1; });
    var V = ((val && val.eq) || {})[String(id)] || [], largos = 0, l = [];
    (les.equipos[k].l || []).forEach(function (x) {
      var s = String(x.s || ''), ir = /reserve|suspen/i.test(s), f = Date.parse(x.f || ''); if (/coach/i.test(x.d || '') || /coach'?s decision/i.test(x.c || '')) return;
      if (ir && !nv[x.n] && !(ahora - f < 7 * 24 * H)) { largos++; return; }
      var fuera = ir || /^out/i.test(s), v = 0, t = [], p = String(x.p || '').toUpperCase(), z;
      if (dep === 'nba') { z = V.filter(function (q) { return limpia(q[1]) === limpia(x.n); })[0]; if (z) { v = Math.min(1, z[3] / 37); t.push('juega ' + Math.round(z[3]) + ' minutos');   /* z = [id, nombre, lo que vale, minutos]; 28 minutos o más = pesa, lo mismo que avisa el robot */
        } }
      else if (dep === 'nhl') { if (p === 'G') v = 0.9; if (POSH[p]) t.push(POSH[p]); } else { if (p === 'QB') v = 1; if (POS[p]) t.push(POS[p]); }
      var q = /suspen/i.test(s) ? 'suspendido' : lesion(x.d), ro = rolEn(R, x.n, id); if (q) t.push(q);
      l.push({ n: x.n, r: ro, k: ro ? ro.k : null, m: q, t: t.join(' · '), e: fuera ? 'fuera' : 'duda', dd: /^doubt/i.test(s), nueva: !!nv[x.n], v: v });
    });
    return { nom: k, l: ordena(l), largos: largos };
  }
  function ordena(l) { return l.sort(function (a, b) { var f = function (x) { return (x.v >= 0.75 || x.k === 3 ? 100 : 0) + (x.k > 0 ? x.k * 25 : 0) + (x.nueva ? 40 : 0) + (x.e === 'fuera' ? 20 : 0) + x.v * 15; }; return f(b) - f(a); }); }
  /* fútbol: f = lo que confirmó el agente, [[nombre, motivo]] */
  function deAgente(f, R) { return ordena((f || []).filter(function (p) { return !/^disponible/i.test(p[1]); }).map(function (p) { var d = /duda/i.test(p[1]), ro = rolEn(R, p[0]); return { n: p[0], r: ro, k: ro ? ro.k : null, m: String(p[1]).replace(/^(en duda|fuera)\s*[,:]\s*/i, '').replace(/^en duda$/i, ''), t: String(p[1]).replace(/^en duda,?\s*/i, ''), e: d ? 'duda' : 'fuera', nueva: false, v: 0 }; })); }

  /* ---------- LA ALINEACIÓN OFICIAL MANDA (27-dic-2026) ----------
     Mbeumo salía «en duda» con la alineación ya publicada: las noticias se leen horas antes. G = [{n: nombre, tit: titular}] de un equipo (los convocados); solo vale con 11 titulares.
     enOnce → 'tit' | 'banca' | 'no' (ni convocado) | '' (no hay alineación o el nombre no es seguro) */
  function gente(r, id) { var t = ((r && r.rosters) || []).filter(function (z) { return id ? String((z.team || {}).id || '') === String(id) : false; })[0]; return ((t && t.roster) || []).map(function (p) { var a = p.athlete || {}; return { n: a.displayName || a.fullName || '', tit: p.starter === true }; }).filter(function (p) { return p.n; }); }
  function enOnce(G, n) {
    if (!G || G.filter(function (p) { return p.tit; }).length !== 11 || !n) return ''; var q = limpia(n), w = q.split(/[\s-]+/), v = G.filter(function (p) { return limpia(p.n) === q; });
    if (!v.length) v = G.filter(function (p) { var m = limpia(p.n).split(/[\s-]+/), s = function (a, b) { return a.every(function (x) { return b.indexOf(x) >= 0; }); }; return s(w, m) || s(m, w); });
    return v.length > 1 ? '' : !v.length ? 'no' : v[0].tit ? 'tit' : 'banca';
  }
  /* los que siempre juegan (clave o importante) y hoy no empiezan, sin repetir los nombres que ya están en la lista */
  function fijos(G, id, ya, R) {
    var E = (R || ROL) && (R || ROL).eq && (R || ROL).eq[String(id)], pal = function (s) { return limpia(s).split(/[\s-]+/); }, o = []; if (!E) return o;
    Object.keys(E.l).forEach(function (q) { var z = E.l[q], s, b = pal(z[0]); if (!(z[2] >= 2) || !(s = enOnce(G, z[0])) || s === 'tit') return;
      if ((ya || []).some(function (n) { var a = pal(n); return a.every(function (w) { return b.indexOf(w) >= 0; }) || b.every(function (w) { return a.indexOf(w) >= 0; }); })) return; o.push({ n: z[0], s: s, r: { p: z[1], k: z[2], t: z[3] } }); });
    return o;
  }
  /* el que empieza se quita; el que está en la banca o ni fue convocado se dice; y entran los que siempre juegan (clave o importante) y hoy no empiezan */
  function conOnce(l, G, R, id) {
    if (!G || G.filter(function (p) { return p.tit; }).length !== 11) return l; var o = [];
    l.forEach(function (x) { var s = enOnce(G, x.n), y = {}, k; if (s === 'tit') return; for (k in x) y[k] = x[k]; if (s === 'banca') { y.e = 'banca'; if (x.e === 'duda') y.m = x.m ? 'estaba en duda: ' + x.m : 'estaba en duda'; } else if (s === 'no') y.e = 'fuera'; o.push(y); });
    fijos(G, id, o.map(function (x) { return x.n; }), R).forEach(function (z) { o.push({ n: z.n, r: z.r, k: z.r.k, m: z.s === 'banca' ? '' : 'no está en la lista del partido', t: '', e: z.s === 'banca' ? 'banca' : 'fuera', nueva: false, v: 0 }); });
    return ordena(o);
  }

  /* juegos = [{a: {l}, b: {l}, por: cambio de portero}] → lo que dice la barra; '' = la barra no sale */
  function resumen(dep, js) {
    var nu = [], du = [], por = 0, con = 0, F = 0, ya = {}; js.forEach(function (j) { var hay = 0; if (j.por) por++; [j.a, j.b].forEach(function (e) { ((e && e.l) || []).forEach(function (x) { hay++; if (dep !== 'fut') { if (ya[x.n]) return; ya[x.n] = 1; } if (x.e === 'fuera') F++; if (x.nueva) nu.push(x); else if (x.e === 'duda' && x.v >= 0.75) du.push(x); }); }); if (hay) con++; });
    if (dep === 'fut') return con ? { t: pl(F, 'baja confirmada', 'bajas confirmadas') + ' en ' + pl(con, 'partido', 'partidos'), s: js.length && js.every(function (j) { return j.on; }) ? 'Con la alineación oficial' : 'Las noticias que leyó el agente y la alineación, cuando sale' } : null;
    if (!nu.length && !du.length && !por) return null;
    var g = nu.filter(function (x) { return x.v >= 0.75; }).map(function (x) { return x.n; }), d = du.map(function (x) { return x.n; }), t = [], cor = function (l) { return l.length > 2 ? l.slice(0, 2).join(', ') + ' y ' + (l.length - 2) + ' más' : y2(l); };
    if (nu.length) t.push(pl(nu.length, 'baja nueva', 'bajas nuevas')); if (por) t.push(pl(por, 'cambio de portero', 'cambios de portero')); if (!t.length) t.push(dep === 'nhl' ? pl(du.length, 'portero en duda', 'porteros en duda') : dep === 'nfl' ? pl(du.length, 'mariscal en duda', 'mariscales en duda') : pl(du.length, 'jugador que pesa, en duda', 'jugadores que pesan, en duda'));
    return { t: t.join(' · '), s: g.length ? (dep === 'nba' ? 'Pesa: ' : dep === 'nhl' ? 'Portero fuera: ' : 'Mariscal fuera: ').replace('fuera', nu.some(function (x) { return x.v >= 0.75 && x.e === 'duda'; }) ? 'en la lista' : 'fuera') + cor(g) + (d.length ? '. En duda: ' + cor(d) : '') : d.length ? 'En duda: ' + cor(d) : nu.length ? (dep === 'nba' ? 'Ninguna es de los que más juegan' : dep === 'nhl' ? 'Ningún portero' : 'Ningún mariscal') : 'Toca para ver quién para hoy' };
  }

  var API = { limpia: limpia, gente: gente, enOnce: enOnce, conOnce: conOnce, fijos: fijos, rolEn: rolEn, rolTxt: rolTxt, dice: dice, hueco: hueco, nivel: nivel, pon: function (R) { ROL = R; }, lesion: lesion, deEquipo: deEquipo, deAgente: deAgente, resumen: resumen };
  root.OVABajas = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (!doc) return;

  /* ---------- pantalla ---------- */
  var CSS = '.bjB{display:none;align-items:center;gap:14px;margin:12px 0;padding:14px 16px;border-radius:16px;background:var(--bg1,#12110E);border:1px solid var(--line2,#2a2822);cursor:pointer;min-height:44px;-webkit-tap-highlight-color:transparent}.bjB.on{display:flex}.bjB svg{flex:none}.bjB p{margin:0;flex:1;font-size:16px;font-weight:500;color:var(--txt,#fff);line-height:1.3}.bjB span{display:block;font-size:14px;font-weight:400;color:var(--mut,#aaa);margin-top:3px}.bjB em{font-style:normal;color:#F0CE6B;font-size:20px}' +
    '.bjS{display:none;position:fixed;inset:0;z-index:95;overflow-y:auto;-webkit-overflow-scrolling:touch;background:var(--bg,#0A0908);color:var(--txt,#fff);padding:0 16px calc(60px + env(safe-area-inset-bottom,0px))}.bjS.on{display:block}' +
    '.bjH{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:12px;margin:0 -16px 4px;padding:calc(12px + env(safe-area-inset-top,0px)) 16px 12px;background:var(--bg,#0A0908);border-bottom:1px solid var(--line,#222)}.bjH h2{margin:0;flex:1;font-size:20px;font-weight:500}.bjX{padding:10px 16px;border-radius:99px;border:1px solid var(--line2,#2a2822);color:#F0CE6B;font-size:15px;cursor:pointer}' +
    '.bjN{font-size:14px;line-height:1.45;color:var(--mut,#aaa);margin:12px 2px}.bjG{background:var(--bg1,#12110E);border:1px solid var(--line2,#2a2822);border-radius:20px;padding:16px;margin:12px 0}.bjT{display:flex;justify-content:space-between;gap:12px;font-size:17px;font-weight:500;align-items:baseline}.bjT small{font-size:14px;font-weight:400;color:var(--mut,#aaa);white-space:nowrap}.bjE{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:var(--mut,#aaa);margin:16px 0 2px}' +
    '.bjR{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;padding:10px 0;border-top:1px solid var(--line,#222)}.bjE+.bjR{border-top:0}.bjR b{display:block;font-size:16px;font-weight:400;color:var(--txt,#fff)}.bjR.pz b{font-weight:500;color:#F0CE6B}.bjR span{display:block;font-size:14px;color:var(--mut,#aaa);margin-top:2px}.bjR i{font-style:normal;font-size:14px;text-align:right;color:#FF8A80}.bjR i.du{color:#FFB224}.bjR i u{display:block;text-decoration:none;font-size:12.5px;color:#7FB7FF;margin-top:2px}.bjO{color:#3DD68C!important;margin:6px 0 0!important}.bjP{color:var(--txt,#fff)!important;margin-top:3px!important}.bjP em{font-style:normal;font-size:12.5px;margin-left:8px;padding:1px 8px;border-radius:99px;border:1px solid var(--line2,#2a2822);color:var(--mut,#aaa)}.bjP em.n3{color:#F0CE6B;border-color:#F0CE6B}.bjP em.n2{color:#7FB7FF;border-color:#7FB7FF}.bjR i{max-width:132px}.bjR i .bjL{color:#8d8674;font-size:13px;line-height:1.3}.bjRo{display:block;font-size:13px;line-height:1.35;color:var(--mut,#aaa);margin:2px 0 1px}.bjRo.cl{color:#F0CE6B}.bjRo:empty{display:none}.bjM{font-size:14.5px;color:#F0CE6B;padding:12px 0 4px;cursor:pointer}.bjV{margin-top:12px;padding-top:12px;border-top:1px solid var(--line,#222);font-size:15px;color:#F0CE6B;cursor:pointer}';
  var APP, bar, hoja, cuerpo, D = {};
  function mk(t, c, x) { var e = doc.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function toca(e, f) { e.setAttribute('role', 'button'); e.tabIndex = 0; e.addEventListener('click', function (z) { z.stopPropagation(); f(); }); e.addEventListener('keydown', function (z) { if (z.key === 'Enter' || z.key === ' ') { z.preventDefault(); f(); } }); return e; }
  function pide(u) { return root.fetch(u).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  function T(e) { return e ? String(e.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
  function tarjetas() { return [].slice.call(doc.querySelectorAll('.game')); }
  /* los juegos que se están viendo (Hoy, Mañana…), con sus bajas */
  function leer() {
    var ahora = Date.now(); return tarjetas().map(function (g) {
      var no = [].map.call(g.querySelectorAll('.head .eq span:not(.tag):not(.esc)'), T).filter(Boolean), j = { g: g, na: no[0] || '', nb: no[1] || '', h: ((T(g.querySelector('.head')).match(/\d{1,2}:\d{2}\s?[ap]\.\s?m\./i)) || [''])[0] };
      if (APP === 'fut') { var p = g.getAttribute('data-eid') || '', z = D.lec && D.lec.partidos && D.lec.partidos[p]; if (!(z && ahora - z.t < 36 * H)) z = null; j.on = alineacion(p, +g.getAttribute('data-ts'), ahora); if (!z && !j.on) return null; var f = (z && z.f) || {}; j.a = { l: deAgente(f.l, ROL) }; j.b = { l: deAgente(f.v, ROL) }; if (j.on) { j.a.l = conOnce(j.a.l, j.on.g[0], ROL, j.on.i[0]); j.b.l = conOnce(j.b.l, j.on.g[1], ROL, j.on.i[1]); } }
      else { if (!D.les) return null; j.a = deEquipo(APP, D.les, D.val, g.getAttribute('data-a'), ahora, ROL); j.b = deEquipo(APP, D.les, D.val, g.getAttribute('data-h'), ahora, ROL); var id = g.getAttribute('data-id'), q = (D.les.juegan || []).filter(function (x) { return String(x.id) === id; })[0]; j.por = q && (q.cambios || []).length ? q : null; }
      return j;
    }).filter(function (j) { return j && ((j.a && j.a.l.length) || (j.b && j.b.l.length) || j.por); });
  }
  /* la alineación de ESPN: se pide desde 80 minutos antes, cada 3 minutos hasta que sale; ya publicada no se pide más. Se corrige sola aunque la hoja esté abierta */
  var ONC = {};
  function alineacion(id, ts, ahora) {
    var o = ONC[id] = ONC[id] || { t: 0 }; if (o.v) return o.v; if (!/^\d+$/.test(id) || !(ts > 0) || ahora < ts - 80 * 6e4 || ahora > ts + 5 * H || ahora - o.t < 18e4) return null; o.t = ahora;
    pide('https://site.api.espn.com/apis/site/v2/sports/soccer/all/summary?event=' + id).then(function (r) {
      var c = ((((r && r.header) || {}).competitions || [])[0] || {}).competitors || [], i = ['home', 'away'].map(function (h) { var z = c.filter(function (q) { return q.homeAway === h; })[0]; return z ? String(z.id || (z.team || {}).id || '') : ''; }), g = i.map(function (q) { return gente(r, q); });
      if (!g.every(function (l) { return l.filter(function (p) { return p.tit; }).length === 11; })) return; o.v = { i: i, g: g }; pintaBarra(); if (hoja.classList.contains('on')) { var y = hoja.scrollTop; abrir(); hoja.scrollTop = y; } });
    return null;
  }
  function pintaBarra() { var r = resumen(APP, leer()); bar.classList.toggle('on', !!r); if (!r) return; bar._p.textContent = r.t; bar._p.appendChild(mk('span', '', r.s)); }
  function filaDe(x) { var r = mk('div', 'bjR' + (x.k === 3 || x.k == null && x.v >= 0.75 ? ' pz' : '')), a = mk('div'), i = mk('i', x.e === 'fuera' ? '' : 'du', x.e === 'fuera' ? 'Fuera' : x.e === 'banca' ? 'En la banca' : x.dd ? 'Casi seguro fuera' : 'En duda'); a.appendChild(mk('b', '', x.n));
    if (x.r) { var o = mk('span', 'bjP', x.r.p ? x.r.p.charAt(0).toUpperCase() + x.r.p.slice(1) : ''); if (NIV[x.k] && !/^no ha jugado/.test(x.r.t)) o.appendChild(mk('em', 'n' + x.k, NIV[x.k])); a.appendChild(o); if (x.r.t) a.appendChild(mk('span', '', x.r.t.charAt(0).toUpperCase() + x.r.t.slice(1))); if (x.m) i.appendChild(mk('u', 'bjL', x.m)); }
    else if (x.t) a.appendChild(mk('span', '', x.t)); if (x.nueva) i.appendChild(mk('u', '', 'nueva')); r.appendChild(a); r.appendChild(i); return r; }
  function equipo(c, nom, e, on) {
    if (!e) return; c.appendChild(mk('div', 'bjE', nom)); if (!e.l.length) { c.appendChild(mk('p', 'bjN', on ? 'Empiezan todos los importantes.' : APP === 'fut' ? 'El agente no encontró bajas.' : 'Nadie en la lista.')); return; }
    var N = 4; e.l.slice(0, N).forEach(function (x) { c.appendChild(filaDe(x)); }); var mas = e.l.slice(N);
    if (mas.length) { var b = toca(mk('div', 'bjM', 'Ver ' + mas.length + ' más ▾'), function () { mas.forEach(function (x) { c.insertBefore(filaDe(x), b); }); c.removeChild(b); }); c.appendChild(b); }
  }
  function abrir() {
    cuerpo.textContent = ''; var l = leer(), m = D.les && D.les.generado ? Math.max(0, Math.round((Date.now() - Date.parse(D.les.generado)) / 6e4)) : null;
    cuerpo.appendChild(mk('p', 'bjN', APP === 'fut' ? 'Lo que confirmó el agente en las noticias. ' + (ROL ? 'En dorado, los que más pesan en su equipo por lo que han jugado en esta liga. ' : '') + 'La alineación sale como 1 hora antes: ahí la lista se corrige sola.' : (ROL ? 'En dorado, los que más pesan en su equipo por lo que han jugado este año.' : { nba: 'En dorado, los que más minutos juegan.', nhl: 'En dorado, los porteros. Ojo: puede ser el suplente.', nfl: 'En dorado, los mariscales. Ojo: puede ser el suplente.' }[APP]) + ' Lista de ESPN' + (m == null ? '' : ', de hace ' + (m < 90 ? m + ' min' : Math.round(m / 60) + ' h')) + '.'));
    l.forEach(function (j) { var c = mk('div', 'bjG'), t = mk('div', 'bjT'); t.appendChild(mk('div', '', j.na + ' – ' + j.nb)); t.appendChild(mk('small', '', j.h)); c.appendChild(t); if (j.on) c.appendChild(mk('p', 'bjN bjO', '✓ Con la alineación oficial'));
      if (j.por) j.por.cambios.forEach(function (x) { c.appendChild(mk('p', 'bjN', 'Cambió el portero de ' + x.eq + ': ' + (x.antes ? 'era ' + x.antes + ' y ahora ' : 'ahora ') + x.ahora + '.')); });
      equipo(c, j.na, j.a, j.on); equipo(c, j.nb, j.b, j.on); c.appendChild(toca(mk('div', 'bjV', 'Ver el partido ›'), function () { cerrar(); if (!j.g.classList.contains('open')) { var h = j.g.querySelector('.head'); if (h) h.click(); } j.g.scrollIntoView({ block: 'start' }); })); cuerpo.appendChild(c); });
    hoja.classList.add('on'); hoja.scrollTop = 0;
  }
  function cerrar() { hoja.classList.remove('on'); }
  function cargar() {
    var v = Math.floor(Date.now() / 3e5); pide(RAW + 'datos/roles-' + APP + '.json?v=' + Math.floor(Date.now() / 18e5)).then(function (j) {
      if (!j || !j.eq) return; ROL = j; [].forEach.call(doc.querySelectorAll('[data-rol]'), function (e) { var r = rolEn(ROL, e.getAttribute('data-rol')); if (!r) return; e.textContent = dice(r); e.classList.toggle('cl', r.k === 3); }); });
    return (APP === 'fut' ? pide(RAW + 'lecturas/lecturas.json?v=' + v).then(function (j) { if (j) D.lec = j; }) :
      Promise.all([pide(RAW + 'datos/lesiones-' + APP + '.json?v=' + v), APP === 'nba' && !D.val ? pide('valores-nba.json?v=' + Math.floor(Date.now() / H)) : null]).then(function (z) { if (z[0] && z[0].equipos) D.les = z[0]; if (z[1]) D.val = z[1]; })).then(pintaBarra);
  }
  function armar() {
    var a = doc.documentElement.getAttribute('data-app') || '', p = (root.location && root.location.pathname) || ''; APP = /^(fut|nba|nhl|nfl)$/.test(a) ? a : /futbol/.test(p) ? 'fut' : /nba/.test(p) ? 'nba' : /nhl/.test(p) ? 'nhl' : /nfl/.test(p) ? 'nfl' : ''; if (!APP || doc.querySelector('.bjB')) return;
    var li = doc.getElementById('slate') || doc.getElementById('juegos'); if (!li || !li.parentNode) return; var s = mk('style', '', CSS); doc.head.appendChild(s);
    bar = toca(mk('div', 'bjB'), abrir); var S = 'http://www.w3.org/2000/svg', v = doc.createElementNS(S, 'svg'), q = doc.createElementNS(S, 'path'); v.setAttribute('viewBox', '0 0 24 24'); v.setAttribute('width', 24); v.setAttribute('height', 24); q.setAttribute('d', 'M12 5v14M5 12h14'); q.setAttribute('stroke', '#FF8A80'); q.setAttribute('stroke-width', 1.8); q.setAttribute('stroke-linecap', 'round'); v.appendChild(q); bar.appendChild(v); bar._p = mk('p'); bar.appendChild(bar._p); bar.appendChild(mk('em', '', '›')); li.parentNode.insertBefore(bar, li);
    hoja = mk('div', 'bjS'); hoja.setAttribute('role', 'dialog'); hoja.setAttribute('aria-label', 'Bajas de hoy'); var h = mk('div', 'bjH'); h.appendChild(mk('h2', '', 'Bajas')); h.appendChild(toca(mk('div', 'bjX', '✕ Cerrar'), cerrar)); hoja.appendChild(h); cuerpo = mk('div'); hoja.appendChild(cuerpo); doc.body.appendChild(hoja);
    /* al cambiar de día o de liga la lista se pinta otra vez: la barra habla de lo que se está viendo */
    var tm = 0; new root.MutationObserver(function () { root.clearTimeout(tm); tm = root.setTimeout(function () { try { pintaBarra(); } catch (e) { } }, 400); }).observe(li, { childList: true });
    cargar(); root.setInterval(function () { if (!doc.hidden) cargar(); }, 6e5); if (APP === 'fut') root.setInterval(function () { if (!doc.hidden) pintaBarra(); }, 6e4);
  }
  function arrancar() { try { armar(); } catch (e) { if (root.console) root.console.error('bajas.js', e); } }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', arrancar); else arrancar();
})(typeof window !== 'undefined' ? window : globalThis);
