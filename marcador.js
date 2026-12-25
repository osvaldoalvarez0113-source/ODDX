/* OVA · Marcador en vivo de la tarjeta (21-dic-2026, idea A escogida por Osvaldo: «solo en rojo el círculo y lo demás más claro»).
   Lo usan fútbol, NBA, NHL, NFL y MLB dentro de .hora: números claros (el que va perdiendo, más apagado), el minuto debajo y un punto rojo que late
   solo mientras se juega (en el descanso no sale). Antes todo iba en rojo y «HT» en inglés. No pide nada ni toca los %: solo pinta lo que le dan. */
(function (root) {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* detalle corto de ESPN → {t: texto en español, p: parado (descanso, entre periodos, demorado)} */
  function tiempo(d) {
    if (d && d.t) return d;   /* MLB (partidomlb.js) ya lo trae en español: {t, p} */
    var s = String(d == null ? '' : d).trim(), m;
    if (!s) return { t: 'En vivo', p: false };
    if (/^(ht|half ?-?time)$/i.test(s)) return { t: 'Descanso', p: true };
    if ((m = /^end of (?:the )?(\d)(?:st|nd|rd|th)?(?: (?:quarter|period|half))?$/i.exec(s))) return { t: 'Fin del ' + m[1] + '.º', p: true };
    if ((m = /^end of (\d?)(?:st|nd|rd|th)? ?ot$/i.exec(s))) return { t: 'Fin de la prórroga', p: true };
    if (/^delayed|^rain delay/i.test(s)) return { t: 'Demorado', p: true };
    if (/^suspended/i.test(s)) return { t: 'Suspendido', p: true };
    if ((m = /^(\d{1,2}:\d{2}|\d{1,2}\.\d) - (\d)(?:st|nd|rd|th)$/i.exec(s))) return { t: m[2] + '.º · ' + m[1], p: false };
    if ((m = /^(\d{1,2}:\d{2}|\d{1,2}\.\d) - (?:(\d)(?:st|nd|rd|th)? ?)?ot$/i.exec(s))) return { t: 'Prórroga' + (m[2] ? ' ' + m[2] : '') + ' · ' + m[1], p: false };
    if ((m = /^(\d{1,3})['’′]?(?:\s*\+\s*(\d{1,2})['’′]?)?$/.exec(s))) return { t: m[1] + (m[2] ? '+' + m[2] : '') + '′', p: false };
    return { t: s, p: false };
  }
  /* a = el de la izquierda de la tarjeta, b = el de la derecha */
  function html(a, b, det) {
    var x = a == null || a === '' ? null : +a, y = b == null || b === '' ? null : +b, k = tiempo(det), hay = x != null && y != null && isFinite(x) && isFinite(y);
    var n = function (v, pierde) { return '<span' + (pierde ? ' class="q"' : '') + '>' + esc(v == null || !isFinite(v) ? '-' : v) + '</span>'; };
    return '<span class="mv"><span class="n' + (hay && (x > 99 || y > 99) ? ' l' : '') + '">' + n(x, hay && x < y) + '<i>–</i>' + n(y, hay && y < x) + '</span><br><span class="m">' + (k.p ? '' : '<i class="d" aria-hidden="true"></i>') + esc(k.t) + '</span></span>';
  }
  var CSS = '.mv{display:inline-block;text-align:center;line-height:1.15;font-variant-numeric:tabular-nums}.mv br{display:none}.mv .n{display:block;color:var(--txt);font-weight:700;white-space:nowrap}.mv .n .q{opacity:.5}.mv .n i{font-style:normal;margin:0 .14em;opacity:.7}' +
    '.mv .m{display:block;color:var(--mut);font-size:10.5px;font-weight:500;margin-top:3px;white-space:nowrap}.mv .d{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--bad);margin-right:5px;vertical-align:1px;animation:mvLate 1.6s ease-in-out infinite}' +
    '@keyframes mvLate{50%{opacity:.4}}@media (prefers-reduced-motion:reduce){.mv .d{animation:none}}' +
    /* en Noche (tarjeta de 3 columnas) el marcador va grande en el medio; con 3 cifras (NBA) un poco más chico */
    'html[data-ui="noche"] .hora .mv .n{font-size:34px;font-weight:600;letter-spacing:-.01em}html[data-ui="noche"] .hora .mv .n.l{font-size:27px}html[data-ui="noche"] .hora .mv .m{font-size:13px;margin-top:5px}';
  function estilo() { var d = root.document; if (!d || !d.head || d.getElementById('mvCss')) return; var s = d.createElement('style'); s.id = 'mvCss'; s.textContent = CSS; d.head.appendChild(s); }
  /* pone el marcador en la tarjeta sin repintar si no cambió (para que el punto no brinque cada 20 s) */
  function poner(el, a, b, det) { if (!el) return; estilo(); if (el.style.color) el.style.color = ''; var h = html(a, b, det); if (el._mv !== h || !el.querySelector('.mv')) { el.innerHTML = h; el._mv = h; } }
  estilo();
  var API = { html: html, tiempo: tiempo, poner: poner };
  root.OVAMarcador = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
