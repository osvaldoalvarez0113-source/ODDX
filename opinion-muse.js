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
    var L = X(); if (misma(m, o) || L.ladoJ(m.id) && L.ladoJ(m.id) === L.ladoJ(o.id)) return 'si'; return L.choca(m.id, o.id) ? 'no' : 'otra';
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
    return 'Ha acertado ' + H.si + ' de ' + H.n + '; se esperaban ' + Math.round(H.esp) + '.' + (H.dis && H.dis.n ? ' Cuando no fue con OVA, acertó ' + H.dis.muse + ' y OVA ' + H.dis.ova + ' de ' + H.dis.n + '.' : '') + (H.n < 100 ? ' Son pocas todavía.' : '');
  }
  /* o = {z: lo de Muse, ova: {id,l} o null, a1, a2, H: récord, ts, abierta} */
  function html(o) {
    var z = o.z; if (!z || !z.j) return ''; var r = con(z, o.ova, o.a1, o.a2), nin = z.j.id === 'ninguna';
    var T = nin ? [G, 'Muse no juega este'] : !o.ova ? [A, 'Muse sí tiene una'] : r.ova === 'si' ? [V, 'Muse va con OVA'] : r.ova === 'otra' ? [A, 'Muse prefiere otra'] : ['#FF8A7F', 'Muse va en contra'];
    var ch = function (q, k) { if (!k) return ''; var c = k === 'si' ? V : k === 'otra' ? A : '#FF8A7F', d = k === 'si' ? 'M8 12.4l2.7 2.6L16 9.6' : k === 'otra' ? 'M8 12h8' : 'M9 9l6 6M15 9l-6 6'; return '<span class="muC"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>' + q + ': ' + (k === 'si' ? 'de acuerdo' : k === 'otra' ? 'otra' : 'en contra') + '</span>'; };
    var hs = (z.h || []).map(function (n) { return '<p class="n">' + esc(n.t) + (/^https:\/\/[^\s"<>]+$/.test(n.u || '') ? ' <a href="' + esc(n.u) + '" target="_blank" rel="noopener">' + esc(n.f || 'Ver') + '</a>' : '') + '</p>'; }).join('');
    return '<section class="pvSec muS" data-muse><h3 class="agT" style="color:' + T[0] + '">' + T[1] + '</h3>' + (nin ? '' : '<p class="muJ">' + esc(z.j.kn) + '<small>Sale ' + Math.round(100 * z.j.p) + ' de 100 · costaba ' + z.j.c + '¢</small></p>') + '<p class="muT">' + esc(z.q) + '</p>' +
      '<div class="muF">' + ch('OVA', r.ova) + ch('Agente 1', r.a1) + ch('Agente 2', r.a2) + '</div>' +
      '<details class="ltQ" data-muse-mas' + (o.abierta ? ' open' : '') + '><summary>Cómo lo ve ella</summary><p>' + esc(z.pv) + '</p>' + (z.ap && r.ova !== 'si' ? '<p><b>Por qué se aparta.</b> ' + esc(z.ap) + '</p>' : '') + (z.x ? '<p><b>Cómo se pierde.</b> ' + esc(z.x) + '</p>' : '') + (hs ? '<div class="ltT"><h4>Lo que encontró</h4>' + hs + '</div>' : '') + '</details>' +
      '<p class="pvNota">' + hist(o.H) + ' Leído a las ' + hora(z.t) + (z.fin ? ', buscando en internet.' : '. Lo mira otra vez, buscando noticias, en la última hora antes del juego.') + '</p></section>';
  }
  var CSS = '.muS .muJ{margin:2px 0 8px;font-size:18px;line-height:1.35;color:var(--txt)}.muS .muJ small{display:block;font-size:13px;color:var(--mut);margin-top:2px}.muS .muT{margin:0;font-size:15px;line-height:1.45;color:#D9CFB8}.muF{display:flex;flex-wrap:wrap;gap:6px 16px;margin:12px 0 6px;font-size:14px;color:var(--txt)}.muC{display:inline-flex;align-items:center;gap:5px}.muS .ltQ p.n{font-size:14px}.muS .ltQ a{color:#F0CE6B}';
  var API = { rel: rel, con: con, leer: leer, record: record, hist: hist, html: html, CSS: CSS };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.OVAMuse = API;
})(typeof window !== 'undefined' ? window : globalThis);
