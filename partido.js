/* OVA · PANTALLA NUEVA DEL PARTIDO (fútbol, 20-dic-2026). Pedida por Osvaldo: «tantas pestañas con tanta información que a veces no sé qué jugar».
   Diseño aprobado en el artifact «OVA · Pantalla del partido (ejemplo)», versión final de 4 pestañas: Decidir · Jugadas · Números · Equipos (+ En vivo, que pone envivo.js).
   NO CALCULA NADA NUEVO: la jugada, los 3 picks, las razones y los precios salen de calculadora.js (OVACalculadora.jugadaDatos, el mismo cerebro de «¿Qué juego?»)
   y los % del mercado y del Modelo OVA salen de futbol.html. Esta pieza solo REORDENA lo que la app ya pinta:
     · la cabecera (aro con los 3 %) sube arriba de las pestañas;
     · Decidir = la jugada (Sí / Espera / No), los 3 picks, mercado contra modelo, por qué, los números de la jugada, «En corto» y Guardar;
     · Jugadas = todas las jugadas con precio de más a menos probable, el marcador más probable y los jugadores (jugfutbol.js);
     · Números = la temporada de los dos en barras, «De dónde sale el %» (Paso a paso), el mercado y el modelo (los pasos 1 y 2 del Veredicto);
     · Equipos = la pestaña Forma de antes + cómo vienen jugando, contexto, observaciones y la tabla.
   El Veredicto de antes se queda escondido en la página (las piezas que lo llenan siguen funcionando) y vuelve con Ajustes → «Pantalla del partido».
   Solo en los partidos que se pintan con pintarGameBody (ligas y Champions); las copas y selecciones siguen con su pantalla. */
