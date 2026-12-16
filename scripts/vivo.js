'use strict';
/* ===================================================================
   OVA · GRABADORA DE PRECIOS EN VIVO (fútbol, NBA y MLB) — GitHub Actions: .github/workflows/vivo.yml
   Mientras se juegan partidos de fútbol guarda, cada minuto: minuto, marcador, rojas, el precio de Kalshi (compra y venta de
   local / empate / visita y de Más de 0.5…5.5) y la línea en vivo de DraftKings que publica ESPN. También la línea de antes del juego.
   NBA y MLB: igual, en nba/… y mlb/…; m = [t, estado, reloj («Q2 7:12», «▲5 1o 3»: entrada, outs y bases 1+2+4), local, visita, 0, 0, [[compra, venta] local, [c, v] visita],
     totales por línea, dk = [% local, total, over, hándicap del local]] y pre = lo mismo con la línea de cierre.
   Sirve para medir si después de un gol o una roja el precio en vivo se pasa o se queda corto contra el Reloj (reloj.js).
   Solo LEE (API pública de Kalshi, sin llave, y ESPN). No apuesta, no toca la app ni main. Todo queda en la rama «vivo»:
     AAAA-MM-DD/<id de ESPN>.json.gz  → {v, id, liga, h, a, ts, pre, k: {game, total}, fin: [gl, gv], m: [[t, estado, minuto, gl, gv, rl, rv, kalshi1x2, kalshiGoles, dk], …]}
     t = segundos desde la hora del partido · kalshi1x2 = [[compraL, ventaL],[E],[V]] en centavos · kalshiGoles = {"2.5": [compra, venta]} · dk = [L, E, V, línea, over] sin margen
   Uso: node scripts/vivo.js hay              → imprime «si» si hay partido en vivo o que empieza en 70 min (lo usa la liga para disparar)
        node scripts/vivo.js grabar <carpeta> → graba hasta que no quede ninguno (máximo 5 h 20 min) y va subiendo cada 20 min
   =================================================================== */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), { execSync } = require('child_process');
const R = require('../relojus.js'), K = require('./kalshi.js'), { kalshi: { sigla: siglaK } } = require('../prediccion.js');
const SPORTS = 'https://site.api.espn.com/apis/site/v2/sports/', CSP = 'https://sports.core.api.espn.com/v2/sports/', SITE = SPORTS + 'soccer/', CORE = 'https://sports.core.api.espn.com/v2/sports/soccer/leagues/', KAPI = K.API || 'https://api.elections.kalshi.com/trade-api/v2';
/* liga de ESPN → series de Kalshi (las de 90 minutos: «Regulation Time») */
const SERIES = {
  'eng.1': 'KXEPL', 'esp.1': 'KXLALIGA', 'ita.1': 'KXSERIEA', 'ger.1': 'KXBUNDESLIGA', 'fra.1': 'KXLIGUE1', 'uefa.champions': 'KXUCL', 'uefa.europa': 'KXUEL', 'uefa.europa.conf': 'KXUECL',
  'esp.copa_del_rey': 'KXCOPADELREY', 'eng.league_cup': 'KXEFLCUP', 'eng.fa': 'KXFACUP', 'ita.coppa_italia': 'KXCOPPAITALIA', 'ger.dfb_pokal': 'KXDFBPOKAL', 'fra.coupe_de_france': 'KXCOUPEDEFRANCE',
  'mex.1': 'KXLIGAMX', 'usa.1': 'KXMLS'
};
/* dos lados (sin empate): ESPN y Kalshi se cruzan por siglas y fecha */
const US = { nba: { sitio: 'basketball/nba', core: 'basketball/leagues/nba', serie: 'KXNBA' }, mlb: { sitio: 'baseball/mlb', core: 'baseball/leagues/mlb', serie: 'KXMLB' } };
const TODAS = Object.keys(SERIES).concat(Object.keys(US));
const MIN = 60e3, ANTES = 70 * MIN, MAX = 320 * MIN, CADA = parseInt(process.env.VIVO_CADA, 10) || 60e3, SUBIR = 20 * MIN;
const espera = ms => new Promise(r => setTimeout(r, ms));

