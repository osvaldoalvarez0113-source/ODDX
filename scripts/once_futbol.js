/* ===================================================================
   OVA · FÚTBOL: el valor de mercado del once CONFIRMADO, como competidor de la liga («Modelo OVA + once»).
   Medido en 10,696 partidos (docs/MEDICION-VALOR-ONCE-FUTBOL-2026-12.md): 52.3% → 52.7% de aciertos, mejora en las dos direcciones; el
   mercado ya lo trae, por eso NO toca el % de la app: solo compite.
   1) valores-futbol.json: valor de cada jugador de las 5 ligas (scripts/valores_futbol.js, lista de Transfermarkt del 19-nov-2026).
   2) Cuando ESPN publica la alineación (1 hora antes), se busca a cada titular en esa lista y se suma lo que valen.
   3) puntaje local = b·ln(pL) + l + c·dV · empate = b·ln(pE) + e · visita = b·ln(pV) − c·dV, con dV = ln(valor local / valor visita).
   Uso: node scripts/once_futbol.js probar   (con internet: cuántos titulares reconoce en los partidos de los últimos 14 días)
   =================================================================== */
'use strict';
const fs = require('fs'), path = require('path');
const W = { b: 0.6196, l: 0.1501, e: 0.0153, c: 0.238 };   // ajustados con 2020-21 a 2025-26 (scripts/medicion/valor_futbol.py)
const MIN = 9;                                              // menos de 9 titulares reconocidos: no hay pronóstico (igual que en la medición)
const LETRA = { 'ø': 'o', 'ł': 'l', 'đ': 'd', 'ð': 'd', 'ß': 'ss', 'æ': 'ae', 'œ': 'oe', 'ı': 'i', 'þ': 'th', 'ə': 'e' };
const norm = s => String(s || '').toLowerCase().replace(/[øłđðßæœıþə]/g, c => LETRA[c]).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’`.]/g, '').replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
function distancia(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q.push(Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1] ? 1 : 0))); p = q; }
  return p[b.length];
}
/* un titular de ESPN dentro de la plantilla de su club, de lo más seguro a lo menos; con dos posibles, ninguno */
function enClub(x, plantel) {
  const k = norm(x.n), p = k.split(' '), uno = l => (l.length === 1 ? l[0] : null), ap = p[p.length - 1], otro = j => j.k.split(' ');
  if (!k) return null;
  const ord = l => l.slice().sort().join(' ');
  return uno(plantel.filter(j => j.k === k)) || uno(plantel.filter(j => ord(otro(j)) === ord(p) || j.k.replace(/ /g, '') === k.replace(/ /g, ''))) ||
    uno(plantel.filter(j => { const q = otro(j); return p.every(t => q.includes(t)) || q.every(t => p.includes(t)); })) ||
    (x.num ? uno(plantel.filter(j => j.num === x.num && otro(j).some(t => t.length > 2 && p.some(u => u === t || (u.slice(0, 4) === t.slice(0, 4) && u.length > 3))))) : null) ||
    uno(plantel.filter(j => { const q = otro(j); return q[q.length - 1] === ap && q[0][0] === p[0][0]; })) ||
    (k.length >= 8 ? uno(plantel.filter(j => distancia(j.k, k) <= 2)) : null);
}
/* once = [{n: nombre, num: camiseta}] → {club, n, valor (millones), faltan} o null. El club sale por votos de los propios titulares */
function valorOnce(once, L) {
  if (!L || !Array.isArray(once) || once.length !== 11) return null;
  const J = L._j || (L._j = L.j.map(r => ({ n: r[0], k: norm(r[0]), club: r[1], v: r[2], num: r[3] }))), votos = {};
  once.forEach(x => { const k = norm(x.n), c = J.filter(j => j.k === k); if (c.length === 1) votos[c[0].club] = (votos[c[0].club] || 0) + 1; });
  const o = Object.entries(votos).sort((a, b) => b[1] - a[1]); if (!o.length || o[0][1] < 4 || (o[1] && o[0][1] < 2 * o[1][1])) return null;
  const club = +o[0][0], plantel = J.filter(j => j.club === club), usados = new Set(), faltan = [], parecidos = []; let s = 0, n = 0;
  once.forEach(x => {
    let j = enClub(x, plantel.filter(q => !usados.has(q)));
    if (!j) { const k = norm(x.n), c = J.filter(q => q.k === k && !usados.has(q)); if (c.length === 1 && k.indexOf(' ') > 0) j = c[0]; }   // cambió de club después de la lista
    if (j) { usados.add(j); if (j.k !== norm(x.n)) parecidos.push(x.n + ' = ' + j.n); else if (j.club !== club) parecidos.push(x.n + ' (otro club)'); }
    if (j && j.v > 0) { s += j.v; n++; } else faltan.push(x.n);
  });
  return { club, n, valor: s, faltan, parecidos };   // el que no está (casi siempre un juvenil) suma 0, igual que en la medición
}
/* p = [local, visita, empate] del Modelo OVA; vL y vV = valorOnce de cada lado. Devuelve en el mismo orden */
function conOnce(p, vL, vV) {
  if (!p || !vL || !vV || vL.n < MIN || vV.n < MIN || vL.club === vV.club || !(p[2] > 0)) return null;
  const d = Math.log(vL.valor / vV.valor), lg = x => Math.log(Math.max(x, 1e-6)), z = [W.b * lg(p[0]) + W.l + W.c * d, W.b * lg(p[1]) - W.c * d, W.b * lg(p[2]) + W.e], e = z.map(Math.exp), S = e[0] + e[1] + e[2];
  return e.map(x => x / S);
}
/* resumen de ESPN → los 11 de cada lado (o null si todavía no salen) */
function oncesDe(j) {
  const o = {}; ((j && j.rosters) || []).forEach(r => { const l = (r.roster || []).filter(p => p.starter === true).map(p => ({ n: (p.athlete && (p.athlete.displayName || p.athlete.fullName)) || '', num: +p.jersey || 0 })); if (l.length === 11) o[r.homeAway === 'home' ? 'h' : 'a'] = l; });
  return o.h && o.a ? [o.h, o.a] : null;
}
function cargar(ahora) {
  try { const d = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'valores-futbol.json'), 'utf8')); return (ahora || Date.now()) < Date.parse(d.hasta) ? d : null; } catch (e) { return null; }
}
module.exports = { W, MIN, norm, enClub, valorOnce, conOnce, oncesDe, cargar };

if (require.main === module && process.argv[2] === 'probar') (async () => {
  const V = cargar(), E = 'https://site.api.espn.com/apis/site/v2/sports/soccer/', get = async u => { for (let i = 0; i < 3; i++) { try { const r = await fetch(u); if (r.ok) return await r.json(); } catch (e) { } await new Promise(z => setTimeout(z, 900)); } return null; };
  const f = t => new Date(t).toISOString().slice(0, 10).replace(/-/g, ''); let tot = 0, rec = 0, lados = 0, par = new Set(), sirven = 0, part = 0, ok = 0;
  for (const l of Object.keys(V.ligas)) {
    const vistos = {}; for (let d = 0; d < 14; d++) { const j = await get(E + l + '/scoreboard?dates=' + f(Date.now() - d * 864e5)); ((j && j.events) || []).forEach(e => { const t = e.status || (e.competitions && e.competitions[0].status); if (t && t.type && t.type.completed) vistos[e.id] = e; }); }   // día por día: ESPN no siempre respeta un rango
    const ev = Object.values(vistos);
    for (const e of ev) {
      const o = oncesDe(await get(E + l + '/summary?event=' + e.id)); part++; if (!o) { console.log(l, e.name, 'sin alineación'); continue; }
      const v = o.map(x => valorOnce(x, V.ligas[l]));
      v.forEach((x, i) => { lados++; tot += 11; if (x) { rec += x.n; if (x.n >= MIN) sirven++; x.parecidos.forEach(z => par.add(z)); } if (!x || x.faltan.length) console.log(' ', l, e.name, i ? 'visita' : 'local', x ? V.ligas[l].clubes[x.club] + ' faltan: ' + x.faltan.join(', ') : 'CLUB NO ENCONTRADO: ' + o[i].map(q => q.n).join(', ')); });
      if (conOnce([0.4, 0.3, 0.3], v[0], v[1])) { ok++; console.log(l, e.name, '|', V.ligas[l].clubes[v[0].club], v[0].valor.toFixed(0) + 'M', '-', V.ligas[l].clubes[v[1].club], v[1].valor.toFixed(0) + 'M'); }
    }
  }
  console.log('PARECIDOS: ' + [...par].join(' · '));
  console.log(`PRUEBA: ${part} partidos, con pronóstico ${ok}; titulares reconocidos ${rec} de ${tot} (${(100 * rec / tot).toFixed(1)}%); equipos que sirven ${sirven} de ${lados}`);
})();
