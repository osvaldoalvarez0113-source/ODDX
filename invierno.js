/* MLB · QUIÉN BATEA HOY, EN LAS PRIMERAS DOS SEMANAS (25-dic-2026, con el sí de Osvaldo; docs/MEDICION-INVIERNO-MLB-2026-12.md).
   La temporada pasada entra en la fórmula con 20 juegos (previa, index.html), pero no sabe quién se fue y quién llegó. Aquí se compara lo que valen
   los nueve que batean hoy con lo que valían los que batearon el año pasado, y esa diferencia (en carreras por juego) corrige la temporada pasada.
   Medido en 12 temporadas: días 1 a 14, de 55.6% a 57.3% (2,169 juegos). Del día 15 en adelante no ayuda: se apaga solo.
   Solo mueve el % de ganar de «Tu modelo»; el Más/Menos no (no está medido) y el precio tampoco.
   Datos: invierno-mlb.json (scripts/medicion/invierno_mlb/genera.py), una vez cada invierno; si es de otro año o no carga, todo queda como antes. */
(function (root) {
  'use strict';
  var PESO = 1.5, TOPE = 11.7;   /* TOPE = juegos por equipo en promedio: con 11.7 se cubren los días 1 a 14 en las 12 temporadas (de 11.0 a 11.4 al empezar el día 14 y de 11.9 a 12.3 al empezar el 15) */
  var PO = [4.65, 4.55, 4.45, 4.35, 4.25, 4.15, 4.05, 3.95, 3.85], SP = 38.25;   /* turnos por juego de cada puesto */
  var DATA = null;
  function datos() { if (!DATA) DATA = root.fetch('invierno-mlb.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(function () { DATA = null; return null; }); return DATA; }
  /* ¿estamos en las dos primeras semanas? stand = tabla de posiciones {equipo: {w, l}}; vacía = todavía no se ha jugado */
  function activo(D, year, stand) {
    if (!D || D.year !== +year || !stand) return false; var k = Object.keys(stand), n = 0; k.forEach(function (i) { n += (+stand[i].w || 0) + (+stand[i].l || 0); });
    return n / 30 < TOPE;
  }
  /* carreras por juego de más o de menos que el año pasado, por los que batean hoy; null si falta algo */
  function ajuste(D, eq, ids) {
    if (!D || !ids || ids.length !== 9 || D.eq[eq] == null) return null; var s = 0;
    ids.forEach(function (i, n) { var v = D.j[i]; s += PO[n] / SP * (v == null ? D.nov : v); });
    return (s - D.eq[eq]) / 1e4 / 1.25 * 38;
  }
  /* lo que se suma a las carreras por juego usadas: el ajuste entra en los 20 juegos de la temporada pasada */
  function enRg(aj, g, N) { return aj == null ? 0 : PESO * aj * N / ((+g || 0) + N); }
  /* los nueve que empezaron (en un juego terminado battingOrder trae a los que entraron después: el que empezó termina en «00») */
  function titulares(b, eq) {
    var o = null; ['home', 'away'].forEach(function (l) {
      var t = b && b.teams && b.teams[l]; if (!t || !t.team || t.team.id !== eq) return;
      var P = t.players || {}, q = Object.keys(P).map(function (k) { return [parseInt(P[k].battingOrder, 10), P[k].person && P[k].person.id]; }).filter(function (x) { return x[0] > 0 && x[0] % 100 === 0 && x[1]; }).sort(function (x, y) { return x[0] - y[0]; }).map(function (x) { return x[1]; });
      o = q.length === 9 ? q : (t.battingOrder || []).length === 9 ? t.battingOrder.slice() : null;
    }); return o;
  }
  /* q = {pk, idA, idH, year, stand, ini, fin (fechas de ayer hacia atrás), j, API, boxscore} → {a: {v, de}, h: {v, de}} ; de = 'hoy' | 'ayer' (la de su último juego) | null */
  function para(q) {
    return datos().then(function (D) {
      if (!activo(D, q.year, q.stand)) return null;
      var ayer = function (id) {
        return q.j(q.API + '/schedule?sportId=1&gameType=R&teamId=' + id + '&startDate=' + q.ini + '&endDate=' + q.fin).then(function (s) {
          var l = []; (s.dates || []).forEach(function (d) { (d.games || []).forEach(function (g) { if (g.status && g.status.abstractGameState === 'Final' && !/Postponed|Cancel/i.test(g.status.detailedState || '')) l.push(g.gamePk); }); });
          return l.length ? q.boxscore(l[l.length - 1]).then(function (b) { return titulares(b, id); }) : null;
        }).catch(function () { return null; });
      };
      return q.boxscore(q.pk).catch(function () { return null; }).then(function (b) {
        return Promise.all([q.idA, q.idH].map(function (id) {
          var v = ajuste(D, id, titulares(b, id)); if (v != null) return { v: v, de: 'hoy' };
          return ayer(id).then(function (ids) { var w = ajuste(D, id, ids); return { v: w, de: w == null ? null : 'ayer' }; });
        }));
      }).then(function (r) { return r[0].v == null && r[1].v == null ? null : { a: r[0], h: r[1] }; });
    }).catch(function () { return null; });
  }
  var API = { para: para, activo: activo, ajuste: ajuste, enRg: enRg, titulares: titulares, PESO: PESO, TOPE: TOPE };
  root.OVAInvierno = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
