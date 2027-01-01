/* tira.js · la parte de arriba de Juegos en una sola pieza (pedido de Osvaldo, 28-dic-2026), solo en Noche color.
   El día en grande, la semana en círculos con una bolita encendida por juego (como los aciertos de la portada) y las bajas.
   No decide nada: los botones siguen siendo los .diaBtn de cada app (data-n = juegos, data-h = hora del primero) y aquí solo se visten. */
(function (root) {
  'use strict';
  var DL = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'], DC = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'], ME = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  /* 20261228, 28.12.2026 o 2026-12-28 → fecha; lo demás (Todos, ATP…) → null */
  function fecha(t) { var m; t = String(t || ''); if ((m = t.match(/^(\d{4})-?(\d{2})-?(\d{2})$/))) return new Date(+m[1], m[2] - 1, +m[3]); if ((m = t.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/))) return new Date(+m[3], m[2] - 1, +m[1]); return null; }
  function dif(d, h) { h = h || new Date(); return Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(h.getFullYear(), h.getMonth(), h.getDate())) / 864e5); }
  function corto(d, h) { var n = dif(d, h); return n === 0 ? 'Hoy' : n === 1 ? 'Mañana' : n === -1 ? 'Ayer' : DC[d.getDay()]; }
  function palabra(dep, n) { return n + ' ' + (dep === 'fut' || dep === 'tenis' ? 'partido' : 'juego') + (n === 1 ? '' : 's'); }
  function hora(ts) { var d = new Date(+ts), h = d.getHours(), m = d.getMinutes(); return (h % 12 || 12) + ':' + (m < 10 ? '0' : '') + m + (h < 12 ? ' a.m.' : ' p.m.'); }
  function sub(dep, n, ts, ahora) { if (n == null || isNaN(n)) return ''; if (!n) return 'Sin ' + (dep === 'fut' || dep === 'tenis' ? 'partidos' : 'juegos'); var t = +ts; return palabra(dep, n) + (t ? (n === 1 ? ', a la' : ', desde la') + (new Date(t).getHours() % 12 === 1 ? ' ' : 's ') + hora(t) : ''); }
  /* la hora de «actualizado 3:54 a.m.»; '' si el aviso no es el de siempre y hay que enseñarlo entero */
  function alDia(t) { t = String(t || '').trim(); if (!/^✓/.test(t)) return ''; var m = t.match(/(\d{1,2}):(\d{2})\s*([ap])?\.?\s*(?:m\.?)?\s*\.?$/i); if (!m) return ''; var h = +m[1], p = (m[3] || '').toLowerCase(); return (h % 12 || 12) + ':' + m[2] + ((p ? p === 'a' : h < 12) ? ' a.m.' : ' p.m.'); }
  /* bolitas alrededor del número, empezando arriba; más de 18 no caben y se dibuja el aro entero */
  function aro(n) { var o = '', R = 25, i, a; if (n > 18) return '<circle class="ll" cx="30" cy="30" r="' + R + '"/>'; for (i = 0; i < n; i++) { a = (-90 + (i - (n - 1) / 2) * Math.min(22, 330 / Math.max(1, n))) * Math.PI / 180; o += '<circle style="--j:' + i + '" cx="' + (30 + R * Math.cos(a)).toFixed(1) + '" cy="' + (30 + R * Math.sin(a)).toFixed(1) + '" r="2.7"/>'; } return o; }
  var API = { fecha: fecha, corto: corto, sub: sub, alDia: alDia, aro: aro, hora: hora };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  var doc = root.document; if (!doc) return; root.OVATira = API;
  var html = doc.documentElement, dep = html.getAttribute('data-app') || '', cab, ultimo = null, detalle = false, H = 'html[data-ui="noche"][data-col]';
  var st = doc.createElement('style');
  st.textContent = [
    '.agC{display:none}.agX{display:none}',
    /* en los otros diseños las bolitas no tienen color y salían como una mancha negra (1-ene-2027) */ 'html:not([data-ui="noche"][data-col]) .agD svg{display:none}html:not([data-ui="noche"][data-col]) .agD b{margin:0 5px}',
    H + '{--ag:#F0CE6B}' + H + '[data-app="fut"]{--ag:#3DD68C}' + H + '[data-app="nba"]{--ag:#FF8A3D}' + H + '[data-app="nhl"]{--ag:#7FB7FF}' + H + '[data-app="nfl"]{--ag:#C98A5A}' + H + '[data-app="tenis"]{--ag:#D7F04A}',
    H + ' .agC{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;margin:16px 4px 0}',
    H + ' .agC h2{all:unset;display:block;font-size:31px;font-weight:300!important;letter-spacing:-.025em;line-height:1.1;color:var(--txt)}' + H + ' .agC p{margin:4px 0 0;font-size:15px;line-height:1.35;color:var(--mut)}',
    H + ' .agC button{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;gap:7px;min-height:44px;margin-bottom:-11px;font-size:13px;font-weight:400;color:var(--mut)!important;background:none!important;border:0!important;box-shadow:none!important;padding:0!important;width:auto!important;white-space:nowrap;-webkit-tap-highlight-color:transparent}' + H + ' .agC button::before{content:"";width:7px;height:7px;border-radius:50%;background:#6FD39A;box-shadow:0 0 8px #6FD39A}' + H + ' .agC button[hidden]{display:none}',
    H + ' .agOc{display:none!important}',
    H + ' .diaSelector.agS{gap:2px!important;margin:12px -12px 0!important;padding:4px 10px 6px!important;scroll-padding:0 60px;-webkit-mask:linear-gradient(90deg,#0000,#000 14px,#000 calc(100% - 30px),#0000);mask:linear-gradient(90deg,#0000,#000 14px,#000 calc(100% - 30px),#0000)}',
    H + ' .diaBtn.agD,' + H + ' .diaBtn.agD.on{position:relative;display:flex!important;flex-direction:column;align-items:center;gap:3px;width:68px;min-width:68px;padding:2px 0 4px!important;margin:0!important;border:0!important;border-radius:16px!important;background:none!important;box-shadow:none!important;color:var(--mut)!important;font-weight:400!important;text-transform:none!important;letter-spacing:0!important}',
    H + ' .agD i{font-style:normal;font-size:13px;line-height:18px}' + H + ' .agD small{font-size:12px;line-height:16px;color:var(--mut);white-space:nowrap}',
    H + ' .agD span{position:relative;width:60px;height:60px;display:grid;place-items:center}' + H + ' .agD b{position:relative;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-size:20px;font-weight:300!important;letter-spacing:-.02em;color:var(--txt);background:#16140F;box-shadow:inset 0 0 0 1px var(--line2);transition:background .25s,box-shadow .25s}',
    H + ' .agD svg{position:absolute;inset:0;width:60px;height:60px;overflow:visible}' + H + ' .agD svg circle{fill:color-mix(in srgb,var(--ag) 46%,#0A0908)}' + H + ' .agD svg .ll{fill:none;stroke:color-mix(in srgb,var(--ag) 46%,#0A0908);stroke-width:4}',
    H + ' .agD.on i,' + H + ' .agD.on small{color:var(--txt)}' + H + ' .agD.on b{font-weight:400!important;background:radial-gradient(circle at 35% 28%,color-mix(in srgb,var(--ag) 78%,transparent),color-mix(in srgb,var(--ag) 28%,transparent) 76%);box-shadow:inset 0 0 0 1.5px var(--ag),0 0 20px color-mix(in srgb,var(--ag) 34%,transparent)}',
    H + ' .agD.on svg circle{fill:var(--ag);filter:drop-shadow(0 0 4px var(--ag))}' + H + ' .agD.on svg .ll{fill:none;stroke:var(--ag)}' + H + ' .agD.agN svg circle{animation:agP .34s cubic-bezier(.2,.9,.3,1.3) backwards;animation-delay:calc(var(--j,0)*34ms);transform-box:fill-box;transform-origin:center}@keyframes agP{from{opacity:0;transform:scale(0)}}',
    H + ' .agD:active b{transform:scale(.93)}' + H + ' .diaBtn.agD:focus-visible{outline:2px solid var(--ag)!important;outline-offset:-2px}',
    H + ' .agS .tourBtn{align-self:center;margin-left:4px!important}',
    /* las bajas, como los círculos de la portada */
    H + ' .bjB{margin:14px 0 6px!important;padding:12px 14px 12px 12px!important;border-radius:20px!important;background:radial-gradient(150px 90px at 6% 50%,rgba(255,138,128,.17),transparent 78%),#13110D!important;border:1px solid color-mix(in srgb,#FF8A80 26%,#1d1912)!important}',
    H + ' .bjB>svg{display:none}' + H + ' .bjB::before{content:attr(data-ag);flex:none;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-size:20px;font-weight:300;color:#FFE4E0;background:radial-gradient(circle at 35% 30%,rgba(255,138,128,.5),rgba(255,138,128,.14) 72%);box-shadow:inset 0 0 0 1.5px rgba(255,138,128,.66)}' + H + ' .bjB:not([data-ag])::before,' + H + ' .bjB[data-ag=""]::before{content:"+"}',
    H + ' .bjB em{color:#FF9F96!important}',
    /* con un solo día escogido, el «HOY» de la lista repetía el título */
    /* en tenis esa línea es el torneo y la cancha: se queda */ H + '[data-ag-uno]:not([data-app="tenis"]) #juegos>.diaHead:first-child{display:none!important}' + H + '[data-ag-uno] #juegos{padding-top:8px}',
    '@media(prefers-reduced-motion:reduce){.agD svg circle{animation:none!important}}'
  ].join('\n');
  doc.head.appendChild(st);
  function mk(t, x) { var e = doc.createElement(t); if (x != null) e.textContent = x; return e; }
  function viste(s) {
    var bs = [].slice.call(s.querySelectorAll('.diaBtn')), on = null, tour = null;
    s.classList.add('agS');
    bs.forEach(function (b) {
      if (b.classList.contains('tourBtn')) return;
      var k = b.getAttribute('data-v') || b.getAttribute('data-fecha') || b.getAttribute('data-d') || '', d = fecha(k), n = b.getAttribute('data-n'), et = b.textContent;
      if (b.classList.contains('on')) on = { k: k, d: d, n: n === null ? NaN : +n, h: b.getAttribute('data-h') };
      if (b.classList.contains('agD')) return;
      b.classList.add('agD'); n = n === null ? NaN : +n;
      b.setAttribute('aria-label', et + (isNaN(n) ? '' : ', ' + palabra(dep, n))); if (b.classList.contains('on')) b.setAttribute('aria-current', 'date');
      b.innerHTML = '<i>' + (d ? corto(d) : k === 'otra' ? 'Otra' : 'Todos') + '</i><span><svg viewBox="0 0 60 60" aria-hidden="true">' + (d && !isNaN(n) ? aro(n) : '') + '</svg><b>' + (d ? d.getDate() : isNaN(n) ? '…' : n) + '</b></span><small>' + (isNaN(n) ? '' : d ? palabra(dep, n) : 'juntos') + '</small>';
      if (b.classList.contains('on') && ultimo !== k) b.classList.add('agN');
    });
    if (!cab) { cab = mk('div'); cab.className = 'agC'; var l = mk('div'); l.appendChild(mk('h2')); l.appendChild(mk('p')); cab.appendChild(l); var z = mk('button'); z.type = 'button'; z.hidden = true; z.addEventListener('click', function () { var e = doc.getElementById('estado'); if (e) { detalle = !detalle; e.classList.toggle('agOc', !detalle); } }); cab.appendChild(z); }
    if (s.id !== 'diaSel2' && cab.nextElementSibling !== s) s.parentNode.insertBefore(cab, s);
    if (on) {
      cab.hidden = false; var t = on.d ? DL[on.d.getDay()] + ' ' + on.d.getDate() : 'Todos los días';
      cab.querySelector('h2').textContent = t; cab.querySelector('p').textContent = on.d ? sub(dep, on.n, on.h) : isNaN(on.n) ? '' : palabra(dep, on.n);
      if (on.d) html.setAttribute('data-ag-uno', '1'); else html.removeAttribute('data-ag-uno');
      if (ultimo !== on.k) { var q = s.querySelector('.agD.on'), p = ultimo !== null; if (q && s.id !== 'diaSel2') { var x = q.offsetLeft - s.clientWidth / 2 + q.offsetWidth / 2; try { s.scrollTo({ left: Math.max(0, x), behavior: p ? 'smooth' : 'auto' }); } catch (e) { s.scrollLeft = x; } } ultimo = on.k; }
    } else { cab.querySelector('h2').textContent = DL[new Date().getDay()] + ' ' + new Date().getDate(); cab.querySelector('p').textContent = 'Sin ' + (dep === 'fut' || dep === 'tenis' ? 'partidos' : 'juegos') + ' en la lista'; html.removeAttribute('data-ag-uno'); }
  }
  function estado() {
    var e = doc.getElementById('estado'); if (!e || !cab) return; var h = e.classList.contains('ok') ? alDia(e.textContent) : '', z = cab.querySelector('button');
    var oc = !!h && !detalle; if (e.classList.contains('agOc') !== oc) e.classList.toggle('agOc', oc);
    if (e._ag === e.textContent) return; e._ag = e.textContent; z.hidden = !h; z.textContent = h ? 'al día ' + h : ''; z.setAttribute('aria-label', h ? 'Actualizado a las ' + h + '. Toca para ver el detalle' : '');
  }
  function bajas() { var b = doc.querySelector('.bjB'); if (!b) return; var m = (b.textContent || '').match(/^\s*(\d+)/), v = m ? m[1] : ''; if (b.getAttribute('data-ag') !== v) b.setAttribute('data-ag', v); }
  /* MLB no tiene botones de día: se arma la semana encima de su calendario, que sigue estando en «Otra» */
  function mlb() {
    var f = doc.getElementById('fecha'), c = doc.getElementById('cargar'); if (!f || !c || doc.getElementById('agSel')) return; var fila = f.parentNode; if (!fila || !fila.parentNode) return;
    var s = mk('div'); s.className = 'diaSelector'; s.id = 'agSel'; s.style.cssText = 'display:flex;overflow-x:auto;scrollbar-width:none'; fila.parentNode.insertBefore(s, fila);
    var iso = function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }, pinta = function () {
      var h = new Date(), l = [], i, v = f.value; for (i = -1; i < 7; i++) l.push(iso(new Date(h.getFullYear(), h.getMonth(), h.getDate() + i))); if (v && l.indexOf(v) < 0) { l.push(v); l.sort(); }
      s.innerHTML = l.map(function (k) { return '<button type="button" class="diaBtn' + (k === v ? ' on' : '') + '" data-v="' + k + '">' + k + '</button>'; }).join('') + '<button type="button" class="diaBtn" data-v="otra">Otra fecha</button>'; viste(s);
    };
    fila.classList.add('agOc');
    s.addEventListener('click', function (e) { var b = e.target.closest('.diaBtn'); if (!b) return; if (b.getAttribute('data-v') === 'otra') { fila.classList.toggle('agOc'); return; } f.value = b.getAttribute('data-v'); f.dispatchEvent(new root.Event('change', { bubbles: true })); pinta(); c.click(); });
    f.addEventListener('change', pinta); pinta();
  }
  function todo() { [].forEach.call(doc.querySelectorAll('.diaSelector'), function (s) { if (s.id === 'agSel') return; if (!s._ag) { s._ag = 1; new MutationObserver(function () { viste(s); }).observe(s, { childList: true }); } viste(s); }); estado(); bajas(); }
  function arranca() {
    dep = html.getAttribute('data-app') || dep; todo(); if (dep === 'mlb') { mlb(); root.setTimeout(mlb, 1500); }
    var e = doc.getElementById('estado'); if (e) new MutationObserver(function () { estado(); }).observe(e, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    var n = 0, t = root.setInterval(function () { var b = doc.querySelector('.bjB'); if (b || ++n > 40) root.clearInterval(t); if (b) { bajas(); new MutationObserver(bajas).observe(b, { childList: true, subtree: true, characterData: true }); } }, 400);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', arranca); else arranca();
})(typeof window !== 'undefined' ? window : this);
