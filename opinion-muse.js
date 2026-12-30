/* MUSE EN DECIDIR (29-dic-2026, pedido por Osvaldo: «ella que sea la que todo lo ve»): qué jugaría, con quién está de acuerdo y su récord. Lo escribe scripts/muse.js en la rama «muse».
   No calcula ningún % ni cambia la jugada de OVA. Con quién está de acuerdo se saca comparando las jugadas (lector.js → ladoJ y choca), no de lo que ella diga. */
(function (root) {
  'use strict';
  var RAW = 'https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/', JS = null, RC = null, V = '#3DD68C', A = '#FFB224', G = '#8C8370';
  function X() { return root.OVALector || (typeof require === 'function' ? require('./lector.js') : null); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function misma(a, b) { return a.id === b.id && (a.l == null ? null : +a.l) === (b.l == null ? null : +b.l); }
  /* la de Muse (m) contra otra (o): 'si' la misma o el mismo lado, 'otra' distinta sin chocar, 'no' en contra, '' no hay con qué comparar */
  function rel(m, o) {
    if (!m || !o || !m.id || !o.id) return ''; var a = m.id === 'ninguna', b = o.id === 'ninguna'; if (a && b) return 'si'; if (a || b) return 'no';
    var L = X(); if (!misma(m, o) && L.cubre && L.cubre(m.id, o.id)) return 'otra'; if (misma(m, o) || L.ladoJ(m.id) && L.ladoJ(m.id) === L.ladoJ(o.id)) return 'si'; return L.choca(m.id, o.id) ? 'no' : 'otra';
  }
  /* con OVA (o null si no escogió), con el agente 1 (su pick) y con el agente 2 (si tumbó o dejó pasar la que miró) */
  function con(z, ova, a1, a2) {
    var m = z && z.j, r = { ova: ova ? rel(m, ova) : '', a1: a1 && a1.p ? rel(m, a1.p) : '', a2: '' };
    if (a2 && a2.j && m) { var k = rel(m, a2.j); r.a2 = k === 'otra' ? 'otra' : (a2.v === 'pasa') === (k === 'si') ? 'si' : 'no'; }
    return r;
  }
  function pide(u, c) { return root.fetch(RAW + u + '?v=' + Math.floor(Date.now() / c)).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  function leer(dep, id) {
    if (!root.fetch) return Promise.resolve(null); if (!JS || Date.now() - JS.t > 3e5) JS = { t: Date.now(), p: pide('muse/muse.json', 3e5) };
    return JS.p.then(function (j) { return j && j.juegos && j.juegos[(dep === 'fut' ? 'futbol' : dep) + '|' + id] || null; });
  }
  function record() { if (!root.fetch) return Promise.resolve(null); if (!RC || Date.now() - RC.t > 18e5) RC = { t: Date.now(), p: pide('uno/uno.json', 18e5) }; return RC.p.then(function (j) { return j && j.muse || null; }); }
  function hora(t) { return new Date(t).toLocaleTimeString('es-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago' }).replace(/\s?([ap])\.?\s?m\.?/i, function (x, y) { return ' ' + y.toLowerCase() + '. m.'; }); }
  function hist(H) {
    if (!H || !H.n) return 'Todavía no tiene jugadas calificadas: tómalo como una opinión.';
    var S = H.sello; return 'Ha acertado ' + H.si + ' de ' + H.n + '; se esperaban ' + Math.round(H.esp) + '.' + (S && S.n ? ' Con su sello, ' + S.si + ' de ' + S.n + '.' : '') + (H.dis && H.dis.n ? ' Cuando no fue con OVA, acertó ' + H.dis.muse + ' y OVA ' + H.dis.ova + ' de ' + H.dis.n + '.' : '') + (H.n < 100 ? ' Son pocas todavía.' : '');
  }
  function link(n) { return /^https:\/\/[^\s"<>]+$/.test(n.u || '') ? ' <a href="' + esc(n.u) + '" target="_blank" rel="noopener">' + esc(n.f || 'Ver') + '</a>' : ''; }
  /* lo que escogió sola contra lo que dice ahora */
  function sola(z) {
    if (!z.s) return ''; var r = rel(z.j, z.s), nin = z.s.id === 'ninguna';
    if (misma(z.j, z.s)) return z.j.id === 'ninguna' ? 'Lo decidió sola, y después de ver a los demás sigue igual.' : 'La escogió sola, antes de ver a OVA y a los agentes.';
    return 'Sola ' + (nin ? 'no escogía ninguna' : 'escogía ' + esc(z.s.kn)) + (r === 'si' ? ', el mismo lado.' : '. Cambió al ver a los demás' + (z.ap ? ': ' + esc(z.ap.charAt(0).toLowerCase() + z.ap.slice(1)) : '.'));
  }
  /* LA CABECERA (29-dic-2026, idea B escogida por Osvaldo): el ojo, con quién va y tres puntitos = cuántas de las tres veces que lo pensó fueron por el mismo lado. Con su sello va en dorado.
     El ojo se abre una sola vez por partido: la pantalla se repinta varias veces al cargar, así que la animación sigue donde iba (AB guarda cuándo empezó) */
  var AB = {}, ORO = '#F0CE6B';
  function ojo(c, s, k) {
    var t = k ? Date.now() - (AB[k] = AB[k] || Date.now()) : 1e4, an = t < 1100 ? ' class="muAb" style="animation-delay:' + (250 - t) + 'ms"' : '';
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="' + (s > 30 ? 1.3 : 1.5) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g' + an + '><path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3.1"/><circle cx="12" cy="12" r=".7" fill="' + c + '"/></g></svg>';
  }
  function cabeza(z, t, c) {
    var n = z.fin && z.vt ? Math.min(3, z.vt) : 0, p = ''; for (var i = 0; n && i < 3; i++) p += '<i' + (i < n ? ' class="on"' : '') + '></i>';
    return '<div class="muH">' + ojo(c, 38, z.key) + '<h3>Muse<small>' + t + '</small></h3>' + (n ? '<div class="muP"><span aria-hidden="true">' + p + '</span><small>' + 'lo vio igual ' + n + ' de 3' + '</small></div>' : '') + '</div>';
  }
  /* o = {z: lo de Muse, ova: {id,l} o null, a1, a2, H: récord, ts, abierta} */
  function html(o) {
    var z = o.z; if (!z || !z.j) return ''; var r = con(z, o.ova, o.a1, o.a2), nin = z.j.id === 'ninguna';
    var T = nin ? [G, 'No juega este'] : !o.ova ? [A, 'Tiene una, OVA no'] : r.ova === 'si' ? [V, 'Va con OVA'] : r.ova === 'otra' ? [A, 'Prefiere otra'] : ['#FF8A7F', 'Va en contra'];
    var ch = function (q, k) { if (!k) return ''; var c = k === 'si' ? V : k === 'otra' ? A : '#FF8A7F', d = k === 'si' ? 'M8 12.4l2.7 2.6L16 9.6' : k === 'otra' ? 'M8 12h8' : 'M9 9l6 6M15 9l-6 6'; return '<span class="muC"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>' + q + ': ' + (k === 'si' ? 'de acuerdo' : k === 'otra' ? 'otra' : 'en contra') + '</span>'; };
    var hs = (z.h || []).filter(function (n) { return !z.d || n.t !== z.d.t; }).map(function (n) { return '<p class="n">' + esc(n.t) + link(n) + '</p>'; }).join(''), fi = ch('Agente 1', r.a1) + ch('Agente 2', r.a2), so = sola(z);
    var sl = z.sl && !nin ? '<div class="muL"><svg width="34" height="34" viewBox="0 0 34 34" fill="none" stroke="#F0CE6B" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 2.5l3.1 2.4 3.9-.4 1.6 3.6 3.6 1.6-.4 3.9 2.4 3.1-2.4 3.1.4 3.9-3.6 1.6-1.6 3.6-3.9-.4-3.1 2.4-3.1-2.4-3.9.4-1.6-3.6-3.6-1.6.4-3.9L2.8 16.7l2.4-3.1-.4-3.9 3.6-1.6L10 4.5l3.9.4z"/><path d="M11.5 22v-9l5.5 6 5.5-6v9"/></svg><div><b>Con su sello</b><small>Lo pensó 3 veces sin ver a nadie y salió igual.</small></div></div>' : '';
    return '<section class="pvSec muS' + (sl ? ' muO' : '') + '" data-muse style="--mu:' + (sl ? ORO : T[0]) + ';--mt:' + T[0] + '">' + cabeza(z, T[1], sl ? ORO : T[0]) + (nin ? '' : '<p class="muJ">' + esc(z.j.kn) + '<small>Sale ' + Math.round(100 * z.j.p) + ' de 100 · costaba ' + z.j.c + '¢</small></p>') + '<p class="muT">' + esc(z.q) + '</p>' + sl +
      (z.d ? '<div class="muD"><small>El dato que trajo</small>' + esc(z.d.t) + (/[.!?]$/.test(z.d.t) ? '' : '.') + link(z.d) + '</div>' : '') + (z.x ? '<div class="muD"><small>La trampa</small>' + esc(z.x) + '</div>' : '') + (z.du ? '<div class="muD"><small>Falta por confirmar</small>' + esc(z.du.charAt(0).toUpperCase() + z.du.slice(1)) + '</div>' : '') +
      '<details class="ltQ" data-muse-mas' + (o.abierta ? ' open' : '') + '><summary class="muQ"><span class="quien">' + ojo('#A39A84', 24) + '<span>El análisis de Muse<small>Cómo lo ve ella y las noticias que encontró</small></span></span></summary><p>' + esc(z.pv) + '</p>' + (z.d && z.d.q ? '<p><b>Su dato.</b> ' + esc(z.d.q) + '</p>' : '') + (so && !sl ? '<p>' + so + (z.fin && z.vt && z.vt < 3 ? ' De tres veces que lo pensó, ' + (z.vt === 2 ? 'dos le salió igual.' : 'cada vez le salió distinto.') : '') + '</p>' : '') + (fi ? '<div class="muF">' + fi + '</div>' : '') + (hs ? '<div class="ltT"><h4>Lo demás que encontró</h4>' + hs + '</div>' : '') + '</details>' +
      '<p class="pvNota">' + hist(o.H) + ' Leído a las ' + hora(z.t) + (z.fin ? ', buscando en internet.' : '. Lo mira otra vez, buscando noticias, en la última hora antes del juego.') + '</p></section>';
  }
  var CSS = '.muS .muJ{margin:2px 0 8px;font-size:18px;line-height:1.35;color:var(--txt)}.muS .muJ small{display:block;font-size:13px;color:var(--mut);margin-top:2px}.muS .muT{margin:0 0 4px;font-size:15px;line-height:1.45;color:#D9CFB8}.muF{display:flex;flex-wrap:wrap;gap:6px 16px;margin:4px 0 12px;font-size:14px;color:var(--txt)}.muC{display:inline-flex;align-items:center;gap:5px}.muS .ltQ{margin-top:12px}.muS .ltQ p.n{font-size:14px}.muS a{color:#F0CE6B}' +
    '.muD{margin-top:10px;padding-top:10px;border-top:1px solid var(--line2);font-size:14.5px;line-height:1.42;color:var(--txt)}.muD small{display:block;font-size:13px;color:var(--mut);margin-bottom:2px}.muL{display:flex;align-items:center;gap:12px;margin:10px 0 0;padding:8px 12px;border:1px solid rgba(240,206,107,.38);border-radius:14px;background:rgba(240,206,107,.06)}.muL svg{flex:none}.muL b{display:block;font-weight:500;font-size:15.5px;color:#F0CE6B}.muL small{display:block;font-size:13px;line-height:1.4;color:#D9CFB8;margin-top:1px}html[data-ui] .pvW section.pvSec.muS[data-muse],.pvW section.pvSec.muS[data-muse]{border-color:color-mix(in srgb,var(--mu) 40%,transparent)!important;overflow:hidden}.muH{display:flex;align-items:center;gap:13px;margin:-18px -18px 15px;padding:15px 18px 14px;border-bottom:1px solid color-mix(in srgb,var(--mu) 25%,transparent);background:radial-gradient(120% 160% at 0 0,color-mix(in srgb,var(--mu) 26%,transparent),transparent 62%)}.muH>svg{flex:none}.pvW .muH h3{flex:1;display:block!important;margin:0!important;font-size:21px!important;line-height:1.15!important;font-weight:500!important;letter-spacing:0!important;text-transform:none!important;color:var(--txt)!important}.pvW .muH h3 small{display:block!important;margin-left:0!important;font-size:14.5px;font-weight:400;color:var(--mt);margin-top:3px}.muP{text-align:right;flex:none}.muP span{display:flex;gap:6px;justify-content:flex-end}.muP i{width:7px;height:7px;border-radius:9px;border:1px solid #6B6250;box-sizing:border-box}.muP i.on{border:0;background:var(--mu);box-shadow:0 0 8px var(--mu)}.muP small{display:block;font-size:12px;color:var(--mut);margin-top:6px}.muAb{transform-origin:12px 12px;animation:muAbre .7s cubic-bezier(.2,.8,.2,1) both}@keyframes muAbre{from{transform:scaleY(.06)}}@media (prefers-reduced-motion:reduce){.muAb{animation:none}}.quien{display:flex;align-items:center;gap:12px}.quien>svg{flex:none}.quien small{display:block;font-size:13px;line-height:1.35;font-weight:400;color:var(--mut);margin-top:2px}.muS .muQ{padding:9px 0}';
  var API = { rel: rel, con: con, sola: sola, leer: leer, record: record, hist: hist, html: html, CSS: CSS };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.OVAMuse = API;
})(typeof window !== 'undefined' ? window : globalThis);
