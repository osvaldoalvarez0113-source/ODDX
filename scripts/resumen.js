/* ===================================================================
   RESUMEN DE LA MAÑANA (GitHub Actions, Node 20+)  ·  idea de Osvaldo 25-nov-2026
   Un solo aviso por ntfy que junta lo que ya se midió que sirve, para los juegos de las próximas 20 h:
     ✅ Coinciden: el favorito del mercado (55%+) es el mismo que escoge el Modelo OVA y no tiene una baja que pesa
        (robot de lesionados). El % es el del mercado: de cada 100 así, gana más o menos ese número.
     📊 La racha engaña (NBA): el no favorito viene 2+ victorias mejor en los últimos 10 → el favorito es más seguro (forma.js).
     🚑 Bajas que pesan de las últimas 36 h.
   Lee: la liga de ODDX (liga-registro.json: mercado y Modelo OVA), lesiones-*.json (rama datos) y cierres-nba.json.
   1-dic-2026: TIGRE se eliminó (medido: sus señales acertaban lo mismo que la cuota); ya no se lee ni se usa su ficha.
   Solo lee: no toca la app ni los otros robots. Las funciones puras se exportan para las pruebas (pruebas.js).
   =================================================================== */
const ENV = process.env;
const NTFY = (ENV.NTFY_TOPIC || '').trim();
const RAW = 'https://raw.githubusercontent.com/osvaldoalvarez0113-source/';
const URL = {
  liga: ENV.LIGA_URL || RAW + 'ODDX/liga/liga-registro.json',
  les: dep => (ENV.DATOS_BASE || RAW + 'ODDX/datos/') + 'lesiones-' + dep + '.json',
  cierres: ENV.CIERRES_URL || RAW + 'ODDX/cierres/cierres-nba.json'
};
const HORAS = parseFloat(ENV.HORAS || '20'), FAV = 0.55;
const NOMDEP = { nba: 'NBA', nhl: 'NHL', nfl: 'NFL', ncaab: 'NCAA Básquet', ncaaf: 'NCAA Fútbol', futbol: 'Fútbol', mlb: 'MLB', ucl: 'Champions', uel: 'Europa League', eng: 'Premier', esp: 'LaLiga', ita: 'Serie A', ger: 'Bundesliga', fra: 'Ligue 1', mls: 'MLS', mex: 'Liga MX' };

