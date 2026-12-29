'use strict';
/* ===================================================================
   OVA · LIGA DE MODELOS (corre en GitHub Actions cada 30 minutos: .github/workflows/liga.yml). No gasta OddsPapi.

   La idea: en vez de una sola fórmula, varios «modelos» pronostican cada juego a la vez y se lleva la tabla de quién acierta.
   1) GUARDA, ANTES de que empiece cada juego, lo que dice cada competidor (se puede refrescar hasta el inicio, nunca después).
   2) CALIFICA solo con el resultado final de ESPN (3.5 h después del inicio; pospuesto/cancelado o 8 días sin dato = no cuenta).
      Fútbol SIEMPRE a 90 minutos: en copas con prórroga o penales cuentan solo los goles hasta el 90 (sin ese dato, no cuenta).
   3) ASCIENDE: el titular de cada deporte es el que se muestra primero. Un suplente le quita el puesto solo si, en los juegos
      donde ESCOGEN DISTINTO, le gana claramente (20+ duelos y z ≥ 2.5). Hasta el 16-dic-2026 pedía 1.645, pero como se mira en cada vuelta,
      un suplente igual de bueno subía por suerte 1 de cada 5 veces en 100 duelos; con 2.5, unas 4 de cada 100 (simulado).
   4) MAPA DE CONFIANZA: con lo calificado del titular, cuánto acierta por zona (franja de 5 puntos del % y si el pick es
      local, visita o empate). Con menos de 30 juegos en la zona se dice que todavía no dice nada.

   Competidores (cada uno solo donde hay dato):
     ova          lo que muestra la app en NBA, NHL y NFL: el mercado manda y el modelo pesa 5% (LAM_M); sin mercado, el modelo.
     modelo       el modelo propio de OVA: NBA (el <script id="modelo"> de nba.html, restando las bajas «Out» con valores-nba.json y
                  nutrido con el BPI de ESPN, 0.70: igual que prediccion() de la app),
                  NHL (modelo-nhl.js, con tiros a puerta), NFL (modelo-nfl.js nutrido con el FPI de ESPN, 0.80, como la app),
                  fútbol (el Dixon-Coles v4 de futbol.html: en las 5 ligas ajustado igual que el teléfono con 2 temporadas + la actual;
                  Champions con fuerza-copas.json; copas de cada país con fuerza-nacional.json, como torneos.js),
                  tenis (Elo general + superficie de ratings-tenis.json, como tenis.js).
     modelo-goles NHL sin tiros a puerta (Ws = 0): RETIRADO el 26-nov-2026 (nunca ganó; el nombre queda para los juegos viejos).
     modelo-solo  NBA y NFL sin el pronóstico de ESPN.
     modelo-viajes NBA: el modelo OVA (con BPI) más viajes y altura: Denver/Utah de local, km recorridos desde el juego anterior,
                  husos horarios cruzados, días de descanso y 3 juegos en 4 noches. Pesos ajustados con temporadas ya jugadas
                  (y medidos en la otra: liga.json → mediciones.nba_viajes).
     modelo-descanso fútbol: el Dixon-Coles de OVA más el cansancio: días desde el último partido de cada equipo contando
                  Europa y copas (archivo propio). Peso ajustado en una temporada y medido en la otra (mediciones.futbol_descanso).
     modelo-once  fútbol, 5 ligas: el modelo OVA más lo que valen en el mercado los 11 que arrancan, cuando ESPN publica la alineación
                  (la última hora). Medido: docs/MEDICION-VALOR-ONCE-FUTBOL-2026-12.md. Solo compite: ni mezcla, ni consenso, ni titular.
     muse         la IA de Meta lee el partido SIN ver el precio (scripts/muse.js, rama muse). Récord aparte: no entra a nada más.
     modelo-xg    fútbol, 5 ligas: el modelo OVA con mitad goles y mitad xG (scripts/peligro.js, rama «peligro»). Medido: docs/MEDICION-PELIGRO-2026-12.md.
                  Solo compite: ni mezcla, ni consenso, ni titular.
     modelo-epa   NFL: el modelo OVA (con FPI) más el EPA por jugada de ataque y defensa de cada equipo (jugada a jugada de nflverse,
                  gratis). Peso ajustado en una temporada y medido en la otra (mediciones.nfl_epa).
     modelo-afinado el modelo OVA con las constantes que pasaron la fábrica de los domingos (scripts/fabrica.js), si alguna pasó.

   TOTALES Y HÁNDICAP (desde el 21-nov-2026): con la línea de ESPN (DraftKings) de cada juego se guarda también, antes del juego,
   la probabilidad del Más (total) y de que el local cubra (hándicap) según el mercado (sin margen) y según el Modelo OVA:
   NBA y NFL con su margen/total normal (NBA con bajas y BPI, NFL con FPI: el margen sale de la misma probabilidad mezclada),
   NHL con su distribución de goles (puck line ±1.5) y fútbol con el Dixon-Coles (solo total 1.5 / 2.5 / 3.5).
   Se califica con el marcador final (línea exacta = no cuenta) y se lleva la tabla y los duelos Modelo contra Mercado.
     mercado      moneyline de ESPN (DraftKings) sin margen; en fútbol el 1X2.
     espn         el pronóstico público de ESPN (BPI en NBA, FPI en NFL).
     polymarket   precio de Polymarket (rama «pred»), sin el margen.
     consenso     promedio (en logit) de los que haya: mercado, espn, polymarket y modelo. Necesita 2 o más.
     nfelo        NFL: el modelo público nfelo (github.com/greerreNFL/nfelo, output_data/prediction_tracker.csv, se actualiza solo).
     clubelo      fútbol: los pronósticos 1X2 de ClubElo, leídos de su página clubelo.com/Fixtures (la API api.clubelo.com
                  se cayó el 21-nov-2026; la página sigue viva y trae los juegos de hoy y mañana con su 1, X y 2).
     tennisabstract tenis: el Elo por superficie de Tennis Abstract (Jeff Sackmann, informes semanales de la ATP y la WTA).
     mezcla       la mezcla que aprende sola: promedio de los competidores con pesos que se ajustan (mínima pérdida logarítmica) SOLO
                  con juegos ya calificados de ese deporte. Arranca cuando hay 150 calificados; se reajusta en cada vuelta.

   Archivos (rama «liga»): liga-registro.json (todo lo guardado), liga.json (resumen que leen las apps) y liga-hist.json
   (archivo propio de resultados de NBA y de las 5 ligas para correr los modelos; se arma solo, por meses, y se completa en varias vueltas).
   Lee además historia.json (scripts/historia_liga.js, todos los días): cuánto acertó el favorito por zona con miles de juegos ya jugados,
   y lo copia en liga.json → historia para que la línea 🏆 diga algo mientras la liga en vivo junta sus 30 juegos por zona.
   Uso: node scripts/liga.js <carpeta con la rama liga> [<carpeta con la rama pred>]
   =================================================================== */
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..');
const AR = require('../autoregistro.js');
const US = require('../usdeporte.js');            // parseOdds: total y hándicap de ESPN, igual que las apps
const MUSE = require('./muse.js');                // la IA de Meta como competidor aparte (rama muse, muse.json)
const ONCE = require('./once_futbol.js');         // valor del once titular (fútbol)
const PUB = require('../publico.js');
const J = require('./jugadas.js');                // 📋 Lo más probable: todas las jugadas de cada juego y si pegan lo que dicen            // margenDe: el margen que da una probabilidad (mezcla con ESPN)           // lineaEspn, trio, norm: las mismas funciones que usa el teléfono

const ESPN = 'https://site.api.espn.com/apis/site/v2/sports/';
const CORE = 'https://sports.core.api.espn.com/v2/sports/';
const H = 3600e3, D = 864e5;
const REGLAS = { ASCENSO_MIN: 20, ASCENSO_Z: 2.5, CONF_MIN: 30, HORAS_RES: 3.5, DIAS_MAX: 8, fijadas: '2026-12-16' };
const LAM_M = 0.05;                                 // peso del modelo cuando hay mercado (NHL y NFL, usdeporte.js / nba.html)
const W_FPI = 0.80;                                 // peso del FPI en la NFL (publico.js)
const W_BPI = 0.70;                                 // peso del BPI en la NBA (publico.js)

const FUT = ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'uefa.champions', 'uefa.europa', 'uefa.europa.conf',
  'eng.fa', 'ger.dfb_pokal', 'ita.coppa_italia', 'fra.coupe_de_france', 'esp.copa_del_rey'];
const DEPS = {
  nba: { nombre: 'NBA', rutas: ['basketball/nba'], core: 'basketball/leagues/nba', horiz: 36 * H, titular0: 'ova', pred: 'nba' },
  nhl: { nombre: 'NHL', rutas: ['hockey/nhl'], horiz: 36 * H, titular0: 'ova', pred: 'nhl' },
  nfl: { nombre: 'NFL', rutas: ['football/nfl'], core: 'football/leagues/nfl', horiz: 7 * D, titular0: 'ova', pred: 'nfl', sinFecha: true },
  mlb: { nombre: 'MLB', rutas: ['baseball/mlb'], horiz: 36 * H, titular0: 'mercado', pred: 'mlb' },
  futbol: { nombre: 'Fútbol', rutas: FUT.map(l => 'soccer/' + l), horiz: 36 * H, titular0: 'mercado', pred: 'futbol', empate: true },
  tenis: { nombre: 'Tenis', rutas: ['tennis/atp', 'tennis/wta'], horiz: 36 * H, titular0: 'modelo' },
};
const NOMBRES = {
  ova: 'OVA (lo que muestra la app)', modelo: 'Modelo OVA', 'modelo-goles': 'Modelo OVA sin tiros', 'modelo-solo': 'Modelo OVA sin ESPN',
  mercado: 'Mercado', espn: 'ESPN', polymarket: 'Polymarket', consenso: 'Consenso',
  nfelo: 'nfelo', clubelo: 'ClubElo', tennisabstract: 'Tennis Abstract',
  mezcla: 'Mezcla que aprende', 'modelo-viajes': 'Modelo OVA + viajes y altura', 'modelo-descanso': 'Modelo OVA + cansancio', 'modelo-epa': 'Modelo OVA + EPA', 'modelo-once': 'Modelo OVA + once', 'modelo-xg': 'Modelo OVA + xG', muse: 'Muse (IA de Meta)', 'modelo-afinado': 'Modelo OVA afinado (fábrica)',
};
let LES_NBA = null;   // {idEquipo: [nombres «Out»]} de la rama datos (lesiones-nba.json), para restar las bajas como nba.html
let FAB = null;   // fabrica.json (scripts/fabrica.js): constantes que pasaron la fábrica, por deporte

/* ---------- utilidades puras ---------- */
const clamp = p => Math.min(Math.max(p, 1e-4), 1 - 1e-4);
const logit = p => Math.log(clamp(p) / (1 - clamp(p)));
const sig = z => 1 / (1 + Math.exp(-z));
const r3 = x => Math.round(x * 1000) / 1000;
const pad2 = n => (n < 10 ? '0' : '') + n;
function ymdUTC(ts) { const d = new Date(ts); return d.getUTCFullYear() + pad2(d.getUTCMonth() + 1) + pad2(d.getUTCDate()); }
function valido(p) { return typeof p === 'number' && isFinite(p) && p > 0.005 && p < 0.995; }
/* probabilidades como [L, A, D] (D = 0 fuera del fútbol); null si no suman 1 */
function arr(L, A, Dr) {
  if (!valido(L) || !valido(A)) return null;
  const d = (typeof Dr === 'number' && Dr > 0 && Dr < 1) ? Dr : 0, s = L + A + d;
  if (!(s > 0.96 && s < 1.04)) return null;
  return [r3(L / s), r3(A / s), r3(d / s)];
}
const deLocal = p => valido(p) ? arr(p, 1 - p) : null;
function pickDe(p) { const i = p[2] > p[0] && p[2] > p[1] ? 2 : (p[0] >= p[1] ? 0 : 1); return { i: i, lado: 'LAD'[i], p: p[i] }; }
const LADO = { L: 'local', A: 'visita', D: 'empate' };
/* zona = franja de 5 puntos + de qué lado es el favorito. En TENIS no hay local: «L» es solo el que ESPN pone primero, así que va la franja
   sola (partirla en dos hacía tardar el doble en llegar a 30 juegos). */
function zonaDe(pk, dep) {
  const lo = Math.min(Math.floor(pk.p * 20 + 1e-9) * 5, 85);
  return (lo >= 85 ? '85%+' : lo + '-' + (lo + 5) + '%') + (dep === 'tenis' ? '' : ' · ' + LADO[pk.lado]);
}
/* mismo equipo aunque se escriba distinto («Nets» ≈ «Brooklyn Nets», «Manchester City FC» ≈ «Manchester City») */
const PARAR = { fc: 1, cf: 1, afc: 1, sc: 1, de: 1, del: 1, la: 1, el: 1, the: 1, club: 1, ac: 1, as: 1, ud: 1, cd: 1 };
function tokens(n) {
  let t = String(n == null ? '' : n).toLowerCase();
  try { t = t.normalize('NFD').replace(/[̀-ͯ]/g, ''); } catch (e) { }
  return t.replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w && !PARAR[w]);
}
function mismo(a, b) {
  const ta = tokens(a), tb = tokens(b); if (!ta.length || !tb.length) return false;
  const c = ta.length <= tb.length ? ta : tb, l = ta.length <= tb.length ? tb : ta;
  return c.every(w => l.indexOf(w) >= 0);
}
function consenso(ps) {
  const v = ps.filter(Boolean); if (v.length < 2) return null;
  const con = v[0][2] > 0;
  if (!con) return deLocal(sig(v.reduce((s, p) => s + logit(p[0]), 0) / v.length));
  const m = [0, 1, 2].map(i => v.reduce((s, p) => s + p[i], 0) / v.length);
  return arr(m[0], m[1], m[2]);
}

/* ---------- partidos de ESPN (equipos y tenis) ---------- */
/* Fútbol de copa que siguió en prórroga o penales: el 1X2, los goles y lo que dicen los competidores son a 90 minutos, pero el marcador
   de ESPN trae también los goles de la prórroga. Se cuentan los goles hasta el 90 (90'+4' vale), igual que a90() de tiempo.js.
   null = los goles de ESPN no cuadran con el marcador: ese partido no se puede calificar a 90. */
