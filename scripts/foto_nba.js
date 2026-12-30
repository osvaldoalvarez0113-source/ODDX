'use strict';
/* LA FOTO DE BAJAS ANTES DE CADA JUEGO DE NBA (29-dic-2026, aprobada por Osvaldo). Rama «datos», foto-nba.json.
   Para qué: medir si las bajas mueven los puntos de un equipo más de lo que cuenta la línea, usando solo lo que se sabía ANTES del juego
   (docs/MEDICION-BAJAS-POSICION-2026-12.md: con quién jugó de verdad daba 52.2%; hace falta la lista de antes). No cambia ningún %.
   En cada corrida de lesiones.yml vuelve a tomar la foto de los juegos que empiezan en 3 horas o menos; al empezar, la última se queda para siempre.
     juegos: { idESPN: { t: hora del juego, v: cuándo se tomó, h: [idEquipo, [[jugador, estado]]], a: [...], sp: línea del local, tot: total, ml: [local, visita] } }
   Uso: node scripts/foto_nba.js <salida/lesiones-nba.json> <salida/odds-nba.json> <foto-nba.json>   (lee y escribe el último; si está dañado no lo pisa) */
const fs = require('fs'), ANTES = 3 * 36e5, CORTO = { out: 'O', doubtful: 'D', questionable: 'Q', 'day-to-day': 'GTD', probable: 'P', suspension: 'O', 'injured reserve': 'O' };
const num = v => { const n = parseFloat(String(v == null ? '' : v).replace(/^[ou]/i, '').replace(/^even$/i, '100')); return isFinite(n) ? n : null; };
/* la línea de ahora: ESPN la llama «close» antes del juego */
function linea(o) { if (!o) return {}; const f = (k, l, c) => { const z = o[k] && o[k][l], q = z && (z.close || z.current); return q ? num(q[c]) : null; }, sp = f('pointSpread', 'home', 'line'), tot = f('total', 'over', 'line'); return { sp: sp == null ? num(o.spread) : sp, tot: tot == null ? num(o.overUnder) : tot, ml: [f('moneyline', 'home', 'odds'), f('moneyline', 'away', 'odds')] }; }
function foto(prev, L, O, ahora) {
  const out = Object.assign({}, prev && prev.juegos); let n = 0;
  if (!L || !L.equipos || !(ahora - Date.parse(L.generado) < 36e5)) return { juegos: out, n };   /* sin lista fresca no se toma: una foto vieja engaña más que ninguna */
  (L.juegan || []).forEach(g => {
    const t = Date.parse(g.t); if (!g.id || !(t > ahora) || t - ahora > ANTES) return;
    const e = k => { const z = L.equipos[k]; return z ? [z.id, z.l.map(x => [x.n, CORTO[String(x.s).toLowerCase()] || x.s])] : ['', [], k]; }, o = O && O.juegos && O.juegos[g.id];   /* sin entrada = ESPN no lista a nadie de ese equipo */
    out[g.id] = Object.assign({ t, v: Date.parse(L.generado), h: e(g.h), a: e(g.a) }, linea(o && o.o)); n++;
  });
  return { juegos: out, n };
}
module.exports = { foto, linea, ANTES };
if (require.main === module) {
  const [l, o, f] = process.argv.slice(2), lee = x => { try { return JSON.parse(fs.readFileSync(x, 'utf8')); } catch (e) { return null; } }, hay = fs.existsSync(f), prev = lee(f);
  if (hay && (!prev || !prev.juegos)) { console.log('::warning::foto-nba.json está dañado: no lo toco'); process.exit(0); }
  const r = foto(prev, lee(l), lee(o), Date.now()); if (!r.n) { console.log('foto NBA: ningún juego en 3 horas · guardados ' + Object.keys(r.juegos).length); process.exit(0); }
  fs.writeFileSync(f, JSON.stringify({ v: 1, juegos: r.juegos })); console.log('foto NBA: ' + r.n + ' juegos · guardados ' + Object.keys(r.juegos).length);
}
