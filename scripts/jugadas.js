'use strict';
/* ===================================================================
   OVA · LO MÁS PROBABLE (idea de Osvaldo, 3-dic-2026): no solo «¿quién gana?», sino «¿qué es lo más seguro que pase en este juego?».
   El robot de la liga (scripts/liga.js) llama a calcular() para cada juego ANTES de que empiece y guarda la lista de jugadas
   (it.jg). Cuando el juego termina, calificar() marca cada una con el marcador final. resumen() arma «¿Pega lo que dice?»:
   cuando decía 80-90 %, ¿pegó 80-90 de cada 100?
   Cada jugada lleva tres números:
     p  lo que se enseña (el % grande):
          · gane y doble oportunidad: lo mismo que enseña la app: OVA (mercado + 5 % del modelo) en NBA/NHL/NFL, el mercado en fútbol,
            Polymarket si no hay mercado y el modelo si no hay precio. La mezcla que aprende solo compite en la liga: sus pesos se quedan
            casi iguales y no acertaba más (22-dic-2026);
          · líneas de NBA y NFL, Más/Menos de NHL y goles de fútbol: SOLO el mercado (17-dic-2026: medido en 5 a 7 temporadas, el 35 % de OVA
            empeoraba el %; docs/MEDICION-HANDICAP-NBA-2026-12.md y MEDICION-LINEAS-MEZCLA-2026-12.md). Una línea de la casa justo en 50/50
            no se enseña: no dice nada. En fútbol, si no hay precio, queda el Modelo OVA solo;
          · hándicap de NHL (ahí los tiros a puerta sí aportan) y MLB (sin medir): 65 % mercado + 35 % Modelo OVA (en la liga el mercado acierta más en totales: 59 % contra 51 %,
            3-dic-2026). Si solo hay uno, ese.
     o  el Modelo OVA solo;   m  el mercado solo (sin margen).
   Fútbol: el Modelo OVA da todos los marcadores (Dixon-Coles); el mercado da el 1X2 y el Más/Menos de su línea, y de ahí se sacan los
   goles que espera de cada equipo (ajuste de dos números) para tener también Más 1.5/2.5/3.5 y Ambos anotan «del mercado».
   NBA y NFL: además de la línea, una línea alterna más segura (total −7 / −6 y el no favorito con 6 / 7 puntos más), con el margen y
   el total normales del modelo y, para el mercado, la misma normal centrada donde la línea de la casa queda pareja.
   Funciones puras: se prueban en pruebas.js sin internet.
   =================================================================== */
const W_MERC = 0.65;                     // peso del mercado en goles, totales y hándicap
const SOLO_MERC = { nba: { tot: 1, han: 1 }, nfl: { tot: 1, han: 1 }, nhl: { tot: 1 }, futbol: { gol: 1 } };   // dónde manda solo el mercado
const solo = (dep, tipo) => !!(SOLO_MERC[dep] && SOLO_MERC[dep][tipo]);
const PRIOR = ['ova', 'mercado', 'polymarket', 'modelo'];   // el mismo % que enseña la app; hasta el 22-dic-2026 mandaba la mezcla y salían dos % para el mismo juego
const ALERTA = 0.12;                     // OVA y el mercado separados 12+ puntos: se marca ⚠️
const UNIDAD = { futbol: 'goles', nhl: 'goles', nba: 'puntos', nfl: 'puntos', mlb: 'carreras' };
/* sMm = ancho del margen alrededor de la línea de la casa, para la alterna del mercado: 12.75 en NBA y 11.75 en NFL, el mismo de calculadora.js (SDUS)
   y pasoapaso.js (SD). Medido el 22-dic-2026 con todas las líneas que vende Kalshi (docs/MEDICION-ANCHO-HANDICAP-2026-12.md). */
const ALT = { nba: { tot: 7, han: 6, sM: 12.5, sT: 18.5, sMm: 12.75 }, nfl: { tot: 6, han: 7, sM: 13.5, sT: 13.5, sMm: 11.75 } };

