/* OVA · EL LECTOR (24-dic-2026). Pedido por Osvaldo: que OVA lea el partido como se lo leyó Claude por el chat (Villa–Leeds), a cualquier hora y sin IA.
   Solo fútbol. Junta lo que la app ya sabe (los partidos de la temporada, el precio, el modelo) con lo que da ESPN de cada equipo
   (alineaciones de los últimos 5, tarjetas, goles de cada jugador), busca lo que se sale de lo normal y lo dice en frases.

   NO CAMBIA NINGÚN % NI LA REGLA QUE ESCOGE LA JUGADA (calculadora.js → decide). Lo que encuentra EXPLICA; está medido que las razones no suben el acierto
   (docs/MEDICION-RAZONAMIENTO-2026-12.md, docs/MEDICION-NUMEROS-2026-12.md).

   Cuando OVA no escoge ninguna, enseña «la que más sale» costando 75¢ o menos (decisión de Osvaldo, 23-dic-2026), dicha como lo que es: OVA no la escoge.

   Un hecho = {k: tema, q: quién lo hace ('l' local, 'v' visita, '' los dos), a: a quién ayuda ('l', 'v', 'x' empate, '+' goles, '-' pocos goles), f: fuerza 0-3, v: la frase sin el sujeto}.
   Las funciones puras se prueban en node (pruebas.js). La pinta partido.js. */