/* ---------- funciones puras ---------- */
const FUERA = { fc: 1, cf: 1, afc: 1, sc: 1, ac: 1, as: 1, ss: 1, ssc: 1, cd: 1, ud: 1, sd: 1, rc: 1, ca: 1, de: 1, the: 1, club: 1, and: 1, la: 1, el: 1, le: 1 };
const ALIAS = { agf: 'aarhus', kobenhavn: 'copenhagen', wolves: 'wolverhampton', munchen: 'munich', spurs: 'tottenham' };
function palabras(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ø/g, 'o').replace(/ß/g, 'ss').split(/[^a-z0-9]+/).filter(w => w && !FUERA[w] && !/^\d+$/.test(w)).map(w => ALIAS[w] || w); }
/* 0 a 1: cuánto se parecen dos nombres (palabra igual, o una es el comienzo de la otra con 4+ letras) */
function parecido(a, b) {
  const x = palabras(a), y = palabras(b); if (!x.length || !y.length) return 0;
  const c = x.length <= y.length ? x : y, l = x.length <= y.length ? y : x;
  return c.filter(w => l.some(z => z === w || (Math.min(z.length, w.length) >= 4 && (z.indexOf(w) === 0 || w.indexOf(z) === 0)))).length / c.length;
}
/* «Castellon vs Albacete: Regulation Time Moneyline» → ['Castellon','Albacete'] */
function equiposTitulo(t) { const m = /^(.+?)\s+vs\.?\s+(.+?)(?::|$)/i.exec(String(t || '')); return m ? [m[1].trim(), m[2].trim()] : null; }
/* el evento de Kalshi de un partido: los dos equipos y la fecha (±1 día, porque Kalshi la pone en hora de Nueva York). Si empatan dos, ninguno.
   Si ningún evento tiene a los dos (Kalshi dice «Enschede» y ESPN «FC Twente»), vale el único donde uno de los dos calza completo en su lado: un equipo no juega dos veces ese día. */
