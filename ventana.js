/* ventana.js · al tocar un partido se abre en su propia pantalla (pedido de Osvaldo, 28-dic-2026).
   No pinta ni calcula nada: cuando una tarjeta .game queda .open, la pone a pantalla completa con su barra de volver.
   La tarjeta no se muda de sitio, así que todo lo que la llena (partido.js, envivo.js, lectura.js…) sigue igual.
   Se apaga con localStorage ova_ventana_v1 = 'no'. */
(function (root) {
  'use strict';
  var doc = root.document; if (!doc) return;
  try { if (root.localStorage.getItem('ova_ventana_v1') === 'no') return; } catch (e) { }
  var html = doc.documentElement, act = null, id = null, y = 0, cerrando = false, puse = false, barra, V = 'html[data-vent][data-vent][data-vent]';
  var quieto = function () { try { return root.matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { return false; } };
  var css = doc.createElement('style');
  css.textContent = [
    V + '{overflow:hidden}' + V + ' body{overflow:hidden}',
    V + ' .game.open.vtA{position:fixed!important;top:0!important;bottom:0!important;left:max(0px,calc(50% - 340px))!important;right:max(0px,calc(50% - 340px))!important;width:auto!important;height:auto!important;max-height:none!important;margin:0!important;z-index:44!important;border:0!important;border-radius:0!important;box-shadow:none!important;background:var(--vtF,#0A0908)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;overflow-x:clip!important;overflow-y:auto!important;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:0 0 calc(env(safe-area-inset-bottom,0px) + 28px)!important;--barra:calc(env(safe-area-inset-top,0px) + 108px);transform:none}',
    V + ' .game.open.vtA>.head{cursor:default;position:relative!important;top:auto!important;margin-top:calc(env(safe-area-inset-top,0px) + 54px)!important}' + V + ' .game.open.vtA>.head .chev{display:none!important}',
    V + ' .game.open.vtA>.body{padding-left:16px!important;padding-right:16px!important;min-height:60vh}',
    V + ' .game.open.vtA>.body>.tabs{position:sticky!important;top:calc(env(safe-area-inset-top,0px) + 54px)!important;z-index:6!important}',
    /* fondo liso detrás de las pestañas para que lo de abajo no se vea por los lados */
    V + ' .game.open.vtA>.body>.tabs{box-shadow:0 0 0 7px var(--vtF,#0A0908)!important}',
    V + ' .game.open.vtA>.body>.tabs:not([data-pv]){background:var(--vtF,#0A0908)!important}',
    '#vtB{position:fixed;z-index:45;top:0;left:max(0px,calc(50% - 340px));right:max(0px,calc(50% - 340px));display:none;grid-template-columns:44px 1fr 44px;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top,0px) + 5px) 14px 5px;background:var(--vtF,#0A0908);color:var(--txt,#F7F2E7)}',
    V + ' #vtB{display:grid}',
    '#vtB button{all:unset;box-sizing:border-box;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;cursor:pointer;border:1px solid var(--line2,#43381F);color:var(--txt,#F7F2E7);-webkit-tap-highlight-color:transparent}#vtB button:active{opacity:.6}#vtB button:focus-visible{outline:2px solid var(--hot,#F0CE6B);outline-offset:2px}#vtB svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}',
    '#vtB p{margin:0;text-align:center;font-size:16px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:0;transition:opacity .2s}#vtB.t p{opacity:1}'
  ].join('\n');
  doc.head.appendChild(css);
  function solido(c) { return !!c && c !== 'transparent' && !/^rgba\([^)]*,\s*(0|0?\.\d+)\)$/.test(c); }
  function haz() {
    if (barra) return; barra = doc.createElement('div'); barra.id = 'vtB';
    var b = doc.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Volver a los juegos'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5l-7 7 7 7"/></svg>'; b.addEventListener('click', volver);
    barra.appendChild(b); barra.appendChild(doc.createElement('p')); barra.appendChild(doc.createElement('span')); doc.body.appendChild(barra);
  }
  function titulo(g) {
    var ab = [].map.call(g.querySelectorAll('.head .eq'), function (e) { var a = e.querySelector('.ab'), n = e.querySelector('.n'); return (a && a.textContent.trim()) || (n && n.textContent.trim()) || ''; }).filter(Boolean);
    var ps = [].map.call(g.querySelectorAll('.pvHead .ps>div'), function (d) { return d.children.length ? d.children[0].textContent.trim() : ''; });
    if (ab.length < 2) return '';
    return ps.length === 2 ? ab[0] + ' ' + ps[0] + '  ·  ' + ps[1] + ' ' + ab[1] : ab[0] + ' – ' + ab[1];
  }
  function alBajar() { if (!act || !barra) return; var t = act.scrollTop > 150; if (t) barra.children[1].textContent = titulo(act); barra.classList.toggle('t', t); }
  function entra(g, sin) {
    haz(); if (!act) y = root.scrollY || 0; act = g; id = g.getAttribute('data-id'); g.classList.add('vtA'); html.setAttribute('data-vent', '1');
    var f = root.getComputedStyle(g).backgroundColor; if (!solido(f)) f = root.getComputedStyle(doc.body).backgroundColor; if (!solido(f)) f = root.getComputedStyle(html).getPropertyValue('--bg').trim() || '#0A0908'; html.style.setProperty('--vtF', f);
    g.scrollTop = 0; barra.classList.remove('t'); barra.children[1].textContent = ''; g.addEventListener('scroll', alBajar, { passive: true });
    if (!puse) try { root.history.pushState({ vent: id }, ''); puse = true; } catch (e) { }
    if (!sin && !quieto() && g.animate) [g, barra].forEach(function (e) { e.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.22,.8,.24,1)' }); });
  }
  function suelta(g) { if (g) { g.classList.remove('vtA'); g.removeEventListener('scroll', alBajar); } }
  function sale() {
    var g = act; suelta(g); act = null; id = null; cerrando = false; html.removeAttribute('data-vent'); if (g) g.classList.remove('open'); root.scrollTo(0, y);
  }
  function cierra() {
    if (!act || cerrando) return; cerrando = true; var g = act, a;
    if (quieto() || !g.animate) return sale();
    [g, barra].forEach(function (e) { a = e.animate([{ transform: 'none' }, { transform: 'translateX(100%)' }], { duration: 220, easing: 'cubic-bezier(.4,0,.8,.4)', fill: 'forwards' }); var x = a; setTimeout(function () { try { x.cancel(); } catch (q) { } }, 240); });
    setTimeout(sale, 215);
  }
  function volver() { if (puse) { puse = false; try { root.history.back(); setTimeout(cierra, 60); return; } catch (e) { } } cierra(); }
  root.addEventListener('popstate', function () { puse = false; cierra(); });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && act) volver(); });
  /* adentro de la ventana, tocar la cabecera no la cierra */
  doc.addEventListener('click', function (e) { if (act && e.isTrusted && e.target.closest) { var h = e.target.closest('.head'); if (h && h.parentNode === act && !e.target.closest('button,a,input,select')) { e.stopPropagation(); e.preventDefault(); } } }, true);
  /* al cambiar de pestaña muy abajo, la nueva empieza desde arriba */
  doc.addEventListener('click', function (e) { var t = act && e.target.closest && e.target.closest('.tb'), b = t && t.parentNode; if (!b || b.parentNode.parentNode !== act) return; var p = b.previousElementSibling, m = (p ? p.getBoundingClientRect().bottom : act.querySelector('.head').getBoundingClientRect().bottom) + act.scrollTop - barra.offsetHeight; if (act.scrollTop > m) act.scrollTop = Math.max(0, m); });
  var ult = null;
  function mira() {
    if (cerrando) return;
    var g = doc.querySelector('.game.open');
    if (g && g !== act) { suelta(act); var otra = !act; entra(g, !otra); return; }
    if (!g && act) {
      /* la lista se volvió a pintar sola (llegaron datos nuevos): se abre otra vez el mismo partido */
      if (!doc.contains(act) && id && ult !== act) { ult = act; var n = [].filter.call(doc.querySelectorAll('.game'), function (x) { return x.getAttribute('data-id') === id; })[0], h = n && n.querySelector('.head'); if (h) { h.click(); return; } }
      if (puse) { puse = false; try { root.history.back(); } catch (e) { } } sale();
    }
  }
  function arranca() { try { if (root.history.state && root.history.state.vent) root.history.replaceState(null, ''); } catch (e) { } new MutationObserver(mira).observe(doc.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] }); mira(); }
  if (doc.body) arranca(); else doc.addEventListener('DOMContentLoaded', arranca);
  root.OVAVentana = { volver: volver, abierto: function () { return act; } };
})(typeof window !== 'undefined' ? window : this);