/* cuánto pesa el precio del ganador en el centro del margen (el resto, la línea): igual en calculadora.js (centroUS) y pasoapaso.js. docs/MEDICION-CENTRO-HANDICAP-2026-12.md */
const PESO_GANE = 0.5;

const r3 = x => Math.round(x * 1000) / 1000;
const ok = p => typeof p === 'number' && isFinite(p) && p > 0.003 && p < 0.997;
function Phi(z) { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2), q = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - q : q; }
/* inversa de la normal (Acklam), para centrar la normal del mercado */
function probit(p) {
  p = Math.min(Math.max(p, 1e-6), 1 - 1e-6);
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239],
    b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572],
    c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783],
    d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  if (p > 1 - 0.02425) return -probit(1 - p);
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}
function imp(am) { return am > 0 ? 100 / (am + 100) : -am / (-am + 100); }
function sinMargen(a, b) { if (!a || !b) return null; const x = imp(a), y = imp(b); return x / (x + y); }

/* ---------- fútbol: marcadores con Dixon-Coles (la misma fórmula de futbol.html) ---------- */
function distFut(lamL, lamV, rho) {
  rho = rho == null ? -0.06 : rho;
  const N = 10, pl = [], pv = [];
  for (let i = 0; i <= N; i++) { pl.push(i ? pl[i - 1] * lamL / i : Math.exp(-lamL)); pv.push(i ? pv[i - 1] * lamV / i : Math.exp(-lamV)); }
  let L = 0, Dd = 0, V = 0, o15 = 0, o25 = 0, o35 = 0, bt = 0, s = 0;
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    let p = pl[i] * pv[j];
    if (i === 0 && j === 0) p *= 1 - lamL * lamV * rho; else if (i === 0 && j === 1) p *= 1 + lamL * rho; else if (i === 1 && j === 0) p *= 1 + lamV * rho; else if (i === 1 && j === 1) p *= 1 - rho;
    if (p < 0) p = 0; s += p;
    if (i > j) L += p; else if (i === j) Dd += p; else V += p;
    const t = i + j; if (t > 1.5) o15 += p; if (t > 2.5) o25 += p; if (t > 3.5) o35 += p; if (i && j) bt += p;
  }
  return { pL: L / s, pD: Dd / s, pV: V / s, o15: o15 / s, o25: o25 / s, o35: o35 / s, btts: bt / s };
}
/* los goles que espera el mercado de cada equipo: los que reproducen su 1X2 (y su Más/Menos si hay línea con precio) */
function ajustarGoles(t, linea, pOver, rho) {
  if (!t || !ok(t[0]) || !ok(t[1])) return null;
  const clave = linea === 1.5 ? 'o15' : linea === 2.5 ? 'o25' : linea === 3.5 ? 'o35' : null, usaTot = clave && ok(pOver);
  const err = (a, b) => { const d = distFut(a, b, rho); let e = (d.pL - t[0]) ** 2 + (d.pV - t[1]) ** 2; if (usaTot) e += (d[clave] - pOver) ** 2; return e; };
  let best = [1.4, 1.1], be = Infinity;
  for (let a = 0.2; a <= 4.6; a += 0.1) for (let b = 0.2; b <= 4.6; b += 0.1) { const e = err(a, b); if (e < be) { be = e; best = [a, b]; } }
  for (let paso = 0.05; paso >= 0.004; paso /= 2) {
    let mejoro = true;
    while (mejoro) {
      mejoro = false;
      for (const [da, db] of [[paso, 0], [-paso, 0], [0, paso], [0, -paso]]) {
        const a = best[0] + da, b = best[1] + db; if (a < 0.05 || b < 0.05) continue;
        const e = err(a, b); if (e < be - 1e-12) { be = e; best = [a, b]; mejoro = true; }
      }
    }
  }
  return { lamL: best[0], lamV: best[1], err: Math.sqrt(be), conTotal: !!usaTot };
}