function hora(ts) { try { return new Date(ts).toLocaleTimeString('es-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } }
function dia(ts) { try { return new Date(ts).toLocaleDateString('es-US', { timeZone: 'America/Chicago', weekday: 'short', day: 'numeric', month: 'short' }); } catch (e) { return ''; } }
function pct(x) { return Math.round(x * 100) + '%'; }

/* el favorito del mercado de un juego de la liga: p.mercado = [local, visita, empate] */
function favorito(it) {
  const p = it && it.p && it.p.mercado; if (!p || p.length < 2) return null;
  const pH = p[0], pA = p[1];
  if (!(pH > 0) || !(pA > 0)) return null;
  return pH >= pA ? { lado: 0, p: pH, eq: it.local, rival: it.visita } : { lado: 1, p: pA, eq: it.visita, rival: it.local };
}
/* el Modelo OVA (p.modelo = [local, visita, empate]) ¿qué lado escoge? */
function ladoModelo(it) {
  const m = it && it.p && (it.p.modelo || it.p['modelo-solo']); if (!m) return null;
  return { lado: m[0] >= m[1] ? 0 : 1, p: Math.max(m[0], m[1]) };
}
/* últimos 10 de la temporada en curso por abreviatura, con el archivo de cierres de ESPN (temps -> juegos) */
function ultimos10(cierres, antesDe) {
  const T = (cierres && cierres.temps) || {}, sk = Object.keys(T).sort().pop(); if (!sk) return {};
  const G = (T[sk].juegos || []).filter(g => g.done && !g.skip && g.ty !== 1 && g.ts < antesDe && g.hs !== g.as).sort((a, b) => a.ts - b.ts);
  const h = {};
  G.forEach(g => { [[g.abH, g.hs > g.as], [g.abA, g.as > g.hs]].forEach(([ab, w]) => { (h[ab] = h[ab] || []).push(w ? 1 : 0); }); });
  const out = {}; Object.keys(h).forEach(ab => { const u = h[ab].slice(-10); if (u.length === 10) out[ab] = u.reduce((a, b) => a + b, 0); });
  return out;
}
/* abreviaturas de ESPN por id de juego (cierres-nba trae también los juegos por jugar) */
function abreviaturas(cierres) {
  const T = (cierres && cierres.temps) || {}, out = {};
  Object.keys(T).forEach(k => (T[k].juegos || []).forEach(g => { if (g && g.id) out[String(g.id)] = { h: g.abH, a: g.abA }; }));
  return out;
}
function tieneBaja(bajas, nombre) {
  if (!nombre) return null;
  return (bajas || []).find(b => b.pesa && (b.eq === nombre || b.eq.endsWith(' ' + nombre) || nombre.endsWith(' ' + b.eq))) || null;
}

function armar(registro, bajas, u10, ahora, abrev) {
  const items = (registro && registro.items) || {};
  const juegos = Object.keys(items).map(k => items[k]).filter(it => it && it.ts > ahora && it.ts <= ahora + HORAS * 36e5 && it.dep !== 'tenis');
  const coinciden = [], racha = [];
  juegos.forEach(it => {
    const f = favorito(it); if (!f || f.p < FAV) return;
    const mo = ladoModelo(it), baja = tieneBaja(bajas, f.eq);
    const base = { dep: it.dep, ts: it.ts, fav: f.eq, rival: f.rival, p: f.p, local: f.lado === 0, otroDia: dia(it.ts) !== dia(ahora) };
    if (mo && mo.lado === f.lado && !baja) coinciden.push(Object.assign({ mod: mo.p }, base));
    const ab = abrev && abrev[String(it.ext)];
    if (it.dep === 'nba' && u10 && ab) {
      const abF = f.lado === 0 ? ab.h : ab.a, abR = f.lado === 0 ? ab.a : ab.h;
      const uf = u10[abF], ur = u10[abR];
      if (uf != null && ur != null && ur - uf >= 2) racha.push(Object.assign({ uf: uf, ur: ur }, base));
    }
  });
  const orden = (a, b) => b.p - a.p;
  return { coinciden: coinciden.sort(orden), racha: racha.sort(orden), bajas: (bajas || []).filter(b => b.pesa), juegos: juegos.length };
}
function linea(x) { return (NOMDEP[x.dep] || x.dep.toUpperCase()) + ' ' + (x.otroDia ? dia(x.ts) + ' ' : '') + hora(x.ts) + ' · ' + x.fav + ' ' + pct(x.p) + (x.local ? ' vs ' : ' @ ') + x.rival; }
function mensaje(r, ahora) {
  const L = [];
  if (r.coinciden.length) { L.push('✅ COINCIDEN (mercado + Modelo OVA, sin bajas):'); r.coinciden.slice(0, 8).forEach(x => L.push('• ' + linea(x) + ' · modelo ' + pct(x.mod))); }
  else L.push('✅ Hoy ningún favorito tiene todo a favor. Mejor no forzar.');
  if (r.racha.length) { L.push(''); L.push('📊 LA RACHA ENGAÑA (NBA, el favorito es más seguro):'); r.racha.slice(0, 5).forEach(x => L.push('• ' + linea(x) + ' · últimos 10: ' + x.uf + '-' + (10 - x.uf) + ' contra ' + x.ur + '-' + (10 - x.ur))); }
  if (r.bajas.length) { L.push(''); L.push('🚑 BAJAS QUE PESAN (36 h):'); r.bajas.slice(0, 6).forEach(b => L.push('• ' + b.eq + ': ' + b.n + ' ' + b.s + (b.linea && b.linea.ahora != null ? ' · línea ' + b.linea.abre + '% → ' + b.linea.ahora + '%' : ''))); }
  L.push(''); L.push(r.juegos + ' juegos revisados. El % es el del mercado: de cada 100 así, gana más o menos ese número. Nada es seguro.');
  let cuerpo = L.join('\n'); if (Buffer.byteLength(cuerpo) > 3900) cuerpo = cuerpo.slice(0, 3800) + '\n…';
  return { titulo: 'Resumen OVA · ' + dia(ahora), cuerpo: cuerpo };
}
module.exports = { favorito, ladoModelo, ultimos10, abreviaturas, tieneBaja, armar, mensaje };
if (require.main !== module) return;

async function pedir(url) {
  for (let i = 0; i < 3; i++) {
    try { const r = await fetch(url, { headers: { 'user-agent': 'ova-resumen' } }); if (r.ok) return await r.json(); if (r.status === 404) return null; } catch (e) { }
    await new Promise(r => setTimeout(r, 1500 * (i + 1)));
  }
  return null;
}
(async () => {
  const ahora = Date.now();
  const [registro, cierres] = await Promise.all([pedir(URL.liga), pedir(URL.cierres)]);
  let bajas = [];
  for (const dep of ['nba', 'nhl', 'nfl']) { const l = await pedir(URL.les(dep)); if (l && l.bajas) bajas = bajas.concat(l.bajas.filter(b => Date.parse(b.v) > ahora - 36 * 36e5)); }
  console.log('liga: ' + (registro ? Object.keys(registro.items || {}).length + ' juegos' : 'NO LLEGÓ') + ' · cierres NBA: ' + (cierres ? 'sí' : 'no') + ' · bajas: ' + bajas.length);
  if (!registro) { console.log('Sin la liga no hay resumen.'); process.exitCode = 1; return; }
  const r = armar(registro, bajas, ultimos10(cierres, ahora), ahora, abreviaturas(cierres)), m = mensaje(r, ahora);
  console.log('\n' + m.titulo + '\n' + m.cuerpo);
  if (!NTFY) { console.log('\n(sin NTFY_TOPIC: no se envía)'); return; }
  const titulo = m.titulo.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\x20-\x7E]/g, '').trim();
  try { const res = await fetch('https://ntfy.sh/' + encodeURIComponent(NTFY), { method: 'POST', headers: { Title: titulo, Tags: 'sunrise' }, body: m.cuerpo }); console.log('aviso ' + (res.ok ? 'enviado' : 'FALLO ' + res.status)); }
  catch (e) { console.log('aviso FALLO ' + e.message); process.exitCode = 1; }
})();
