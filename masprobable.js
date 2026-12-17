/* OVA · 📋 LO MÁS PROBABLE (window.OVAMasProbable) — las 6 apps, dentro de la pestaña Al gane (idea de Osvaldo, 3-dic-2026).
   Arriba de Al gane salen dos botones: «🏆 El gane» (lo de siempre, sin cambios) y «📋 Lo más probable»: TODAS las jugadas de los
   juegos que vienen (gane, doble oportunidad, Más/Menos, ambos anotan, hándicap, líneas alternas), de mayor a menor.
   Los números los calcula el robot de la liga (scripts/jugadas.js) y los deja en liga.json → proximos[].jg: [texto, grupo, p, o, m].
     p = el % grande (gane: la mezcla / lo que enseña la app; goles y líneas: solo el mercado, salvo el hándicap de NHL y MLB: 65 % mercado + 35 % Modelo OVA)
     o = el Modelo OVA solo · m = el mercado solo. ⚠️ cuando o y m se separan 12+ puntos.
   Abajo dice si los % están diciendo la verdad («¿Pega lo que dice?», liga.json → probables) y deja armar una combinada
   (multiplica los %, una jugada por juego). Solo lee: no guarda picks ni toca ningún registro. */
(function (root) {
  'use strict';
  var DEP = { fut: 'futbol', nba: 'nba', nhl: 'nhl', nfl: 'nfl', mlb: 'mlb', tenis: 'tenis' };
  var ALERTA = 0.12, HORAS = 36, CORTE = 25;
  var GRUPO = { res: 'Gane', gol: 'Goles', lin: 'Líneas' };

  /* ---------- funciones puras (se prueban en node) ---------- */
  /* las jugadas de los juegos de este deporte que todavía no empiezan (próximas 36 h), de mayor a menor */
  function filas(d, dep, ahora, ruta) {
    dep = DEP[dep] || dep;
    var out = [];
    ((d && d.proximos) || []).forEach(function (x) {
      if (!x || x.dep !== dep || !x.jg || !(x.ts > ahora) || x.ts > ahora + HORAS * 3600e3) return;
      if (ruta && x.ruta && x.ruta !== ruta) return;
      x.jg.forEach(function (j, i) {
        var o = j[3], m = j[4];
        out.push({ id: x.dep + '|' + x.ext + '|' + i, juego: x.dep + '|' + x.ext, ext: x.ext, local: x.local, visita: x.visita, ts: x.ts,
          t: j[0], g: j[1], p: j[2], o: o, m: m, alerta: o != null && m != null && Math.abs(o - m) >= ALERTA });
      });
    });
    out.sort(function (a, b) { return b.p - a.p || a.ts - b.ts; });
    return out;
  }
  /* combinada: una jugada por juego (dos del mismo juego no se multiplican así: van amarradas) */
  function combinada(sel) {
    var p = 1, juegos = {}, mismo = false;
    (sel || []).forEach(function (x) { if (juegos[x.juego]) mismo = true; juegos[x.juego] = 1; p *= x.p; });
    return { n: (sel || []).length, p: (sel || []).length ? p : null, mismoJuego: mismo };
  }
  function pct(x) { return Math.round(x * 100) + '%'; }

  var API = { filas: filas, combinada: combinada, ALERTA: ALERTA };
  root.OVAMasProbable = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  var doc = root.document; if (!doc) return;

  /* ---------- pantalla ---------- */
  function mk(t, c, x) { var e = doc.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function boton(c, x, fn) { var b = mk('div', c, x); b.setAttribute('role', 'button'); b.tabIndex = 0; b.addEventListener('click', function (e) { e.stopPropagation(); fn(e); }); b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(e); } }); return b; }
  /* de dónde sale el % de las líneas en cada app (medido el 17-dic-2026, docs/MEDICION-LINEAS-MEZCLA-2026-12.md) */
  function NOTA_LINEAS(app) {
    if (app === 'fut') return 'en los goles manda solo el mercado (si el partido no tiene precio, tu modelo), porque en 7 temporadas meter a OVA ahí empeoró el %.';
    if (app === 'nhl') return 'en el Más/Menos manda solo el mercado; en el hándicap pesa 65% el mercado y 35% OVA, porque ahí tus tiros a puerta sí ayudan.';
    if (app === 'mlb') return 'en totales y hándicap pesa 65% el mercado y 35% OVA.';
    return 'en totales y hándicap manda solo el mercado, porque en ' + (app === 'nfl' ? '7' : '6') + ' temporadas meter a OVA ahí empeoró el %.';
  }
  function appActual() {
    var a = doc.documentElement.getAttribute('data-app') || ''; if (DEP[a]) return a;
    var p = (root.location && root.location.pathname) || '';
    return /futbol/.test(p) ? 'fut' : (/nba/.test(p) ? 'nba' : (/nhl/.test(p) ? 'nhl' : (/nfl/.test(p) ? 'nfl' : (/tenis/.test(p) ? 'tenis' : 'mlb'))));
  }
  function hora(ts) { try { var d = new Date(ts), h = d.toLocaleTimeString('es-US', { hour: 'numeric', minute: '2-digit', hour12: true }), m = new Date(Date.now() + 864e5); return (d.toDateString() === m.toDateString() ? 'mañana ' : '') + h; } catch (e) { return ''; } }
  var CSS = [
    '.mpTabs{display:flex;gap:8px;margin:10px 0 4px}.mpTab{flex:1;text-align:center;border-radius:99px;padding:9px 6px;font-size:13px;font-weight:800;cursor:pointer;border:1px solid var(--line2,#2a3340);background:var(--bg1,#0d1420);color:var(--mut,#9aa);white-space:nowrap}',
    '.mpTab.on{background:var(--hot,#fbbf24);color:#111;border-color:var(--hot,#fbbf24)}',
    '.mpPanel{margin:8px 0 0;color:var(--txt,#fff);padding-bottom:90px;font-family:system-ui,-apple-system,sans-serif}',
    '.mpTit{margin:4px 2px 10px;font-size:13px;line-height:1.45;color:var(--mut,#9aa)}.mpTit b{color:var(--txt,#fff)}',
    '.mpChips{display:flex;gap:6px;margin:0 0 8px;flex-wrap:wrap}.mpChip{border-radius:99px;padding:7px 12px;font-size:12.5px;font-weight:700;cursor:pointer;border:1px solid var(--line2,#2a3340);background:var(--bg1,#0d1420);color:var(--mut,#9aa)}.mpChip.on{background:var(--bg2,#131c2a);color:var(--txt,#fff);border-color:var(--hot,#fbbf24)}',
    '.mpFila{display:flex;align-items:center;gap:10px;margin:7px 0;padding:11px 12px;border-radius:14px;background:var(--bg1,#0d1420);border:1px solid var(--line2,#2a3340)}.mpFila.sel{border-color:var(--hot,#fbbf24)}',
    '.mpPct{flex:0 0 52px;font-size:22px;font-weight:800;line-height:1}.mpPct.alto{color:var(--good,#34d399)}.mpPct.medio{color:var(--hot,#fbbf24)}.mpPct.bajo{color:var(--mut,#9aa)}',
    '.mpTxt{flex:1;min-width:0;cursor:pointer}.mpTxt b{display:block;font-size:14.5px;line-height:1.25}.mpTxt span{display:block;font-size:12px;color:var(--mut,#9aa);margin-top:2px;line-height:1.35}',
    '.mpAl{color:var(--hot,#fbbf24)!important;font-weight:700}',
    '.mpMas{flex:0 0 auto;width:34px;height:34px;border-radius:99px;display:flex;align-items:center;justify-content:center;font-size:19px;font-weight:800;cursor:pointer;border:1px solid var(--line2,#2a3340);background:var(--bg2,#131c2a);color:var(--txt,#fff)}.mpFila.sel .mpMas{background:var(--hot,#fbbf24);color:#111;border-color:var(--hot,#fbbf24)}',
    '.mpVer{display:block;text-align:center;margin:10px 0;border-radius:12px;padding:10px;font-size:13px;font-weight:700;cursor:pointer;border:1px solid var(--line2,#2a3340);background:var(--bg1,#0d1420);color:var(--txt,#fff)}',
    '.mpNota{margin:14px 2px;font-size:12.5px;line-height:1.5;color:var(--mut,#9aa)}.mpNota b{color:var(--txt,#fff)}',
    '.mpMed{margin:16px 0 6px}.mpMed h4{margin:0 2px 8px;font-size:15px}.mpMed .caja{border:1px solid var(--line2,#2a3340);border-radius:14px;background:var(--bg1,#0d1420)}.mpMed .tab{width:100%;border-collapse:collapse;font-size:12.5px}.mpMed .tab th{text-align:left;color:var(--mut,#9aa);padding:5px 4px;border-bottom:1px solid var(--line2,#2a3340)}.mpMed .tab td{padding:6px 4px;border-bottom:1px solid var(--line2,#2a3340)}.mpMed .n{text-align:center}.mpMed .vacio{color:var(--mut,#9aa)}',
    '.mpCombo{position:fixed;left:10px;right:10px;bottom:calc(76px + env(safe-area-inset-bottom,0px));z-index:45;display:flex;align-items:center;gap:10px;padding:11px 13px;border-radius:16px;background:var(--bg2,#131c2a);border:1px solid var(--hot,#fbbf24);box-shadow:0 8px 28px rgba(0,0,0,.45);color:var(--txt,#fff);font-size:13px;line-height:1.35}',
    '.mpCombo b{font-size:16px}.mpCombo .mpX{margin-left:auto;flex:0 0 auto;border-radius:99px;padding:7px 11px;font-weight:700;cursor:pointer;border:1px solid var(--line2,#2a3340)}'].join('');
  var APP, cont, tabs, panel, cuerpo, comboBar, MODO = 'gane', FILTRO = 'todas', TODAS = false, SEL = {}, DATOS = null;
  try { if (root.localStorage && root.localStorage.getItem('ova_gane_vista') === 'mp') MODO = 'mp'; } catch (e) { }

  function contenedor() { return doc.getElementById('vistaAlgane') || doc.getElementById('vAlgane') || doc.getElementById('pane-gane'); }
  function rutaFut() { if (APP !== 'fut') return null; var c = root.LIGA_ACTUAL, S = root.ESPN_SLUG; return c && S && S[c] ? 'soccer/' + S[c] : null; }
  function nombreLiga() { var c = root.LIGA_ACTUAL, L = root.LIGAS; return (c && L && L[c] && L[c].nombre) || ''; }

  /* esconde todo lo de Al gane menos los botones y este panel (y lo vuelve a enseñar al volver a «El gane») */
  function aplicarModo() {
    if (!cont) return;
    if (cont.firstChild !== tabs) cont.insertBefore(tabs, cont.firstChild);
    if (tabs.nextSibling !== panel) cont.insertBefore(panel, tabs.nextSibling);
    [].slice.call(cont.children).forEach(function (el) {
      if (el === tabs || el === panel) return;
      if (MODO === 'mp') { if (!el.hasAttribute('data-mp-oculto')) { el.setAttribute('data-mp-oculto', el.style.display || ''); el.style.display = 'none'; } }
      else if (el.hasAttribute('data-mp-oculto')) { el.style.display = el.getAttribute('data-mp-oculto'); el.removeAttribute('data-mp-oculto'); }
    });
    panel.style.display = MODO === 'mp' ? '' : 'none';
    [].slice.call(tabs.children).forEach(function (b) { var on = b.getAttribute('data-m') === MODO; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    pintarCombo();
  }
  function cambiar(m) { MODO = m; try { root.localStorage.setItem('ova_gane_vista', m); } catch (e) { } aplicarModo(); if (m === 'mp') cargar(false); }

  /* tocar una fila: va a Juegos y abre ese juego (si lo encuentra) */
  var PARAR = { fc: 1, cf: 1, afc: 1, sc: 1, de: 1, del: 1, la: 1, el: 1, the: 1, club: 1, ac: 1, as: 1, ud: 1, cd: 1 };
  function tokens(n) { var t = String(n == null ? '' : n).toLowerCase(); try { t = t.normalize('NFD').replace(/[̀-ͯ]/g, ''); } catch (e) { } return t.replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(function (w) { return w && !PARAR[w]; }); }
  function tiene(txt, nombre) { var tt = tokens(txt), tn = tokens(nombre); if (!tn.length) return false; var hits = tn.filter(function (w) { return tt.indexOf(w) >= 0; }).length; return hits >= Math.min(tn.length, 2) || (tn.length === 1 && hits === 1); }
  function abrirJuego(x) {
    var nav = doc.querySelector('.navbar [data-p="juegos"],[data-vista="juegos"],[data-v="vJuegos"]'); if (nav) nav.click();
    root.setTimeout(function () {
      var g = doc.querySelector('.game[data-id="' + String(x.ext).replace(/"/g, '') + '"]');
      if (!g) { var gs = doc.querySelectorAll('.game'); for (var i = 0; i < gs.length; i++) { var h = gs[i].querySelector('.head') || gs[i], tx = h.textContent || ''; if (tiene(tx, x.local) && tiene(tx, x.visita)) { g = gs[i]; break; } } }
      if (!g) return;
      if (!g.classList.contains('open')) { var hd = g.querySelector('.head'); if (hd) hd.click(); }
      try { g.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { }
    }, 350);
  }

  function pintarCombo() {
    if (!comboBar) return;
    var sel = Object.keys(SEL).map(function (k) { return SEL[k]; }), c = combinada(sel);
    comboBar.style.display = MODO === 'mp' && c.n && cont && cont.offsetParent !== null ? '' : 'none';
    while (comboBar.firstChild) comboBar.removeChild(comboBar.firstChild);
    if (!c.n) return;
    var t = mk('div');
    if (c.n === 1) { t.appendChild(doc.createTextNode('1 jugada: pega ')); t.appendChild(mk('b', '', Math.round(c.p * 100) + ' de cada 100')); t.appendChild(doc.createTextNode('. Toca ＋ en otra para combinarla.')); }
    else { t.appendChild(doc.createTextNode('Combinada de ' + c.n + ': pega ')); t.appendChild(mk('b', '', Math.round(c.p * 100) + ' de cada 100')); t.appendChild(doc.createTextNode(c.p < 0.5 ? '. Se pierde más veces de las que se gana.' : '.')); }
    comboBar.appendChild(t);
    comboBar.appendChild(boton('mpX', 'Borrar', function () { SEL = {}; pintar(); }));
  }
  function alternar(x) {
    if (SEL[x.id]) delete SEL[x.id];
    else { Object.keys(SEL).forEach(function (k) { if (SEL[k].juego === x.juego) delete SEL[k]; }); SEL[x.id] = x; }   // una por juego
    pintar();
  }
  function fila(x) {
    var f = mk('div', 'mpFila' + (SEL[x.id] ? ' sel' : '')), v = x.p;
    f.appendChild(mk('div', 'mpPct ' + (v >= 0.8 ? 'alto' : (v >= 0.65 ? 'medio' : 'bajo')), pct(v)));
    var tx = mk('div', 'mpTxt'); tx.setAttribute('role', 'button'); tx.tabIndex = 0;
    tx.appendChild(mk('b', '', x.t));
    tx.appendChild(mk('span', '', x.local + ' – ' + x.visita + ' · ' + hora(x.ts)));
    var dos = [];
    if (x.o != null) dos.push('OVA ' + pct(x.o)); if (x.m != null) dos.push('Mercado ' + pct(x.m));
    if (dos.length) tx.appendChild(mk('span', x.alerta ? 'mpAl' : '', (x.alerta ? '⚠️ No están de acuerdo · ' : '') + dos.join(' · ')));
    tx.addEventListener('click', function () { abrirJuego(x); });
    tx.addEventListener('keydown', function (e) { if (e.key === 'Enter') abrirJuego(x); });
    f.appendChild(tx);
    var b = boton('mpMas', SEL[x.id] ? '✓' : '＋', function () { alternar(x); }); b.setAttribute('aria-label', SEL[x.id] ? 'Quitar de la combinada' : 'Agregar a la combinada');
    f.appendChild(b);
    return f;
  }
  function pintar() {
    if (!cuerpo) return;
    while (cuerpo.firstChild) cuerpo.removeChild(cuerpo.firstChild);
    var ahora = Date.now(), ruta = rutaFut(), L = filas(DATOS, APP, ahora, ruta), d = DATOS;
    if (!d) { cuerpo.appendChild(mk('div', 'mpNota', 'Cargando… (necesita internet: los números los calcula el robot de la liga cada 30 minutos).')); pintarCombo(); return; }
    var nl = APP === 'fut' ? nombreLiga() : '';
    var ti = mk('div', 'mpTit'); ti.appendChild(doc.createTextNode('Todas las jugadas de los juegos que vienen' + (nl ? ' de ' + nl : '') + ', de mayor a menor. ')); ti.appendChild(mk('b', '', 'Toca una para abrir el juego; ＋ para combinarla.'));
    cuerpo.appendChild(ti);
    var gr = {}; L.forEach(function (x) { gr[x.g] = (gr[x.g] || 0) + 1; });
    var ch = mk('div', 'mpChips'), op = [['todas', 'Todas (' + L.length + ')']].concat(Object.keys(GRUPO).filter(function (g) { return gr[g]; }).map(function (g) { return [g, GRUPO[g] + ' (' + gr[g] + ')']; }));
    if (L.some(function (x) { return x.alerta; })) op.push(['alerta', '⚠️ Chocan (' + L.filter(function (x) { return x.alerta; }).length + ')']);
    if (op.length > 2) { op.forEach(function (o) { ch.appendChild(boton('mpChip' + (FILTRO === o[0] ? ' on' : ''), o[1], function () { FILTRO = o[0]; TODAS = false; pintar(); })); }); cuerpo.appendChild(ch); }
    var V = L.filter(function (x) { return FILTRO === 'todas' || (FILTRO === 'alerta' ? x.alerta : x.g === FILTRO); });
    if (!L.length) cuerpo.appendChild(mk('div', 'mpNota', 'No hay juegos' + (nl ? ' de ' + nl : '') + ' en las próximas 36 horas con jugadas calculadas.' + (APP === 'fut' ? ' El robot cubre la Premier, LaLiga, Serie A, Bundesliga, Ligue 1, la Champions, la Europa, la Conference y las copas de esos países: cambia de liga arriba.' : (APP === 'mlb' ? ' MLB vuelve con la temporada.' : ''))));
    V.slice(0, TODAS ? V.length : CORTE).forEach(function (x) { cuerpo.appendChild(fila(x)); });
    if (!TODAS && V.length > CORTE) cuerpo.appendChild(boton('mpVer', 'Ver las ' + V.length + ' jugadas', function () { TODAS = true; pintar(); }));
    var n = mk('div', 'mpNota'); n.appendChild(mk('b', '', 'Cómo se lee. '));
    n.appendChild(doc.createTextNode('El % grande junta al mercado y a tu Modelo OVA: en el gane manda lo mismo que en Al gane; ' + NOTA_LINEAS(APP) + ' Debajo va cada uno por separado; ⚠️ = se separan 12 puntos o más, y ahí es donde se ve si OVA aporta. Que algo tenga 90% no es mérito del modelo: lo dice cualquiera. Para combinar, una jugada por juego; cinco de 85% juntas pegan solo 44 de cada 100.'));
    cuerpo.appendChild(n);
    var med = mk('div', 'mpMed'); med.appendChild(mk('h4', '', '📏 ¿Pega lo que dice?'));
    var caja = mk('div');
    if (root.OVALiga && root.OVALiga.probablesHtml) caja.innerHTML = root.OVALiga.probablesHtml(d, APP);   // texto con esc() adentro de liga.js
    med.appendChild(caja); med.appendChild(mk('div', 'mpNota', 'Lo lleva el robot de la liga solo, con el marcador final de cada juego. También está en Herramientas → 🏆 Liga, con todas las apps juntas.'));
    cuerpo.appendChild(med);
    cuerpo.appendChild(boton('mpVer', '↻ Actualizar', function () { cargar(true); }));
    pintarCombo();
  }
  function cargar(forzar) {
    if (!root.OVALiga || !root.OVALiga.cargar) { pintar(); return; }
    root.OVALiga.cargar(!!forzar).then(function (d) { DATOS = d || DATOS; pintar(); }).catch(function () { pintar(); });
  }
  function armar() {
    if (doc.querySelector('.mpTabs')) return true;
    cont = contenedor(); if (!cont) return false;
    APP = appActual();
    var st = mk('style'); st.textContent = CSS; (doc.head || doc.documentElement).appendChild(st);
    tabs = mk('div', 'mpTabs'); tabs.setAttribute('role', 'group');
    [['gane', '🏆 El gane'], ['mp', '📋 Lo más probable']].forEach(function (o) { var b = boton('mpTab', o[1], function () { cambiar(o[0]); }); b.setAttribute('data-m', o[0]); tabs.appendChild(b); });
    panel = mk('div', 'mpPanel'); panel.setAttribute('aria-label', 'Lo más probable'); cuerpo = mk('div'); panel.appendChild(cuerpo);
    comboBar = mk('div', 'mpCombo'); comboBar.style.display = 'none'; doc.body.appendChild(comboBar);
    cont.insertBefore(panel, cont.firstChild); cont.insertBefore(tabs, panel);
    /* Al gane mete y repinta cosas arriba (ganadores.js, tenis.js): los botones se quedan primero y, en «Lo más probable», lo demás escondido */
    if (root.MutationObserver) new root.MutationObserver(function () { if (cont.firstChild !== tabs || tabs.nextSibling !== panel || (MODO === 'mp' && [].some.call(cont.children, function (el) { return el !== tabs && el !== panel && !el.hasAttribute('data-mp-oculto'); }))) aplicarModo(); }).observe(cont, { childList: true });
    /* la barra de la combinada solo se ve dentro de Al gane */
    doc.addEventListener('click', function (e) {
      var nv = e.target && e.target.closest && e.target.closest('.navbar button,.tabbar .tbar-btn,[data-v],[data-vista]'); if (!nv) return;
      root.setTimeout(function () { var vis = cont.offsetParent !== null; comboBar.style.display = vis && MODO === 'mp' && Object.keys(SEL).length ? '' : 'none'; if (vis && MODO === 'mp') cargar(false); }, 0);
    });
    var sel = doc.getElementById('ligaSel'); if (sel && APP === 'fut') sel.addEventListener('change', function () { SEL = {}; TODAS = false; root.setTimeout(pintar, 50); });
    aplicarModo();
    if (MODO === 'mp') cargar(false); else pintar();
    if (cont.offsetParent === null) comboBar.style.display = 'none';
    return true;
  }
  function arrancar() { var n = 0; (function intento() { try { if (armar()) return; } catch (e) { if (root.console) root.console.error('masprobable', e); return; } if (++n < 40) root.setTimeout(intento, 500); })(); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', arrancar); else arrancar();
})(typeof window !== 'undefined' ? window : globalThis);