/* ---------- utilidades de texto ---------- */
function num(x) { return (Math.round(x * 10) / 10).toString(); }
function linea(x) { return (x > 0 ? '+' : (x < 0 ? '−' : '')) + num(Math.abs(x)); }
function trioPrincipal(ps) { for (const k of PRIOR) if (ps[k]) return { k: k, t: ps[k] }; return null; }
function mezclaLinea(m, o, dep, tipo) { if (solo(dep, tipo)) return ok(m) ? m : (dep === 'futbol' && ok(o) ? o : null); if (ok(m) && ok(o)) return W_MERC * m + (1 - W_MERC) * o; return ok(m) ? m : (ok(o) ? o : null); }

/* agrega la jugada y su contraria; se queda con el lado que pasa de 50 % según p */
function par(out, pSi, oSi, mSi, si, no, nada50) {
  if (!ok(pSi) || (nada50 && Math.abs(pSi - 0.5) < 1e-6)) return;
  const usarSi = pSi >= 0.5, c = x => (ok(x) ? r3(usarSi ? x : 1 - x) : null), L = usarSi ? si : no;
  out.push({ t: L.t, g: L.g, e: L.e, p: r3(usarSi ? pSi : 1 - pSi), o: c(oSi), m: c(mSi) });
}

/* ---------- la lista de jugadas de un juego ----------
   dep: 'futbol' | 'nba' | 'nhl' | 'nfl' | 'mlb' | 'tenis'
   p:   el partido de ESPN (local, visita, lineas = total/toO/toU/spread/spH/spA)
   ps:  los competidores ya calculados ([L, A, D]): mercado, modelo, ova, consenso, mezcla…
   lm:  líneas del Modelo OVA: { over(L) → P(Más), cubre(l) → P(el local cubre su línea l), normal: {pm, sM, pt, sT, pCover} } (o null)
   fut: fútbol, la distribución del Modelo OVA { o15, o25, o35, btts } (o null) */