function marcador90(c, hId, aId, hs, as) {
  const t = { [hId]: 0, [aId]: 0 }, o = { [hId]: 0, [aId]: 0 };
  (c.details || []).forEach(d => {
    if (!d.scoringPlay || d.shootout) return;
    const q = String((d.team || {}).id), m = /^(\d+)/.exec(String((d.clock || {}).displayValue || ''));
    if (!(q in t) || !m) return;
    t[q]++; if (+m[1] <= 90) o[q]++;
  });
  return t[hId] === hs && t[aId] === as ? [o[hId], o[aId]] : null;
}
const esExtra = (st, per) => /AET|PEN|EXTRA|SHOOTOUT|OVERTIME/.test(st.name || '') || per > 2;
/* los 11 partidos de copa calificados con la prórroga antes del 17-dic-2026 (revisados uno por uno en ESPN): marcador a los 90 */
const A90 = { 401936422: [0, 0], 401936408: [3, 3], 401936412: [1, 1], 401936403: [4, 4], 401936404: [0, 0], 401932936: [3, 3], 401933798: [2, 2],
  401933794: [2, 2], 401933815: [0, 0], 401936421: [0, 0], 401933791: [2, 2] };
function corregir90(reg) {
  let n = 0;
  Object.keys(A90).forEach(ext => {
    const it = reg.items['futbol|' + ext]; if (!it || !it.res || it.res === 'X' || it.a90) return;
    it.gf = [it.gl, it.gv]; it.gl = A90[ext][0]; it.gv = A90[ext][1]; it.a90 = 1;
    it.res = it.gl > it.gv ? 'L' : (it.gv > it.gl ? 'A' : 'D');
    if (it.mk) ['tot', 'han'].forEach(tp => { if (it.mk[tp]) it.mk[tp].res = resultadoMercado(tp, it.mk[tp].l, it.gl, it.gv); });
    if (it.jg) it.jg.forEach(j => { j.r = J.calificarJugada(j.e, it.res, it.gl, it.gv); });
    n++;
  });
  return n;
}
function partidosDe(j, dep, ruta) {
  const out = [];
  ((j && j.events) || []).forEach(e => {
    const comps = [];
    (e.competitions || []).forEach(c => comps.push({ c: c, tour: null }));
    (e.groupings || []).forEach(g => {
      const slug = (g.grouping && g.grouping.slug) || '';
      const tour = slug === 'mens-singles' ? 'a' : (slug === 'womens-singles' ? 'w' : null);
      if (tour) (g.competitions || []).forEach(c => comps.push({ c: c, tour: tour, ev: e }));
    });
    comps.forEach(({ c, tour }) => {
      const cs = c.competitors || []; if (cs.length !== 2) return;
      const st = (c.status && c.status.type) || (e.status && e.status.type) || {};
      const ts = Date.parse(c.date || c.startDate || e.date); if (!isFinite(ts)) return;
      let h, a;
      if (dep === 'tenis') { const o = cs.slice().sort((x, y) => (x.order || 0) - (y.order || 0)); h = o[0]; a = o[1]; }
      else { h = cs.find(x => x.homeAway === 'home'); a = cs.find(x => x.homeAway === 'away'); }
      if (!h || !a) return;
      const nom = x => (x.team && x.team.displayName) || (x.athlete && (x.athlete.displayName || x.athlete.fullName)) || '';
      const sc = x => { const v = x.score && typeof x.score === 'object' ? x.score.value : x.score; const n = parseFloat(v); return isFinite(n) ? n : null; };
      if (/^(tbd|tba|bye|qualifier|por definir)?$/i.test(nom(h).trim()) || /^(tbd|tba|bye|qualifier|por definir)?$/i.test(nom(a).trim())) return;
      const per = +((c.status && c.status.period) || (e.status && e.status.period) || 0);
      const extra = dep === 'futbol' && st.completed === true && esExtra(st, per);
      const m90 = extra ? marcador90(c, String((h.team && h.team.id) || h.id || ''), String((a.team && a.team.id) || a.id || ''), sc(h), sc(a)) : null;
      out.push({
        extra: extra, sin90: extra && !m90, final: extra ? [sc(h), sc(a)] : null,
        ext: String(dep === 'tenis' ? c.id : e.id), ruta: ruta, ts: ts, estado: st.state || '', fin: st.completed === true,
        anulado: /POSTPONED|CANCELED|CANCELLED|ABANDONED|SUSPENDED|FORFEIT|WALKOVER|RETIRED/i.test(st.name || ''),
        local: nom(h), visita: nom(a), hAb: (h.team && h.team.abbreviation) || '', aAb: (a.team && a.team.abbreviation) || '', hId: String((h.team && h.team.id) || h.id || ''), aId: String((a.team && a.team.id) || a.id || ''),
        hRk: (h.curatedRank && h.curatedRank.current) || 0, aRk: (a.curatedRank && a.curatedRank.current) || 0,
        hs: m90 ? m90[0] : sc(h), as: m90 ? m90[1] : sc(a), hGano: h.winner === true, aGano: a.winner === true, tour: tour,
        neutral: c.neutralSite === true, evNombre: e.name || '', mj: !!e.major, ronda: (c.round && c.round.displayName) || '',
        mercado: dep === 'tenis' ? null : (function () { const k = AR.lineaEspn(c); return k ? arr(k.L, k.A, k.D) : null; })(),
        lineas: dep === 'tenis' ? null : (function () { try { return US.parseOdds(c); } catch (e) { return null; } })(),
      });
    });
  });
  return out;
}
/* resultado: 'L', 'A', 'D' (empate, solo fútbol), 'X' (no cuenta) o null (todavía no) */
function resultadoDe(p, dep) {
  if (!p) return null;
  if (p.anulado) return 'X';
  if (!p.fin) return null;
  if (dep === 'tenis') return p.hGano && !p.aGano ? 'L' : (p.aGano && !p.hGano ? 'A' : 'X');
  if (p.hs == null || p.as == null) return null;
  if (dep === 'futbol' && p.sin90) return 'X';               // hubo prórroga y no se sabe cómo iba a los 90: no cuenta
  if (p.hs > p.as) return 'L';
  if (p.as > p.hs) return 'A';
  return dep === 'futbol' ? 'D' : 'X';
}

/* ---------- modelos propios ---------- */
const unpack = r => ({ id: String(r[0]), ts: r[1], h: String(r[2]), a: String(r[3]), hs: r[4], as: r[5], ty: r[6], so: !!(r[7] & 1), ot: !!(r[7] & 2), neutral: !!(r[7] & 4), indoor: !!(r[7] & 8), sh: r[9] == null ? null : r[9], sa: r[10] == null ? null : r[10] });
function modelosUS(dep) {
  try {
    const M = require('../modelo-' + dep + '.js');
    const hist = JSON.parse(fs.readFileSync(path.join(RAIZ, 'hist-' + dep + '.json'), 'utf8'));
    const juegos = hist.g.map(unpack).filter(g => g.hs != null && g.as != null).sort((a, b) => a.ts - b.ts);
    const P = Object.assign({}, M.PDEF), S = M.correr(juegos, P);
    const ult = {}; juegos.forEach(g => { const k = M.dayKey(g.ts); ult[g.h] = k; ult[g.a] = k; });
    const fc = FAB && FAB.deportes && FAB.deportes[dep] && FAB.deportes[dep].mejor ? FAB.deportes[dep].mejor.cambios : null;
    const PF = fc ? Object.assign({}, M.PDEF, fc) : null, SF = PF ? M.correr(juegos, PF) : null;
    return function (p) {
      if (!p.hId || !p.aId || !(S.m && (p.hId in S.m) && (p.aId in S.m))) return null;
      const g = { h: p.hId, a: p.aId, ts: p.ts, neutral: p.neutral, adjH: 0, adjA: 0 }, dk = M.dayKey(p.ts), o = {};
      if (dep === 'nhl') {
        const prN = M.predecir(S, P, g, { dH: ult[p.hId], dA: ult[p.aId] });
        o.modelo = prN.pH;
        o._lin = { tipo: 'nhl', over: L => { const r = M.pOver(prN.D, L); return r.p < 1 ? r.w / (1 - r.p) : null; }, cubre: Sp => { const r = M.pCoverM(prN.D, Sp); return r.p < 1 ? r.w / (1 - r.p) : null; } };
        /* modelo-goles (sin tiros) retirado el 26-nov-2026: nunca ganó en la liga (56% de aciertos, el peor de NHL) */
        if (SF) o['modelo-afinado'] = M.predecir(SF, PF, g, { dH: ult[p.hId], dA: ult[p.aId] }).pH;
      } else {
        const gH = ult[p.hId] === undefined ? undefined : dk - ult[p.hId], gA = ult[p.aId] === undefined ? undefined : dk - ult[p.aId];
        const prF = M.predecir(S, P, g, { gH: gH, gA: gA });
        o['modelo-solo'] = prF.pH;
        o._lin = { tipo: 'normal', pm: prF.pm, sM: prF.sM, pt: prF.pt, sT: prF.sT, pML: M.pML, pCover: M.pCover };
        if (SF) o['modelo-afinado-solo'] = M.predecir(SF, PF, g, { gH: gH, gA: gA }).pH;
      }
      return o;
    };
  } catch (e) { console.log(dep + ': modelo no disponible · ' + e.message); return null; }
}
function modeloTenis() {
  try {
    const T = require('../modelo-tenis.js'), R = JSON.parse(fs.readFileSync(path.join(RAIZ, 'ratings-tenis.json'), 'utf8'));
    function jugador(id, nombre, rk, tour) {
      const r = R.jug && R.jug[id], P = R.params && R.params[tour], largo = (R.largo && R.largo[id]) || null;
      if (r) return { id, largo, nombre: r[0] || nombre, all: r[3], sup: { H: r[4], C: r[5], G: r[6] }, n: r[7], nS: { H: r[8], C: r[9], G: r[10] }, rk: rk || r[11], forma: r[13] || '', pico: r[14] || r[3], conocido: true };
      const e = (P && P.prior && P.prior.usar !== false) ? T.prior(rk, P.prior) : (rk ? T.prior(rk) : 1500);
      return { id, largo, nombre, all: e, sup: { H: e, C: e, G: e }, n: 0, nS: { H: 0, C: 0, G: 0 }, rk: rk || 0, forma: '', conocido: false };
    }
    return function (p) {
      const P = (R.params && R.params[p.tour]) || { w: 0.25 }, sup = T.superficie(p.evNombre, p.ts);
      const A = jugador(p.hId, p.local, p.hRk, p.tour), B = jugador(p.aId, p.visita, p.aRk, p.tour);
      let pm = T.ajustar(T.probElo(T.rating(A, sup, P.w), T.rating(B, sup, P.w)), T.rasgos(A, B), P.aj);
      pm = T.conBase(pm, A.largo, B.largo, sup, P.larga, p.ts);   // Challengers e ITF, igual que tenis.js
      if (p.mj && p.tour === 'a' && P.bo5 === true && !/qualif/i.test(p.ronda || '')) { const d = T.ventaja(pm, 0.63, 0.63); pm = T.pMatchRapido(0.63 + d, 0.63 - d, 5); }
      return { modelo: pm };
    };
  } catch (e) { console.log('tenis: modelo no disponible · ' + e.message); return null; }
}

/* ---------- archivo propio de resultados (NBA y las 5 ligas) ---------- */
const ARCHIVO = {
  'basketball/nba': ahora => { const d = new Date(ahora - 10 * H), y = d.getUTCFullYear(), s = d.getUTCMonth() >= 7 ? y : y - 1; return Date.UTC(s - 2, 9, 1); },
};
const FUT_DESCANSO = ['uefa.champions', 'uefa.europa', 'uefa.europa.conf', 'eng.fa', 'eng.league_cup', 'esp.copa_del_rey', 'ita.coppa_italia', 'ger.dfb_pokal', 'fra.coupe_de_france'];
['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1'].concat(FUT_DESCANSO).forEach(l => {   // las copas y Europa solo sirven para contar el descanso
  ARCHIVO['soccer/' + l] = ahora => { const d = new Date(ahora); return Date.UTC(d.getUTCFullYear() - (d.getUTCMonth() < 6 ? 1 : 0) - 2, 7, 1); };   // 1 de agosto, 2 temporadas atrás (futbol.html)
});
function mesesDesde(ini, ahora) {
  const out = []; let d = new Date(ini);
  while (d.getTime() <= ahora) {
    const y = d.getUTCFullYear(), m = d.getUTCMonth(), a = Date.UTC(y, m, 1), b = Date.UTC(y, m + 1, 0);
    out.push({ k: y + pad2(m + 1), a: ymdUTC(Math.max(a, ini)), b: ymdUTC(Math.min(b, ahora + D)), fin: b + D });
    d = new Date(Date.UTC(y, m + 1, 1));
  }
  return out;
}
/* juegos TERMINADOS de un scoreboard: [id, ts, idLocal, idVisita, nombreLocal, nombreVisita, gl, gv]; sin pretemporada ni All-Star */
function finalesDe(j) {
  const out = [];
  ((j && j.events) || []).forEach(e => {
    const c = e.competitions && e.competitions[0]; if (!c || !c.competitors) return;
    const h = c.competitors.find(x => x.homeAway === 'home'), a = c.competitors.find(x => x.homeAway === 'away');
    if (!h || !a || !h.team || !a.team) return;
    const st = (e.status && e.status.type) || (c.status && c.status.type) || {};
    const ty = parseInt(e.season && e.season.type, 10) || 2;
    if (ty === 1 || /all.?star|rising stars|celebrity/i.test((e.name || '') + (e.shortName || ''))) return;
    const sc = x => { const v = x.score && typeof x.score === 'object' ? x.score.value : x.score; const n = parseFloat(v); return isFinite(n) ? n : null; };
    const hs = sc(h), as = sc(a), ts = Date.parse(e.date);
    if (st.completed !== true || hs === null || as === null || !isFinite(ts)) return;
    out.push([String(e.id), ts, String(h.team.id), String(a.team.id), h.team.displayName || '', a.team.displayName || '', hs, as]);
  });
  return out;
}

/* NBA: el mismo <script id="modelo"> de nba.html (así lo prueba pruebas.js) */
/* sedes: lat, lon, huso (horas respecto a UTC, sin horario de verano) y si es en altura; por id de ESPN */
const NBA_SEDE = { 1: [33.757, -84.396, -5], 2: [42.366, -71.062, -5], 3: [29.949, -90.082, -6], 4: [41.881, -87.674, -6], 5: [41.496, -81.688, -5],
  6: [32.790, -96.810, -6], 7: [39.749, -105.008, -7, 1], 8: [42.341, -83.055, -5], 9: [37.768, -122.388, -8], 10: [29.751, -95.362, -6],
  11: [39.764, -86.155, -5], 12: [33.945, -118.341, -8], 13: [34.043, -118.267, -8], 14: [25.781, -80.188, -5], 15: [43.045, -87.917, -6],
  16: [44.980, -93.276, -6], 17: [40.683, -73.976, -5], 18: [40.751, -73.993, -5], 19: [28.539, -81.384, -5], 20: [39.901, -75.172, -5],
  21: [33.446, -112.071, -7], 22: [45.532, -122.667, -8], 23: [38.580, -121.500, -8], 24: [29.427, -98.438, -6], 25: [35.463, -97.515, -6],
  26: [40.768, -111.901, -7, 1], 27: [38.898, -77.021, -5], 28: [43.643, -79.379, -5], 29: [35.138, -90.051, -6], 30: [35.225, -80.839, -5] };
