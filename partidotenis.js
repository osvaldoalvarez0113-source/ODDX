/* OVA · PANTALLA NUEVA DEL PARTIDO EN TENIS (24-dic-2026, pedida por Osvaldo): Decidir · Jugadas · Números · Jugadores, como fútbol, NBA, NHL y NFL.
   La llama tenis.js al abrir un partido (montar). NO calcula ningún %: el de ganar sale de analisis() (Kalshi + 5% del modelo) y los de sets y games, de las tablas medidas (an.t).
   Los colores y las formas son los de partido.js (OVAPartido). Con Ajustes → «Pantalla del partido» vuelve la de antes.
   La jugada: solo quién gana, que es el único precio que lee la app. Regla: hay precio de Kalshi, sale 55% o más, cuesta 75¢ o menos y no más de 3¢ sobre su %.
   Medido con la tabla de Kalshi de tenis.js: los favoritos de 55 a 75% ganaron 64.6% de 4,400 partidos. Las razones explican, no suben el %. */
(function (root) {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function pc(x) { return Math.round(100 * x); }
  function mas1(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  var SUP = { H: 'cancha dura', C: 'arcilla', G: 'hierba' };
  /* «C. Alcaraz» → «Alcaraz»; en nombres de dos palabras que ESPN voltea se queda el nombre entero */
  function apel(j) { if (j.pais === 'chn') return j.nombre;   /* ESPN voltea «Zhang Shuai» y el corto sale «Z. Shuai» */
    var c = String(j.corto || ''), a = c.replace(/^\S+\.\s*/, ''); return a && a !== c ? a : String(j.nombre || '').split(' ').slice(-1)[0]; }
  /* para seguir una frase: en minúscula solo si no empieza por un nombre */
  function sigue(s) { return /^(En|Es|Hay|A|El|La) /.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
  function cuenta(f) { var l = String(f || '').split('').filter(function (x) { return x === 'V' || x === 'D'; }), r = 1, u = l[l.length - 1]; while (r < l.length && l[l.length - 1 - r] === u) r++; return { l: l, n: l.length, w: l.filter(function (x) { return x === 'V'; }).length, racha: l.length ? r : 0, ult: u }; }

  /* ---------- la regla de la jugada ---------- */
  function decide(an) {
    if (!an.k) return { est: 'sin' };
    var p = an.pFav, c = an.favA ? an.k.cA : an.k.cB, tope = Math.min(75, Math.floor(100 * p + 3)), est = p < 0.55 ? 'par' : c > 75 && 100 * p + 3 >= 75 ? 'caro' : c - 100 * p > 3.05 ? 'casi' : 'si';
    return { est: est, p: p, c: c, tope: tope };
  }

  /* ---------- lo que inclina el partido, con sus datos ---------- */
  function razones(m, an, H) {
    var F = an.fav, R = an.rival, nF = apel(an.favA ? m.a : m.b), nR = apel(an.favA ? m.b : m.a), pro = [], con = [], FA = m.tour === 'w' ? 'favorita' : 'favorito', s = an.sup, S = SUP[s];
    var a = cuenta(F.forma), b = cuenta(R.forma), el = function (j) { return j.sup && j.sup[s] != null ? j.sup[s] : j.all; };
    if ((F.nS[s] || 0) >= 10 && (R.nS[s] || 0) >= 10) { var d = el(F) - el(R); if (d >= 60) pro.push([1.2, 'En ' + S + ' ' + nF + ' tiene mejor nivel que ' + nR + '.']); else if (d <= -20) con.push([2.4, 'En ' + S + ' ' + nR + ' tiene mejor nivel que ' + nF + '.']); }
    if (a.n >= 6 && b.n >= 6) { var q = a.w / a.n - b.w / b.n, t = function (x, y, u, v) { return x + ' ganó ' + u.w + ' de sus últimos ' + u.n + ' y ' + y + ', ' + v.w + '.'; }; if (q >= 0.25) pro.push([1.8, t(nF, nR, a, b)]); else if (q <= -0.15) con.push([2, t(nR, nF, b, a)]); }
    var cF = H.cansado(m, an.favA ? m.a : m.b), cR = H.cansado(m, an.favA ? m.b : m.a);
    if (cR) pro.push([1.6, nR + ' viene de un partido largo, de ' + cR.g + ' games.']);
    if (cF) con.push([2.2, nF + ' viene de un partido largo, de ' + cF.g + ' games.']);
    var x = F.mem, y = R.mem;
    if (x && x[0] >= 10) { var w = x[1] / x[0]; if (w >= 0.85) pro.push([1.4, nF + ' cumple cuando es ' + FA + ': ganó ' + x[1] + ' de ' + x[0] + '.']); else if (w <= 0.6) con.push([1.7, 'A ' + nF + ' le cuesta cuando es ' + FA + ': ganó ' + x[1] + ' de ' + x[0] + '.']); }
    if (y && y[2] >= 10) { var z = y[3] / y[2]; if (z >= 0.42) con.push([1.5, nR + ' da sorpresas: ganó ' + y[3] + ' de ' + y[2] + ' sin ser ' + FA + '.']); else if (z <= 0.18) pro.push([1, nR + ' casi nunca sorprende: ganó ' + y[3] + ' de ' + y[2] + ' sin ser ' + FA + '.']); }
    var lej = function (j) { return (j.pico || j.all) - j.all; };
    if (F.n >= 10 && lej(F) >= 150 && lej(F) - lej(R) >= 60) con.push([1.2, nF + ' está lejos de su mejor nivel.']);
    if (R.n >= 10 && lej(R) >= 150 && lej(R) - lej(F) >= 60) pro.push([1.1, nR + ' está lejos de su mejor nivel.']);
    if (/qualif/i.test(m.ronda)) con.push([1, 'Es clasificación, donde el modelo más falla.']);
    if (an.poco) con.push([1.1, 'Hay pocos partidos de ' + (F.n < R.n ? nF : nR) + ' en la base.']);
    var o = function (l) { return l.sort(function (u, v) { return v[0] - u[0]; }).map(function (u) { return u[1]; }); };
    return { nF: nF, nR: nR, a: a, b: b, pro: o(pro), con: o(con), cF: cF, cR: cR };
  }

  /* ---------- la lectura ---------- */
  function lectura(m, an, H) {
    var z = razones(m, an, H), p = an.pFav, f = z.nF, r = z.nR, W = m.tour === 'w', FV = W ? 'favorita' : 'favorito', niv = p < 0.55 ? 'Parejo' : p < 0.62 ? mas1(FV) + ' leve' : p < 0.75 ? mas1(FV) : mas1(FV) + (W ? ' clara' : ' claro'), t, low = function (s) { return s.replace(/\.$/, ''); };
    var ojo = z.con[0] ? low(z.con[0]) : ''; if (ojo.indexOf(f + ' ') === 0) ojo = ojo.slice(f.length + 1); else if (ojo.indexOf('A ' + f + ' ') === 0) ojo = ojo.slice(f.length + 3); else ojo = sigue(ojo);
    if (p < 0.55) t = 'Está para cualquiera: ' + f + ' sale apenas por delante de ' + r + '.';
    else if (z.con[0]) t = f + (p >= 0.75 ? ' debería ganar' : ' es ' + FV) + ', pero ojo: ' + ojo + '.';
    else if (z.pro[0]) t = f + (p >= 0.75 ? ' debería ganar' : ' es ' + FV) + ' y los datos van con ' + (W ? 'ella' : 'él') + '.';
    else t = f + ' es ' + FV + ', sin nada raro alrededor.';
    var sm = '', b = an.modFav;
    if (an.k) { var kf = an.favA ? an.k.pA : 1 - an.k.pA; sm = b < 0.5 ? 'Tu modelo ve distinto: le da más a ' + r + ' (' + pc(1 - b) + '%).' : Math.abs(b - kf) <= 0.04 ? 'Tu modelo ve casi lo mismo que el precio: ' + pc(b) + '% y ' + pc(kf) + '%.' : 'Tu modelo le da ' + pc(b) + '% y el precio ' + pc(kf) + '%.'; }
    else sm = 'Todavía no hay precio de Kalshi: este ' + pc(p) + '% es solo de tu modelo, que acierta menos que el precio.';
    var tx = [], ll = function (n, c, j) { if (c.n < 3) return 'De ' + n + ' hay muy pocos partidos.'; return n + ' ganó ' + c.w + ' de sus últimos ' + c.n + (c.racha >= 3 ? ' y lleva ' + c.racha + (c.ult === 'V' ? ' ganados' : ' perdidos') + ' en fila' : '') + '.'; };
    tx.push(['Cómo llegan', ll(f, z.a) + ' ' + ll(r, z.b)]);
    var F = an.fav, R = an.rival, s = an.sup, nS = function (j) { return j.nS[s] || 0; }, eF = F.sup[s] - F.all, eR = R.sup[s] - R.all, com = function (n, e, k) { return k < 10 ? 'De ' + n + ' hay solo ' + k + ' partidos en ' + SUP[s] + ' en la base' : n + (e >= 40 ? ' rinde más en ' + SUP[s] + ' que en el resto' : ' tiene ' + k + ' partidos en ' + SUP[s] + ' en la base'); };
    tx.push(['La cancha', 'Se juega en ' + SUP[s] + '. ' + com(f, eF, nS(F)) + '. ' + com(r, eR, nS(R)) + '.']);
    tx.push(['Las piernas', z.cF || z.cR ? (z.cF ? f + ' jugó hace poco un partido de ' + z.cF.g + ' games. ' : '') + (z.cR ? r + ' jugó hace poco un partido de ' + z.cR.g + ' games. ' : '') + 'Eso se nota si el partido se alarga.' : 'Ninguno de los dos viene de un partido largo en las últimas 30 horas.']);
    var T = an.t;
    if (T) tx.push(['Cómo se puede dar', 'En partidos con ' + (W ? 'una favorita' : 'un favorito') + ' así, ' + (W ? 'la favorita' : 'el favorito') + ' se llevó el primer set ' + pc(T.set1) + ' de cada 100 veces y ganó sin perder set ' + pc(T.sinSet) + '. ' + (T.sinSet >= 0.5 ? 'Lo normal es que se resuelva rápido.' : 'Lo normal es que ' + r + ' pelee por lo menos un set.')]);
    tx.push(['Con qué me quedo', p < 0.55 ? 'No hay ' + FV + ' de verdad. Si no tienes una razón propia, este se deja pasar.' : (z.pro[0] ? z.pro[0] + ' ' : '') + (z.con[0] ? 'Lo que me frena: ' + sigue(z.con[0]) : 'No encontré nada fuerte en contra.') + ' Aun así, falla ' + (100 - pc(p)) + ' de cada 100.']);
    return { niv: niv, t: t, sm: sm, tx: tx, z: z };
  }

  /* ---------- las jugadas del partido, dichas en palabras. Solo el ganador trae precio ---------- */
  function jugadas(m, an) {
    var f = apel(an.favA ? m.a : m.b), r = apel(an.favA ? m.b : m.a), T = an.t, c = an.k ? (an.favA ? an.k.cA : an.k.cB) : null, cinco = an.bestOf === 5, o = [{ g: 'gan', G: 'Ganador', n: 'Gana ' + f, p: an.pFav, c: c, pi: 'gana ' + r, j: 1 }];
    var ad = function (g, G, p, si, no, psi, pno) { o.push(p >= 0.5 ? { g: g, G: G, n: si, p: p, pi: psi } : { g: g, G: G, n: no, p: 1 - p, pi: pno }); };
    if (T) {
      ad('set', 'Primer set', T.set1, f + ' gana el primer set', r + ' gana el primer set', r + ' gana el primer set', f + ' gana el primer set');
      ad('set', 'Sets', T.sinSet, f + ' gana ' + (cinco ? '3-0' : '2-0'), r + ' gana al menos un set', r + ' gana un set', f + ' gana ' + (cinco ? '3-0' : '2-0'));
      [2, 4, 6].forEach(function (n) { ad('gam', 'Diferencia de games', T.cubre(-(n - 0.5)), f + ' gana por ' + n + ' games o más', f + ' no gana por ' + n + ' games o más', f + ' gana por menos de ' + n + ' o pierde', f + ' gana por ' + n + ' o más'); });
      [-3, 3].forEach(function (d) { var L = T.mediana + d + 0.5; ad('gam', 'Total de games', T.masDe(L), 'Más de ' + L + ' games', 'Menos de ' + L + ' games', 'se juegan ' + Math.floor(L) + ' o menos', 'se juegan ' + Math.ceil(L) + ' o más'); });
    }
    return o.sort(function (x, y) { return y.p - x.p; });
  }

  var IC = { ok: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3DD68C" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12.4l2.7 2.6L16 9.6"/></svg>',
    no: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FF8A7F" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.4M12 16.3v.1"/></svg>' };
  var EST = { si: ['si', 'OVA escoge una'], casi: ['es', 'Espera el precio'], caro: ['no', 'OVA no escoge ninguna'], par: ['no', 'OVA no escoge ninguna'], sin: ['no', 'Sin precio todavía'] };

  function decidirHtml(m, an, H, P) {
    var L = lectura(m, an, H), d = decide(an), z = L.z, e = EST[d.est], p = an.pFav, ya = m.estado === 'in' || (m.estado === 'pre' && m.ts < Date.now() - 6e5), h = '<div class="pvW" data-pv-dec>', hr = an.k && !ya && m.estado === 'pre' && P.horaTxt ? P.horaTxt(H.kalT, Date.now(), 36e5, 'Precio leído') : null;
    if (hr) h += '<div class="pvHr' + (hr.v ? ' vieja' : '') + '"><span>' + esc(hr.t) + '</span></div>';   /* el precio lo lee el robot de Kalshi: aquí no hay «Leer otra vez» */
    if (m.estado === 'post') { var g = m.a.gano ? m.a : m.b.gano ? m.b : null, bien = g && g.id === an.fav.id, raro = /WALKOVER|RETIRED|CANCEL/i.test(m.nombreEst);
      h += '<section class="pvSec"><p class="ltE"><i></i>Partido terminado</p><p class="ltL">' + (g ? 'Ganó ' + esc(apel(g)) + (raro ? /WALKOVER/i.test(m.nombreEst) ? ' sin jugar.' : ' por retiro.' : ', ' + esc(H.marcador(m)) + '.') : 'Sin resultado.') + '</p>' + (g && !raro ? '<div class="ltR ltFn">' + (bien ? IC.ok : IC.no) + '<div>' + (bien ? 'Ganó quien tenía más %' : 'Falló: el % iba con ' + esc(z.nF)) + ' (' + pc(p) + '%).<small>Lo que se guardó antes del partido está en Mis picks</small></div></div>' : '') + '</section>';
    } else {
      h += '<section class="pvSec"><p class="ltE ' + (ya ? '' : e[0]) + '"><i></i>' + L.niv + '. ' + (ya ? 'Ya empezó' : e[1]) + '</p><p class="ltL">' + esc(L.t) + '</p><p class="ltS">' + esc(L.sm) + '</p></section>';
      if (ya) h += '<section class="pvSec"><p class="ltS">La jugada se escoge antes de empezar. El marcador sale arriba.</p></section>';
      else {
        var no = { caro: 'cuesta más de 75¢: acierta seguido, pero deja muy poco', casi: 'está cara ahora: vale la pena a ' + d.tope + '¢ o menos', par: 'nadie llega a 55%' }[d.est];
        h += '<section class="pvSec"><div class="pvJug">' + P.aro(p, d.est === 'si' ? 'si' : '') + '<div class="t"><div class="k">' + (d.est === 'si' ? '★ LA JUGADA DE OVA' : d.est === 'casi' ? 'LA JUGADA, SI BAJA' : 'LA QUE MÁS SALE') + '</div><div class="ltJ">' + (an.k ? '<span class="ltK">Sí</span> a «' + esc(z.nF) + ' gana»' : 'Gana ' + esc(z.nF)) + '</div><div class="s">' + (an.k ? 'En Kalshi cuesta ' + d.c + '¢: con $10 ganas $' + (1000 / d.c - 10).toFixed(2) : 'Sin precio de Kalshi todavía') + '</div></div></div>' +
          '<div class="ltP"><p><b>Se pierde si</b> gana ' + esc(z.nR) + ': ' + (100 - pc(p)) + ' de cada 100.</p>' + (no ? '<p class="m">' + (d.est === 'casi' ? mas1(no) : 'OVA no la escoge porque ' + no) + '.</p>' : '') + '</div>' + (d.est === 'si' || d.est === 'casi' ? '<div class="pvAviso">Antes de comprar, mira que los dos sigan en el cuadro: en tenis hay retiros de última hora.</div>' : '') + '</section>';
        h += '<section class="pvSec"><div class="ltR">' + IC.ok + '<div>' + esc(z.pro[0] || 'Fuera del precio, no encontré nada fuerte a favor.') + '<small>A favor de ' + esc(z.nF) + '</small></div></div><div class="ltR">' + IC.no + '<div>' + esc(z.con[0] || 'No encontré nada fuerte en contra. Aun así falla ' + (100 - pc(p)) + ' de cada 100.') + '<small>En contra</small></div></div></section>';
      }
    }
    h += '<details class="pvSec ltC" data-pt-todo><summary><span>Leer el partido completo</span></summary>' + L.tx.map(function (x) { return '<div class="ltT"><h4>' + esc(x[0]) + '</h4><p>' + esc(x[1]) + '</p></div>'; }).join('') + '<p class="pvNota">Esto explica el partido. No cambia el %.</p></details>';
    h += '<div data-pt-liga></div>';
    if (m.estado === 'pre' && !ya && an.k) h += '<div class="pvBar"><div><small>Kalshi · compras el <b>Sí</b>' + (d.est === 'si' ? '' : ' · OVA no la escoge') + '</small><b>' + d.c + '¢' + (d.est === 'si' || d.est === 'casi' ? ' <small>no más de ' + d.tope + '¢</small>' : '') + '</b></div><small style="max-width:130px;text-align:right">Se guarda sola en Mis picks</small></div>';
    return h + '</div>';
  }

  function jugadasHtml(m, an, P) {
    var l = jugadas(m, an), d = decide(an), f = [['todas', 'Todas'], ['gan', 'Ganador'], ['set', 'Sets'], ['gam', 'Games']];
    return '<div class="pvW" data-pt-jgs><div class="pvFil">' + f.map(function (x, i) { return '<button type="button" data-f="' + x[0] + '" class="' + (i ? '' : 'on') + '">' + x[1] + '</button>'; }).join('') + '</div><div class="pvEt" style="margin-top:12px"><span>De más a menos probable</span><small>sale · cuesta</small></div>' +
      l.map(function (j) { var c = P.conf(j.p), o = j.j && d.est === 'si' && m.estado === 'pre'; return '<div class="pvJl' + (o ? ' ova' : '') + '" data-g="' + j.g + '"><div class="n"><small>' + (o ? '<em>★ La de OVA · </em>' : '') + j.G + '</small>' + esc(j.n) + '</div><span class="pvChip ' + c[1] + '"><i></i>' + c[0] + '</span><div class="p ' + c[1] + '">' + pc(j.p) + '%' + (j.c ? '<small>' + j.c + '¢</small>' : '') + '</div><div class="pvBl ' + c[1] + '" aria-hidden="true"><i style="width:' + pc(j.p) + '%"></i></div><div class="ltLn"><div class="ltPi">Se pierde si ' + esc(j.pi) + '.</div></div></div>'; }).join('') +
      '<p class="pvNota">' + (an.t ? 'El ganador sale ' + (an.k ? 'del precio' : 'del modelo') + '. Sets y games salen de lo que pasó en ' + an.t.n.toLocaleString('es') + ' partidos con ' + (m.tour === 'w' ? 'una favorita parecida' : 'un favorito parecido') + ': sirven de guía, no conocen a estos dos jugadores. ' : '') + 'La app solo lee en Kalshi el precio del ganador. Confianza: Alta 70%+, Media 60-69, Baja menos de 60.</p></div>';
  }

  function barra(t, a, b, fa, fb) { var s = a + b || 1, wa = a > b, wb = b > a; return '<div class="pvCm"><div class="r"><b class="' + (wa ? 'w' : '') + '">' + fa + '</b><span>' + t + '</span><b class="' + (wb ? 'w' : '') + '">' + fb + '</b></div><div class="bb"><div><i class="' + (wa ? 'wl' : '') + '" style="width:' + Math.round(100 * a / s) + '%"></i></div><div><i class="' + (wb ? 'wv' : '') + '" style="width:' + Math.round(100 * b / s) + '%"></i></div></div></div>'; }
  function plec(t, h) { return '<details class="pvSec pvPl"><summary class="pvEt"><span>' + t + '</span></summary>' + h + '</details>'; }
  function numerosHtml(m, an, H) {
    var A = an.A, B = an.B, a = cuenta(A.forma), b = cuenta(B.forma), nA = apel(m.a), nB = apel(m.b), s = an.sup, h = '<div class="pvW" data-pv-nums>', r5 = function (x) { return x.l.slice(-5).filter(function (q) { return q === 'V'; }).length; };
    /* el nivel (Elo) empieza en 1000 en la barra, para que se note la diferencia */
    var niv = function (t, x, y) { x = Math.round(x); y = Math.round(y); return barra(t, Math.max(1, x - 1000), Math.max(1, y - 1000), x, y); };
    h += '<section class="pvSec"><div class="pvEt"><span>Frente a frente</span></div><div class="pvEq"><span class="l">' + esc(nA) + '</span><span class="v">' + esc(nB) + '</span></div>' + niv('Nivel general', A.all, B.all) + niv('Nivel en ' + SUP[s], A.sup[s], B.sup[s]) +
      (a.n >= 5 && b.n >= 5 ? barra('Ganó de sus últimos ' + Math.min(a.n, b.n), a.w, b.w, a.w, b.w) + barra('Ganó de los últimos 5', r5(a), r5(b), r5(a), r5(b)) : '') + barra('Partidos en ' + SUP[s] + '', A.nS[s] || 0, B.nS[s] || 0, A.nS[s] || 0, B.nS[s] || 0) + '<p class="pvNota">Nivel: 1500 es un jugador promedio de la base. 100 puntos de diferencia es ganar cerca de 64 de cada 100. La barra del nivel empieza en 1000. Los partidos cuentan desde 2023.</p></section>';
    var kf = an.k ? (an.favA ? an.k.pA : 1 - an.k.pA) : null, f = apel(an.favA ? m.a : m.b), x = an.hist;
    h += '<section class="pvSec"><div class="pvEt"><span>Mercado contra modelo</span>' + (kf == null ? '<small>sin precio</small>' : an.modFav < 0.5 ? '<small class="pvMal">el modelo ve al otro</small>' : Math.abs(kf - an.modFav) <= 0.04 ? '<small class="pvOk">coinciden</small>' : '<small>se separan ' + Math.round(Math.abs(kf - an.modFav) * 100) + ' pts</small>') + '</div><div class="pvBs">' + (kf == null ? '' : '<span>El precio</span><i><u class="me" style="width:' + pc(kf) + '%"></u></i><b>' + pc(kf) + '%</b>') + '<span>Tu modelo</span><i><u class="mo" style="width:' + pc(an.modFav) + '%"></u></i><b>' + pc(an.modFav) + '%</b></div><p class="pvNota">% de que gane ' + esc(f) + '.' + (x ? ' Cuando ' + (x.mer ? 'Kalshi' : 'el modelo') + ' dio de ' + pc(x.de) + ' a ' + pc(Math.min(1, x.a)) + '%, ganó ' + pc(x.gano) + ' de cada 100 (' + x.n.toLocaleString('es') + ' partidos).' : '') + '</p></section>';
    h += plec('De dónde sale el %', '<div data-pt-paso>' + H.paso(m, an) + '</div>') + plec('Todas las líneas de sets y games', H.mercados(m, an));
    h += plec('Cambiar la superficie', '<div class="ajuste" style="margin-top:8px"><div><label>Si ESPN no la dice bien, cámbiala</label><select class="supSel">' + ['H', 'C', 'G'].map(function (q) { return '<option value="' + q + '"' + (q === s ? ' selected' : '') + '>' + mas1(SUP[q]) + '</option>'; }).join('') + '</select></div></div>');
    return h + '</div>';
  }

  function jugadoresHtml(m, an) {
    var caja = function (j, mj, cl) { var c = cuenta(j.forma), M = j.mem, S = ['H', 'C', 'G'].filter(function (s) { return (j.nS[s] || 0) >= 5; }), mx = Math.max.apply(null, ['H', 'C', 'G'].map(function (s) { return Math.max(an.A.sup[s], an.B.sup[s]); })), n = apel(mj);
      var u = c.l.map(function (q) { return '<i class="' + q + '">' + (q === 'V' ? 'G' : 'P') + '</i>'; }).join('');
      return '<section class="pvSec"><div class="pvEt"><span>' + esc(mj.nombre) + '</span><small>' + j.n + ' partidos</small></div>' + (c.n ? '<p class="ltS" style="margin-top:0"><b>Ganó ' + c.w + ' de sus últimos ' + c.n + '</b>' + (c.racha >= 2 ? '. Lleva ' + c.racha + (c.ult === 'V' ? ' ganados' : ' perdidos') + ' en fila' : '') + '.</p><div class="ptU">' + u + '</div>' : '<p class="ltS">Sin partidos en la base: su nivel sale del ranking.</p>') +
        (S.length ? '<div class="ltW" style="grid-template-columns:1fr;margin-top:14px"><div class="' + cl + '"><small>Su nivel en cada cancha</small>' + S.map(function (s) { return '<div class="ltH ptH"><span>' + { H: 'Dura', C: 'Arcilla', G: 'Hierba' }[s] + '</span><i><u style="width:' + Math.round(100 * Math.max(0.05, (j.sup[s] - 1000) / (mx - 1000))) + '%"></u></i><b>' + Math.round(j.sup[s]) + '</b></div>'; }).join('') + '</div></div>' : '') +
        (M && M[0] + M[2] >= 10 ? '<div class="ptM"><div><b>' + M[1] + ' de ' + M[0] + '</b><span>ganó de ' + (m.tour === 'w' ? 'favorita' : 'favorito') + '</span></div><div><b>' + M[3] + ' de ' + M[2] + '</b><span>ganó sin serlo</span></div></div>' : '') + '</section>'; };
    return '<div class="pvW" data-pv-nums>' + caja(an.A, m.a, 'i') + caja(an.B, m.b, 'd') + '<p class="pvNota">Partidos desde 2023. G ganó, P perdió; el de la derecha es el más reciente. Donde ha jugado menos, el nivel sale más bajo. De favorito o no, según tu modelo antes de cada partido. No cambia el %: el nivel ya sube y baja con cada resultado.</p></div>';
  }
  var CSS = 'html[data-col][data-app="tenis"]{--dep:#D4F04A;--otro:#7FB7FF}.ptU{display:flex;gap:4px;margin-top:10px}.ptU i{flex:1;min-width:0;height:30px;display:flex;align-items:center;justify-content:center;border-radius:7px;font-style:normal;font-size:13px;background:var(--line2);color:var(--mut)}.ptU i.V{background:#3DD68C;color:#0A1A11}.ptH{grid-template-columns:58px minmax(0,1fr) 40px!important}' +
    '.ptM{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px;padding-top:12px;border-top:1px solid var(--line2)}.ptM b{display:block;font-size:22px;font-weight:300}.ptM span{font-size:13px;color:var(--mut)}';

  /* ---------- montar ---------- */
  function montar(bd, m, an, H) {
    var P = root.OVAPartido, D = root.document; if (!P || !P.activo() || !P.estilo || !P.aro) return false;
    P.estilo(); if (!D.getElementById('ptCss')) { var st = D.createElement('style'); st.id = 'ptCss'; st.textContent = CSS; D.head.appendChild(st); }
    var fin = null; if (m.estado === 'post' && m.a.sets.length) { fin = [0, 0]; m.a.sets.forEach(function (x, i) { var y = m.b.sets[i]; if (+x > +y) fin[0]++; else if (+y > +x) fin[1]++; }); }
    var c = { u: [an.pGana, 0, 1 - an.pGana], izq: 'L', local: m.a.pais === 'chn' ? m.a.nombre : m.a.corto || m.a.nombre, visita: m.b.pais === 'chn' ? m.b.nombre : m.b.corto || m.b.nombre, f: an.k ? [an.k.pA, 0, 1 - an.k.pA] : null, fuente: 'Kalshi', ts: m.hora ? m.ts : 0, fin: fin, liga: String(m.ev.n || '').replace(/\s+(presented|powered) by .*$/i, '') + ' · ' + H.ronda(m.ronda), extraCab: SUP[an.sup] + (an.bestOf === 5 ? ', a 5 sets' : '') };
    var tabs = [['dec', 'Decidir'], ['jgs', 'Jugadas'], ['nums', 'Números'], ['jug', 'Jugadores']], ht = { dec: decidirHtml(m, an, H, P), jgs: jugadasHtml(m, an, P), nums: numerosHtml(m, an, H), jug: jugadoresHtml(m, an) };
    bd.setAttribute('data-pv-fav', an.favA ? 'i' : 'd');
    bd.innerHTML = P.cabecera(c) + '<div class="tabs pvTabs" data-pv="1">' + tabs.map(function (t, i) { return '<button type="button" class="tb' + (i ? '' : ' on') + '" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' + tabs.map(function (t, i) { return '<div class="pane' + (i ? '' : ' on') + '" data-p="' + t[0] + '" data-pv-p="' + t[0] + '">' + ht[t[0]] + '</div>'; }).join('') + H.kpi(an);
    /* la 🏆 de la liga: el mismo hueco que deja El análisis (liga.js lo llena) */
    try { var tmp = D.createElement('div'); tmp.innerHTML = H.veredicto(m, an); var lg = tmp.querySelector('.ovaLiga'); if (lg) bd.querySelector('[data-pt-liga]').appendChild(lg); } catch (e) { }
    var pp = bd.querySelector('[data-pt-paso]'); if (pp && root.OVAPaso) try { root.OVAPaso.enlazar(pp); } catch (e) { }
    bd.onclick = function (e) {
      var t = e.target.closest && e.target.closest('.pvTabs .tb,.pvFil button'); if (!t || !bd.contains(t)) return; e.stopPropagation();
      if (t.classList.contains('tb')) { var k = t.getAttribute('data-t'); [].forEach.call(bd.querySelectorAll('.pvTabs .tb'), function (b) { b.classList.toggle('on', b === t); }); [].forEach.call(bd.querySelectorAll('.pane'), function (x) { x.classList.toggle('on', x.getAttribute('data-p') === k); }); return; }
      var f = t.getAttribute('data-f'), w = t.closest('[data-pt-jgs]'); [].forEach.call(w.querySelectorAll('.pvFil button'), function (b) { b.classList.toggle('on', b === t); }); [].forEach.call(w.querySelectorAll('.pvJl'), function (x) { x.style.display = f === 'todas' || x.getAttribute('data-g') === f ? '' : 'none'; });
    };
    return true;
  }
  var API = { montar: montar, decide: decide, razones: razones, lectura: lectura, jugadas: jugadas, apel: apel };
  root.OVAPartidoTenis = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
