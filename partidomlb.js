/* OVA · PANTALLA NUEVA DEL PARTIDO EN MLB (25-dic-2026, pedida por Osvaldo): Decidir · Jugadas · Números · Equipos, como fútbol, NBA, NHL y NFL.
   La monta pinnacle.js al terminar el Veredicto (tras). Usa el motor de partido.js (montarGen) y la jugada de calculadora.js: aquí solo va lo propio del béisbol,
   la lectura contada (abridores, bates, bullpen, cómo llegan, parque) y a dónde se muda cada pestaña de antes. NO calcula ningún %.
   Los datos son los que ya leyó index.html (el._d, el._calc) y los marcadores de mlbextra.js. Con Ajustes → «Pantalla del partido» vuelve la de antes. */
(function (root) {
  'use strict';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function pc(x) { return Math.round(100 * x); }
  function hay(x) { return x != null && isFinite(x); }
  function n1(x) { return (Math.round(x * 10) / 10).toFixed(1); }
  function n2(x) { return (Math.round(x * 100) / 100).toFixed(2); }
  function may(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  function ap(p) { var w = String((p && p.fullName) || '').split(' '); if (w.length > 2 && /^(Jr\.?|Sr\.?|II|III|IV)$/.test(w[w.length - 1])) w.pop(); return w.length > 1 ? w.slice(1).join(' ') : w[0] || 'su abridor'; }
  function quemado(q) { return !!(q && ((q.seguidos && q.seguidos.length >= 2) || (q.ayer && q.ayer.length >= 3))); }
  /* ---------- El peligro (25-dic-2026): las carreras que debió anotar según sus hits y sus bases (BaseRuns), contra las que anotó, y lo mismo recibiendo.
     Medido en docs/MEDICION-PELIGRO-MLB-2026-12.md: lo que se aparta se corrige casi todo, pero no sube los aciertos del ganador. Aquí solo explica. Los agentes usan esta misma función (scripts/agente.js) ---------- */
  var PEL = { min: 20, h: 0.25, ve: 0.2, k: 1.0063 };
  /* q = {ab, h, d2, d3, hr, bb (con los intencionales), hbp} de toda la temporada → carreras */
  function debidas(q) { var tb = q.h + q.d2 + 2 * q.d3 + 3 * q.hr, A = q.h + q.bb + q.hbp - q.hr, B = (1.4 * tb - 0.6 * q.h - 3 * q.hr + 0.1 * (q.bb + q.hbp)) * 1.02, C = q.ab - q.h; return PEL.k * (B + C > 0 ? A * B / (B + C) + q.hr : q.hr); }
  function deMlb(s) { return { g: +s.gamesPlayed, r: +s.runs, ab: +s.atBats, h: +s.hits, d2: +s.doubles, d3: +s.triples, hr: +s.homeRuns, bb: +s.baseOnBalls, hbp: +(s.hitByPitch != null ? s.hitByPitch : s.hitBatsmen || 0) }; }
  function peligroDe(b, p) {   /* b = lo que batea, p = lo que le batean, ya en el formato de deMlb */
    if (!b || !p || !(b.g >= PEL.min) || !(p.g >= PEL.min)) return null; var x = debidas(b) / b.g, xc = debidas(p) / p.g, gf = b.r / b.g, gc = p.r / p.g; if (![x, xc, gf, gc].every(hay)) return null;
    return { n: b.g, gf: gf, gc: gc, x: x, xc: xc, ex: [['Hits por juego', n1(b.h / b.g)], ['Hits que permite', n1(p.h / p.g)], ['Jonrones por juego', n1(b.hr / b.g)], ['Jonrones que permite', n1(p.hr / p.g)]] };
  }
  function vaPel(z, k, largo) { var g = n1(k === 'crea' ? z.gf : z.gc), x = n1(k === 'crea' ? z.x : z.xc), m = (k === 'crea' ? z.gf - z.x : z.gc - z.xc) < 0;
    return k === 'crea' ? 'anota ' + g + ' por juego y batea para ' + x + (largo ? (m ? ': conecta, pero no con gente en base' : ': ha pegado los hits en el momento justo, y eso suele bajar') : '') : 'permite ' + g + ' por juego y le batean para ' + x + (largo ? (m ? ': ha salido vivo de muchos aprietos, y eso casi siempre se paga' : ': le han hecho más daño de lo normal') : ''); }
  function dicePeligro(dep, T) { var z = T.pe, a = Math.abs(z.gf - z.x) >= PEL.ve, d = Math.abs(z.gc - z.xc) >= PEL.ve; return [a ? vaPel(z, 'crea', true) : '', d ? vaPel(z, 'deja', true) : ''].filter(Boolean); }
  /* la línea gris de Decidir: solo si se aparta mucho y el titular no lo dijo ya */
  function delPeligro(x, hs, T) { var h = hs.filter(function (q) { return q.pel && q !== T.pro && q !== T.con; })[0]; if (!h) return ''; return may(h.t) + ': ' + (h.pel === 'crea' ? (h.m ? 'puede subir' : 'puede bajar') : h.m ? 'ha tenido suerte' : 'mala suerte') + '.'; }

  /* los datos de un lado: lado 'l' = local (h), 'v' = visita (a) */
  function lado(d, k, juegos, ts) {
    var L = k === 'l', t = (L ? d.h : d.a).team, s = (L ? d.seh : d.sea) || {}, u = (L ? d.l5h : d.l5a) || {}, o = (L ? d.oh : d.oa) || {}, o14 = (L ? d.o14h : d.o14a) || {}, st = (d.stand || {})[t.id] || {}, g = (st.w || 0) + (st.l || 0), id = String(t.id);
    var ul = (juegos || []).filter(function (x) { return x.ts < ts && ts - x.ts < 45 * 864e5 && (x.h === id || x.a === id) && x.hs != null; }).sort(function (a, b) { return b.ts - a.ts; }).slice(0, 10), w10 = ul.filter(function (x) { return x.h === id ? x.hs > x.as : x.as > x.hs; }).length, spl = L ? d.splitH : d.splitA;
    return { k: k, c: t.teamName || t.name, id: id, p: L ? d.ph : d.pa, P: ap(L ? d.ph : d.pa), era: s.era, ip: s.ip || 0, kbb: s.kbb, k9: s.k9, ipx: u.ipxAb != null ? u.ipxAb : s.ipx, u5: u.era, u5n: u.n || 0, sal: u.starts || [], gs: s.gs || 0,
      rg: o.rg, r14: o14.rg, ops: o.ops, spl: spl, ra: g > 0 && st.ra != null ? st.ra / g : null, w: st.w, l: st.l, g: g, qm: quemado(L ? d.qh : d.qa), be: ((L ? d.bh : d.ba) || {}).era, mano: L ? d.manoH : d.manoA, pv: d.prev && d.prev.eq ? d.prev.eq[t.id] || null : null, n10: ul.length, w10: w10,
      pe: root.OVA_BATE && root.OVA_PIT && root.OVA_BATE[t.id] && root.OVA_PIT[t.id] ? peligroDe(deMlb(root.OVA_BATE[t.id]), deMlb(root.OVA_PIT[t.id])) : null };
  }

  /* ---------- lo que inclina el juego: {a: a quién ayuda, w: peso, t: frase} ---------- */
  function hechos(x) {
    var o = [], A = x.v, H = x.l, pon = function (a, w, t) { o.push({ a: a, w: w, t: t }); };
    var dos = function (f) { f(H, A); f(A, H); };
    dos(function (X, Y) {
      if (hay(X.era) && hay(Y.era) && X.ip >= 20 && Y.ip >= 20) { var d = Y.era - X.era; if (d >= 0.8) pon(X.k, 1.6 + Math.min(1.4, d * 0.5), 'En la lomita ' + X.c + ' tiene ventaja: ' + X.P + ' trae ERA de ' + n2(X.era) + ' y ' + Y.P + ', de ' + n2(Y.era)); }
      if (hay(X.kbb) && hay(Y.kbb) && X.ip >= 25 && Y.ip >= 25 && X.kbb - Y.kbb >= 0.07) pon(X.k, 1.5 + (X.kbb - Y.kbb) * 6, X.P + ' domina más que ' + Y.P + ': poncha mucho y regala pocas bases');
      if (hay(X.rg) && hay(Y.rg) && X.g >= 15 && X.rg - Y.rg >= 0.5) pon(X.k, 1.2 + (X.rg - Y.rg) * 0.6, X.c + ' anota ' + n1(X.rg) + ' carreras por juego y ' + Y.c + ', ' + n1(Y.rg));
      if (hay(X.ra) && hay(Y.ra) && X.g >= 15 && Y.ra - X.ra >= 0.5) pon(X.k, 1.1 + (Y.ra - X.ra) * 0.6, X.c + ' permite ' + n1(X.ra) + ' por juego y ' + Y.c + ', ' + n1(Y.ra));
      if (hay(X.r14) && hay(X.rg) && X.g >= 20 && X.r14 - X.rg >= 1.3) pon(X.k, 0.9, X.c + ' viene bateando caliente: ' + n1(X.r14) + ' carreras por juego en las últimas dos semanas');
      if (hay(X.r14) && hay(X.rg) && X.g >= 20 && X.rg - X.r14 >= 1.3) pon(Y.k, 0.9, 'a ' + X.c + ' se le apagaron los bates: ' + n1(X.r14) + ' por juego en las últimas dos semanas');
      if (X.qm && !Y.qm) pon(Y.k, 1.3, 'el bullpen de ' + X.c + ' viene cansado, con relevistas que han tirado días seguidos');
      if (X.n10 === 10 && Y.n10 === 10 && X.w10 - Y.w10 >= 3) pon(X.k, 1, X.c + ' ganó ' + X.w10 + ' de los últimos 10 y ' + Y.c + ', ' + Y.w10);
      if (hay(X.spl) && hay(X.ops) && X.ops > 0 && Y.mano && X.g >= 30) { var f = X.spl / X.ops, m = Y.mano === 'L' ? 'zurdos' : 'derechos'; if (f >= 1.05) pon(X.k, 0.8, X.c + ' batea mejor contra ' + m + ', y hoy le toca uno'); else if (f <= 0.95) pon(Y.k, 0.8, 'a ' + X.c + ' le cuestan los ' + m + ', y hoy le toca uno'); }
      if (X.g < 15 && Y.g < 15 && X.pv && Y.pv && (X.pv.rs - X.pv.ra) - (Y.pv.rs - Y.pv.ra) >= 0.6) pon(X.k, 1.4, X.c + ' fue mejor equipo el año pasado, y con tan pocos juegos eso dice más que lo de este año');
      if (X.ip < 20 && Y.ip >= 20) pon(Y.k, 0.7, X.ip > 0 ? X.P + ' lleva solo ' + Math.round(X.ip) + ' innings este año: su número dice poco' : X.P + ' todavía no ha lanzado este año');
      if (hay(X.u5) && hay(X.era) && X.u5n >= 5 && X.ip >= 25 && X.u5 >= 4.5 && X.u5 - X.era >= 1.3) pon(Y.k, 0.9, X.P + ' viene mal: ERA de ' + n2(X.u5) + ' en sus últimas 5 salidas');
      if (X.pe) [['crea', X.pe.gf - X.pe.x], ['deja', X.pe.gc - X.pe.xc]].forEach(function (z) { if (Math.abs(z[1]) < PEL.h) return; var m = z[1] < 0; pon((z[0] === 'crea') === m ? X.k : Y.k, Math.min(1.1, 0.8 + (Math.abs(z[1]) - PEL.h)), X.c + ' ' + vaPel(X.pe, z[0], false)); o[o.length - 1].pel = z[0]; o[o.length - 1].m = m; });
    });
    return o.sort(function (a, b) { return b.w - a.w; });
  }

  function titular(x, hs) {
    var ph = x.u[0], fav = ph >= 0.5 ? 'l' : 'v', ot = fav === 'l' ? 'v' : 'l', pf = Math.max(ph, 1 - ph), F = x[fav], O = x[ot], pro = hs.filter(function (h) { return h.a === fav; })[0], con = hs.filter(function (h) { return h.a === ot; })[0], t;
    if (pf < 0.53) t = 'Este está para cualquiera' + (pro || con ? ', y lo que más pesa es esto: ' + bajo((pro && (!con || pro.w >= con.w) ? pro : con).t) : '');
    else if (con && (!pro || con.w > pro.w * 0.85)) t = F.c + ' es favorito, pero ojo: ' + bajo(con.t);
    else if (pro) t = F.c + ' es favorito y se entiende: ' + bajo(pro.t);
    else t = F.c + ' es favorito por poca cosa: ningún dato se sale de lo normal';
    return { t: t + '.', pro: pro || null, con: con || null, fav: fav, pf: pf, nivel: pf < 0.53 ? 'Parejo' : pf < 0.58 ? 'Favorito leve' : pf < 0.65 ? 'Favorito' : 'Favorito claro' };
  }

  /* ---------- la lectura por partes ---------- */
  function texto(x, hs, T, jg, pj) {
    var o = [], F = x[T.fav], O = x[T.fav === 'l' ? 'v' : 'l'], pon = function (t, p) { if (p) o.push({ t: t, p: p }); };
    var abr = function (X) { if (!(X.ip > 0)) return X.P + ' (' + X.c + ') todavía no ha lanzado este año, así que su número sale de lo que hizo antes.'; var ult = X.sal.length ? X.sal[X.sal.length - 1] : null; return X.P + ' (' + X.c + ') lleva ERA de ' + n2(X.era) + ' en ' + Math.round(X.ip) + ' innings' + (X.u5n >= 3 && hay(X.u5) ? ', y de ' + n2(X.u5) + ' en sus últimas ' + X.u5n + ' salidas' : '') + '.' + (ult ? ' La última vez tiró ' + entradas(ult.ip) + ' y permitió ' + (ult.er === 0 ? 'cero carreras limpias' : ult.er === 1 ? 'una carrera limpia' : ult.er + ' carreras limpias') + '.' : ''); };
    pon('El duelo de abridores', abr(x.v) + ' ' + abr(x.l));
    if (hay(F.rg) && hay(O.rg)) pon('Los bates', (F.g < 15 ? 'Con tan pocos juegos esto todavía baila mucho. ' : '') + F.c + ' anota ' + n1(F.rg) + ' por juego y ' + O.c + ', ' + n1(O.rg) + '.' + [F, O].map(function (X) { if (!hay(X.r14) || X.g < 20) return ''; var d = X.r14 - X.rg; return d >= 0.8 ? ' ' + X.c + ' ha subido a ' + n1(X.r14) + ' en las últimas dos semanas.' : d <= -0.8 ? ' ' + X.c + ' ha bajado a ' + n1(X.r14) + ' en las últimas dos semanas.' : ''; }).join(''));
    if (F.pe && O.pe) { var fp = [F, O].map(function (X) { var z = dicePeligro('mlb', X); return z.length ? X.c + ' ' + z.join('. Atrás ') + '.' : ''; }).filter(Boolean).join(' '); pon('El peligro', fp || 'Los dos anotan y permiten más o menos lo que dicen sus batazos: sus números no engañan.'); }
    pon('El bullpen', x.l.qm && x.v.qm ? 'Los dos vienen con el bullpen cansado, así que por ahí se emparejan. Si un abridor sale temprano, el juego se abre.' : x.l.qm || x.v.qm ? 'El de ' + (x.l.qm ? x.l.c : x.v.c) + ' viene cansado: tiene relevistas que han tirado días seguidos. Si su abridor no aguanta seis innings, ahí se puede ir el juego.' : 'Ninguno de los dos viene cansado de ayer.');
    var lle = function (X) { return hay(X.w) && X.g > 0 ? X.c + ' va ' + X.w + '-' + X.l + (X.n10 >= 8 ? ' y ganó ' + X.w10 + ' de los últimos ' + X.n10 : '') + '.' : ''; };
    pon('Cómo llegan', (lle(F) + ' ' + lle(O)).trim());
    pon('El parque', (x.park ? 'Se juega en ' + x.park + '. ' : '') + (x.techo ? 'Es bajo techo: el clima no cuenta.' : x.clima || ''));
    var con = hs.filter(function (h) { return h.a !== T.fav; }).slice(0, 2);
    pon('Lo que me frena con ' + F.c, (con.length ? con.map(function (h, i) { return (i ? 'Además, ' + bajo(h.t) : may(h.t)) + '. '; }).join('') : 'No le encuentro un punto débil claro. ') + (T.pf < 0.53 ? 'Y esto es casi una moneda al aire.' : 'Y en béisbol el favorito pierde seguido: con ' + pc(T.pf) + '%, se cae ' + (100 - pc(T.pf)) + ' de cada 100 veces.'));
    if (jg) { var j = jg.j, mP = /^P([LV])$/.exec(j.id), nm = mP ? (mP[1] === 'L' ? x.v.c : x.l.c) + ' no gana por ' + Math.ceil(+j.l) + ' o más' : limpio(j.n), fa = pj && pj.fa[0], fu = pj && pj.co[0]; pon('Con qué me quedo', (jg.ova ? 'OVA escoge «' + nm + '».' : jg.caro ? 'Buen pick, pero caro: «' + nm + '» cuesta ' + Math.round(j.c) + '¢.' : 'OVA no escoge ninguna. La que más sale es «' + nm + '».') + (fa ? ' A favor: ' + bajo(fa).replace(/\.$/, '') + '.' : '') + (fu ? ' En contra: ' + bajo(fu).replace(/\.$/, '') + '.' : '') + ' Sale ' + pc(j.p) + ' de cada 100, así que también falla ' + (100 - pc(j.p)) + '.'); }
    return o;
  }
  function entradas(ip) { var o = Math.round(ip * 3), e = Math.floor(o / 3), r = o % 3; return (e === 1 ? 'un inning' : e + ' innings') + (r ? ' y ' + (r === 1 ? 'un out' : 'dos outs') : ''); }
  function limpio(h) { return String(h == null ? '' : h).replace(/<[^>]*>/g, '').replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(+n); }).replace(/&amp;/g, '&'); }
  function bajo(s) { return /^(A|El|En|La|Los|Las|Su) /.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
  /* a favor y en contra DE LA JUGADA: primero las razones de calculadora.js (son de esa jugada); si es del ganador, también las de aquí */
  function paraJugada(j, x, hs) {
    var fa = (j.f || []).map(function (r) { return may(limpio(r.t)); }), co = (j.k || []).map(function (r) { return may(limpio(r.t)); }), m = /^(L|V|ML|MV|PL|PV)$/.exec(j.id || '');
    if (m) { var s = j.id === 'L' || j.id === 'ML' || j.id === 'PL' ? 'l' : 'v'; hs.forEach(function (h) { (h.a === s ? fa : co)[h.w >= 1.2 ? 'unshift' : 'push'](may(h.t) + '.'); }); }
    var u = function (l) { return l.filter(function (t, i) { return t && l.indexOf(t) === i; }).map(function (t) { return t.replace(/\.?$/, '.'); }); };
    return { fa: u(fa), co: u(co) };
  }
  function clima(d) { var c = d.cl; if (!c) return ''; var t = c.temp != null ? c.temp : c.t, f = hay(t) ? 'A la hora del juego se esperan ' + Math.round(t) + '°F. ' : ''; return f; }
  function leer(c, d) {
    var D = c._d; if (!D || !c.u) return null;
    var x = { dep: 'mlb', l: lado(D, 'l', c.juegos, c.ts), v: lado(D, 'v', c.juegos, c.ts), u: c.u, park: D.venue, techo: D.cerrado, clima: clima(D), once: false, ts: c.ts }, todos = hechos(x), hs = todos.filter(function (h) { return !h.pel; }), T = titular(x, hs);   /* el peligro no es razón a favor ni en contra: medido, no sube los aciertos */
    var X = root.OVALector, jg = X && X.jugada ? X.jugada(d) : null, pj = jg ? paraJugada(jg.j, x, hs) : null, F = x[T.fav];
    return { us: true, x: x, hs: [], pel: delPeligro(x, todos, T), T: T, jg: jg, pj: pj, tx: texto(x, hs, T, jg, pj), pq: [{ q: '¿Y el Sí a que gana ' + F.c + '?', r: 'Sale ' + pc(T.pf) + '%: falla ' + (100 - pc(T.pf)) + ' de cada 100. Las entradas extra también cuentan.' }] };
  }

  /* ---------- Equipos: los dos abridores, con sus últimas salidas ---------- */
  function abridores(x) {
    var caja = function (X, cl) { var s = X.sal.slice(-5); return '<section class="pvSec"><div class="pvEt"><span>' + esc(X.p ? X.p.fullName : 'Por confirmar') + '</span><small>' + esc(X.c) + (X.mano ? ' · ' + (X.mano === 'L' ? 'zurdo' : 'derecho') : '') + '</small></div>' +
      (X.ip > 0 ? '<div class="pmK"><div><b>' + n2(X.era) + '</b><span>ERA</span></div><div><b>' + (hay(X.k9) ? n1(X.k9) : '—') + '</b><span>ponches cada 9</span></div><div><b>' + (hay(X.ipx) ? n1(X.ipx) : '—') + '</b><span>innings por salida</span></div></div>' : '<p class="ltS">Todavía no ha lanzado este año.</p>') +
      (s.length ? '<p class="pvNota" style="margin-top:12px">Carreras limpias en sus últimas ' + s.length + ' salidas</p><div class="pmS">' + s.map(function (q) { return '<div class="' + (q.er <= 2 ? 'b' : q.er >= 5 ? 'm' : '') + '"><b>' + q.er + '</b><span>' + n1(Math.floor(q.ip + 0.01) + (Math.round(q.ip * 3) % 3) / 10) + ' inn</span></div>'; }).join('') + '</div>' : '') + '</section>'; };
    return caja(x.v, 'i') + caja(x.l, 'd') + '<p class="pvNota">El de la derecha es el más reciente. Verde: 2 o menos.</p>';
  }
  var CSS = 'html[data-col][data-app="mlb"]{--dep:#FF7A6B;--otro:#7FB7FF}.pmK{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.pmK b{display:block;font-size:26px;font-weight:300}.pmK span{font-size:12.5px;color:var(--mut)}.pmS{display:flex;gap:6px;margin-top:8px}.pmS>div{flex:1;text-align:center;border-radius:10px;padding:7px 0 6px;background:var(--line2);color:var(--txt)}.pmS b{display:block;font-size:18px;font-weight:500}.pmS span{font-size:11.5px;opacity:.85}.pmS .b{background:#3DD68C;color:#0A1A11}.pmS .m{background:#7A3A33}' +
    '.game .body .tabs.pvTabs .ic{display:none}.pvW summary::before,.pvW details>summary::before{content:none!important;display:none!important}html[data-col][data-app="mlb"] .game.open:has(.pvTabs)>.head{background:#0A0908!important;border-bottom:0!important}.game.open:has(.pvTabs) .body::before,.game:has(.pvTabs) .body>.wm{display:none!important}' +
    /* un solo consejo por juego: el cartel viejo de la fórmula («juégale a…») no sale en la pantalla nueva */
    '[data-pv-nums] .v4Ctx:has([data-v4-ova]){display:none}';

  /* ---------- la tarjeta de la lista en Noche: visita a la izquierda, local a la derecha y en el medio la hora o el marcador (marcador.js), con las bases y los outs ----------
     Lo de antes (.hrow y .bug) sigue en la página, escondido, porque lo leen los otros diseños. La llama pintarBug (index.html) en cada vuelta */
  var CSST = '.mcN{display:none}html:not([data-ui="noche"]) .game>.head:has(.mcN)>.gnLp{display:none}html[data-ui="noche"] .game>.head:has(.mcN)>.hrow,html[data-ui="noche"] .game>.head:has(.mcN)>.bug{display:none!important}html[data-ui="noche"] .game>.head>.mcN{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:start;gap:8px;color:var(--txt);font-family:Archivo,"Helvetica Neue",sans-serif}' +
    '.mcN .d{text-align:right}.mcN .e{display:flex;flex-direction:column;gap:3px;align-items:flex-start}.mcN .d.e{align-items:flex-end}.mcN .esc{width:52px!important;height:52px!important;background:none!important;border:0!important;box-shadow:none!important;padding:0!important;margin:0 0 5px!important}.mcN .esc img{width:52px!important;height:52px!important;object-fit:contain;filter:drop-shadow(0 0 1.5px rgba(255,255,255,.35))}.mcN .e b{font-size:17px;font-weight:500;letter-spacing:.02em;line-height:1.1}.mcN .e small{font-size:13px;color:var(--mut)}' +
    '.mcN .c{align-self:center;text-align:center}.mcN .c .hr{font-size:20px;font-weight:400;white-space:nowrap}.mcN .bo{display:flex;align-items:center;justify-content:center;gap:9px;margin-top:8px;font-size:12.5px;color:var(--mut)}.mcN .bo svg{width:30px;height:20px;overflow:visible}.mcN .bo rect{fill:none;stroke:var(--mut);stroke-width:1.3}.mcN .bo rect.on{fill:#F0CE6B;stroke:#F0CE6B}.mcN .pi{grid-column:1/-1;text-align:center;font-size:12.5px;color:var(--mut);line-height:1.35}html[data-ui="noche"] .game.open>.head .mcN .pi{display:none}' +
    'html[data-ui="noche"] .game>.head:has(.mcN) .gnLp{flex-direction:row;gap:6px;width:max-content;margin:9px auto 0!important;border:1px solid var(--line2);border-radius:999px;padding:4px 11px}html[data-ui="noche"] .game>.head:has(.mcN) .mv .n,html[data-ui="noche"] .game>.head:has(.mcN) .mv .n *{font-weight:400!important}';
  /* en qué va: {t: texto, p: parado (sin el punto rojo)} */
  function vaPor(g) { var s = (g && g.status) || {}, e = s.abstractGameState, ls = (g && g.linescore) || {}, i = ls.currentInning, d = s.detailedState || '', q = ls.inningState;
    if (/postpone/i.test(d)) return { t: 'Pospuesto', p: true, sin: true }; if (/cancel/i.test(d)) return { t: 'Cancelado', p: true, sin: true }; if (/suspend/i.test(d)) return { t: 'Suspendido', p: true, sin: e === 'Preview' };
    if (e === 'Final') return { t: 'Final' + (i && i !== 9 ? ' en ' + i : ''), p: true }; if (e !== 'Live') return null; if (/delay/i.test(d)) return { t: 'Demorado', p: true };
    if (!i) return { t: 'En vivo', p: false }; return q === 'Middle' ? { t: 'Mitad del ' + i + '.º', p: true } : q === 'End' ? { t: 'Fin del ' + i + '.º', p: true } : { t: (q === 'Bottom' ? 'Baja' : 'Alta') + ' del ' + i + '.º', p: false }; }
  function centro(g, hora) {
    var v = vaPor(g), ls = (g && g.linescore) || {}, M = root.OVAMarcador, sc = function (k) { var t = (ls.teams || {})[k], x = t && t.runs != null ? t.runs : ((g.teams || {})[k] || {}).score; return x == null ? 0 : x; };
    if (!v || v.sin || !M) return '<div class="hr">' + esc(v ? v.t : hora || '') + '</div>'; var h = '<div class="hora" style="background:none;border:0;padding:0">' + M.html(sc('away'), sc('home'), v) + '</div>';
    if (g.status.abstractGameState === 'Live' && !v.p) { var f = ls.offense || {}, r = function (x, y, on) { return '<rect x="' + x + '" y="' + y + '" width="8" height="8" transform="rotate(45 ' + (x + 4) + ' ' + (y + 4) + ')"' + (on ? ' class="on"' : '') + '/>'; }, o = Math.min(+ls.outs || 0, 2), n = [f.first && '1.ª', f.second && '2.ª', f.third && '3.ª'].filter(Boolean);
      h += '<div class="bo"><svg viewBox="0 0 30 20" role="img" aria-label="' + (n.length ? 'Corredores en ' + n.join(', ') : 'Bases limpias') + '">' + r(11, 1, f.second) + r(2, 10, f.third) + r(20, 10, f.first) + '</svg>' + (o === 1 ? '1 out' : o + ' outs') + '</div>'; }
    return h;
  }
  function tarjeta(el, g) {
    try {
      var D = root.document, hd = el && el.querySelector('.head'); if (!hd || !el._eq || !g || !g.teams) return; if (!D.getElementById('pmTj')) { var st = D.createElement('style'); st.id = 'pmTj'; st.textContent = CSST; D.head.appendChild(st); }
      el.setAttribute('data-ab-h', el._eq.h.ab); el.setAttribute('data-ab-a', el._eq.a.ab);   /* la sigla del favorito junto a su % (ganadores.js) */
      var b = hd.querySelector('.mcN'); if (!b) { b = D.createElement('div'); b.className = 'mcN'; hd.insertBefore(b, hd.firstChild); }
      var rec = function (k) { var r = (g.teams[k] || {}).leagueRecord; if (r && r.wins != null) el._rec = Object.assign({}, el._rec, (function (o) { o[k] = r.wins + '-' + r.losses; return o; })({})); return (el._rec || {})[k] || ''; };
      var eq = function (k, q, cl) { return '<div class="e' + cl + '">' + (root.escudo ? root.escudo(q.id, 52) : '') + '<b>' + esc(q.ab) + '</b><small>' + esc(rec(k)) + '</small></div>'; }, p = el._pit || { a: {}, h: {} }, ls = g.linescore || {}, vivo = (g.status || {}).abstractGameState === 'Live' && !(vaPor(g) || {}).p, ba = vivo && ls.offense && ls.offense.batter, la = vivo && ls.defense && ls.defense.pitcher;
      var pi = ba || la ? [ba ? 'Al bate: ' + ba.fullName : '', la ? 'Lanza: ' + la.fullName : ''].filter(Boolean).join(' · ') : (g.status || {}).abstractGameState === 'Final' ? '' : (p.a.n || 'Por confirmar') + ' vs ' + (p.h.n || 'Por confirmar');
      var h = eq('away', el._eq.a, '') + '<div class="c">' + centro(g, el._hora) + '</div>' + eq('home', el._eq.h, ' d') + (pi ? '<div class="pi">' + esc(pi) + '</div>' : ''); if (el._mcN === h) return; el._mcN = h; b.innerHTML = h; if (el.classList.contains('open') && root.medirHead) root.medirHead(el);
    } catch (e) { if (root.console) root.console.error('tarjeta', e); }
  }

  /* la jugada escrita como la lee el que cierra los picks de MLB (index.html → parsear); lo que él no conoce no se guarda */
  function mercadoTxt(j, a, h) { var l = +j.l, e = /[LH]$/.test(j.id) ? h : a; switch (j.id) { case 'L': return h + ' gana'; case 'V': return a + ' gana'; case 'M': return 'Over ' + l + ' carreras'; case 'N': return 'Under ' + l + ' carreras'; case 'ML': case 'MV': return l === 1.5 ? e + ' \u22121.5 (gana por 2+)' : null; case 'PL': case 'PV': return l === 1.5 ? e + ' +1.5 (pierde por 1 o gana)' : null; case 'GL': case 'GV': return 'Over ' + l + ' carreras de ' + e; case 'UL': case 'UV': return 'Under ' + l + ' carreras de ' + e; } return null; }

  /* ---------- montar ---------- */
  function montar(el) {
    var P = root.OVAPartido, D = root.document, d = el && el._d, k = el && el._calc, body = el && el.querySelector('.body'); if (!P || !P.activo() || !d || !k || !body) return false;
    var tabs = body.querySelector('.tabs'), ver = body.querySelector('.tab[data-t="v"]'); if (!tabs || !ver || tabs.getAttribute('data-pv')) return false;
    if (!D.getElementById('pmCss')) { var st = D.createElement('style'); st.id = 'pmCss'; st.textContent = CSS; D.head.appendChild(st); }
    var H = d.h.team, A = d.a.team, XT = root.OVAMlbExtra, mk = root.OVAMercado && root.OVAMercado.de ? root.OVAMercado.de(el) : null, pH = mk ? mk.pH : +k.pH / 100, ts = el._ts || 0, g = el._g || {}, est = g.status && g.status.abstractGameState, tab = function (t) { return body.querySelector('.tab[data-t="' + t + '"]'); };
    var c = { dep: 'mlb', empate: false, izq: 'V', local: H.teamName || H.name, visita: A.teamName || A.name, idL: String(H.id), idV: String(A.id), ts: ts, liga: 'MLB', filtros: [['todas', 'Todas'], ['gan', 'Ganador'], ['han', 'Hándicap'], ['tot', 'Total'], ['jug', 'Jugadores']],
      x: { dep: 'mlb', slug: '', id: '', local: H.name, visita: A.name, ts: ts }, u: [pH, 0, 1 - pH], fi: pH >= 0.5 ? 0 : 2, mod: [+k.pH / 100, 0, +k.pA / 100], _d: d };
    c.guardar = typeof root.regAdd === 'function' ? function (j) { var m = mercadoTxt(j, A.abbreviation, H.abbreviation); if (!m) return false; root.regAdd({ f: g.officialDate || '', juego: A.abbreviation + ' @ ' + H.abbreviation, m: m, p: Math.round(j.p * 1000) / 10, am: String(Math.round(j.c)), plat: 'kalshi', pk: d.gamePk, org: 'modelo', cierre: null, res: null }); return true; } : null;
    c.fav = c.fi === 0 ? c.local : c.visita; if (mk) { c.f = [mk.pH, 0, mk.pA]; c.fuente = mk.src === 'pred' ? (mk.vivo ? 'Polymarket en vivo' : 'Polymarket') : mk.src || 'Pinnacle'; }
    if (est === 'Final' && g.teams && g.teams.home.score != null) { c.fin = [g.teams.home.score, g.teams.away.score]; c.ts = 0; }
    var hoy = ts || Date.now(); c.juegos = (XT && XT.juegos ? XT.juegos() || [] : []).filter(function (q) { return q.ts < hoy - 36e5; });
    c.temp = function (t) { return new Date(t).getUTCFullYear(); }; c.barras = function () { try { return P.barrasUS(c, c.juegos, function (t) { return new Date(t || hoy).getUTCFullYear(); }, 'carreras'); } catch (e) { return ''; } };
    c.leer = leer; c.extraCab = ap(d.pa) + ' contra ' + ap(d.ph); c.fin && (c.tsReal = ts);
    ver.classList.remove('on'); [].forEach.call(body.querySelectorAll('.tab'), function (t) { t.classList.remove('on'); });
    var S = function (w, t, nodo) { if (!nodo) return; var s = D.createElement('section'); s.className = 'pvSec'; s.innerHTML = '<div class="pvEt"><span>' + t + '</span></div>'; while (nodo.firstChild) s.appendChild(nodo.firstChild); w.appendChild(s); return s; };
    P.montarGen({ body: body, tabs: tabs, ver: ver, c: c,
      paso: XT && XT.paso ? function (box) { var pon = function (h) { box.innerHTML = h; if (root.OVAPaso) root.OVAPaso.enlazar(box); }; pon(XT.paso(el, pon)); } : null,
      jug: XT && XT.jugadores ? function (box) { var v = tab('j'); if (v) v.parentNode.removeChild(v); box.className = 'tab on'; box.setAttribute('data-t', 'j'); XT.jugadores(el, box); } : null,   /* con esa clase toma los estilos que ya tenía la pestaña Jugadores */
      numMover: function (w) { S(w, 'Los números de tu fórmula', tab('n')); S(w, 'Parque y clima', tab('x')); S(w, 'Tu calculadora de cuotas', tab('c')); },
      eqArmar: function (w, ctxV4) { var L = leer(c, null); if (L) { var q = D.createElement('div'); q.setAttribute('data-pv-nums', ''); q.innerHTML = abridores(L.x); w.appendChild(q); }
        if (ctxV4 && ctxV4.length) { var s = D.createElement('section'); s.className = 'pvSec'; s.innerHTML = '<div class="pvEt"><span>Cómo vienen jugando</span><small>no mueve el %</small></div>'; ctxV4.forEach(function (n) { s.appendChild(n); }); w.appendChild(s); }
        var dt = D.createElement('details'), sm = D.createElement('summary'), f = tab('f'); dt.className = 'pvSec pvPl'; sm.className = 'pvEt'; sm.innerHTML = '<span>Bullpen, manos y alineación</span>'; dt.appendChild(sm); if (f) { while (f.firstChild) dt.appendChild(f.firstChild); w.appendChild(dt); } } });
    return true;
  }
  /* lo llama pinnacle.js cada vez que rehace el Veredicto. Si llegaron datos nuevos (precio, marcadores), se vuelve a pintar entero y se queda en la pestaña que tenías */
  function tras(el, sig) {
    try {
      var P = root.OVAPartido, b = el.querySelector('.body .tabs'); if (!P || !P.activo() || !b) return;
      if (b.getAttribute('data-pv')) { if (el._pvSig === sig) return; var on = b.querySelector('.tb.on'); el._pvK = on ? on.getAttribute('data-pv-t') : null; el._pvSig = null; root.pintar(el); return; }
      if (montar(el)) { el._pvSig = sig; if (el._pvK && el._pvK !== 'dec') { var t = el.querySelector('.body .tabs'); if (t && t._pvMostrar) t._pvMostrar(el._pvK); } el._pvK = null; }
    } catch (e) { if (root.console) root.console.error('partidomlb.js', e); }
  }
  var API = { montar: montar, tras: tras, leer: leer, lado: lado, hechos: hechos, titular: titular, tarjeta: tarjeta, vaPor: vaPor, centro: centro, PEL: PEL, debidas: debidas, deMlb: deMlb, peligroDe: peligroDe, dicePeligro: dicePeligro, delPeligro: delPeligro, entradas: entradas, ap: ap, mercadoTxt: mercadoTxt };
  root.OVAPartidoMlb = API; if (root.document && root.document.querySelectorAll) [].forEach.call(root.document.querySelectorAll('.game'), function (e) { if (e._g) tarjeta(e, e._g); }); if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
