/* lectura.js (22-dic-2026) — la pantalla del partido para LEERLO: primero qué significa, después el número que lo prueba. NBA, NHL, NFL y fútbol, solo en Noche color.
   Lo llama partido.js al terminar de armar la pantalla. NO calcula nada del modelo ni cambia un %: lee lo que ya está pintado, lo muda de sitio y le pone la frase.
   Los bloques de antes siguen vivos dentro de «Ver el detalle» (así las bajas, la tabla o los precios que llegan tarde los siguen llenando) y un vigilante rehace las frases.
   Si falta un dato, esa frase no sale. También trae los números finos (peso 300) de la portada. */
(function (root) {
  var D = root.document;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function T(e) { return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }
  function Q(e, s) { return e ? e.querySelector(s) : null; }
  function A(e, s) { return e ? [].slice.call(e.querySelectorAll(s)) : []; }
  function num(s) { var m = String(s || '').replace(/−/g, '-').match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; }
  function el(tag, cls, html) { var e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function lista(l) { return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1]; }
  function hijos(e) { return e ? [].slice.call(e.childNodes) : []; }
  function sinTit(e) { return hijos(e).filter(function (x) { return !(x.classList && x.classList.contains('pvEt')); }); }
  function secDe(p, re) { return A(p, '.pvSec').filter(function (s) { return re.test(T(Q(s, '.pvEt'))); })[0]; }
  /* % de puntos de un récord «5-5», «5-3-2» (fútbol: gana-empata-pierde) o «5-8-1» (NFL: gana-pierde-empata) */
  function nivel(rec, fut) { var m = String(rec || '').match(/\d+/g); if (!m || m.length < 2) return null; m = m.map(Number); var w = m[0], e = m.length > 2 ? (fut ? m[1] : m[2]) : 0, n = m.reduce(function (a, b) { return a + b; }, 0); return n ? (fut ? (3 * w + e) / (3 * n) : (w + e / 2) / n) : null; }

  /* tarjeta cerrada que ya dice su resultado; adentro va el bloque de antes, entero */
  function tarjeta(titulo, nodos) { var d = el('details', 'lcT', '<summary></summary>'), c = el('div', 'lcD'); d._t = titulo; nodos.forEach(function (n) { if (n) c.appendChild(n); }); d.appendChild(c); return d; }
  function pon(d, frase, grande, extra, titulo) { if (!d) return; d.firstChild.innerHTML = '<div class="lcE">' + (titulo || d._t) + '</div><div class="lcF"><p>' + (frase || 'Toca para verlo.') + '</p>' + (grande ? '<b>' + grande + '</b>' : '') + '</div>' + (extra || '') + '<div class="lcV"><span class="c">Ver el detalle</span><span class="a">Cerrar</span></div>'; }
  function frase(sec, html) { var e = Q(sec, '.pvEt'); if (!e) return; var q = sec._q; if (!q || q.parentNode !== sec) { q = sec._q = el('p', 'lcQ'); e.parentNode.insertBefore(q, e.nextSibling); } q.innerHTML = html || ''; q.style.display = html ? '' : 'none'; }

  /* ---------- lo que se sabe del partido, leído de la pantalla ---------- */
  function datos(body) {
    var n = Q(body, '[data-pv-p="nums"]'), e = Q(body, '[data-pv-p="pveq"]'), ps = A(body, '.pvHead .ps>div'), o = { cm: [], fut: ps.length === 3 };
    if (ps.length < 2) return null;
    o.L = [T(Q(ps[0], 'span')), T(Q(ps[ps.length - 1], 'span'))]; o.p = [num(T(Q(ps[0], 'b'))), num(T(Q(ps[ps.length - 1], 'b')))]; o.x = o.fut ? num(T(Q(ps[1], 'b'))) : null;
    o.casa = o.fut ? 0 : 1; o.q = /sin precio del mercado/i.test(T(Q(body, '.pvHead .fu'))) ? 'El modelo' : 'El precio'; o.unid = /NHL|FUT/i.test(D.documentElement.getAttribute('data-app') || '') ? 'goles' : 'puntos';
    o.dos = function (l) { return o.casa ? [l[0], l[1]] : [l[1], l[0]]; };   /* las piezas de forma y análisis van visita-local; aquí van como la cabecera */
    A(n, '.pvCm').forEach(function (c) { var b = A(c, '.r b'); o.cm.push([T(Q(c, '.r span')), T(b[0]), T(b[1])]); });
    A(e, '.ffBox:not(.lcFf) .ffR').forEach(function (r) { var x = o.dos([T(Q(r, '.va')), T(Q(r, '.vh'))]); o.cm.push(['ff:' + T(Q(r, '.l')), x[0], x[1]]); });
    o.v = function (re) { var x = o.cm.filter(function (c) { return re.test(c[0]); })[0]; return x ? [x[1], x[2], x[0].replace(/^ff:/, '')] : null; };
    o.fav = o.p[0] >= o.p[1] ? 0 : 1; o.par = Math.abs(o.p[0] - o.p[1]) < 10;
    return o;
  }
  function corto(n, o) { return n.indexOf(o.L[0]) >= 0 ? o.L[0] : n.indexOf(o.L[1]) >= 0 ? o.L[1] : n; }

  /* ---------- JUGADAS ---------- */
  function kalshi(n, o, equipos) {
    var m, otro = function (x) { var r = equipos.filter(function (e) { return e !== x; }); return r.length === 1 && equipos.indexOf(x) >= 0 ? r[0] : ''; }, r;
    if ((m = n.match(/^(.+) \+(\d+\.5)$/))) { r = otro(m[1]); return r ? 'No de «' + r + ' gana por más de ' + m[2] + '»' : ''; }
    if ((m = n.match(/^(.+) o empate$/))) { r = otro(m[1]); return r ? 'No de «Gana ' + r + '»' : ''; }
    if ((m = n.match(/^(.*?)\s?menos de (.+)$/i))) return 'No de «' + (m[1] ? m[1] + ' más' : 'Más') + ' de ' + m[2] + '»';
    if (/: no$/.test(n)) return 'No de «' + n.replace(/: no$/, '') + '»';
    return 'Sí de «' + n + '»';
  }
  function filaJ(tit, sub, pie, der, cls) { return '<div class="lcJ"><div><b>' + esc(tit) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + (pie ? '<small>' + esc(pie) + '</small>' : '') + '</div><strong class="' + (cls || '') + '">' + der + '</strong></div>'; }
  function linea(l) {
    var a = l.parentNode.previousElementSibling, b = Q(l, 'b'), s = Q(l, 'span'); if (l.parentNode.parentNode.classList.contains('lcP')) a = Q(l.parentNode.parentNode, '.nota'); if (!a || !b || !s) return null;
    var sm = T(Q(s, 'small')), sb = T(Q(b, 'small')), ts = T(s), tb = T(b), lin = ts.slice(0, ts.length - sm.length).trim(), pk = tb.slice(0, tb.length - sb.length).trim(), m = lin.match(/^(.+?) ([\d.]+)$/), q, r = sb.match(/(\d+) de (\d+)/), pr = sm.match(/prom\. ([\d.]+)/), x = { j: T(Q(a, 'b')), pr: pr && pr[1], nota: a, caja: l.parentNode, r: r && [+r[1], +r[2]] };
    if (m && (q = pk.match(/^(\S+) (\d+)%/))) { x.t = q[1] + ' de ' + m[2] + ' ' + m[1].toLowerCase(); x.p = +q[2]; }
    else if (m && (q = pk.match(/^(Más|Menos): (\d+) de (\d+)/))) { x.t = q[1] + ' de ' + m[2] + ' ' + m[1].toLowerCase(); x.p = null; x.r = [+q[2], +q[3]]; }
    else if ((q = pk.match(/^(\d+)%/))) { x.t = lin; x.p = +q[1]; }
    else return null;
    x.o = x.p != null ? x.p : x.r[1] >= 8 ? 100 * x.r[0] / x.r[1] : 0; x.d = x.p != null ? x.p + '%' : x.r[0] + ' de ' + x.r[1]; return x.j ? x : null;
  }
  function armaJugadas(p) {
    var w = Q(p, '[data-pv-jgs]'), f = Q(w, '.pvFil'), jb = Q(f, '[data-f="jug"]'), td = Q(f, '[data-f="todas"]'), et = Q(w, '.pvEt'); if (!w || !et) return null;
    if (jb && td) f.insertBefore(jb, td.nextSibling); var top = el('div', 'lcTop'), z = { w: w, top: top }; w.insertBefore(top, et);
    /* «Guardar» toca el 💾 de siempre: guarda la misma pieza, igual que antes */
    top.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-lcsv]'), v = b && z.bt && z.bt[+b.getAttribute('data-lcsv')]; if (!b) return; e.stopPropagation(); if (v && !v.disabled) { v.click(); if (v.disabled) { b.disabled = true; b.textContent = '✓ Guardado'; } } }); if (Q(et, 'span')) Q(et, 'span').textContent = 'Todas, de más a menos probable'; return z;
  }
  /* por qué estas no son la de Decidir, y que un «no gana por» de cada equipo puede salir a la vez */
  function nota3(js) {
    var t = js.slice(0, 3), e = js.filter(function (j) { return j.ova; })[0], h = '', dos = t.map(function (j) { return (j.n.match(/^(.+) \+\d+\.5$/) || [])[1]; }).filter(Boolean);
    if (e) h += t.indexOf(e) >= 0 ? ' <b>La que escoge OVA está aquí.</b>' : ' <b>OVA escoge ' + esc(e.v) + ' (' + e.p + '%)</b>, con más razones o mejor precio.';
    if (dos.length > 1 && dos[0] !== dos[1]) h += ' Las dos de «no gana por» pueden salir a la vez: basta con un juego cerrado.';
    return h;
  }
  function pintaJugadas(z, o) {
    var js = A(z.w, '.pvJl').map(function (x) { var n = Q(x, '.n'), s = T(Q(n, 'small')), P = Q(x, '.p'); return { n: x.getAttribute('data-n') || T(n).slice(s.length).trim(), v: T(n).slice(s.length).trim(), ova: x.classList.contains('ova'), g: x.getAttribute('data-g'), p: num(T(P)), c: T(Q(P, 'small')), k: /al/.test(P.className) ? 'al' : /me/.test(P.className) ? 'me' : '' }; }), h = '';
    var eq = js.map(function (j) { var m = j.g === 'gan' && j.n.match(/^Gana (.+)$/); return m && m[1]; }).filter(Boolean);
    if (js.length > 3) { var g70 = js.filter(function (j) { return j.p >= 70; }).length;
      h += '<section class="lcC"><div class="lcE">Las 3 más probables</div><p class="lcQ">' + (g70 ? g70 + ' de las ' + js.length + ' jugadas ' + (g70 === 1 ? 'llega' : 'llegan') + ' a 70%.' : 'Ninguna llega a 70%.') + nota3(js) + '</p>' +
        js.slice(0, 3).map(function (j) { var ks = /^\d+¢$/.test(j.c), k = ks ? kalshi(j.n, o, eq) : ''; return filaJ(j.v, k ? 'En Kalshi: ' + k : '', ks ? 'cuesta ' + j.c : /casa/.test(j.c) ? j.c.replace(' casa', '') + ' en la casa; Kalshi no la trae' : j.c, j.p + '%', j.k); }).join('') + '</section>'; }
    var todo = A(z.w, '[data-pv-jugc] .linea').map(linea).filter(Boolean);
    if (todo.length) {
      /* las que escogió la app (jugadores.js y jugfutbol.js: en fútbol solo titulares), una sola vez y con su botón de guardar; las de abajo se esconden */
      var pk = A(z.w, '[data-pv-jugc]>.pick').map(function (x) { var b = T(Q(x, 'b')), q = b.split(' · '), t = T(x).slice(b.length), bt = Q(x, '[data-pj],[data-jf]'), r = t.match(/(\d+) de (\d+)/), p = t.match(/(\d+)%/), n = q[0], l = q.slice(1).join(' · '), y = todo.filter(function (u) { return u.j === n && u.t.toLowerCase() === l.toLowerCase(); })[0]; return l && r ? { j: n, t: l, p: p ? +p[1] : null, r: r, si: !x.classList.contains('no'), bt: bt, pr: y && y.pr } : null; }).filter(Boolean);
      if (pk.length) { var sp = pk.every(function (x) { return x.p == null; }), mx = pk[0].p, tit = /si sale de titular/.test(T(Q(z.w, '[data-pv-jugc]>.nota'))); z.bt = pk.map(function (x) { return x.bt; });
        h += '<section class="lcC lcJu"><div class="lcE">' + (pk.length > 1 ? 'Los ' + pk.length + ' jugadores más fuertes' : 'El jugador más fuerte') + '</div><p class="lcQ">' + (sp ? 'Sin precio de la casa: sale solo de sus últimos juegos. Es una pista, no una probabilidad.' : 'El mejor llega a ' + mx + '%' + (mx < 65 ? ': son más parejos que las jugadas de equipo.' : '.')) + (tit ? ' Vale si sale de titular.' : '') + '</p>' +
          pk.map(function (x, i) { return '<div class="lcJ"><div><b>' + esc(x.j) + '</b><span>' + esc(x.t) + '</span><small' + (x.si && !sp ? ' class="lcSi"' : '') + '>' + (sp ? (x.pr ? 'promedia ' + x.pr : '') : (o.fut ? 'lo hizo en ' : 'le salió ') + x.r[1] + ' de sus últimos ' + x.r[2] + (x.pr ? ' · promedia ' + x.pr : '')) + '</small>' + (x.bt ? '<button type="button" class="lcSv" data-lcsv="' + i + '"' + (x.bt.disabled ? ' disabled' : '') + '>' + (x.bt.disabled ? '✓ Guardado' : 'Guardar') + '</button>' : '') + '</div><strong class="' + (x.p >= 70 ? 'al' : x.p >= 60 ? 'me' : '') + '">' + (x.p != null ? x.p + '%' : x.r[1] + ' de ' + x.r[2]) + '</strong></div>'; }).join('') + '<button type="button" class="lcB" data-f="jug">Ver todos los jugadores ›</button></section>'; }
      A(z.w, '[data-pv-jugc]>.pick,[data-pv-jugc]>h3').forEach(function (x) { if (x.tagName !== 'H3' || /⭐/.test(T(x))) x.style.display = pk.length ? 'none' : ''; });
      /* cada jugador, plegado con lo más fuerte suyo a la vista */
      var hechos = []; todo.forEach(function (x) { if (hechos.indexOf(x.caja) >= 0 || x.caja.parentNode.classList.contains('lcP')) return; hechos.push(x.caja);
        var mj = todo.filter(function (y) { return y.caja === x.caja; }).sort(function (a, b) { return b.o - a.o; })[0], d = el('details', 'lcP', '<summary><div><b>' + esc(x.j) + '</b><span>' + esc(mj.t) + '</span></div><strong>' + mj.d + '</strong></summary>');
        x.nota.parentNode.insertBefore(d, x.nota); d.appendChild(x.nota); d.appendChild(x.caja); });
    }
    z.top.innerHTML = h;
  }

  /* ---------- NÚMEROS ---------- */
  function armaNumeros(p) {
    var w = Q(p, '[data-pv-nums]'); if (!w) return null; var z = { w: w, t: [] };
    A(w, 'details.pvPl').forEach(function (d) {
      var t = T(Q(d, 'summary')), k = Q(d, '[data-pv-paso]') ? 'paso' : Q(d, '.ovaTramos') ? 'tramos' : /^Margen/i.test(t) ? 'margen' : /^Escalera.*total/i.test(t) ? 'total' : /^Escalera/i.test(t) ? 'han' : /60 minutos/i.test(t) ? 'ot' : /^Números clave/i.test(t) ? 'clave' : ''; if (!k) return;
      var c = tarjeta({ paso: 'Paso a paso: de dónde sale el %', tramos: 'Por tramos: cómo empieza', margen: 'Margen: por cuánto se gana', total: 'Total: cuántos ', han: 'Hándicap: por cuánto', ot: 'A los 60 minutos', clave: 'Números clave: el margen exacto' }[k], hijos(d).filter(function (x) { return x.tagName !== 'SUMMARY'; })); if (d.style.display === 'none') c.style.display = 'none';
      d.parentNode.replaceChild(c, d); z.t.push([k, c]); });
    return z;
  }
  function pintaNumeros(z, o) {
    var w = z.w, L = o.L, f = o.v(/a favor por (juego|partido)/i), c = o.v(/en contra por (juego|partido)/i), te = secDe(w, /^La temporada/i), u = o.unid === 'goles' ? 'mete' : 'anota';
    if (te) { var h = ''; if (f && c) { var df = num(f[0]) - num(f[1]), dc = num(c[1]) - num(c[0]), a1 = Math.abs(df), a2 = Math.abs(dc), N = [L[df > 0 ? 0 : 1], L[dc > 0 ? 0 : 1]], mn = o.unid === 'goles' ? .15 : .5, por = o.fut ? 'por partido' : 'por juego';
      h = a1 < mn && a2 < mn ? '<b>Están casi iguales</b> en lo que anotan y en lo que reciben.' : a1 < mn || a2 < mn ? (a1 < mn ? '<b>' + esc(N[1]) + ' defiende mejor</b> (recibe ' + a2.toFixed(1) + ' menos ' + por + '). Atacando están casi iguales.' : '<b>' + esc(N[0]) + ' ataca mejor</b> (' + a1.toFixed(1) + ' más ' + por + '). Defendiendo están casi iguales.') : N[0] === N[1] ? '<b>' + esc(N[0]) + ' es mejor en los dos lados:</b> ' + por + ' ' + u + ' ' + a1.toFixed(1) + ' más y recibe ' + a2.toFixed(1) + ' menos.' : '<b>' + esc(N[0]) + ' ataca mejor</b> (' + a1.toFixed(1) + ' más ' + por + ') y <b>' + esc(N[1]) + ' defiende mejor</b> (recibe ' + a2.toFixed(1) + ' menos).'; } frase(te, h); }
    var u5 = Q(w, '.pvU5'), to = A(u5, '.bs>i').length, si = to - A(u5, '.bs>i.no').length, li = num(T(Q(u5, '.pvEt small')).replace(/^[-\s]+/, ''));
    if (u5) frase(u5, to && li ? '<b>' + si + ' de los ' + to + ' últimos</b> pasaron de ' + li + '.' + (Math.abs(si / to - .5) <= .1 ? ' No inclina ni al Más ni al Menos.' : ' Son pocos juegos: solo es una pista.') : '');
    var mk = Q(w, '[data-pv-merc]'), md = Q(w, '[data-pv-mod]'), mx = Math.max(o.p[0], o.p[1]);
    frase(mk, o.fut && mx < 50 ? '<b>Nadie llega a la mitad:</b> ' + esc(L[0]) + ' ' + o.p[0] + '%, empate ' + o.x + '% y ' + esc(L[1]) + ' ' + o.p[1] + '%.' : o.par ? '<b>Casi una moneda al aire:</b> ' + esc(L[0]) + ' ' + o.p[0] + '% y ' + esc(L[1]) + ' ' + o.p[1] + '%.' : '<b>' + esc(L[o.fav]) + ' es el favorito</b> con ' + mx + '%.');
    var sg = Q(md, '.rvSig'), ds = T(sg).match(/(?:Discrepan|Diferencia de) (\d+) pt/); if (sg) { frase(md, ds ? '<b>El modelo y el mercado están a ' + ds[1] + (ds[1] === '1' ? ' punto.' : ' puntos.') + '</b> ' + (+ds[1] < 5 ? 'Es casi lo mismo.' : 'Es bastante: aquí se le cree al mercado.') : /coinciden/i.test(T(sg)) ? '<b>Los dos ven lo mismo</b>' + ((T(sg).match(/\(\d+% y \d+%\)/) || [''])[0].replace(/^\((\d+%) y (\d+%)\)$/, ': el modelo $1 y el mercado $2')) + '.' : ''); sg.style.display = Q(md, '.rvTab') && (ds || /coinciden/i.test(T(sg))) ? 'none' : '';   /* la frase y la tabla ya lo dicen */ }
    z.t.forEach(function (x) { var d = Q(x[1], '.lcD'); try { PINTA[x[0]](x[1], d, o); } catch (e) { pon(x[1]); } });
  }
  var PINTA = {
    paso: function (k, d, o) { var l = A(d, '.psCorto li').map(T), ch = A(d, '.psChips>div'), v = [null, null], mj = A(d, '.psLs li').map(T).filter(function (x) { return /Juega (mejor|peor)/.test(x); });
      ch.forEach(function (x) { var c = corto(T(x), o), i = o.L.indexOf(c); if (i >= 0) v[i] = num(T(Q(x, 'b'))); }); var ok = v[0] != null && v[1] != null, dg = o.unid === 'goles' ? 1 : 0, df = ok && Math.abs(v[0] - v[1]);
      pon(k, (ok ? dg ? 'La casa espera ' + v[0].toFixed(1) + ' goles de ' + esc(o.L[0]) + ' y ' + v[1].toFixed(1) + ' de ' + esc(o.L[1]) + '.' : df < .5 ? 'La casa espera un juego empatado.' : 'La casa espera que ' + esc(o.L[v[0] > v[1] ? 0 : 1]) + ' gane por ' + (Math.round(df * 2) / 2) + '.' : l.length ? esc(l[0]) : 'Toca para verlo.') + mj.map(function (x) { return ' ' + esc(corto(x.split(':')[0], o)) + ' juega ' + (/Juega mejor/.test(x) ? 'mejor' : 'peor') + ' de lo que dice su récord.'; }).join(''), ok ? v[0].toFixed(dg) + '–' + v[1].toFixed(dg) : ''); },
    tramos: function (k, d, o) { var ms = A(d, '.ovaTramos .marcadores').map(function (x) { var b = Q(x, 'div'); return [Math.round(num(T(Q(b, 'b')))), T(Q(b, 'small'))]; }), g = ms.map(function (x) { var q = x[1].match(/^(.+?) gana (.+)$/); return q && [x[0], q[1], q[2]]; }).filter(Boolean);
      if (g.length) pon(k, lista(g.map(function (x, i) { return (i && g[0][1] === x[1] ? '' : esc(x[1]) + ' tiene ') + x[0] + '% de ganar ' + esc(x[2]); })) + '.' + (g.every(function (x) { return x[0] < 55; }) ? ' Nadie arranca con ventaja clara.' : ''), g[0][0] + '%');
      else if (ms[0]) pon(k, ms[0][0] + ' de cada 100 veces ' + esc(ms[0][1]) + '.', ms[0][0] + '%'); else pon(k); },
    margen: function (k, d, o) { var b = A(d, '.marcadores>div').map(function (x) { return [T(Q(x, 'small')), num(T(Q(x, 'b')))]; }), gr = b.filter(function (x) { return /\+$/.test(x[0]); }), G = Math.round(gr.reduce(function (s, x) { return s + x[1]; }, 0)), mx = Math.max.apply(null, b.map(function (x) { return x[1]; }));
      if (!gr.length) return pon(k); pon(k, G + ' de cada 100 veces alguien gana por ' + num(gr[0][0].split(' por ')[1]) + ' o más.' + (G >= 40 && o.par ? ' Parejo no quiere decir cerrado.' : ''), G + '%',
        '<div class="lcM">' + b.map(function (x, i) { var q = x[0].split(' por '); return '<div class="' + (i < b.length / 2 ? 'i' : 'd') + '"><em>' + Math.round(x[1]) + '%</em><i style="height:' + Math.round(50 * x[1] / mx) + 'px"></i><span>' + esc(q[0]) + '<br>' + esc(q[1] || '') + '</span></div>'; }).join('') + '</div>'); },
    filas: function (d) { return A(d, '.linea').map(function (x) { var s = Q(x, 'span'), q = T(Q(s, 'small')), z = T(s), b = T(Q(x, 'b')); return /devuelven/.test(b) ? null : [q ? z.replace(q, '').trim() : z, num(b)]; }).filter(Boolean); },
    medio: function (f) { return f.slice().sort(function (x, y) { return Math.abs(x[1] - 50) - Math.abs(y[1] - 50); })[0]; },
    total: function (k, d, o) { var f = PINTA.filas(d), m = PINTA.medio(f), a = f[0], z = f[f.length - 1]; if (f.length < 3) return pon(k); pon(k, 'Lo más parejo es ' + num(m[0]) + '. Con ' + num(a[0]) + ' el Más sube a ' + Math.round(a[1]) + '%; con ' + num(z[0]) + ' baja a ' + Math.round(z[1]) + '%.', String(num(m[0])), '', k._t + o.unid); },
    han: function (k, d) { var f = PINTA.filas(d).filter(function (x) { return !/^[^,]+ (gana|no pierde)$/.test(x[0]); }), m = f.length && PINTA.medio(f), a = f[0]; if (f.length < 2) return pon(k); pon(k, esc(m[0]) + ': ' + Math.round(m[1]) + '%.' + (a !== m ? ' ' + esc(a[0].replace(/^.+? (gana|pierde) /, function (_, v) { return v.charAt(0).toUpperCase() + v.slice(1) + ' '; })) + ': ' + Math.round(a[1]) + '%.' : ''), Math.round(m[1]) + '%'); },
    clave: function (k, d) { var x = A(d, '.marcadores>div').map(function (y) { return [num(T(Q(y, 'b'))), T(Q(y, 'small'))]; }).sort(function (a, b) { return b[0] - a[0]; }); if (x.length < 2) return pon(k); pon(k, 'Lo que más se repite: gana ' + esc(x[0][1]) + ' (' + Math.round(x[0][0]) + '%) y ' + esc(x[1][1]) + ' (' + Math.round(x[1][0]) + '%). Ahí se deciden los hándicaps.', Math.round(x[0][0]) + '%'); },
    ot: function (k, d) { var x = A(d, '.marcadores>div').filter(function (y) { return /empate/i.test(T(y)); })[0], n = x && Math.round(num(T(Q(x, 'b')))); if (!n) return pon(k); pon(k, n + ' de cada 100 veces hay tiempo extra.', n + '%'); }
  };

  /* ---------- EQUIPOS: el partido en 4 pasos ---------- */
  function paso(z, n, t, tit) { var s = el('section', 'lcC lcS', '<div class="lcN"><i>' + n + '</i><span>' + t + '</span></div><p class="lcG"></p><div class="lcX0"></div><div class="lcVi"></div>'), k = { s: s, g: s.children[1], h: s.children[2], v: s.children[3] };
    if (tit) { k.d = el('details', 'lcH', '<summary>' + tit + '</summary>'); s.appendChild(k.d); } z.P.appendChild(s); return k; }
  function mete(d, nodos) { nodos.forEach(function (x) { if (x) d.appendChild(x); }); }
  function armaEquipos(p, o) {
    var w = Q(p, '[data-pv-eq]'), ul = secDe(w, /^Últimos/i), ba = secDe(w, /^Bajas/i), cx = secDe(w, /contexto/i), cc = secDe(w, /^Cara a cara/i), tb = secDe(w, /^Tabla/i), go = secDe(w, /^Goles/i), no = secDe(w, /^Noticias/i), aj = A(w, '.pvSec').filter(function (s) { return Q(s, '[data-a="adj"]'); })[0];
    if (!w || !ul || !cx) return null;
    var z = { w: w, P: el('div', 'lcEq'), m: {} }, resto = A(w, '.pvSec').filter(function (s) { return [ul, ba, cx, cc, tb, go, no, aj].indexOf(s) < 0; });
    z.p1 = paso(z, 1, 'Cómo llegan', '¿Cómo se lee y cuánto pesa?'); z.ff = Q(cx, '.ffBox') && Q(cx, '.ffBox').parentNode; z.ul = el('div', '', ''); mete(z.ul, sinTit(ul)); mete(z.p1.d, [z.ff, z.ul]);
    z.p2 = paso(z, 2, 'Quién falta', aj || Q(ba, '.nota') ? 'Ajustar a mano y rating del modelo' : ''); z.les = Q(ba, '[data-k="les"]'); z.car = Q(ba, '[data-a="les"]'); z.fl = Q(ba, '.fcard');
    if (z.les) mete(z.p2.v, [z.les, z.car]); else if (z.fl) mete(z.p2.v, sinTit(ba)); if (z.p2.d) mete(z.p2.d, (z.les ? sinTit(ba) : []).concat(aj ? hijos(aj) : []));
    z.p3 = paso(z, 3, 'En qué es mejor cada uno'); z.p4 = paso(z, 4, 'Qué inclina la balanza', 'Señales medidas');
    mete(z.p4.d, sinTit(cx).filter(function (x) { return x.classList && (x.classList.contains('v4Nada') || (x.classList.contains('nota') && /Señal medida/.test(T(x)))); })); if (z.p4.d.children.length < 2) z.p4.d.style.display = 'none';
    var mas = z.mas = el('div', '', '<div class="lcE lcMas">Para mirar más</div>'), t = function (k, tt, n) { mas.appendChild(z.m[k] = tarjeta(tt, n)); };
    if (cc) t('cc', 'Cara a cara', sinTit(cc)); if (go) t('go', 'Goles en sus últimos 10', sinTit(go)); if (tb) t('tb', 'La tabla', sinTit(tb)); t('me', 'Memoria de la temporada y rachas', sinTit(cx)); if (no) t('no', 'Noticias', sinTit(no));
    resto.forEach(function (s) { if (T(s)) mas.appendChild(s); });
    w.innerHTML = ''; w.appendChild(z.P); w.appendChild(mas); return z;
  }
  /* la tabla de barras de forma.js, con los equipos en el orden de la cabecera (en fútbol el local va a la izquierda y forma.js lo trae al revés) */
  function barras(ff, o) {
    var f = A(ff, '.ffR').map(function (r) { var b = o.dos([Q(r, '.va'), Q(r, '.vh')]), w = o.dos([Q(r, '.ffB.a i'), Q(r, '.ffB.h i')]), l = T(Q(r, '.l')); if (!b[0] || !b[1] || !w[0] || !w[1]) return '';
      var n = function (i) { return '<b class="' + (i ? 'vh' : 'va') + (b[i].classList.contains('g') ? ' g' : b[i].classList.contains('e') ? ' e' : '') + '">' + T(b[i]) + '</b>'; }, g = function (i) { return '<div class="ffB ' + (i ? 'h' : 'a') + '"><i class="' + w[i].className + '" style="width:' + w[i].style.width + '"></i></div>'; };
      return '<div class="ffR">' + n(0) + g(0) + '<span class="l">' + esc(o.casa ? l : l.replace('De visita / En casa', 'En casa / De visita')) + '</span>' + g(1) + n(1) + '</div>'; }).join('');
    return f && '<div class="ffBox lcFf"><div class="ffHd"><span class="a">' + esc(o.L[0]) + '</span><span class="h">' + esc(o.L[1]) + '</span></div>' + f + '</div>';
  }
  /* los últimos 5 de un equipo: en EE. UU. se leen de la lista ya pintada; en fútbol, de detalleForma (futbol.html) */
  function juegos(ul, i, o) {
    if (o.fut) { var fc = A(ul, '.fcard')[i], nom = T(Q(fc, '.ft b')); if (!nom || typeof root.detalleForma !== 'function') return [];
      return root.detalleForma(nom).map(function (x) { var d = x.ts && new Date(x.ts); return { r: x.r, m: x.gf + '–' + x.gc, v: (x.casa ? 'vs ' : '@ ') + x.rival, c: d ? d.getDate() + ' ' + 'ene feb mar abr may jun jul ago sep oct nov dic'.split(' ')[d.getMonth()] : '' }; }); }
    var AN = root.OVAAnalista, dep = (D.documentElement.getAttribute('data-app') || 'nba').toLowerCase(), t = A(ul, '.observ').filter(function (x) { return corto(T(x), o) === o.L[i]; })[0], l = t && t.nextElementSibling;
    return l && l.classList.contains('lineas') ? A(l, '.linea').map(function (x) { var q = Q(x, '.forma span'), sm = T(Q(x, 'small')), s = T(Q(x, 'span')), m = s.slice(T(q).length, s.length - sm.length).trim().match(/^(vs|@) ?(.+)$/); return q && m ? { r: T(q), m: T(Q(x, 'b')), v: m[1] + ' ' + (AN && AN.corto ? AN.corto(m[2], dep) : m[2]), c: sm } : null; }).filter(Boolean) : [];
  }
  /* posición y peso de cada baja (bajas.js, 27-dic-2026): el hueco se llena solo si el archivo llega después */
  function hu(n) { var B = root.OVABajas; return B && B.hueco ? B.hueco(n) : ''; }
  function nv(n) { var B = root.OVABajas; return B && B.nivel ? B.nivel(n) : 0; }
  /* 24-dic-2026 · lo que encontró lector.js (solo fútbol, antes del partido): el descanso en «Cómo llegan», suspendidos y titulares que faltan en «Quién falta»
     (la lista de bajas de ESPN en fútbol casi siempre viene vacía) y sus hechos en «Qué inclina la balanza» */
  function leidoEquipos(z, o, lt, dos) {
    var X = root.OVALector, x = lt.x, K = ['l', 'v'], E = K.map(function (k) { return x[k].ex; }), min = function (h) { return esc(X.mas1(h.v)) + '.'; };
    if (E[0] && E[1]) {
      var de = E.map(function (e) { return e.ult[0] && x.ts ? Math.round((x.ts - e.ult[0].ts) / 864e5) : null; });
      if (de[0] > 0 && de[1] > 0 && de[0] < 15 && de[1] < 15) z.p1.g.innerHTML += ' ' + (de[0] === de[1] ? 'Los dos descansaron ' + de[0] + ' días.' : esc(x.l.c) + ' descansó ' + de[0] + (de[0] === 1 ? ' día' : ' días') + ' y ' + esc(x.v.c) + ' ' + de[1] + '.');
      var fuera = E.map(function (e) { var s = (e.sus || []).map(function (p) { return { n: p.n, f: p.n, t: 'suspendido por ' + p.por, g: e.gol[p.id] || 0 }; }); return s.concat((e.fal || []).filter(function (f) { return !(e.sus || []).some(function (p) { return p.id === f.id; }); }).map(function (f) { return { n: X.apellido(f.n), f: f.n, t: { 'no está': x.once ? 'no está hoy' : 'no juega', banca: 'empieza en la banca', ultimo: 'faltó al último: confirma' }[f.q], g: e.gol[f.id] || 0, d: f.q !== 'no está' }; })); }), n = fuera.map(function (l) { return l.filter(function (p) { return !p.d; }).length; });
      /* lesionados que leyó el agente en las noticias y que ESPN no trae */
      var af = lt.ag && lt.ag.f, ya = function (l, nm) { var w = String(nm).split(' ').pop().toLowerCase(); return l.filter(function (p) { return p.n.toLowerCase().indexOf(w) >= 0; })[0]; };
      if (af) K.forEach(function (k, i) { (af[k] || []).filter(function (p) { return !/^disponible/i.test(p[1]); }).forEach(function (p) { var h = ya(fuera[i], p[0]); if (h) { if (h.d) { h.t = p[1]; h.d = /duda/i.test(p[1]); } } else fuera[i].push({ n: p[0], f: p[0], t: p[1], g: 0, d: /duda/i.test(p[1]) }); }); fuera[i].sort(function (a, b) { return nv(b.f) - nv(a.f) || (a.d ? 1 : 0) - (b.d ? 1 : 0); }); });
      /* con la alineación publicada, manda ella sobre las noticias (27-dic-2026) */
      var B = root.OVABajas; if (x.once && B && B.enOnce) fuera = fuera.map(function (l, i) { return l.filter(function (p) { var s = B.enOnce(E[i].hoy, p.f || p.n); if (s === 'tit') return false; if (s === 'banca') { p.t = 'empieza en la banca'; p.d = true; } else if (s === 'no' && p.d) { p.d = false; p.t = /duda/i.test(p.t) ? 'fuera' + p.t.replace(/^en duda/i, '') : 'no está hoy'; } return true; }).concat(B.fijos(E[i].hoy, E[i].id, l.map(function (p) { return p.f || p.n; })).map(function (z) { return { n: z.n, f: z.n, t: z.s === 'banca' ? 'empieza en la banca' : 'no está en la lista del partido', g: 0, d: z.s === 'banca' }; })).sort(function (a, b) { return nv(b.f) - nv(a.f) || (a.d ? 1 : 0) - (b.d ? 1 : 0); }); });
      n = fuera.map(function (l) { return l.filter(function (p) { return !p.d; }).length; });
      if (fuera[0].length || fuera[1].length) {
        var gd = fuera.map(function (l, i) { return l.filter(function (p) { return p.g >= 3; }).map(function (p) { return esc(p.n) + ' lleva ' + p.g + ' de los ' + x[K[i]].d.todo.gf + ' goles de ' + esc(x[K[i]].c); }); }).reduce(function (a, b) { return a.concat(b); }, []);
        z.p2.g.innerHTML = (n[0] + n[1] ? n[0] && n[0] === n[1] ? '<b>A cada uno le ' + (n[0] === 1 ? 'falta 1 seguro' : 'faltan ' + n[0] + ' seguros') + '.</b>' : '<b>' + K.map(function (k, i) { return n[i] ? esc(x[k].c) + ' tiene ' + n[i] + (n[i] === 1 ? ' baja segura' : ' bajas seguras') : ''; }).filter(Boolean).join(' y ') + '.</b>' : '<b>Nadie seguro fuera, pero hay dudas.</b>') + (gd.length ? ' ' + gd.join('. ') + '.' : '') + (x.once ? '' : ' La alineación sale cerca de 1 hora antes.');
        z.p2.h.innerHTML = dos(function (nm, i) { return '<b>' + esc(nm) + '</b><ul class="lcU">' + (fuera[i].map(function (p) { return '<li class="' + (p.d ? 'du' : '') + '"><span>' + esc(p.n) + '</span>' + hu(p.f || p.n) + '<em>' + esc(p.t) + '</em></li>'; }).join('') || '<li><span>Nadie que yo vea</span></li>') + '</ul>'; }) + '<p class="lcX">' + (af ? 'Sale de las tarjetas y alineaciones de ESPN y de las noticias que leyó el agente.' : 'Sale de las tarjetas y las alineaciones de ESPN. No ve a un lesionado que ya llevaba varios partidos fuera.') + '</p>'; if (z.fl) A(z.p2.v, 'p,div,small').forEach(function (e) { if (!e.children.length && /^ESPN no reporta bajas/i.test(T(e))) e.style.display = 'none'; });
      } else if (/no reporta bajas/i.test(T(z.p2.g))) z.p2.g.innerHTML = '<b>No veo suspendidos ni titulares fijos que falten.</b>' + (x.once ? '' : ' Confirma la alineación, cerca de 1 hora antes.');
    }
    var de4 = K.map(function (k) { return lt.hs.filter(function (h) { return h.a === k; }).slice(0, 5); }), em = lt.hs.filter(function (h) { return h.a === 'x'; });
    z.p4.g.innerHTML = '<b>' + esc(lt.T.t) + '</b>';
    z.p4.h.innerHTML = dos(function (nm, i) { return '<b>A favor de ' + esc(nm) + '</b><ul class="lcA">' + (de4[i].map(function (h) { return '<li>' + (h.q === K[i] ? min(h) : esc(X.dicho(h, x)) + '.') + '</li>'; }).join('') || '<li>Nada que se salga de lo normal.</li>') + '</ul>'; }) +
      (em.length ? '<p class="lcX"><b>Ojo con el empate:</b> ' + em.map(function (h) { return esc(X.dicho(h, x)); }).join(' y ') + '.</p>' : '') + '<p class="lcX">Esto explica el partido; no cambia el %.</p>';
  }
  function pintaEquipos(z, o, body) {
    var L = o.L, dos = function (f) { return '<div class="lc2">' + L.map(function (n, i) { return '<div class="' + (i ? 'd' : 'i') + '">' + f(n, i) + '</div>'; }).join('') + '</div>'; };
    /* 1 · cómo llegan */
    var un = o.v(/^ff:Últimos \d/i), mg = o.v(/^ff:Margen/i), nn = un && num(un[2]), a = un && nivel(un[0], o.fut), b = un && nivel(un[1], o.fut), k = a - b, i1 = k > 0 ? 0 : 1, f = '';
    if (un) f = Math.abs(k) < .04 ? '<b>Llegan ' + (un[0] === un[1] ? 'iguales' : 'casi iguales') + ':</b> ' + un[0] + (un[0] === un[1] ? ' los dos' : ' y ' + un[1]) + ' en sus últimos ' + nn + '.' : '<b>' + esc(L[i1]) + ' llega ' + (Math.abs(k) < .15 ? 'un poco ' : '') + 'mejor:</b> ' + un[i1] + ' en sus últimos ' + nn + ' contra ' + un[1 - i1] + '.';
    if (mg && num(mg[0]) < 0 && num(mg[1]) < 0) f += ' Pero ninguno viene bien: en sus últimos ' + num(mg[2]) + ' los dos reciben más de lo que ' + (o.unid === 'goles' ? 'meten' : 'anotan') + '.';
    z.p1.g.innerHTML = f || 'Todavía no hay juegos suficientes para comparar.';
    /* la tabla de barras, la racha de cada uno y sus últimos 5 lado a lado (pedido de Osvaldo, 22-dic-2026: antes salían los mismos números dos veces y los juegos iban uno debajo del otro) */
    var ob = o.dos(A(z.ff, '.observ').concat([null, null]).slice(0, 2)), caja = barras(z.ff, o), ju = L.map(function (n, i) { return juegos(z.ul, i, o); }), hay = !!(caja && ob[0] && ob[1]);
    z.p1.h.innerHTML = (hay ? caja + '<div class="lcRa">' + ob.map(function (x) { return '<div class="observ">' + x.innerHTML + '</div>'; }).join('') + '</div>' : '') +
      (ju[0].length || ju[1].length ? '<div class="lcE lcU5">Sus últimos ' + Math.max(ju[0].length, ju[1].length) + '</div>' + dos(function (n, i) { return '<b>' + esc(n) + '</b>' + (ju[i].map(function (g) {
        return '<div class="lcGm"><i class="' + g.r + '">' + g.r + '</i><div><b>' + esc(g.m) + '</b><small>' + esc(g.c) + '</small><span>' + esc(g.v) + '</span></div></div>'; }).join('') || '<p class="lcX">Sin juegos todavía.</p>'); }) : '');
    z.p1.d.classList.toggle('lcSo', hay);   /* lo que ya se ve arriba no se repite adentro */
    var pi = Q(z.ff, 'details.nota'); if (pi) pi.open = true; z.ul.style.display = hay && ju[0].length && ju[1].length ? 'none' : '';
    /* 2 · quién falta */
    var ctx = Q(z.w, '[data-an-ctx]'), val = {}, pesa = [0, 0], bj = A(z.les, '.observ').map(function (x) { return T(x).replace(/^[^:]+: /, '').split(/\), /).map(function (s) { var m = s.match(/^(.+?) \(([^)]*)\)?$/); return m ? { n: m[1], d: !/^(out|ir\b|injured)/i.test(m[2]) } : null; }).filter(Boolean); }), pe = '', qe = -1;
    A(ctx, '.anI').forEach(function (x) { T(x).replace(/(?:^|fuera a |, | y )([^,()]+?) \(vale ~([\d.]+) pts?\)/g, function (_, n, v) { val[n.replace(/^.* fuera a /, '')] = +v; }); });
    var av = A(z.w, '.rvLs>div').filter(function (x) { return !x.hasAttribute('data-inj') && /portero|mariscal|clima|viento/i.test(T(x)); }).map(function (x) { return '<li>' + esc(T(Q(x, 'span'))) + '</li>'; }).join('');
    if (bj.length === 2) {   /* esta lista sale visita-local */
      bj = o.dos(bj); var nf = bj.map(function (l) { return l.filter(function (x) { return !x.d; }).length; }); Object.keys(val).sort(function (x, y) { return val[y] - val[x]; }).some(function (n) { [0, 1].forEach(function (i) { if (bj[i].some(function (x) { return x.n === n; })) { pe = n; qe = i; } }); return pe; });
      pesa = bj.map(function (l) { return l.reduce(function (t, x) { return t + (val[x.n] || 0); }, 0); });
      var sinM = !!pe && bj.some(function (l) { return l.some(function (x) { return !x.d && !val[x.n]; }); });
      z.p2.g.innerHTML = (nf[0] === nf[1] ? nf[0] ? '<b>A los dos les ' + (nf[0] === 1 ? 'falta 1' : 'faltan ' + nf[0]) + '.</b>' : '<b>Nadie confirmado fuera.</b>' : '<b>' + esc(L[nf[0] > nf[1] ? 0 : 1]) + ' tiene más bajas:</b> ' + Math.max(nf[0], nf[1]) + ' contra ' + Math.min(nf[0], nf[1]) + '.') + (pe ? (sinM ? ' De las que se pueden medir, la que más pesa es la de ' : ' La que más pesa es la de ') + esc(pe) + ' (' + esc(L[qe]) + '): unos ' + val[pe] + ' puntos.' + (sinM ? ' Los que no dicen «pesa», la app no los puede medir.' : '') : '');
      z.p2.h.innerHTML = dos(function (n, i) { return '<b>' + esc(n) + '</b><ul class="lcU">' + (bj[i].sort(function (x, y) { return nv(y.n) - nv(x.n) || x.d - y.d; }).map(function (x) { return '<li class="' + (x.d ? 'du' : '') + '"><span>' + esc(x.n) + '</span>' + hu(x.n) + '<em>' + (x.d ? 'en duda' : 'fuera') + (val[x.n] ? ' · pesa ' + val[x.n] + ' pts' : '') + '</em></li>'; }).join('') || '<li><span>Sin bajas en la lista</span></li>') + '</ul>'; }) + (av ? '<ul class="lcA lcAv">' + av + '</ul>' : '');
      if (z.les.parentNode !== z.p2.d) z.p2.d.insertBefore(z.les, z.p2.d.children[1] || null);
    } else if (z.les) { z.p2.g.innerHTML = z.car ? 'La lista de bajas de ESPN es pesada y <b>no baja sola</b>. Toca el botón para verla.' : 'Leyendo las bajas de ESPN…'; z.p2.h.innerHTML = av ? '<ul class="lcA lcAv">' + av + '</ul>' : ''; }
    else { var tl = T(z.fl); z.p2.g.innerHTML = /Consultando/i.test(tl) ? 'Leyendo las bajas de ESPN…' : /no respondi|no se pud|no devolvi|sin conexi/i.test(tl.split('Clima')[0]) ? 'ESPN no respondió. Confirma la alineación, cerca de 1 hora antes.' : /no reporta bajas/i.test(tl) ? '<b>ESPN no reporta bajas.</b> En fútbol su lista se queda corta: confirma la alineación.' : z.fl ? '<b>Esto es lo que reporta ESPN.</b> Confirma con la alineación, cerca de 1 hora antes.' : 'Sin lista de bajas para este partido.'; }
    /* 3 · en qué es mejor cada uno */
    var M = [['Goles por partido', /goles a favor por partido/i, 1], ['Recibe por partido', /goles en contra por partido/i, -1], [(o.unid === 'goles' ? 'Goles' : 'Anota') + ' por juego', /a favor por juego/i, 1], ['Recibe por juego', /en contra por juego/i, -1], ['Puntos por partido', /^Puntos por partido/i, 1], ['Partidos sin recibir gol', /sin recibir gol/i, 1], ['Tiros a puerta, últimos 5', /tiros a puerta/i, 1], ['Juegos ganados', /^Ganados$/i, 1], ['Gana fuera / en casa', /^Fuera · en casa/i, 1], ['', /^ff:Margen/i, 1]], q = [0, 0], ig = 0;
    var h3 = M.map(function (m) { var x = o.v(m[1]); if (!x || num(x[0]) == null || num(x[1]) == null) return ''; var r = (num(x[0]) - num(x[1])) * m[2], g = Math.abs(r) < .05 ? -1 : r > 0 ? 0 : 1; if (g < 0) ig++; else q[g]++; return '<div class="lcR"><b class="' + (g === 0 ? 'i' : '') + '">' + esc(x[0]) + '</b><span>' + (m[0] || esc(x[2])) + '</span><b class="' + (g === 1 ? 'd' : '') + '">' + esc(x[1]) + '</b></div>'; }).join('');
    var nt = q[0] + q[1] + ig, me = nt < 3 || q[0] === q[1] ? -1 : q[0] > q[1] ? 0 : 1; z.p3.s.style.display = nt ? '' : 'none';
    z.p3.g.innerHTML = me < 0 ? '<b>Están repartidos:</b> ' + q[0] + ' a ' + q[1] + '.' : '<b>' + esc(L[me]) + ' es mejor en ' + q[me] + ' de ' + nt + '.</b>' + (q[1 - me] ? ' ' + esc(L[1 - me]) + ' gana en ' + q[1 - me] + (ig ? ' y empatan en ' + ig : '') + '.' : ig ? ' Empatan en ' + ig + '.' : '');
    z.p3.h.innerHTML = '<div class="lcR h"><b class="i">' + esc(L[0]) + '</b><b class="d">' + esc(L[1]) + '</b></div>' + h3 + '<p class="lcX">En color, el que gana en ese dato.</p>';
    /* 28-dic-2026: en NBA, el desglose de 10 partes con el puesto en la liga (desglose.js) en lugar de las 5 filas */
    var dz = null, sgl = A(body.parentNode, '.head .eq .ab').map(T); if (root.OVADesglose && D.documentElement.getAttribute('data-app') === 'nba' && sgl.length === 2) dz = root.OVADesglose.de(sgl, L, o.casa, function () { var m = Q(body, '[data-pv-p="pveq"]'); if (m && m._lcPinta) m._lcPinta(); });
    if (dz) { z.p3.s.querySelector('.lcN span').textContent = 'El partido, parte por parte'; z.p3.s.style.display = ''; z.p3.g.innerHTML = dz.g; z.p3.h.innerHTML = dz.h; me = dz.me; q = dz.c; nt = dz.n; ig = dz.ig; }
    /* 4 · qué inclina la balanza */
    var col = o.dos(A(ctx, '.anCol').concat([null, null]).slice(0, 2)), an = [0, 1].map(function (i) { return A(col[i], '.anI').filter(function (x) { return !/Cambió el portero/.test(T(x)); }).map(function (x) { return x.innerHTML; }); }), pr = o.fut ? esc(L[0]) + ' ' + o.p[0] + '%, empate ' + o.x + '% y ' + esc(L[1]) + ' ' + o.p[1] + '%' : o.p[0] + '–' + o.p[1];
    an[o.casa].unshift('Juega <b>en casa</b>.'); if (me >= 0) an[me].unshift((dz ? 'Gana <b>' + q[me] + ' de ' + nt + ' partes</b> del desglose.' : 'Mejores números en <b>' + q[me] + ' de ' + nt + '</b>.'));
    var pq = me < 0 ? [] : [me !== o.casa ? 'juega fuera' : '', qe === me && pe && pesa[me] - pesa[1 - me] >= .5 ? 'le falta ' + esc(pe) : ''].filter(Boolean);
    z.p4.g.innerHTML = me >= 0 && me !== o.fav ? '<b>' + esc(L[me]) + ' tiene mejores números' + (pq.length ? ', pero ' + lista(pq) : ', pero no es el favorito') + '.</b> ' + o.q + ' lo deja ' + (o.par ? 'casi parejo: ' : 'en ') + pr + '.' : o.par && !o.fut ? '<b>Está casi parejo: ' + pr + '.</b>' + (me === o.fav ? ' Los números van con ' + esc(L[me]) + ', el favorito por poco.' : ' Y los números tampoco se deciden.') : '<b>' + o.q + ' va con ' + esc(L[o.fav]) + ': ' + o.p[o.fav] + '%.</b>' + (me === o.fav ? ' Los números van por el mismo lado.' : me < 0 ? ' Los números están repartidos.' : '');
    z.p4.h.innerHTML = dos(function (n, i) { return '<b>A favor de ' + esc(n) + '</b><ul class="lcA">' + (an[i].map(function (x) { return '<li>' + x + '</li>'; }).join('') || '<li>Nada especial.</li>') + '</ul>'; }) + '<p class="lcX">Esto explica el partido; no cambia el %.</p>';
    if (o.fut && body._lt && root.OVALector) try { leidoEquipos(z, o, body._lt, dos); } catch (e) { if (root.console) root.console.error('lectura.js lector', e); }
    /* lo demás */
    var cT = T(z.m.cc), h = cT.match(/Últimos (\d+): (\S+) (\d+) · (\S+) (\d+)/), sg = A(body.parentNode, '.eq .ab').map(T), fh = cT.match(/^\D*?(\d+)(.+?)(\d+)Empates(\d+)(.+?)(\d+) partidos/);
    if (z.m.cc) { if (h) { var g3 = +h[3], g5 = +h[5], s = g3 >= g5 ? h[2] : h[4]; pon(z.m.cc, g3 === g5 ? 'Repartidos en los últimos ' + h[1] + '.' : esc(L[sg.indexOf(s)] || s) + ' ganó ' + Math.max(g3, g5) + ' de los últimos ' + h[1] + '.', Math.max(g3, g5) + '–' + Math.min(g3, g5)); } else pon(z.m.cc, /No se han enfrentado/i.test(cT) ? 'No se han enfrentado en los juegos guardados.' : (h = cT.match(/(\d+) partidos · ([\d.]+) goles por partido/)) ? h[1] + ' partidos entre ellos, con ' + h[2] + ' goles por partido.' : 'Los últimos entre ellos.'); }
    if (z.m.go) { var pg = T(z.m.go).match(/Promediando los dos: Más de 2\.5 en (\d+)% · Ambos anotan en (\d+)%/); pon(z.m.go, pg ? 'Más de 2.5 pasó en ' + pg[1] + '% y ambos anotaron en ' + pg[2] + '%.' : '', pg ? pg[1] + '%' : ''); }
    if (z.m.tb) { var fs = A(z.m.tb, '.lcD tr'), ps = L.map(function (n) { var r = fs.filter(function (x) { return T(x).indexOf(n) >= 0; })[0]; return r ? num(T(Q(r, 'td'))) : null; }); pon(z.m.tb, ps[0] && ps[1] ? esc(L[0]) + ' va ' + ps[0] + '.º y ' + esc(L[1]) + ' ' + ps[1] + '.º.' : 'Dónde va cada uno.'); z.m.tb.style.display = T(Q(z.m.tb, '.lcD')) ? '' : 'none'; }
    if (z.m.no) pon(z.m.no, 'Lo último de los dos equipos.');
    pon(z.m.me, A(ctx, '.anL .anI').map(function (x) { return esc(T(x)).replace(/ · gana /, '; gana '); }).join('<br>') || 'Contexto de los dos.');
  }

  var K = 'html[data-col] ', CSS = '.lcC,.lcT{background:var(--bg1);border:1px solid var(--line2);border-radius:20px;padding:16px;margin:12px 0 0}.lcE{font-size:12.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--mut);margin:0 0 10px}.lcMas{margin:26px 2px 0}' +
    '.lcQ{font-size:16px;line-height:1.4;color:var(--txt);margin:0 0 14px}.lcC>.lcQ{margin-bottom:4px}.lcG{font-size:17px;line-height:1.42;color:var(--txt);margin:0 0 16px}.lcG b,.lcQ b{font-weight:500;color:#F0CE6B}' +
    '.lcJ{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:14px;align-items:center;padding:13px 0;border-top:1px solid var(--line)}.lcQ+.lcJ{border-top:0}.lcJ b{display:block;font-size:16px;font-weight:500;color:var(--txt);line-height:1.3}.lcJ span{display:block;font-size:14px;color:var(--mut);margin-top:3px;line-height:1.35}.lcJ small{display:block;font-size:13px;color:var(--mut2);margin-top:3px}.lcJ strong,.lcP strong{font-size:29px;font-weight:300;letter-spacing:-.02em;white-space:nowrap;color:var(--txt)}.lcJ .al{color:var(--good)}.lcJ .me{color:#F0CE6B}' +
    '.lcB{display:block;width:100%;min-height:46px;margin-top:8px;background:transparent!important;border:1px solid var(--line2)!important;border-radius:12px!important;color:#F0CE6B!important;font-size:14px!important;font-weight:500!important;font-family:inherit}' +
    '.lcP{border-top:1px solid var(--line)}.lcP>summary{list-style:none;display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:12px;align-items:center;padding:13px 2px;cursor:pointer}.lcP>summary::-webkit-details-marker,.lcT>summary::-webkit-details-marker,.lcH>summary::-webkit-details-marker{display:none}.lcP>summary::after{content:"▾";color:#F0CE6B}.lcP[open]>summary::after{transform:rotate(180deg)}.lcP b{font-size:16px;font-weight:500;color:var(--txt)}.lcP summary span{display:block;font-size:14px;color:var(--mut);margin-top:2px}.lcP strong{font-size:22px}' +
    '.lcT>summary{list-style:none;cursor:pointer}.lcF{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:14px;align-items:center}.lcF p{margin:0;font-size:16px;line-height:1.42;color:var(--txt)}.lcF b{font-size:32px;font-weight:300;letter-spacing:-.02em;color:#F0CE6B;white-space:nowrap}.lcV{font-size:14px;color:#F0CE6B;margin-top:12px}.lcV .a,.lcT[open] .lcV .c{display:none}.lcT[open] .lcV .a{display:inline}.lcD{margin-top:14px;padding-top:14px;border-top:1px solid var(--line)}' +
    '.lcM{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px;align-items:end;margin-top:16px;text-align:center}.lcM i{display:block;border-radius:6px 6px 2px 2px;margin:4px 0 6px}.lcM .i i{background:var(--pI)}.lcM .d i{background:var(--pD)}.lcM em{font-style:normal;font-size:14px;font-weight:400;color:var(--txt)}.lcM span{font-size:12px;line-height:1.3;color:var(--mut);display:block}' +
    '.lcN{display:flex;align-items:center;gap:10px;margin-bottom:10px}.lcN i{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;border:1px solid #F0CE6B;box-sizing:border-box;color:#F0CE6B;font-style:normal;font-weight:400;font-size:13px}.lcN span{font-size:18px;font-weight:500;color:var(--txt)}' +
    '.pvSec>.lcQ{font-size:16px!important;line-height:1.4!important;margin:0 0 12px!important}.lc2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.lc2>div{border-top:2px solid var(--pI);padding-top:10px;min-width:0}.lc2>.d{border-color:var(--pD)}.lc2>div>b{font-size:15px;font-weight:500;color:var(--txt)}.lc2>div>small{display:block;font-size:12px;color:var(--mut2);margin-top:5px}' +
    '.lcFf{margin:0!important}.lcRa .observ{border:0!important;background:none!important;padding:14px 0 0!important;margin:0!important;font-size:14px;line-height:1.5}.lcU5{margin-top:22px}' +
    '.lcGm{display:grid;grid-template-columns:24px minmax(0,1fr);gap:9px;align-items:center;padding:9px 0;border-top:1px solid var(--line)}.lc2>div>b+.lcGm{border-top:0}.lcGm>i{display:grid;place-items:center;height:24px;border-radius:6px;font-style:normal;font-size:12px;font-weight:500;color:#14110A;background:var(--mut2)}.lcGm .V{background:var(--good)}.lcGm .D{background:var(--bad)}.lcGm>div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:1px 6px;align-items:baseline}.lcGm b{font-size:15.5px;font-weight:400!important;color:var(--txt);white-space:nowrap}.lcGm small{font-size:12px;color:var(--mut2);white-space:nowrap}.lcGm span{grid-column:1/-1;font-size:13.5px;color:var(--mut);overflow-wrap:anywhere;line-height:1.3}' +
    '.lcSo .ffBox,.lcSo .observ,.lcSo .rv>h3,.lcSo .rv>h4,.lcSo details.nota>summary{display:none!important}' +
    '.lcU,.lcA{list-style:none;margin:8px 0 0;padding:0}.lcU li{padding:7px 0;border-top:1px solid var(--line)}.lcU li:first-child,.lcA li:first-child{border-top:0}.lcU span{display:block;font-size:14.5px;color:var(--txt)}.lcU em{font-style:normal;font-size:13px;color:var(--bad)}.lcU .du em{color:#F0CE6B}.lcA li{padding:8px 0;border-top:1px solid var(--line);font-size:14.5px;line-height:1.4;color:var(--txt)}.lcA b{font-weight:500}.lcAv{margin-top:14px;border-top:1px solid var(--line)}.lcVi:not(:empty){margin-top:12px}.lcX0:empty{display:none}' +
    '.lcR{display:grid;grid-template-columns:64px minmax(0,1fr) 64px;align-items:center;gap:8px;padding:10px 0;border-top:1px solid var(--line);text-align:center}.lcR.h{border:0;padding:0 0 6px}.lcR.h{grid-template-columns:1fr 1fr}.lcR.h b{font-size:14px;font-weight:500}.lcR b{font-size:21px;font-weight:300;color:var(--mut2)}.lcR b:first-child{text-align:left}.lcR b:last-child{text-align:right}.lcR span{font-size:14px;color:var(--mut)}.lcR .i{color:var(--pI)!important}.lcR .d{color:var(--pD)!important}.lcX{font-size:13px;color:var(--mut2);margin:12px 0 0}' +
    '.lcH{margin-top:14px;border-top:1px solid var(--line)}.lcH>summary{list-style:none;cursor:pointer;color:#F0CE6B;font-size:14px;min-height:44px;display:flex;align-items:center;justify-content:space-between}.lcH>summary::after{content:"▾"}.lcH[open]>summary::after{transform:rotate(180deg)}' +
    '.lcD:has(.tabpos){margin-left:-10px;margin-right:-10px}.lcD .tabpos{width:100%!important}.lcD .tabpos td,.lcD .tabpos th{padding-left:2px!important;padding-right:2px!important;font-size:12.5px!important}.lcD .tabpos td:nth-child(2){max-width:112px!important}' +
    '[data-pv-jgs]:not([data-f="todas"]):not([data-f="jug"])>.lcTop,[data-pv-jgs][data-f="jug"]>.pvEt,[data-pv-jgs][data-f="jug"]>.lcTop>.lcC:not(.lcJu),[data-pv-jgs][data-f="jug"] .lcB{display:none}.lcJ small.lcSi{color:var(--good)}.lcSv{display:inline-block;width:auto!important;min-height:36px;margin:9px 0 0!important;padding:0 16px!important;background:none!important;border:1px solid var(--line2)!important;border-radius:18px!important;box-shadow:none!important;color:#F0CE6B!important;font-size:13px!important;font-weight:400!important;font-family:inherit}.lcSv:disabled{color:var(--good)!important;opacity:1}' + K + '[data-pv-jugc]>h3{border:0!important;font-size:13px!important;font-weight:400!important;letter-spacing:.1em!important;margin:22px 0 8px!important;padding:0!important}[data-pv-jugc] summary,.pvW .comoLee>summary{font-weight:400!important}' +
    /* fino, como la portada: los números grandes en peso 300 y las barras delgadas (pedido de Osvaldo, 22-dic-2026) */
    K + '.pvHead .ps b{font-size:46px!important;font-weight:300!important;letter-spacing:-.03em}' + K + '.pvHead .ps span{font-size:16px!important;font-weight:500!important}' + K + '.pvHead .ps:not(.dos) div:nth-child(2) b{font-size:30px!important}' + K + '.pvHead .br{height:5px!important}' + K + '.pvHead .br i{height:5px}' +
    'html[data-col][data-ui] .game.open>.head:has(.eq>.ab)>.hora,' + K + '.game.open>.head .hora b{font-weight:400!important}' + K + '.body .tabs.pvTabs .tb{font-weight:400!important}' + K + '.body .tabs.pvTabs .tb.on{font-weight:500!important}' +
    K + '.pvAro .bg,' + K + '.pvAro .fg{stroke-width:5!important}' + K + '.pvAro .c b{font-weight:300!important;font-size:38px}' + K + '.pvJug h3{font-weight:500!important}' + K + '.pvTres b{font-weight:500!important}' + K + '.pvBs b{font-weight:400!important}' + K + '.pvBs i,' + K + '.pvBs i u{height:5px}' +
    K + '.pvCm .r b{font-size:22px!important;font-weight:300!important}' + K + '.pvCm .bb,' + K + '.pvCm .bb i{height:5px!important}' + K + '.pvJl .p{font-weight:300!important;font-size:22px}' + K + '.pvJl .n{font-weight:500}' + K + '.pvBl,' + K + '.pvBl i{height:3px!important}' + K + '.pvU5 .bs>i{font-weight:500}' + K + '.pvGr>b{font-weight:400}' + K + '.pvGx b{font-weight:300!important}' +
    K + '.pvW .linea>b,' + K + '.pvW .marcadores b,' + K + '.pvW .observ b,' + K + '.pvW .nota b,' + K + '.pvW .pick b,' + K + '.pvW .psTab b,' + K + '.pvW .psChips b,' + K + '.pvW .rvP b,' + K + '.pvW .rvTab .nm,' + K + '.pvW .rvTab .n,' + K + '.pvW .ffR b{font-weight:500!important}' + K + '.pvW .marcadores b,' + K + '.pvW .psChips b{font-weight:300!important;font-size:21px}' +
    ['.lcF b', '.lcJ strong', '.lcP strong', '.lcR b'].map(function (x) { return K + '.body ' + x; }).join() + '{font-weight:300!important}' + K + '.body .lcR.h b,' + K + '.body .lcE,' + K + '.body .lcQ b,' + K + '.body .lcG b{font-weight:500!important}' +
    K + '.pvW .tabpos td,' + K + '.pvW .tabpos small{font-weight:400!important}' + K + '.pvW .forma span,' + K + '.pvW .rvLs i{font-weight:500!important}' + K + '.body .lcT>summary,' + K + '.body .lcH>summary,' + K + '.body .lcP>summary{font-weight:400!important}' + K + '.body .lcP summary>div>b{font-weight:500!important}' + K + '.pvW [data-pos]>div{font-weight:500!important}' + K + '.pvW h3,' + K + '.pvW h4{font-weight:500!important;border:0!important}';

  function aplicar(body) {
    /* la marca va en la pestaña y no en el partido: cuando llegan las bajas o el precio, la app repinta el MISMO partido con pestañas nuevas y hay que armarlas otra vez
       (22-dic-2026: con la marca en el partido, a Osvaldo le desaparecía todo al segundo y medio y solo quedaba la letra fina) */
    var marca = Q(body, '[data-pv-p="pveq"]'); if (!marca || marca._lc) return; var o = datos(body), z = marca._lc = {}, pn = {}; if (!o) return;
    ['jgs', 'pveq', 'nums'].forEach(function (k) { pn[k] = Q(body, '[data-pv-p="' + k + '"]'); }); var S = function (k) { return pn[k]; };
    if (!D.getElementById('lcCss')) { var s = el('style'); s.id = 'lcCss'; s.textContent = CSS; D.head.appendChild(s); }
    var F = [['jgs', armaJugadas, pintaJugadas], ['pveq', armaEquipos, pintaEquipos], ['nums', armaNumeros, pintaNumeros]], fallo = function (k, e) { if (root.console) root.console.error('lectura.js ' + k, e); };
    F.forEach(function (x) { try { z[x[0]] = x[1](S(x[0]), o); } catch (e) { fallo(x[0], e); } });
    var ob = null, t = 0, pinta = function () { t = 0; if (ob) ob.disconnect(); if (!body.contains(marca)) return; var d = datos(body); if (d) F.forEach(function (x) { if (z[x[0]]) try { x[2](z[x[0]], d, body); } catch (e) { fallo(x[0], e); } });
      if (ob) F.forEach(function (x) { var p = S(x[0]); if (p) ob.observe(p, { childList: true, subtree: true, characterData: true }); }); };
    if (root.MutationObserver) ob = new root.MutationObserver(function () { if (!t) t = setTimeout(pinta, 80); });
    marca._lcPinta = pinta; pinta();
  }
  var API = { aplicar: aplicar, kalshi: kalshi, nivel: nivel };
  root.OVALectura = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
