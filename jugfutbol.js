/* ===================================================================
   OVA · JUGADORES DE FÚTBOL — pestaña «Jugadores» de cada partido en futbol.html
   Historial: resumen de ESPN de los últimos partidos de cada equipo (alineación, goles, asistencias y tiros a puerta).
   Precio: ESPN no publica líneas de jugador en fútbol. Salen de The Odds API por el robot scripts/props_futbol.js
   (archivo props-futbol.json de la rama «datos»). Sin ese archivo la pestaña sale solo con el historial y sin ningún %.
   En «anota» y en casi todos los tiros a puerta la casa solo da el precio del Sí: no se le puede quitar el margen,
   así que ese % es un TOPE (la probabilidad real es algo menor) y se escribe «hasta X%».
   No es un modelo propio y no cambia ningún número del Veredicto. Sin medir todavía en fútbol.
   =================================================================== */
(function (root) {
  'use strict';
  var URL_P = 'https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/datos/props-futbol.json';
  var N = 6, TOPE = 0.72, MAXH = 30;   /* partidos por equipo · tope de «las 2 jugadas» · horas que vale un precio */
  var TIPOS = [
    { k: 'sog', L: 0.5, n: '1+ tiro a puerta', v: function (x) { return x.sog; } },
    { k: 'sog2', L: 1.5, n: '2+ tiros a puerta', v: function (x) { return x.sog; } },
    { k: 'gol', L: 0.5, n: 'Anota', v: function (x) { return x.g; } },
    { k: 'ga', L: 0.5, n: 'Anota o asiste', v: function (x) { return x.g === null || x.a === null ? null : x.g + x.a; } }];
  var POR = {}; TIPOS.forEach(function (T) { POR[T.k] = T; });

  /* ---------------- cálculo (sin DOM) ---------------- */
  function limpio(s) { return String(s == null ? '' : s).replace(/[<>"`]/g, '').trim(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clave(s) { return String(s || '').replace(/[øØ]/g, 'o').replace(/[łŁ]/g, 'l').replace(/[đĐ]/g, 'd').replace(/ß/g, 'ss').replace(/[æÆ]/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]+/g, ' ').trim(); }
  /* mismo jugador: nombre igual, o mismo apellido con la misma inicial, o un nombre contenido entero en el otro */
  function mismoJug(a, b) {
    a = clave(a); b = clave(b); if (!a || !b) return 0; if (a === b) return 3;
    var x = a.split(' '), y = b.split(' '), c = x.length <= y.length ? x : y, l = c === x ? y : x;
    if (c.every(function (t) { return l.indexOf(t) >= 0; })) return c.length > 1 ? 2 : 1;
    return x.length > 1 && y.length > 1 && x[x.length - 1] === y[y.length - 1] && x[0][0] === y[0][0] ? 1 : 0;
  }
  function stat(st, nombres) {
    for (var i = 0; i < nombres.length; i++) for (var j = 0; j < (st || []).length; j++) {
      var s = st[j]; if (s && s.name === nombres[i]) { var v = s.value != null ? +s.value : parseFloat(s.displayValue); if (isFinite(v)) return v; }
    }
    return null;
  }
  /* summary de ESPN → [{ha, nombre, id, jug:[{id,n,pos,tit,jugo,g,a,sog}]}]; null si no trae alineaciones */
  function leerResumen(sum) {
    var R = sum && sum.rosters; if (!Array.isArray(R) || R.length < 2) return null;
    return R.map(function (r) {
      return { ha: r.homeAway || '', nombre: (r.team && (r.team.displayName || r.team.name)) || '', id: String((r.team && r.team.id) || ''),
        jug: (r.roster || []).map(function (p) {
          var at = p.athlete || {}, st = p.stats || [], tit = p.starter === true, jugo = tit || p.subbedIn === true || (p.subbedIn && p.subbedIn.didSub === true);
          return { id: String(at.id || ''), n: limpio(at.displayName || at.fullName), pos: (p.position && p.position.abbreviation) || '', tit: tit, jugo: !!jugo,
            g: stat(st, ['totalGoals', 'goals']), a: stat(st, ['goalAssists', 'assists']), sog: stat(st, ['shotsOnTarget', 'shotsOnGoal']) };
        }).filter(function (p) { return p.id && p.n; }) };
    });
  }
  /* partidos de UN equipo (del más nuevo al más viejo; cada uno = su lista jug) → {id: {n,pos,log,eq,tit}} */
  function acumular(listas) {
    var o = {};
    listas.forEach(function (jug) {
      jug.forEach(function (p) {
        var r = o[p.id] = o[p.id] || { id: p.id, n: p.n, pos: p.pos, log: [], eq: listas.length, tit: 0 };
        if (p.jugo) { r.log.push(p); if (p.tit) r.tit++; if (!r.pos || r.pos === 'SUB') r.pos = p.pos; }
      });
    });
    return o;
  }
  function tasa(log, k) {
    var T = POR[k], l = (log || []).map(T.v).filter(function (v) { return v !== null && v !== undefined; });
    return l.length ? { h: l.filter(function (v) { return v > T.L; }).length, n: l.length } : null;
  }
  function suma(log, f) { return (log || []).reduce(function (s, x) { return s + (f(x) || 0); }, 0); }
  function esPortero(r) { return /^(G|GK)$/i.test(r.pos || ''); }
  /* los más peligrosos: con precio manda el precio de «anota»; sin precio, lo que producen por partido del EQUIPO (así el que casi no juega baja) */
  function principales(acc, precios, n) {
    var pts = function (r) { return (3 * suma(r.log, function (x) { return x.g; }) + 1.5 * suma(r.log, function (x) { return x.a; }) + suma(r.log, function (x) { return x.sog; })) / Math.max(1, r.eq); };
    var pg = function (r) { var q = precios && precios[r.id]; return q && q.gol ? q.gol.p : -1; };
    return Object.keys(acc).map(function (i) { return acc[i]; }).filter(function (r) { return !esPortero(r) && r.log.length && (pg(r) >= 0 || r.log.length * 2 >= r.eq); })
      .sort(function (a, b) { return (pg(b) - pg(a)) || (pts(b) - pts(a)) || (b.tit - a.tit); }).slice(0, n || 3).map(function (r) { return r.id; });
  }
  /* juego del archivo de precios → {idESPN: {gol:{p,c,justo}, sog:…, sog2:…}}; un nombre que le sirve igual a dos jugadores no se usa */
  function cruzarPrecios(juego, acc) {
    var o = {}; if (!juego || !juego.j) return o;
    Object.keys(juego.j).forEach(function (nom) {
      var mejor = 0, id = null, emp = false;
      Object.keys(acc).forEach(function (i) { var s = mismoJug(nom, acc[i].n); if (s > mejor) { mejor = s; id = i; emp = false; } else if (s && s === mejor) emp = true; });
      if (id && !emp && (!o[id] || mejor > o[id]._s)) { o[id] = {}; Object.keys(juego.j[nom]).forEach(function (k) { if (POR[k]) o[id][k] = juego.j[nom][k]; }); o[id]._s = mejor; }
    });
    return o;
  }
  function buscarJuego(arch, p, slug, mismoEq, ahora) {
    if (!arch || !arch.juegos || !(ahora - arch.act < MAXH * 3600e3)) return null;
    return arch.juegos.filter(function (g) { return g.lg === slug && mismoEq(g.local, p.local) && mismoEq(g.visita, p.visita) && (!p.ts || Math.abs(g.ts - p.ts) < 36 * 3600e3); })[0] || null;
  }
  /* «las 2 jugadas»: con precio, las más probables hasta 72%; sin precio, la que más veces pasó (4+ partidos). Nunca dos del mismo jugador */
  function jugadas(ids, acc, precios) {
    var c = [], hay = ids.some(function (i) { return precios && precios[i] && TIPOS.some(function (T) { return precios[i][T.k]; }); });
    ids.forEach(function (id) {
      TIPOS.forEach(function (T) {
        var t = tasa(acc[id].log, T.k), q = precios && precios[id] && precios[id][T.k];
        if (hay ? !(q && q.p <= TOPE) : !(t && t.n >= 4 && t.h * 2 > t.n)) return;
        c.push({ id: id, k: T.k, n: T.n, t: t, p: q ? q.p : null, c: q ? q.c : null, justo: !!(q && q.justo), tit: acc[id].tit, s: hay ? q.p : (t.h + 1) / (t.n + 2) });
      });
    });
    c.sort(function (a, b) { return (b.s - a.s) || (b.tit - a.tit); });
    var out = [], us = {}; c.forEach(function (x) { if (out.length < 2 && !us[x.id]) { us[x.id] = 1; x.respaldo = !!(x.t && x.t.n >= 5 && x.t.h / x.t.n >= 0.6); out.push(x); } });
    return out;
  }
  /* pick guardado + resumen final → ganado / perdido / push (no jugó) / null (todavía no se sabe) */
  function resolverUno(p, sum) {
    var st = (((((sum || {}).header || {}).competitions || [])[0] || {}).status || {}).type; if (!st || st.completed !== true) return null;
    var eq = leerResumen(sum), T = POR[p.st]; if (!eq || !T || !eq.every(function (e) { return e.jug.length >= 11; })) return null;
    var j = null; eq.forEach(function (e) { e.jug.forEach(function (x) { if (x.id === String(p.ath)) j = x; }); });
    if (!j || !j.jugo) return 'push';
    var v = T.v(j); return v === null ? null : (v > T.L ? 'ganado' : 'perdido');
  }

  /* ---------------- red ---------------- */
  var MEM = {};
  function getJ(u, ms) {
    if (MEM[u]) return MEM[u];
    var pr = Promise.race([fetch(u).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }), new Promise(function (_, no) { setTimeout(function () { no(new Error('tiempo')); }, ms || 12000); })]);
    MEM[u] = pr; pr.catch(function () { delete MEM[u]; }); return pr;
  }
  var suave = function (pr) { return pr.catch(function () { return null; }); };

  function pct(p) { return Math.round(p * 100) + '%'; }
  function cTxt(c) { return c > 0 ? '+' + c : '' + c; }
  function pTxt(q) { return (q.justo ? '' : 'hasta ') + pct(q.p); }
  function tTxt(t) { return t ? t.h + ' de ' + t.n : '—'; }
  function nota(hay) {
    return '<details class="nota" style="margin-top:10px"><summary style="cursor:pointer;font-weight:700">¿De dónde sale y qué tan confiable es?</summary>' +
      'El historial sale de ESPN: los últimos ' + N + ' partidos de cada equipo en esta competencia. «4 de 5» quiere decir que lo hizo en 4 de los 5 que jugó. Son pocos partidos: es una pista, no una probabilidad. ' +
      (hay ? 'El precio es el del medio entre las casas de Estados Unidos, leído una vez al día. <b>«Hasta 40%»</b> quiere decir que la casa solo dio el precio del Sí: su margen va adentro y la probabilidad real es menor. '
        : '<b>Este partido no tiene precio de la casa</b>, por eso no sale ningún %. ') +
      '<b>Ojo:</b> esto todavía no se ha medido en fútbol. Mira que el jugador salga de titular antes de jugarlo.</details>';
  }

  /* o = {p, slug, terminados, mismoEquipo, parseESPN, base, guardar} */
  function pintar(pane, o) {
    pane.innerHTML = '<div class="estado">Cargando jugadores…</div>';
    var p = o.p, eq = o.mismoEquipo, ahora = Date.now();
    var ult = function (nom) {
      var v = {}; return (o.terminados || []).filter(function (t) { if (!t.id || v[t.id] || !(eq(t.local, nom) || eq(t.visita, nom)) || !(t.ts < (p.ts || ahora))) return false; v[t.id] = 1; return true; })
        .sort(function (a, b) { return b.ts - a.ts; }).slice(0, N);
    };
    var dia = new Date(p.ts || ahora), ymd = dia.getFullYear() + ('0' + (dia.getMonth() + 1)).slice(-2) + ('0' + dia.getDate()).slice(-2);
    var lados = [ult(p.local), ult(p.visita)];
    return Promise.all([suave(getJ(URL_P + '?v=' + Math.floor(ahora / 18e5))), suave(getJ(o.base + o.slug + '/scoreboard?dates=' + ymd))].concat(lados.map(function (l, i) {
      var nom = i ? p.visita : p.local;
      return Promise.all(l.map(function (t) { return suave(getJ(o.base + o.slug + '/summary?event=' + t.id)); })).then(function (ss) {
        var listas = []; ss.forEach(function (s) { (leerResumen(s) || []).forEach(function (e) { if (eq(e.nombre, nom) && e.jug.length >= 11) listas.push(e.jug); }); });
        return { acc: acumular(listas), n: listas.length };
      });
    }))).then(function (r) {
      var ev = null; (r[1] ? o.parseESPN(r[1]) : []).forEach(function (e) { if (eq(e.local, p.local) && eq(e.visita, p.visita)) ev = String(e.id); });
      return (ev ? suave(getJ(o.base + o.slug + '/summary?event=' + ev)) : Promise.resolve(null)).then(function (s) { return { r: r, ev: ev, hoy: leerResumen(s) }; });
    }).then(function (d) {
      var H = d.r[2], A = d.r[3], juego = buscarJuego(d.r[0], p, o.slug, eq, ahora), hoy = {}, salio = !!(d.hoy && d.hoy.every(function (e) { return e.jug.filter(function (x) { return x.tit; }).length === 11; }));
      if (!H.n && !A.n) { pane.innerHTML = '<div class="pick no"><b>Sin datos de jugadores</b>ESPN no respondió o no trae las alineaciones de esta competencia. Cierra el partido y vuelve a abrirlo en un rato.</div>'; delete pane.dataset.c; return; }
      if (salio) d.hoy.forEach(function (e) { e.jug.forEach(function (x) { hoy[x.id] = x.tit ? 2 : 1; }); });
      var acc = {}; [H.acc, A.acc].forEach(function (a) { Object.keys(a).forEach(function (i) { if (!salio || hoy[i]) acc[i] = a[i]; }); });   /* con alineación: fuera el que ni está convocado */
      var sub = function (a) { var s = {}; Object.keys(a).forEach(function (i) { if (acc[i]) s[i] = a[i]; }); return s; };
      var pr = cruzarPrecios(juego, acc), idsH = principales(sub(H.acc), pr, 3), idsA = principales(sub(A.acc), pr, 3), todos = idsH.concat(idsA);
      var hay = todos.some(function (i) { return pr[i]; }), top = jugadas(salio ? todos.filter(function (i) { return hoy[i] === 2; }) : todos, acc, pr);
      var h = '<h3 style="margin-top:0">⭐ Las 2 jugadas del partido</h3>';
      if (!hay) h += '<div class="aviso">Sin precio de la casa: salen solo de lo que cada jugador hizo en sus últimos partidos.</div>';
      if (!top.length) h += '<div class="pick no"><b>Nada claro aquí</b>Ningún jugador lo viene haciendo en más de la mitad de sus partidos.</div>';
      top.forEach(function (x, i) {
        h += '<div class="pick' + (x.respaldo ? '' : ' no') + '"><b>' + esc(acc[x.id].n) + ' · ' + x.n + '</b>' + (x.p !== null ? pTxt(x) + ' · cuota ' + cTxt(x.c) + ' · ' : '') +
          'lo hizo en ' + tTxt(x.t) + (x.respaldo ? ' 💪' : '') + (d.ev ? ' <button class="btnChico" data-jf="' + i + '" style="margin-left:6px">💾</button>' : '') + '</div>';
      });
      if (salio) h += '<div class="nota">✅ Ya salió la alineación: las jugadas son solo de titulares.</div>';
      [[p.local, idsH, H.n], [p.visita, idsA, A.n]].forEach(function (q) {
        h += '<h3>' + esc(q[0]) + '</h3>'; if (!q[1].length) { h += '<div class="nota">Sin alineaciones de este equipo en ESPN.</div>'; return; }
        q[1].forEach(function (id) {
          var a = acc[id], lg = a.log;
          h += '<div class="nota" style="margin:8px 0 4px"><b style="color:var(--txt)">' + esc(a.n) + '</b>' + (salio ? (hoy[id] === 2 ? ' · ✅ titular hoy' : ' · 🪑 banca hoy') : ' · titular en ' + a.tit + ' de ' + a.eq) +
            '<br>' + suma(lg, function (x) { return x.g; }) + ' goles · ' + suma(lg, function (x) { return x.a; }) + ' asistencias · ' + suma(lg, function (x) { return x.sog; }) + ' tiros a puerta en ' + lg.length + '</div><div class="lineas">';
          TIPOS.forEach(function (T) {
            var t = tasa(lg, T.k), z = pr[id] && pr[id][T.k]; if (!t && !z) return;
            h += '<div class="linea"><span>' + T.n + (z ? '<br><small style="color:var(--mut2,var(--mut))">cuota ' + cTxt(z.c) + '</small>' : '') + '</span><b style="text-align:right">' +
              (z ? pTxt(z) + '<br><small style="font-weight:400;color:var(--mut)">lo hizo en ' + tTxt(t) + '</small>' : tTxt(t)) + '</b></div>';
          });
          h += '</div>';
        });
      });
      pane.innerHTML = h + nota(hay);
      pane.querySelectorAll('[data-jf]').forEach(function (b) {
        b.onclick = function (e) {
          e.stopPropagation(); var x = top[+b.getAttribute('data-jf')];
          o.guardar({ liga: o.liga, local: p.local, visita: p.visita, fecha: p.fecha || '', ts: p.ts || null, mercado: 'PROP', seleccion: acc[x.id].n + ' · ' + x.n, probModelo: x.p, cuota: x.c === null ? 'sin precio' : x.c, ev: d.ev, ath: x.id, st: x.k });
          b.textContent = '✓'; b.disabled = true;
        };
      });
    }).catch(function () { pane.innerHTML = '<div class="pick no"><b>No se pudo cargar</b>Cierra el partido y vuelve a abrirlo.</div>'; delete pane.dataset.c; });
  }
  /* cierra los PROP pendientes; vuelve a leer el registro antes de escribir para no pisar un pick guardado mientras tanto */
  function resolver(leer, escribir, base, slugs) {
    var pend = leer().filter(function (p) { return p.mercado === 'PROP' && p.estado === 'pendiente' && p.ev && slugs[p.liga] && !(p.ts > Date.now() - 2.5 * 3600e3); }), m = {};
    pend.forEach(function (p) { m[p.ev] = slugs[p.liga]; });
    return Promise.all(Object.keys(m).map(function (ev) { return fetch(base + m[ev] + '/summary?event=' + ev).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (s) { m[ev] = s; }); })).then(function () {
      var n = 0, a = leer(); a.forEach(function (p) { if (p.mercado !== 'PROP' || p.estado !== 'pendiente' || !m[p.ev]) return; var e = resolverUno(p, m[p.ev]); if (e) { p.estado = e; n++; } });
      if (n) escribir(a); return n;
    });
  }
  var API = { TIPOS: TIPOS, TOPE: TOPE, mismoJug: mismoJug, leerResumen: leerResumen, acumular: acumular, tasa: tasa, principales: principales, cruzarPrecios: cruzarPrecios, buscarJuego: buscarJuego, jugadas: jugadas, resolverUno: resolverUno, resolver: resolver, pintar: pintar };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.OVAJugFutbol = API;
})(typeof window !== 'undefined' ? window : globalThis);