function buscarEvento(eventos, p) {
  let mejor = null, mp = 0, empate = false; const solos = [];
  (eventos || []).forEach(ev => {
    const e = equiposTitulo(ev.title), d = K.fechaTicker(ev.event_ticker); if (!e || !d) return;
    if (Math.abs(Date.parse(d + 'T18:00:00Z') - p.ts) > 30 * 36e5) return;
    const a = parecido(e[0], p.h), b = parecido(e[1], p.a);
    if (a < 0.5 || b < 0.5) { if (a === 1 || b === 1) solos.push(ev); return; }
    if (a + b > mp) { mp = a + b; mejor = ev; empate = false; } else if (a + b === mp) empate = true;
  });
  return empate ? null : (mejor || (solos.length === 1 ? solos[0] : null));
}
function par(m) { const c = K.centavos(m, 'yes_ask'), v = K.centavos(m, 'yes_bid'); return [c, v]; }
/* mercados del ganador → [[compra, venta] local, empate, visita] */
function leer1x2(ms, p) {
  const o = [null, null, null];
  (ms || []).forEach(m => {
    if (/-TIE$/i.test(m.ticker || '')) { o[1] = par(m); return; }
    const n = String(m.yes_sub_title || '').replace(/^reg time:\s*/i, ''), a = parecido(n, p.h), b = parecido(n, p.a);
    if (a >= 0.5 && a > b) o[0] = par(m); else if (b >= 0.5 && b > a) o[2] = par(m);
  });
  return o.some(x => x) ? o : null;
}
function leerGoles(ms) { const o = {}; (ms || []).forEach(m => { const l = parseFloat(m.floor_strike); if (isFinite(l) && l % 1 === 0.5) o[l] = par(m); }); return Object.keys(o).length ? o : null; }
const r3 = x => Math.round(x * 1000) / 1000;
function dk(t) { return t ? [r3(t.L), r3(t.E), r3(t.V), t.linea || null, t.over != null ? r3(t.over) : null] : null; }
function partidos(j, liga) {
  return ((j && j.events) || []).map(e => {
    const c = (e.competitions || [])[0] || {}, x = c.competitors || [], h = x.find(y => y.homeAway === 'home'), a = x.find(y => y.homeAway === 'away'); if (!h || !a) return null;
    const st = e.status || c.status || {}, ty = st.type || {}, roja = id => (c.details || []).filter(d => d.redCard && String((d.team || {}).id) === String(id)).length;
    const mi = R.minuto(st.displayClock, ty.shortDetail || ty.detail);
    return { id: String(e.id), liga: liga, ts: Date.parse(e.date), st: ty.state || 'pre', det: ty.name || '', min: mi ? (mi.ht ? 'HT' : mi.m + (mi.x ? '+' + mi.x : '')) : '', m90: mi ? mi.m : 0, h: (h.team || {}).displayName || '', a: (a.team || {}).displayName || '',
      gl: parseInt(h.score, 10) || 0, gv: parseInt(a.score, 10) || 0, rl: roja((h.team || {}).id), rv: roja((a.team || {}).id) };
  }).filter(Boolean);
}
const SIG2 = { CWS: 'CHW', AZ: 'ARI', OAK: 'ATH', WSN: 'WSH', SDP: 'SD', SFG: 'SF', TBR: 'TB', KCR: 'KC' };
function sig(x) { const s = siglaK(x); return SIG2[s] || s; }
/* juegos de NBA y MLB de un scoreboard de ESPN */
function juegosUS(j, dep) {
  return ((j && j.events) || []).map(e => {
    const c = (e.competitions || [])[0] || {}, x = c.competitors || [], h = x.find(y => y.homeAway === 'home'), a = x.find(y => y.homeAway === 'away'); if (!h || !a) return null;
    const st = e.status || c.status || {}, ty = st.type || {}, q = c.situation || {}, per = st.period || 0;
    const rel = dep === 'nba' ? 'Q' + per + ' ' + (st.displayClock || '') : (/^(top|bot|mid|end)/i.exec(ty.shortDetail || ty.detail || '') || [''])[0] + per + ' ' + (q.outs || 0) + 'o ' + ((q.onFirst ? 1 : 0) + (q.onSecond ? 2 : 0) + (q.onThird ? 4 : 0));
    return { id: String(e.id), liga: dep, ts: Date.parse(e.date), st: ty.state || 'pre', det: ty.name || '', min: rel, m90: 0, h: (h.team || {}).displayName || '', a: (a.team || {}).displayName || '', sh: (h.team || {}).abbreviation || '', sa: (a.team || {}).abbreviation || '', gl: parseInt(h.score, 10) || 0, gv: parseInt(a.score, 10) || 0, rl: 0, rv: 0 };
  }).filter(Boolean);
}
function buscarUS(eventos, p) {
  const l = (eventos || []).filter(ev => { const d = K.fechaTicker(ev.event_ticker), m = (ev.markets || []).map(x => sig(K.siglaTicker(x.ticker))); return d && Math.abs(Date.parse(d + 'T22:00:00Z') - p.ts) < 16 * 36e5 && m.length === 2 && m.includes(sig(p.sh)) && m.includes(sig(p.sa)); });
  return l.length === 1 ? l[0] : null;                               // doble cartelera de MLB: dos iguales, ninguno
}
function leerUS(ms, p) { const o = [null, null]; (ms || []).forEach(m => { const s = sig(K.siglaTicker(m.ticker)); if (s === sig(p.sh)) o[0] = par(m); else if (s === sig(p.sa)) o[1] = par(m); }); return o[0] || o[1] ? o : null; }
function dk2(t) { return t ? [t.L != null ? r3(t.L) : null, t.T || null, t.over != null ? r3(t.over) : null, t.sp != null ? t.sp : null] : null; }
/* ¿interesa ahora? en vivo (hasta los 90), o empieza en menos de 70 min y no está pospuesto */
function activo(p, ahora) { return p.st === 'in' || (p.st === 'pre' && p.ts - ahora < ANTES && p.ts - ahora > -90 * MIN && !/POSTPONED|CANCEL/i.test(p.det)); }