function km(a, b) {
  if (!a || !b) return 0;
  const R = 6371, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r;
  const x = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
/* rasgos de viaje de un juego, con lo que cada equipo hizo antes (ult = {equipo: [[dayKey, sedeId], ...]}) */
const VIAJE_K = ['altura', 'kmVisita', 'kmLocal', 'husoVisita', 'descanso', 'tres4'];
function rasgosViaje(g, dk, ult) {
  const sede = NBA_SEDE[g.h]; if (!sede || !NBA_SEDE[g.a]) return null;
  const prev = t => { const l = ult[t]; return l && l.length ? l[l.length - 1] : null; };
  const pA = prev(g.a), pH = prev(g.h);
  const desde = p => p ? NBA_SEDE[p[1]] : null;
  const kA = pA && dk - pA[0] <= 4 ? km(desde(pA), sede) / 1000 : 0, kH = pH && dk - pH[0] <= 4 ? km(desde(pH), sede) / 1000 : 0;
  const hA = pA && dk - pA[0] <= 4 && desde(pA) ? Math.abs(sede[2] - desde(pA)[2]) : 0;
  const des = t => { const p = prev(t); return p ? Math.min(dk - p[0], 4) : 4; };
  const en4 = t => (ult[t] || []).filter(x => dk - x[0] >= 1 && dk - x[0] <= 3).length >= 2 ? 1 : 0;
  return { altura: sede[3] ? 1 : 0, kmVisita: kA, kmLocal: kH, husoVisita: hA, descanso: des(g.h) - des(g.a), tres4: en4(g.a) - en4(g.h) };
}
/* mínimos cuadrados: error del modelo (puntos) ~ rasgos; sin intercepto (la localía ya está en el modelo) */
function mco(X, y, lam) {
  const k = X[0].length, A = Array.from({ length: k }, () => Array(k).fill(0)), b = Array(k).fill(0);
  X.forEach((x, n) => { for (let i = 0; i < k; i++) { b[i] += x[i] * y[n]; for (let j = 0; j < k; j++) A[i][j] += x[i] * x[j]; } });
  for (let i = 0; i < k; i++) A[i][i] += lam || 0;
  for (let c = 0; c < k; c++) {                                   // Gauss-Jordan
    let pv = c; for (let r = c + 1; r < k; r++) if (Math.abs(A[r][c]) > Math.abs(A[pv][c])) pv = r;
    [A[c], A[pv]] = [A[pv], A[c]]; [b[c], b[pv]] = [b[pv], b[c]];
    const d = A[c][c] || 1e-9; for (let j = c; j < k; j++) A[c][j] /= d; b[c] /= d;
    for (let r = 0; r < k; r++) if (r !== c) { const f = A[r][c]; for (let j = c; j < k; j++) A[r][j] -= f * A[c][j]; b[r] -= f * b[c]; }
  }
  return b;
}
/* bajas como nba.html (faltaValor): por cada jugador «Out» de los 8 regulares, VALN.c puntos de margen por punto de producción */
const normN = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]/g, '').replace(/\b(jr|sr|ii|iii|iv)\b/g, '').replace(/\s+/g, ' ').trim();
let VALN = null;
function ajusteBajas(hId, aId) {
  if (!LES_NBA) return 0;
  try { VALN = VALN || JSON.parse(fs.readFileSync(path.join(RAIZ, 'valores-nba.json'), 'utf8')); } catch (e) { return 0; }
  const falta = id => { const L = VALN.eq && VALN.eq[String(id)], fuera = new Set((LES_NBA[String(id)] || []).map(normN)); let v = 0; (L || []).forEach(q => { if (fuera.has(normN(q[1]))) v += q[2]; }); return v; };
  return VALN.c * (falta(aId) - falta(hId));
}
function modeloNBA(filas) {
  try {
    const nb = fs.readFileSync(path.join(RAIZ, 'nba.html'), 'utf8'), i0 = nb.indexOf('<script id="modelo">') + 20, mod = nb.slice(i0, nb.indexOf('</script>', i0)), N = {};
    new Function('N', 'module', mod + ';Object.assign(N,{PDEF,seasonOf,dayKey,correr,predecir,pML,sigmas,pCover});')(N, undefined);
    const games = (filas || []).filter(r => NBA_SEDE[r[2]] && NBA_SEDE[r[3]])     // fuera el All-Star y equipos de exhibición
      .map(r => ({ id: r[0], ts: r[1], h: r[2], a: r[3], hs: r[6], as: r[7] })).sort((x, y) => x.ts - y.ts);
    if (games.length < 300) { console.log('nba: archivo con pocos juegos todavía (' + games.length + '), el modelo espera'); return null; }
    const P = Object.assign({}, N.PDEF), ult = {}, hist = [];
    const fc = FAB && FAB.deportes && FAB.deportes.nba && FAB.deportes.nba.mejor ? FAB.deportes.nba.mejor.cambios : null;
    const PF = fc ? Object.assign({}, N.PDEF, fc) : null, SF = PF ? N.correr(games, PF) : null;
    const S = N.correr(games, P, (g, x) => {
      const dk = N.dayKey(g.ts), f = rasgosViaje(g, dk, ult);
      if (x.S.n > 400 && f) hist.push({ temp: N.seasonOf(g.ts), pm: x.pm, mar: x.mar, s: N.sigmas(x.S).sM, f: VIAJE_K.map(k => f[k]) });
      [g.h, g.a].forEach(t => { (ult[t] || (ult[t] = [])).push([dk, g.h]); if (ult[t].length > 6) ult[t].shift(); });
    });
    /* medición honesta: ajustar en una temporada y medir en la otra, en aciertos y pérdida logarítmica */
    const temps = [...new Set(hist.map(h => h.temp))].sort(), med = [];
    const medir = (tr, te) => {
      const A = hist.filter(h => h.temp === tr), B = hist.filter(h => h.temp === te); if (A.length < 300 || B.length < 150) return null;
      const w = mco(A.map(h => h.f), A.map(h => h.mar - h.pm), 50);
      let a0 = 0, a1 = 0, l0 = 0, l1 = 0;
      B.forEach(h => {
        const adj = h.f.reduce((t, v, i) => t + v * w[i], 0), gano = h.mar > 0;
        const p0 = N.pML(h.pm, h.s), p1 = N.pML(h.pm + adj, h.s);
        if ((p0 > 0.5) === gano) a0++; if ((p1 > 0.5) === gano) a1++;
        l0 -= Math.log(gano ? p0 : 1 - p0); l1 -= Math.log(gano ? p1 : 1 - p1);
      });
      return { ajuste: tr, medido: te, juegos: B.length, aciertosSin: +(100 * a0 / B.length).toFixed(2), aciertosCon: +(100 * a1 / B.length).toFixed(2),
        perdidaSin: +(l0 / B.length).toFixed(4), perdidaCon: +(l1 / B.length).toFixed(4) };
    };
    for (let i = 0; i < temps.length; i++) for (let j = 0; j < temps.length; j++) if (i !== j) { const m = medir(temps[i], temps[j]); if (m) med.push(m); }
    const wTodo = hist.length >= 300 ? mco(hist.map(h => h.f), hist.map(h => h.mar - h.pm), 50) : null;
    const pesosV = wTodo ? Object.fromEntries(VIAJE_K.map((k, i) => [k, +wTodo[i].toFixed(3)])) : null;
    const fn = function (p) {
      if (!(p.hId in S.m) || !(p.aId in S.m)) return null;
      const dk = N.dayKey(p.ts), lastDk = t => { const l = ult[t]; return l && l.length ? l[l.length - 1][0] : undefined; };
      const g = { h: p.hId, a: p.aId, ts: p.ts, neutral: p.neutral, adjH: ajusteBajas(p.hId, p.aId), adjA: 0 };
      const prB = N.predecir(S, P, g, { dH: lastDk(p.hId), dA: lastDk(p.aId) });
      const o = { 'modelo-solo': prB.pH, bajas: g.adjH, _lin: { tipo: 'normal', pm: prB.pm, sM: prB.sM, pt: prB.pt, sT: prB.sT, pML: N.pML, pCover: N.pCover } };
      if (SF) o['modelo-afinado-solo'] = N.predecir(SF, PF, g, { dH: lastDk(p.hId), dA: lastDk(p.aId) }).pH;
      const f = wTodo && !p.neutral && pasa({ pruebas: med }) ? rasgosViaje(g, dk, ult) : null;
      if (f) { const adj = VIAJE_K.reduce((t, k, i) => t + f[k] * wTodo[i], 0); o['modelo-viajes-solo'] = N.predecir(S, P, Object.assign({}, g, { adjH: g.adjH + adj }), { dH: lastDk(p.hId), dA: lastDk(p.aId) }).pH; }
      return o;
    };
    fn.medicion = { pesos: pesosV, pruebas: med, entra: pasa({ pruebas: med }) };
    return fn;
  } catch (e) { console.log('nba: modelo no disponible · ' + e.message); return null; }
}

/* Fútbol: las funciones de futbol.html tal cual (claveEq, distribucion, dcAjustar…), sacadas del archivo y corridas aparte */
function sacar(src, nombre) {
  let i = src.search(new RegExp('\\n(function ' + nombre + '\\(|var ' + nombre + '\\s*=)'));
  if (i < 0) throw new Error('no encuentro ' + nombre + ' en futbol.html');
  i++;
  const llave = src.indexOf('{', i), pc = src.indexOf(';', i);
  if (pc >= 0 && (llave < 0 || pc < llave)) return src.slice(i, pc + 1);
  let n = 0, j = llave;
  for (; j < src.length; j++) { const ch = src[j]; if (ch === '{') n++; else if (ch === '}') { n--; if (n === 0) break; } }
  return src.slice(i, j + 1) + ';';
}
function motorFutbol() {
  const html = fs.readFileSync(path.join(RAIZ, 'futbol.html'), 'utf8');
  const nombres = ['TOKENS_FUERA', 'ALIAS_EQ', 'sinAcentos', 'claveEq', 'mismaClave', 'buscarEnMapa', 'tsPartido', 'MAXG', 'pmf', 'tauDC', 'distribucion', 'DC_CFG', 'ELO_TH', 'dcAjustar', 'eloAjustar'];
  const src = 'function parseFecha(){ return null; }\n' + nombres.map(n => sacar(html, n)).join('\n');
  const ctx = { Math: Math, Object: Object, Array: Array, String: String, Number: Number, isFinite: isFinite, parseFloat: parseFloat, parseInt: parseInt, JSON: JSON };
  require('vm').createContext(ctx); require('vm').runInContext(src + '\n;this.API={claveEq:claveEq,buscarEnMapa:buscarEnMapa,distribucion:distribucion,dcAjustar:dcAjustar,DC_CFG:DC_CFG};', ctx);
  return ctx.API;
}
/* ---------- regla para las ideas nuevas ----------
   Una variante solo entra a la liga si, ajustada en una temporada y medida en OTRA, mejora la pérdida logarítmica en la mayoría
   de las pruebas. Si no, queda anotada en liga.json → mediciones con «entra: false» y no se guarda. Se vuelve a medir en cada vuelta,
   así que si con más datos empieza a servir, entra sola. */
function pasa(med) {
  const pr = (med && med.pruebas) || []; if (pr.length < 2) return false;
  return pr.filter(x => x.perdidaCon < x.perdidaSin).length > pr.length / 2;
}

/* ---------- NFL: EPA por jugada (nflverse) ---------- */
/* lee el CSV jugada a jugada (con comillas) y devuelve, por juego, el EPA de ataque de cada equipo: {clave: [temp, local, visita, sumaL, nL, sumaV, nV]} */
const NFLV_ESPN = { LA: 'LAR', WAS: 'WSH', STL: 'LAR', SD: 'LAC', OAK: 'LV' };
function epaDeCSV(txt) {
  const out = {}; let i = 0, H = null; const n = txt.length;
  const fila = () => {
    const c = []; let v = '', q = false;
    for (; i < n; i++) {
      const ch = txt[i];
      if (q) { if (ch === '"') { if (txt[i + 1] === '"') { v += '"'; i++; } else q = false; } else v += ch; }
      else if (ch === '"') q = true; else if (ch === ',') { c.push(v); v = ''; } else if (ch === '\n') { i++; break; } else if (ch !== '\r') v += ch;
    }
    c.push(v); return c;
  };
  H = fila(); const ix = k => H.indexOf(k);
  const iG = ix('game_id'), iH = ix('home_team'), iA = ix('away_team'), iP = ix('posteam'), iE = ix('epa'), iT = ix('play_type'), iS = ix('season'), iD = ix('game_date'), iY = ix('season_type');
  if ([iG, iH, iA, iP, iE, iT, iS, iD].some(x => x < 0)) return out;
  while (i < n) {
    const c = fila(); if (c.length < H.length - 5) continue;
    const t = c[iT]; if (t !== 'pass' && t !== 'run') continue;
    const e = parseFloat(c[iE]); if (!isFinite(e)) continue;
    const h = NFLV_ESPN[c[iH]] || c[iH], a = NFLV_ESPN[c[iA]] || c[iA], ps = NFLV_ESPN[c[iP]] || c[iP];
    const k = c[iD] + '|' + h + '|' + a, g = out[k] || (out[k] = [+c[iS], h, a, 0, 0, 0, 0, iY >= 0 ? c[iY] : '']);
    if (ps === h) { g[3] += e; g[4]++; } else if (ps === a) { g[5] += e; g[6]++; }
  }
  Object.values(out).forEach(g => { g[3] = +g[3].toFixed(3); g[5] = +g[5].toFixed(3); });
  return out;
}
/* rasgo EPA de cada equipo: ataque y defensa por jugada, con memoria que se va olvidando y media vuelta al promedio al cambiar de temporada */
function estadoEPA() { return { t: {}, temp: null }; }
function netoEPA(E, ab) { const x = E.t[ab]; if (!x || x.no < 20 || x.nd < 20) return 0; return x.so / x.no - x.sd / x.nd; }
function pasoEPA(E, temp, g) {
  if (E.temp !== null && temp !== E.temp) Object.values(E.t).forEach(x => { x.so *= 0.35; x.no *= 0.35; x.sd *= 0.35; x.nd *= 0.35; });
  E.temp = temp;
  const up = (ab, so, no, sd, nd) => { const x = E.t[ab] || (E.t[ab] = { so: 0, no: 0, sd: 0, nd: 0 }); x.so = x.so * 0.92 + so; x.no = x.no * 0.92 + no; x.sd = x.sd * 0.92 + sd; x.nd = x.nd * 0.92 + nd; };
  up(g[1], g[3], g[4], g[5], g[6]); up(g[2], g[5], g[6], g[3], g[4]);
}
function modeloEPA(epaJuegos) {
  try {
    const M = require('../modelo-nfl.js'), hist = JSON.parse(fs.readFileSync(path.join(RAIZ, 'hist-nfl.json'), 'utf8'));
    const ab = id => (hist.teams[id] || [])[1];
    const juegos = hist.g.map(unpack).filter(g => g.hs != null && g.as != null).sort((a, b) => a.ts - b.ts);
    const fNY = ts => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ts));
    const P = Object.assign({}, M.PDEF), E = estadoEPA(), filas = [], ult = {};
    const S = M.correr(juegos, P, (g, x) => {
      const h = ab(g.h), a = ab(g.a), e = epaJuegos[fNY(g.ts) + '|' + h + '|' + a];
      if (x.S.n > 60) filas.push({ temp: M.seasonOf(g.ts), pm: x.pm, mar: x.mar, s: M.sigmas(x.S).sM, f: [netoEPA(E, h) - netoEPA(E, a)] });
      if (e) pasoEPA(E, M.seasonOf(g.ts), e);
    });
    juegos.forEach(g => { const k = M.dayKey(g.ts); ult[g.h] = k; ult[g.a] = k; });
    const usados = filas.filter(f => f.f[0] !== 0);
    const medir = (tr, te) => {
      const A = usados.filter(h => h.temp === tr), B = usados.filter(h => h.temp === te); if (A.length < 150 || B.length < 80) return null;
      const w = mco(A.map(h => h.f), A.map(h => h.mar - h.pm), 5);
      let a0 = 0, a1 = 0, l0 = 0, l1 = 0;
      B.forEach(h => {
        const gano = h.mar > 0, p0 = M.pML(h.pm, h.s), p1 = M.pML(h.pm + h.f[0] * w[0], h.s);
        if ((p0 > 0.5) === gano) a0++; if ((p1 > 0.5) === gano) a1++;
        l0 -= Math.log(gano ? p0 : 1 - p0); l1 -= Math.log(gano ? p1 : 1 - p1);
      });
      return { ajuste: tr, medido: te, peso: +w[0].toFixed(2), juegos: B.length, aciertosSin: +(100 * a0 / B.length).toFixed(2), aciertosCon: +(100 * a1 / B.length).toFixed(2),
        perdidaSin: +(l0 / B.length).toFixed(4), perdidaCon: +(l1 / B.length).toFixed(4) };
    };
    const temps = [...new Set(usados.map(f => f.temp))].sort(), pruebas = [];
    temps.forEach(a => temps.forEach(b => { if (a !== b) { const m = medir(a, b); if (m) pruebas.push(m); } }));
    const w = usados.length >= 150 ? mco(usados.map(h => h.f), usados.map(h => h.mar - h.pm), 5)[0] : null;
    const fn = function (p) {
      if (w === null || !p.hId || !p.aId || !(p.hId in S.m) || !(p.aId in S.m)) return null;
      const dk = M.dayKey(p.ts), adj = w * (netoEPA(E, ab(p.hId)) - netoEPA(E, ab(p.aId)));
      const gH = ult[p.hId] === undefined ? undefined : dk - ult[p.hId], gA = ult[p.aId] === undefined ? undefined : dk - ult[p.aId];
      return M.predecir(S, P, { h: p.hId, a: p.aId, ts: p.ts, neutral: p.neutral, adjH: adj, adjA: 0 }, { gH: gH, gA: gA }).pH;
    };
    fn.medicion = { peso: w === null ? null : +w.toFixed(2), juegosConEPA: usados.length, pruebas: pruebas, entra: pasa({ pruebas: pruebas }) };
    return fn;
  } catch (e) { console.log('nfl epa: no disponible · ' + e.message); return null; }
}