(function (root) {
  'use strict';
  var TOPE = 75, DIA = 864e5;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function mas1(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }
  function pc(x) { return Math.round(100 * x); }
  function y2(l) { return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1]; }
  function sum(l, k) { return l.reduce(function (s, x) { return s + x[k]; }, 0); }
  function n1(x) { return (Math.round(x * 10) / 10).toFixed(1); }
  function goles(n) { return n + (n === 1 ? ' gol' : ' goles'); }
  function plural(n, a, b) { return n + ' ' + (n === 1 ? a : b); }

  /* ---------- los números de un equipo. l = sus partidos ya jugados [{casa, gf, gc, ts}], del más nuevo al más viejo; casa = si hoy juega en casa ---------- */
  function resumen(l) {
    var o = { n: l.length, g: 0, e: 0, p: 0, gf: sum(l, 'gf'), gc: sum(l, 'gc'), cero: 0, seco: 0 };
    l.forEach(function (m) { if (m.gf > m.gc) o.g++; else if (m.gf === m.gc) o.e++; else o.p++; if (!m.gc) o.cero++; if (!m.gf) o.seco++; });
    return o;
  }
  function equipo(l, casa) {
    var a = l.filter(function (m) { return m.casa === casa; }), b = l.filter(function (m) { return m.casa !== casa; }), o = { todo: resumen(l), aqui: resumen(a), alla: resumen(b), la: a, l: l, inv: 0, gan: 0, sin: 0, per: 0 };
    var cuenta = function (f) { var n = 0; while (n < l.length && f(l[n])) n++; return n; };
    o.inv = cuenta(function (m) { return m.gf >= m.gc; }); o.gan = cuenta(function (m) { return m.gf > m.gc; }); o.sin = cuenta(function (m) { return m.gf <= m.gc; }); o.per = cuenta(function (m) { return m.gf < m.gc; });
    return o;
  }

  /* ---------- EL PELIGRO (xG, 24-dic-2026) ----------
     Lo que valían las ocasiones de cada partido, de la rama «peligro» (scripts/peligro.js → xg.json). l = lista() del equipo, P = xg.json → p. Los goles se cuentan en los MISMOS partidos que tienen el dato.
     → {n, x: crea, xc: le crean, gf, gc, b: ocasiones claras, bc: las que permite, aqui: {n, x, xc}} por partido, o null con menos de 5.
     Medido (docs/MEDICION-PELIGRO-2026-12.md): el que mete 0.4 menos de lo que crea mete más después (0.98 → 1.33) y al revés baja (2.40 → 1.99). El % del ganador no mejora: aquí solo explica. */
  var HUECO = 0.4;
  function peligroDe(l, casa, P) {
    var o = { n: 0, x: 0, xc: 0, gf: 0, gc: 0, b: 0, bc: 0, aqui: { n: 0, x: 0, xc: 0 } }, nb = 0; if (!P) return null;
    l.forEach(function (m) { var r = P[String(m.id)]; if (!r || r[6] == null || r[7] == null) return; var i = m.casa ? 6 : 7, k = m.casa ? 7 : 6; o.n++; o.x += r[i]; o.xc += r[k]; o.gf += m.gf; o.gc += m.gc;
      if (r[8] != null && r[9] != null) { nb++; o.b += r[i + 2]; o.bc += r[k + 2]; } if (m.casa === casa) { o.aqui.n++; o.aqui.x += r[i]; o.aqui.xc += r[k]; } });
    if (o.n < 5 || o.n < 0.7 * l.length) return null; ['x', 'xc', 'gf', 'gc'].forEach(function (k) { o[k] /= o.n; }); if (nb) { o.b /= nb; o.bc /= nb; } else o.b = o.bc = null;
    if (o.aqui.n >= 3) { o.aqui.x /= o.aqui.n; o.aqui.xc /= o.aqui.n; } else o.aqui = null; return o;
  }

  /* ---------- quién no puede jugar por tarjetas ----------
     ult = la gente de su último partido DE ESTA LIGA [{id, n, am, ro}] (ro = roja en ese partido, am = amarilla); tot = amarillas de la temporada por id; n = partidos de liga jugados por el equipo.
     Roja en el último = fuera. Amarillas: solo si vio una en el último y con ella llegó justo al número que suspende en esa liga. */
  var AMAR = {
    'eng.1': function (t, n) { return t === 5 && n <= 19 || t === 10 && n <= 32; },
    'esp.1': function (t) { return t > 0 && t % 5 === 0; },
    'ger.1': function (t) { return t > 0 && t % 5 === 0; },
    'ita.1': function (t) { return t === 5; },
    'uefa.champions': function (t) { return t === 3 || t === 5 || t === 7; }, 'uefa.europa': function (t) { return t === 3 || t === 5 || t === 7; }, 'uefa.europa.conf': function (t) { return t === 3 || t === 5 || t === 7; }
  };
  function suspendidos(ult, tot, slug, n) {
    var f = AMAR[slug];
    return (ult || []).map(function (p) { return p.ro ? { id: p.id, n: p.n, po: !!p.po, por: 'roja' } : p.am && f && f((tot || {})[p.id] || 0, n) ? { id: p.id, n: p.n, po: !!p.po, por: (tot || {})[p.id] + ' amarillas' } : null; }).filter(Boolean);
  }

  /* ---------- LO QUE SE SALE DE LO NORMAL ----------
     x = {l, v: {c: nombre, d: equipo(), ex: extra de ESPN o null}, u: [L, E, V], ts}
     extra = {ult: últimos partidos de todo [{gf, gc, ts}], sus: suspendidos(), fal: titulares que faltan [{n, tit, de, g, q}], tiro: {g, t} goles y tiros a puerta de los últimos 5, gol: {id: goles de liga}, h2h: [g, e, p] } */
  function hechos(x) {
    var o = [], pon = function (k, q, a, f, v, c) { o.push({ k: k, q: q, a: a, f: f, v: v, c: c || v }); };   /* c = la misma frase, corta, para el titular */
    ['l', 'v'].forEach(function (yo) {
      var T = x[yo], el = yo === 'l' ? 'v' : 'l', d = T.d, q = d.aqui, z = d.alla, casa = yo === 'l', donde = casa ? 'en casa' : 'fuera', E = T.ex || {};
      /* la racha: una sola, la que más dice */
      if (d.gan >= 3) pon('racha', yo, yo, Math.min(3, 1 + d.gan / 3), 'ganó sus últimos ' + d.gan + ' de liga');
      else if (d.inv >= 6) pon('racha', yo, yo, Math.min(3, d.inv / 4), 'no pierde hace ' + d.inv + ' partidos de liga');
      else if (d.per >= 3) pon('racha', yo, el, Math.min(3, 1 + d.per / 3), 'perdió sus últimos ' + d.per + ' de liga');
      else if (d.sin >= 5) pon('racha', yo, el, Math.min(3, d.sin / 3), 'lleva ' + d.sin + ' de liga sin ganar');
      if (q.n >= 5) {
        var pp = (3 * q.g + q.e) / q.n;
        if (!q.p && q.n >= 6) pon('campo', yo, yo, 1.7 + (q.n - 6) * 0.1, 'no ha perdido ' + donde + ': ganó ' + q.g + ' y empató ' + q.e);
        else if (pp >= 2.1) pon('campo', yo, yo, 1.2 + (pp - 2.1) * 2, 'es fuerte ' + donde + ': ganó ' + q.g + ' de ' + q.n);
        else if (pp <= 0.9) pon('campo', yo, el, 1.2 + (0.9 - pp) * 2, (casa ? 'sufre en su casa' : 'sufre fuera') + ': ' + (q.g ? 'ganó ' + q.g + ' de ' + q.n : 'no ganó ninguno de ' + q.n));
        if (q.n >= 6 && q.gc / q.n >= 1.85) pon('huecos', yo, el, 1.1 + (q.gc / q.n - 1.85) * 2, 'recibe ' + n1(q.gc / q.n) + ' goles por partido ' + donde);
        if (q.n >= 6 && q.e / q.n >= 0.4) pon('empate', yo, 'x', 1 + (q.e / q.n - 0.4) * 5, 'empata mucho ' + donde + ' (' + q.e + ' de ' + q.n + ')');
        if (q.n >= 6 && q.seco / q.n >= 0.4) pon('seco', yo, el, 1 + (q.seco / q.n - 0.4) * 4, 'se quedó sin meter en ' + q.seco + ' de ' + q.n + ' ' + donde);
        if (z.n >= 5) {   /* el gol cambia de sitio: solo si la diferencia es grande */
          var ma = q.gf / q.n, mz = z.gf / z.n;
          if (mz - ma >= 0.7 && ma <= 0.65 * mz) pon('gol', yo, el, 1 + (mz - ma), 'mete mucho menos ' + donde + ': ' + goles(q.gf) + ' en ' + q.n + ', contra ' + z.gf + ' en ' + z.n + (casa ? ' fuera' : ' en casa'));
          else if (ma - mz >= 0.7 && mz <= 0.65 * ma) pon('gol', yo, yo, 1 + (ma - mz) * 0.8, 'mete mucho más ' + donde + ': ' + goles(q.gf) + ' en ' + q.n + ', contra ' + z.gf + ' en ' + z.n + (casa ? ' fuera' : ' en casa'));
        }
      }
      var t = d.todo;
      if (t.n >= 8) {
        if (t.cero / t.n >= 0.4) pon('cero', yo, yo, 1 + (t.cero / t.n - 0.4) * 5, 'dejó al rival en cero en ' + t.cero + ' de ' + t.n);
        else if (t.gc / t.n >= 1.8) pon('cero', yo, el, 1 + (t.gc / t.n - 1.8) * 2, 'recibe ' + n1(t.gc / t.n) + ' goles por partido');
        if (t.gf / t.n >= 2) pon('ataque', yo, yo, 1 + (t.gf / t.n - 2) * 2, 'mete ' + n1(t.gf / t.n) + ' por partido');
        else if (t.gf / t.n <= 0.8) pon('ataque', yo, el, 1 + (0.8 - t.gf / t.n) * 3, 'casi no mete: ' + goles(t.gf) + ' en ' + t.n);
      }
      /* una goleada que infla lo reciente */
      var u = E.ult || [], gu = sum(u, 'gf'), mx = u.reduce(function (m, y) { return y.gf > m.gf ? y : m; }, { gf: 0, gc: 0 });
      if (u.length >= 4 && (mx.gf >= 6 || mx.gf >= 4 && mx.gf / gu >= 0.5) && mx.gf / gu >= 0.4) pon('infla', yo, el, 0.9, 'tiene los goles inflados: ' + mx.gf + ' de sus últimos ' + gu + ' fueron en un solo juego');
      /* el peligro contra los goles: el que falla mucho suele mejorar y al que le sale todo suele bajar */
      var pe = T.pe, da = pe ? pe.gf - pe.x : 0, dd = pe ? pe.gc - pe.xc : 0, mide = pe && pe.n >= 8, fz = function (z) { return Math.min(2, 1 + (Math.abs(z) - HUECO) * 1.5); };
      if (mide && da <= -HUECO) pon('crea', yo, yo, fz(da), 'crea más de lo que mete: sus ocasiones valían ' + n1(pe.x) + ' goles por partido y metió ' + n1(pe.gf), 'crea más peligro del que dicen sus goles');
      else if (mide && da >= HUECO) pon('crea', yo, el, fz(da), 'mete más de lo que crea: ' + n1(pe.gf) + ' por partido con ocasiones de ' + n1(pe.x) + ', y eso suele bajar', 'está metiendo más de lo que crea');
      if (mide && dd <= -HUECO) pon('deja', yo, el, fz(dd), 'defiende peor de lo que parece: le crean ' + n1(pe.xc) + ' por partido y solo le meten ' + n1(pe.gc), 'defiende peor de lo que dicen sus goles');
      else if (mide && dd >= HUECO) pon('deja', yo, yo, fz(dd), 'defiende mejor de lo que parece: le meten ' + n1(pe.gc) + ' por partido, pero le crean ' + n1(pe.xc), 'defiende mejor de lo que dicen sus goles');
      /* mete más de lo que tira: eso no suele durar (si ya lo dijo el peligro, no se repite) */
      if (!(mide && da >= HUECO) && E.tiro && E.tiro.g >= 8 && E.tiro.t > 0 && E.tiro.g / E.tiro.t >= 0.5) pon('punteria', yo, el, 0.8 + (E.tiro.g / E.tiro.t - 0.5) * 3, 'viene con mucha puntería: ' + E.tiro.g + ' goles con ' + E.tiro.t + ' tiros a puerta, y eso suele bajar');
      /* bajas: suspendidos y titulares fijos que faltan */
      var G = E.gol || {}, nom = function (p) { var g = G[p.id] || 0; return p.n + (g >= 3 ? ' (' + g + ' goles)' : ''); }, peso = function (p) { return (G[p.id] || 0) / Math.max(8, t.gf); };
      var quien = function (p) { return (p.po ? 'su portero ' : '') + nom(p); }, port = function (p) { return p.po ? 0.6 : 0; };
      (E.sus || []).forEach(function (p) { pon('sus', yo, el, 1.1 + 4 * peso(p) + port(p), 'no tiene a ' + quien(p) + ', suspendido'); });
      (E.fal || []).filter(function (p) { return !(E.sus || []).some(function (s) { return s.id === p.id; }); }).slice(0, 3).forEach(function (p) {   /* si solo faltó al último es una duda: pesa menos */
        var f = 0.7 + 4 * peso(p) + port(p) + 0.1 * (p.tit || 0); if (p.q === 'banca') pon('falta', yo, el, f * 0.8, 'deja en la banca a ' + quien(p)); else if (p.q === 'ultimo') pon('falta', yo, el, f * 0.65, 'puede no tener a ' + quien(p) + ': faltó al último', 'puede no tener a ' + quien(p)); else pon('falta', yo, el, f, 'no tiene a ' + quien(p)); });
    });
    /* el descanso, contando todas las competencias */
    var ul = x.l.ex && x.l.ex.ult && x.l.ex.ult[0], uv = x.v.ex && x.v.ex.ult && x.v.ex.ult[0];
    if (ul && uv && x.ts) { var da = (x.ts - ul.ts) / DIA, db = (x.ts - uv.ts) / DIA, df = Math.floor(Math.abs(da - db) + 0.25), me = da > db ? 'l' : 'v';
      if (da > 0 && db > 0 && df >= 2 && Math.min(da, db) < 5.5) pon('descanso', me, me, 0.8 + 0.15 * Math.min(4, df), 'descansó ' + df + ' días más'); }
    /* entre ellos */
    var h = x.h2h; if (h && h.n >= 4) { if (!h.v && h.l) pon('entre', 'v', 'l', 0.9, 'no le ganó en los últimos ' + h.n + ' entre ellos'); else if (!h.l && h.v) pon('entre', 'l', 'v', 0.9, 'no le ganó en los últimos ' + h.n + ' entre ellos'); }
    return o.sort(function (a, b) { return b.f - a.f; });
  }
  function dicho(h, x) { return (h.q ? x[h.q].c + ' ' : '') + h.v; }

  /* ---------- cómo se dice: cada hecho tiene su frase para ABRIR y su frase para ir después de «pero».
     h.a === h.q → le conviene al que lo hace. Dos o tres maneras de decir lo mismo; se escoge por el partido, así no cambia al repintar ---------- */
  function suerte(x) { var t = x.l.c + '|' + x.v.c, n = 7; for (var i = 0; i < t.length; i++) n = (n * 31 + t.charCodeAt(i)) % 9973; return n; }
  function elige(l, n, sal) { var h = (n + 1) * 2654435761 + (sal || 0) * 40503; h = Math.abs(Math.floor(h / 65536)) ; return l[h % l.length]; }
  function abre(h, x, n) {
    var T = x[h.q].c, d = x[h.q].d, bien = h.a === h.q, casa = h.q === 'l', en = casa ? 'en casa' : 'fuera', q = d.aqui, z = d.alla;
    switch (h.k) {
      case 'racha': return d.gan >= 3 ? elige([T + ' viene encendido, con ' + d.gan + ' victorias seguidas', T + ' llega en su mejor momento: ganó los últimos ' + d.gan], n, 6) : d.inv >= 6 ? elige([T + ' llega con confianza, ' + d.inv + ' partidos sin perder', T + ' se ha vuelto difícil de tumbar: lleva ' + d.inv + ' sin perder'], n, 7) : d.per >= 3 ? elige([T + ' viene cayendo, con ' + d.per + ' derrotas seguidas', T + ' llega golpeado: perdió los últimos ' + d.per], n) : elige([T + ' no arranca, lleva ' + d.sin + ' partidos sin ganar', T + ' llega con dudas, ' + d.sin + ' partidos sin ganar'], n);
      case 'campo': return bien ? (!q.p ? (casa ? 'En su casa nadie le ha ganado a ' + T : T + ' no ha perdido fuera') : T + (casa ? ' se hace fuerte en su casa' : ' viaja bien')) : elige([T + (casa ? ' sufre en su propia casa' : ' lo pasa mal fuera') + (q.g ? ', ganó ' + q.g + ' de ' + q.n : ', donde no ha ganado'), 'A ' + T + ' le cuesta ' + (casa ? 'hasta en su casa' : 'mucho viajar') + (q.g ? ' (ganó ' + q.g + ' de ' + q.n + ')' : ' (no ha ganado)')], n);
      case 'gol': return bien ? T + ' ' + en + ' es otro: mete ' + n1(q.gf / q.n) + ' por partido, contra ' + n1(z.gf / z.n) + (casa ? ' fuera' : ' en su casa') : T + ' pierde el gol cuando juega ' + en;
      case 'huecos': return elige(['A ' + T + ' le meten mucho ' + en + ', ' + n1(q.gc / q.n) + ' por partido', T + ' deja muchos huecos ' + en + ', donde recibe ' + n1(q.gc / q.n) + ' por partido'], n, 3);
      case 'cero': return bien ? 'A ' + T + ' casi no le meten' : 'A ' + T + ' le meten demasiado, ' + n1(d.todo.gc / d.todo.n) + ' por partido';
      case 'ataque': return bien ? T + ' mete mucho, ' + n1(d.todo.gf / d.todo.n) + ' por partido' : T + ' casi no mete goles';
      case 'seco': return T + ' se queda sin meter en la mitad de sus partidos ' + en;
      case 'crea': return bien ? elige([T + ' crea más peligro del que dicen sus goles', T + ' está fallando mucho: crea para ' + n1(x[h.q].pe.x) + ' por partido y mete ' + n1(x[h.q].pe.gf)], n, 8) : T + ' está metiendo más de lo que crea, y eso suele bajar';
      case 'deja': return bien ? T + ' defiende mejor de lo que dicen sus goles en contra' : 'A ' + T + ' le crean más de lo que le meten';
      case 'sus': case 'falta': return T + ' ' + h.c;
    }
    return T + ' ' + h.c;
  }
  function pero(h, x, mismo, n, fav) {   /* mismo = habla del equipo de la primera parte: no se repite el nombre */
    var T = x[h.q].c, d = x[h.q].d, bien = h.a === h.q, casa = h.q === 'l', en = casa ? 'en casa' : 'fuera', q = d.aqui, S = mismo ? '' : T + ' ';
    switch (h.k) {
      case 'racha': return d.gan >= 3 ? S + 'viene de ganar ' + d.gan + ' seguidos' : d.inv >= 6 ? S + 'lleva ' + d.inv + ' sin perder' : d.per >= 3 ? S + 'viene de perder ' + d.per + ' seguidos' : S + 'lleva ' + d.sin + ' sin ganar';
      case 'campo': return bien ? (!q.p ? (casa ? 'en su casa nadie le ha ganado' + (mismo ? '' : ' a ' + T) : S + 'no ha perdido fuera') : S + (casa ? 'se hace fuerte en su casa' : 'viaja bien')) : S + (casa ? 'sufre en su casa' : 'lo pasa mal fuera');
      case 'empate': return mismo ? en + ' empata mucho (' + q.e + ' de ' + q.n + ')' : T + ' empata mucho ' + en + ' (' + q.e + ' de ' + q.n + ')';
      case 'gol': return bien ? S + 'mete mucho más ' + en : mismo ? en + ' pierde el gol' : T + ' pierde el gol ' + en;
      case 'huecos': return (mismo ? '' : 'a ' + T + ' ') + en + ' le meten mucho';
      case 'cero': return bien ? 'a ' + T + ' casi no le meten' : mismo ? 'le meten demasiado' : 'a ' + T + ' le meten demasiado';
      case 'ataque': return bien ? S + 'mete mucho' : S + 'casi no mete';
      case 'crea': return S + (bien ? 'crea más de lo que mete' : 'mete más de lo que crea, y eso suele bajar');
      case 'deja': return bien ? S + 'defiende mejor de lo que parece' : (mismo ? '' : 'a ' + T + ' ') + 'le crean más de lo que le meten';
      case 'seco': return S + 'se queda sin meter en la mitad ' + (casa ? 'de sus partidos en casa' : 'de sus viajes');
    }
    return S + h.c;
  }
  /* ---------- la frase de arriba: lo mejor del favorito y lo que lo puede tumbar ---------- */
  function titular(x, hs) {
    var u = x.u, fav = u[0] >= u[2] ? 'l' : 'v', otro = fav === 'l' ? 'v' : 'l', pf = fav === 'l' ? u[0] : u[2], F = x[fav], O = x[otro], n = suerte(x), t;
    var chicos = { infla: 1, punteria: 1, entre: 1, descanso: 1 }, buenos = hs.filter(function (h) { return h.f >= 1 && !chicos[h.k]; }), pro = buenos.filter(function (h) { return h.a === fav; })[0],
      cs = buenos.filter(function (h) { return h.a === otro || (h.a === 'x' && pf < 0.6); }), con = cs[0];   /* lo flojo no va en el titular: sale en la lectura completa */
    /* dos cosas del mismo sitio se dicen juntas: «en casa le cuesta: mete menos y empata mucho» */
    var tiene = function (k) { return cs.some(function (h) { return h.k === k && h.q === fav; }); }, en = fav === 'l' ? 'en casa' : 'fuera', dos = [tiene('gol') || tiene('seco') ? 'mete poco' : '', tiene('empate') ? 'empata mucho' : '', tiene('campo') ? 'casi no gana' : ''].filter(Boolean);
    var c2 = !con ? '' : dos.length > 1 && con.q === fav && /gol|seco|empate|campo/.test(con.k) ? (pro && pro.q === fav ? '' : F.c + ' ') + en + ' le cuesta, porque ' + y2(dos) : pero(con, x, pro ? pro.q === con.q : false, n, fav);
    if (pro && con && pro.k === con.k && pro.q !== con.q && /^(seco|gol|huecos)$/.test(pro.k) && pro.a !== pro.q && con.a !== con.q) t = abre(pro, x, n) + ', pero a ' + x[con.q].c + ' le pasa lo mismo ' + (con.q === 'l' ? 'en casa' : 'fuera');
    else if (pro && con) { t = abre(pro, x, n); t = /: /.test(t) ? t + '. Pero ' + c2 : t + ', pero ' + c2; }
    else if (pro) t = abre(pro, x, n) + (pf >= 0.55 ? ', y no le veo nada fuerte en contra' : (pro.q === otro ? '. Eso le abre la puerta a ' + F.c + ', aunque el partido sigue abierto' : '. A ' + O.c + ' no le veo nada especial, pero el partido sigue abierto'));
    else if (con) t = elige([F.c + ' es el favorito, pero ' + (con.q === fav ? pero(con, x, true, n) : c2), 'El precio va con ' + F.c + ', pero ' + c2], n);
    else t = pf < 0.45 ? 'Ninguno llega con ventaja: los dos vienen normales y esto lo decide un detalle' : F.c + ' es mejor en el papel, pero no encuentro nada que lo separe de verdad';
    return { t: mas1(t) + '.', pro: pro || null, con: con || null, fav: fav, pf: pf, nivel: pf < 0.45 ? 'Parejo' : pf < 0.55 ? 'Favorito leve' : pf < 0.7 ? 'Favorito' : 'Favorito claro' };
  }

  /* una línea para Decidir: lo que los goles esconden, si es grande y el titular no lo dijo ya. '' = nada que decir */
  function delPeligro(x, hs, T) {
    var h = hs.filter(function (q) { return (q.k === 'crea' || q.k === 'deja') && q !== T.pro && q !== T.con; })[0]; if (!h) return ''; var z = x[h.q].pe, c = x[h.q].c, bien = h.a === h.q;
    return h.k === 'crea' ? c + (bien ? ' crea para ' + n1(z.x) + ' y mete ' + n1(z.gf) + ': perdona mucho.' : ' mete ' + n1(z.gf) + ' creando para ' + n1(z.x) + ': suele bajar.') : c + (bien ? ' tiene mala suerte atrás: ' : ' tiene suerte atrás: ') + 'le crean ' + n1(z.xc) + ' y le meten ' + n1(z.gc) + '.';
  }

  /* ---------- la jugada que se enseña ----------
     La que escoge OVA; si no escoge ninguna, la que más sale costando 75¢ o menos en Kalshi. «Menos de 2.5» y «ambos anotan: no» quedan fuera: medido, no cumplen su % */
  /* la misma cuenta que calculadora.js → masSale (la usa el robot para llevarle su récord aparte); hay prueba que las compara */
  function masSale(js) { return js.filter(function (j) { return j.kal && j.c > 0 && j.c <= TOPE && j.p >= 0.55 && j.a !== '-2.5' && j.id !== 'nbt'; }).sort(function (a, b) { return b.p - a.p || a.c - b.c; })[0] || null; }
  /* BUEN PICK, PERO CARO (28-dic-2026, Osvaldo: «rechazar ese pick por el precio no es correcto… engañas al no decir que ese equipo puede ganar»): los datos la apoyan igual que a una de OVA
     (2 razones o más, y más que en contra) y el precio es justo (hasta 3¢ sobre su %), pero pasa del tope de 75¢. No es de OVA: no lleva ★, no entra al récord y la regla no cambia.
     Medido con los seis deportes: las de 75-80% salieron 77.6% (4,094), las de 80-85% 82.5% (2,878) y las de 85% o más 91.0% (2,578). Tope 90¢: más arriba casi no deja nada */
  function soloPrecio(j) { return !!j && j.c > 75 && j.c <= 90 && j.c - 100 * j.p <= 3.05 && j.a !== '-2.5' && (j.f || []).length >= 2 && (j.k || []).length < (j.f || []).length; }
  function cara(d) { var g = function (j) { return j.id === 'L' || j.id === 'V' ? 1 : 0; }; return ((d.d && d.d.otras) || []).filter(soloPrecio).sort(function (a, b) { return g(b) - g(a) || b.f.length - b.k.length - a.f.length + a.k.length || a.c - b.c; })[0] || null; }
  /* la buena pero cara de un juego donde OVA no escoge ninguna, desde lo que da decide(); lo usan el agente 2 y el récord, para que miren la misma que sale en Decidir */
  function caraDe(r) { return !r || r.va ? null : r.casi ? (soloPrecio(r.casi) ? r.casi : null) : cara({ d: r }); }
  function jugada(d) {
    if (!d || !d.js) return null; var q = cara(d); if (d.j) return { j: d.j, ova: true, est: d.est, caro: d.est === 'casi' && soloPrecio(d.j), cara: q };
    if (q) return { j: q, ova: false, est: 'no', caro: true };
    var C = root.OVACalculadora, j = (C && C.masSale ? C.masSale : masSale)(d.js); return j ? { j: j, ova: false, est: 'no' } : null;
  }
  /* cuántas veces pasó esa jugada en los partidos del local en casa y de la visita fuera. cal = OVAPartido.calificar */
  function pasoEn(j, x, cal) {
    var c = function (l, loc) { var n = 0, s = 0; l.forEach(function (m) { var r = cal(j.id, j.l, loc ? m.gf : m.gc, loc ? m.gc : m.gf); if (r === 'ganado' || r === 'perdido') { n++; if (r === 'ganado') s++; } }); return [s, n]; };
    var a = c(x.l.d.la, true), b = c(x.v.d.la, false); return a[1] >= 4 && b[1] >= 4 ? { l: a, v: b, si: a[0] + b[0], n: a[1] + b[1] } : null;
  }
  var LADOJ = { L: 'l', LX: 'l', Ldnb: 'l', Lg1: 'l', Lg2: 'l', V: 'v', XV: 'v', Vdnb: 'v', Vg1: 'v', Vg2: 'v' };
  /* lo más fuerte a favor y en contra de ESA jugada: [frase, frase] (o null) */
  function paraJugada(j, x, hs, cal) {
    var s = LADOJ[j.id], el = s === 'l' ? 'v' : 'l', p = pasoEn(j, x, cal), fa = [], co = [], A = function (l, f, t) { l.push({ f: f, t: t }); };
    if (p) { var r = p.si / p.n, q = function (z, n, d) { return z[0] ? 'en ' + z[0] + ' de ' + z[1] + ' de ' + n + ' ' + d : 'en ninguno de los ' + z[1] + ' de ' + n + ' ' + d; }, A1 = q(p.l, x.l.c, 'en casa'), B1 = q(p.v, x.v.c, 'fuera'), t = !p.l[0] ? 'no pasó ' + A1 + (p.v[0] ? ', y sí ' + B1 : ' ni ' + B1) : !p.v[0] ? 'no pasó ' + B1 + ', y sí ' + A1 : 'pasó ' + A1 + ' y ' + B1; if (r >= j.p - 0.04) A(fa, 1.2 + (r - j.p) * 4, t); else if (r <= j.p - 0.1) A(co, 1.2 + (j.p - r) * 4, (p.l[0] && p.v[0] ? 'solo ' : '') + t); }
    var solo = /^[LV]g/.test(j.id);   /* «mete gol»: solo cuenta lo del gol */
    hs.forEach(function (h) {
      if (s) {
        if (solo && !/gol|seco|cero|ataque|sus|falta|infla|punteria|huecos|crea|deja/.test(h.k)) return;
        if (h.a === s) A(fa, h.f, dicho(h, x)); else if (h.a === el) A(co, h.f, dicho(h, x));
        else if (h.a === 'x' && !solo) A(j.id === 'LX' || j.id === 'XV' ? fa : co, h.f, dicho(h, x));
      } else {
        var mas = /^(o|bt|h)/.test(j.id), g = { ataque: 1, cero: 1, seco: 1, gol: 1, huecos: 1, crea: 1, deja: 1 }[h.k]; if (!g) return;
        /* más goles: ataca bien o recibe mucho; menos: no mete o deja en cero */
        var sube = h.k === 'ataque' || h.k === 'crea' ? h.a === h.q : h.k === 'cero' || h.k === 'deja' ? h.a !== h.q : h.k === 'gol' ? h.a === h.q : h.k === 'huecos'; A(sube === mas ? fa : co, h.f * 0.9, dicho(h, x));
      }
    });
    if (!s && x.goleadas && /^u/.test(j.id)) A(co, 1, x.goleadas);
    var top = function (l) { return l.sort(function (a, b) { return b.f - a.f; }).map(function (z) { return mas1(z.t) + '.'; }); };
    var cof = co.length ? Math.max.apply(null, co.map(function (z) { return z.f; })) : 0; return { fa: top(fa), co: top(co), cof: cof, paso: p };
  }

  /* ---------- el guion: cómo cambia el % según quién mete primero (reloj.js, medido con 725 partidos) ---------- */
  function guion(gL, gV, u) {
    var R = root.OVAReloj; if (!R || !R.calcular || !(gL > 0 && gV > 0)) return null;
    var c = function (gl, gv, mi) { var r = R.calcular({ l: gL, v: gV, gl: gl, gv: gv, mi: mi }); return [r.L, r.E, r.V]; };
    return [{ k: 'antes', p: u.slice() }, { k: 'l', p: c(1, 0, { m: 20 }), gl: 1, gv: 0, mi: { m: 20 } }, { k: 'v', p: c(0, 1, { m: 20 }), gl: 0, gv: 1, mi: { m: 20 } }, { k: 'cero', p: c(0, 0, { ht: 1 }), gl: 0, gv: 0, mi: { ht: 1 } }];
  }
  /* lo que le queda a una jugada en esa escena, con los goles que faltan por caer */
  function juntas(js, M, cal) { var s = 0; M.forEach(function (f, a) { f.forEach(function (p, b) { if (js.every(function (j) { return cal(j.id, j.l, a, b) === 'ganado'; })) s += p; }); }); return s; }
  function enEscena(j, e, gL, gV, cal) {
    var R = root.OVAReloj, P = root.OVAPartido; if (!R || !P || !P.marcadores || cal(j.id, j.l, 1, 0) === null || e.k === 'antes') return null;
    var r = R.calcular({ l: gL, v: gV, gl: e.gl, gv: e.gv, mi: e.mi }), f = r.faltan / (gL + gV), M = P.marcadores(gL * f, gV * f), s = 0, t = 0;
    if (/^(L|V|E|LX|XV)$/.test(j.id)) return { L: r.L, V: r.V, E: r.E, LX: r.L + r.E, XV: r.V + r.E }[j.id];
    M.forEach(function (q, a) { q.forEach(function (p, b) { t += p; if (cal(j.id, j.l, a + e.gl, b + e.gv) === 'ganado') s += p; }); }); return t ? s / t : null;
  }

  /* ---------- la lectura completa: como se la contarías a un amigo. Cada párrafo une dos o tres datos y saca algo ---------- */
  function texto(x, hs, T, jg, pj) {
    var o = [], pon = function (t, p) { if (p) o.push({ t: t, p: p.replace(/\s+/g, ' ').trim() }); }, n = suerte(x), kf = T.fav, ko = kf === 'l' ? 'v' : 'l', F = x[kf], O = x[ko], gF = kf === 'l' ? x.gL : x.gV, gO = kf === 'l' ? x.gV : x.gL;
    var de = function (k, q) { return hs.filter(function (h) { return h.k === k && h.q === q; })[0]; }, eF = kf === 'l' ? 'en casa' : 'fuera', eO = kf === 'l' ? 'fuera' : 'en casa', a = F.d.aqui, b = O.d.aqui, hay = a.n >= 5 && b.n >= 5, m = hay ? { fa: a.gf / a.n, fd: a.gc / a.n, oa: b.gf / b.n, od: b.gc / b.n } : null;
    /* 1 · quién manda y con qué */
    if (gF > 0 && gO > 0) {
      var df = gF - gO, tt = gF + gO, p1 = T.pf >= 0.55 ? elige([F.c + ' sale a mandar y ' + O.c + ' a aguantar.', 'Aquí ' + F.c + ' tiene que poner el partido y ' + O.c + ' esperar su momento.', 'La pelota debe ser de ' + F.c + '; ' + O.c + ' va a vivir de lo que le dejen.'], n, 1) : T.pf - (kf === 'l' ? x.u[2] : x.u[0]) >= 0.1 ? elige([F.c + ' debe llevar un poco más el partido' + (m && m.oa <= 1 ? '.' : ', pero ' + O.c + ' tiene con qué responder.'), 'Le doy un poco más a ' + F.c + ', sin que nadie mande claro.', 'Si tengo que escoger uno es ' + F.c + ', pero por poco.'], n, 1) : 'Este no tiene dueño: cualquiera de los dos puede llevárselo.';
      if (m) {
        p1 += ' ' + (m.fa >= 1.8 && m.od >= 1.5 ? 'Y tiene con qué: ' + eF + ' mete ' + n1(m.fa) + ' por partido y a ' + O.c + ' ' + eO + ' le meten ' + n1(m.od) + '.' : m.fa <= 1.4 && m.od <= 1.2 ? 'No espero que le pase por encima: ' + eF + ' mete ' + n1(m.fa) + ' y ' + O.c + ' solo recibe ' + n1(m.od) + ' ' + eO + '.' : m.od <= 1 ? 'El problema es entrarle a ' + O.c + ', que ' + eO + ' recibe ' + n1(m.od) + ' por partido.' : m.fa <= 1.2 ? 'Lo que le falta es gol: ' + eF + ' mete ' + n1(m.fa) + ' por partido.' : F.c + ' ' + eF + ' mete ' + n1(m.fa) + ' y ' + O.c + ' ' + eO + ' recibe ' + n1(m.od) + '.');
        p1 += ' ' + (m.oa <= 1 ? 'Del otro lado, ' + O.c + ' asusta poco: ' + eO + ' mete ' + n1(m.oa) + '.' : m.oa >= 1.6 && m.fd >= 1.3 ? 'Y ojo atrás, porque ' + O.c + ' ' + eO + ' mete ' + n1(m.oa) + ' y ' + F.c + ' recibe ' + n1(m.fd) + '.' : '');
      }
      p1 += ' ' + (tt >= 3 ? elige(['Lo veo abierto, de unos 3 goles.', 'Huele a partido con goles, unos 3.'], n, 2) : tt <= 2.35 ? elige(['Lo veo trancado, de 2 goles o menos.', 'Pinta cerrado: 2 goles o menos.'], n, 2) : elige(['Lo veo de 2 o 3 goles.', 'En goles lo espero normal, 2 o 3.', 'No lo veo loco ni trancado: 2 o 3 goles.'], n, 2)); pon('Cómo lo veo', p1);
    }
    /* 1b · el peligro: lo que crean de verdad, y si los goles lo están escondiendo */
    if (F.pe && O.pe) {
      var va = function (T) { var z = T.pe, i = z.gf - z.x, k = z.gc - z.xc, t = i <= -0.3 ? T.c + ' mete ' + n1(z.gf) + ' y crea para ' + n1(z.x) + ', así que está fallando mucho.' : i >= 0.3 ? T.c + ' mete ' + n1(z.gf) + ' creando para ' + n1(z.x) + ', y esa puntería suele bajar.' : '';
        var a = t ? ' Atrás ' : 'A ' + T.c + ' '; return t + (k <= -0.3 ? a + 'le crean para ' + n1(z.xc) + ' y solo le meten ' + n1(z.gc) + ', o sea que se está salvando.' : k >= 0.3 ? a + 'le meten ' + n1(z.gc) + ' cuando le crean para ' + n1(z.xc) + ', un castigo exagerado.' : ''); }, q1 = va(F), q2 = va(O), dx = F.pe.x - O.pe.x, mx = dx >= 0 ? F : O, mn = dx >= 0 ? O : F;
      pon('El peligro', (Math.abs(dx) < 0.15 ? 'Los dos crean casi lo mismo: ocasiones para ' + n1(F.pe.x) + ' y ' + n1(O.pe.x) + ' goles por partido.' : mx.c + ' crea más: ocasiones para ' + n1(mx.pe.x) + ' goles por partido, contra ' + n1(mn.pe.x) + ' de ' + mn.c + '.') + ' ' + (q1 || q2 ? [q1, q2].filter(Boolean).join(' ') : 'Y los dos meten y reciben más o menos lo que dicen sus ocasiones: sus números no engañan.'));
    }
    /* 2 · la clave: el primer gol, unido a lo que peor hace el que se quede abajo */
    var g = x.guion; if (g) {
      var iF = kf === 'l' ? 0 : 2, gfv = g[kf === 'l' ? 1 : 2], gov = g[kf === 'l' ? 2 : 1], pf = pc(gfv.p[iF]), po = pc(gov.p[iF]), pO = pc(gov.p[2 - iF]), so = de('seco', ko), go = de('gol', ko), sf = de('seco', kf), gf2 = de('gol', kf), mal = function (h, gl, Tn, en, q) { return h ? en + ' se quedó sin meter en ' + q.seco + ' de ' + q.n : gl && gl.a !== gl.q ? 'justo ' + en + ' es donde menos mete' : ''; }, mO = mal(so, go, O.c, eO, b), mF = mal(sf, gf2, F.c, eF, a);
      var p2 = elige(['El primer gol pesa mucho aquí.', 'Para mí la clave es quién mete primero.', 'Todo cambia con el primer gol.', 'Mira bien quién pega primero.'], n, 4) + ' Si lo mete ' + F.c + ' temprano, sube a ' + pf + '%' + (mO ? ', y a ' + O.c + ' le toca abrirse, que es lo que peor hace: ' + mO + '.' : '.') + ' Si lo mete ' + O.c + ', ' + (pO > po ? O.c + ' pasa a mandar con ' + pO + '%' : F.c + ' baja a ' + po + '%, aunque sigue con más') + '.' + (mF && pO > po ? ' A ' + F.c + ' le cuesta remontar, porque ' + mF + '.' : '');
      var ef = de('empate', kf), eo = de('empate', ko); p2 += ' Y si llegan 0-0 al descanso, el empate sube a ' + pc(g[3].p[1]) + '%' + (ef || eo ? ', que es a lo que ' + (ef && eo ? 'los dos están' : (ef ? F.c : O.c) + ' está') + ' más que acostumbrado' + (ef && eo ? 's' : '') + '.' : '.'); pon('La clave', p2);
    }
    /* 3 · lo que me frena */
    var con = hs.filter(function (h) { return h.a === ko && h.k !== 'sus' && h.k !== 'falta' || h.a === 'x'; }), c0 = con.filter(function (h) { return h.k !== 'crea' && h.k !== 'deja'; }); con = (c0.length ? c0 : con).slice(0, 3); var C = ['', ' Además, ', ' Y '];
    pon('Lo que me frena con ' + F.c, con.length ? con.map(function (h, i) { var t = i && h.q === con[i - 1].q ? (h.q ? h.v : dicho(h, x)) : dicho(h, x); return (i ? C[i] : '') + (i ? t : mas1(t)) + '.'; }).join('') : elige(['Nada fuerte. Queda lo normal del fútbol: aun así no gana ' + (100 - pc(T.pf)) + ' de cada 100.', 'No le encuentro un punto débil claro, pero con ' + pc(T.pf) + '% se queda sin ganar ' + (100 - pc(T.pf)) + ' de cada 100 veces.'], n, 5));
    /* 4 · los que pesan */
    var quien = function (Q) { var E = Q.ex, G = E && E.tops && E.tops[0]; if (!E) return ''; var fu = (E.sus || []).concat(E.fal || []), no = G && fu.some(function (z) { return z.id === G.id; }), sus = (E.sus || []).map(function (z) { return z.n; }), t = '';
      if (G && no) t = 'A ' + Q.c + ' le puede faltar su goleador: ' + G.n + ' lleva ' + G.g + ' de sus ' + Q.d.todo.gf + ' goles.'; else if (G) t = (G.g / Math.max(1, Q.d.todo.gf) >= 0.35 ? 'En ' + Q.c + ' casi todo pasa por ' + G.n + ', con ' + G.g + ' de sus ' + Q.d.todo.gf + ' goles.' : 'En ' + Q.c + ' el que más mete es ' + G.n + ', con ' + G.g + ' de ' + Q.d.todo.gf + '.');
      if (sus.length) t += ' ' + (sus.length > 1 ? 'No juegan ' : 'No juega ') + y2(sus) + ', por suspensión.'; return t; };
    pon('Los que pesan', [quien(F), quien(O)].filter(Boolean).join(' ') + (x.once ? '' : F.ex ? ' La alineación sale cerca de una hora antes; hasta ahí, esto es a medias.' : ''));
    /* 5 · marcador y con qué me quedo */
    var P = root.OVAPartido, ms = ''; if (P && P.marcadores && x.gL > 0) { var M = P.marcadores(x.gL, x.gV), l = []; M.forEach(function (f, i) { f.forEach(function (p, k) { l.push([p, i + '-' + k]); }); }); l.sort(function (p, q) { return q[0] - p[0]; }); ms = 'El marcador que más me sale es ' + l[0][1] + ', y detrás ' + l[1][1] + ' y ' + l[2][1] + '. Ninguno pasa de ' + Math.ceil(100 * l[0][0]) + '%.'; }
    pon('Mi marcador', ms);
    if (jg) { var fu = pj && pj.co[0], fa = pj && pj.fa[0], ch = pj && pj.cof >= 1.6, j = jg.j, min = function (t) { return /^(Solo|No|Pasó|Ninguno)/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t; };
      pon('Con qué me quedo', (jg.ova ? (jg.caro ? 'Es buen pick, pero caro: «' + limpio(j.n) + '» cuesta ' + Math.round(j.c) + '¢. ' : jg.est === 'casi' ? 'A OVA le gusta «' + limpio(j.n) + '», pero espera que baje a ' + Math.min(TOPE, Math.floor(100 * j.p + 3.05)) + '¢. ' : 'OVA escoge «' + limpio(j.n) + '». ') + (ch ? 'Yo iría con cuidado: ' + min(fu) : 'Me cuadra' + (fa ? ': ' + min(fa) : '.')) : (jg.caro ? 'Buen pick, pero caro: «' + limpio(j.n) + '» cuesta ' + Math.round(j.c) + '¢' : 'OVA no escoge ninguna. La que más sale es «' + limpio(j.n) + '»') + (fa ? ': ' + min(fa) : '.') + (ch ? ' Pero ojo: ' + min(fu) : '')) + ' Sale ' + pc(j.p) + ' de cada 100, así que también falla ' + (100 - pc(j.p)) + '.' +
        (x.once ? '' : ' Si cambia la alineación o el precio pasa de ' + Math.min(TOPE, Math.floor(100 * j.p + 3.05)) + '¢, la vuelvo a mirar.')); }
    return o;
  }
  function limpio(h) { return String(h == null ? '' : h).replace(/<[^>]*>/g, '').replace(/&#(\d+);/g, function (m, n) { return String.fromCharCode(+n); }).replace(/&amp;/g, '&'); }

  /* ---------- las preguntas de un toque ---------- */
  function preguntas(x, T, jg, cal) {
    var F = x[T.fav], o = [], id = T.fav === 'l' ? 'L' : 'V';
    o.push({ q: '¿Y el Sí a que gana ' + F.c + '?', r: 'Sale ' + pc(T.pf) + '%' + (T.pf < 0.5 ? ': falla más de la mitad de las veces.' : ': falla ' + (100 - pc(T.pf)) + ' de cada 100.') + ' Si empatan pierdes, y el empate sale ' + pc(x.u[1]) + '%.' });
    if (jg) { var r = cal(jg.j.id, jg.j.l, 1, 1); o.push({ q: '¿Y si empatan?', r: r === null ? 'Esta jugada no depende del empate.' : /^(L|V|LX|XV)$/.test(jg.j.id) ? 'Con esta jugada ' + (r === 'ganado' ? 'ganas.' : 'pierdes.') : 'Con 1-1 ' + (r === 'ganado' ? 'ganas' : 'pierdes') + ' y con 2-2 ' + (cal(jg.j.id, jg.j.l, 2, 2) === 'ganado' ? 'ganas.' : 'pierdes.') }); }
    if (jg && x.guion && !(jg.j.id === 'h05')) { var a = enEscena(jg.j, x.guion[1], x.gL, x.gV, cal), b = enEscena(jg.j, x.guion[2], x.gL, x.gV, cal); if (a != null && b != null) o.push({ q: '¿Cómo queda si hay gol temprano?', r: 'Si mete ' + x.l.c + ' en el minuto 20, la jugada queda en ' + pc(a) + '%. Si mete ' + x.v.c + ', en ' + pc(b) + '%.' }); }
    return o;
  }

  /* ---------- armar todo. c = contexto de partido.js; ex = lo de ESPN (o null mientras llega) ---------- */
  function lista(c, nombre) {
    return (c.terminados || []).filter(function (m) { return (c.mismo(m.local, nombre) || c.mismo(m.visita, nombre)) && m.golesLocal != null && m.golesVisita != null && !(c.ts > 0 && m.ts >= c.ts); })
      .map(function (m) { var L = c.mismo(m.local, nombre); return { casa: L, gf: +(L ? m.golesLocal : m.golesVisita), gc: +(L ? m.golesVisita : m.golesLocal), ts: +m.ts || 0, id: m.id }; }).sort(function (a, b) { return b.ts - a.ts; });
  }
  /* lo que el agente confirmó en las noticias manda sobre la duda: «lesión» = fuera; «disponible» = no falta. Devuelve otra copia, no toca lo de ESPN */
  function conAgente(e, l) {
    if (!e || !l || !l.length) return e; var o = {}, k, dice = function (f) { var w = String(f.n).split(' ').pop().toLowerCase(), z = l.filter(function (p) { return String(p[0]).toLowerCase().indexOf(w) >= 0; })[0]; return z ? String(z[1]) : ''; }; for (k in e) o[k] = e[k];
    o.fal = (e.fal || []).map(function (f) { var m = dice(f), g = {}; if (!m || /duda/i.test(m)) return f; if (/^disponible/i.test(m)) return null; for (var q in f) g[q] = f[q]; if (f.q === 'ultimo') g.q = 'no está'; return g; }).filter(Boolean); return o;
  }
  function leer(c, d, ex, cal, ag, pel) {   /* pel = xg.json → p (o nada): el peligro */
    if (ex && ag && ag.f) ex = { l: conAgente(ex.l, ag.f.l), v: conAgente(ex.v, ag.f.v), once: ex.once, h2h: ex.h2h };
    if (!c || !c.u || !c.empate) return null; var a = lista(c, c.local), b = lista(c, c.visita); if (a.length < 5 || b.length < 5) return null;
    var g = d && d.g, x = { l: { c: g ? g.h.c : c.local, d: equipo(a, true), ex: ex && ex.l }, v: { c: g ? g.a.c : c.visita, d: equipo(b, false), ex: ex && ex.v }, u: c.u, mod: c.mod, gL: c.gL, gV: c.gV, ts: c.ts, h2h: ex && ex.h2h, once: !!(ex && ex.once) };
    var gr = ['l', 'v'].map(function (k) { var n = x[k].d.l.slice(0, 5).filter(function (m) { return m.gf + m.gc >= 4; }).length; return n >= 2 ? x[k].c + ' tuvo ' + n + ' juegos de 4 goles o más en sus últimos 5' : ''; }).filter(Boolean); x.goleadas = gr[0] || '';
    if (pel) { x.l.pe = peligroDe(a, true, pel); x.v.pe = peligroDe(b, false, pel); }
    x.guion = guion(c.gL, c.gV, c.u);
    var hs = hechos(x), T = titular(x, hs), jg = jugada(d), pj = jg ? paraJugada(jg.j, x, hs, cal) : null; return { x: x, hs: hs, T: T, jg: jg, pj: pj, tx: texto(x, hs, T, jg, pj), pq: preguntas(x, T, jg, cal) };
  }

  /* ---------- lo de ESPN: alineaciones de los últimos 5, tarjetas, goles por jugador y el once de hoy. Se guarda 10 min ---------- */
  var MEM = {}, SITIO = 'https://site.api.espn.com/apis/site/v2/sports/soccer/';
  function pide(u) { return root.fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(function () { return null; }); }
  function st(p, k) { var s = (p.stats || []).filter(function (z) { return z && z.name === k; })[0]; return s && +s.value || 0; }
  function genteDe(j, id) { var r = ((j && j.rosters) || []).filter(function (z) { return String((z.team || {}).id || '') === id; })[0]; return r ? (r.roster || []).map(function (p) { var a = p.athlete || {}; return { id: String(a.id || ''), n: a.shortName && /\s/.test(a.displayName || '') ? apellido(a.displayName) : a.displayName, tit: p.starter === true, po: /^G/.test((p.position || {}).abbreviation || ''), g: st(p, 'totalGoals'), a: st(p, 'goalAssists'), am: st(p, 'yellowCards') > 0, ro: st(p, 'redCards') > 0 }; }).filter(function (p) { return p.id && p.n; }) : []; }
  /* los convocados de hoy con su nombre completo, para cruzarlos con las noticias (bajas.js → enOnce) */
  function gentF(j, id) { return root.OVABajas && root.OVABajas.gente ? root.OVABajas.gente(j, id) : null; }
  function apellido(n) { if (String(n || '').length <= 14) return String(n || ''); var w = String(n || '').split(' '); return w.length < 2 ? String(n || '') : /^(de|da|di|van|von|el|al|le|la|dos|del|mac)$/i.test(w[w.length - 2]) ? w.slice(-2).join(' ') : w.length === 2 && /^(jr\.?|junior)$/i.test(w[1]) ? n : w[w.length - 1]; }
  function plantilla(j) { var o = {}; ((j && j.athletes) || []).forEach(function (a) { var m = {}; try { a.statistics.splits.categories.forEach(function (k) { k.stats.forEach(function (s) { m[s.name] = +s.value || 0; }); }); } catch (e) { } o[String(a.id)] = { n: apellido(a.displayName), am: m.yellowCards || 0, g: m.totalGoals || 0 }; }); return o; }
  function extra(c) {
    var id = String(c._id || (c.p && c.p.id) || ''), k = c.slug + '|' + id; if (!id || !c.slug || !root.fetch) return Promise.resolve(null); var m = MEM[k]; if (m && Date.now() - m.t < 6e5) return m.p;
    var p = pide(SITIO + c.slug + '/summary?event=' + id).then(function (r) {
      if (!r) return null; var cs = ((((r.header || {}).competitions || [])[0]) || {}).competitors || [], de = function (h) { var z = cs.filter(function (q) { return q.homeAway === h; })[0]; return z ? String(z.id || (z.team || {}).id || '') : ''; }, ids = [de('home'), de('away')]; if (!ids[0] || !ids[1]) return null;
      var hoy = ids.map(function (i) { var g = genteDe(r, i); return g.filter(function (q) { return q.tit; }).length === 11 ? g : null; }), once = !!(hoy[0] && hoy[1]);
      var ult = ids.map(function (i) { var z = (r.lastFiveGames || []).filter(function (q) { return String((q.team || {}).id || '') === i; })[0]; return ((z && z.events) || []).map(function (e) { var L = String(e.homeTeamId) === i, h = parseInt(e.homeTeamScore, 10), a = parseInt(e.awayTeamScore, 10); return { id: String(e.id), ts: Date.parse(e.gameDate) || 0, gf: L ? h : a, gc: L ? a : h }; }).filter(function (e) { return isFinite(e.gf) && isFinite(e.gc); }).sort(function (a, b) { return b.ts - a.ts; }); });
      var noms = [c.local, c.visita];
      return Promise.all(ids.map(function (i, n) {
        var lig = lista(c, noms[n]), uid = lig[0] && lig[0].id ? String(lig[0].id) : '';
        return Promise.all([Promise.all(ult[n].map(function (e) { return pide(SITIO + 'all/summary?event=' + e.id); })), uid && !ult[n].some(function (e) { return e.id === uid; }) ? pide(SITIO + 'all/summary?event=' + uid) : null, pide(SITIO + c.slug + '/teams/' + i + '/roster')]).then(function (z) {
          var js = z[0], pl = plantilla(z[2]), gen = js.map(function (j) { return genteDe(j, i); }), dl = z[1] ? genteDe(z[1], i) : gen[ult[n].map(function (e) { return e.id; }).indexOf(uid)] || [], tot = {}, gol = {};
          Object.keys(pl).forEach(function (q) { tot[q] = pl[q].am; gol[q] = pl[q].g; });
          var C = root.OVACalculadora, ok = gen.filter(function (g) { return g.filter(function (q) { return q.tit; }).length === 11; }); if (ok.length && ok[0] !== gen[0]) ok[0].ultimo = false;
          var fal = C && C.faltan ? C.faltan(ok, hoy[n]) || [] : [], tg = 0, tt = 0, nt = 0; js.forEach(function (j, q) { var s = C && C.tirosDe && C.tirosDe(j, i); if (s) { nt++; tt += s.sf; tg += ult[n][q].gf; } });
          fal.forEach(function (f) { gen.forEach(function (g) { g.forEach(function (q) { if (q.id === f.id && q.po) f.po = true; }); }); }); return { hoy: hoy[n] ? gentF(r, i) : null, id: i, ult: ult[n], sus: suspendidos(dl, tot, c.slug, lig.length).filter(function (s) { return !hoy[n] || !hoy[n].some(function (q) { return q.id === s.id; }); }), fal: fal.filter(function (f) { return f.q !== 'ultimo' || pl[f.id]; }), tiro: nt >= 4 ? { g: tg, t: tt } : null, gol: gol,
            tops: Object.keys(pl).map(function (q) { return { id: q, n: pl[q].n, g: pl[q].g }; }).filter(function (q) { return q.g >= 3; }).sort(function (a, b) { return b.g - a.g; }).slice(0, 3) };
        });
      })).then(function (e) {
        var h = { l: 0, e: 0, v: 0, n: 0 }; (((r.seasonseries || [])[0] || {}).events || []).forEach(function (q) { var a = (q.competitors || []), f = function (i) { var w = a.filter(function (y) { return String((y.team || {}).id || '') === i; })[0]; return w ? parseInt(w.score, 10) : NaN; }, A = f(ids[0]), B = f(ids[1]); if (isFinite(A) && isFinite(B) && q.status !== 'pre') { h.n++; if (A > B) h.l++; else if (A < B) h.v++; else h.e++; } });
        return { l: e[0], v: e[1], once: once, h2h: h, t: Date.now() };
      });
    }).catch(function () { return null; });
    MEM[k] = { t: Date.now(), p: p }; p.then(function (v) { if (!v) delete MEM[k]; }); return p;
  }
  /* ---------- la última vez que lo miraste (en el teléfono): para decir qué cambió y, al final, si salió ---------- */
  var KM = 'ova_lector_v1';
  function guardado() { try { var o = JSON.parse(root.localStorage.getItem(KM)); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function llave(c) { return c.local + '|' + c.visita + '|' + new Date(c.ts || 0).toISOString().slice(0, 10); }
  function memoria(c, lt) {
    if (!lt || !lt.x.l.ex) return null; var o = guardado(), k = llave(c), a = o[k] || null, u = c.u.map(pc), j = lt.jg && lt.jg.j;
    var nv = { t: Date.now(), u: u, o: lt.x.once ? 1 : 0, j: j ? { id: j.id, l: j.l == null ? null : j.l, n: limpio(j.n), p: pc(j.p), c: Math.round(j.c), ova: lt.jg.ova ? 1 : 0 } : null, ts: c.ts };
    if (!a || nv.t - a.t > 6e5) { nv.a = a ? { t: a.t, u: a.u, o: a.o, j: a.j } : null; o[k] = nv; Object.keys(o).forEach(function (q) { if (!(o[q].ts > nv.t - 12 * DIA)) delete o[q]; }); try { root.localStorage.setItem(KM, JSON.stringify(o)); } catch (e) { } return nv.a; }
    return a.a || null;   /* mientras lo tienes abierto se compara con la vez de antes, no con hace un minuto */
  }
  function cambios(c, lt, a) {
    if (!a) return ''; var o = [], u = c.u.map(pc), i = [0, 2].map(function (k) { return [Math.abs(u[k] - a.u[k]), k]; }).sort(function (x, y) { return y[0] - x[0]; })[0], j = lt.jg && lt.jg.j;
    if (i[0] >= 3) o.push((i[1] ? lt.x.v.c : lt.x.l.c) + (u[i[1]] > a.u[i[1]] ? ' subió' : ' bajó') + ' de ' + a.u[i[1]] + '% a ' + u[i[1]] + '%'); if (lt.x.once && !a.o) o.push('ya salió la alineación');
    if (j && a.j && (j.id !== a.j.id || (j.l == null ? null : j.l) !== a.j.l)) o.push('antes la jugada era ' + a.j.n); else if (j && a.j && Math.abs(Math.round(j.c) - a.j.c) >= 3) o.push('la jugada pasó de ' + a.j.c + '¢ a ' + Math.round(j.c) + '¢');
    return o.length ? 'Desde que lo miraste: ' + y2(o) + '.' : '';
  }
  /* al terminar: lo que enseñaba OVA cuando lo miraste y si salió. fin = [local, visita] */
  function repaso(c, fin, cal) {
    var a = guardado()[llave(c)]; if (!a || !a.j || !fin) return null; var r = cal(a.j.id, a.j.l, fin[0], fin[1]); if (r !== 'ganado' && r !== 'perdido') return null;
    var f = a.u[0] >= a.u[2] ? 0 : 2, g = fin[0] > fin[1] ? 0 : fin[0] < fin[1] ? 2 : 1; return { si: r === 'ganado', t: (a.j.ova ? 'OVA escogía ' : 'La que más salía era ') + a.j.n + ' (' + a.j.p + '%): ' + (r === 'ganado' ? 'salió.' : 'no salió.') + ' ' + (g === f ? 'Ganó el favorito.' : g === 1 ? 'Empataron' + (a.u[1] ? ', que daba ' + a.u[1] + '%.' : '.') : 'Ganó el que tenía ' + a.u[g] + '%.') };
  }
  /* lo que dejó escrito el agente (rama lecturas, lecturas.json; sirve para fútbol, NBA, NHL y NFL): {hecho, partidos: {id de ESPN: {t: cuándo, x: lo que cambia el partido, n: [{t, f: fuente, u: enlace}]}}} */
  /* ---------- LOS 3 FILTROS (24-dic-2026, idea de Osvaldo): OVA, el agente 1 (propone, lecturas.json → p) y el agente 2 (la ataca, ataques.json) ----------
     Los agentes no cambian la jugada ni ningún %: el pick se queda y se dice si están de acuerdo. Misma función para la pantalla (partido.js) y para el récord (scripts/uno_registro.js) */
  function ladoJ(id) {   /* a qué lado apunta una jugada: dos de clase distinta y mismo lado se apoyan en lo mismo */
    id = String(id || ''); var m = /^([GU])([LV])$/.exec(id); if (m) return (m[1] === 'G' ? '+' : '-') + m[2]; m = /^([LV])g[12]$/.exec(id); if (m) return '+' + m[1];
    return /^(L|LX|Ldnb|ML|PL)$/.test(id) ? 'L' : /^(V|XV|Vdnb|MV|PV)$/.test(id) ? 'V' : id === 'E' ? 'E' : /^(M|o\d+|bt)$/.test(id) ? '+' : /^(N|u\d+|nbt)$/.test(id) ? '-' : /^h\d+$/.test(id) ? '+h' : '';
  }
  /* ¿la jugada del agente 1 va EN CONTRA de la de OVA? (27-dic-2026) «El United no gana» no choca con «Forest mete gol»: solo prefiere otra. Chocan los dos lados
     contrarios, el empate contra que alguien gane, y muchos goles contra pocos (de todo el partido o del mismo equipo) */
  function choca(a, b) {
    var x = ladoJ(a), y = ladoJ(b), g = function (s) { return s === 'L' || s === 'V'; }, e = function (s, id) { return s === 'E' && !/^(LX|XV)$/.test(id); };
    if (!x || !y || x === y) return false; if (g(x) && g(y)) return true; if (e(x, b) && g(y) || e(y, a) && g(x)) return true;
    if (!/^[+-]/.test(x) || !/^[+-]/.test(y) || x[0] === y[0]) return false; var p = x.slice(1).replace('h', ''), q = y.slice(1).replace('h', ''); return !p || !q || p === q;
  }
  /* ¿a va por el mismo lado que b pero es más fácil? (30-dic-2026) OVA necesita que GANE y el agente cubre el empate o perder por poco: Coventry–Brentford salió «Los agentes dicen sí»
     y el agente 1 había escrito que Brentford empata mucho. Eso es apoyarla a medias → lo que cubre, o '' */
  function cubre(a, b) { var x = /^(?:([LV])X|X([LV])|([LV])dnb|P([LV]))$/.exec(String(a || '')), y = /^M?([LV])$/.exec(String(b || '')); if (!x || !y || (x[1] || x[2] || x[3] || x[4]) !== y[1]) return ''; return x[4] ? 'cubre que pierda por poco' : 'cubre el empate'; }
  function mismaJ(a, b) { return a.id === b.id && (a.l == null ? null : +a.l) === (b.l == null ? null : +b.l); }
  /* d = datosJugada (hace falta la que escogió OVA), a1 = lecturas.json → partidos[id], a2 = ataques.json → partidos[id]. Con ninguno de los dos no hay filtros (null)
     → {r: 'si' | 'med' (el agente 1 va por el mismo lado con una más fácil: cubre) | 'casi' | 'div' | 'es' | 'falta', c: la razón corta, a1: {k, q, t}, a2: {k, q, t, d, n, para}, ova: 'si' | 'es'} ; k = 'si' | 'no' | 'nada'; a1.choca = false si solo prefiere otra jugada, sin ir en contra (sigue siendo 'no' para el récord); para = un dato falso o sin confirmar */
  function filtros(d, a1, a2) {
    var j = d && d.j, p = a1 && a1.p, x = null, y = null, r, c; if (!j || !p && !a2) return null; var ls = ladoJ(j.id);
    if (!p) x = { k: 'nada', q: 'Todavía no la ha visto', t: '' };
    else if (p.id === 'ninguna') x = { k: 'no', q: 'No entra con ninguna', t: p.t };
    else if (mismaJ(p, j)) x = { k: 'si', q: 'Entra con la misma', t: p.t };
    else if (cubre(p.id, j.id)) x = { k: 'si', med: cubre(p.id, j.id), q: 'La apoya a medias, ' + cubre(p.id, j.id), t: p.t, otra: { id: p.id, l: p.l } };
    else if (ladoJ(p.id) === ls) x = { k: 'si', q: 'Va por el mismo lado', t: p.t };
    else x = { k: 'no', q: 'Prefiere otra', t: p.t, otra: { id: p.id, l: p.l }, choca: choca(p.id, j.id) };
    if (!a2) y = { k: 'nada', q: 'Todavía no la ha mirado', t: '' };
    else if (ladoJ(a2.j.id) !== ls || a2.v === 'pasa' && cubre(a2.j.id, j.id)) y = { k: 'nada', q: 'Miró otra jugada', t: a2.m, v: a2.v, otra: { id: a2.j.id, l: a2.j.l }, d: a2.d || [], n: a2.n || [] };   /* OVA cambió después: se enseña lo que dijo de la otra, pero no cuenta ni a favor ni en contra. Tampoco si dejó pasar una más fácil: esta no la ha revisado */
    else y = { k: a2.v === 'pasa' ? 'si' : 'no', para: a2.v === 'dato', q: a2.v === 'pasa' ? 'No pudo tumbarla' : a2.v === 'dato' ? 'La para' : 'No le gusta', t: a2.m, d: a2.d || [], n: a2.n || [] };
    r = y.para ? 'es' : x.k === 'no' || y.k === 'no' ? 'div' : x.med ? 'med' : x.k === 'nada' || y.k === 'nada' ? 'falta' : d.est === 'casi' ? 'casi' : 'si';
    c = y.k === 'no' ? a2.c : x.k === 'no' ? 'El agente 1 ' + (p.id === 'ninguna' ? 'no entra con ninguna.' : 'prefiere otra.') : x.med ? 'El agente 1 ' + x.med + '.' : y.k === 'nada' ? 'Falta el agente que la ataca.' : x.k === 'nada' ? 'Falta el agente que propone.' : a2.c;
    return { r: r, c: c, a1: x, a2: y, ova: d.est === 'casi' ? 'es' : 'si', t1: a1 && a1.t, t2: a2 && a2.t };
  }
  var ATQ = null, RAMA = 'https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/lecturas/';
  function ataque(id) { if (!root.fetch) return Promise.resolve(null); if (!ATQ || Date.now() - ATQ.t > 6e5) { ATQ = { t: Date.now(), p: pide(RAMA + 'ataques.json?v=' + Math.floor(Date.now() / 6e5)) }; } return ATQ.p.then(function (j) { var z = j && j.partidos && j.partidos[String(id)]; return z && z.t && z.j && Date.now() - z.t < DIA ? z : null; }); }
  /* cómo le ha ido a OVA según lo que dijeron los agentes (uno.json → fil; lo llena scripts/uno_registro.js) */
  var FIL = null;
  function historiaAg() { if (!root.fetch) return Promise.resolve(null); if (!FIL || Date.now() - FIL.t > 18e5) { FIL = { t: Date.now(), p: pide('https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/uno/uno.json?v=' + Math.floor(Date.now() / 18e5)) }; } return FIL.p.then(function (j) { return j && j.fil ? Object.assign({}, j.fil, { caro: (j.caro && j.caro.fil) || null }) : null; }); }
  /* el archivo del peligro: el robot lo pone al día varias veces al día. Si lleva más de 8 días parado no se usa: diría la temporada a medias */
  var PEL = null;
  function peligro() { if (!root.fetch) return Promise.resolve(null); if (!PEL || Date.now() - PEL.t > 18e5) { PEL = { t: Date.now(), p: pide('https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/peligro/xg.json?v=' + Math.floor(Date.now() / 18e5)) }; PEL.p.then(function (j) { if (!j) PEL = null; }); } return PEL.p.then(function (j) { return j && j.p && Date.now() - j.hecho < 8 * DIA ? j.p : null; }); }
  /* la grabación de esa lectura (rama voz, scripts/voz.py). No se espera: se le pone a la lectura cuando llega. Solo si es la de ESTE texto (misma t) */
  var GRB = null, RVOZ = 'https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/voz/';
  function grabada(id, z) { if (!GRB || Date.now() - GRB.t > 6e5) { GRB = { t: Date.now(), p: pide(RVOZ + 'voz.json?v=' + Math.floor(Date.now() / 6e5)) }; } GRB.p.then(function (j) { var g = j && j.partidos && j.partidos[String(id)]; z.mp3 = g && g.t === z.t ? RVOZ + id + '-' + z.t + '.mp3' : null; }); }
  var LEC = null;
  function agente(id) { if (!root.fetch) return Promise.resolve(null); if (!LEC || Date.now() - LEC.t > 6e5) { LEC = { t: Date.now(), p: pide('https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/lecturas/lecturas.json?v=' + Math.floor(Date.now() / 6e5)) }; } return LEC.p.then(function (j) { var z = j && j.partidos && j.partidos[String(id)]; if (!z || !z.t || Date.now() - z.t >= 3 * DIA) return null; grabada(id, z); return z; }); }

  /* ---------- Cuándo pasan los agentes (24-dic-2026): Osvaldo abrió un juego de dos días después y no sabía por qué no salían los filtros. Mismas horas que las dos tareas y misma lista que scripts/agente.js (hay prueba) ---------- */
  var AGLIGA = ['uefa.champions', 'eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'uefa.europa', 'mex.1', 'eng.fa', 'esp.copa_del_rey'], AGH = [4, 21], AGM = 37, AGM2 = 57, AGV = 14 * 36e5, TZ = 'America/Chicago';
  function agMira(dep, slug) { return dep === 'fut' ? AGLIGA.indexOf(slug) >= 0 : /^(nba|nhl|nfl|mlb)$/.test(dep || ''); }
  function enHou(t, o) { o.timeZone = TZ; return new Date(t).toLocaleString('es-US', o); }
  function horaHou(t) { var p = new Date(t).toLocaleTimeString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' }).split(/\s/); return p[0] + (/^a/i.test(p[1]) ? ' a.m.' : ' p.m.'); }
  /* la próxima vuelta del agente 1 que alcanza a este juego, o 0 si ya no le da tiempo */
  function vuelta(ts, ahora, min) { var t = Math.max(ahora, ts - AGV), x = new Date(t); x.setUTCMinutes(min || AGM, 0, 0); x = +x; if (x < t) x += 36e5; for (var i = 0; i < 24; i++, x += 36e5) { var h = +new Date(x).toLocaleString('en-US', { timeZone: TZ, hour: 'numeric', hourCycle: 'h23' }); if (h >= AGH[0] && h <= AGH[1]) return x < ts - 6e5 ? x : 0; } return 0; }
  function turno(ts, dep, slug, ahora) {
    ahora = ahora || Date.now(); if (!(ts > ahora) || !agMira(dep, slug)) return ''; var v = vuelta(ts, ahora); if (!v) return '';
    if (ts - ahora <= AGV) return 'Los agentes todavía no la han mirado. Pasan otra vez a las ' + horaHou(v);
    var d = function (t) { return Date.parse(new Date(t).toLocaleDateString('en-CA', { timeZone: TZ }) + 'T12:00:00Z'); }, n = Math.round((d(v) - d(ahora)) / 864e5), s = enHou(v, { weekday: 'long' });
    return 'Los agentes la miran ' + (n === 0 ? 'hoy' : n === 1 ? 'mañana ' + s : 'el ' + s) + ' desde las ' + horaHou(v);
  }
  /* OVA cambió de jugada después de que pasara el agente 2 (minuto 57 de cada hora): ¿le da tiempo de mirar la nueva? Tarda unos minutos en leer y no mira nada que empiece en menos de 10, por eso se le quitan 5 más */
  function turno2(ts, dep, slug, ahora) { ahora = ahora || Date.now(); if (!(ts > ahora) || !agMira(dep, slug)) return ''; var v = vuelta(ts - 3e5, ahora, AGM2); return v ? 'La de ahora la mira a las ' + horaHou(v) : 'Ya no le da tiempo de mirar la de ahora antes del juego.'; }
  /* ¿se leyeron los dos archivos y los agentes siguen trabajando? Si no hay internet o están apagados no se promete nada */
  function vivos() { return Promise.all([agente('0'), ataque('0')]).then(function () { return Promise.all([LEC && LEC.p, ATQ && ATQ.p]); }).then(function (a) { return !!(a[0] && a[1]) && Date.now() - Math.max(a[0].hecho || 0, a[1].hecho || 0) < 2 * DIA; }); }

  var API = { caraDe: caraDe, delPeligro: delPeligro, peligro: peligro, peligroDe: peligroDe, turno: turno, turno2: turno2, vivos: vivos, AGLIGA: AGLIGA, filtros: filtros, choca: choca, cubre: cubre, ladoJ: ladoJ, ataque: ataque, historiaAg: historiaAg, conAgente: conAgente, masSale: masSale, abre: abre, pero: pero, memoria: memoria, cambios: cambios, repaso: repaso, equipo: equipo, resumen: resumen, suspendidos: suspendidos, hechos: hechos, dicho: dicho, titular: titular, jugada: jugada, pasoEn: pasoEn, paraJugada: paraJugada, guion: guion, enEscena: enEscena, juntas: juntas, texto: texto, preguntas: preguntas, leer: leer, lista: lista, extra: extra, agente: agente, apellido: apellido, esc: esc, mas1: mas1, y2: y2, TOPE: TOPE };
  root.OVALector = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