module.exports = { palabras, parecido, equiposTitulo, buscarEvento, leer1x2, leerGoles, partidos, activo, SERIES, dk, US, juegosUS, buscarUS, leerUS, dk2, sig };
if (require.main !== module) return;

/* ---------- red ---------- */
async function pedir(u) {
  for (let i = 0; i < 2; i++) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 9000);
    try { const r = await fetch(u, { headers: { accept: 'application/json', 'user-agent': 'Mozilla/5.0 (compatible; OVA-vivo/1.0)' }, signal: c.signal }); clearTimeout(t); if (r.ok) return await r.json(); if (r.status === 404) return null; } catch (e) { clearTimeout(t); }
    await espera(500);
  }
  return null;
}
async function tandas(l, n, f) { for (let i = 0; i < l.length; i += n) await Promise.all(l.slice(i, i + n).map(f)); }
/* ESPN agrupa los partidos por día de Nueva York: se pide ese día escrito (y el siguiente, solo al probar) */
function diaNY(ts) { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date(ts)).replace(/-/g, ''); }
/* el día de ESPN es el de Nueva York, pero un juego del oeste sigue vivo pasada la medianoche: hasta las 5 a. m. cuenta el día anterior */
const diaJuego = ms => diaNY(ms - 5 * 36e5);
/* ESPN guarda copias viejas de la misma dirección (la línea en vivo se quedaba congelada 12 minutos): cada pedido va con su hora */
const fresco = () => '&_=' + Date.now();
async function lista(ligas, ts) { const out = [], d = diaJuego(ts || Date.now()); await tandas(ligas, 6, async l => { (US[l] ? juegosUS(await pedir(SPORTS + US[l].sitio + '/scoreboard?limit=100&dates=' + d + fresco()), l) : partidos(await pedir(SITE + l + '/scoreboard?limit=200&dates=' + d + fresco()), l)).forEach(p => out.push(p)); }); return out; }
const coreOdds = p => (US[p.liga] ? CSP + US[p.liga].core : CORE + p.liga) + '/events/' + p.id + '/competitions/' + p.id + '/odds?limit=25' + fresco();
async function eventosDe(p) { const u = US[p.liga]; return ((await pedir(KAPI + '/events?series_ticker=' + (u ? u.serie : SERIES[p.liga]) + 'GAME&status=open&limit=200' + (u ? '&with_nested_markets=true' : ''))) || {}).events || []; }