/* ---------- fútbol: cansancio ---------- */
/* días de partido de cada equipo (id de ESPN) en todas las competiciones del archivo */
function calendarioFut(arch) {
  const cal = {};
  Object.keys(arch.rutas).filter(r => r.indexOf('soccer/') === 0).forEach(r => Object.values(arch.rutas[r].g).forEach(x => {
    const d = Math.floor(x[1] / D); [x[2], x[3]].forEach(t => { (cal[t] || (cal[t] = [])).push(d); });
  }));
  Object.keys(cal).forEach(t => { cal[t] = [...new Set(cal[t])].sort((a, b) => a - b); });
  return cal;
}
function descansoDe(cal, t, dia) {
  const l = cal[t]; if (!l) return 7;
  let lo = 0, hi = l.length - 1, ult = null;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (l[m] < dia) { ult = l[m]; lo = m + 1; } else hi = m - 1; }
  return ult === null ? 7 : Math.max(2, Math.min(7, dia - ult));    // 2 a 7 días: más de una semana ya no cansa
}
function lamDescanso(lamL, lamV, dH, dA, b) { const f = Math.exp(b * (dH - dA)); return [lamL * f, lamV / f]; }
function medirDescanso(F, arch, cal) {
  const filas = [];
  ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1'].forEach(l => {
    const A = arch.rutas['soccer/' + l]; if (!A) return;
    const rows = Object.values(A.g).sort((a, b) => a[1] - b[1]); if (rows.length < 300) return;
    const lista = rows.map(r => ({ local: r[4], visita: r[5], golesLocal: r[6], golesVisita: r[7], ts: r[1] }));
    const d0 = Math.floor(rows[0][1] / D) + 120, dias = [...new Set(rows.map(r => Math.floor(r[1] / D)))].filter(d => d >= d0);
    dias.forEach(dia => {
      const fit = F.dcAjustar(lista, dia - 1, F.DC_CFG); if (!fit) return;           // solo partidos de antes de ese día
      rows.filter(r => Math.floor(r[1] / D) === dia).forEach(r => {
        const pr = F.DC_CFG.promo ? { att: 0.85, def: 1.15 } : { att: 1, def: 1 };
        const xl = F.buscarEnMapa(fit.eq, r[4]) || pr, xv = F.buscarEnMapa(fit.eq, r[5]) || pr;
        const y = r[6] > r[7] ? 0 : (r[6] < r[7] ? 1 : 2), t = new Date(r[1]);
        filas.push({ temp: t.getUTCFullYear() - (t.getUTCMonth() < 6 ? 1 : 0), lamL: fit.c * xl.att * xv.def * fit.gam, lamV: fit.c * xv.att * xl.def,
          dH: descansoDe(cal, r[2], dia), dA: descansoDe(cal, r[3], dia), y: y });
      });
    });
  });
  const prob = (f, b) => { const [a, v] = lamDescanso(f.lamL, f.lamV, f.dH, f.dA, b), d = F.distribucion(a, v, F.DC_CFG.rho, false); return [d.pL, d.pV, d.pD]; };
  const perdida = (fs, b) => fs.reduce((t, f) => t - Math.log(Math.max(1e-9, prob(f, b)[f.y])), 0) / fs.length;
  const mejorB = fs => { let mb = 0, ml = perdida(fs, 0); for (let b = -0.08; b <= 0.0801; b += 0.01) { const l = perdida(fs, b); if (l < ml) { ml = l; mb = +b.toFixed(2); } } return mb; };
  const acierta = (fs, b) => fs.filter(f => { const p = prob(f, b); return p.indexOf(Math.max(...p)) === f.y; }).length;
  const temps = [...new Set(filas.map(f => f.temp))].sort(), pruebas = [];
  temps.forEach(tr => temps.forEach(te => {
    if (tr === te) return;
    const A = filas.filter(f => f.temp === tr), B = filas.filter(f => f.temp === te); if (A.length < 400 || B.length < 150) return;
    const b = mejorB(A);
    pruebas.push({ ajuste: tr, medido: te, peso: b, juegos: B.length, aciertosSin: +(100 * acierta(B, 0) / B.length).toFixed(2), aciertosCon: +(100 * acierta(B, b) / B.length).toFixed(2),
      perdidaSin: +perdida(B, 0).toFixed(4), perdidaCon: +perdida(B, b).toFixed(4) });
  }));
  return { peso: filas.length >= 400 ? mejorB(filas) : null, partidos: filas.length, pruebas: pruebas };
}

const COPA_PAIS = { 'soccer/eng.fa': 'eng', 'soccer/ger.dfb_pokal': 'ger', 'soccer/ita.coppa_italia': 'ita', 'soccer/fra.coupe_de_france': 'fra', 'soccer/esp.copa_del_rey': 'esp' };
/* Mitad goles y mitad xG en los partidos que lo tienen (temporada 2026-27 en adelante; los de antes van con goles). El xG se escala para que en total sume los goles de la liga.
   Con menos de 60 partidos con dato no compite. Medido: docs/MEDICION-PELIGRO-2026-12.md */
const XG_PESO = 0.5, XG_MIN = 60;
function conXg(filas, xg) {
  let g = 0, x = 0, n = 0; const de = r => { const v = xg && xg[r[0]]; return v && v[6] != null && v[7] != null ? v : null; };
  filas.forEach(r => { const v = de(r); if (v) { n++; g += r[6] + r[7]; x += v[6] + v[7]; } }); if (n < XG_MIN || !(x > 0)) return null; const e = g / x, W = XG_PESO;
  return filas.map(r => { const v = de(r); return { local: r[4], visita: r[5], golesLocal: v ? (1 - W) * r[6] + W * v[6] * e : r[6], golesVisita: v ? (1 - W) * r[7] + W * v[7] * e : r[7], ts: r[1] }; });
}
function modeloFutbol(arch, ahora, xg) {
  try {
    const F = motorFutbol(), fits = {}, hoy = Math.floor(ahora / D) + 1;
    ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1'].forEach(l => {
      const A = arch.rutas['soccer/' + l]; if (!A || A.listo === false) return;
      const lista = Object.values(A.g).map(r => ({ local: r[4], visita: r[5], golesLocal: r[6], golesVisita: r[7], ts: r[1] }));
      if (lista.length < 300) return;                                   // el teléfono usa 2 temporadas + la actual
      const fit = F.dcAjustar(lista, hoy, F.DC_CFG); if (fit) fits['soccer/' + l] = Object.assign(fit, { tipo: 'liga' });
      const lx = conXg(Object.values(A.g), xg), fx = lx && fit ? F.dcAjustar(lx, hoy, F.DC_CFG) : null; if (fx) fit.xg = fx;
      const fc = FAB && FAB.deportes && FAB.deportes.futbol && FAB.deportes.futbol.mejor ? FAB.deportes.futbol.mejor.cambios : null;
      if (fc && fit) { const cfgF = Object.assign({}, F.DC_CFG, fc), f2 = F.dcAjustar(lista, hoy, cfgF); if (f2) fit.afinado = Object.assign(f2, { cfg: cfgF }); }
    });
    const fc = leerJSON(path.join(RAIZ, 'fuerza-copas.json'));
    if (fc && fc.eq) fits['soccer/uefa.champions'] = Object.assign({}, fc, { tipo: 'copa' });
    const fn = leerJSON(path.join(RAIZ, 'fuerza-nacional.json'));
    if (fn && fn.paises) Object.keys(COPA_PAIS).forEach(r => { const f = fn.paises[COPA_PAIS[r]]; if (f && f.eq) fits[r] = { eq: f.eq, c: f.c, gam: f.gam, tipo: 'copa' }; });
    console.log('futbol: modelo listo en ' + Object.keys(fits).map(k => k.replace('soccer/', '')).join(', '));
    const listoDesc = FUT_DESCANSO.every(l => arch.rutas['soccer/' + l] && arch.rutas['soccer/' + l].listo);
    const cal = listoDesc ? calendarioFut(arch) : null, medD = cal ? medirDescanso(F, arch, cal) : null;
    const fn1 = function (p) {
      const f = fits[p.ruta]; if (!f) return null;
      const xl0 = F.buscarEnMapa(f.eq, p.local), xv0 = F.buscarEnMapa(f.eq, p.visita);
      if (f.tipo === 'copa' && (!xl0 || !xv0)) return null;              // como la app: sin los dos equipos no hay modelo de copa
      const pr = F.DC_CFG.promo ? { att: 0.85, def: 1.15 } : { att: 1, def: 1 }, xl = xl0 || pr, xv = xv0 || pr;
      const lamL = f.c * xl.att * xv.def * f.gam, lamV = f.c * xv.att * xl.def, d = F.distribucion(lamL, lamV, F.DC_CFG.rho, false), o = { modelo: [d.pL, d.pV, d.pD] };
      o._lin = { tipo: 'fut', over: L => (L === 1.5 ? d.o15 : L === 2.5 ? d.o25 : L === 3.5 ? d.o35 : null), cubre: () => null };
      o._dist = { o15: d.o15, o25: d.o25, o35: d.o35, btts: d.btts, rho: F.DC_CFG.rho };   // 📋 Lo más probable (goles y ambos anotan)
      if (f.xg) {
        const bl = F.buscarEnMapa(f.xg.eq, p.local) || pr, bv = F.buscarEnMapa(f.xg.eq, p.visita) || pr;
        const d4 = F.distribucion(f.xg.c * bl.att * bv.def * f.xg.gam, f.xg.c * bv.att * bl.def, F.DC_CFG.rho, false); o['modelo-xg'] = [d4.pL, d4.pV, d4.pD];
      }
      if (f.afinado) {
        const A2 = f.afinado, pr2 = A2.cfg.promo ? { att: 0.85, def: 1.15 } : { att: 1, def: 1 }, al = F.buscarEnMapa(A2.eq, p.local) || pr2, av = F.buscarEnMapa(A2.eq, p.visita) || pr2;
        const d3 = F.distribucion(A2.c * al.att * av.def * A2.gam, A2.c * av.att * al.def, A2.cfg.rho, false); o['modelo-afinado'] = [d3.pL, d3.pV, d3.pD];
      }
      if (medD && medD.peso !== null && pasa(medD) && p.hId && p.aId) {
        const dia = Math.floor(p.ts / D), [a, v] = lamDescanso(lamL, lamV, descansoDe(cal, p.hId, dia), descansoDe(cal, p.aId, dia), medD.peso);
        const d2 = F.distribucion(a, v, F.DC_CFG.rho, false); o['modelo-descanso'] = [d2.pL, d2.pV, d2.pD];
      }
      return o;
    };
    fn1.tiene = r => !!fits[r];
    fn1.medicion = medD ? { peso: medD.peso, partidos: medD.partidos, pruebas: medD.pruebas, entra: pasa(medD) } : null;
    return fn1;
  } catch (e) { console.log('futbol: modelo no disponible · ' + e.message); return null; }
}
function leerJSON(f) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } }

