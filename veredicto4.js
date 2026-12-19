/* OVA · Veredicto en 4 pasos (pieza común; empezó en fútbol el 30-nov-2026).
   Todo abierto, sin botones, cada dato una sola vez y siempre en el mismo orden. Excepción (auditoría 18-dic-2026): «Contexto · no mueve el %»
   (forma, bajas, memoria, observaciones) sale plegado, porque repetía lo de arriba y alargaba el Veredicto a 4 pantallas; se abre con un toque
   y la app recuerda si lo dejaste abierto (ova_v4_ctx).
     Conclusión (arriba)  →  1 · El mercado da el %  →  2 · Tu modelo: segunda opinión  →  3 · Señales medidas (+ Contexto · no mueve el %)
   Cada app arma sus partes en HTML y esta pieza solo las ordena y les pone los títulos. Así lo que se arregle aquí sale igual en todas. */
(function (root) {
  'use strict';
  var CSS = '.v4Paso{display:flex;align-items:center;gap:9px;margin:16px 0 8px}' +
    '.v4Paso .v4N{width:24px;height:24px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;font-size:12.5px;font-weight:900;background:var(--acc);color:var(--bg,#111)}' +
    '.v4Paso b{font-size:14.5px;font-weight:800;color:var(--txt)}' +
    '.v4Caja{border:1px solid var(--line2);border-radius:var(--r2,14px);padding:12px 13px;background:var(--bg2)}' +
    '.v4Ctx{margin-top:12px;border-top:1px solid var(--line2);padding-top:10px}' +
    '.v4Ctx>.v4Et{font-size:11px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--mut2);margin-bottom:6px}' +
    '.v4Tit{font-size:20px;font-weight:800;line-height:1.2;margin:2px 0 6px;color:var(--txt)}' +
    '.v4Concl{border-color:var(--hot)}.v4Concl .anBox{border:0;padding:0;margin:0;background:none}' +
    '.v4Nada{font-size:13px;line-height:1.5;color:var(--mut)}' +
    '.rvTab.c3{grid-template-columns:1.6fr 1fr 1fr}.rvTab.c3>div:nth-last-child(-n+4){border-bottom:1px solid var(--line)}.rvTab.c3>div:nth-last-child(-n+3){border-bottom:0}' +
    '.v4Caja .rvChips div{background:var(--bg1,rgba(127,127,127,.12))}.v4 .rvChips div:first-child:not(:has(small)){background:none;padding-left:0;color:var(--mut2)}' +
    '.bar:has(~ .v4){display:none}' +
    /* cabecera igual que fútbol en NBA, NHL, NFL y tenis (llevan .hero y .ovaHero): escudo en cuadrito blanco y % grande */
    '.hero.ovaHero .side img{width:44px;height:44px;object-fit:contain;background:#fff;border-radius:10px;padding:3px;box-sizing:border-box}' +
    '.hero.ovaHero .side .pc{font-size:clamp(22px,7vw,28px);line-height:1}' +   /* la barra repetía los % del aro de arriba */
    'details.v4Ctx>summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:6px;font-size:11px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:var(--mut2);padding:4px 0}' +
    'details.v4Ctx>summary::-webkit-details-marker{display:none}details.v4Ctx>summary:before{content:"▸";font-size:13px}details.v4Ctx[open]>summary:before{content:"▾"}' +
    'details.v4Ctx>summary small{font-weight:600;letter-spacing:0;text-transform:none}' +
    '.v4Ctx h3{font-size:12px;margin:12px 0 6px}.v4Ctx>div>.rv,.v4Ctx .anLados{margin-top:4px}';
  function estilo() {
    try { if (typeof document !== 'undefined' && document.head && !document.getElementById('v4Css')) { var st = document.createElement('style'); st.id = 'v4Css'; st.textContent = CSS; document.head.appendChild(st); } } catch (e) { }
  }
  /* ¿lo dejó abierto la última vez? */
  function abierto() { try { return root.localStorage && root.localStorage.getItem('ova_v4_ctx') === '1'; } catch (e) { return false; } }
  try {
    if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('toggle', function (e) {
      var d = e.target; if (!d || !d.hasAttribute || !d.hasAttribute('data-v4-ctx')) return;
      try { root.localStorage.setItem('ova_v4_ctx', d.open ? '1' : '0'); } catch (x) { }
    }, true);
  } catch (e) { }
  function paso(n, t) { return '<div class="v4Paso"><span class="v4N">' + n + '</span><b>' + t + '</b></div>'; }
  var TIT = { mercado: 'El mercado da el %', modelo: 'Tu modelo: segunda opinión', senales: 'Señales medidas' };
  /* o = { conclusion, mercado, modelo, senales, contexto, juego }  (todo HTML ya escapado por la app). juego = {dep, slug, id, local, visita, ts} → «qué juego» arriba (lajugada.js) */
  function armar(o) {
    estilo();
    o = o || {};
    var sen = o.senales || '<div class="v4Nada">Ninguna aplica hoy. Si saliera una, podría cambiar la conclusión.</div>';
    var ctx = o.contexto ? '<details class="v4Ctx" data-v4-ctx' + (abierto() ? ' open' : '') + '><summary>Contexto · no mueve el % <small>(forma, bajas, memoria)</small></summary>' + o.contexto + '</details>' : '';
    var jug = ''; try { if (o.juego && root.OVALaJugada) jug = root.OVALaJugada.hueco(o.juego); } catch (e) { }
    return '<div class="rv v4">' + jug +
      (o.conclusion || '') +
      paso(1, TIT.mercado) + '<div class="v4Caja">' + (o.mercado || '') + '</div>' +
      paso(2, TIT.modelo) + '<div class="v4Caja">' + (o.modelo || '') + '</div>' +
      paso(3, TIT.senales) + '<div class="v4Caja">' + sen + ctx + '</div>' +
      '</div>';
  }
  var API = { abierto: abierto, armar: armar, paso: paso, TIT: TIT, CSS: CSS };
  root.OVAVer4 = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