function calcular(dep, p, ps, lm, fut, rho) {
  const out = [], P = trioPrincipal(ps || {}); if (!P) return out;
  const tP = P.t, tO = ps.modelo || null, tM = ps.mercado || ps.polymarket || null, emp = dep === 'futbol';
  const fav = tP[0] >= tP[1] ? 0 : 1, nom = fav === 0 ? p.local : p.visita, rival = fav === 0 ? p.visita : p.local, lado = fav === 0 ? 'L' : 'A';
  // 1) gane del favorito
  if (ok(tP[fav])) out.push({ t: 'Gana ' + nom, g: 'res', e: { x: 'res', s: lado }, p: r3(tP[fav]), o: tO ? r3(tO[fav]) : null, m: tM ? r3(tM[fav]) : null });
  // 2) fútbol: favorito o empate
  if (emp && ok(tP[fav] + tP[2])) out.push({ t: nom + ' o empate', g: 'res', e: { x: 'res', s: lado + 'D' }, p: r3(tP[fav] + tP[2]), o: tO ? r3(tO[fav] + tO[2]) : null, m: tM ? r3(tM[fav] + tM[2]) : null });
  const ln = p.lineas || {};
  if (emp) {
    // 3) goles: Modelo OVA (sus marcadores) y mercado (los goles que reproducen su 1X2 y su Más/Menos)
    const lt = isFinite(ln.total) ? ln.total : null, pOverM = lt ? sinMargen(ln.toO, ln.toU) : null;
    const aj = tM ? ajustarGoles(tM, lt, pOverM, rho) : null, dm = aj ? distFut(aj.lamL, aj.lamV, rho) : null, dO = fut || null;
    [1.5, 2.5, 3.5].forEach(L => {
      const k = 'o' + String(L).replace('.', ''), o = dO ? dO[k] : null, m = dm ? dm[k] : null;
      par(out, mezclaLinea(m, o, dep, 'gol'), o, m, { t: 'Más de ' + L + ' goles', g: 'gol', e: { x: 'tot', l: L, s: 'O' } }, { t: 'Menos de ' + L + ' goles', g: 'gol', e: { x: 'tot', l: L, s: 'U' } });
    });
    const ob = dO ? dO.btts : null, mb = dm ? dm.btts : null;
    par(out, mezclaLinea(mb, ob, dep, 'gol'), ob, mb, { t: 'Ambos anotan', g: 'gol', e: { x: 'btts', s: 'S' } }, { t: 'No anotan los dos', g: 'gol', e: { x: 'btts', s: 'N' } });
    return out;
  }
  if (dep === 'tenis') return out;
  const U = UNIDAD[dep] || 'puntos';
  // 4) total en la línea de la casa
  if (isFinite(ln.total) && ln.total > 0) {
    const m = sinMargen(ln.toO, ln.toU), o = lm && lm.over ? lm.over(ln.total) : null;
    par(out, mezclaLinea(m, o, dep, 'tot'), o, m, { t: 'Más de ' + num(ln.total) + ' ' + U, g: 'lin', e: { x: 'tot', l: ln.total, s: 'O' } }, { t: 'Menos de ' + num(ln.total) + ' ' + U, g: 'lin', e: { x: 'tot', l: ln.total, s: 'U' } }, solo(dep, 'tot'));
  }
  // 5) hándicap en la línea de la casa (en NHL y MLB es el ±1.5)
  if (isFinite(ln.spread) && ln.spread !== 0) {
    const l = ln.spread, m = sinMargen(ln.spH, ln.spA), o = lm && lm.cubre ? lm.cubre(l) : null;
    par(out, mezclaLinea(m, o, dep, 'han'), o, m, { t: p.local + ' ' + linea(l), g: 'lin', e: { x: 'han', l: l, s: 'H' } }, { t: p.visita + ' ' + linea(-l), g: 'lin', e: { x: 'han', l: l, s: 'A' } }, solo(dep, 'han'));
  }
  // 6) NBA y NFL: línea alterna más segura (el total más bajo/alto y el no favorito con más puntos)
  const A = ALT[dep];
  if (A) {
    const N = lm && lm.normal, sM = N ? N.sM : A.sM, sT = N ? N.sT : A.sT;
    if (isFinite(ln.total) && ln.total > 0) {
      const pOm = sinMargen(ln.toO, ln.toU), muM = ok(pOm) ? ln.total + sT * probit(pOm) : null;
      const pm = mezclaLinea(pOm, lm && lm.over ? lm.over(ln.total) : null, dep, 'tot');
      if (ok(pm)) {
        const arriba = pm >= 0.5, L2 = arriba ? ln.total - A.tot : ln.total + A.tot;
        const m = muM !== null ? 1 - Phi((L2 - muM) / sT) : null, o = lm && lm.over ? lm.over(L2) : null;
        par(out, mezclaLinea(m, o, dep, 'tot'), o, m, { t: 'Más de ' + num(L2) + ' ' + U + ' (alterna)', g: 'lin', e: { x: 'tot', l: L2, s: 'O' } }, { t: 'Menos de ' + num(L2) + ' ' + U + ' (alterna)', g: 'lin', e: { x: 'tot', l: L2, s: 'U' } });
      }
    }
    if (isFinite(ln.spread) && ln.spread !== 0) {
      const l = ln.spread, sC = A.sMm || sM, pc = sinMargen(ln.spH, ln.spA), pG = tM && tM[0] > 0.02 && tM[0] < 0.98 ? tM[0] : null,
        muM = ok(pc) ? (pG !== null ? (1 - PESO_GANE) * -l + PESO_GANE * sC * probit(pG) : -l + sC * probit(pc)) : null;
      // el no favorito según la línea: si el local da puntos (l < 0) el no favorito es la visita
      const l2 = l < 0 ? l - A.han : l + A.han;     // la línea del local con 6-7 puntos más para el no favorito (−5.5 → −11.5: la visita +11.5)
      const m = muM !== null ? 1 - Phi((-l2 - muM) / sC) : null, o = lm && lm.cubre ? lm.cubre(l2) : null, pH = mezclaLinea(m, o, dep, 'han');
      if (ok(pH)) {
        const visDog = l < 0;
        out.push({ t: (visDog ? p.visita + ' ' + linea(-l2) : p.local + ' ' + linea(l2)) + ' (alterna)', g: 'lin', e: { x: 'han', l: l2, s: visDog ? 'A' : 'H' },
          p: r3(visDog ? 1 - pH : pH), o: ok(o) ? r3(visDog ? 1 - o : o) : null, m: ok(m) ? r3(visDog ? 1 - m : m) : null });
      }
    }
  }
  return out;
}