/* ---------- modelos públicos de afuera (gratis, sin clave) ---------- */
function csv(txt) {
  const ls = String(txt || '').replace(/\r/g, '').split('\n').filter(l => l.trim());
  if (ls.length < 2) return [];
  const H = ls[0].split(',').map(x => x.trim());
  return ls.slice(1).map(l => { const c = l.split(','), o = {}; H.forEach((h, i) => { o[h] = (c[i] || '').trim(); }); return o; });
}
/* nfelo usa abreviaturas viejas en algunos equipos */
const NFELO_ESPN = { OAK: 'LV', LA: 'LAR', STL: 'LAR', SD: 'LAC', WAS: 'WSH' };
function nfeloMapa(txt) {
  const m = {};
  csv(txt).forEach(r => {
    const h = NFELO_ESPN[r.home_team] || r.home_team, a = NFELO_ESPN[r.away_team] || r.away_team, p = parseFloat(r.nfelo_projected_home_win_probability);
    if (h && a && valido(p)) m[h + '|' + a] = p;
  });
  return m;
}
/* ClubElo: cada fila trae la probabilidad de cada diferencia de goles (GD<-5 … GD>5) */
function clubeloLista(txt) {
  const out = [];
  csv(txt).forEach(r => {
    let pH = 0, pD = 0, pA = 0, hay = false;
    Object.keys(r).forEach(k => {
      const m = /^GD\s*([<>=])\s*(-?\d+)$/.exec(k); if (!m) return;
      const v = parseFloat(r[k]); if (!isFinite(v)) return;
      const n = +m[2], gd = m[1] === '<' ? n - 1 : (m[1] === '>' ? n + 1 : n);
      hay = true; if (gd > 0) pH += v; else if (gd < 0) pA += v; else pD += v;
    });
    if (hay && r.Home && r.Away) out.push({ fecha: r.Date, pais: r.Country, local: r.Home, visita: r.Away, p: arr(pH, pA, pD) });
  });
  return out.filter(x => x.p);
}
/* ClubElo, página web (clubelo.com/Fixtures): cada juego son dos filas; la primera trae fecha UTC, local, «1» y «X»; la segunda, visita y «2» */
function clubeloWeb(html) {
  const out = [];
  String(html || '').split('data-live-status-game-id').slice(1).forEach(s => {
    const t = /data-utc-time=["']?(\d{4}-\d\d-\d\dT\d\d:\d\d)/.exec(s); if (!t) return;
    const filas = s.split('</tr>'); if (filas.length < 2) return;
    const nom = f => { const m = /class=["']?min641["']?\s*>([^<]+)</.exec(f); return m ? m[1].replace(/&amp;/g, '&').trim() : null; };
    const pc = f => Array.from(f.matchAll(/class=["']?min1081["']?\s*>\s*([\d.]+)\s*</g), m => +m[1]);
    const a = pc(filas[0]), b = pc(filas[1]), L = nom(filas[0]), V = nom(filas[1]);
    if (!L || !V || a.length < 2 || b.length < 1) return;
    const suma = (a[0] + a[1] + b[0]) / 100; if (!(Math.abs(suma - 1) < 0.03)) return;
    const p = arr(a[0] / 100, b[0] / 100, a[1] / 100); if (!p) return;
    out.push({ fecha: t[1].slice(0, 10), ts: Date.parse(t[1] + ':00Z'), local: L, visita: V, p });
  });
  return out;
}
/* Tennis Abstract: la tabla del informe; las columnas se buscan por nombre (la ATP y la WTA las ordenan distinto) */
function taElo(html) {
  const filas = String(html || '').split(/<tr[\s>]/i).slice(1).map(tr => tr.split(/<t[dh][^>]*>/i).slice(1).map(c => c.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim()));
  const i0 = filas.findIndex(f => f.indexOf('Player') >= 0 && f.indexOf('hElo') >= 0); if (i0 < 0) return {};
  /* 20-dic-2026 Tennis Abstract cambió la página (ahora cgi-bin/elo-ratings.cgi) y el título trae «Elo ▼»: se limpian los títulos a solo letras */
  const H = filas[i0].map(c => c.replace(/[^A-Za-z]/g, '')), ix = n => H.indexOf(n), iP = ix('Player'), iE = ix('Elo'), iH = ix('hElo'), iC = ix('cElo'), iG = ix('gElo'), m = {};
  filas.slice(i0 + 1).forEach(f => {
    const nom = f[iP]; if (!nom) return;
    const e = { E: parseFloat(f[iE]), H: parseFloat(f[iH]), C: parseFloat(f[iC]), G: parseFloat(f[iG]) };
    if (isFinite(e.E)) m[tokens(nom).join(' ')] = e;
  });
  return m;
}
/* 21-dic-2026: Tennis Abstract movió la tabla (cgi-bin/elo-ratings.cgi, 100 por página, 16 páginas). Sus ratings cambian una vez por semana:
   se bajan las 6 primeras páginas de cada circuito UNA vez al día y se guardan en ta-elo.json (rama liga), para no pedirle 12 páginas cada media hora. */
async function taCache(dir, getTexto, ahora, pausa) {
  ahora = ahora || Date.now(); pausa = pausa == null ? 2500 : pausa;
  const f = path.join(dir, 'ta-elo.json'); let c = null; try { c = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { }
  c = c || {}; const n = x => x ? Object.keys(x).length : 0;
  /* cada circuito con su hora: completo (300+) vale 20 h, a medias 3 h. Por corrida se refresca A LO MÁS UN circuito (el sitio deja de contestar con muchos pedidos seguidos) */
  const vence = t => (c['t' + t] || 0) + (n(c[t]) >= 300 ? 20 : 3) * 36e5;
  const toca = ['a', 'w'].filter(t => vence(t) < ahora).sort((x, y) => vence(x) - vence(y))[0];
  if (toca) {
    const dormir = ms => new Promise(r => setTimeout(r, ms)), m = {};
    for (let pg = 1; pg <= 6; pg++) {
      if (pg > 1) await dormir(pausa);
      const tx = await getTexto('https://tennisabstract.com/cgi-bin/elo-ratings.cgi?t=' + (toca === 'a' ? 'atp' : 'wta') + '&v=elo' + (pg > 1 ? '&d=desc&page=' + pg : ''));
      const x = tx ? taElo(tx) : {}; if (!n(x)) break; Object.assign(m, x);
    }
    if (n(m) >= n(c[toca]) || n(m) >= 300) c[toca] = m;
    c['t' + toca] = ahora;
    try { fs.writeFileSync(f, JSON.stringify(c)); } catch (e) { }
  }
  return { a: n(c.a) ? c.a : null, w: n(c.w) ? c.w : null };
}
function taBuscar(m, nombre) {
  if (!m) return null;
  const t = tokens(nombre), k = t.join(' ');
  if (m[k]) return m[k];
  const ap = t[t.length - 1], ini = t[0] ? t[0][0] : '';             // «J. Sinner» o nombres con dos apellidos
  const cand = Object.keys(m).filter(x => { const y = x.split(' '); return y[y.length - 1] === ap && (!ini || y[0][0] === ini); });
  return cand.length === 1 ? m[cand[0]] : null;
}
function probTA(m, p, sup) {
  const A = taBuscar(m, p.local), B = taBuscar(m, p.visita); if (!A || !B) return null;
  const ea = isFinite(A[sup]) ? A[sup] : A.E, eb = isFinite(B[sup]) ? B[sup] : B.E;
  return 1 / (1 + Math.pow(10, (eb - ea) / 400));
}
/* emparejar nombres de ClubElo («Man City», «Forest», «Paris SG») con los de ESPN */
const CE_ALIAS = { parissg: 'parissaintgermain', bilbao: 'athleticclub', koeln: 'koln', sporting: 'sportingcp', psv: 'psveindhoven' };
let MOTOR_F = null;
function mismoClub(a, b) {
  try { MOTOR_F = MOTOR_F || motorFutbol(); } catch (e) { return mismo(a, b); }
  let x = MOTOR_F.claveEq(a), y = MOTOR_F.claveEq(b); x = CE_ALIAS[x] || x; y = CE_ALIAS[y] || y;
  if (!x || !y) return false; if (x === y) return true;
  const c = x.length <= y.length ? x : y, l = x.length <= y.length ? y : x;
  return c.length >= 5 && (l.indexOf(c) === 0 || l.slice(-c.length) === c);
}
function clubeloPara(lista, p) {
  if (!lista) return null;
  for (const g of lista) {
    const conHora = isFinite(g.ts), t = conHora ? g.ts : Date.parse(g.fecha + 'T12:00:00Z');
    if (!isFinite(t) || Math.abs(t - p.ts) > (conHora ? 6 * 36e5 : 1.5 * D)) continue;
    if (mismoClub(g.local, p.local) && mismoClub(g.visita, p.visita)) return g.p;
    if (mismoClub(g.local, p.visita) && mismoClub(g.visita, p.local)) return [g.p[1], g.p[0], g.p[2]];
  }
  return null;
}

/* ---------- mezcla que aprende sola ---------- */
/* modelo-once no entra a la mezcla: solo existe la última hora, y la mezcla cambiaría de golpe justo antes del juego */
const MEZCLA_MIN = 150, MEZCLA_FUERA = { consenso: 1, mezcla: 1, muse: 1, 'modelo-once': 1, 'modelo-xg': 1 };   // modelo-xg es casi el mismo modelo: contarlo dos veces le subiría el peso
/* pesos (softmax) que minimizan la pérdida logarítmica del promedio de probabilidades; un competidor que falta en un juego no cuenta ahí */
function ajustarMezcla(items) {
  const ks = {}; items.forEach(it => Object.keys(it.p).forEach(k => { if (!MEZCLA_FUERA[k]) ks[k] = (ks[k] || 0) + 1; }));
  const nom = Object.keys(ks).filter(k => ks[k] >= items.length * 0.3);   // solo los que están en buena parte de los juegos
  if (nom.length < 2 || items.length < MEZCLA_MIN) return null;
  const z = nom.map(() => 0), lr = 0.5;
  const filas = items.map(it => ({ y: 'LAD'.indexOf(it.res), ps: nom.map(k => it.p[k] || null) }));
  for (let ep = 0; ep < 300; ep++) {
    const ex = z.map(Math.exp), g = z.map(() => 0);
    filas.forEach(f => {
      let W = 0, P = 0; f.ps.forEach((p, i) => { if (p) { W += ex[i]; P += ex[i] * p[f.y]; } });
      if (!W || P <= 0) return;
      const pm = P / W;
      f.ps.forEach((p, i) => { if (p) { const w = ex[i] / W; g[i] += -(w * (p[f.y] - pm)) / pm; } });   // d(-log pm)/dz_i
    });
    z.forEach((_, i) => { z[i] -= lr * g[i] / filas.length; });
  }
  const ex = z.map(Math.exp), S = ex.reduce((a, b) => a + b, 0), pesos = {};
  nom.forEach((k, i) => { pesos[k] = +(ex[i] / S).toFixed(3); });
  return pesos;
}
function mezclar(o, pesos) {
  if (!pesos) return null;
  let W = 0; const m = [0, 0, 0];
  Object.keys(pesos).forEach(k => { const p = o[k]; if (!p) return; W += pesos[k]; for (let i = 0; i < 3; i++) m[i] += pesos[k] * p[i]; });
  if (W < 0.5) return null;                                   // faltan los que más pesan: no hay mezcla
  return arr(m[0] / W, m[1] / W, m[2] / W);
}

/* ---------- competidores de un juego ---------- */
function prediccionPolymarket(lista, p) {
  if (!Array.isArray(lista)) return null;
  for (const g of lista) {
    if (!g || g.live || g.ended) continue;
    const t = Date.parse(g.ini); if (isFinite(t) && Math.abs(t - p.ts) > 5 * H) continue;
    const dir = mismo(g.h, p.local) && mismo(g.a, p.visita), inv = !dir && mismo(g.h, p.visita) && mismo(g.a, p.local);
    if (!dir && !inv) continue;
    const ph = +g.ph, pa = +g.pa, pd = g.pd != null ? +g.pd : null;
    return dir ? arr(ph, pa, pd) : arr(pa, ph, pd);
  }
  return null;
}
function competidores(dep, p, extra) {
  const o = {}, m = extra.modelo ? extra.modelo(p) : null;
  if (p.mercado && (dep !== 'futbol' || p.mercado[2] > 0)) o.mercado = p.mercado;
  if (extra.espn != null) o.espn = deLocal(extra.espn);
  const pol = prediccionPolymarket(extra.pred, p); if (pol && (dep !== 'futbol' || pol[2] > 0)) o.polymarket = pol;
  if (m) {
    if (dep === 'nhl') { o.modelo = deLocal(m.modelo); }
    if (dep === 'nfl') {
      o['modelo-solo'] = deLocal(m['modelo-solo']);
      o.modelo = extra.espn != null ? deLocal(sig((1 - W_FPI) * logit(m['modelo-solo']) + W_FPI * logit(extra.espn))) : o['modelo-solo'];
      const pe = extra.epa && extra.epa.medicion && extra.epa.medicion.entra ? extra.epa(p) : null;
      if (valido(pe)) o['modelo-epa'] = extra.espn != null ? deLocal(sig((1 - W_FPI) * logit(pe) + W_FPI * logit(extra.espn))) : deLocal(pe);
    }
    if (dep === 'nba') {
      o['modelo-solo'] = deLocal(m['modelo-solo']);
      o.modelo = extra.espn != null ? deLocal(sig((1 - W_BPI) * logit(m['modelo-solo']) + W_BPI * logit(extra.espn))) : o['modelo-solo'];
      if (valido(m['modelo-viajes-solo'])) o['modelo-viajes'] = extra.espn != null ? deLocal(sig((1 - W_BPI) * logit(m['modelo-viajes-solo']) + W_BPI * logit(extra.espn))) : deLocal(m['modelo-viajes-solo']);
    }
    if (dep === 'futbol' && m.modelo) o.modelo = arr(m.modelo[0], m.modelo[1], m.modelo[2]);
    if (dep === 'futbol' && m['modelo-xg']) o['modelo-xg'] = arr(m['modelo-xg'][0], m['modelo-xg'][1], m['modelo-xg'][2]);
    if (dep === 'futbol' && m['modelo-descanso']) o['modelo-descanso'] = arr(m['modelo-descanso'][0], m['modelo-descanso'][1], m['modelo-descanso'][2]);
    if (dep === 'futbol' && m['modelo-afinado']) o['modelo-afinado'] = arr(m['modelo-afinado'][0], m['modelo-afinado'][1], m['modelo-afinado'][2]);
    if (dep === 'futbol' && o.modelo && extra.once && extra.once[p.ext]) { const v = ONCE.conOnce(o.modelo, extra.once[p.ext][0], extra.once[p.ext][1]); if (v) o['modelo-once'] = arr(v[0], v[1], v[2]); }
    if (dep === 'nhl' && valido(m['modelo-afinado'])) o['modelo-afinado'] = deLocal(m['modelo-afinado']);
    const pa = m['modelo-afinado-solo'];
    if ((dep === 'nba' || dep === 'nfl') && valido(pa)) o['modelo-afinado'] = extra.espn != null ? deLocal(sig((1 - (dep === 'nba' ? W_BPI : W_FPI)) * logit(pa) + (dep === 'nba' ? W_BPI : W_FPI) * logit(extra.espn))) : deLocal(pa);
    if (dep === 'tenis') o.modelo = deLocal(m.modelo);
  }
  if ((dep === 'nba' || dep === 'nhl' || dep === 'nfl') && o.modelo) {
    const mk = o.mercado || o.polymarket;
    o.ova = mk ? deLocal(sig(logit(mk[0]) + LAM_M * (logit(o.modelo[0]) - logit(mk[0])))) : o.modelo;
  }
  if (dep === 'nfl' && extra.nfelo) { const v = extra.nfelo[p.hAb + '|' + p.aAb]; if (valido(v)) o.nfelo = deLocal(v); }
  if (dep === 'futbol' && extra.clubelo) { const v = clubeloPara(extra.clubelo, p); if (v) o.clubelo = v; }
  if (dep === 'tenis' && extra.ta) { const v = probTA(extra.ta[p.tour === 'w' ? 'w' : 'a'], p, extra.sup ? extra.sup(p) : 'H'); if (valido(v)) o.tennisabstract = deLocal(v); }
  const c = consenso([o.mercado, o.espn, o.polymarket, o.modelo]); if (c) o.consenso = c;
  Object.keys(o).forEach(k => { if (!o[k]) delete o[k]; });
  if (extra.pesos) { const mz = mezclar(o, extra.pesos); if (mz) o.mezcla = mz; }
  const mu = extra.muse ? MUSE.para(extra.muse, dep, p) : null; if (mu && Object.keys(o).length) o.muse = arr(mu[0], mu[1], mu[2]);
  return o;
}

/* ---------- totales y hándicap: mercado contra Modelo OVA ---------- */
function imp(a) { return a > 0 ? 100 / (a + 100) : -a / (-a + 100); }
function sinMargen(a, b) { if (!a || !b) return 0.5; const x = imp(a), y = imp(b); return x / (x + y); }   // sin precio: la línea es la mediana del mercado
/* las líneas del Modelo OVA de un juego: P(Más de L), P(el local cubre su línea l) y la normal (NBA y NFL) */
function lineasModelo(dep, m, espn) {
  const lin = m && m._lin; if (!lin) return null;
  const W = dep === 'nba' ? W_BPI : (dep === 'nfl' ? W_FPI : null);
  const nPush = r => (r && r.p < 1 ? r.w / (1 - r.p) : null);
  if (lin.tipo === 'normal') {
    let pmU = lin.pm;
    if (W !== null && espn != null) { const mx = sig((1 - W) * logit(lin.pML(lin.pm, lin.sM)) + W * logit(espn)); pmU = PUB.margenDe(mx, x => lin.pML(x, lin.sM)); }
    return { over: L => nPush(lin.pCover(lin.pt, lin.sT, L)), cubre: l => nPush(lin.pCover(pmU, lin.sM, -l)),   // el local cubre si su margen + línea > 0
      normal: { pm: pmU, sM: lin.sM, pt: lin.pt, sT: lin.sT } };
  }
  return { over: L => (lin.over ? lin.over(L) : null), cubre: l => (lin.cubre ? lin.cubre(l) : null), normal: null };
}
function mercadosExtra(dep, p, m, espn) {
  const ln = p.lineas, lm = lineasModelo(dep, m, espn), out = {};
  if (!ln) return out;
  if (isFinite(ln.total) && ln.total > 0) {
    const t = { l: ln.total, p: { mercado: r3(sinMargen(ln.toO, ln.toU)) } };
    const pm = lm ? lm.over(ln.total) : null;
    if (valido(pm)) t.p.modelo = r3(pm);
    out.tot = t;
  }
  if (isFinite(ln.spread) && dep !== 'futbol') {
    const h = { l: ln.spread, p: { mercado: r3(sinMargen(ln.spH, ln.spA)) } };
    const pc = lm ? lm.cubre(ln.spread) : null;
    if (valido(pc)) h.p.modelo = r3(pc);
    out.han = h;
  }
  return out;
}
function resultadoMercado(tipo, l, hs, as) {
  if (hs == null || as == null) return null;
  if (tipo === 'tot') { const t = hs + as; return t > l ? 'O' : (t < l ? 'U' : 'X'); }
  const x = hs - as + l; return x > 0 ? 'H' : (x < 0 ? 'A' : 'X');
}
function resumenMercados(reg) {
  const out = {};
  Object.values(reg.items).forEach(it => {
    if (!it.mk) return;
    ['tot', 'han'].forEach(tipo => {
      const x = it.mk[tipo]; if (!x || !x.res || x.res === 'X') return;
      const D2 = out[it.dep] || (out[it.dep] = {}), T = D2[tipo] || (D2[tipo] = { comp: {}, duelo: { gana: 0, pierde: 0 } });
      const si = tipo === 'tot' ? 'O' : 'H', pick = {};
      Object.keys(x.p).forEach(k => {
        const c = T.comp[k] || (T.comp[k] = { jugados: 0, aciertos: 0, brier: 0, parejas: 0 }), q = x.p[k];
        c.brier += (q - (x.res === si ? 1 : 0)) ** 2;
        if (Math.abs(q - 0.5) < 1e-6) { c.parejas++; return; }   // justo en 50/50 no escogió ningún lado: no cuenta como pick (antes se anotaba el Más o el local)
        pick[k] = q > 0.5; c.jugados++; if ((q > 0.5 ? si : (si === 'O' ? 'U' : 'A')) === x.res) c.aciertos++;
      });
      if ('modelo' in pick && 'mercado' in pick && pick.modelo !== pick.mercado) {
        if ((pick.modelo ? si : (si === 'O' ? 'U' : 'A')) === x.res) T.duelo.gana++; else T.duelo.pierde++;
      }
    });
  });
  Object.values(out).forEach(D2 => Object.values(D2).forEach(T => {
    Object.values(T.comp).forEach(c => { c.pct = c.jugados ? +(100 * c.aciertos / c.jugados).toFixed(1) : 0; c.brier = +(c.brier / (c.jugados + c.parejas)).toFixed(4); });
    const n = T.duelo.gana + T.duelo.pierde; T.duelo.n = n; T.duelo.z = n ? +((T.duelo.gana - n / 2) / Math.sqrt(n / 4)).toFixed(2) : 0;
  }));
  return out;
}

/* ---------- registrar y calificar (puras: se prueban sin internet) ---------- */
function registrar(reg, dep, partidos, extraDe, ahora) {
  let n = 0;
  partidos.forEach(p => {
    if (!(p.ts > ahora) || p.ts > ahora + DEPS[dep].horiz || (p.estado && p.estado !== 'pre')) return;   // SOLO antes de empezar
    const id = dep + '|' + p.ext;
    let it = reg.items[id];
    if (it && it.res) return;
    const ex = extraDe(p), comp = competidores(dep, p, ex);
    if (!Object.keys(comp).length) return;
    let mx = null, jg = null, mo = null; try { mo = ex.modelo ? ex.modelo(p) : null; } catch (e) { mo = null; }
    try { mx = mercadosExtra(dep, p, mo, ex.espn); } catch (e) { }
    try { jg = J.calcular(dep, p, comp, lineasModelo(dep, mo, ex.espn), mo && mo._dist, mo && mo._dist ? mo._dist.rho : null); } catch (e) { jg = null; }
    if (!it) it = reg.items[id] = { id: id, dep: dep, ruta: p.ruta, ext: p.ext, ts: p.ts, local: p.local, visita: p.visita, p: {}, t: {} };
    it.ts = p.ts; it.local = p.local; it.visita = p.visita; delete it.tit;   // si se movió de fecha, el titular se sella con la nueva
    Object.keys(comp).forEach(k => { it.p[k] = comp[k]; it.t[k] = ahora; });
    if (comp.mercado && !it.m0) it.m0 = comp.mercado;   // el mercado la primera vez que se vio: si se mueve fuerte antes del juego, hubo noticia (lo usa la autopsia)
    if (mx && Object.keys(mx).length) { it.mk = mx; it.mk.t = ahora; }
    if (jg && jg.length) { it.jg = jg; it.jgt = ahora; }
    n++;
  });
  return n;
}
function pendientes(reg, ahora) {
  return Object.values(reg.items).filter(it => !it.res && it.ts < ahora - REGLAS.HORAS_RES * H);
}
function calificar(reg, porRuta, ahora) {
  let n = 0;
  pendientes(reg, ahora).forEach(it => {
    const lista = porRuta[it.ruta]; if (!lista) return;
    const p = lista.find(x => x.ext === it.ext);
    let r = resultadoDe(p, it.dep);
    if (r === null && ahora - it.ts > REGLAS.DIAS_MAX * D) r = 'X';
    if (r === null) return;
    it.res = r; it.tr = ahora; if (p && p.hs != null) { it.gl = p.hs; it.gv = p.as; if (p.extra) { it.gf = p.final; it.a90 = 1; } }
    if (it.mk && p && r !== 'X') ['tot', 'han'].forEach(tp => { if (it.mk[tp]) it.mk[tp].res = resultadoMercado(tp, it.mk[tp].l, p.hs, p.as); });
    if (it.jg) it.jg.forEach(j => { j.r = J.calificarJugada(j.e, r, it.gl, it.gv); });
    n++;
  });
  return n;
}

/* alineaciones confirmadas de las 5 ligas: solo los partidos que empiezan en 80 minutos (ESPN las publica ~1 hora antes) */
async function oncesFutbol(ps, ahora, log) {
  const V = ONCE.cargar(ahora), out = {}; if (!V) { log.push('futbol once: sin lista de valores al día'); return out; }
  const cola = ps.filter(p => p.estado === 'pre' && p.ts > ahora && p.ts < ahora + 80 * 60e3 && V.ligas[p.ruta.replace('soccer/', '')]).slice(0, 30); let con = 0;
  await Promise.all(cola.map(async p => { try {
    const o = ONCE.oncesDe(await getJSON(ESPN + p.ruta + '/summary?event=' + p.ext)); if (!o) return; con++;
    out[p.ext] = o.map(x => ONCE.valorOnce(x, V.ligas[p.ruta.replace('soccer/', '')]));
  } catch (e) { log.push('futbol once ' + p.ext + ': ' + e.message); } }));
  if (cola.length) log.push('futbol once: ' + cola.length + ' partidos por empezar, ' + con + ' con alineación, sirven ' + Object.values(out).filter(v => ONCE.conOnce([0.4, 0.3, 0.3], v[0], v[1])).length);
  return out;
}
/* un competidor contra el modelo del que sale, en los MISMOS partidos (modelo-once contra modelo) */
function contraBase(reg, dep, k, base) {
  const r = { k: k, base: base, n: 0, a: 0, t: 0, gana: 0, pierde: 0, brier: 0, brierBase: 0 }, br = (p, i) => p.reduce((s, x, j) => s + (x - (j === i ? 1 : 0)) * (x - (j === i ? 1 : 0)), 0);
  Object.values(reg.items).forEach(it => {
    if (it.dep !== dep || !it.res || it.res === 'X' || !it.p[k] || !it.p[base]) return;
    const x = pickDe(it.p[k]).lado, y = pickDe(it.p[base]).lado, i = 'LAD'.indexOf(it.res); r.n++;
    if (x === it.res) r.a++; if (y === it.res) r.t++; if (x !== y) { if (x === it.res) r.gana++; else if (y === it.res) r.pierde++; }
    r.brier += br(it.p[k], i); r.brierBase += br(it.p[base], i);
  });
  if (!r.n) return null; r.brier = +(r.brier / r.n).toFixed(4); r.brierBase = +(r.brierBase / r.n).toFixed(4); return r;
}

/* Muse contra lo que enseña OVA en la app (o el mercado en fútbol y MLB), en los MISMOS juegos y sumando los deportes */
function museTotal(reg, tabla, MU, ahora) {
  const D0 = (MU && MU.desde) || 0, desde = { items: Object.fromEntries(Object.entries(reg.items).filter(([, i]) => i.ts >= D0)) };   /* solo desde que lee así: antes no buscaba */
  const t = { n: 0, a: 0, t: 0, gana: 0, pierde: 0, deportes: {}, estado: (MU && MU.estado) || 'sin-clave' }; let b = 0, bb = 0;
  Object.keys(tabla).forEach(dep => { const c = contraBase(desde, dep, 'muse', DEPS[dep].titular0); if (!c) return; t.deportes[dep] = { n: c.n, a: c.a, t: c.t }; ['n', 'a', 't', 'gana', 'pierde'].forEach(k => { t[k] += c[k]; }); b += c.brier * c.n; bb += c.brierBase * c.n; });
  if (t.n) { t.brier = +(b / t.n).toFixed(4); t.brierBase = +(bb / t.n).toFixed(4); }
  t.pend = Object.values(reg.items).filter(i => !i.res && i.p.muse).length; const u = MU && MU.uso && MU.uso[new Date(ahora).toLocaleDateString('en-CA', { timeZone: 'America/Chicago' }).slice(0, 7)]; t.usd = u ? u.usd : 0;
  return t;
}
/* ---------- tabla, ascensos y mapa ---------- */
/* MISMOS JUEGOS: cada competidor solo tiene pronóstico en algunos juegos, así que sus % sueltos no se pueden comparar (al que le tocan juegos
   más fáciles sale arriba). «ig» = cómo le fue en los juegos donde pronosticaron TODOS los del grupo: los que están en la mitad o más de los
   juegos del que más tiene. El que tiene menos se queda fuera del grupo (si no, encogería la comparación de todos) y lleva «par»: en sus
   propios juegos, cuánto acertó él y cuánto el titular. Los retirados no entran. */
const IGUALES_MIN = 0.5, RETIRADOS = { 'modelo-goles': 1 }, APARTE = { muse: 1 };   // APARTE: compite, pero no encoge los «mismos juegos» de los demás
function mismosJuegos(its, mods, tit) {
  const cal = its.filter(it => it.res && it.res !== 'X'), max = Math.max(0, ...Object.values(mods).map(M => M.jugados));
  const grupo = Object.keys(mods).filter(k => !RETIRADOS[k] && !APARTE[k] && mods[k].jugados > 0 && mods[k].jugados >= IGUALES_MIN * max);
  const acerto = (it, k) => pickDe(it.p[k]).lado === it.res;
  const brier = (it, k) => [0, 1, 2].reduce((s, i) => s + (it.p[k][i] - ('LAD'[i] === it.res ? 1 : 0)) ** 2, 0);
  const com = grupo.length > 1 ? cal.filter(it => grupo.every(k => it.p[k])) : [];
  Object.keys(mods).forEach(k => {
    const M = mods[k]; if (!M.jugados) return;
    if (com.length && grupo.indexOf(k) >= 0) {
      const a = com.filter(it => acerto(it, k)).length;
      M.ig = { n: com.length, a: a, pct: +(100 * a / com.length).toFixed(1), brier: +(com.reduce((s, it) => s + brier(it, k), 0) / com.length).toFixed(4) };
    } else if (k !== tit) {
      const suyos = cal.filter(it => it.p[k] && it.p[tit]); if (!suyos.length) return;
      M.par = { n: suyos.length, a: suyos.filter(it => acerto(it, k)).length, t: suyos.filter(it => acerto(it, tit)).length };
    }
  });
  return com.length;
}
function resumen(reg, estado, ahora) {
  const out = {}, items = Object.values(reg.items);
  Object.keys(DEPS).forEach(dep => {
    const its = items.filter(i => i.dep === dep);
    if (!its.length) return;
    const yaCambio = (estado.cambios || []).some(c => c.dep === dep);
    const tit = (yaCambio && estado.titular && estado.titular[dep]) || DEPS[dep].titular0;   // hasta el primer ascenso manda el de arranque
    const mods = {};
    its.forEach(it => Object.keys(it.p).forEach(k => {
      const M = mods[k] || (mods[k] = { nombre: NOMBRES[k] || k, jugados: 0, aciertos: 0, brier: 0, pend: 0 });
      if (!it.res) { M.pend++; return; }
      if (it.res === 'X') return;
      const p = it.p[k], pk = pickDe(p), real = [0, 0, 0]; real['LAD'.indexOf(it.res)] = 1;
      M.jugados++; if (pk.lado === it.res) M.aciertos++;
      M.brier += (p[0] - real[0]) ** 2 + (p[1] - real[1]) ** 2 + (p[2] - real[2]) ** 2;
    }));
    Object.values(mods).forEach(M => { M.pct = M.jugados ? +(100 * M.aciertos / M.jugados).toFixed(1) : null; M.brier = M.jugados ? +(M.brier / M.jugados).toFixed(4) : null; });
    const T = out[dep] = { nombre: DEPS[dep].nombre, titular: mods[tit] ? tit : (mods[DEPS[dep].titular0] ? DEPS[dep].titular0 : Object.keys(mods)[0]), modelos: mods };
    T.iguales = mismosJuegos(its, mods, T.titular);
  });
  return out;
}
function duelos(reg, dep, tit) {
  const d = {};
  Object.values(reg.items).forEach(it => {
    if (it.dep !== dep || !it.res || it.res === 'X' || !it.p[tit]) return;
    const pt = pickDe(it.p[tit]).lado;
    Object.keys(it.p).forEach(k => {
      if (k === tit) return;
      const ps = pickDe(it.p[k]).lado; if (ps === pt) return;
      const x = d[k] || (d[k] = { gana: 0, pierde: 0 });
      if (ps === it.res) x.gana++; else if (pt === it.res) x.pierde++;
    });
  });
  Object.keys(d).forEach(k => { const x = d[k], n = x.gana + x.pierde; x.n = n; x.z = n ? +((x.gana - n / 2) / Math.sqrt(n / 4)).toFixed(2) : 0; });
  return d;
}
const SIN_ASCENSO = { muse: 1, 'modelo-once': 1, 'modelo-xg': 1 };   // once: solo tiene pronóstico la última hora. xG: se decide con Osvaldo, no sube solo
function ascensos(reg, tabla, estado, ahora) {
  const hechos = [];
  estado.titular = estado.titular || {}; estado.cambios = estado.cambios || [];
  Object.keys(tabla).forEach(dep => {
    const tit = tabla[dep].titular, du = duelos(reg, dep, tit);
    let mejor = null;
    Object.keys(du).forEach(k => { const x = du[k]; if (!SIN_ASCENSO[k] && x.n >= REGLAS.ASCENSO_MIN && x.z >= REGLAS.ASCENSO_Z && (!mejor || x.z > du[mejor].z)) mejor = k; });
    if (mejor) {
      const x = du[mejor];
      estado.cambios.unshift({ fecha: new Date(ahora).toISOString(), dep: dep, sale: tit, entra: mejor,
        detalle: 'Cuando escogieron distinto, ' + (NOMBRES[mejor] || mejor) + ' acertó ' + x.gana + ' y ' + (NOMBRES[tit] || tit) + ' ' + x.pierde + ' (z ' + x.z + ')' });
      estado.cambios = estado.cambios.slice(0, 50);
      tabla[dep].titular = mejor; hechos.push(estado.cambios[0]);
    }
    estado.titular[dep] = tabla[dep].titular;
    tabla[dep].duelos = duelos(reg, dep, tabla[dep].titular);
  });
  return hechos;
}
/* RÉCORD SELLADO: cada juego se queda para siempre con el titular que había cuando empezó (it.tit). Así, si sube otro titular, el récord viejo
   no se vuelve a escribir con el nuevo. El titular de una fecha sale de la lista de cambios: el que salió en el primer cambio posterior. */
function titularEn(dep, ts, estado, hoy) {
  const desp = (estado.cambios || []).filter(c => c.dep === dep && Date.parse(c.fecha) > ts).sort((a, b) => Date.parse(a.fecha) - Date.parse(b.fecha));
  return desp.length ? desp[0].sale : hoy;
}
function sellarTitular(reg, tabla, estado, ahora) {
  let n = 0;
  Object.values(reg.items).forEach(it => {
    if (it.tit || it.ts > ahora || !tabla[it.dep]) return;
    it.tit = titularEn(it.dep, it.ts, estado, tabla[it.dep].titular); n++;
  });
  return n;
}
function mapa(reg, tabla) {
  Object.keys(tabla).forEach(dep => {
    const tit = tabla[dep].titular, z = {};
    Object.values(reg.items).forEach(it => {
      if (it.dep !== dep || !it.res || it.res === 'X' || !it.p[tit]) return;
      const pk = pickDe(it.p[tit]), k = zonaDe(pk, dep), c = z[k] || (z[k] = { juegos: 0, aciertos: 0, dice: 0 });
      c.juegos++; if (pk.lado === it.res) c.aciertos++; c.dice += pk.p;
    });
    Object.values(z).forEach(c => { c.pct = +(100 * c.aciertos / c.juegos).toFixed(1); c.dice = +(100 * c.dice / c.juegos).toFixed(1); c.suficiente = c.juegos >= REGLAS.CONF_MIN; });
    tabla[dep].confianza = z;
  });
}
function proximos(reg, tabla, ahora) {
  return Object.values(reg.items).filter(it => !it.res && it.ts > ahora && it.ts < ahora + 7 * D && tabla[it.dep]).sort((a, b) => a.ts - b.ts).map(it => {
    const T = tabla[it.dep], tit = it.p[T.titular] ? T.titular : (it.p.consenso ? 'consenso' : Object.keys(it.p)[0]);
    const pk = pickDe(it.p[tit]), zona = zonaDe(pk, it.dep), c = tit === T.titular ? ((T.confianza || {})[zona] || null) : null;
    const ps = {}; Object.keys(it.p).forEach(k => { ps[k] = it.p[k]; });
    const o = { dep: it.dep, ruta: it.ruta, ext: it.ext, ts: it.ts, local: it.local, visita: it.visita, tit: tit, pick: pk.lado, p: r3(pk.p), zona: zona,
      zn: c ? c.juegos : 0, zw: c ? c.aciertos : 0, ps: ps };
    if (it.jg && it.jg.length) o.jg = J.compacta(it.jg);
    return o;
  });
}

module.exports = { museTotal, conXg, motorFutbol, modeloFutbol, taCache, contraBase, titularEn, sellarTitular, mismosJuegos, marcador90, corregir90, DEPS, REGLAS, NOMBRES, arr, pickDe, zonaDe, mismo, consenso, partidosDe, resultadoDe, competidores, registrar, calificar,
  pendientes, resumen, duelos, ascensos, mapa, proximos, prediccionPolymarket, modelosUS, modeloTenis, ymdUTC,
  ARCHIVO, mesesDesde, finalesDe, ajustarMezcla, mezclar, MEZCLA_MIN, rasgosViaje, mco, calendarioFut, descansoDe, medirDescanso, epaDeCSV, modeloEPA, pasa, ponerFabrica: f => { FAB = f; }, ponerLesiones: l => { LES_NBA = l; }, ajusteBajas, mercadosExtra, lineasModelo, resultadoMercado, resumenMercados, modeloNBA, motorFutbol, modeloFutbol, nfeloMapa, clubeloLista, clubeloWeb, clubeloPara, taElo, taBuscar, probTA, mismoClub };
if (require.main !== module) return;

/* ---------- corrida ---------- */
const dir = process.argv[2] || 'salida-liga', dirPred = process.argv[3] || null;
const leer = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
fs.mkdirSync(dir, { recursive: true });
async function getJSON(u) {
  for (let i = 0; i < 2; i++) {
    try { const r = await fetch(u, { headers: { accept: 'application/json', 'user-agent': 'ova-liga/1.0' } }); if (r.ok) return await r.json(); if (r.status === 404) return null; }
    catch (e) { }
    await new Promise(res => setTimeout(res, 800));
  }
  return null;
}
async function predictorESPN(core, ext) {
  const j = await getJSON(CORE + core + '/events/' + ext + '/competitions/' + ext + '/predictor?lang=en&region=us');
  const gp = t => { const st = t && t.statistics; if (!st) return null; for (const s of st) if (s && s.name === 'gameProjection' && isFinite(s.value)) return +s.value / 100; return null; };
  if (!j) return null;
  const h = gp(j.homeTeam), a = gp(j.awayTeam), p = h !== null ? h : (a !== null ? 1 - a : null);
  return valido(p) ? p : null;
}
(async () => {
  const ahora = Date.now();
  const reg = leer(path.join(dir, 'liga-registro.json'), { v: 1, items: {} });
  FAB = leer(path.join(dir, 'fabrica.json'), null);
  const MU = await getJSON('https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/muse/muse.json?t=' + ahora);
  const HIST = leer(path.join(dir, 'historia.json'), null);   // scripts/historia_liga.js (los lunes): cuánto acertó el favorito por zona, con miles de juegos
  const previo = leer(path.join(dir, 'liga.json'), {});
  const estado = { titular: previo.titular || {}, cambios: previo.cambios || [] };
  const log = [];
  const porRuta = {}, pedidas = {};
  async function traer(ruta, dia) {
    const u = ESPN + ruta + '/scoreboard?limit=500' + (dia ? '&dates=' + dia : '');
    if (pedidas[u]) return; pedidas[u] = 1;
    const j = await getJSON(u); if (!j) return;
    const dep = Object.keys(DEPS).find(d => DEPS[d].rutas.indexOf(ruta) >= 0);
    const ps = partidosDe(j, dep, ruta), cur = porRuta[ruta] || (porRuta[ruta] = []);
    ps.forEach(p => { const i = cur.findIndex(x => x.ext === p.ext); if (i >= 0) cur[i] = p; else cur.push(p); });
  }
  // 1) lo que viene (hoy, mañana) y lo pendiente de calificar
  const dias = [ymdUTC(ahora - 10 * H), ymdUTC(ahora), ymdUTC(ahora + D)];
  for (const dep of Object.keys(DEPS)) {
    for (const ruta of DEPS[dep].rutas) {
      const ds = new Set(dias);
      pendientes(reg, ahora).filter(it => it.ruta === ruta).forEach(it => { ds.add(ymdUTC(it.ts - 10 * H)); ds.add(ymdUTC(it.ts)); });
      if (DEPS[dep].sinFecha) await traer(ruta, null);
      await Promise.all([...ds].slice(0, 12).map(d => traer(ruta, d)));
    }
  }
  // 2) archivo propio de resultados (NBA y 5 ligas): por meses, con tope de pedidos por vuelta; lo que falte sigue en la próxima
  const arch = leer(path.join(dir, 'liga-hist.json'), { v: 1, rutas: {} });
  let pedidos = 0; const TOPE_PED = 1600;
  for (const ruta of Object.keys(ARCHIVO)) {
    const A = arch.rutas[ruta] || (arch.rutas[ruta] = { meses: {}, g: {} });
    for (const m of mesesDesde(ARCHIVO[ruta](ahora), ahora)) {
      if (A.meses[m.k] || pedidos >= TOPE_PED) continue;
      pedidos++;
      const j = await getJSON(ESPN + ruta + '/scoreboard?dates=' + m.a + '-' + m.b + '&limit=1000');
      let filas = j ? finalesDe(j) : null;
      const ini = Date.parse(m.a.slice(0, 4) + '-' + m.a.slice(4, 6) + '-' + m.a.slice(6) + 'T00:00:00Z');
      const respeta = filas && (filas.length === 0 ? ((j.events || []).length === 0) : filas.every(r => r[1] >= ini - 2 * D && r[1] <= m.fin + 2 * D));
      if (!respeta) {                                    // ESPN no respetó el rango: día por día
        filas = []; let ok = true; const dias = [], hechos = A.dias || (A.dias = {});
        for (let t = ini; t < m.fin && t <= ahora + D; t += D) if (!hechos[ymdUTC(t)]) dias.push(t);   // días viejos ya bajados no se repiten
        if (pedidos + dias.length > TOPE_PED) { ok = false; dias.length = Math.max(0, TOPE_PED - pedidos); }
        for (let i = 0; i < dias.length; i += 12) {     // de 12 en 12 para no tardar
          const lote = dias.slice(i, i + 12), js = await Promise.all(lote.map(t => getJSON(ESPN + ruta + '/scoreboard?dates=' + ymdUTC(t) + '&limit=300')));
          pedidos += js.length;
          js.forEach((jd, q) => { if (!jd) { ok = false; return; } filas = filas.concat(finalesDe(jd)); if (lote[q] < ahora - 3 * D) hechos[ymdUTC(lote[q])] = 1; });
        }
        if (!ok) { filas.forEach(r => { A.g[r[0]] = r; }); continue; }
      }
      filas.forEach(r => { A.g[r[0]] = r; });
      if (m.fin < ahora - 3 * D) { A.meses[m.k] = 1; if (A.dias) Object.keys(A.dias).forEach(d => { if (d.slice(0, 6) === m.k) delete A.dias[d]; }); }   // mes cerrado: no se vuelve a pedir
      else (A.vistoHoy || (A.vistoHoy = {}))[m.k] = Math.floor(ahora / D);
    }
    Object.keys(A.g).forEach(k => { if (ahora - A.g[k][1] > 1200 * D) delete A.g[k]; });
    // listo = todos los meses cerrados están y el mes en curso se bajó en esta vuelta; si no, el modelo de ese archivo no se usa
    const ms = mesesDesde(ARCHIVO[ruta](ahora), ahora);
    A.listo = ms.every(m => A.meses[m.k] || m.fin >= ahora - 3 * D) && ms.filter(m => m.fin >= ahora - 3 * D).every(m => A.vistoHoy && A.vistoHoy[m.k] === Math.floor(ahora / D));
  }
  log.push('archivo: ' + Object.keys(arch.rutas).map(r => r.split('/')[1] + ' ' + Object.keys(arch.rutas[r].g).length).join(' · ') + ' · pedidos ' + pedidos);
  // EPA de la NFL (nflverse): temporadas pasadas una vez; la actual, una vez al día
  const EP = arch.nflEPA || (arch.nflEPA = { juegos: {}, hechas: {}, dia: '' });
  const tempNFL = (() => { const d = new Date(ahora); return d.getUTCMonth() >= 2 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; })();
  for (let y = 2023; y <= tempNFL; y++) {
    if (EP.hechas[y] || (y === tempNFL && EP.dia === ymdUTC(ahora))) continue;
    try {
      const r = await fetch('https://github.com/nflverse/nflverse-data/releases/download/pbp/play_by_play_' + y + '.csv.gz');
      if (!r.ok) { log.push('nfl epa ' + y + ': ' + r.status); continue; }
      const txt = require('zlib').gunzipSync(Buffer.from(await r.arrayBuffer())).toString('utf8'), e = epaDeCSV(txt);
      Object.keys(e).forEach(k => { EP.juegos[k] = e[k].slice(0, 7); });
      if (y < tempNFL) EP.hechas[y] = 1; else EP.dia = ymdUTC(ahora);
      log.push('nfl epa ' + y + ': ' + Object.keys(e).length + ' juegos');
    } catch (err) { log.push('nfl epa ' + y + ': ' + err.message); }
  }
  // bajas de la NBA (las baja el robot de lesionados cada 3 h a la rama datos)
  try {
    const r = await fetch('https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/datos/lesiones-nba.json?t=' + ahora);
    if (r.ok) { const j = await r.json(); LES_NBA = {}; Object.values(j.equipos || {}).forEach(e => { if (e && e.id) LES_NBA[String(e.id)] = (e.l || []).filter(x => /^out/i.test(x.s || '')).map(x => x.n); }); }
    log.push('nba bajas: ' + (LES_NBA ? Object.values(LES_NBA).reduce((a, l) => a + l.length, 0) + ' jugadores «Out»' : 'sin archivo'));
  } catch (e) { log.push('nba bajas: ' + e.message); }
  // el peligro (xG) de cada partido: lo baja scripts/peligro.js a la rama «peligro». Si falla o lleva más de 4 días parado, «Modelo OVA + xG» no compite esta vuelta
  let XG = null;
  try { const j = await getJSON('https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/peligro/xg.json?t=' + ahora); if (j && j.p && ahora - j.hecho < 4 * D) XG = j.p; } catch (e) { }
  log.push('futbol xG: ' + (XG ? Object.values(XG).filter(r => r[6] != null).length + ' partidos' : 'sin archivo al día'));
  // 3) modelos propios y datos extra
  const mod = { nhl: modelosUS('nhl'), nfl: modelosUS('nfl'), tenis: modeloTenis(),
    nba: (arch.rutas['basketball/nba'] || {}).listo ? modeloNBA(Object.values(arch.rutas['basketball/nba'].g)) : null, futbol: modeloFutbol(arch, ahora, XG),
    nflEPA: Object.keys(EP.juegos).length > 300 ? modeloEPA(EP.juegos) : null };
  if (!mod.nba) log.push('nba: el archivo todavía se está armando: el modelo propio entra cuando esté completo');
  const mediciones = {};
  if (mod.nba && mod.nba.medicion) { mediciones.nba_viajes = mod.nba.medicion; log.push('nba viajes: ' + JSON.stringify(mod.nba.medicion)); }
  if (mod.futbol && mod.futbol.medicion) { mediciones.futbol_descanso = mod.futbol.medicion; log.push('futbol descanso: ' + JSON.stringify(mod.futbol.medicion)); }
  else log.push('futbol descanso: esperando el archivo de copas y Europa');
  if (mod.nflEPA && mod.nflEPA.medicion) { mediciones.nfl_epa = mod.nflEPA.medicion; log.push('nfl epa: entra ' + mod.nflEPA.medicion.entra + ' · peso ' + mod.nflEPA.medicion.peso); }
  // un modelo que esta vuelta no está (archivo a medias, error) no deja números viejos en juegos que no han empezado
  Object.values(reg.items).forEach(it => {
    if (it.res || !(it.ts > ahora)) return;
    const sinMod = !mod[it.dep] || (it.dep === 'futbol' && !mod.futbol.tiene(it.ruta));
    if (sinMod) ['modelo', 'modelo-solo', 'modelo-goles', 'modelo-viajes', 'modelo-descanso', 'modelo-epa', 'modelo-afinado', 'modelo-once', 'modelo-xg', 'ova'].forEach(k => { delete it.p[k]; delete it.t[k]; });
  });
  // modelos públicos de afuera
  async function getTexto(u) {
    for (let i = 0; i < 2; i++) {
      try { const r = await fetch(u, { headers: { 'user-agent': 'ova-liga/1.0' } }); if (r.ok) return await r.text(); } catch (e) { }
      await new Promise(res => setTimeout(res, 800));
    }
    return null;
  }
  const [txNf, txCe] = await Promise.all([
    getTexto('https://raw.githubusercontent.com/greerreNFL/nfelo/main/output_data/prediction_tracker.csv'),
    getTexto('https://clubelo.com/Fixtures')]);   // la API se cayó el 21-nov-2026; la página web sigue con el 1X2 de hoy y mañana
  const ext = { nfelo: txNf ? nfeloMapa(txNf) : null, clubelo: txCe ? clubeloWeb(txCe) : null, ta: await taCache(dir, getTexto) };
  let supT = null; try { const T = require('../modelo-tenis.js'); supT = p => T.superficie(p.evNombre, p.ts); } catch (e) { }
  log.push('afuera: nfelo ' + (ext.nfelo ? Object.keys(ext.nfelo).length + ' juegos' : 'NO') + ' · ClubElo ' + (ext.clubelo ? ext.clubelo.length + ' partidos' : 'NO') +
    (txCe && !(ext.clubelo || []).length ? ' (ClubElo trajo ' + txCe.length + ' letras, ' + (txCe.match(/data-live-status-game-id/g) || []).length + ' juegos, ' + (txCe.match(/min641/g) || []).length + ' nombres, ' + (txCe.match(/min1081/g) || []).length + ' %; muestra: ' + (txCe.slice(Math.max(0, txCe.indexOf('data-live-status-game-id') - 20)).slice(0, 1400)).replace(/\s+/g, ' ') + ')' : '') +
    ' · Tennis Abstract ' + (ext.ta.a ? Object.keys(ext.ta.a).length : 'NO') + '/' + (ext.ta.w ? Object.keys(ext.ta.w).length : 'NO') + ' jugadores');
  const pred = {};
  Object.keys(DEPS).forEach(dep => {
    const k = DEPS[dep].pred; if (!k) return;
    const j = dirPred ? leer(path.join(dirPred, 'pred-' + k + '.json'), null) : null;
    pred[dep] = j && Array.isArray(j.juegos) ? j.juegos : null;
  });
  const pesos = {};
  Object.keys(DEPS).forEach(dep => {
    const cal = Object.values(reg.items).filter(it => it.dep === dep && it.res && it.res !== 'X');
    pesos[dep] = ajustarMezcla(cal);
    log.push(dep + ': mezcla ' + (pesos[dep] ? JSON.stringify(pesos[dep]) : 'esperando (' + cal.length + ' de ' + MEZCLA_MIN + ' calificados)'));
  });
  for (const dep of Object.keys(DEPS)) {
    const ps = [].concat(...DEPS[dep].rutas.map(r => porRuta[r] || []));
    const espn = {};
    if (DEPS[dep].core) {
      const cola = ps.filter(p => p.ts > ahora && p.ts < ahora + DEPS[dep].horiz && p.estado === 'pre').slice(0, 40);
      await Promise.all(cola.map(p => predictorESPN(DEPS[dep].core, p.ext).then(v => { if (v !== null) espn[p.ext] = v; })));
    }
    const once = dep === 'futbol' ? await oncesFutbol(ps, ahora, log) : null;
    const n = registrar(reg, dep, ps, p => ({ muse: MU, once: once, modelo: mod[dep] || null, espn: espn[p.ext] != null ? espn[p.ext] : null, pred: pred[dep],
      nfelo: ext.nfelo, clubelo: ext.clubelo, ta: ext.ta, sup: supT, pesos: pesos[dep], epa: mod.nflEPA }), ahora);
    const nExt = ps.filter(p => { const it = reg.items[dep + '|' + p.ext]; return it && (it.p.nfelo || it.p.clubelo || it.p.tennisabstract); }).length;
    if (dep === 'nfl' || dep === 'futbol' || dep === 'tenis') log.push(dep + ': con modelo de afuera ' + nExt);
    log.push(dep + ': ' + ps.length + ' partidos vistos · ' + n + ' guardados/refrescados antes de empezar · ESPN ' + Object.keys(espn).length);
  }
  // 4) calificar, tabla, ascensos, mapa
  const n90 = corregir90(reg); if (n90) log.push('futbol: ' + n90 + ' partidos de copa recalificados a 90 minutos');
  const nCal = calificar(reg, porRuta, ahora);
  const tabla = resumen(reg, estado, ahora);
  const hechos = ascensos(reg, tabla, estado, ahora);
  if (tabla.futbol) { const c = ['modelo-once', 'modelo-xg'].map(k => contraBase(reg, 'futbol', k, 'modelo')).filter(Boolean); if (c.length) tabla.futbol.contra = c; }
  const muse = museTotal(reg, tabla, MU, ahora);
  const nSel = sellarTitular(reg, tabla, estado, ahora); if (nSel) log.push('récord: ' + nSel + ' juegos sellados con el titular de ese momento');
  mapa(reg, tabla);
  const salida = { v: 1, generado: new Date(ahora).toISOString(), reglas: REGLAS, nombres: NOMBRES, titular: estado.titular, cambios: estado.cambios, pesos: pesos, mediciones: mediciones,
    fabrica: FAB ? { generado: FAB.generado, regla: FAB.regla, deportes: Object.fromEntries(Object.keys(FAB.deportes || {}).map(k => { const x = FAB.deportes[k]; return [k, { probadas: x.probadas, pasaron: x.pasaron, zExigido: x.zExigido, mejor: x.mejor ? { cambios: x.mejor.cambios, z: x.mejor.z } : null, casi: x.top5 && x.top5[0] ? { cambios: x.top5[0].cambios, z: x.top5[0].z } : null }]; })) } : null,
    deportes: tabla, proximos: proximos(reg, tabla, ahora), mercados: resumenMercados(reg), probables: J.resumen(Object.values(reg.items)),
    muse: muse, historia: HIST && HIST.v === 1 ? HIST : null,
    totales: { guardados: Object.keys(reg.items).length, calificados: Object.values(reg.items).filter(i => i.res && i.res !== 'X').length, anulados: Object.values(reg.items).filter(i => i.res === 'X').length } };
  // vigilante, detective y avisos al teléfono (scripts/liga-extras.js)
  const X = require('./liga-extras.js'), mes = new Date(ahora).getUTCMonth() + 1, extraP = [];
  [['nba', [11, 12, 1, 2, 3]], ['nhl', [11, 12, 1, 2, 3]], ['nfl', [10, 11, 12]]].forEach(([dep, meses]) => {
    const vistos = [].concat(...DEPS[dep].rutas.map(r => porRuta[r] || [])).length;
    if (meses.indexOf(mes) >= 0 && vistos === 0) extraP.push({ id: 'espn-' + dep, txt: 'ESPN no devolvió ningún juego de ' + DEPS[dep].nombre + ' (¿cambió algo en ESPN?).' });
  });
  if ([9, 10, 11, 12, 1].indexOf(mes) >= 0 && !ext.nfelo) extraP.push({ id: 'nfelo', txt: 'nfelo no respondió (su archivo en GitHub).' });
  if (!ext.ta.a || !Object.keys(ext.ta.a).length) extraP.push({ id: 'tennisabstract', txt: 'Tennis Abstract no respondió o cambió su tabla.' });
  try { salida.salud = await X.vigilar(ahora, extraP); } catch (e) { salida.salud = { error: e.message, problemas: extraP }; }
  salida.detective = X.detective(Object.values(reg.items), tabla);
  salida.autopsia = X.autopsia(Object.values(reg.items));
  const av = leer(path.join(dir, 'avisos.json'), { enviados: {} }), tema = process.env.NTFY_TOPIC || '';
  Object.keys(av.enviados).forEach(k => { if (ahora - av.enviados[k] > 7 * D) delete av.enviados[k]; });
  const pend = X.avisosPendientes(salida, previo, av.enviados, ahora);
  if (tema && pend.length) (await X.enviar(pend, tema)).forEach(k => { av.enviados[k] = ahora; });
  fs.writeFileSync(path.join(dir, 'avisos.json'), JSON.stringify(av));
  log.push('avisos: tema privado ' + (tema ? 'sí' : 'NO') + ' · pendientes ' + pend.length + ' · problemas del vigilante ' + salida.salud.problemas.length + ' · detective ' + salida.detective.length + ' grupos');
  // el registro no crece sin fin: lo calificado de hace más de 400 días se va (el resumen ya lo contó en su momento)
  Object.keys(reg.items).forEach(k => { const it = reg.items[k]; if (it.res && ahora - it.ts > 400 * D) delete reg.items[k]; });
  fs.writeFileSync(path.join(dir, 'liga-registro.json'), JSON.stringify(reg));
  fs.writeFileSync(path.join(dir, 'liga-hist.json'), JSON.stringify(arch));
  fs.writeFileSync(path.join(dir, 'liga.json'), JSON.stringify(salida));
  // récord sellado: solo juegos YA calificados (nada de lo que viene), con lo que dijo el titular de ese momento antes del juego
  const cal = Object.values(reg.items).filter(it => it.res && it.res !== 'X' && tabla[it.dep]).sort((a, b) => b.ts - a.ts);
  const rec = { v: 1, generado: salida.generado, nombres: NOMBRES, historial: 'https://github.com/osvaldoalvarez0113-source/ODDX/commits/liga', deportes: {}, juegos: [] };
  cal.forEach(it => {
    const tit = it.tit && it.p[it.tit] ? it.tit : null; if (!tit) return;   // el titular de ese día (sellarTitular), no el de hoy
    const pk = pickDe(it.p[tit]), ok = pk.lado === it.res, D2 = rec.deportes[it.dep] || (rec.deportes[it.dep] = { nombre: DEPS[it.dep].nombre, juegos: 0, aciertos: 0 });
    D2.juegos++; if (ok) D2.aciertos++;
    if (rec.juegos.length < 600) rec.juegos.push({ dep: it.dep, ts: it.ts, local: it.local, visita: it.visita, tit: tit, pick: pk.lado, p: r3(pk.p), res: it.res, gl: it.gl, gv: it.gv, guardado: it.t && it.t[tit] });
  });
  fs.writeFileSync(path.join(dir, 'record.json'), JSON.stringify(rec));
  log.push('calificados ahora: ' + nCal + ' · ascensos: ' + hechos.length + ' · total guardados: ' + salida.totales.guardados);
  hechos.forEach(h => log.push('ASCENSO ' + h.dep + ': ' + h.detalle));
  fs.writeFileSync(path.join(dir, 'log.txt'), log.join('\n') + '\n');
  console.log(log.join('\n'));
})().catch(e => { console.error(e); process.exit(1); });