(function (root) {
  'use strict';
  var KEY = 'ova_partido_v1';
  function activo() { try { return root.localStorage.getItem(KEY) !== 'viejo'; } catch (e) { return true; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function txt(h) { return String(h == null ? '' : h).replace(/<[^>]*>/g, '').replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(+n); }).replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"'); }
  function pc(x) { return Math.round(100 * x); }
  function mas1(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }

  /* confianza por el % (lo único que dice: qué tan seguido sale) */
  function conf(p) { p = Math.round(100 * p) / 100;   /* por el % que se ve: un 69.6 se lee «70%» y es Alta */
    return p >= 0.7 ? ['Alta', 'al'] : p >= 0.6 ? ['Media', 'me'] : ['Baja', 'ba']; }
  function chip(p) { var c = conf(p); return '<span class="pvChip ' + c[1] + '"><i></i>' + c[0] + '</span>'; }

  /* grupos de jugadas (ids de calculadora.js) */
  var GRUPO = { L: 'gan', V: 'gan', E: 'gan', LX: 'gan', XV: 'gan', Ldnb: 'gan', Vdnb: 'gan', o15: 'gol', o25: 'gol', o35: 'gol', u15: 'gol', u25: 'gol', u35: 'gol', Lg1: 'gol', Lg2: 'gol', Vg1: 'gol', Vg2: 'gol', bt: 'amb', nbt: 'amb', h05: 't1', h15: 't1' };
  /* EE. UU. (calculadora.js): L/V gana, M/N total, ML/MV gana por más de X, PL/PV +X, GL/GV y UL/UV puntos (goles, carreras) de un equipo */
  ['M', 'N'].forEach(function (k) { GRUPO[k] = 'tot'; }); ['ML', 'MV', 'PL', 'PV'].forEach(function (k) { GRUPO[k] = 'han'; }); ['GL', 'GV', 'UL', 'UV'].forEach(function (k) { GRUPO[k] = 'eqp'; });
  var GNOM = { gan: 'Ganador', gol: 'Goles', amb: 'Ambos marcan', t1: 'Primer tiempo', tot: 'Total', han: 'Hándicap', eqp: 'Por equipo' };

  /* ---------- Mis picks: las jugadas que se califican solas con el marcador final (90 min) ---------- */
  function calificar(id, l, gl, gv) {
    gl = +gl; gv = +gv; if (!isFinite(gl) || !isFinite(gv)) return null; var t = gl + gv;
    switch (id) {
      case 'L': return gl > gv ? 'ganado' : 'perdido';
      case 'V': return gv > gl ? 'ganado' : 'perdido';
      case 'E': return gl === gv ? 'ganado' : 'perdido';
      case 'LX': return gl >= gv ? 'ganado' : 'perdido';
      case 'XV': return gv >= gl ? 'ganado' : 'perdido';
      case 'Ldnb': return gl === gv ? 'push' : gl > gv ? 'ganado' : 'perdido';
      case 'Vdnb': return gl === gv ? 'push' : gv > gl ? 'ganado' : 'perdido';
      case 'o15': return t > 1.5 ? 'ganado' : 'perdido';
      case 'o25': return t > 2.5 ? 'ganado' : 'perdido';
      case 'o35': return t > 3.5 ? 'ganado' : 'perdido';
      case 'u15': return t < 1.5 ? 'ganado' : 'perdido';
      case 'u25': return t < 2.5 ? 'ganado' : 'perdido';
      case 'u35': return t < 3.5 ? 'ganado' : 'perdido';
      case 'bt': return gl >= 1 && gv >= 1 ? 'ganado' : 'perdido';
      case 'nbt': return gl >= 1 && gv >= 1 ? 'perdido' : 'ganado';
      case 'Lg1': return gl >= 1 ? 'ganado' : 'perdido';
      case 'Lg2': return gl >= 2 ? 'ganado' : 'perdido';
      case 'Vg1': return gv >= 1 ? 'ganado' : 'perdido';
      case 'Vg2': return gv >= 2 ? 'ganado' : 'perdido';
    }
    return null;   /* primer tiempo: no hay marcador del descanso en el registro */
  }
  /* 23-dic-2026: decide() devuelve COPIAS de las jugadas y un juego puede traer dos líneas de la misma clase («más de 103.5» y «más de 106.5»).
     Para saber si es la misma se miran la clase Y la línea: buscando solo por la clase, «Guardar pick» guardaba la otra línea */
  function lin(j) { return j.l == null ? '' : String(j.l); }
  function misma(a, b) { return !!a && !!b && a.id === b.id && lin(a) === lin(b); }
  /* el hándicap dicho como se compra en Kalshi: {t: «Pistons no gana por 6 o más», s: «Thunder +5.5»}; las demás jugadas ya se entienden solas */
  function claro(j, c) {
    var m = /^([MP])([LV])$/.exec(j.id || ''); if (!m || !(j.l > 0) || !c) return { t: j.n, s: '' };
    var n = Math.ceil(j.l), L = esc(c.local), V = esc(c.visita), eq = m[2] === 'L' ? L : V, otro = m[2] === 'L' ? V : L;
    return m[1] === 'P' ? { t: otro + ' no gana por ' + n + ' o más', s: eq + ' +' + j.l } : { t: eq + ' gana por ' + n + ' o más', s: eq + ' −' + j.l };
  }
  function falla(p) { return 'falla ' + (100 - pc(p)) + ' de 100'; }
  function seCalifica(id) { return calificar(id, null, 1, 0) !== null; }
  /* EE. UU.: marcador final del local (sL) y la visita (sV); l = la línea (siempre .5 en Kalshi; si es entera y empata, se devuelve) */
  function calificarUS(id, l, sL, sV) {
    sL = +sL; sV = +sV; if (!isFinite(sL) || !isFinite(sV)) return null; l = +l; var t = sL + sV, m = sL - sV, r = function (x) { return x > 0 ? 'ganado' : x < 0 ? 'perdido' : 'push'; };
    switch (id) {
      case 'L': return r(m); case 'V': return r(-m);
      case 'M': return r(t - l); case 'N': return r(l - t);
      case 'ML': return r(m - l); case 'MV': return r(-m - l);
      case 'PL': return r(m + l); case 'PV': return r(-m + l);
      case 'GL': return r(sL - l); case 'GV': return r(sV - l);
      case 'UL': return r(l - sL); case 'UV': return r(l - sV);
    }
    return null;
  }
  /* centavos → cuota americana (la que guarda Mis picks) */
  function americana(c) { if (!(c > 0 && c < 100)) return null; var d = 100 / c; return d >= 2 ? Math.round((d - 1) * 100) : -Math.round(100 / (d - 1)); }

  /* ---------- marcador más probable (Poisson con el ajuste de marcadores bajos, rho −0.06 como el robot) ---------- */
  function poi(l, k) { var p = Math.exp(-l); for (var i = 1; i <= k; i++) p *= l / i; return p; }
  function marcadores(lL, lV) {
    var rho = -0.06, M = [], s = 0, i, j;
    for (i = 0; i <= 7; i++) { M[i] = []; for (j = 0; j <= 7; j++) {
      var t = 1; if (i === 0 && j === 0) t = 1 - lL * lV * rho; else if (i === 0 && j === 1) t = 1 + lL * rho; else if (i === 1 && j === 0) t = 1 + lV * rho; else if (i === 1 && j === 1) t = 1 - rho;
      M[i][j] = Math.max(0, poi(lL, i) * poi(lV, j) * t); s += M[i][j]; } }
    for (i = 0; i <= 7; i++) for (j = 0; j <= 7; j++) M[i][j] /= s;
    return M;
  }

  /* ---------- la temporada de cada equipo (partidos ya jugados de esta competencia) ---------- */
  function temporada(nombre, ctx) {
    var l = []; try { l = (ctx.terminados || []).filter(function (m) { return (ctx.mismo(m.local, nombre) || ctx.mismo(m.visita, nombre)) && m.golesLocal != null && m.golesVisita != null; }); } catch (e) { }
    if (l.length < 3) return null;
    var o = { n: l.length, gf: 0, gc: 0, pts: 0, cs: 0, o25: 0, bt: 0 };
    l.forEach(function (m) { var L = ctx.mismo(m.local, nombre), f = +(L ? m.golesLocal : m.golesVisita), c = +(L ? m.golesVisita : m.golesLocal);
      o.gf += f; o.gc += c; o.pts += f > c ? 3 : f === c ? 1 : 0; if (c === 0) o.cs++; if (f + c > 2.5) o.o25++; if (f >= 1 && c >= 1) o.bt++; });
    return o;
  }

  /* ---------- CSS: fino, líneas delgadas, con los colores del tema que tenga puesto ---------- */
  var CSS = '' +
    '.body .tabs.pvTabs{display:flex!important;gap:22px!important;background:none!important;border:0!important;border-bottom:1px solid var(--line)!important;border-radius:0!important;padding:0 2px!important;margin:4px 0 14px!important;overflow-x:auto;scrollbar-width:none;box-shadow:none!important}' +
    '.body .tabs.pvTabs::-webkit-scrollbar{display:none}' +
    '.body .tabs.pvTabs .tb{background:none!important;border:0!important;border-bottom:2px solid transparent!important;border-radius:0!important;box-shadow:none!important;color:var(--mut)!important;font-size:14px!important;font-weight:500!important;padding:11px 0!important;min-height:44px;animation:none!important}' +
    '.body .tabs.pvTabs .tb.on{color:var(--hot)!important;border-bottom-color:var(--hot)!important;font-weight:600!important;background:none!important}' +
    '.pvW{font-variant-numeric:tabular-nums;color:var(--txt)}' +
    '.pvW .pvSec{margin:26px 0 0}.pvW .pvSec:first-child{margin-top:6px}' +
    '.pvW .pvEt{display:flex;justify-content:space-between;gap:10px;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--mut);margin:0 0 10px;font-weight:500}' +
    '.pvW .pvEt small{letter-spacing:0;text-transform:none;font-size:12px;color:var(--mut2)}' +
    '.pvW .pvNota[data-lt-turno]{font-size:13.5px;color:var(--mut);margin:12px 0 0;padding-top:12px;border-top:1px solid var(--line2)}' +
    '.pvW .pvHr{display:flex;align-items:center;justify-content:flex-end;gap:10px;font-size:11.5px;color:var(--mut2);margin:0 2px 6px;line-height:1.4}.pvW .pvHr[hidden]{display:none}.pvW .pvHr.vieja{justify-content:space-between;color:#E9B44C}.pvW .pvHr button{flex:0 0 auto;min-height:32px;padding:0 12px;border-radius:9px;border:1px solid #E9B44C!important;background:transparent!important;color:#E9B44C!important;font:inherit;font-weight:500}' +
    '.pvW .pvNota{font-size:12px;color:var(--mut2);line-height:1.5;margin:8px 0 0}' +
    /* la jugada */
    '.pvJug{display:flex;align-items:center;gap:16px}' +
    '.pvAro{position:relative;width:118px;height:118px;flex:none}.pvAro svg{width:118px;height:118px;display:block}' +
    '.pvAro .bg{stroke:var(--line2)}.pvAro .fg{stroke:var(--hot);transition:stroke-dasharray .9s ease}' +
    '.pvAro.si .fg{stroke:var(--good)}.pvAro.no .fg{stroke:var(--mut2)}' +
    '.pvAro .c{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}' +
    '.pvAro .c b{font-size:34px;font-weight:300;line-height:1}.pvAro .c b small{font-size:14px;color:var(--mut)}.pvAro .c span{font-size:10px;color:var(--mut);margin-top:4px}' +
    '.pvJug .t{flex:1;min-width:0}.pvJug .k{font-size:12px;letter-spacing:.14em;color:var(--mut)}' +
    '.pvJug h3{font-size:20px;font-weight:500;line-height:1.2;margin:4px 0 0;color:var(--txt);letter-spacing:0;text-transform:none;border:0!important;padding:0!important;background:none!important}.pvJug h3::before,.pvJug h3::after{display:none!important}' +
    '.pvJug .s{font-size:12.5px;color:var(--mut);margin-top:8px;line-height:1.4}' +
    '.pvEst{display:inline-flex;align-items:center;gap:6px;font-size:12px;border:1px solid currentColor;border-radius:999px;padding:3px 10px;margin-top:8px}' +
    '.pvEst i{width:6px;height:6px;border-radius:50%;background:currentColor}.pvEst.si{color:var(--good)}.pvEst.es,.pvEst.casi{color:var(--hot)}.pvEst.no{color:var(--mut)}' +
    '.pvAviso{margin:14px 0 0;padding:10px 12px;border:1px solid var(--hot);border-radius:10px;font-size:12.5px;line-height:1.45;color:var(--hot)}' +
    '.pvTres{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:11px 0;text-align:center;margin-top:16px}' +
    '.pvTres>div{padding:0 4px;min-width:0}.pvTres>div+div{border-left:1px solid var(--line)}' +
    '.pvTres small{display:block;font-size:12px;letter-spacing:.04em}.pvTres .g small{color:var(--hot)}.pvTres .s small{color:var(--good)}.pvTres .v small{color:var(--pvV,var(--acc2,var(--acc)))}' +
    '.pvTres b{display:block;font-size:13.5px;font-weight:500;margin-top:3px;line-height:1.25;overflow-wrap:anywhere}.pvTres span{display:block;font-size:12px;color:var(--mut);margin-top:2px}.pvTres .nada b,.pvTres .nada span{color:var(--mut2)}' +
    /* opiniones */
    '.pvOp{position:relative;height:50px;margin-top:4px}.pvOp .ln{position:absolute;left:0;right:0;top:23px;height:2px;background:var(--line2);border-radius:1px}' +
    '.pvOp .tr{position:absolute;top:23px;height:2px;background:var(--hot)}' +
    '.pvOp .mk{position:absolute;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;font-size:12px;white-space:nowrap}' +
    '.pvOp .mk.a{top:0;color:var(--hot)}.pvOp .mk.a i{width:9px;height:9px;border-radius:50%;background:var(--hot);margin-top:5px}' +
    '.pvOp .mk.b{top:19px;color:var(--mut)}.pvOp .mk.b i{width:9px;height:9px;border-radius:50%;border:2px solid var(--mut);background:var(--bg);margin-bottom:3px}' +
    '.pvOp .e{position:absolute;top:31px;font-size:12px;color:var(--mut2)}' +
    '.pvOk{color:var(--good)}.pvMal{color:var(--bad)}' +
    /* razones */
    '.pvRz{display:grid;grid-template-columns:minmax(0,1fr) 108px;row-gap:11px;column-gap:10px;align-items:center;font-size:13.5px;line-height:1.35}' +
    '.pvRz .b{display:flex;height:4px}.pvRz .b>div{flex:1;display:flex}.pvRz .b>i{width:1px;background:var(--line2)}' +
    '.pvRz .b .f{width:70%;height:4px;background:var(--good);border-radius:0 2px 2px 0}.pvRz .b .k{width:70%;height:4px;background:var(--bad);border-radius:2px 0 0 2px;margin-left:auto}' +
    '.pvRzP{display:flex;justify-content:flex-end;font-size:12px;color:var(--mut2);margin-top:8px}.pvRzP span{width:54px;text-align:center}' +
    '.pvLs{list-style:none;margin:0;padding:0}.pvLs li{padding:8px 0;border-bottom:1px solid var(--line);font-size:13px;line-height:1.4}.pvLs li:last-child{border-bottom:0}' +
    '.pvCorto{margin-top:16px;font-size:14.5px;line-height:1.55}.pvCorto b{font-weight:600}' +
    '.pvMas{display:flex;justify-content:space-between;align-items:center;gap:10px;border-top:1px solid var(--line);margin-top:18px;padding-top:12px}' +
    '.pvMas small{display:block;font-size:12px;color:var(--mut)}.pvMas b{font-size:14px;font-weight:500}' +
    '.pvLink{background:none!important;box-shadow:none!important;border:0!important;color:var(--hot)!important;font:inherit;font-size:13.5px;min-height:44px;padding:0 2px;cursor:pointer;white-space:nowrap}' +
    '.pvBar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:18px;padding:11px 11px 11px 15px;border:1px solid var(--line2);border-radius:16px;background:var(--bg1)}' +
    '.pvBar small{display:block;font-size:12px;color:var(--mut);line-height:1.35}.pvBar b{font-size:15px;font-weight:600}.pvBar b small{display:inline;font-weight:400}' +
    '.pvBtn{min-height:44px;padding:0 16px;border:0;border-radius:12px;background:var(--hot);color:var(--hotTx,#111);font:inherit;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap}.pvBtn[disabled]{opacity:.55}' +
    /* jugadas */
    '.pvFil{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 0 6px}.pvFil::-webkit-scrollbar{display:none}' +
    '.pvFil button{flex:none;min-height:34px;padding:0 13px;border-radius:999px;border:1px solid var(--line2)!important;background:none!important;box-shadow:none!important;color:var(--mut)!important;font:inherit;font-size:12.5px;cursor:pointer}' +
    /* !important: el tema Oro negro pinta de dorado todos los botones (futbol.html) y salían los cinco como escogidos */
    '.pvFil button.on{background:var(--hot)!important;border-color:var(--hot)!important;color:var(--hotTx,#111)!important}' +
    '.pvJl{display:grid;grid-template-columns:minmax(0,1fr) auto 52px;gap:10px;align-items:center;padding:11px 0;border-bottom:1px solid var(--line)}' +
    '.pvJl .n{font-size:14px;font-weight:500;line-height:1.3}.pvJl .n small{display:block;font-size:12px;font-weight:400;color:var(--mut);margin-bottom:2px}.pvJl .n em{font-style:normal;color:var(--good)}' +
    '.pvJl .p{text-align:right;font-size:16px;font-weight:600}.pvJl .p small{display:block;font-size:12px;font-weight:400;color:var(--mut)}' +
    '.pvChip{display:inline-flex;align-items:center;gap:5px;font-size:12px;border:1px solid currentColor;border-radius:999px;padding:2px 8px;white-space:nowrap}.pvChip i{width:5px;height:5px;border-radius:50%;background:currentColor}' +
    '.pvTres>div{cursor:pointer}.pvTres>div[aria-expanded="true"]{box-shadow:inset 0 0 0 1px #F0CE6B}.pvTres .q small,.pvMs.q>b{color:#F0A35E}.pvMs{border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin:10px 0}.pvMs:not([hidden])~.pvTq{display:none}.pvMs[hidden]{display:none}.pvMs>b{font-weight:500;font-size:14px}.pvMs.g>b{color:var(--hot)}.pvMs.v>b{color:var(--pvV,var(--acc2,var(--acc)))}.pvMs p{margin:5px 0 0;font-size:13.5px;line-height:1.42;color:var(--mut)}' +
    '.ltP .pvCara b{color:#FFB224!important;font-weight:500!important}' +
    '.pvBtS{background:transparent!important;color:var(--mut)!important;border:1px solid var(--line)!important}.pvAl{color:var(--mut)}.pvJl.ova{background:rgba(61,220,140,.07);box-shadow:-10px 0 0 rgba(61,220,140,.07),10px 0 0 rgba(61,220,140,.07)}' +
    '.pvChip.al{color:var(--good)}.pvChip.me{color:var(--hot)}.pvChip.ba{color:var(--mut)}' +
    '.pvGr{display:grid;grid-template-columns:30px repeat(4,minmax(0,1fr));gap:3px;font-size:12px}' +
    '.pvGr>span{display:flex;align-items:center;justify-content:center;min-height:30px;color:var(--mut)}.pvGr>b{display:flex;align-items:center;justify-content:center;min-height:30px;border-radius:6px;background:var(--bg1);font-weight:400}' +
    '.pvGr>b.t1{background:var(--hot);color:var(--hotTx,#111);font-weight:600}.pvGr>b.t2{outline:1px solid var(--hot);color:var(--hot)}' +
    '.pvGx{display:grid;grid-template-columns:1fr 1fr;border-top:1px solid var(--line);padding-top:10px;margin-top:12px}.pvGx div+div{text-align:right}.pvGx small{display:block;font-size:12px;color:var(--mut)}.pvGx b{font-size:22px;font-weight:300}' +
    /* barras de la temporada */
    '.pvCm{margin-bottom:13px}.pvCm .r{display:flex;justify-content:space-between;align-items:baseline;font-size:13px}.pvCm .r span{font-size:12px;color:var(--mut);text-align:center;padding:0 6px}.pvCm .r b{font-weight:400;color:var(--mut)}.pvCm .r b.w{font-weight:600;color:var(--txt)}' +
    '.pvCm .bb{display:flex;gap:4px;margin-top:6px;height:3px}.pvCm .bb>div{flex:1;background:var(--bg1);border-radius:2px;display:flex}.pvCm .bb>div:first-child{justify-content:flex-end}' +
    '.pvCm .bb i{display:block;height:3px;border-radius:2px;background:var(--line2)}.pvCm .bb i.wl{background:var(--hot)}.pvCm .bb i.wv{background:var(--pvV,var(--acc2,var(--acc)))}' +
    '.pvEq{display:flex;justify-content:space-between;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:var(--mut);margin:0 0 12px}.pvEq .l{color:var(--hot)}.pvEq .v{color:var(--pvV,var(--acc2,var(--acc)))}' +
    /* lo movido de la pantalla de antes: más fino, sin cajas gruesas */
    '.pvW .v4Caja{background:none!important;border:0!important;border-radius:0!important;padding:0!important}' +
    '.pvW .fcard{background:none!important;border:0!important;border-bottom:1px solid var(--line)!important;border-radius:0!important;padding:10px 0!important;box-shadow:none!important}' +
    '.pvW details.comoLee{margin-top:18px}' +
    '.pvCarg{font-size:13px;color:var(--mut);padding:10px 0}' +
    /* cabecera como la pantalla Hoy (20-dic-2026): hora y liga, barra de 3 colores y los % */
    '.pvHead{padding:4px 2px 2px;color:var(--txt);font-variant-numeric:tabular-nums}' +
    '.pvHead .cu{text-align:center;font-size:14px;color:var(--mut);line-height:1.35}.pvHead .cu b{color:var(--txt);font-weight:600}.pvHead .cu .vv{color:var(--bad)}' +
    '.pvHead .an{text-align:center;font-size:12.5px;color:var(--mut);margin-top:10px}.pvHead .an[hidden]{display:none}.pvHead .an+.br{margin-top:8px}' +
    '.pvHead .br{display:flex;gap:4px;height:11px;margin-top:14px}.pvHead .br i{display:block;border-radius:2px;min-width:4px;transform-origin:left;animation:pvCrece .8s ease both}' +
    '.pvHead .br i:first-child{border-radius:6px 2px 2px 6px;background:var(--hot)}.pvHead .br i:nth-child(2){background:var(--line2);background:#6B6250}.pvHead .br i:last-child{border-radius:2px 6px 6px 2px;background:var(--pvV,var(--acc2,var(--acc)))}' +
    '@keyframes pvCrece{from{transform:scaleX(0)}}@media (prefers-reduced-motion:reduce){.pvHead .br i{animation:none}}' +
    '.pvHead .ps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin-top:10px}.pvHead .ps div{min-width:0}.pvHead .ps div:nth-child(2){text-align:center}.pvHead .ps div:last-child{text-align:right}' +
    '.pvHead .ps b{display:block;font-size:30px;font-weight:600;line-height:1.05;letter-spacing:-.01em}.pvHead .ps span{display:block;font-size:15px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.pvHead .fu{text-align:center;font-size:12px;color:var(--mut2);margin-top:8px}' +
    '.pvHead .br.dos i:nth-child(2){border-radius:2px 6px 6px 2px;background:var(--pvV,var(--acc2,var(--acc)))}.pvHead .ps.dos{grid-template-columns:1fr 1fr}.pvHead .ps.dos div:last-child{text-align:right}';
  /* ---------- DISEÑO «Noche color» (21-dic-2026, escogido por Osvaldo): el estilo de la portada en Decidir, Jugadas y Números. Va encima de Noche:
     interior.js pone html[data-col] además de data-ui="noche". Equipos y la lista de juegos se quedan como en Noche. Solo cambia cómo se ve.
     Lo que solo sale aquí (.pvBs, .pvIc, .pvBl, .pvU5) está escondido en los demás diseños. ---------- */
  var K = 'html[data-col] ', TJ = 'background:var(--bg1)!important;border:1px solid var(--line2)!important;border-radius:20px!important;padding:16px!important;';
  CSS += '.pvBs,.pvIc,.pvBl,.pvU5{display:none}' +
    'html[data-col]{--dep:#F0CE6B;--otro:#7D8FB3;--pI:var(--dep);--pD:var(--otro)}html[data-col][data-app="fut"]{--dep:#3DD68C;--otro:#7FB7FF}html[data-col][data-app="nba"]{--dep:#FF8A3D;--otro:#7D8FB3}html[data-col][data-app="nhl"]{--dep:#7FB7FF;--otro:#C98A5B}html[data-col][data-app="nfl"]{--dep:#D79D70;--otro:#7D8FB3}' +
    /* el color del deporte es del favorito; --pI = el equipo de la izquierda, --pD = el de la derecha */
    K + '[data-pv-fav="i"]{--pI:var(--dep);--pD:var(--otro)}' + K + '[data-pv-fav="d"]{--pI:var(--otro);--pD:var(--dep)}' +
    K + '.game.open,' + K + '.game.open>.body{background:#0A0908!important}' +
    K + '.pvHead .br{height:12px;margin-top:10px}' + K + '.pvHead .br i,' + K + '.pvHead .br i:first-child,' + K + '.pvHead .br i:last-child{border-radius:12px}' +
    K + '.pvHead .br i:first-child{background:var(--pI)}' + K + '.pvHead .br i:last-child,' + K + '.pvHead .br.dos i:nth-child(2){background:var(--pD);border-radius:12px}' +
    K + '.pvHead .ps b{font-size:36px}' + K + '[data-pv-fav="i"] .pvHead .ps div:first-child b{color:var(--dep)}' + K + '[data-pv-fav="d"] .pvHead .ps div:last-child b{color:var(--dep)}' +
    K + '.game.open>.head .gnLp{display:none!important}' +   /* el % ya sale grande abajo */
    /* 22-dic-2026: al abrir un partido, los dos equipos grandes y cada % debajo del suyo */
    K + '.game.open>.head:has(.eq>.ab){grid-template-columns:repeat(3,minmax(0,1fr))!important;padding:18px 8px 0!important}' +
    K + '.game.open>.head:has(.eq>.ab) .crestpair>.eq:first-child,html[data-col] .game.open>.head:has(.eq>.ab) .crestpair>.eq:last-child{justify-self:center!important;align-items:center!important;text-align:center!important}' +
    K + '.game.open>.head:has(.eq>.ab) .eq>img{width:84px!important;height:84px!important;margin:0 0 8px!important}' +
    K + '.game.open>.head .eq>.ab{display:none!important}' +
    K + '.game.open>.head .eq>.rc{font-size:14px!important}' +
    K + '.pvHead{display:flex;flex-direction:column;padding-top:6px}' +
    K + '.pvHead .ps,html[data-col] .pvHead .ps.dos{order:1;margin-top:0;grid-template-columns:repeat(3,minmax(0,1fr));align-items:end}' +
    K + '.pvHead .ps.dos div:last-child{grid-column:3}' +
    K + '.pvHead .ps div,html[data-col] .pvHead .ps div:last-child,html[data-col] .pvHead .ps.dos div:last-child{display:flex;flex-direction:column-reverse;text-align:center}' +
    K + '.pvHead .ps span{font-size:17px;font-weight:600;color:var(--txt);white-space:normal;line-height:1.15;margin-bottom:3px}' +
    K + '.pvHead .ps b{font-size:42px;font-weight:700}' +
    K + '.pvHead .ps:not(.dos) div:nth-child(2) span{font-size:14px;font-weight:400;color:var(--mut)}' +
    K + '.pvHead .ps:not(.dos) div:nth-child(2) b{font-size:26px;color:var(--mut)}' +
    K + '.pvHead .an{order:0;margin:0 0 6px}' +
    K + '.pvHead .br{order:2;margin-top:12px}' +
    K + '.pvHead .fu{order:3;font-size:13px;color:var(--mut);margin-top:9px}' +
    /* pestañas en pastilla */
    K + '.body .tabs.pvTabs{gap:3px!important;background:var(--bg1)!important;border:1px solid var(--line2)!important;border-radius:14px!important;padding:4px!important;margin:14px 0!important}' +
    K + '.body .tabs.pvTabs .tb{flex:1 0 auto!important;border:0!important;border-radius:10px!important;min-height:42px!important;padding:0 8px!important;font-size:13px!important}' +
    K + '.body .tabs.pvTabs .tb.on{background:#F0CE6B!important;color:#14110A!important;box-shadow:none!important}' +
    /* tarjetas */
    K + '[data-pv-dec] .pvSec,' + K + '[data-pv-nums] .pvSec,' + K + '[data-pv-jug],' + K + '[data-pv-dec] .pvCorto,' + K + '[data-pv-dec] .pvMas,' + K + '[data-pv-marc]{' + TJ + 'margin:12px 0 0!important}' +
    K + '[data-pv-jug]{margin-top:0!important}' + K + '[data-pv-dec] .pvBar{margin-top:12px;border-radius:20px;padding:14px 14px 14px 16px;border-color:#5A4A1F}' +
    K + '[data-pv-nums] details.comoLee{margin-top:12px}' + K + '[data-pv-nums] .v4Caja{margin:0!important}' +
    /* Decidir */
    K + '.pvAro .bg,' + K + '.pvAro .fg{stroke-width:9}' + K + '.pvAro .c b{font-weight:500}' + K + '.pvJug h3{font-size:21px;font-weight:600;border:0!important}' + K + '[data-pv-dec] .ovaLiga{margin:12px 0 0!important;border-radius:20px!important}' + K + '.pvBar small b{font-size:inherit}' + K + '.pvJug .k{color:#F0CE6B}' +
    K + '.pvTres{gap:8px;border:0;padding:0;margin-top:12px}' + K + '.pvTres>div{background:var(--bg1);border:1px solid var(--line2)!important;border-radius:16px;padding:12px 6px}' +
    K + '.pvTres b{font-weight:600}' +
    '.pvTres.n2{grid-template-columns:repeat(2,minmax(0,1fr))}.pvTres.n1{grid-template-columns:minmax(0,1fr)}.pvTres.n1>div{display:flex;align-items:baseline;gap:10px;text-align:left}.pvTres.n1 small{flex:none}.pvTres.n1 b{flex:1;min-width:0;margin:0!important}.pvTres.n1 span{flex:none;margin:0}.pvTres.n1 span::after{content:"▾";margin-left:8px;color:var(--mut2)}.pvTres.n1>div[aria-expanded="true"] span::after{content:"▴"}' +
    K + '.pvTres.n1>div{padding:12px 16px}' +
    K + '.pvOp{display:none}' + K + '.pvBs{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;font-size:14px}' +
    '.pvBs i{display:block;height:9px;border-radius:9px;background:#0A0908}.pvBs i u{display:block;height:9px;border-radius:9px;transform-origin:left;animation:pvCrece .8s ease both}.pvBs b{font-weight:600}' +
    '.pvBs .me{background:#F0CE6B}.pvBs .mo{background:var(--dep)}' +
    K + '.pvRz{grid-template-columns:minmax(0,1fr);row-gap:12px;font-size:14px}' + K + '.pvRz>.b,' + K + '.pvRzP{display:none}' + K + '.pvRz>span{display:grid;grid-template-columns:24px minmax(0,1fr);gap:10px}' + K + '.pvRz>span.en{color:#F0A08C}' +
    K + '.pvIc{display:block;font-style:normal}' +
    /* Jugadas: filas finas con su barra */
    K + '.pvJl{row-gap:8px;padding:12px 0}' + K + '.pvBl{display:block;grid-column:1/-1;height:6px;border-radius:6px;background:var(--bg1)}' + K + '.pvBl i{display:block;height:6px;border-radius:6px;background:#6B6250}' +
    K + '.pvBl.al i{background:var(--good)}' + K + '.pvBl.me i{background:#F0CE6B}' + K + '.pvJl .p.al{color:var(--good)}' + K + '.pvJl .p.me{color:#F0CE6B}' +
    K + '.pvGr>b{background:#0A0908}' + K + '.pvGr>b.t1{background:#F0CE6B}' +
    /* Números */
    K + '.pvCm{margin-bottom:16px}' + K + '.pvCm .r b{font-size:18px;min-width:52px}' + K + '.pvCm .r b:last-child{text-align:right}' + K + '.pvCm .r span{font-size:13px}' +
    K + '.pvCm .bb,' + K + '.pvCm .bb i{height:9px;border-radius:9px}' + K + '.pvCm .bb>div{background:#0A0908;border-radius:9px}' +
    K + '.pvCm .bb>div:first-child i{background:var(--pI);opacity:.42}' + K + '.pvCm .bb>div:last-child i{background:var(--pD);opacity:.42}' + K + '.pvCm .bb i.wl,' + K + '.pvCm .bb i.wv{opacity:1!important}' +
    K + '.pvEq .l{color:var(--pI)}' + K + '.pvEq .v{color:var(--pD)}' +
    K + '.pvPl>summary{list-style:none;margin:0;align-items:center;min-height:28px;cursor:pointer}.pvPl>summary::-webkit-details-marker{display:none}.pvPl>summary::after{content:"▾";font-size:14px;letter-spacing:0;color:#F0CE6B;transition:transform .2s}.pvPl[open]>summary::after{transform:rotate(180deg)}.pvPl[open]>summary{margin-bottom:12px!important}' + K + '.pvPl>summary small{margin-left:8px}' +
    K + '.pvU5{display:block}.pvU5 .gs{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:14px}.pvU5 .bs{position:relative;display:flex;align-items:flex-end;gap:5px;height:130px}' +
    '.pvU5 .bs>i{flex:1;min-width:0;display:flex;align-items:flex-end;justify-content:center;border-radius:7px;padding-bottom:6px;box-sizing:border-box;font-style:normal;font-size:13px;font-weight:600;color:#14110A;transform-origin:bottom;animation:pvSube .7s ease both}' +
    '.pvU5 .bs>i.no{color:#F7F2E7;background:var(--line2)!important}.pvU5 .bs>u{position:absolute;left:0;right:0;border-top:2px dashed #F0CE6B}.pvU5 .g0 .bs>i{background:var(--pI)}.pvU5 .g1 .bs>i{background:var(--pD)}' +
    '.pvU5 p{margin:10px 0 0;font-size:13px;line-height:1.4}.pvU5 p small{display:block;font-size:12.5px;color:var(--mut)}.pvU5 .pvEt small{color:#F0CE6B}' +
    '@keyframes pvSube{from{transform:scaleY(0)}}@media (prefers-reduced-motion:reduce){.pvU5 .bs>i,.pvBs i u{animation:none}}';
  /* el lector (lector.js): fino, sin cajas de más */
  CSS += '.ltE{display:flex;align-items:center;gap:9px;font-size:15px;margin:0 0 9px;color:var(--mut)}.ltE i{width:10px;height:10px;border-radius:50%;background:currentColor;flex:none}.ltE.si{color:#3DD68C}.ltE.es{color:#FFB224}.ltE.no{color:var(--mut)}' +
    (root.OVAMuse ? root.OVAMuse.CSS : '') + '.agT{margin:0 0 4px!important;font-size:19px!important;font-weight:500!important;letter-spacing:0!important;text-transform:none!important}.agH{margin:12px 0 0;padding-top:14px;border-top:1px solid var(--line2);font-size:15.5px;line-height:1.45;color:var(--txt)}.rzM{margin-top:16px}' +
    '.ltV1{font-size:29px;line-height:1.15;font-weight:300;margin:0 0 4px;color:var(--txt)}.ltV2{font-size:16.5px;line-height:1.4;margin:0;color:var(--txt)}.ltV2 b{color:#F0CE6B;font-weight:500}.ltV3{font-size:15px;line-height:1.45;margin:10px 0 0;color:#D9CFB8;text-wrap:pretty}.ltL{font-size:20px;line-height:1.34;margin:0;color:var(--txt);text-wrap:pretty}.ltS{font-size:14.5px;line-height:1.45;color:var(--mut);margin:9px 0 0}.ltS b{color:var(--txt);font-weight:500}.ltJ{font-size:20.5px;line-height:1.24;font-weight:500;margin:4px 0 2px;color:var(--txt);text-wrap:balance}.ltJ .ltK{color:#F0CE6B}' +
    '.ltP{border-top:1px solid var(--line2);margin-top:14px;padding-top:11px;font-size:14.5px;line-height:1.45}.ltP p{margin:0}.ltP p+p{margin-top:5px}.ltP b{color:#FF8A7F;font-weight:500}.ltP .m,.ltT .m,.ltU .m{color:var(--mut)}' +
    '.ltR{display:grid;grid-template-columns:26px minmax(0,1fr);gap:2px 10px;font-size:15px;line-height:1.42}.ltR small{display:block;font-size:13px;color:var(--mut);margin-top:1px}.ltR+.ltR{border-top:1px solid var(--line2);margin-top:12px;padding-top:12px}' +
    '.ltC>summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;min-height:28px;font-size:15.5px;color:#F0CE6B}.ltC>summary::-webkit-details-marker{display:none}.ltC>summary::after{content:"▾";transition:transform .2s}.ltC[open]>summary::after{transform:rotate(180deg)}' +
    '.ltT{margin-top:18px;font-size:15px;line-height:1.5}.pvW .ltT h4{font-size:15px;font-weight:500;margin:0 0 4px;color:var(--txt);letter-spacing:0;text-transform:none;border:0}.ltT p{margin:0;color:#D9CFB8}.ltT p.n{margin-top:8px}.ltT p.m{margin-top:8px;font-size:13px}.ltT a{color:#F0CE6B;white-space:nowrap}' +
    '.ltQ{border-top:1px solid var(--line2)}.ltQ summary{list-style:none;cursor:pointer;min-height:46px;display:flex;align-items:center;justify-content:space-between;gap:10px;color:var(--txt)}.ltQ summary::-webkit-details-marker{display:none}.ltQ summary::after{content:"+";color:#F0CE6B;font-size:20px}.ltQ[open] summary::after{content:"−"}.ltQ p{padding:0 0 13px}' +
    '.ltG{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:2px 0 16px}.pvW .ltG button{min-height:46px;margin:0!important;padding:6px 8px!important;border-radius:14px!important;border:1px solid var(--line2)!important;background:none!important;color:var(--txt)!important;font-family:inherit;font-size:14.5px!important;font-weight:400!important;box-shadow:none!important;width:auto!important}.pvW .ltG button.on{background:#F0CE6B!important;border-color:#F0CE6B!important;color:#14110A!important}' +
    '.ltB{display:flex;gap:3px;height:8px}.ltB i{border-radius:8px;background:#6B6250;transition:flex .35s ease}.ltB i:first-child{background:var(--pI,#3DD68C)}.ltB i:last-child{background:var(--pD,#7FB7FF)}.ltN{display:flex;justify-content:space-between;gap:8px;font-size:14px;color:var(--mut);margin-top:9px}.ltN b{font-weight:400;color:var(--txt);font-size:17px}' +
    '.ltY{display:flex;justify-content:space-between;gap:12px;align-items:baseline;border-top:1px solid var(--line2);margin-top:13px;padding-top:11px;font-size:14.5px;color:var(--mut)}.ltY b{font-weight:300;font-size:22px;color:#F0CE6B}' +
    '.ltF{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr) minmax(0,1fr);gap:8px;align-items:baseline;padding:8px 0;border-top:1px solid var(--line2)}.ltF.h{border:0;padding-top:0}.ltF b{font-weight:300;font-size:19px}.ltF.h b{font-size:15.5px;font-weight:500}.ltF.h small{display:block;font-size:13px;font-weight:400;color:var(--mut)}.ltF b:last-child{text-align:right}.ltF span{text-align:center;font-size:13.5px;color:var(--mut)}' +
    '.ltD{border-top:1px solid var(--line2);padding-top:12px;margin-top:4px}.ltD>p{margin:0 0 10px;font-size:13.5px;color:var(--mut)}.ltW{display:grid;grid-template-columns:1fr 1fr;gap:20px}.ltW small{display:block;font-size:14px;margin-bottom:6px}.ltH{display:grid;grid-template-columns:52px minmax(0,1fr) 26px;gap:7px;align-items:center;font-size:13px;color:var(--mut);margin-top:6px}.ltH i{height:5px;border-radius:5px;background:#0A0908}.ltH u{display:block;height:5px;border-radius:5px}.ltW .i u{background:var(--pI,#3DD68C)}.ltW .d u{background:var(--pD,#7FB7FF)}.ltH b{font-weight:400;color:var(--txt);text-align:right}' +
    '.ltLn{grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;gap:12px}.ltPi{font-size:13px;line-height:1.4;color:var(--mut)}.pvW .ltMas{flex:none;width:44px!important;height:36px!important;min-height:36px!important;margin:0!important;padding:0!important;border:1px solid var(--line2)!important;border-radius:12px!important;background:none!important;box-shadow:none!important;color:#F0CE6B!important;font-size:16px!important;font-weight:400!important}.pvW .ltMas.on{background:#F0CE6B!important;color:#14110A!important}' +
    '.ltX{border:1px solid var(--line2);border-radius:16px;background:var(--bg1);padding:12px 14px;margin:0 0 6px}.ltX .ltS{margin:0}.ltX.fijo{position:sticky;top:calc(var(--barra,64px) + 4px);z-index:4;border-color:#5A4A1F;box-shadow:0 10px 24px rgba(0,0,0,.6)}.ltX .pvLink{margin-top:4px}' +
    '.ltPf{font-size:16px;line-height:1.42;margin:0 0 16px;color:var(--txt)}.ltPf b{font-weight:500;color:#F0CE6B}.ltPe .ltH{grid-template-columns:62px minmax(0,1fr) 26px}.ltPe.us .ltH{grid-template-columns:58px minmax(0,1fr) 40px}' +
    '.ltCb{font-size:14.5px;line-height:1.45;margin:10px 0 0;padding-top:10px;border-top:1px solid var(--line2);color:#F0CE6B}.ltFn{border-top:1px solid var(--line2);margin-top:14px;padding-top:12px}.ltAg p+p{margin-top:11px}.ltAg p:not(.m){font-size:16px;color:var(--txt)}.ltN2{margin-top:18px;border-bottom:1px solid var(--line2)}.ltN2>.ltT:first-of-type{margin-top:4px}.ltN2>.ltT:last-child{padding-bottom:16px}' +
    '.pvW .ltV{display:inline-flex;align-items:center;gap:8px;min-height:44px;margin:14px 0 0!important;padding:0 16px!important;border:1px solid var(--line2)!important;border-radius:22px!important;background:none!important;box-shadow:none!important;color:#F0CE6B!important;font-family:inherit;font-size:14.5px!important;font-weight:400!important;width:auto!important}' +
    '.fi>summary .fiR{font-size:17px;line-height:1.3}.fi>summary .fiR small{display:block;font-size:14.5px;line-height:1.42;color:#D9CFB8;margin-top:4px}.fi3{display:flex;gap:5px;flex:none;margin:0 10px 0 auto;padding-left:12px}.fiD{margin-top:14px;border-top:1px solid var(--line2);padding-top:12px}.fiQ{color:var(--mut)}.ltR small.fiT{font-size:14px;line-height:1.42;color:#D9CFB8;margin-top:3px}' +
    '.ltU{display:flex;gap:16px;align-items:flex-start}.ltU>b{font-weight:300;font-size:38px;line-height:1;color:#F0CE6B}.ltU p{margin:0;font-size:15px;line-height:1.42}.ltU p.m{font-size:14px;margin-top:5px}@media (prefers-reduced-motion:reduce){.ltB i{transition:none}}';
  /* icono de una razón, por lo que dice (solo adorno) */
  function icono(t) {
    t = String(t || '').toLowerCase();
    return /portero|arquer/.test(t) ? '🥅' : /baja|falta|lesi|sin su|no juega/.test(t) ? '🚑' : /casa|local/.test(t) ? '🏠' : /visita|fuera|viaj/.test(t) ? '✈️' : /descans|seguid|noches|cansad/.test(t) ? '😴' : /recib|deja|defen|en 0|en cero/.test(t) ? '🧱' : /gol|mete|anota|punto|carrera|tir/.test(t) ? '🎯' : /gan[óoae]|racha|forma|victoria/.test(t) ? '🔥' : /pierd|perdi/.test(t) ? '📉' : /tabla|puesto|lugar/.test(t) ? '🏆' : '📌';
  }
  /* los últimos 5 de cada equipo contra la línea: l = [[nombre, [totales del más viejo al más nuevo]], …] ya en orden izquierda-derecha */
  function ultimos5(l, linea, unid, base0) {
    if (!l || l.some(function (x) { return x[1].length < 3; })) return '';
    linea = +linea > 0 ? +linea : null;
    var todos = l[0][1].concat(l[1][1]).concat(linea ? [linea] : []), max = Math.max.apply(null, todos), min = Math.min.apply(null, todos), b0 = base0 ? 0 : Math.max(0, min - (max - min) * 0.6 - 1), H = function (v) { return max > b0 ? 22 + 108 * (v - b0) / (max - b0) : 22; };
    var h = l.map(function (x, k) { var paso = linea ? x[1].filter(function (v) { return v > linea; }).length : 0;
      return '<div class="g' + k + '"><div class="bs">' + x[1].map(function (v) { return '<i class="' + (linea && !(v > linea) ? 'no' : '') + '" style="height:' + H(v).toFixed(0) + 'px">' + v + '</i>'; }).join('') + (linea ? '<u style="bottom:' + H(linea).toFixed(0) + 'px"></u>' : '') + '</div>' +
        '<p>' + esc(x[0]) + (linea ? '<small>' + paso + ' de ' + x[1].length + ' pasaron la línea</small>' : '') + '</p></div>'; }).join('');
    return '<section class="pvSec pvU5"><div class="pvEt"><span>' + mas1(unid) + ' en sus últimos ' + Math.max(l[0][1].length, l[1][1].length) + '</span>' + (linea ? '<small>- - línea ' + linea + '</small>' : '') + '</div>' +
      '<div class="pvNota" style="margin:0">Los de los dos equipos juntos, por juego. El de la derecha es el más reciente.</div><div class="gs">' + h + '</div>' +
      (b0 > 0 ? '<p class="pvNota">Las barras no empiezan en 0, para que se note la diferencia.</p>' : '') + '</section>';
  }
  function estilo() { var d = root.document; if (d.getElementById('pvCss')) return; var st = d.createElement('style'); st.id = 'pvCss'; st.textContent = CSS; d.head.appendChild(st); }

  function sec(et, html, extra) { return '<section class="pvSec"' + (extra || '') + '><div class="pvEt">' + et + '</div>' + html + '</section>'; }
  function aro(p, cls, abajo) {
    var L = 2 * Math.PI * 52, f = Math.max(0, Math.min(1, p)) * L;
    return '<div class="pvAro ' + (cls || '') + '"><svg viewBox="0 0 118 118" aria-hidden="true"><circle class="bg" cx="59" cy="59" r="52" fill="none" stroke-width="4"></circle>' +
      '<circle class="fg" cx="59" cy="59" r="52" fill="none" stroke-width="4" stroke-linecap="round" stroke-dasharray="' + f.toFixed(1) + ' ' + L.toFixed(1) + '" transform="rotate(-90 59 59)"></circle></svg>' +
      '<div class="c"><b>' + pc(p) + '<small>%</small></b><span>' + (abajo || 'sale ' + pc(p) + ' de 100') + '</span></div></div>';
  }

  /* ---------- lo que la app ya sabe del partido (mercado, modelo, nombres) ---------- */
  function contexto(p, eL, eV) {
    var G = root, c = { p: p, local: p.local, visita: p.visita, mod: null, f: null, ou: null, m: null, fuente: '', gL: null, gV: null,
      terminados: G.TERMINADOS || [], mismo: typeof G.mismoEquipo === 'function' ? G.mismoEquipo : function (a, b) { return a === b; } };
    try { var r = G.calcular(eL, eV); c.r = r; c.mod = [r.pL, r.pD, r.pV]; c.gL = r.lamL; c.gV = r.lamV; } catch (e) { }
    try { var m = typeof G.buscarMkF === 'function' ? G.buscarMkF(p) : null; if (m) { c.m = m; c.f = m.inv ? [m.g.r[2], m.g.r[1], m.g.r[0]] : m.g.r.slice(); c.ou = m.g.ou25 || null;
      c.fuente = m.src === 'pred' ? 'Polymarket' + (m.vivo ? ' en vivo' : '') : (typeof G.nomMk === 'function' ? G.nomMk(m) : 'Pinnacle');
      if (G.OVAPaso && G.OVAPaso.golesDe1x2) { var gm = G.OVAPaso.golesDe1x2(c.f[0], c.f[2], c.ou ? c.ou[0] : null); if (gm) { c.gL = gm.L; c.gV = gm.V; c.gMerc = true; } } } } catch (e) { }
    c.u = c.f || c.mod;   /* el % que manda: el del mercado; sin precio, el del modelo */
    if (c.u) { c.fi = c.u[0] >= c.u[2] ? 0 : 2; c.fav = c.fi === 0 ? c.local : c.visita; }
    try { c.ts = p.terminado ? 0 : (p.ts || (typeof G.tsJuegoF === 'function' ? G.tsJuegoF(p) : 0)); } catch (e) { c.ts = 0; }
    c.slug = (G.ESPN_SLUG && G.ESPN_SLUG[G.LIGA_ACTUAL]) || '';
    return c;
  }

  /* ---------- DECIDIR ---------- */
  function decidirBase(c) {
    /* lo que se pinta al momento (sin esperar la jugada): el favorito y las opiniones */
    return '<div class="pvW" data-pv-dec><div class="pvHr" data-pv-hora hidden></div><div data-pv-jug>' + jugadaEsperando(c) + '</div><div data-pv-op>' + opiniones(c, null) + '</div><div data-pv-resto></div></div>';
  }
  /* ---------- LA HORA DE LA ÚLTIMA LECTURA (25-dic-2026, pedida por Osvaldo) ----------
     A qué hora contestaron ESPN y Kalshi por última vez (pane._pvOk), no la hora en que se pintó. Con más de 5 minutos lo dice en ámbar y deja leer otra vez */
  var VIEJA = 3e5;
  function reloj12(t) { var d = new Date(t), h = d.getHours(); return (h % 12 || 12) + ':' + ('0' + d.getMinutes()).slice(-2) + (h < 12 ? ' a.m.' : ' p.m.'); }
  /* tope = desde cuándo es vieja (tenis: 1 hora, su precio lo lee un robot aparte); que = cómo empieza */
  function horaTxt(ok, ya, tope, que) {
    if (!ok) return null; var m = Math.floor((ya - ok) / 6e4); if (ya - ok < (tope || VIEJA)) return { t: (que || 'Leído') + ' a las ' + reloj12(ok), v: false };
    return { t: 'Lectura vieja: ' + reloj12(ok) + ', hace ' + (m < 60 ? m + ' min' : m < 120 ? '1 hora' : Math.floor(m / 60) + ' horas') + '. El precio pudo cambiar.', v: true };
  }
  function pintarHora(pane, c) {
    var e = pane.querySelector('[data-pv-hora]'); if (!e) return; var x = c.fin || c.ts && c.ts < Date.now() - 3e5 ? null : horaTxt(pane._pvOk, Date.now()), k; if (x && !x.v && pane._pvRaw && pane._pvRaw.corta) x = { t: x.t.replace(/\.$/, '') + '. Faltan precios de Kalshi, los pido otra vez.', v: true }; k = x ? x.t : ''; if (e._k === k) return; e._k = k;
    e.hidden = !x; e.classList.toggle('vieja', !!(x && x.v)); e.innerHTML = x ? '<span>' + esc(x.t) + '</span>' + (x.v ? '<button type="button" data-pv-otra>Leer otra vez</button>' : '') : '';
  }
  function jugadaEsperando(c) {
    if (!c.u) return '<div class="pvCarg">Sin datos de este partido.</div>';
    return '<div class="pvJug">' + aro(c.u[c.fi], '', 'leyendo…') + '<div class="t"><div class="k">LA JUGADA</div><h3>Pensando la jugada…</h3><div class="s">Leyendo cómo llegan, quién falta y los precios de Kalshi.</div></div></div>';
  }
  function opiniones(c, d) {
    if (!c.u) return '';
    var fi = c.fi, fav = esc(c.fav), a = c.f ? c.f[fi] : null, b = c.mod ? c.mod[fi] : null, cab, h = '';
    if (a != null && b != null) {
      var dif = Math.round(Math.abs(a - b) * 100), mismo = (c.mod[0] >= c.mod[2]) === (fi === 0);
      cab = mismo && dif <= 4 ? '<small class="pvOk">coinciden</small>' : !mismo ? '<small class="pvMal">el modelo ve al otro</small>' : '<small>se separan ' + dif + ' pts</small>';
      var lo = Math.min(a, b), hi = Math.max(a, b);
      h += '<div class="pvOp"><div class="ln"></div><div class="tr" style="left:' + (lo * 100).toFixed(1) + '%;width:' + ((hi - lo) * 100).toFixed(1) + '%"></div>' +
        '<div class="mk a" style="left:' + Math.min(92, Math.max(8, a * 100)).toFixed(1) + '%">Mercado ' + pc(a) + '<i></i></div>' +
        '<div class="mk b" style="left:' + Math.min(92, Math.max(8, b * 100)).toFixed(1) + '%"><i></i>Modelo ' + pc(b) + '</div>' +
        '<div class="e" style="left:0">0</div><div class="e" style="right:0">100</div></div>' +
        '<div class="pvBs"><span>El precio</span><i><u class="me" style="width:' + pc(a) + '%"></u></i><b>' + pc(a) + '%</b><span>Tu modelo</span><i><u class="mo" style="width:' + pc(b) + '%"></u></i><b>' + pc(b) + '%</b></div>';
    } else {
      cab = '<small>sin precio del mercado</small>';
      h += '<ul class="pvLs"><li>Modelo OVA: ' + fav + ' ' + pc(b) + '%. Sin precio de la casa no hay con qué compararlo.</li></ul>';
    }
    var pie = [];
    if (c.fuente) pie.push('Mercado = ' + esc(c.fuente));
    try { var m = c.m; if (m && m.src === 'pin' && m.pred) { var fp = m.pred.inv ? [m.pred.g.r[2], m.pred.g.r[1], m.pred.g.r[0]] : m.pred.g.r; pie.push('Polymarket ' + pc(fp[fi]) + '¢'); } } catch (e) { }
    if (d && d.js) { var k = d.js.filter(function (j) { return j.id === (fi === 0 ? 'L' : 'V') && j.kal; })[0]; if (k) pie.push('Kalshi ' + Math.round(k.c) + '¢'); }
    return '<section class="pvSec"><div class="pvEt"><span>Mercado contra modelo</span>' + cab + '</div>' + h + '<p class="pvNota">% de que gane ' + fav + (pie.length ? '. ' + pie.join(' · ') : '') + '</p></section>';
  }
  function jugadaHtml(c, d) {
    var p = c.p, L = esc(c.local), V = esc(c.visita);
    if (c.fin) {
      var gl = c.fin[0], gv = c.fin[1];
      return '<div class="pvJug">' + (c.u ? aro(c.u[c.fi], 'no', 'antes del partido') : '') + '<div class="t"><div class="k">PARTIDO TERMINADO</div><h3>' + (c.izq === 'V' ? V + ' ' + gv + ' – ' + gl + ' ' + L : L + ' ' + (gl != null ? gl : '') + ' – ' + (gv != null ? gv : '') + ' ' + V) + '</h3>' +
        '<div class="s">El aro dice lo que daba el mercado a ' + esc(c.fav) + ' antes del partido.</div></div></div>' + (function () { var X = root.OVALector, rp = X ? X.repaso(c, [gl, gv], c.empate ? calificar : calificarUS) : null; return rp ? '<div class="ltR ltFn">' + (rp.si ? IC.ok : IC.no) + '<div>' + esc(rp.t) + '<small>Lo que enseñaba cuando lo miraste</small></div></div>' : ''; })();
    }
    if (d === 'empezo' || (!d && c.ts && c.ts < Date.now() - 3e5)) {
      return '<div class="pvJug">' + aro(c.u[c.fi], 'no', 'antes del partido') + '<div class="t"><div class="k">LA JUGADA</div><h3>Este partido ya empezó</h3>' +
        '<div class="s">La jugada se escoge antes, con la cuota de antes. Para seguirlo mira <b>En vivo</b>.</div><button type="button" class="pvLink" data-pv-ir="evv">Ir a En vivo ›</button></div></div>';
    }
    if (d === 'error') return '<div class="pvJug">' + aro(c.u[c.fi], 'no', 'del favorito') + '<div class="t"><div class="k">LA JUGADA</div><h3>No pude leer los precios</h3><div class="s">Revisa la conexión.</div><button type="button" class="pvLink" data-pv-otra>Probar otra vez</button></div></div>';
    if (d === 'nada') return '<div class="pvJug">' + aro(c.u[c.fi], 'no', 'del favorito') + '<div class="t"><div class="k">LA JUGADA</div><h3>Sin jugada por ahora</h3><div class="s">ESPN todavía no tiene este partido con sus precios (pasa con partidos de más de una semana o recién cambiados de hora). ' + esc(c.fav) + ' es el favorito (' + pc(c.u[c.fi]) + '%).</div></div></div>';
    if (!d || d.sin) return '<div class="pvJug">' + aro(c.u[c.fi], 'no', 'del favorito') + '<div class="t"><div class="k">LA JUGADA</div><h3>Todavía no hay cuotas</h3><div class="s">Sin precio no se puede escoger una jugada. ' + esc(c.fav) + ' es el favorito (' + pc(c.u[c.fi]) + '%). Vuelve a mirar más cerca de la hora.</div></div></div>';
    var j = d.j, tit = { si: 'Sí', es: 'Espera', casi: 'Espera el precio', no: 'No' }[d.est];
    if (!j) return '<div class="pvJug">' + aro(c.u[c.fi], 'no', 'del favorito') + '<div class="t"><div class="k">LA JUGADA</div><h3>Aquí no hay una que se sostenga</h3>' +
      '<div class="pvEst no"><i></i>No</div><div class="s">' + noTxt(d) + ' Dejarlo pasar también es buena decisión.</div></div></div>';
    var q = claro(j, c);
    return '<div class="pvJug">' + aro(j.p, d.est === 'si' ? 'si' : '') + '<div class="t"><div class="k">★ LA JUGADA DE OVA</div><h3>' + q.t + '</h3>' + (q.s ? '<div class="s pvAl">Es lo mismo que ' + q.s + '</div>' : '') +
      '<div class="pvEst ' + d.est + '"><i></i>' + tit + ' · ' + falla(j.p) + '</div>' + (d.kal ? '<div class="s pvKs">En Kalshi: el <b>' + d.kal.s + '</b> de «' + esc(d.kal.m) + '»</div>' : '') + '<div class="s">Cuesta ' + Math.round(j.c) + '¢ · ' + gana10(j) + '</div><div class="s">Se pierde si ' + j.pierde + '.</div></div></div>' +
      (d.aviso ? '<div class="pvAviso">' + esc(d.aviso) + '</div>' : '');
  }
  function noTxt(d) {
    var a = (d.js || []).filter(function (j) { return j.p >= 0.7; }).length;
    return a ? (a === 1 ? 'Hay una que sale' : 'Hay ' + a + ' que salen') + ' 70% o más, pero ' + (a === 1 ? 'cuesta demasiado o no tiene' : 'cuestan demasiado o no tienen') + ' razones suficientes.' : 'Ninguna sale 55% o más, a buen precio y con razones.';
  }
  /* 23-dic-2026: 3 recuadros (pedido de Osvaldo: limpio, sin ocupar más). La ★ va arriba, en la tarjeta grande, así que su recuadro lo usa la ◆.
     Al tocar uno sale debajo qué se compra, cuánto deja y cómo se pierde; al tocarlo otra vez se cierra */
  function gana10(j) { return 'con $10 ganas $' + (1000 / j.c - 10).toFixed(2); }
  function tresHtml(c, d) {
    if (!d || !d.t) return '';
    var t = d.t, g = t.gan, v = t.val && t.val.j, e = t.eq, igual = !!e && misma(e, t.seg), C = root.OVACalculadora;
    var otro = g && c.f && !c.empate && (g.id === 'L') !== (c.fi === 0);
    var caja = function (k, tit, nom, pie, no) { return '<div class="' + k + (no ? ' nada' : '') + '" role="button" tabindex="0" aria-expanded="false" data-pv-caja="' + k + '"><small>' + tit + '</small><b>' + nom + '</b><span>' + pie + '</span></div>'; };
    var P = function (j) { return pc(j.p) + '% · ' + Math.round(j.c) + '¢'; };
    var mas = function (k, para, j, extra) {
      var q = j && C && C.enKalshi && d.g ? C.enKalshi(d.g, j) : null;
      return '<div class="pvMs ' + k + '" data-pv-mas="' + k + '" hidden><b>' + para + '</b>' + (j ? '<p>Sale ' + pc(j.p) + ' de 100. Cuesta ' + Math.round(j.c) + '¢: ' + gana10(j) + ', sin la comisión.</p><p>' + (q ? 'Compra el <b>' + q.s + '</b> de «' + esc(q.m) + '» en Kalshi. ' : '') + 'Se pierde si ' + j.pierde + '.</p>' : '') + (extra ? '<p>' + extra + '</p>' : '') + '</div>'; };
    var gx = !g ? 'No hay precio para el ganador.' : (g.p < 0.5 && t.em ? 'Ninguno llega a 50%: el empate sale ' + pc(t.em.p) + '%.' : g.p < 0.55 ? 'Casi una moneda al aire.' : '') + (otro ? ' ' + esc(c.fuente) + ' ve de favorito a ' + esc(c.fav) + ', y DraftKings al otro.' : '');
    /* 24-dic-2026 (Osvaldo): la ◆ y la V solo salen cuando hay jugada; el Ganador solo queda en una línea */
    var hq = igual || !!e, hv = !!v, nc = 1 + (hq ? 1 : 0) + (hv ? 1 : 0);
    return '<div class="pvTres n' + nc + '">' +
      caja('g', g && g.p < 0.5 ? 'G · Favorito' : 'G · Ganador', g ? g.n.replace(/^Gana /, '') : 'No hay', g ? P(g) : '—', !g) +
      (hq ? caja('q', '◆ Equilibrada', igual ? 'La misma ★' : claro(e, c).t, P(e)) : '') +
      (hv ? caja('v', 'V · De valor', claro(v, c).t, P(v)) : '') + '</div>' +
      mas('g', 'Solo quién gana.', g, gx) +
      (hq ? mas('q', 'Paga más que la ★, pero falla más.', igual ? null : e, igual ? 'Hoy es la misma de arriba.' : 'No la juntes con la ★: muchas veces se caen las dos.') : '') +
      (hv ? mas('v', 'Cuesta menos de lo que vale.', v, v.p < 0.5 ? 'Falla más de la mitad de las veces.' : 'Si está muy barata, busca la noticia antes.') : '') +
      (nc > 1 ? '<p class="pvNota pvTq">Toca un recuadro para ver qué se compra y cómo se pierde.</p>' : '');
  }
  function porQueHtml(d) {
    if (!d || !d.i) return '';
    var j = d.j, f, k;
    if (j) { f = (j.f || []).slice(0, 4); k = (j.k || []).slice(0, 3); }
    else { var rz = d.i.rz || []; if (!rz.length) return sec('Por qué', '<ul class="pvLs"><li>No encontré nada a favor de ninguno fuera de la cuota. «Es el favorito» no es una razón.</li></ul>'); return sec('Lo que encontré', '<ul class="pvLs">' + rz.map(function (x) { return mas1(x.t); }).filter(function (t, i, l) { return l.indexOf(t) === i; }).slice(0, 6).map(function (t) { return '<li>' + esc(t) + '.</li>'; }).join('') + '</ul>'); }
    var fila = function (x, a) { return '<span class="' + (a ? '' : 'en') + '"><i class="pvIc" aria-hidden="true">' + (a ? icono(x.t) : '⚠️') + '</i><span>' + esc(mas1(x.t)) + '</span></span><div class="b"><div>' + (a ? '' : '<div class="k"></div>') + '</div><i></i><div>' + (a ? '<div class="f"></div>' : '') + '</div></div>'; };
    var h = '<div class="pvRz">' + f.map(function (x) { return fila(x, true); }).join('') + k.map(function (x) { return fila(x, false); }).join('') + '</div>' +
      '<div class="pvRzP"><span>en contra</span><span>a favor</span></div>' + (k.length ? '' : '<p class="pvNota">En contra: no encontré nada fuerte.</p>');
    return sec('Por qué', h);
  }
  function numerosJug(d) {
    var nu = d && d.nu; if (!nu || !nu.l || !nu.l.length) return '';
    var M = { a: '✅', c: '⚠️', '': '📊' };
    return sec('Los números de la jugada <small>últimos 5</small>', '<ul class="pvLs">' + nu.l.map(function (x) { return '<li>' + (M[x.m] || '📊') + ' ' + esc(mas1(x.t)) + '</li>'; }).join('') + '</ul>' +
      '<p class="pvNota">Medido: no cambian el acierto; el % ya los trae.</p>');
  }
  function cortoHtml(c, d) {
    if (!c.u) return '';
    var fav = '<b>' + esc(c.fav) + '</b>', pf = pc(c.u[c.fi]), s;
    var moneda = !c.empate && pf <= 52;   /* EE. UU. a 50-52%: no hay favorito de verdad, y el Ganador (cuota de DraftKings) puede salir el otro */
    s = moneda ? 'Juego parejo: gana cualquiera (' + fav + ' ' + pf + '%).' : c.u[c.fi] < 0.5 ? 'Partido parejo: ' + fav + ' es el favorito pero no llega a 50% (' + pf + '%).' : fav + ' es favorito (' + pf + '%).';
    if (c.f && c.mod && !moneda) { var mismo = (c.mod[0] >= c.mod[2]) === (c.fi === 0); s += mismo ? ' El Modelo OVA dice lo mismo.' : ' El Modelo OVA lo ve distinto: le da más al otro.'; }
    if (d && d.j) {
      var j = d.j, esGan = j.id === 'L' || j.id === 'V';
      s += ' OVA escoge <b>' + claro(j, c).t + '</b> (' + pc(j.p) + '%)' + (esGan || moneda || c.u[c.fi] < 0.4 ? '.' : '; ganar solo ' + esc(c.fav) + ' paga más, pero falla ' + (100 - +pf) + ' de cada 100.');
    } else if (d && d.js) s += ' Ninguna jugada se sostiene a buen precio: no hace falta jugarlo.';
    return '<div class="pvCorto"><b>En corto:</b> ' + s + '</div>';
  }
  function masHtml(c, d) {
    if (!d || !d.js || !d.js.length) return '';
    var otras = d.js.filter(function (j) { return !misma(j, d.j) && j.p >= 0.5; }).sort(function (a, b) { return b.p - a.p; }).slice(0, 2);
    if (!otras.length) return '';
    return '<div class="pvMas"><div><small>Más jugadas de este partido</small><b>' + otras.map(function (j) { return claro(j, c).t + ' ' + pc(j.p) + '%'; }).join(' · ') + '</b></div><button type="button" class="pvLink" data-pv-ir="jgs">Ver todas ›</button></div>';
  }
  function barraHtml(c, d, jg) {   /* jg = la que se enseña arriba (lector.js); sin ella, el ganador, como antes */
    var j = d && (d.j || (jg && jg.j) || (d.t && d.t.gan)); if (!j) return '';
    var C = root.OVACalculadora, k = d.j ? d.kal : jg && j.kal && C && C.enKalshi && d.g ? C.enKalshi(d.g, j) : null, cu = Math.round(j.c), ok = (c.empate ? seCalifica(j.id) : calificarUS(j.id, 1.5, 1, 0) !== null) && americana(j.c) != null && !!c.guardar;
    var arriba = k ? (d.j ? 'La jugada de OVA' : 'Kalshi') + ' · compras el <b>' + k.s + '</b>' :   /* el mercado completo ya sale arriba, en la jugada */
      (j.kal ? 'Kalshi' : 'La casa') + ' · ' + claro(j, c).t;
    var tope = d.j ? ' <small>no más de ' + j.tope + '¢</small>' : '';
    return '<div class="pvBar"><div><small>' + arriba + (d.j ? '' : (jg && jg.caro ? ' · buena, pero cara' : ' · OVA no la escoge')) + '</small><b>' + cu + '¢' + tope + '</b>' +
      (d.j ? '<small>De cada 10 así, acierta cerca de ' + Math.round(10 * j.p) + '.</small>' : '') + '</div>' +
      (ok ? '<button type="button" class="pvBtn' + (d.j ? '' : ' pvBtS') + '" data-pv-guardar="' + esc(j.id) + '" data-pv-l="' + esc(lin(j)) + '">' + (d.j ? 'Guardar pick' : 'Guardar igual') + '</button>' : '<small style="max-width:120px">Esta no se califica sola: anótala tú</small>') + '</div>';
  }
  function pintarDecidir(pane, c, d) {
    var dec = pane.querySelector('[data-pv-dec]'); if (!dec) return;
    var dd = d && typeof d === 'object' && !d.sin ? d : null;
    pane._pvRaw = d; var lt = d && typeof d === 'object' ? lecturaDe(c, dd) : null; if (d) pintarLt(pane.parentNode, c, lt || (typeof d === 'string' ? lecturaDe(c, null) : null));
    if (lt) {
      if (dd && c._ex && !c._memv) { c._memv = 1; try { c._mem = root.OVALector.memoria(c, lt); } catch (e) { } }
      var tod = dec.querySelector('[data-lt-todo]'), lg = dec.querySelector('.ovaLiga'), rs = dec.querySelector('[data-pv-resto]'), abt = [].map.call(dec.querySelectorAll('[data-pv-caja][aria-expanded="true"]'), function (x) { return x.getAttribute('data-pv-caja'); })[0], gu = dec.querySelector('.pvBtn[disabled]');
      var fi = dd && lt.jg && (lt.jg.ova || lt.jg.caro) && root.OVALector.filtros ? root.OVALector.filtros(lt.jg.caro ? Object.assign({}, dd, { j: lt.jg.j, est: 'si' }) : dd, c._ag, c._aq) : null; lt.fi = fi;
      var muA = !!(dec.querySelector('[data-muse-mas]') || {}).open;
      dec.querySelector('[data-pv-jug]').innerHTML = lecturaHtml(c, dd, lt);
      dec.querySelector('[data-pv-op]').innerHTML = dd ? '<section class="pvSec">' + jugadaLt(c, dd, lt) + '</section>' + (fi ? agentesHtml(c, dd, lt, fi) : razonesLt(lt, c._av && lt.jg && (lt.jg.ova || lt.jg.caro) && X_turno(c))) + museLt(c, dd, muA) + (fi ? '' : tresHtml(c, dd)) : '<section class="pvSec">' + jugadaHtml(c, d) + '</section>';
      lt._g = dd && dd.g || null; var todo = completaLt(c, lt, !!(tod && tod.open), !!(dec.querySelector('[data-lt-prop]') || {}).open), LG = '<div data-pv-liga></div>';
      rs.innerHTML = (fi ? todo.replace(/<\/details>$/, function () { return revisoHtml(fi) + '<div class="rzM">' + tresHtml(c, dd) + LG + '</div></details>'; }) : todo + LG) + (dd ? barraHtml(c, dd, lt.jg) : '');
      if (lg) rs.querySelector('[data-pv-liga]').appendChild(lg); if (abt) { var bx = dec.querySelector('[data-pv-caja="' + abt + '"]'), ms = dec.querySelector('[data-pv-mas="' + abt + '"]'); if (bx && ms) { bx.setAttribute('aria-expanded', 'true'); ms.hidden = false; } }
      if (gu) { var bg = dec.querySelector('.pvBtn[data-pv-guardar="' + gu.getAttribute('data-pv-guardar') + '"]'); if (bg) { bg.disabled = true; bg.textContent = '✓ Guardado'; } }
      pane._pvD = dd; pane._pvListo = true; return;
    }
    dec.querySelector('[data-pv-jug]').innerHTML = jugadaHtml(c, d);
    dec.querySelector('[data-pv-op]').innerHTML = tresHtml(c, dd) + opiniones(c, dd);
    var liga = dec.querySelector('.ovaLiga');   /* la 🏆 de la liga (liga.js la llena) se queda donde está */
    var resto = dec.querySelector('[data-pv-resto]');
    resto.innerHTML = agenteUS(c, !!(dec.querySelector('[data-lt-todo]') || {}).open) + porQueHtml(dd) + numerosJug(dd) + cortoHtml(c, dd) + '<div data-pv-liga></div>' + masHtml(c, dd) + barraHtml(c, dd);
    if (liga) resto.querySelector('[data-pv-liga]').appendChild(liga);
    pane._pvD = dd; if (d !== undefined && d !== null || dd) pane._pvListo = true;
  }
  function cargarDecidir(pane, c) {
    var L = root.OVALaJugada;
    if (c.fin || !L || !L.datos) { pintarDecidir(pane, c, null); pane._pvListo = true; return; }
    if (c.ts && c.ts < Date.now() - 3e5) { pintarDecidir(pane, c, 'empezo'); pane._pvListo = true; return; }
    var x = c.x || { dep: c.dep || 'fut', slug: c.slug, id: c.p && c.p.id ? String(c.p.id) : '', local: c.local, visita: c.visita, ts: c.ts };
    if ((x.dep === 'fut' && !x.slug) || !(c.ts > 0)) { pintarDecidir(pane, c, null); pane._pvListo = true; return; }
    L.datos(x).then(function (d) {
      if (!root.document.contains(pane)) return;
      if (d) pane._pvOk = Date.now(); pintarDecidir(pane, c, d == null ? 'nada' : d); pintarHora(pane, c);
      pintarJugadas(pane.parentNode, c, d);
      var X = root.OVALector; c._id = (c.p && c.p.id) || (d && d.g && d.g.id) || ''; if (X && c._id) { var otra = function () { if (!root.document.contains(pane)) return; pintarDecidir(pane, c, pane._pvRaw); pintarJugadas(pane.parentNode, c, pane._pvD); };
        var XE = c.empate ? X : root.OVALectorUS; if (XE) XE.extra(c).then(function (e) { if (e) { c._ex = e; otra(); } }); if (XE && XE.peligro) XE.peligro(c.dep).then(function (p) { if (p) { c._pel = p; otra(); } }); X.agente(c._id).then(function (a) { if (a) { c._ag = a; otra(); } }); X.ataque(c._id).then(function (a) { if (a) { c._aq = a; otra(); } }); var MU = root.OVAMuse; if (MU && !c.fin) { MU.leer(x.dep, c._id).then(function (z) { if (z) { c._mu = z; otra(); } }); MU.record().then(function (h) { if (h) { c._muH = h; otra(); } }); } if (X.historiaAg) X.historiaAg().then(function (h) { if (h) { c._fil = h; otra(); } }); if (X.vivos) X.vivos().then(function (s) { if (s) { c._av = 1; if (X_turno(c)) otra(); } }); }
    }, function () { if (root.document.contains(pane)) pintarDecidir(pane, c, 'error'); });
  }
  /* ---------- EL PARTIDO SE PONE AL DÍA SOLO (25-dic-2026, Osvaldo: a 44 minutos del juego seguía diciendo «Espera» y «vuelve 1 hora antes») ----------
     Con el juego abierto y a la vista, cada 2 minutos se vuelven a leer precio, bajas y aviso, con las mismas cuentas. Si nada cambió no se repinta;
     si ESPN o Kalshi no contestan, se queda lo que había; si la jugada cambió, lo dice («Desde que lo miraste…»). No cambia ninguna regla ni ningún % */
  var CADA = 12e4, PRONTO = 15e3;   /* PRONTO: a Kalshi le faltó contestar algo, se vuelve a pedir enseguida (4 veces; después, cada 2 minutos) */
  function huella(d) { return JSON.stringify([!!d.corta, d.est, d.aviso, d.j ? [d.j.id, d.j.l] : null, d.js.map(function (j) { return [j.id, j.l, Math.round(j.p * 1000), Math.round(j.c), !!j.kal]; }), d.i && d.i.rz, d.i && !!d.i.once]); }
  /* clases de mercado de Kalshi que trae la lectura: ganador, hándicap, puntos por equipo, total… */
  function clases(x) { var o = {}; x.js.forEach(function (j) { if (j.kal) o[/^[MP][LV]$/.test(j.id) ? 'hand' : /^[GU][LV]$/.test(j.id) ? 'eq' : /^(M|N|[ou]\d+)$/.test(j.id) ? 'tot' : /^(L|V|E|LX|XV)$/.test(j.id) ? 'gan' : j.id.charAt(0)] = 1; }); return o; }
  /* 'no' = no trae nada; 'corta' = a Kalshi le faltó contestar (d.corta, calculadora.js) y no trae nada mejor que lo que se ve; 'igual'; 'si' = se cambia lo que se ve */
  function sirve(v, d) {
    if (!d || typeof d !== 'object' || d.sin || !d.js) return 'no'; if (!v || typeof v !== 'object' || v.sin || !v.js) return 'si';
    var b = clases(d); if (d.corta && (!v.corta || Object.keys(clases(v)).some(function (k) { return !b[k]; }))) return 'corta'; return huella(v) === huella(d) ? d.corta ? 'corta' : 'igual' : 'si';
  }
  function alDia(pane, c) {
    var L = root.OVALaJugada, X = root.OVALector, ya = Date.now(), D = root.document; if (c.fin || !(c.ts > 0) || !L || !L.datos || !pane._pvListo || pane._pvOc) return;
    if (c.ts < ya - 3e5) { if (pane._pvRaw !== 'empezo') { pintarDecidir(pane, c, 'empezo'); pintarJugadas(pane.parentNode, c, null); } return; }
    var cr = pane._pvRaw && pane._pvRaw.corta; if (!cr) pane._pvPr = 0; if (ya - (pane._pvT || 0) < (cr && (pane._pvPr || 0) < 4 ? PRONTO : CADA)) return; if (cr) pane._pvPr = (pane._pvPr || 0) + 1;
    var x = c.x || { dep: c.dep || 'fut', slug: c.slug, id: c.p && c.p.id ? String(c.p.id) : '', local: c.local, visita: c.visita, ts: c.ts }; if (x.dep === 'fut' && !x.slug) return;
    pane._pvT = ya; pane._pvOc = true;
    var fin = function () { pane._pvOc = false; };
    Promise.all([L.datos(x), X && c._id ? X.agente(c._id) : null, X && c._id ? X.ataque(c._id) : null]).then(function (r) {
      fin(); if (!D.contains(pane)) return; var d = r[0], v = pane._pvRaw, ag = (r[1] && r[1].t) !== (c._ag && c._ag.t) && r[1], aq = (r[2] && r[2].t) !== (c._aq && c._aq.t) && r[2], z = sirve(v, d), s = z === 'igual' || z === 'si', jgDe = function () { var l = c._body && c._body._lt; return l && l.jg && l.jg.j || null; }, vv = jgDe();
      if (s) pane._pvOk = Date.now(); s = z === 'si';
      pintarHora(pane, c); if (ag) c._ag = ag; if (aq) c._aq = aq; if (!s && !ag && !aq) return;
      if (!s) d = v; pintarDecidir(pane, c, d); var nj = jgDe(); pintarHora(pane, c);
      if (s && v && v.js && vv && nj && !misma(vv, nj)) {   /* cambió la jugada con la pantalla abierta: lo dice, y «✓ Guardado» era de la otra */
        c._mem = { t: ya, u: c._mem && c._mem.u || c.u.map(pc), o: c._mem ? c._mem.o : v.i && v.i.once ? 1 : 0, j: { id: vv.id, l: vv.l == null ? null : vv.l, n: String(vv.n).replace(/<[^>]*>/g, ''), p: pc(vv.p), c: Math.round(vv.c) } };
        [].forEach.call(pane.querySelectorAll('.pvBtn[disabled]'), function (b) { b.disabled = false; }); pintarDecidir(pane, c, d);
      }
      pintarJugadas(pane.parentNode, c, d && d.js ? d : null);
    }, fin);
  }

  /* ---------- EL LECTOR (24-dic-2026): lector.js en fútbol, lectorus.js en NBA, NHL y NFL; antes del partido. Primero la lectura, después la jugada y cómo se pierde ---------- */
  function lecturaDe(c, d) {
    if (c.leer) { if (c.fin || !c.u || !(c.ts > Date.now() - 3e5)) return null; try { return c.leer(c, d); } catch (e) { if (root.console) root.console.error('lectura', e); return null; } }   /* MLB: partidomlb.js */
    var X = c.empate ? root.OVALector : root.OVALectorUS; if (!X || !root.OVALector || c.fin || !c.u || !(c.ts > Date.now() - 3e5)) return null;
    try { return X.leer(c, d, c._ex, c.empate ? calificar : calificarUS, c._ag, c._pel); } catch (e) { if (root.console) root.console.error('lector.js', e); return null; }
  }
  var ESTL = { si: ['si', 'OVA escoge una'], es: ['es', 'Espera'], casi: ['es', 'Espera el precio'], no: ['no', 'OVA no escoge ninguna'] };   /* verde va, ámbar espera, gris no la escoge (Osvaldo, 24-dic-2026: los tres ámbar confundían) */
  function lecturaHtml(c, d, lt) {
    var e = d && d.corta && d.est === 'no' ? ['es', 'Faltan precios de Kalshi'] : ESTL[d ? d.est : ''] || ['no', 'Sin precio todavía'], m = ''; if (lt.fi && d.est === 'si' && /^(es|div|med)$/.test(lt.fi.r)) e = lt.fi.r === 'es' ? ['es', 'Espera: un agente la para'] : ['es', 'Dividido'];   /* el pick se queda, pero deja de salir en verde */
    if (c.f && c.mod) { var a = pc(c.f[c.fi]), b = pc(c.mod[c.fi]), mismo = (c.mod[0] >= c.mod[2]) === (c.fi === 0);
      m = !mismo ? 'Tu modelo ve distinto: le da más al otro.' : Math.abs(a - b) <= 4 ? 'Tu modelo ve casi lo mismo que el precio: ' + b + '% y ' + a + '%.' : 'Tu modelo le da ' + b + '% y el precio ' + a + '%.'; }
    if (lt.jg && lt.jg.caro) e = lt.fi && lt.fi.r === 'es' ? ['es', 'Espera: un agente la para'] : ['es', 'Los datos la apoyan'];
    var PX = c.empate ? root.OVALector : root.OVALectorUS, pl = lt.pel != null ? lt.pel : PX && PX.delPeligro ? PX.delPeligro(lt.x, lt.hs, lt.T) : ''; if (pl) m = /casi lo mismo/.test(m) || !m ? pl : m + ' ' + pl;   /* si el modelo y el precio dicen lo mismo, esa línea la ocupa el peligro */
    var emp = lt.T.pf < 0.5 && lt.T.con && lt.T.con.a === 'x' ? 'Ojo con el empate si te gusta ' + lt.x[lt.T.fav].c + '. ' : '';
    var cb = root.OVALector.cambios(c, lt, c._mem);
    /* LA CONCLUSIÓN PRIMERO (26-dic-2026, pedida por Osvaldo: «tantas cosas que dicen»): qué hacer, con qué se compra y hasta cuánto; después el porqué */
    var cn = d ? conclusion(c, d, lt) : null; lt._cn = cn; if (cn) { if (/casi lo mismo/.test(m)) m = '';
      var Fv = lt.x && lt.x[lt.T.fav], Ot = lt.x && lt.x[lt.T.fav === 'l' ? 'v' : 'l']; if (Fv && Ot && c.f && c.mod && cn.p !== lt.T.t) m = m.replace(/^Tu modelo le da (\d+)% y el precio (\d+)%\./, 'Que gane ' + Fv.c + ': tu modelo $1%, el precio $2%.').replace(/^Tu modelo ve distinto: le da más al otro\./, 'Para ganar, tu modelo le da más a ' + Ot.c + '.');   /* la jugada no es de quién gana: que quede claro de qué habla */
      if (lt.fi) return '<p class="ltV1">' + cn.v + '</p><p class="ltV2">' + cn.j + '</p>' + (cb ? '<p class="ltCb">' + esc(cb) + '</p>' : '');
      return '<p class="ltE ' + e[0] + '"><i></i>' + lt.T.nivel + '. ' + e[1] + '</p><p class="ltV1">' + cn.v + '</p>' + (cn.j ? '<p class="ltV2">' + cn.j + '</p>' : '') + (cn.p ? '<p class="ltV3">' + esc(cn.p) + '</p>' : '') + (emp || m ? '<p class="ltS">' + esc(emp + m) + '</p>' : '') + (cb ? '<p class="ltCb">' + esc(cb) + '</p>' : ''); }
    return '<p class="ltE ' + e[0] + '"><i></i>' + lt.T.nivel + '. ' + e[1] + '</p><p class="ltL">' + esc(lt.T.t) + '</p>' + (emp || m ? '<p class="ltS">' + esc(emp + m) + '</p>' : '') + (cb ? '<p class="ltCb">' + esc(cb) + '</p>' : '');
  }
  /* el porqué tiene que hablar de ESA jugada: el titular del partido habla del favorito, así que solo sirve si la jugada va con él. Si no, con los 3 filtros la razón de la jugada
     (la tarjeta «A favor» no sale) y sin ellos nada, porque la tarjeta «A favor» ya la dice */
  function porque(lt) {
    var g = lt.jg, X = root.OVALector; if (!g) return lt.T.t; var s = X && X.ladoJ ? X.ladoJ(g.j.id) : ''; if (s && s === String(lt.T.fav || '').toUpperCase()) return lt.T.t; return lt.fi && lt.pj && lt.pj.fa[0] || '';
  }
  function conclusion(c, d, lt) { var o = queHacer(c, d, lt); o.p = porque(lt); return o; }
  /* qué papel tomó el agente 2 con una buena pero cara (28-dic-2026, pedido por Osvaldo). Sin noticia de los agentes no dice nada */
  function caroAg(f) {
    if (!f) return ''; var b = f.a2.k, a = f.a1.k === 'no' && !soloOtra(f);
    return b === 'no' ? (a ? ' Los dos agentes están en contra.' : ' El agente 2 está en contra.') : (b === 'si' ? ' El agente 2 no pudo tumbarla' : ' El agente 2 todavía no la ha mirado') + (a ? ', pero el agente 1 va en contra.' : '.');
  }
  function queHacer(c, d, lt) {
    var g = lt.jg, C = root.OVACalculadora, f = lt.fi && lt.fi.r; if (d.corta && d.est === 'no') return { v: 'Todavía no se sabe', j: '' }; if (!g) return { v: 'Pásalo', j: 'Aquí no hay ninguna jugada que valga la pena.' };
    var j = g.j, k = j.kal && C && C.enKalshi && d.g ? C.enKalshi(d.g, j) : null, n = k ? '<b>' + k.s + ' a «' + esc(k.m) + '»</b>' : '<b>' + claro(j, c).t + '</b>', t = Math.min(75, Math.floor(100 * j.p + 3.05));
    /* 28-dic-2026: rechazada solo por el precio no es «Pásalo» (lector.js → cara) */
    if (g.caro && f === 'es') return { v: 'Espera', j: n + '. Es buen pick, pero cuesta ' + Math.round(j.c) + '¢ y el agente 2 la para: ' + esc(String(lt.fi.c || '').replace(/\.$/, '')) + '.', c: 1 };
    if (g.caro) return { v: 'Buen pick, pero caro', j: n + (k && k.s === 'No' ? ' (' + claro(j, c).t + ')' : '') + ': sale ' + pc(j.p) + ' de cada 100 y cuesta ' + Math.round(j.c) + '¢.' + caroAg(lt.fi), c: 1 };
    if (!g.ova) return { v: 'Pásalo', j: 'Si la juegas igual: ' + n + ', hasta ' + t + '¢.' };
    if (d.est === 'casi') return { v: 'Espera el precio', j: n + ', cuando baje a ' + t + '¢.' };
    if (f === 'es' || d.est === 'es') return { v: 'Espera', j: n + ', hasta ' + t + '¢, si se confirma lo que falta.' };
    if (f === 'med') return { v: 'Piénsala', j: n + ', hasta ' + t + '¢. El agente 1 la apoya a medias: él ' + esc(lt.fi.a1.med) + '.' };
    if (f === 'div') return { v: 'Piénsala', j: n + ', hasta ' + t + '¢. ' + (soloOtra(lt.fi) ? ((lt.fi.a2 || {}).k === 'no' ? 'El agente 2 está en contra.' : 'El agente 1 prefiere otra, pero no va en contra de esta.') : (lt.fi.a1 || {}).k === 'no' && (lt.fi.a2 || {}).k === 'no' ? 'Los dos agentes están en contra.' : 'Un agente está en contra.') };
    return { v: 'Juégala', j: n + ', hasta ' + t + '¢.' };
  }
  /* la jugada, dicha como se compra en Kalshi. Si OVA no la escoge, lo dice y dice por qué */
  function jugadaLt(c, d, lt) {
    var g = lt.jg; if (!g) return d.corta ? '<p class="ltS">Kalshi no contestó todo. Todavía no se puede decir si hay jugada: lo estoy pidiendo otra vez.</p>' : '<p class="ltS">Ahora mismo no hay ninguna que salga 55% o más por 75¢ o menos en Kalshi.</p>';
    var j = g.j, C = root.OVACalculadora, k = j.kal && C && C.enKalshi && d.g ? C.enKalshi(d.g, j) : null, q = claro(j, c), full = d.js.filter(function (x) { return misma(x, j); })[0] || j, no = '';
    if (!g.ova) { var z = d.d ? (d.d.otras || []).filter(function (x) { return misma(x, j); })[0] : null, f = z && z.f ? z.f.length : 0, en = z && z.k ? z.k.length : 0;
      no = !z ? '' : j.c - 100 * j.p > 3.05 ? 'cuesta más de lo que vale' : f < 2 ? c.leer ? 'su regla pide 2 razones en cómo vienen jugando los equipos y ' + (f ? 'solo hay ' + f : 'no hay ninguna') : 'pide 2 razones a favor y ' + (f ? 'solo encontró ' + f : 'no encontró ninguna') : en >= f ? 'tiene tantas razones en contra como a favor' : 'no pasa su regla'; }
    return '<div class="pvJug">' + aro(j.p, d.est === 'si' && !(lt.fi && /^(es|div|med)$/.test(lt.fi.r)) ? 'si' : '') + '<div class="t"><div class="k">' + (g.caro ? 'BUEN PICK, PERO CARO' : g.ova ? '★ LA JUGADA DE OVA' : 'LA QUE MÁS SALE') + '</div><div class="ltJ">' + (k ? '<span class="ltK">' + k.s + '</span> a «' + esc(k.m) + '»' : q.t) + '</div>' +
      '<div class="s">' + (k ? 'En Kalshi cuesta ' : 'En la casa cuesta ') + Math.round(j.c) + '¢: ' + gana10(j) + '</div></div></div>' +
      '<div class="ltP"><p><b>Se pierde si</b> ' + full.pierde + ': ' + (100 - pc(j.p)) + ' de cada 100.</p>' + (g.caro ? '<p class="m">Los datos van con ella' + (j.f && j.f.length ? ': ' + j.f.slice(0, 2).map(function (r) { return r.t; }).join(' y ') : '') + '.</p><p class="m">OVA no la escoge solo por el precio: paga hasta 75¢. A ' + Math.round(j.c) + '¢ tiene que salir ' + Math.round(j.c) + ' de cada 100 para no perder dinero.</p>' : no && d.corta ? '<p class="m">Faltan precios de Kalshi: puede haber otra mejor.</p>' : no ? '<p class="m">OVA no la escoge porque ' + no + (j.kal && Math.round(j.c) > pc(j.p) && !/más de lo que vale/.test(no) ? ', y cuesta ' + (Math.round(j.c) - pc(j.p)) + '¢ más que su %' : '') + '.</p>' : '') + (g.ova && g.cara && !g.caro ? '<p class="m pvCara"><b>También es buen pick, pero caro:</b> ' + claro(g.cara, c).t + ', ' + pc(g.cara.p) + '% a ' + Math.round(g.cara.c) + '¢.</p>' : '') + '</div>' + (g.caro ? d.i && (c.empate ? !d.i.once : (d.i.dep === 'nba' || d.i.dep === 'nhl') && c.ts - Date.now() > 54e5) ? '<div class="pvAviso">Todavía falta saber quién juega. Vuelve a mirar como 1 hora antes.</div>' : '' : d.aviso ? '<div class="pvAviso">' + esc(d.aviso) + '</div>' : '');
  }
  var IC = { ok: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3DD68C" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12.4l2.7 2.6L16 9.6"/></svg>',
    no: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FF8A7F" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.4M12 16.3v.1"/></svg>' };
  /* LOS AGENTES AL FRENTE (26-dic-2026, pedido por Osvaldo con video y muestra: las tarjetas de «la duda» no le decidían nada). Qué dijo cada uno, abierto, y cómo le ha ido a OVA cuando pasa esto (uno.json → fil), para no creerles de más */
  /* antes: los 3 filtros (lector.js → filtros): cerrado, el resultado, una razón y los tres circulitos (OVA, agente 1, agente 2); al tocarlo, qué dijo cada uno. Va en el sitio de «A favor / En contra» */
  /* el agente 1 escogió otra jugada que no va en contra de la de OVA (lector.js → choca): no es un «no» */
  function soloOtra(f) { return !!(f && f.a1 && f.a1.k === 'no' && f.a1.otra && f.a1.choca === false); }
  function tituloAg(f) {
    var a = f.a1.k, b = f.a2.k, V = '#3DD68C', R = '#FF8A7F', A = '#FFB224';
    if (!f.a2.para && soloOtra(f)) return b === 'no' ? [R, 'El agente 2 dice no'] : [A, 'El agente 1 prefiere otra'];
    if (f.r === 'med') return [A, 'El agente 1 la apoya a medias'];
    return f.a2.para ? [R, 'El agente 2 la para'] : a === 'no' && b === 'no' ? [R, 'Los agentes dicen no'] : a === 'si' && b === 'si' ? [V, 'Los agentes dicen sí'] : a === 'nada' || b === 'nada' ? (a === 'no' || b === 'no' ? [A, 'Un agente dice no'] : [A, 'Un agente dice sí']) : [A, 'Los agentes no se ponen de acuerdo'];
  }
  function historiaAg(f, H, caro) {
    if (caro) H = H && H.caro; var h = H && (f.r === 'casi' ? H.si : H[f.r]); if (!h || !h.n) return '';
    return (f.r === 'div' ? (soloOtra(f) && f.a2.k !== 'no' ? 'Cuando algún agente no va con la misma' : 'Con algún agente en contra') : f.r === 'es' ? 'Cuando el agente 2 la para' : f.r === 'med' ? 'Cuando el agente 1 la apoya a medias' : 'Con los dos agentes de acuerdo') + (caro ? ', las buenas pero caras han salido ' : ', OVA ha ganado ') + h.si + ' de ' + h.n + '.' + (h.n < 30 ? ' Son pocas todavía.' : '');
  }
  function agentesHtml(c, d, lt, f) {
    var col = { si: '#3DD68C', no: '#FF8A7F', nada: '#6B6250' }, pt = { si: '<path d="M8 12.4l2.7 2.6L16 9.6"/>', no: '<path d="M9 9l6 6M15 9l-6 6"/>', nada: '<path d="M9 12h6"/>' }, NQ = { si: 'de acuerdo', no: 'en contra', nada: 'sin opinión' };
    var C = root.OVACalculadora, ot = f.a1.otra && C && C.enKalshi && d.g ? C.enKalshi(d.g, { id: f.a1.otra.id, l: f.a1.otra.l, kal: true }) : null, T = tituloAg(f), hi = historiaAg(f, c._fil, lt.jg && lt.jg.caro), o2 = f.a2.otra, k2 = o2 && C && C.enKalshi && d.g ? C.enKalshi(d.g, { id: o2.id, l: o2.l, kal: true }) : null, X = root.OVALector, x2 = c.x || {},
      t2 = o2 ? 'OVA cambió de jugada después. ' + (X && X.turno2 && !c.fin ? X.turno2(c.ts, x2.dep || c.dep || 'fut', x2.slug || c.slug) : '') : '',
      q2 = o2 ? 'Miró otra' + (k2 ? ': ' + k2.s + ' a «' + esc(k2.m) + '»' : ' jugada') + (f.a2.v === 'pasa' ? ', y no pudo tumbarla' : f.a2.v === 'dato' ? ', y la paró' : ', y no le gustó') : f.a2.q;
    var fila = function (x, quien, q, t) { var so = x === f.a1 && (soloOtra(f) || !!x.med); return '<div class="ltR"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="' + (so ? '#FFB224' : col[x.k]) + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="' + (x.med ? 'a medias' : so ? 'prefiere otra' : NQ[x.k]) + '"><circle cx="12" cy="12" r="9"/>' + pt[so ? 'nada' : x.k] + '</svg><div><span class="fiQ">' + quien + '</span> · ' + q + (x.t ? '<small class="fiT">' + esc(x.t) + '</small>' : '') + ((x.k !== 'nada' || x.otra) && t ? '<small>' + mas1(hace(t)) + (d.i && d.i.once && t < c.ts - 48e5 ? ', antes de la alineación' : '') + '</small>' : '') + (x.otra && x.k === 'nada' ? '<small>' + esc(t2) + '</small>' : '') + '</div></div>'; };
    return '<section class="pvSec" data-lt-fi><h3 class="agT" style="color:' + T[0] + '">' + T[1] + '</h3>' + fila(f.a1, 'Agente 1, propone', f.a1.q + (ot ? ': ' + ot.s + ' a «' + esc(ot.m) + '»' : ''), f.t1) + fila(f.a2, 'Agente 2, la ataca', q2, f.t2) + (hi ? '<p class="agH">' + hi + '</p>' : '') + '<p class="pvNota">Es su opinión. No cambia la jugada ni el %.</p></section>';
  }
  /* lo que comprobó el agente 2, al final de «Leer el partido completo» */
  function revisoHtml(f) {
    var links = (f.a2.n || []).filter(function (n) { return /^https:\/\//.test(n.u || ''); }).map(function (n) { return '<a href="' + esc(n.u) + '" target="_blank" rel="noopener">' + esc(n.f || 'Ver') + '</a>'; }).join(' · ');
    return (f.a2.d || []).length ? '<div class="ltT"><h4>Qué revisó el agente 2' + (f.a2.otra ? ' (de la otra jugada)' : '') + '</h4>' + f.a2.d.map(function (x) { return '<p class="n"><b>' + esc(x[0]) + '.</b> ' + esc(x[1]) + '</p>'; }).join('') + (links ? '<p class="m">' + links + '</p>' : '') + '</div>' : '';
  }
  /* mientras los agentes no la han mirado, cuándo pasan (lector.js → turno) */
  function museLt(c, d, ab) { var M = root.OVAMuse, j = d && d.j; return M && c._mu && !c.fin ? M.html({ z: c._mu, ova: j ? { id: j.id, l: j.l } : null, a1: c._ag, a2: c._aq, H: c._muH, abierta: ab }) : ''; }   /* Muse, la que lo ve todo (opinion-muse.js) */
  function X_turno(c) { var X = root.OVALector, x = c.x || {}; return X && X.turno && !c.fin ? X.turno(c.ts, x.dep || c.dep || 'fut', x.slug || c.slug) : ''; }
  function razonesLt(lt, tn) {
    var p = lt.pj; if (!p) return ''; var fila = function (ic, t, k) { return '<div class="ltR">' + ic + '<div>' + esc(t) + '<small>' + k + '</small></div></div>'; };
    return '<section class="pvSec">' + fila(IC.ok, p.fa[0] || 'Fuera del precio, no encontré nada fuerte a favor.', 'A favor de esta jugada') + fila(IC.no, p.co[0] || 'No encontré nada fuerte en contra. Aun así falla ' + (100 - pc(lt.jg.j.p)) + ' de cada 100.', 'En contra') + (tn ? '<p class="pvNota" data-lt-turno>' + esc(tn) + '</p>' : '') + '</section>';
  }
  function hace(t) { var h = Math.round((Date.now() - t) / 36e5); return h < 1 ? 'hace un rato' : h < 24 ? 'hace ' + h + (h === 1 ? ' hora' : ' horas') : 'hace ' + Math.round(h / 24) + (Math.round(h / 24) === 1 ? ' día' : ' días'); }
  function pickAg(c, lt) { var p = c._ag && c._ag.p, C = root.OVACalculadora, g = lt._g; if (!p) return ''; var k = p.id !== 'ninguna' && C && C.enKalshi && g ? C.enKalshi(g, { id: p.id, l: p.l, kal: true }) : null; return p.id !== 'ninguna' && !k ? '' : '<div class="ltT"><h4>El pick del agente 1</h4><p>' + (k ? k.s + ' a «' + esc(k.m) + '». ' : 'No entra con ninguna. ') + esc(p.t || '') + '</p></div>'; }
  /* quién escribió la lectura larga (29-dic-2026, pedido por Osvaldo: «que se distinga quién es quién en cada lectura») */
  function quienLee(ag) { return '<span class="quien"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5C10 5 7 4.6 3.5 5v13c3.500-.4 6.500 0 8.500 1.500 2-1.500 5-1.900 8.500-1.500V5C17 4.600 14 5 12 6.500zM12 6.500v13"/></svg><span>Leer el partido completo<small>' + (ag ? 'Lo escribió el agente 1, con los números de OVA' : 'Lo cuenta OVA con sus números') + '</small></span></span>'; }
  /* la lectura completa: si el agente la escribió, primero la suya; la que arma OVA con sus números va siempre */
  function completaLt(c, lt, abierta, prop) {
    var ag = c._ag, P = function (l) { return l.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join(''); }, h = '', nt = '';
    /* lo que ya se dijo arriba (la conclusión y las dos razones) no se repite aquí */
    var ya = lt.pj ? [lt.pj.fa[0], lt.pj.co[0]].filter(Boolean) : [], sinRep = function (z) { var t = z.p; ya.forEach(function (y) { t = t.split(y).join(' ').split(y.replace(/\.$/, '')).join(' '); }); t = t.replace(/^[\s.,]+/, '').replace(/\s+/g, ' ').trim(); if (t === z.p) return z; t = t.replace(/^(Además,|Y) /, ''); return { t: z.t, p: t ? t.charAt(0).toUpperCase() + t.slice(1) : '' }; };
    var ova = lt.tx.filter(function (z) { return z.t !== 'Con qué me quedo'; }).map(sinRep).filter(function (z) { return z.p; }).map(function (z) { return '<div class="ltT"><h4>' + esc(z.t) + '</h4><p>' + esc(z.p) + '</p></div>'; }).join('');
    if (ag && (ag.n || []).length) nt = '<div class="ltT"><h4>Lo que dicen las noticias</h4>' + (ag.l ? '' : '<p>' + esc(ag.x || '') + '</p>') + ag.n.map(function (n) { return '<p class="n">' + esc(n.t) + (/^https:\/\//.test(n.u || '') ? ' <a href="' + esc(n.u) + '" target="_blank" rel="noopener">' + esc(n.f || 'Ver') + '</a>' : '') + '</p>'; }).join('') + '</div>';
    if (ag && (ag.l || []).length) h = '<div class="ltT ltAg">' + P(ag.l) + '<p class="m">La escribió el agente ' + hace(ag.t) + (lt.x.once ? ', antes de la alineación' : '') + '.</p></div>' + pickAg(c, lt) + nt + '<details class="ltQ ltN2"' + (prop ? ' open' : '') + ' data-lt-prop><summary>Cómo lo lee OVA con sus números</summary>' + ova + '</details>';
    else h = ova + nt;
    var q = lt.pq.map(function (z) { return '<details class="ltQ"><summary>' + esc(z.q) + '</summary><p>' + esc(z.r) + '</p></details>'; }).join(''), voz = !!(root.speechSynthesis && root.SpeechSynthesisUtterance);
    var QL = !!(ag && (ag.l || []).length); return '<details class="pvSec ltC"' + (abierta ? ' open' : '') + ' data-lt-todo><summary>' + quienLee(QL) + '</summary>' + (voz ? '<button type="button" class="ltV" data-lt-voz>' + VOZ[hablando(c) ? 1 : 0] + '</button><p class="pvNota" data-lt-vozn' + (hablando(c) ? '>' + (HABLA.g ? VOZG : VOZN) : ' hidden>') + '</p>' : '') + h + (q ? '<div class="ltT"><h4>Pregúntale al partido</h4>' + q + '</div>' : '') + '<p class="pvNota">Esto explica el partido. El % sale del precio y no cambia con lo que dice aquí.</p></details>';
  }
  /* NBA, NHL y NFL cuando no hay juegos suficientes para el lector (principio de temporada): solo lo que escribió el agente */
  function agenteUS(c, abierta) {
    var a = c._ag, X = root.OVALector; if (!a || c.empate || c.fin || !(a.l || []).length) return ''; var F = a.f || {}, voz = !!(root.speechSynthesis && root.SpeechSynthesisUtterance);
    var li = function (n, l) { return l && l.length ? '<p class="n"><b>' + esc(n) + ':</b> ' + l.filter(function (p) { return !/^disponible/i.test(p[1]); }).map(function (p) { return esc(p[0]) + ' (' + esc(p[1]) + ')'; }).join(', ') + '</p>' : ''; }, fal = li(c.visita, F.v) + li(c.local, F.l);
    return '<details class="pvSec ltC"' + (abierta ? ' open' : '') + ' data-lt-todo><summary>' + quienLee(true) + '</summary>' + (voz ? '<button type="button" class="ltV" data-lt-voz>' + VOZ[hablando(c) ? 1 : 0] + '</button><p class="pvNota" data-lt-vozn' + (hablando(c) ? '>' + (HABLA.g ? VOZG : VOZN) : ' hidden>') + '</p>' : '') + '<div class="ltT ltAg">' + a.l.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '<p class="m">La escribió el agente ' + hace(a.t) + '.</p></div>' +
      (fal ? '<div class="ltT"><h4>Quién falta</h4>' + fal + '</div>' : '') + ((a.n || []).length ? '<div class="ltT"><h4>Lo que dicen las noticias</h4>' + a.n.map(function (n) { return '<p class="n">' + esc(n.t) + (/^https:\/\//.test(n.u || '') ? ' <a href="' + esc(n.u) + '" target="_blank" rel="noopener">' + esc(n.f || 'Ver') + '</a>' : '') + '</p>'; }).join('') + '</div>' : '') + '<p class="pvNota">Esto explica el partido. El % sale del precio y no cambia con lo que dice aquí.</p></details>';
  }
  /* escucharla: la voz del teléfono, sin internet ni costo */
  var VOZ = ['<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 010 6M18 6.5a8 8 0 010 11"/></svg>Escucharla', '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>Parar'], HABLA = null;
  function hablando(c) { return !!(HABLA && HABLA.k === c._id); }
  function hablar(btn, c, lt) {
    var V = root.speechSynthesis; if (!V || (!lt && !(c._ag && c._ag.l))) return; var era = !!(HABLA && HABLA.k === c._id); var an = HABLA; if (an) root.clearTimeout(an.t); HABLA = null; if (an && an.a) try { an.a.pause(); } catch (e) { } try { if (V.speaking || V.pending) V.cancel(); } catch (e) { } if (era) { try { if (root.navigator.audioSession) root.navigator.audioSession.type = 'auto'; } catch (e) { } ponVoz(btn, c, VOZ[0]); return; }
    var cz = lt && lt._cn, fz = cz ? 'Conclusión: ' + cz.v + '. ' + (cz.j || '').replace(/<[^>]*>/g, '').replace(/¢/g, ' centavos') : '';   /* la voz termina con lo mismo que dice arriba */
    var ag = c._ag, t = [lt ? lt.x.l.c + ' contra ' + lt.x.v.c + '. ' + lt.T.t : c.visita + ' en casa de ' + c.local + '.'].concat(ag && ag.l ? ag.l : lt.tx.filter(function (z) { return !fz || z.t !== 'Con qué me quedo'; }).map(function (z) { return z.p; }));
    if (fz) t.push(fz); else if (lt && ag && ag.l) { var q = lt.tx.filter(function (z) { return z.t === 'Con qué me quedo'; })[0]; if (q) t.push(q.p); }
    var di = function (b) { decir(b, c, V, t.map(function (x) { return x.replace(/[«»]/g, '').replace(/(\d)-(\d)/g, '$1 a $2').replace(/¢/g, ' centavos'); })); };
    if (ag && ag.mp3 && root.Audio) tocar(btn, c, ag.mp3, di); else di(btn);
  }
  /* Una frase detrás de otra, sin llenar la cola: en el iPhone, cancel() seguido de speak() puede tragarse lo que viene, y la cola se traba (24-dic-2026: a Osvaldo no se le oía).
     audioSession «playback» = suena aunque el teléfono esté en silencio, como un video. Si en 3 segundos no arranca, prueba una vez más y si no, lo dice en el botón. */
  var VOZN = 'Es la voz de tu iPhone: quita el modo silencio y sube el volumen.', VOZG = '¿No la oyes? Súbele al volumen y mira si el sonido se va a un Bluetooth.', VOZX = 'Tu iPhone no la dejó sonar. Cierra OVA del todo, ábrela y toca otra vez.';
  function botonVoz(btn, c) { return root.document.contains(btn) ? btn : c._body && c._body.querySelector('[data-lt-voz]'); }
  function ponVoz(btn, c, h, nota) { var b = botonVoz(btn, c), q = b && b.nextElementSibling; if (!b) return; b.innerHTML = h; if (q && q.hasAttribute('data-lt-vozn')) { q.textContent = nota || ''; q.hidden = !nota; } }
  /* La lectura grabada (rama voz, scripts/voz.py). La voz del iPhone se calla con el teléfono en silencio y desde la app no se puede cambiar (25-dic-2026, probado por Osvaldo dos veces); un mp3 suena como un video.
     Si la grabación no llega, sigue la voz del teléfono. */
  function tocar(btn, c, url, plan) {
    var a = new root.Audio(url), k = HABLA = { k: c._id, u: [], a: a, g: true }, S = root.navigator.audioSession, ya = false;
    var fin = function () { if (HABLA !== k) return; HABLA = null; root.clearTimeout(k.t); try { if (S) S.type = 'auto'; } catch (e) { } ponVoz(btn, c, VOZ[0]); };
    var mal = function () { if (HABLA !== k || ya) return; root.clearTimeout(k.t); HABLA = null; try { a.pause(); } catch (e) { } plan(botonVoz(btn, c) || btn); };
    try { if (S) S.type = 'playback'; } catch (e) { }
    a.onplaying = function () { ya = true; root.clearTimeout(k.t); }; a.onended = fin; a.onpause = function () { if (ya) fin(); }; a.onerror = function () { if (ya) fin(); else mal(); };
    k.t = root.setTimeout(mal, 9000); ponVoz(btn, c, VOZ[1], VOZG); var p = a.play(); if (p && p.catch) p.catch(mal);
  }
  function decir(btn, c, V, l) {
    var k = HABLA = { k: c._id, u: [] }, S = root.navigator && root.navigator.audioSession, n = 0, voz = null, pon = function (h) { ponVoz(btn, c, h, h === VOZ[1] ? VOZN : h === VOZ[0] ? '' : VOZX); };
    try { voz = (V.getVoices() || []).filter(function (v) { return /^es([-_](US|MX|419))/i.test(v.lang); })[0] || (V.getVoices() || []).filter(function (v) { return /^es/i.test(v.lang); })[0] || null; } catch (e) { }
    try { var buena = (V.getVoices() || []).filter(function (v) { return /^es/i.test(v.lang) && /paulina|m[oó]nica/i.test(v.name); })[0]; if (buena) voz = buena; } catch (e) { }
    try { if (S) S.type = 'playback'; } catch (e) { }
    var fin = function (h) { if (HABLA !== k) return; HABLA = null; root.clearTimeout(k.t); try { if (S) S.type = 'auto'; } catch (e) { } pon(h || VOZ[0]); };
    var habla = function (otra) {
      if (HABLA !== k) return; if (n >= l.length) { fin(); return; } var s = new root.SpeechSynthesisUtterance(l[n]), ya = false; k.u = [s]; if (otra) voz = null; s.lang = voz ? voz.lang : 'es-US'; if (voz) s.voice = voz;
      s.onstart = function () { ya = true; k.oido = true; root.clearTimeout(k.t); }; s.onend = function () { if (k.u[0] !== s) return; if (!ya && !k.oido) return; n++; habla(); };
      s.onerror = function (e) { if (HABLA === k && k.u[0] === s && !/interrupted|cancell?ed/.test((e && e.error) || '')) falla(otra); };
      root.clearTimeout(k.t); k.t = root.setTimeout(function () { if (!ya && k.u[0] === s) falla(otra); }, 3000); try { V.resume(); V.speak(s); } catch (e) { falla(otra); }
    };
    var falla = function (otra) { if (HABLA !== k) return; if (!otra) { k.u = []; try { V.cancel(); } catch (e) { } root.setTimeout(function () { habla(true); }, 300); return; } try { V.cancel(); } catch (e) { } fin('No arrancó la voz. Toca otra vez'); };
    pon(VOZ[1]); habla();
  }
  /* Números: el guion (reloj.js) y casa contra fuera */
  function guionLt(c, lt, i) {
    var g = lt.x.guion; if (!g) return ''; if (lt.us) return guionUS(c, lt, i || 0); i = i || 0; var e = g[i], x = lt.x, X = root.OVALector, jg = lt.jg, pj = jg && (i ? X.enEscena(jg.j, e, c.gL, c.gV, calificar) : jg.j.p), N = ['Antes de empezar', x.l.c + ' mete primero', x.v.c + ' mete primero', '0-0 al descanso'], P = e.p.map(pc), mx = P.indexOf(Math.max.apply(null, P));
    var fr = i === 0 ? 'Así está el partido ahora.' : i === 3 ? 'Queda medio partido. ' + (P[1] >= P[0] && P[1] >= P[2] ? 'Lo que más sale es el empate.' : x[mx === 0 ? 'l' : 'v'].c + ' todavía sale un poco más, pero el empate sube a ' + P[1] + '%.') : 'Con el gol en el minuto 20, ' + (P[mx] >= 50 ? (mx === 1 ? 'lo que más sale es el empate' : x[mx === 0 ? 'l' : 'v'].c + ' queda con ' + P[mx] + '%') : 'nadie llega a la mitad') + '.';
    return '<section class="pvSec"><div class="pvEt"><span>El guion del partido</span></div><div class="ltG">' + N.map(function (n, k) { return '<button type="button" data-lt-g="' + k + '" aria-pressed="' + (k === i) + '" class="' + (k === i ? 'on' : '') + '">' + esc(n) + '</button>'; }).join('') + '</div>' +
      '<div class="ltB" aria-hidden="true"><i style="flex:' + P[0] + ' 1 0"></i><i style="flex:' + P[1] + ' 1 0"></i><i style="flex:' + P[2] + ' 1 0"></i></div><div class="ltN"><span>' + esc(x.l.c) + ' <b>' + P[0] + '%</b></span><span>Empate <b>' + P[1] + '%</b></span><span>' + esc(x.v.c) + ' <b>' + P[2] + '%</b></span></div><p class="ltS">' + esc(fr) + '</p>' +
      (jg && pj != null ? '<div class="ltY"><span>' + (jg.caro ? 'La buena, pero cara' : jg.ova ? 'La jugada de OVA' : 'La que más sale') + ' (' + claro(jg.j, c).t + ')</span><b>' + pc(pj) + '%</b></div>' : '') + '</section>';
  }
  /* EE. UU. (lectorus.js): sin empate, la visita a la izquierda. NBA sale de relojus.js; NFL y NHL de docs/MEDICION-GUION-US-2026-12.md */
  function guionUS(c, lt, i) {
    var g = lt.x.guion, e = g[i], x = lt.x, S = root.OVALectorUS.D[x.dep], jg = lt.jg, pj = jg ? root.OVALectorUS.enEscena(jg.j, e) : null, cu = x.dep === 'nhl' ? 'tras el 1.º' : 'al descanso', P = [pc(e.p[2]), 0]; P[1] = 100 - P[0]; var m = P[0] >= P[1] ? 0 : 1, N = ['Antes de empezar', x.v.c + ' +' + S.ven + ' ' + cu, x.l.c + ' +' + S.ven + ' ' + cu, 'Iguales ' + cu];
    var fr = i === 0 ? 'Así está el juego ahora.' : P[m] <= 52 ? 'Queda casi parejo.' : [x.v.c, x.l.c][m] + (i === 3 ? ' sigue con un poco más: ' : ' queda con ') + P[m] + '%.';
    return '<section class="pvSec"><div class="pvEt"><span>El guion del juego</span></div><div class="ltG">' + N.map(function (n, k) { return '<button type="button" data-lt-g="' + k + '" aria-pressed="' + (k === i) + '" class="' + (k === i ? 'on' : '') + '">' + esc(n) + '</button>'; }).join('') + '</div>' +
      '<div class="ltB" aria-hidden="true"><i style="flex:' + P[0] + ' 1 0"></i><i style="flex:' + P[1] + ' 1 0"></i></div><div class="ltN"><span>' + esc(x.v.c) + ' <b>' + P[0] + '%</b></span><span>' + esc(x.l.c) + ' <b>' + P[1] + '%</b></span></div><p class="ltS">' + esc(fr) + '</p>' +
      (jg && pj != null ? '<div class="ltY"><span>' + (jg.caro ? 'La buena, pero cara' : jg.ova ? 'La jugada de OVA' : 'La que más sale') + ' (' + claro(jg.j, c).t + ')</span><b>' + pc(pj) + '%</b></div>' : '') + '</section>';
  }
  function campoLt(lt) {
    var a = lt.x.l, b = lt.x.v, A = a.d.aqui, B = b.d.aqui, U = a.d.alla, W = b.d.alla; if (A.n < 3 || B.n < 3) return ''; var f = function (n, d) { return d ? (n / d).toFixed(1) : '—'; };
    var fila = function (t, x, y) { return '<div class="ltF"><b>' + x + '</b><span>' + t + '</span><b>' + y + '</b></div>'; }, bar = function (T, q, z, casa) { var m = Math.max(q.gf / q.n, z.n ? z.gf / z.n : 0) || 1, r = function (l, o) { return o.n ? '<div class="ltH"><span>' + l + '</span><i><u style="width:' + Math.round(100 * o.gf / o.n / m) + '%"></u></i><b>' + (o.gf / o.n).toFixed(1) + '</b></div>' : ''; }; return '<div class="' + (casa ? 'i' : 'd') + '"><small>' + esc(T.c) + '</small>' + r('En casa', casa ? q : z) + r('Fuera', casa ? z : q) + '</div>'; };
    return '<section class="pvSec"><div class="pvEt"><span>Donde juegan hoy</span></div><div class="ltF h"><b>' + esc(a.c) + '<small>en casa</small></b><span></span><b>' + esc(b.c) + '<small>fuera</small></b></div>' +
      fila('Ganó, empató y perdió', A.g + '-' + A.e + '-' + A.p, B.g + '-' + B.e + '-' + B.p) + fila('Mete por partido', f(A.gf, A.n), f(B.gf, B.n)) + fila('Recibe por partido', f(A.gc, A.n), f(B.gc, B.n)) + fila('Dejó al rival en cero', A.cero + ' de ' + A.n, B.cero + ' de ' + B.n) + fila('Se quedó sin meter', A.seco + ' de ' + A.n, B.seco + ' de ' + B.n) +
      '<div class="ltD"><p>Goles que mete por partido</p><div class="ltW">' + bar(a, A, U, true) + bar(b, B, W, false) + '</div></div></section>';
  }
  /* el peligro (xG, 24-dic-2026): lo que crea contra lo que mete, y lo que le crean contra lo que le meten. Sale de lector.js → peligroDe; no mueve ningún % */
  function peligroLt(lt) {
    if (lt.us) return peligroLtUS(lt);
    var a = lt.x.l, b = lt.x.v, A = a.pe, B = b.pe; if (!A || !B) return ''; var f = function (z) { return z == null ? '—' : z.toFixed(1); }, fila = function (t, x, y) { return '<div class="ltF"><b>' + x + '</b><span>' + t + '</span><b>' + y + '</b></div>'; };
    var di = function (T) { var z = T.pe, i = z.gf - z.x, k = z.gc - z.xc, N = '<b>' + esc(T.c) + '</b>', t = i <= -0.3 ? N + ' perdona mucho: crea más de lo que mete.' : i >= 0.3 ? N + ' mete más de lo que crea, y eso suele bajar.' : '', a = t ? ' Atrás ' : 'A ' + N + ' ';
      return t + (k <= -0.3 ? a + 'le crean más de lo que le meten: se está salvando.' : k >= 0.3 ? a + 'le meten más de lo que le crean.' : ''); };
    var m = Math.max(A.x, A.gf, A.xc, A.gc, B.x, B.gf, B.xc, B.gc) || 1, r = function (l, v) { return '<div class="ltH"><span>' + l + '</span><i><u style="width:' + Math.round(100 * v / m) + '%"></u></i><b>' + f(v) + '</b></div>'; }, bl = function (T, k) { var z = T.pe; return '<div class="' + k + '"><small>' + esc(T.c) + '</small>' + r('Crea', z.x) + r('Mete', z.gf) + '<div style="height:9px"></div>' + r('Le crean', z.xc) + r('Le meten', z.gc) + '</div>'; };
    var fr = [di(a), di(b)].filter(Boolean).join(' ') || '<b>Sus números no engañan:</b> los dos meten y reciben más o menos lo que dicen sus ocasiones.';
    return '<section class="pvSec ltPe" data-lt-peligro><div class="pvEt"><span>El peligro</span><small>goles por partido</small></div><p class="ltPf">' + fr + '</p><div class="ltW">' + bl(a, 'i') + bl(b, 'd') + '</div><div style="height:12px"></div>' +
      (A.b != null && B.b != null ? fila('Ocasiones claras', f(A.b), f(B.b)) + fila('Claras que permite', f(A.bc), f(B.bc)) : '') + (A.aqui && B.aqui ? fila('Crea en casa · fuera', f(A.aqui.x), f(B.aqui.x)) + fila('Le crean en casa · fuera', f(A.aqui.xc), f(B.aqui.xc)) : '') +
      '<p class="pvNota">«Crea» son los goles que valían sus ocasiones (xG de ESPN, ' + A.n + ' y ' + B.n + ' partidos). Explica el partido; no mueve el %.</p></section>';
  }
  /* NBA, NHL y NFL: lo que debió anotar según sus tiros o sus yardas (lectorus.js → peligroUS). La visita va a la izquierda */
  function peligroLtUS(lt) {
    var dep = lt.x.dep, U = dep === 'mlb' ? root.OVAPartidoMlb : root.OVALectorUS, a = lt.x.v, b = lt.x.l, A = a.pe, B = b.pe; if (!A || !B || !U || !U.dicePeligro) return ''; var nhl = dep === 'nhl', f = function (z) { return z.toFixed(1); }, L = [A.x, A.gf, A.xc, A.gc, B.x, B.gf, B.xc, B.gc], mx = Math.max.apply(null, L), b0 = nhl ? 0 : Math.max(0, Math.min.apply(null, L) - (mx - Math.min.apply(null, L)) * 0.6), W = nhl ? ['Debió', 'Mete', 'Debió', 'Le meten'] : ['Debió', 'Anota', 'Debió', 'Recibe'];
    var r = function (l, v) { return '<div class="ltH"><span>' + l + '</span><i><u style="width:' + Math.round(100 * (v - b0) / (mx - b0 || 1)) + '%"></u></i><b>' + f(v) + '</b></div>'; }, bl = function (T, k) { var z = T.pe; return '<div class="' + k + '"><small>' + esc(T.c) + '</small>' + r(W[1], z.gf) + r(W[0], z.x) + '<div style="height:9px"></div>' + r(W[3], z.gc) + r(W[2], z.xc) + '</div>'; };
    var fr = [a, b].map(function (T) { var d = U.dicePeligro(dep, T); return d.length ? '<b>' + esc(T.c) + '</b> ' + esc(d.join('. Atrás ')) + '.' : ''; }).filter(Boolean).join(' ') || '<b>Sus números no engañan:</b> los dos anotan y reciben más o menos lo que producen.';
    return '<section class="pvSec ltPe us" data-lt-peligro><div class="pvEt"><span>El peligro</span><small>' + (nhl ? 'goles' : dep === 'mlb' ? 'carreras' : 'puntos') + ' por juego</small></div><p class="ltPf">' + fr + '</p><div class="ltW">' + bl(a, 'i') + bl(b, 'd') + '</div><div style="height:12px"></div>' +
      A.ex.map(function (z, i) { return '<div class="ltF"><b>' + esc(z[1]) + '</b><span>' + esc(z[0]) + '</span><b>' + esc(B.ex[i][1]) + '</b></div>'; }).join('') +
      '<p class="pvNota">«Debió» es lo que valían ' + (nhl ? 'sus tiros a puerta con la puntería normal de la liga' : dep === 'nba' ? 'sus tiros si los triples y los libres entraran como en el resto de la liga' : dep === 'mlb' ? 'sus hits, sus bases por bolas y sus jonrones, los pegara cuando los pegara' : 'sus yardas y primeros intentos') + ' (' + A.n + ' y ' + B.n + ' juegos' + (nhl ? ', sin contar el gol de los penales' : '') + ').' + (b0 > 0 ? ' Las barras no empiezan en 0.' : '') + ' Explica el juego; no mueve el %.</p></section>';
  }
  function pintarLt(cont, c, lt) {   /* lo que va en Números y lo que lee Equipos */
    if (lt) lt.ag = c._ag || null;
    var n = cont && cont.querySelector('[data-lt-num]'); if (n) n.innerHTML = lt ? guionLt(c, lt, n._g || 0) + (lt.us ? '' : campoLt(lt)) + peligroLt(lt) : '';
    var b = c._body; if (b) { b._lt = lt; var m = b.querySelector('[data-pv-p="pveq"]'); if (m && m._lcPinta) m._lcPinta(); }
  }
  /* combinar dos o más jugadas DE ESTE partido: se cuentan juntas en la cuadrícula de marcadores, no se multiplican */
  function combinaHtml(c, sel) {
    if (!sel.length) return '<p class="ltS"><b>¿Quieres juntar dos?</b> Toca ＋ en las que quieras y te digo cuánto salen juntas.</p>'; var X = root.OVALector, M = marcadores(c.gL, c.gV);
    if (sel.length < 2) return '<p class="ltS"><b>' + claro(sel[0], c).t + '</b>. Escoge otra para juntarlas.</p>';
    var p = X.juntas(sel, M, calificar), ps = sel.map(function (j) { return X.juntas([j], M, calificar); }), mn = Math.min.apply(null, ps), fl = sel[ps.indexOf(mn)], pr = ps.reduce(function (a, b) { return a * b; }, 1);
    return '<div class="ltU"><b>' + pc(p) + '%</b><div><p>' + sel.map(function (j) { return claro(j, c).t; }).join(' + ') + '</p><p class="m">' + (p < 0.005 ? 'No pueden salir juntas.' : 'Falla ' + (100 - pc(p)) + ' de cada 100. ' + (Math.abs(p - mn) < 0.005 ? 'Una ya incluye a la otra: juntarlas no agrega nada.' : p > pr + 0.03 ? 'Se ayudan: salen juntas más de lo que parece.' : p < pr - 0.03 ? 'Chocan: salen juntas menos de lo que parece.' : 'No se ayudan ni chocan.') + ' La que más la tumba: ' + claro(fl, c).t + '.') + '</p></div></div><button type="button" class="pvLink" data-lt-cero>Quitar todas</button>';
  }

  /* ---------- JUGADAS ---------- */
  function jugadasDesdeModelo(c) {
    /* sin precios: las del 1X2 de arriba (mercado si hay) y las de goles del modelo, marcadas como tales */
    var u = c.u, r = c.r, o = [], L = esc(c.local), V = esc(c.visita); if (!u) return o;
    if (!c.empate) return [{ id: 'L', n: 'Gana ' + L, p: u[0] }, { id: 'V', n: 'Gana ' + V, p: u[2] }];
    o.push({ id: 'L', n: 'Gana ' + L, p: u[0] }, { id: 'E', n: 'Empate', p: u[1] }, { id: 'V', n: 'Gana ' + V, p: u[2] }, { id: 'LX', n: L + ' o empate', p: u[0] + u[1] }, { id: 'XV', n: V + ' o empate', p: u[2] + u[1] });
    if (r) { [1.5, 2.5, 3.5].forEach(function (l) { if (r.overLin && r.overLin[l] != null) { var k = 'o' + String(l).replace('.', ''); o.push({ id: k, n: 'Más de ' + l + ' goles', p: r.overLin[l], mod: 1 }); } });
      if (r.pBtts != null) o.push({ id: 'bt', n: 'Ambos marcan', p: r.pBtts, mod: 1 });
      try { var g1 = root.gol1T(c.ou ? c.ou[0] : r.overLin[2.5]); if (g1 != null) o.push({ id: 'h05', n: 'Hay gol en el 1er tiempo', p: g1, mod: 1 }); } catch (e) { } }
    return o;
  }
  function filaJugada(j, d, c, lt, sel) {
    var pie = '', bt = ''; if (lt) { var ps = lt.x.dep === 'mlb' ? null : lt.us ? root.OVALectorUS.pasoEn(j, lt.x, calificarUS) : root.OVALector.pasoEn(j, lt.x, calificar); pie = '<div class="ltPi">' + (j.pierde ? 'Se pierde si ' + j.pierde + '. ' : '') + (ps ? 'Pasó en ' + ps.si + ' de ' + ps.n + '.' : '') + '</div>'; if (c.empate && seCalifica(j.id) && !j.l) bt = '<button type="button" class="ltMas' + (sel && sel.some(function (x) { return misma(x, j); }) ? ' on' : '') + '" data-lt-j="' + j.id + '" aria-label="Juntar ' + esc(txt(j.n)) + '">' + (sel && sel.some(function (x) { return misma(x, j); }) ? '✓' : '＋') + '</button>'; }
    var q = claro(j, c), tag = d && misma(d.j, j) ? '<em>★ La de OVA · </em>' : d && d.t && d.t.val && d.t.val.j === j ? '<em>De valor · </em>' : '';
    var precio = j.c > 0 && j.c < 100 ? Math.round(j.c) + '¢' + (j.kal ? '' : ' casa') : (j.mod ? 'modelo' : 'sin precio');
    var gn = GRUPO[j.id] === 'han' && c && c.dep === 'nhl' ? 'Línea de gol' : GNOM[GRUPO[j.id]] || 'Jugada';
    return '<div class="pvJl' + (d && misma(d.j, j) ? ' ova' : '') + '" data-n="' + esc(txt(j.n)) + '" data-g="' + (GRUPO[j.id] || 'gol') + '"><div class="n"><small>' + tag + gn + (q.s ? ' · ' + q.s : '') + '</small>' + q.t + '</div>' + chip(j.p) + '<div class="p ' + conf(j.p)[1] + '">' + pc(j.p) + '%<small>' + precio + '</small></div><div class="pvBl ' + conf(j.p)[1] + '" aria-hidden="true"><i style="width:' + pc(j.p) + '%"></i></div>' + (pie || bt ? '<div class="ltLn">' + pie + bt + '</div>' : '') + '</div>';
  }
  function pintarJugadas(cont, c, d) {
    var pane = cont && cont.querySelector('[data-pv-jgs]'); if (!pane) return;
    var conPrecio = d && d.js && d.js.length, l = conPrecio ? d.js.slice() : jugadasDesdeModelo(c);
    l = l.filter(function (j) { return j.p >= 0.05; }).sort(function (a, b) { return b.p - a.p; });
    var lt = conPrecio ? lecturaDe(c, d) : null, sel = pane._sel = (pane._sel || []).map(function (s) { return l.filter(function (j) { return misma(j, s); })[0]; }).filter(Boolean); pane._l = l;
    var cb = pane.querySelector('[data-lt-comb]'); if (cb) { cb.style.display = lt && c.empate ? '' : 'none'; cb.classList.toggle('fijo', sel.length > 0); cb.querySelector('[data-lt-cc]').innerHTML = lt && c.empate ? combinaHtml(c, sel) : ''; }
    pane.querySelector('[data-pv-lista]').innerHTML = (l.length ? l.map(function (j) { return filaJugada(j, d, c, lt, sel); }).join('') : '<div class="pvCarg">Sin jugadas con precio todavía.</div>') +
      (conPrecio ? '<p class="pvNota">El % sale de la cuota de DraftKings; el precio, de Kalshi si la vende (si dice «casa», de la casa). Confianza: Alta 70%+, Media 60-69, Baja menos de 60.</p>'
        : '<p class="pvNota">Todavía sin precios de Kalshi' + (c.empate ? ': el ganador sale ' + (c.f ? 'del mercado' : 'del modelo') + ' y las de goles del Modelo OVA (solo referencia).' : ' (o el juego ya empezó): aquí solo va el ganador, ' + (c.f ? 'del mercado' : 'del modelo') + '.') + '</p>');
    filtrar(pane);
  }
  function filtrar(pane) {
    var f = pane.getAttribute('data-f') || 'todas';
    [].forEach.call(pane.querySelectorAll('.pvJl'), function (x) { x.style.display = f === 'todas' || x.getAttribute('data-g') === f ? '' : 'none'; });
    var jg = pane.querySelector('[data-pv-jugadores]'), mk = pane.querySelector('[data-pv-marc]'), ls = pane.querySelector('[data-pv-lista]');
    if (jg) jg.style.display = f === 'todas' || f === 'jug' ? '' : 'none';
    if (mk) mk.style.display = f === 'todas' || f === 'gol' ? '' : 'none';
    if (ls) ls.style.display = f === 'jug' ? 'none' : '';
    [].forEach.call(pane.querySelectorAll('.pvFil button'), function (b) { b.classList.toggle('on', b.getAttribute('data-f') === f); });
  }
  function marcadorHtml(c) {
    if (!(c.gL > 0 && c.gV > 0)) return '';
    var M = marcadores(c.gL, c.gV), l = [], i, j, h = '<div class="pvGr"><span></span>';
    for (i = 0; i <= 3; i++) for (j = 0; j <= 3; j++) l.push(M[i][j]);
    var top = l.slice().sort(function (a, b) { return b - a; }), t1 = top[0], t2 = top[2];
    for (j = 0; j <= 3; j++) h += '<span>' + esc(abrev(c.visita)) + ' ' + j + '</span>';
    for (i = 0; i <= 3; i++) { h += '<span>' + i + '</span>'; for (j = 0; j <= 3; j++) { var x = M[i][j]; h += '<b class="' + (x === t1 ? 't1' : x >= t2 ? 't2' : '') + '">' + pc(x) + '%</b>'; } }
    h += '</div>';
    var mi = 0, mj = 0; for (i = 0; i <= 3; i++) for (j = 0; j <= 3; j++) if (M[i][j] > M[mi][mj]) { mi = i; mj = j; }
    return sec('Marcador más probable <small>filas: ' + esc(c.local) + '</small>', h + '<p class="pvNota">' + mi + '-' + mj + ' es el más probable, pero sale solo ' + pc(M[mi][mj]) + ' de cada 100.</p>' +
      '<div class="pvGx"><div><small>Goles esperados · ' + esc(c.local) + '</small><b>' + c.gL.toFixed(2) + '</b></div><div><small>Goles esperados · ' + esc(c.visita) + '</small><b>' + c.gV.toFixed(2) + '</b></div></div>' +
      '<p class="pvNota">' + (c.gMerc ? 'Salen del precio de la casa (ganador y Más/Menos).' : 'Salen del Modelo OVA (no hay precio de la casa).') + '</p>', ' data-pv-marc');
  }
  function abrev(n) { n = String(n || ''); var w = n.split(/\s+/).filter(function (x) { return x.length > 2; }); return (w.length ? w[w.length - 1] : n).slice(0, 3).toUpperCase(); }
  function jugadasBase(c, conJug) {
    var f = c.filtros || [['todas', 'Todas'], ['gan', 'Ganador'], ['gol', 'Goles'], ['amb', 'Ambos'], ['t1', '1er tiempo']];
    if (conJug && !f.some(function (x) { return x[0] === 'jug'; })) f.push(['jug', 'Jugadores']);   /* en NBA, NHL y NFL ya venía: salía dos veces */
    return '<div class="pvW" data-pv-jgs data-f="todas"><div class="pvFil">' + f.map(function (x) { return '<button type="button" data-f="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div class="pvEt" style="margin-top:12px"><span>De más a menos probable</span><small>sale · cuesta</small></div>' +
      (c.empate ? '<div class="ltX" data-lt-comb style="display:none"><div data-lt-cc></div></div>' : '') + '<div data-pv-lista><div class="pvCarg">Leyendo las jugadas…</div></div>' + marcadorHtml(c) +
      (conJug ? '<section class="pvSec" data-pv-jugadores><div class="pvEt">Jugadores</div><div data-pv-jugc><div class="pvCarg">Se cargan al abrir esta pestaña.</div></div></section>' : '') + '</div>';
  }

  /* ---------- NÚMEROS ---------- */
  function tsDe(m) { try { return m.ts || (typeof root.tsPartido === 'function' ? root.tsPartido(m) : 0) || 0; } catch (e) { return 0; } }
  function barras(c, d) {
    var a = temporada(c.local, c), b = temporada(c.visita, c); if (!a || !b) return '';
    var row = function (lab, x, y, mejor, fmt) {
      var s = x + y, fa = s > 0 ? x / s : 0.5, fb = s > 0 ? y / s : 0.5, wa = mejor === 'mas' ? x > y : mejor === 'menos' ? x < y : false, wb = mejor === 'mas' ? y > x : mejor === 'menos' ? y < x : false;
      return '<div class="pvCm"><div class="r"><b class="' + (wa ? 'w' : '') + '">' + fmt(x) + '</b><span>' + lab + '</span><b class="' + (wb ? 'w' : '') + '">' + fmt(y) + '</b></div>' +
        '<div class="bb"><div><i class="' + (wa ? 'wl' : '') + '" style="width:' + (fa * 100).toFixed(0) + '%"></i></div><div><i class="' + (wb ? 'wv' : '') + '" style="width:' + (fb * 100).toFixed(0) + '%"></i></div></div></div>';
    };
    var f1 = function (x) { return x.toFixed(1); }, n0 = function (x) { return String(Math.round(x)); }, pcf = function (x) { return Math.round(x) + '%'; };
    var h = '<div class="pvEq"><span class="l">' + esc(c.local) + '</span><span>' + a.n + ' y ' + b.n + ' partidos</span><span class="v">' + esc(c.visita) + '</span></div>' +
      row('Goles a favor por partido', a.gf / a.n, b.gf / b.n, 'mas', f1) + row('Goles en contra por partido', a.gc / a.n, b.gc / b.n, 'menos', f1) +
      row('Puntos por partido', a.pts / a.n, b.pts / b.n, 'mas', f1) + row('Partidos sin recibir gol', a.cs, b.cs, 'mas', n0);
    try { var eq = d && d.i && d.i.eq, ti = function (e) { var l = (e && e.ti || []).filter(Boolean); return l.length >= 3 ? l.reduce(function (s, x) { return s + x.sf; }, 0) / l.length : null; };
      if (eq) { var ta = ti(eq[0]), tb = ti(eq[1]); if (ta != null && tb != null) h += row('Tiros a puerta (últimos 5)', ta, tb, 'mas', f1); } } catch (e) { }
    h += row('Juegos con más de 2.5', 100 * a.o25 / a.n, 100 * b.o25 / b.n, '', pcf) + row('Juegos con ambos marcando', 100 * a.bt / a.n, 100 * b.bt / b.n, '', pcf);
    return sec('La temporada <small>esta competencia</small>', h) + ultimos5([c.local, c.visita].map(function (n) { return [n, (c.terminados || []).filter(function (m) { return (c.mismo(m.local, n) || c.mismo(m.visita, n)) && m.golesLocal != null && m.golesVisita != null; }).sort(function (x, y) { return tsDe(y) - tsDe(x); }).slice(0, 5).reverse().map(function (m) { return +m.golesLocal + +m.golesVisita; })]; }), 2.5, 'goles', true);
  }
  function numerosBase(c) {
    return '<div class="pvW" data-pv-nums>' + '<div data-lt-num></div>' + '<div data-pv-barras>' + (c.barras ? c.barras(null) : barras(c, null)) + '</div>' +
      '<section class="pvSec"><div class="pvEt">De dónde sale el % <small>paso a paso</small></div><div data-pv-paso><div class="pvCarg">Se arma al abrir esta pestaña.</div></div></section>' +
      '<section class="pvSec" data-pv-merc><div class="pvEt">El mercado da el %</div></section>' +
      '<section class="pvSec" data-pv-mod><div class="pvEt">El Modelo OVA · segunda opinión</div></section><div data-pv-numx></div></div>';
  }

  /* Noche color (22-dic-2026): lo largo de Números (paso a paso, tramos, escaleras) sale plegado; las barras, el mercado y el modelo quedan a la vista */
  function plegar(pNum) {
    var D = root.document, l = [].slice.call(pNum.querySelectorAll('[data-pv-numx]>.pvSec')), pp = pNum.querySelector('[data-pv-paso]'); if (pp) l.unshift(pp.parentNode);
    l.forEach(function (x) { var et = x.querySelector('.pvEt'); if (!et || x.style.display === 'none') return;
      var d = D.createElement('details'), m = D.createElement('summary'); d.className = 'pvSec pvPl'; m.className = 'pvEt'; m.innerHTML = '<span>' + et.innerHTML + '</span>'; x.removeChild(et); d.appendChild(m);
      while (x.firstChild) d.appendChild(x.firstChild); x.parentNode.replaceChild(d, x); });
  }

  /* ---------- EQUIPOS ---------- */
  function equipos(paneFor, w, ctxV4, eL, eV) {
    var hijos = [].slice.call(paneFor.childNodes), grupos = [], cur = null;
    hijos.forEach(function (n) { if (n.nodeType === 1 && n.tagName === 'H3') { cur = { t: n.textContent, l: [] }; grupos.push(cur); n.parentNode.removeChild(n); } else if (cur) cur.l.push(n); });
    var de = function (re) { var g = grupos.filter(function (x) { return re.test(x.t); })[0]; return g ? g.l : []; };
    var S = function (t, nodos, extra) { if (!nodos || !nodos.length) return; var s = root.document.createElement('section'); s.className = 'pvSec'; if (extra) s.setAttribute(extra, '');
      s.innerHTML = '<div class="pvEt">' + t + '</div>'; nodos.forEach(function (n) { s.appendChild(n); }); w.appendChild(s); };
    S('Últimos 5', de(/Forma reciente/i));
    S('Bajas y clima', de(/Lesionados/i));
    if (ctxV4 && ctxV4.length) S('Cómo vienen jugando y contexto <small>no mueve el %</small>', ctxV4);
    S('Cara a cara', de(/Cara a cara/i));
    S('Goles · últimos 10', de(/Tendencias/i));
    try { if (typeof root.tablaPosicionesHtml === 'function') { var t = root.document.createElement('div'); t.innerHTML = root.tablaPosicionesHtml(eL, eV); if (t.textContent.trim()) S('Tabla', [t]); } } catch (e) { }
    S('Noticias', de(/noticias/i));
    grupos.forEach(function (g) { if (!/Forma reciente|Lesionados|Cara a cara|Tendencias|noticias/i.test(g.t)) S(esc(g.t), g.l); });
  }

  /* ---------- cabecera (como la pantalla Hoy): cuándo y dónde, la barra de 3 colores y los 3 % ---------- */
  function cuando(c) {
    var liga = c.liga || '';
    if (c.fin) return '<b>Final ' + (c.izq === 'V' ? c.fin[1] + '–' + c.fin[0] : c.fin[0] + '–' + c.fin[1]) + '</b>' + (liga ? '<br>' + esc(liga) : '');
    if (!(c.ts > 0)) return esc(liga);
    if (c.ts < Date.now()) return '<span class="vv">● En juego</span>' + (liga ? '<br>' + esc(liga) : '');
    var d = new Date(c.ts), h = '', dia = '';
    try { h = d.toLocaleTimeString('es-US', { hour: 'numeric', minute: '2-digit' }); } catch (e) { h = d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
    var hoy = new Date(); hoy.setHours(0, 0, 0, 0); var k = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - hoy) / 864e5);
    dia = k === 0 ? 'hoy' : k === 1 ? 'mañana' : ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][d.getDay()] + ' ' + d.getDate();
    return dia + ' ' + esc(h) + (liga ? '<br>' + esc(liga) : '');
  }
  /* si el juego empieza con la tarjeta abierta, la etiqueta sale sola */
  if (root.document && root.setInterval) root.setInterval(function () { if (!root.document.hidden) [].forEach.call(root.document.querySelectorAll('.pvHead .an[hidden]'), function (x) { if (+x.getAttribute('data-pv-an') < Date.now()) x.hidden = false; }); }, 30000);
  function cabecera(c) {
    if (!c.u) return '';
    var u = c.u, P = function (x) { return Math.round(100 * x); };
    /* ya empezado: se dice si los % son de antes o el precio de ahora (con 0–2 un «46%» de antes parecía de ahora; 21-dic-2026) */
    var vivo = /en vivo/i.test(c.fuente || '') && !!c.f, ya = c.ts > 0 && c.ts < Date.now();
    return '<div class="pvHead"><div class="cu">' + cuando(c) + '</div>' + (c.ts > 0 ? '<div class="an" data-pv-an="' + (+c.ts) + '"' + (ya ? '' : ' hidden') + '>' + (vivo ? 'Precio de ahora' : 'Antes del juego') + '</div>' : '') +
      (c.empate ? '<div class="br" aria-hidden="true"><i style="flex:' + P(u[0]) + '"></i><i style="flex:' + P(u[1]) + '"></i><i style="flex:' + P(u[2]) + '"></i></div>' +
      '<div class="ps"><div><b>' + P(u[0]) + '%</b><span>' + esc(c.local) + '</span></div><div><b>' + P(u[1]) + '%</b><span>Empate</span></div><div><b>' + P(u[2]) + '%</b><span>' + esc(c.visita) + '</span></div></div>'
      /* sin empate (EE. UU., tenis): dos colores; a la izquierda la visita, como en las apps */
      : (function () { var a = c.izq === 'V' ? [u[2], c.visita, u[0], c.local] : [u[0], c.local, u[2], c.visita];
          return '<div class="br dos" aria-hidden="true"><i style="flex:' + P(a[0]) + '"></i><i style="flex:' + P(a[2]) + '"></i></div><div class="ps dos"><div><b>' + P(a[0]) + '%</b><span>' + esc(a[1]) + '</span></div><div><b>' + P(a[2]) + '%</b><span>' + esc(a[3]) + '</span></div></div>'; })()) +
      '<div class="fu">' + (c.f ? 'Del mercado (' + esc(c.fuente) + ')' : 'Del Modelo OVA (sin precio del mercado)') + (c.extraCab ? ' · ' + c.extraCab : c.gL > 0 && c.gV > 0 ? ' · goles esperados ' + c.gL.toFixed(1) + '–' + c.gV.toFixed(1) : '') + '</div></div>';
  }

  /* ---------- montar: después de pintarGameBody, con todo lo de antes ya pintado ---------- */
  /* ---------- el motor, igual para todos los deportes. o = {body, tabs, ver, c, viejos:[paneles de antes a esconder], numMover(w), eqArmar(w, ctxV4), paso(box), jug(box) o null, idBase} ---------- */
  function montarGen(o) {
    var bodyEl = o.body, tabs = o.tabs, ver = o.ver, c = o.c, D = root.document; c._body = bodyEl;
    if (!tabs || !ver || tabs.getAttribute('data-pv')) return;
    if (c.u) bodyEl.setAttribute('data-pv-fav', (c.fi === 0) === (c.izq !== 'V') ? 'i' : 'd');   /* de qué lado va el favorito: lleva el color del deporte (Noche color) */
    estilo(); tabs.setAttribute('data-pv', '1'); tabs.classList.add('pvTabs');
    /* la jugada de antes se apaga antes de que lajugada.js la busque (la pantalla nueva la pide en datos, una sola vez); si trae el juego, se usa ese */
    [].forEach.call(ver.querySelectorAll('[data-jugada]'), function (x) { try { if (!c.x) c.x = JSON.parse(x.getAttribute('data-jugada')); } catch (e) { } x.parentNode.removeChild(x); });
    /* 1) arriba de las pestañas, la cabecera como la pantalla Hoy (la de antes, con el aro, se queda en el Veredicto escondido) */
    var cab = cabecera(c), hero = ver.querySelector('.ovaHero');
    if (cab) { var hd = D.createElement('div'); hd.innerHTML = cab; bodyEl.insertBefore(hd.firstChild, tabs); } else if (hero) bodyEl.insertBefore(hero, tabs);
    /* 2) las pestañas nuevas (En vivo la agrega envivo.js al final) */
    [].slice.call(tabs.querySelectorAll('.tb')).forEach(function (b) { if (!b.classList.contains('evTabBtn')) b.parentNode.removeChild(b); });
    var conJug = !!o.jug;
    var T = [['ver', 'dec', 'Decidir'], ['jgs', 'jgs', 'Jugadas'], ['nums', 'nums', 'Números'], ['pveq', 'pveq', 'Equipos']], ev = tabs.querySelector('.evTabBtn');
    T.forEach(function (t, i) { var b = D.createElement('button'); b.type = 'button'; b.className = 'tb' + (i ? '' : ' on'); b.setAttribute('data-t', t[0]); b.setAttribute('data-pv-t', t[1]); b.textContent = t[2]; tabs.insertBefore(b, ev || null); });
    /* 3) los paneles nuevos (con data-p para envivo.js y con id si la app usa ids) */
    var P = {}, mk = function (k, html) { var d = D.createElement('div'); d.className = 'pane'; if (o.idBase) d.id = o.idBase + k; d.setAttribute('data-p', k); d.setAttribute('data-pv-p', k); d.innerHTML = html; ver.parentNode.insertBefore(d, ver); P[k] = d; return d; };
    var pDec = mk('dec', decidirBase(c)), pJgs = mk('jgs', jugadasBase(c, conJug)), pNum = mk('nums', numerosBase(c)), pEq = mk('pveq', '<div class="pvW" data-pv-eq></div>');
    /* la 🏆 de la liga: una copia del hueco para Decidir (liga.js llena todos los huecos de la página) */
    try { var lg = ver.querySelector('.ovaLiga:not([data-ok])'); if (lg) { var cl = lg.cloneNode(false); cl.removeAttribute('data-mov'); pDec.querySelector('[data-pv-resto]').appendChild(cl); } } catch (e) { }
    /* 4) Números: los pasos 1 y 2 del Veredicto (mercado y modelo) y «Cómo se lee» se mudan aquí; luego lo propio del deporte */
    var v4 = ver.querySelector('.rv.v4'), cajas = v4 ? [].slice.call(v4.children).filter(function (n) { return n.classList && n.classList.contains('v4Caja') && !n.classList.contains('v4Concl'); }) : [];
    if (cajas[0]) pNum.querySelector('[data-pv-merc]').appendChild(cajas[0]); else pNum.querySelector('[data-pv-merc]').style.display = 'none';
    if (cajas[1]) pNum.querySelector('[data-pv-mod]').appendChild(cajas[1]); else pNum.querySelector('[data-pv-mod]').style.display = 'none';
    try { if (o.numMover) o.numMover(pNum.querySelector('[data-pv-numx]')); } catch (e) { }
    [].forEach.call(ver.querySelectorAll('details.comoLee'), function (x) { if (/Cómo se lee|confiable/i.test(x.textContent.slice(0, 80))) pNum.querySelector('.pvW').appendChild(x); });
    if (!o.paso) { var pp = pNum.querySelector('[data-pv-paso]'); if (pp) pp.parentNode.style.display = 'none'; }
    if (D.documentElement.hasAttribute('data-col')) plegar(pNum);
    /* 5) Equipos: lo de Forma de antes + el contexto del paso 3 (cómo vienen jugando, memoria, observaciones) */
    var ctxV4 = []; try { var det = cajas[2] && cajas[2].querySelector('details[data-v4-ctx]'); if (det) ctxV4 = [].slice.call(det.childNodes).filter(function (n) { return !(n.tagName === 'SUMMARY'); });
      var sen = cajas[2] && [].slice.call(cajas[2].childNodes).filter(function (n) { return n !== det && n.nodeType === 1 && !/v4Paso|v4Tit/.test(n.className || '') && n.textContent.trim(); });
      if (sen && sen.length) ctxV4 = sen.concat(ctxV4); } catch (e) { }
    try { o.eqArmar(pEq.querySelector('[data-pv-eq]'), ctxV4); } catch (e) { if (root.console) root.console.error('partido.js equipos', e); }
    /* 6) que se vea Decidir */
    var viejos = o.viejos || [];
    var mostrar = function (k) {
      var kk = k === 'jug' ? 'jgs' : k;
      [].forEach.call(tabs.querySelectorAll('.tb'), function (b) { b.classList.toggle('on', b.getAttribute('data-pv-t') === kk || (k === 'evv' && b.classList.contains('evTabBtn'))); });
      [].forEach.call(bodyEl.querySelectorAll('.pane'), function (x) { x.classList.toggle('on', x === P[kk]); });
      if (k === 'nums' && o.paso) { var box = pNum.querySelector('[data-pv-paso]'); if (box && !box.getAttribute('data-ok')) { box.setAttribute('data-ok', '1'); try { o.paso(box); } catch (e) { box.innerHTML = '<div class="pvCarg">No se pudo armar el paso a paso de este juego.</div>'; } } }
      if ((k === 'jgs' || k === 'jug') && conJug) { var bj = pJgs.querySelector('[data-pv-jugc]'); if (bj && !bj.getAttribute('data-ok')) { bj.setAttribute('data-ok', '1'); bj.innerHTML = ''; try { o.jug(bj); } catch (e) { bj.innerHTML = '<div class="pvCarg">No se pudieron leer los jugadores.</div>'; } } }
    };
    tabs._pvMostrar = mostrar;
    mostrar('dec');
    tabs.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.tb[data-pv-t]'); if (!b) return; e.stopPropagation(); mostrar(b.getAttribute('data-pv-t')); });
    if (bodyEl._pvClick) bodyEl.removeEventListener('click', bodyEl._pvClick);   /* al repintar no se apilan los toques */
    bodyEl.addEventListener('click', bodyEl._pvClick = function (e) {
      var t = e.target.closest && e.target.closest('[data-lt-voz],[data-lt-g],[data-lt-j],[data-lt-cero],[data-pv-caja],[data-pv-ir],[data-pv-guardar],[data-pv-otra],.pvFil button,.lcB'); if (!t || !bodyEl.contains(t)) return; e.stopPropagation();
      if (t.hasAttribute('data-lt-voz')) { hablar(t, c, bodyEl._lt); return; }
      if (t.hasAttribute('data-lt-g')) { var gn = pNum.querySelector('[data-lt-num]'); gn._g = +t.getAttribute('data-lt-g'); pintarLt(bodyEl, c, bodyEl._lt); return; }
      if (t.hasAttribute('data-lt-j') || t.hasAttribute('data-lt-cero')) { var pj = pJgs.querySelector('[data-pv-jgs]'), ij = t.getAttribute('data-lt-j'), ls = pj._sel || []; pj._sel = !ij ? [] : ls.some(function (x) { return x.id === ij; }) ? ls.filter(function (x) { return x.id !== ij; }) : ls.concat((pj._l || []).filter(function (x) { return x.id === ij; })); pintarJugadas(pJgs, c, pDec._pvD); return; }
      if (t.hasAttribute('data-pv-caja')) { var kc = t.getAttribute('data-pv-caja'), ab = t.getAttribute('aria-expanded') === 'true', bx = t.parentNode.parentNode;
        [].forEach.call(bx.querySelectorAll('[data-pv-caja]'), function (x) { x.setAttribute('aria-expanded', String(x === t && !ab)); });
        [].forEach.call(bx.querySelectorAll('[data-pv-mas]'), function (x) { x.hidden = ab || x.getAttribute('data-pv-mas') !== kc; }); return; }
      if (t.hasAttribute('data-pv-ir')) { var k = t.getAttribute('data-pv-ir'); if (k === 'evv') { var eb = tabs.querySelector('.evTabBtn'); if (eb) eb.click(); } else mostrar(k); return; }
      if (t.hasAttribute('data-pv-otra')) { pintarDecidir(pDec, c, null); pDec.querySelector('[data-pv-jug]').innerHTML = jugadaEsperando(c); pDec._pvT = Date.now(); cargarDecidir(pDec, c); return; }
      if (t.hasAttribute('data-pv-guardar')) { guardar(t, pDec._pvD, c); return; }
      var w = t.closest('[data-pv-jgs]'); if (w) { w.setAttribute('data-f', t.getAttribute('data-f')); filtrar(w); if (t.getAttribute('data-f') === 'jug') mostrar('jug'); }
    });
    /* 7) la jugada (con precios) llega después */
    pintarJugadas(pJgs, c, null);
    cargarDecidir(pDec, c);
    /* se pone al día solo mientras esté abierto y a la vista (también al volver a la app); si el juego se cierra o se repinta, este reloj se apaga */
    pDec._pvT = Date.now(); var alVer = function () { if (!D.contains(pDec)) { clearInterval(rjD); D.removeEventListener('visibilitychange', alVer); return; } if (!D.hidden && tabs.offsetParent) { alDia(pDec, c); pintarHora(pDec, c); } }, rjD = setInterval(alVer, 2e4); D.addEventListener('visibilitychange', alVer);
    /* las barras pueden mejorar cuando llegan los tiros a puerta */
    if (!c.barras) { var reb = setInterval(function () { if (!D.contains(pDec)) { clearInterval(reb); return; } if (pDec._pvListo) { clearInterval(reb); if (!(pDec._pvD && pDec._pvD.i)) return; var bb = pNum.querySelector('[data-pv-barras]'); if (bb) bb.innerHTML = barras(c, pDec._pvD); } }, 1500); }
    /* 8) Noche color: Jugadas, Números y Equipos ordenados para leer el partido (lectura.js) */
    try { if (root.OVALectura && D.documentElement.hasAttribute('data-col')) root.OVALectura.aplicar(bodyEl); } catch (e) { if (root.console) root.console.error('lectura.js', e); }
    return P;
  }

  /* ---------- FÚTBOL (futbol.html, pintarGameBody) ---------- */
  function montar(bodyEl, p, eL, eV) {
    if (!activo() || !bodyEl || !root.document) return;
    var tabs = bodyEl.querySelector('.tabs[id$="tabs"]'); if (!tabs) return;
    var id = tabs.id.slice(0, -4), D = root.document, ver = D.getElementById(id + 'ver'), pFor = D.getElementById(id + 'for');
    if (!ver || !pFor) return;
    var c = contexto(p, eL, eV), G = root;
    c.dep = 'fut'; c.empate = true; c.izq = 'L';
    try { c.liga = (G.LIGAS && G.LIGAS[G.LIGA_ACTUAL] && G.LIGAS[G.LIGA_ACTUAL].nombre) || ''; } catch (e) { }
    if (p.terminado) c.fin = [p.golesLocal, p.golesVisita];
    c.guardar = function (j) { if (typeof G.guardarPick !== 'function') return false; G.guardarPick({ liga: G.LIGA_ACTUAL, local: c.local, visita: c.visita, fecha: p.fecha || '', mercado: 'J', jid: j.id, linea: j.l || null, seleccion: txt(j.n), probModelo: j.p, cuota: americana(j.c), centavos: Math.round(j.c), fuente: 'partido' }); return true; };
    var conJug = !!(G.OVAJugFutbol && c.slug && D.getElementById(id + 'jug'));
    montarGen({ body: bodyEl, tabs: tabs, ver: ver, c: c, idBase: id,
      paso: function (box) { var base = G.bloqueBase(eL, eV, p.local, p.visita); box.innerHTML = G.pasoF(p, base, ''); if (G.OVAPaso && G.OVAPaso.enlazar) G.OVAPaso.enlazar(box); },
      jug: conJug ? function (box) { G.OVAJugFutbol.pintar(box, { p: p, slug: G.ESPN_SLUG[G.LIGA_ACTUAL], liga: G.LIGA_ACTUAL, terminados: G.TERMINADOS, mismoEquipo: G.mismoEquipo, parseESPN: G.parseESPN, base: G.ESPN_BASE, guardar: G.guardarPick }); } : null,
      eqArmar: function (w, ctxV4) { equipos(pFor, w, ctxV4, eL, eV); } });
  }
  function guardar(btn, d, c) {
    var id = btn.getAttribute('data-pv-guardar'), l = btn.getAttribute('data-pv-l') || ''; if (!d || !d.js || !c.guardar) return;
    var j = d.js.filter(function (x) { return x.id === id && lin(x) === l; })[0]; if (!j || americana(j.c) == null) return;
    if (c.guardar(j) !== false) { btn.textContent = '✓ Guardado'; btn.disabled = true; }
  }

  /* ---------- EE. UU.: lo que tienen en común NBA, NHL, NFL y MLB ---------- */
  /* la temporada de cada equipo en barras, con los juegos ya jugados que tiene la app: [{h, a, hs, as, ts}] */
  function barrasUS(c, juegos, temp, pts) {
    var de = function (id) { var l = (juegos || []).filter(function (x) { return (x.h === id || x.a === id) && x.hs != null && x.as != null && (!temp || temp(x.ts) === temp(c.ts || Date.now())); }).sort(function (a, b) { return b.ts - a.ts; });
      if (l.length < 3) return null; var o = { n: l.length, pf: 0, pc: 0, w: 0, w10: 0, n10: Math.min(10, l.length), wc: 0, nc: 0 };
      l.forEach(function (x, i) { var loc = x.h === id, f = +(loc ? x.hs : x.as), cc = +(loc ? x.as : x.hs); o.pf += f; o.pc += cc; if (f > cc) { o.w++; if (i < 10) o.w10++; } if (loc === (id === c.idL)) { o.nc++; if (f > cc) o.wc++; } }); return o; };
    var a = de(c.idL), b = de(c.idV); if (!a || !b) return '';
    var izq = c.izq === 'V' ? [b, a, c.visita, c.local] : [a, b, c.local, c.visita];
    var row = function (lab, x, y, mejor, fmt) {
      var s = x + y, fa = s > 0 ? x / s : 0.5, fb = s > 0 ? y / s : 0.5, wa = mejor === 'mas' ? x > y : mejor === 'menos' ? x < y : false, wb = mejor === 'mas' ? y > x : mejor === 'menos' ? y < x : false;
      return '<div class="pvCm"><div class="r"><b class="' + (wa ? 'w' : '') + '">' + fmt(x) + '</b><span>' + lab + '</span><b class="' + (wb ? 'w' : '') + '">' + fmt(y) + '</b></div>' +
        '<div class="bb"><div><i class="' + (wa ? 'wl' : '') + '" style="width:' + (fa * 100).toFixed(0) + '%"></i></div><div><i class="' + (wb ? 'wv' : '') + '" style="width:' + (fb * 100).toFixed(0) + '%"></i></div></div></div>';
    };
    var f1 = function (x) { return x.toFixed(1); }, pcf = function (x) { return Math.round(x) + '%'; }, n0 = function (x) { return String(x); };
    var A = izq[0], B = izq[1], unid = pts || 'puntos';
    var h = '<div class="pvEq"><span class="l">' + esc(izq[2]) + '</span><span>' + A.n + ' y ' + B.n + ' juegos</span><span class="v">' + esc(izq[3]) + '</span></div>' +
      row(mas1(unid) + ' a favor por juego', A.pf / A.n, B.pf / B.n, 'mas', f1) + row(mas1(unid) + ' en contra por juego', A.pc / A.n, B.pc / B.n, 'menos', f1) +
      row('Ganados', 100 * A.w / A.n, 100 * B.w / B.n, 'mas', pcf) + row('Ganados de los últimos ' + Math.min(A.n10, B.n10), A.w10, B.w10, 'mas', n0) +
      row((c.izq === 'V' ? 'Fuera · en casa' : 'En casa · fuera') + ' (ganados)', A.nc ? 100 * A.wc / A.nc : 0, B.nc ? 100 * B.wc / B.nc : 0, 'mas', pcf);
    /* últimos 5 contra la línea del total de hoy; en NHL el gol del shootout no cuenta */
    var u5 = function (id) { return (juegos || []).filter(function (x) { return (x.h === id || x.a === id) && x.hs != null && x.as != null && x.done !== false && !(c.ts > 0 && x.ts >= c.ts) && (!temp || temp(x.ts) === temp(c.ts || Date.now())); }).sort(function (p, q) { return q.ts - p.ts; }).slice(0, 5).reverse().map(function (x) { return +x.hs + +x.as - (x.so ? 1 : 0); }); };
    var ids = c.izq === 'V' ? [c.idV, c.idL] : [c.idL, c.idV];
    return sec('La temporada <small>ya jugados</small>', h) + ultimos5([[izq[2], u5(ids[0])], [izq[3], u5(ids[1])]], c.linTot, unid, c.dep !== 'nba');
  }
  /* agrupa lo de una pestaña vieja por sus <h3> y lo pasa a secciones nuevas: mapa = [[regex, título nuevo]] en el orden en que se quieren */
  function porTitulos(viejo, w, mapa, ctxV4, ctxTit) {
    var grupos = [], cur = null;
    [].slice.call(viejo.childNodes).forEach(function (n) { if (n.nodeType === 1 && n.tagName === 'H3') { cur = { t: n.textContent, l: [] }; grupos.push(cur); n.parentNode.removeChild(n); } else if (cur) cur.l.push(n); else { cur = { t: '', l: [n] }; grupos.push(cur); } });
    var S = function (t, nodos) { if (!nodos || !nodos.length || !nodos.some(function (n) { return n.nodeType === 1 || (n.textContent || '').trim(); })) return; var s = root.document.createElement('section'); s.className = 'pvSec';
      s.innerHTML = t ? '<div class="pvEt">' + t + '</div>' : ''; nodos.forEach(function (n) { s.appendChild(n); }); w.appendChild(s); };
    var usados = [];
    mapa.forEach(function (m) {
      if (m === 'ctx') { if (ctxV4 && ctxV4.length) S(ctxTit || 'Cómo vienen jugando y contexto <small>no mueve el %</small>', ctxV4); return; }
      if (typeof m === 'function') { m(S); return; }
      grupos.forEach(function (g) { if (usados.indexOf(g) < 0 && m[0].test(g.t)) { usados.push(g); S(m[1] == null ? esc(g.t) : m[1], g.l); } });
    });
    grupos.forEach(function (g) { if (usados.indexOf(g) < 0) S(esc(g.t), g.l); });
  }
  var FIL_US = [['todas', 'Todas'], ['gan', 'Ganador'], ['han', 'Hándicap'], ['tot', 'Total'], ['eqp', 'Por equipo']];

  /* ---------- NBA, NHL y NFL: k = {dep, liga, unid, pr, mk, H, A, juegos, temp, guardar(pick), paso(box), jug(box)} ---------- */
  function montarUS(body, g, k) {
    if (!activo() || !body || !root.document) return;
    var tabs = body.querySelector('.tabs'), ver = body.querySelector('.pane[data-p="ver"]'), pFor = body.querySelector('.pane[data-p="for"]'), pNumV = body.querySelector('.pane[data-p="num"]');
    if (!tabs || !ver || !pFor) return;
    var H = k.H, A = k.A, pr = k.pr, mk = k.mk;
    var corto = function (n) { try { return root.OVAAnalista && root.OVAAnalista.corto ? root.OVAAnalista.corto(n, k.dep) : n; } catch (e) { return n; } };
    var pS = mk ? mk.p : pr ? pr.pH : null;
    var c = { dep: k.dep, empate: false, izq: 'V', local: corto(H.n), visita: corto(A.n), idL: g.h, idV: g.a, ts: g.done ? 0 : g.ts, liga: k.liga, filtros: FIL_US.concat(k.jug ? [['jug', 'Jugadores']] : []),
      x: { dep: k.dep, slug: '', id: String(g.id), local: H.n, visita: A.n, ts: g.ts } };
    if (k.dep === 'nhl') c.filtros = c.filtros.map(function (f) { return f[0] === 'han' ? ['han', 'Línea de gol'] : f; });
    if (pS != null) { c.u = [pS, 0, 1 - pS]; c.fi = pS >= 0.5 ? 0 : 2; c.fav = c.fi === 0 ? c.local : c.visita; }
    if (mk) { c.f = [mk.p, 0, 1 - mk.p]; c.fuente = mk.src === 'pin' ? 'Pinnacle' : mk.src === 'pred' ? (mk.live ? 'Polymarket en vivo' : 'Polymarket') : 'ESPN'; }
    if (pr) { var mS = pr.pHMod != null ? pr.pHMod : pr.pH;   /* el modelo SOLO: pr.pH ya trae casi todo el precio, y «coinciden» salía siempre (arreglado el 24-dic-2026) */
      c.mod = [mS, 0, 1 - mS]; c.pm = pr.pm; c.pt = pr.pt; c.extraCab = 'margen ' + (pr.pm >= 0 ? c.local : c.visita) + ' ' + Math.abs(pr.pm).toFixed(1) + ' · total ' + pr.pt.toFixed(1); }
    try { if (g.odds && isFinite(g.odds.total)) c.linTot = +g.odds.total; } catch (e) { }
    if (g.done && g.hs != null) { c.fin = [g.hs, g.as]; c.ts = 0; }
    c.juegos = k.juegos || []; c.temp = k.temp || null;
    c.barras = function () { try { return barrasUS(c, k.juegos || [], k.temp || null, k.unid || 'puntos'); } catch (e) { return ''; } };
    c.guardar = k.guardar ? function (j) { k.guardar({ hId: g.h, aId: g.a, hN: H.n, aN: A.n, ts: g.ts, mercado: 'J', jid: j.id, linea: j.l == null ? null : j.l, side: j.a, seleccion: txt(j.n), cuota: americana(j.c), prob: j.p, centavos: Math.round(j.c), fuente: 'partido' }); return true; } : null;
    var posEl = null, adj = [].filter.call(ver.querySelectorAll('details.comoLee'), function (x) { return /Ajuste manual/i.test(x.textContent.slice(0, 60)); })[0];
    montarGen({ body: body, tabs: tabs, ver: ver, c: c, paso: k.paso || null, jug: k.jug || null,
      numMover: function (w) { if (!pNumV) return; posEl = pNumV.querySelector('[data-pos]'); if (posEl) { var h3 = posEl.previousElementSibling; if (h3 && h3.tagName === 'H3') h3.parentNode.removeChild(h3); posEl.parentNode.removeChild(posEl); }
        porTitulos(pNumV, w, [[/^$/, 'Del modelo de OVA'], [/tramo|cuarto|mitad|periodo/i, null], [/Margen/i, null], [/hándicap|línea de gol/i, null], [/totales/i, 'Escalera de totales']]); },
      eqArmar: function (w, ctxV4) {
        porTitulos(pFor, w, [[/Forma reciente/i, 'Últimos juegos'], [/Lesionados/i, 'Bajas'], function (S) { if (adj) S('', [adj]); }, 'ctx', [/Cara a cara/i, 'Cara a cara'], function (S) { if (posEl) S('Tabla', [posEl]); }], ctxV4); } });
  }
  /* NBA: todo vive en nba.html (variables globales) */
  function montarNBA(body, g) {
    /* eslint-disable no-undef */
    var Tf = typeof T === 'function' ? T : function () { return { n: '?', ab: '?' }; }, H = Tf(g.h), A = Tf(g.a), pr = null, mk = null;
    try { pr = prediccion(g); } catch (e) { } try { mk = mkPN(g); } catch (e) { }
    montarUS(body, g, { dep: 'nba', liga: 'NBA', unid: 'puntos', pr: pr, mk: mk, H: H, A: A, juegos: typeof GAMES !== 'undefined' ? GAMES : [], temp: typeof seasonOf === 'function' ? seasonOf : null,
      guardar: typeof guardarPick === 'function' ? guardarPick : null,
      paso: typeof pasoN === 'function' && pr ? function (box) { box.innerHTML = pasoN(g, pr, H, A); if (root.OVAPaso && root.OVAPaso.enlazar) root.OVAPaso.enlazar(box); } : null,
      jug: root.OVAJugadores ? function (box) { root.OVAJugadores.pintar(box, g, H, A); } : null });
  }

  /* ---------- Ajustes → Pantalla del partido ---------- */
  function item() {
    var d = root.document, it = d.createElement('div'); it.className = 'dsItem dsPartido'; it.setAttribute('role', 'button'); it.tabIndex = 0;
    function pinta() { it.innerHTML = '<span>🧭 Pantalla del partido: ' + (activo() ? 'nueva' : 'la de antes') + '</span><small>' + (activo() ? 'Decidir · Jugadas · Números · Equipos. Toca para volver al Veredicto de antes.' : 'Veredicto, Paso a paso, Forma y las demás pestañas de antes. Toca para usar la nueva.') + ' Se ve al abrir el próximo partido.</small>'; }
    function toca() { try { root.localStorage.setItem(KEY, activo() ? 'viejo' : 'nuevo'); } catch (e) { } pinta(); }
    pinta(); it.addEventListener('click', toca); it.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toca(); } });
    return it;
  }

  var API = { conclusion: conclusion, tituloAg: tituloAg, historiaAg: historiaAg, agentesHtml: agentesHtml, revisoHtml: revisoHtml, sirve: sirve, horaTxt: horaTxt, estilo: estilo, aro: aro, cabecera: cabecera, ultimos5: ultimos5, icono: icono, activo: activo, montar: montar, montarNBA: montarNBA, montarUS: montarUS, barrasUS: barrasUS, montarGen: montarGen, calificarUS: calificarUS, sec: sec, esc: esc, item: item, calificar: calificar, seCalifica: seCalifica, americana: americana, marcadores: marcadores, temporada: temporada, conf: conf, GRUPO: GRUPO, KEY: KEY };
  root.OVAPartido = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  /* NBA: se engancha al final de pintarCuerpo (nba.html) */
  try { if (root.document && root.document.documentElement.getAttribute('data-app') === 'nba' && typeof root.pintarCuerpo === 'function') { var _pc = root.pintarCuerpo;
    root.pintarCuerpo = function (body, g) { var r = _pc.apply(this, arguments); try { montarNBA(body, g); } catch (e) { if (root.console) root.console.error('partido.js nba', e); } return r; }; } } catch (e) { }
  /* se engancha al final de pintarGameBody (después de mejoras.js y torneos.js, que también lo envuelven) */
  try {
    if (typeof root.pintarGameBody === 'function' && root.document) {
      var _pg = root.pintarGameBody;
      root.pintarGameBody = function (bodyEl, p, eL, eV) { var r = _pg.apply(this, arguments); try { montar(bodyEl, p, eL, eV); } catch (e) { if (root.console) root.console.error('partido.js', e); } return r; };
    }
  } catch (e) { }
})(typeof window !== 'undefined' ? window : globalThis);