/* ---------- calificar con el marcador final: 1 pegó, 0 no, null no cuenta (línea exacta) ---------- */
function calificarJugada(e, res, gl, gv) {
  if (!e || res === 'X' || res == null) return null;
  if (e.x === 'res') return e.s.indexOf(res) >= 0 ? 1 : 0;
  if (gl == null || gv == null) return null;
  if (e.x === 'tot') { const t = gl + gv; if (t === e.l) return null; return (t > e.l) === (e.s === 'O') ? 1 : 0; }
  if (e.x === 'btts') return ((gl > 0 && gv > 0) === (e.s === 'S')) ? 1 : 0;
  if (e.x === 'han') { const x = gl - gv + e.l; if (x === 0) return null; return (x > 0) === (e.s === 'H') ? 1 : 0; }
  return null;
}

/* ---------- ¿Pega lo que dice? por tramos ---------- */
const TRAMOS = [[0, 0.5], [0.5, 0.6], [0.6, 0.7], [0.7, 0.8], [0.8, 0.9], [0.9, 1.01]];
function caja() { return { n: 0, w: 0, e: 0 }; }
function sumar(c, p, r) { c.n++; c.w += r; c.e += p; }
function resumen(items) {
  const out = {}, nuevo = () => ({ n: 0, w: 0, e: 0, tramos: TRAMOS.map(t => ({ a: t[0], b: t[1], n: 0, w: 0, e: 0 })), grupos: { res: caja(), gol: caja(), lin: caja() }, choque: { n: 0, w: 0, so: 0, sm: 0 } });
  (items || []).forEach(it => {
    if (!it || !it.jg || !it.res || it.res === 'X') return;
    [it.dep, 'todos'].forEach(k => {
      const R = out[k] || (out[k] = nuevo());
      it.jg.forEach(j => {
        if (j.r !== 0 && j.r !== 1) return;
        sumar(R, j.p, j.r);
        const T = R.tramos.find(t => j.p >= t.a && j.p < t.b); if (T) sumar(T, j.p, j.r);
        if (R.grupos[j.g]) sumar(R.grupos[j.g], j.p, j.r);
        if (ok(j.o) && ok(j.m) && Math.abs(j.o - j.m) >= ALERTA) { R.choque.n++; R.choque.w += j.r; R.choque.so += j.o; R.choque.sm += j.m; }
      });
    });
  });
  const redondo = c => { c.e = r3(c.e); return c; };
  Object.values(out).forEach(R => { redondo(R); R.tramos.forEach(redondo); Object.values(R.grupos).forEach(redondo); R.choque.so = r3(R.choque.so); R.choque.sm = r3(R.choque.sm); });
  return out;
}
/* lo que va en liga.json → proximos[].jg (sin el cómo se califica): [texto, grupo, p, o, m] */
function compacta(jg) { return (jg || []).map(j => [j.t, j.g, j.p, j.o, j.m]); }

module.exports = { calcular, calificarJugada, resumen, compacta, distFut, ajustarGoles, probit, Phi, sinMargen, ALERTA, W_MERC, SOLO_MERC, TRAMOS, PRIOR };
