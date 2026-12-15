'use strict';
/* OVA · Fútbol: precios de jugador (anota y tiros a puerta) de The Odds API → salida/props-futbol.json (rama «datos»).
   ESPN no publica estas líneas en fútbol. Necesita el secreto ODDS_API_KEY; sin él termina sin hacer nada.
   Gasto: la lista de partidos es gratis; cada partido cuesta 1 crédito por mercado con 1 región (2 por partido). El plan gratis da 500 al mes:
   por eso cada partido se lee UNA vez (el robot recuerda los ya leídos), con tope por corrida y reserva. La clave nunca se imprime. */
const fs = require('fs');
const LIGAS = { 'eng.1': 'soccer_epl', 'esp.1': 'soccer_spain_la_liga', 'ita.1': 'soccer_italy_serie_a', 'ger.1': 'soccer_germany_bundesliga', 'fra.1': 'soccer_france_ligue_one' };
const BASE = 'https://api.the-odds-api.com/v4/sports/', HORAS = 26, TOPE = 30, RESERVA = 10;
const imp = a => { a = +a; return !isFinite(a) || Math.abs(a) < 100 ? null : a > 0 ? 100 / (a + 100) : -a / (-a + 100); };
const medio = l => { l = l.slice().sort((a, b) => a - b); const n = l.length; return n % 2 ? l[(n - 1) / 2] : (l[n / 2 - 1] + l[n / 2]) / 2; };
const amer = p => Math.round(p >= .5 ? -100 * p / (1 - p) : 100 * (1 - p) / p);

/* respuesta de un partido → {jugador: {gol|sog|sog2: {p, c, justo, n}}}. justo = la casa dio los dos lados y se quitó el margen */
function leerJuego(j) {
  const f = {};   // jugador|tipo → [{s: precio del Sí/Más, n: precio del No/Menos}]
  for (const b of (j && j.bookmakers) || []) for (const m of b.markets || []) {
    const t = {};
    for (const o of m.outcomes || []) {
      const nom = String(o.description || '').replace(/[<>"`]/g, '').trim(), p = imp(o.price); if (!nom || !p) continue;
      let k = null;
      if (m.key === 'player_goal_scorer_anytime') k = 'gol';
      else if (m.key === 'player_shots_on_target') k = +o.point === .5 ? 'sog' : +o.point === 1.5 ? 'sog2' : null;
      if (!k) continue;
      const x = t[nom + '|' + k] = t[nom + '|' + k] || {};
      if (/^(yes|over)$/i.test(o.name)) x.s = p; else if (/^(no|under)$/i.test(o.name)) x.n = p;
    }
    for (const q in t) if (t[q].s) (f[q] = f[q] || []).push(t[q]);
  }
  const out = {};
  for (const q in f) {
    const i = q.lastIndexOf('|'), nom = q.slice(0, i), k = q.slice(i + 1), dos = f[q].filter(x => x.n), justo = dos.length > 0;
    const p = justo ? medio(dos.map(x => x.s / (x.s + x.n))) : medio(f[q].map(x => x.s));
    (out[nom] = out[nom] || {})[k] = { p: +p.toFixed(3), c: amer(medio(f[q].map(x => x.s))), justo, n: f[q].length };
  }
  return out;
}
/* partidos que tocan hoy: en las próximas 26 h, no leídos, los que empiezan antes primero */
function elegir(evs, viejos, ahora) {
  const ya = new Set(viejos.map(g => g.id));
  return evs.filter(e => e.ts > ahora && e.ts - ahora < HORAS * 36e5 && !ya.has(e.id)).sort((a, b) => a.ts - b.ts).slice(0, TOPE);
}
async function main() {
  const key = process.env.ODDS_API_KEY;
  if (!key) { console.log('Falta el secreto ODDS_API_KEY: no se hace nada.'); return; }
  const ahora = Date.now(); let viejo = { juegos: [] }, quedan = Infinity;
  try { viejo = JSON.parse(fs.readFileSync(process.env.ANTERIOR || 'anterior.json', 'utf8')); } catch (e) { }
  const pedir = async u => { const r = await fetch(BASE + u + (u.includes('?') ? '&' : '?') + 'apiKey=' + encodeURIComponent(key)); const q = parseFloat(r.headers.get('x-requests-remaining')); if (isFinite(q)) quedan = q; if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); };
  const evs = []; let fallos = 0;
  for (const lg in LIGAS) try { for (const e of await pedir(LIGAS[lg] + '/events')) evs.push({ id: e.id, lg, ts: Date.parse(e.commence_time), local: e.home_team, visita: e.away_team }); } catch (e) { fallos++; console.log(lg, e.message); }
  if (fallos === Object.keys(LIGAS).length) throw new Error('The Odds API no respondió en ninguna liga');
  const juegos = (viejo.juegos || []).filter(g => g.ts > ahora - 12 * 36e5); let con = 0;
  for (const e of elegir(evs, juegos, ahora)) {
    if (quedan < RESERVA) { console.log('Quedan ' + quedan + ' créditos: se para aquí.'); break; }
    try { const j = leerJuego(await pedir(LIGAS[e.lg] + '/events/' + e.id + '/odds?regions=us&oddsFormat=american&markets=player_goal_scorer_anytime,player_shots_on_target')), n = Object.keys(j).length; console.log(e.lg, e.local, '-', e.visita, n + ' jugadores');
      if (n) { con++; juegos.push({ ...e, leido: ahora, j }); } } catch (x) { console.log(e.local, x.message); }   /* sin líneas no se guarda: mañana se intenta otra vez si no ha empezado */
  }
  fs.mkdirSync('salida', { recursive: true });
  fs.writeFileSync('salida/props-futbol.json', JSON.stringify({ act: ahora, quedan: isFinite(quedan) ? quedan : null, juegos }));
  console.log(con + ' partidos nuevos con líneas, ' + juegos.length + ' en el archivo, quedan ' + quedan + ' créditos');
}
module.exports = { leerJuego, elegir, LIGAS, amer, imp };
if (require.main === module) main().catch(e => { console.log('ERROR', e.message); process.exit(1); });