async function grabar(dir) {
  const ini = Date.now(), J = new Map(), eventos = {}; let subido = Date.now(), ligas = TODAS, revisado = 0;
  const guardar = () => { J.forEach(g => { if (!g.m.length) return; const d = path.join(dir, US[g.liga] ? g.liga : '', new Date(g.ts).toISOString().slice(0, 10)); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, g.id + '.json.gz'), zlib.gzipSync(JSON.stringify(g, (k, v) => (k[0] === '_' ? undefined : v)))); }); };
  const subir = txt => { guardar(); try { execSync('git add -A && (git diff --cached --quiet || git commit -q -m "vivo ' + txt + ' ' + new Date().toISOString().slice(0, 16) + 'Z") && git push -q origin HEAD:vivo', { cwd: dir, stdio: 'pipe' }); } catch (e) { console.log('no se pudo subir: ' + String(e.stderr || e.message).slice(0, 200)); } subido = Date.now(); };
  while (Date.now() - ini < MAX) {
    const t0 = Date.now(), todas = t0 - revisado > 15 * MIN; if (todas) revisado = t0;
    const L = await lista(todas ? TODAS : ligas), vivos = L.filter(p => activo(p, t0));
    if (!L.length) { console.log('ESPN no contestó; sigo'); await espera(CADA); continue; }
    if (todas) ligas = [...new Set(vivos.map(p => p.liga))];
    for (const p of L) {                                             // los que grababa y ya terminaron: marcador final
      const g = J.get(p.id); if (g && !g.fin && p.st === 'post') { g.fin = [p.gl, p.gv]; g.finTxt = p.det; g.m.push([Math.round((t0 - g.ts) / 1000), 'post', p.min, p.gl, p.gv, p.rl, p.rv, null, null, null]); }
    }
    if (!vivos.length) { if (todas) break; revisado = 0; continue; }
    await tandas(vivos, 5, async p => {
      let g = J.get(p.id);
      if (!g) {
        g = { v: 1, id: p.id, liga: p.liga, h: p.h, a: p.a, ts: p.ts, pre: null, k: null, fin: null, m: [], _busco: 0 };
        try { const f = path.join(dir, US[p.liga] ? p.liga : '', new Date(p.ts).toISOString().slice(0, 10), p.id + '.json.gz'); if (fs.existsSync(f)) g = Object.assign(g, JSON.parse(zlib.gunzipSync(fs.readFileSync(f)))); } catch (e) { }
        J.set(p.id, g);
      }
      const u = US[p.liga], se = u ? u.serie : SERIES[p.liga];
      if (!g.k && Date.now() - g._busco > 10 * MIN) {
        g._busco = Date.now();
        if (!eventos[se] || Date.now() - eventos[se].t > 9 * MIN) eventos[se] = { t: Date.now(), l: await eventosDe(p) };
        const ev = u ? buscarUS(eventos[se].l, p) : buscarEvento(eventos[se].l, p); if (ev) { const n = u ? [p.sh, p.sa] : equiposTitulo(ev.title); g.k = { game: ev.event_ticker, total: ev.event_ticker.replace(se + 'GAME-', se + 'TOTAL-'), h: n[0], a: n[1] }; }
      }
      if (p.st === 'in' && p.m90 > 90) return;                       // prórroga: estos mercados ya se decidieron
      const [od, kg, kt] = await Promise.all([pedir(coreOdds(p)), g.k ? pedir(KAPI + '/markets?limit=20&event_ticker=' + g.k.game) : null, g.k ? pedir(KAPI + '/markets?limit=100&event_ticker=' + g.k.total) : null]);
      if (u) {
        const l2 = od ? R.leer2(od) : { pre: null, vivo: null }; if (l2.pre && (p.st === 'pre' || !g.pre)) g.pre = dk2(l2.pre);
        g.m.push([Math.round((Date.now() - p.ts) / 1000), p.st, p.min, p.gl, p.gv, 0, 0, kg ? leerUS(kg.markets, p) : null, kt ? leerGoles(kt.markets) : null, p.st === 'in' ? dk2(l2.vivo) : null]); return;
      }
      const li = od ? R.leerLineas(od) : { pre: null, vivo: null }; if (li.pre && (p.st === 'pre' || !g.pre)) g.pre = dk(li.pre);
      g.m.push([Math.round((Date.now() - p.ts) / 1000), p.st, p.min, p.gl, p.gv, p.rl, p.rv, kg ? leer1x2(kg.markets, g.k) : null, kt ? leerGoles(kt.markets) : null, p.st === 'in' ? dk(li.vivo) : null]);
    });
    console.log(new Date().toISOString().slice(11, 19) + ' ' + vivos.map(p => p.h + ' ' + p.gl + '-' + p.gv + ' ' + p.a + ' ' + (p.st === 'in' ? p.min + "'" : 'pre') + (J.get(p.id).k ? ' K' : '')).join(' | ').slice(0, 600));
    if (Date.now() - subido > SUBIR) subir('parcial');
    await espera(Math.max(1000, CADA - (Date.now() - t0)));
  }
  subir('fin');
  let n = 0; J.forEach(g => { n += g.m.length; console.log(g.liga + ' ' + g.h + ' - ' + g.a + ': ' + g.m.length + ' muestras · Kalshi ' + (g.k ? g.k.game + ' (' + g.m.filter(x => x[7]).length + ')' : 'no encontrado') + ' · DK en vivo ' + g.m.filter(x => x[9]).length + ' · antes ' + JSON.stringify(g.pre) + ' · final ' + JSON.stringify(g.fin)); });
  console.log('Partidos ' + J.size + ' · muestras ' + n);
}
(async () => {
  if (process.argv[2] === 'hay') { const t = Date.now(), v = (await lista(TODAS)).filter(p => activo(p, t)); console.error(v.length ? v.map(p => p.h + ' - ' + p.a + ' ' + p.st).join(' | ') : 'sin partidos ahora'); console.log(v.length ? 'si' : 'no'); return; }
  if (process.argv[2] === 'probar') {                               // revisa con los partidos de hoy/mañana que se encuentren en Kalshi y que se lean los precios (no guarda nada)
    const t = Date.now(), L = (await lista(TODAS, t)).concat(await lista(TODAS, t + 864e5)), prox = L.filter(p => p.st !== 'post' && p.ts - t < 48 * 36e5), ev = {}; let ok = 0;
    for (const p of prox) {
      const u = US[p.liga], se = u ? u.serie : SERIES[p.liga]; if (!ev[se]) ev[se] = await eventosDe(p);
      if (u) { const e = buscarUS(ev[se], p), g = e && await pedir(KAPI + '/markets?limit=20&event_ticker=' + e.event_ticker), o = e && await pedir(KAPI + '/markets?limit=100&event_ticker=' + e.event_ticker.replace(se + 'GAME-', se + 'TOTAL-')), od = await pedir(coreOdds(p)), li = od ? R.leer2(od) : {}; if (e) ok++; console.log(p.liga + ' ' + p.h + ' - ' + p.a + ' ' + p.st + ' ' + p.min + ' ' + p.gl + '-' + p.gv + ' | ' + (e ? e.event_ticker : 'SIN KALSHI (' + ev[se].length + ')') + ' | ' + JSON.stringify(g && leerUS(g.markets, p)) + ' | ' + Object.keys((o && leerGoles(o.markets)) || {}).length + ' totales | antes ' + JSON.stringify(dk2(li.pre)) + ' | en vivo ' + JSON.stringify(dk2(li.vivo))); continue; }
      const e = buscarEvento(ev[se], p), g = e && await pedir(KAPI + '/markets?limit=20&event_ticker=' + e.event_ticker), o = e && await pedir(KAPI + '/markets?limit=20&event_ticker=' + e.event_ticker.replace(se + 'GAME-', se + 'TOTAL-')), od = await pedir(coreOdds(p)), li = od ? R.leerLineas(od) : {};
      if (e) ok++; console.log(p.liga + ' ' + p.h + ' - ' + p.a + ' ' + p.st + ' ' + p.min + ' | ' + (e ? e.event_ticker : 'SIN KALSHI (' + ev[se].length + ' eventos)') + ' | 1X2 ' + JSON.stringify(g && leer1x2(g.markets, { h: equiposTitulo(e.title)[0], a: equiposTitulo(e.title)[1] })) + ' | goles ' + JSON.stringify(o && leerGoles(o.markets)) + ' | antes ' + JSON.stringify(dk(li.pre)) + ' | en vivo ' + JSON.stringify(dk(li.vivo)));
    }
    Object.keys(ev).forEach(se => console.log('Títulos ' + se + ': ' + ev[se].map(e => e.title.replace(/:.*/, '')).join(' · ').slice(0, 1200)));
    console.log('Encontrados en Kalshi ' + ok + ' de ' + prox.length); return;
  }
  await grabar(process.argv[3] || 'vivo');
})().catch(e => { console.error(e); process.exit(1); });
