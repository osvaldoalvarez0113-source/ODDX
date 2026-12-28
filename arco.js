/* arco.js · la cabecera y las pestañas del partido, familia de la portada (pedido de Osvaldo, 28-dic-2026), solo en Noche color.
   20 bolitas = 100%: cada equipo enciende las suyas (en fútbol las del medio son el empate). Lee lo que ya pintó partido.js en .pvHead y la tarjeta;
   no calcula ningún %. Lo de antes (.br, .ps) se queda escondido en su sitio porque lo leen lectura.js y ventana.js. */
(function (root) {
  'use strict';
  /* reparte n bolitas según los % (el resto mayor manda), sin dejar en cero a nadie que pase de 1% */
  function reparte(ps, n) {
    var t = ps.reduce(function (a, b) { return a + b; }, 0) || 1, x = ps.map(function (p) { return p / t * n; }), o = x.map(Math.floor), f = n - o.reduce(function (a, b) { return a + b; }, 0);
    x.map(function (v, i) { return [v - o[i], i]; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, f).forEach(function (q) { o[q[1]]++; });
    ps.forEach(function (p, i) { if (p >= 1 && !o[i]) { var m = o.indexOf(Math.max.apply(null, o)); o[m]--; o[i] = 1; } }); return o;
  }
  /* cl = clase de cada tramo; el fav brilla */
  function arco(ps, cl, n) {
    n = n || 20; var q = reparte(ps, n), o = '', i = 0; q.forEach(function (c, k) { for (var j = 0; j < c; j++, i++) { var a = (-200 + 220 * i / (n - 1)) * Math.PI / 180, X = (204 + 146 * Math.cos(a)).toFixed(1), Y = (160 + 146 * Math.sin(a)).toFixed(1); o += '<g class="' + cl[k] + '" style="--j:' + i + '"><circle class="h" cx="' + X + '" cy="' + Y + '" r="21"/><circle cx="' + X + '" cy="' + Y + '" r="8.6"/><circle class="l" cx="' + (X - 2.6).toFixed(1) + '" cy="' + (Y - 3).toFixed(1) + '" r="2.8"/></g>'; } });
    return '<svg viewBox="0 0 408 222" aria-hidden="true"><defs><radialGradient id="vhF"><stop offset=".3" stop-color="var(--dep)" stop-opacity=".5"/><stop offset="1" stop-color="var(--dep)" stop-opacity="0"/></radialGradient></defs>' + o + '</svg>';
  }
  var API = { reparte: reparte, arco: arco }; if (typeof module !== 'undefined' && module.exports) module.exports = API;
  var doc = root.document; if (!doc) return; root.OVAArco = API;
  var html = doc.documentElement, K = 'html[data-ui="noche"][data-col] ', V = K + '.game.open ';
  function ico(p) { return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>') + '")'; }
  var F = 'fill="#000" stroke="none"', T = 'fill="#000" fill-opacity=".22"', IC = {
    dec: '<path d="M3.5 17a8.5 8.5 0 1 1 17 0M12 17l4-6.2M6.5 13.2l-1-.5M8.8 10.3l-.6-1M12 9V7.8"/><circle ' + F + ' cx="12" cy="17" r="1.8"/>',
    jgs: '<path ' + T + ' d="M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5V10a2 2 0 0 0 0 4v2.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5V14a2 2 0 0 0 0-4z"/><path d="M14.5 6.5v1.6M14.5 11.2v1.6M14.5 15.9v1.6M7.5 10.5H11M7.5 13.5H11"/>',
    nums: '<path d="M4 4v16M20 4v16M4 8h16M4 16h16"/><circle ' + F + ' cx="8" cy="8" r="2.2"/><circle ' + F + ' cx="13" cy="8" r="2.2"/><circle ' + F + ' cx="16" cy="16" r="2.2"/>',
    eq: '<path ' + T + ' d="M3 5.5l5-1.7 5 1.7v5.2c0 3.3-2.2 5.5-5 6.6-2.8-1.1-5-3.3-5-6.6z"/><path d="M15.3 7l5.7 1.7v4.8c0 3.2-2.1 5.4-4.8 6.5-1.5-.6-2.8-1.5-3.6-2.7"/>',
    jug: '<path ' + T + ' d="M8.2 3.5c.5 2.3 7.1 2.3 7.6 0l2 .7c0 2.9.9 4.7 2.7 5.6V20.5h-17V9.8c1.8-.9 2.7-2.7 2.7-5.6z"/><path d="M10.6 11.8l2-1v5.7"/>',
    viv: '<circle ' + F + ' cx="12" cy="12" r="2.3"/><path d="M7.8 16.2a6 6 0 0 1 0-8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 19a10 10 0 0 1 0-14M19 5a10 10 0 0 1 0 14"/>', otro: '<circle cx="12" cy="12" r="7.5"/>' };
  var st = doc.createElement('style');
  st.textContent = [
    '.vhB{display:none}',
    K + '.pvHead.vh{position:relative;display:block;padding:0}' + K + '.pvHead.vh>.br,' + K + '.pvHead.vh>.ps{display:none!important}' + K + '.game.open.vhT .pvHead.vh>.cu{display:none!important}',
    K + '.pvHead.vh>.vhB{display:block}' + K + '.vhA{position:relative;max-width:408px;margin:0 auto}',
    K + '.vhA::before{content:"";position:absolute;left:8%;right:8%;top:4%;bottom:-24%;background:radial-gradient(closest-side,color-mix(in srgb,var(--dep) 17%,transparent),transparent);pointer-events:none}',
    K + '.vhA svg{position:relative;display:block;width:100%;overflow:visible}' + K + '.vhA svg circle{fill:none}' + K + '.vhA .f>circle:nth-child(2){fill:var(--dep)}' + K + '.vhA .f>.h{fill:url(#vhF)}' + K + '.vhA .f>.l{fill:#fff;opacity:.36}',
    K + '.vhA .n>circle:nth-child(2){fill:color-mix(in srgb,var(--otro) 32%,#0A0908);stroke:var(--otro);stroke-opacity:.75;stroke-width:1.3}' + K + '.vhA .e>circle:nth-child(2){fill:#0A0908;stroke:#7a705c;stroke-width:1.4}',
    K + '.vhA g{animation:vhP .4s ease-out backwards;animation-delay:calc(.12s + var(--j)*.028s);transform-box:fill-box;transform-origin:center}@keyframes vhP{from{opacity:0;transform:scale(.2)}}' + K + '.vhA.ya g{animation:none}',
    K + '.vhC{position:absolute;left:0;right:0;top:43%;text-align:center}' + K + '.vhC b{display:block;font-size:92px;font-weight:200!important;letter-spacing:-.055em;line-height:.86;color:var(--txt);font-variant-numeric:tabular-nums}' + K + '.vhC b i{font-style:normal;font-size:.36em;letter-spacing:0;vertical-align:1.22em;color:var(--mut);margin-left:.08em}' + K + '.vhC span{display:block;margin-top:13px;font-size:16px;color:var(--mut)}',
    K + '.vhE{display:grid;grid-template-columns:1fr auto 1fr;align-items:start;gap:6px;margin:4px 0 0;text-align:center}' + K + '.vhE>div{min-width:0;display:flex;flex-direction:column;align-items:center}' + K + '.vhE img,' + K + '.vhE .lg svg{width:64px;height:64px;object-fit:contain;margin-bottom:8px;filter:drop-shadow(0 0 1.5px rgba(255,255,255,.35))}',
    K + '.vhE .nm{font-size:19px;font-weight:400;line-height:1.15;color:var(--txt)}' + K + '.vhE .pc{font-size:25px;font-weight:250;letter-spacing:-.03em;line-height:1.25;color:var(--mut)}' + K + '.vhE .fa .pc{color:var(--dep)}' + K + '.vhE .em{padding-top:3px;font-size:14px;color:var(--mut)}' + K + '.vhE .em b{display:block;font-size:22px;font-weight:250!important;letter-spacing:-.03em}',
    K + '.vhE .rc{font-size:13.5px;color:var(--mut);line-height:1.35}' + K + '.vhE .fm{display:flex;gap:5px;margin-top:8px}' + K + '.vhE .fm u{width:8px;height:8px;border-radius:50%;box-sizing:border-box;border:1px solid #6b5f49;text-decoration:none}' + K + '.vhE .fm .v{border-color:#6FD39A;background:#6FD39A;box-shadow:0 0 6px rgba(111,211,154,.5)}' + K + '.vhE .fm .e{border-color:#8f8469;background:#5a513d}',
    K + '.pvHead.vh>.fu{margin:15px 0 0!important;font-size:13px!important;line-height:1.4}' + K + '.pvHead.vh>.an{position:relative;z-index:1;margin:14px 0 -8px!important}',
    /* la hora o el marcador en vivo sigue siendo el de la tarjeta: solo se sube adentro del arco */
    K + '.game.open.vhT>.head{display:block!important;height:0!important;min-height:0!important;padding:0!important;border:0!important;overflow:visible!important;z-index:3}' + K + '.game.open.vhT>.head>*{display:none!important}' + K + '.game.open.vhT>.head>.hora{display:block!important;position:absolute;left:0;right:0;top:54px;text-align:center;font:400 16px/1.2 Archivo,sans-serif!important;color:var(--mut)!important;pointer-events:none;background:none!important;border:0!important;padding:0!important;box-shadow:none!important;border-radius:0!important}',
    K + '.game.open.vhT>.head:has(.mv)>.hora{top:48px;color:var(--txt)!important}' + K + '.game.open.vhT>.head:has(.mv)~.body .vhC{top:58%}' + K + '.game.open.vhT>.head:has(.mv)~.body .vhC b{font-size:48px;font-weight:250!important}' + K + '.game.open.vhT>.head:has(.mv)~.body .vhC span{margin-top:8px}',
    /* MLB: su tarjeta (.mcN) trae la hora, el marcador, las bases y los outs en .c */
    K + '.game.open.vhT>.head>.mcN{display:block!important;position:static}' + K + '.game.open.vhT>.head>.mcN>.e,' + K + '.game.open.vhT>.head>.mcN>.pi{display:none!important}' + K + '.game.open.vhT>.head>.mcN>.c{position:absolute;left:0;right:0;top:54px;text-align:center;pointer-events:none}' + K + '.game.open.vhT>.head:has(.mv)>.mcN>.c{top:46px}' + K + '.game.open.vhT>.head>.mcN .hr{font-size:16px;color:var(--mut)}' + K + '.game.open.vhT>.head:has(.bo)~.body .vhC{top:66%}',
    /* tenis: la línea con el torneo, la ronda y la superficie se queda, debajo de los nombres */
    'html[data-app="tenis"][data-ui="noche"][data-col] .game.open.vhT .pvHead.vh{display:flex;flex-direction:column;padding-top:16px}html[data-app="tenis"][data-ui="noche"][data-col] .game.open.vhT .pvHead.vh>.cu{display:block!important;order:2;margin:14px 0 0!important;text-align:center;font-size:14px;color:var(--mut)}html[data-app="tenis"][data-ui="noche"][data-col] .pvHead.vh>.fu{order:3;margin-top:4px!important;text-align:center}html[data-app="tenis"][data-ui="noche"][data-col] .game.open.vhT>.head>.hora:not(:has(small)){display:none!important}html[data-app="tenis"][data-ui="noche"][data-col] .game.open.vhT>.head>.hora:has(small){top:62px;color:var(--txt)!important}html[data-app="tenis"][data-ui="noche"][data-col] .game.open.vhT>.head:has(.hora small)~.body .vhC{top:49%}html[data-app="tenis"][data-ui="noche"][data-col] .pvHead.vh>.an{order:2;text-align:center;margin:4px 0 0!important}html[data-app="tenis"][data-ui="noche"][data-col] .game.open.vhT>.head>.hora small{font-size:13px!important}',
    'html[data-app="mlb"][data-ui="noche"][data-col] .game.open.vhT .pvHead.vh{padding-top:14px}html[data-app="mlb"][data-ui="noche"][data-col] .game.open.vhT>.head>.mcN{transform:translateY(14px)}',
    /* pestañas: icono fino arriba; la escogida se enciende como el día de hoy */
    V + '.body .tabs.pvTabs{display:flex!important;gap:2px!important;margin:18px 0 14px!important;padding:5px!important;border-radius:22px!important;background:#13110D!important;border:1px solid var(--line2)!important;overflow:visible!important}',
    V + '.body .tabs.pvTabs .tb{position:relative;flex:1 1 0!important;min-width:0;min-height:60px!important;display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:0 1px!important;border-radius:17px!important;font-size:12.5px!important;font-weight:400!important;color:var(--mut)!important;background:none!important;box-shadow:none!important;transition:color .2s}',
    V + '.pvTabs .tb::before{content:"";width:24px;height:24px;background:currentColor;-webkit-mask:var(--ic) center/contain no-repeat;mask:var(--ic) center/contain no-repeat}',
    V + '.body .tabs.pvTabs .tb.on{color:var(--txt)!important;font-weight:500!important;background:radial-gradient(circle at 38% 20%,color-mix(in srgb,var(--dep) 62%,transparent),color-mix(in srgb,var(--dep) 22%,transparent) 82%)!important;box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--dep) 88%,transparent),0 0 18px color-mix(in srgb,var(--dep) 22%,transparent)!important}',
    Object.keys(IC).map(function (k) { return V + '.pvTabs .tb[data-ic="' + k + '"]{--ic:' + ico(IC[k]) + '}'; }).join(''),
    '@media(max-width:380px){' + V + '.body .tabs.pvTabs .tb{font-size:11.5px!important}' + K + '.vhC b{font-size:76px}' + K + '.game.open.vhT>.head>.hora{top:44px}}',
    '@media(prefers-reduced-motion:reduce){.vhA g{animation:none!important}}'
  ].join('\n').replace(/(\.\d)00(?=px)/g, '$1');
  doc.head.appendChild(st);
  function mk(t, c, x) { var e = doc.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function tx(e) { return e ? String(e.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
  function pestanas(b) { [].forEach.call(b.querySelectorAll('.pvTabs .tb:not([data-ic])'), function (t) { var s = tx(t).toLowerCase(); t.setAttribute('data-ic', /decidir/.test(s) ? 'dec' : /jugadas/.test(s) ? 'jgs' : /n[uú]meros/.test(s) ? 'nums' : /equipos|jugador(es)?$/.test(s) ? (/jugador/.test(s) ? 'jug' : 'eq') : /vivo/.test(s) ? 'viv' : 'otro'); }); }
  function cabeza(g) {
    var b = g.querySelector('.body'), h = b && b.querySelector('.pvHead'), hd = g.querySelector('.head'); if (!b) return; pestanas(b); if (!h) { g.classList.remove('vhT'); return; }
    var ps = [].map.call(h.querySelectorAll('.ps>div'), function (d) { return { p: parseInt(tx(d.querySelector('b')), 10), n: tx(d.querySelector('span')) }; }); if (ps.length < 2 || ps.some(function (x) { return isNaN(x.p); })) return;
    var eq = hd ? [].slice.call(hd.querySelectorAll('.crestpair>.eq')) : [], mlb = !eq.length && !!hd && !!hd.querySelector('.mcN'); if (mlb) eq = [].slice.call(hd.querySelectorAll('.mcN>.e'));
    var con = eq.length === 2, rcs = con ? eq.map(function (q) { return tx(q.querySelector(mlb ? 'small' : '.rc')); }) : [], firma = JSON.stringify(ps) + con + rcs.join();
    g.classList.toggle('vhT', con); if (h._vh === firma) return;
    var fi = b.getAttribute('data-pv-fav') === 'i' ? 0 : ps.length - 1, f = ps[fi], viejo = h.querySelector('.vhB'), w = mk('div', 'vhB'), a = mk('div', 'vhA' + (g._vh ? ' ya' : ''));
    a.innerHTML = arco(ps.map(function (x) { return x.p; }), ps.map(function (x, i) { return i === fi ? 'f' : ps.length === 3 && i === 1 ? 'e' : 'n'; }));
    var c = mk('div', 'vhC'), n = mk('b', '', String(f.p)); n.appendChild(mk('i', '', '%')); c.appendChild(n); c.appendChild(mk('span', '', 'gana ' + f.n)); a.appendChild(c); w.appendChild(a);
    var e = mk('div', 'vhE'), lado = function (x, i, k) {
      var d = mk('div', i === fi ? 'fa' : ''), im = con && eq[k].querySelector('img'), z;
      if (im && im.style.display !== 'none' && im.getAttribute('src')) { z = doc.createElement('img'); z.alt = ''; z.onerror = function () { z.remove(); }; z.src = im.src; d.appendChild(z); }
      d.appendChild(mk('div', 'nm', x.n)); d.appendChild(mk('div', 'pc', x.p + '%')); if (con) { var r = rcs[k], t = tx(eq[k].querySelector('.tag')), fm = eq[k].querySelector('.fm'); t = t.toLowerCase(); if (r || t) d.appendChild(mk('div', 'rc', r && t ? r + ', ' + t : r || (t.charAt(0) === '#' ? 'n.º ' + t.slice(1) + ' del mundo' : t))); if (fm) d.appendChild(fm.cloneNode(true)); } return d; };
    e.appendChild(lado(ps[0], 0, 0)); if (ps.length === 3) { var m = mk('div', 'em', 'Empate'); m.appendChild(mk('b', '', ps[1].p + '%')); e.appendChild(m); } else e.appendChild(mk('span')); e.appendChild(lado(ps[ps.length - 1], ps.length - 1, 1)); w.appendChild(e);
    if (viejo) h.replaceChild(w, viejo); else h.insertBefore(w, h.firstChild);
    h.classList.add('vh'); h._vh = firma; g._vh = 1;
  }
  function mira() { if (!html.hasAttribute('data-col')) return; [].forEach.call(doc.querySelectorAll('.game'), function (g) { if (g.classList.contains('open')) cabeza(g); else { g._vh = 0; if (g.classList.contains('vhT')) g.classList.remove('vhT'); } }); }
  function arranca() { new MutationObserver(mira).observe(doc.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }); mira(); }
  if (doc.body) arranca(); else doc.addEventListener('DOMContentLoaded', arranca);
})(typeof window !== 'undefined' ? window : this);
