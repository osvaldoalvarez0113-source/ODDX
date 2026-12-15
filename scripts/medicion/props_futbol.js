'use strict';
/* OVA · Fútbol: ¿pega lo que dice el precio de los jugadores? Líneas de APERTURA de DraftKings en ESPN (la «actual» de un partido ya jugado puede ser
   de en vivo) contra lo que hizo el jugador según la alineación de ESPN. Solo los que jugaron (si no juega, la casa devuelve).
   Sale una tabla por jugada y por tramo, y la corrección a·logit(p)+b ajustada en una temporada y probada en la otra.
   Uso: node scripts/medicion/props_futbol.js  (necesita internet a ESPN; se corre en GitHub Actions) */
const fs = require('fs'), J = require('../../jugfutbol.js');
const S = 'https://site.api.espn.com/apis/site/v2/sports/soccer/', C = 'https://sports.core.api.espn.com/v2/sports/soccer/leagues/';
const LIGAS = ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1'], TIPO = { 'Anytime Goalscorer': 'gol', 'Shots on Target Milestones': 'sog', 'Assists Milestones': 'ast' };
const dorm = ms => new Promise(r => setTimeout(r, ms));
async function g(u) { for (let i = 0; i < 3; i++) { try { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); if (r.ok) return await r.json(); if (r.status === 404 || r.status === 400) return null; } catch (e) { } await dorm(700 * (i + 1)); } return null; }
async function pool(l, n, f) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < l.length) { const k = i++; await f(l[k], k); } })); }
const ymd = t => new Date(t).toISOString().slice(0, 10).replace(/-/g, '');
(async () => {
  const dias = []; const hoy = Date.now();
  for (const [t, a, b] of [['2025-26', Date.UTC(2025, 7, 10), Date.UTC(2026, 4, 28)], ['2026-27', Date.UTC(2026, 7, 10), hoy - 12 * 36e5]]) for (let d = a; d <= b; d += 864e5) for (const lg of LIGAS) dias.push({ t, lg, d });
  const ev = {}; await pool(dias, 8, async x => { const j = await g(S + x.lg + '/scoreboard?dates=' + ymd(x.d)); for (const e of (j && j.events) || []) if (e.status.type.completed) ev[e.id] = { id: e.id, lg: x.lg, t: x.t, ts: Date.parse(e.date) }; });
  const L = Object.values(ev); console.log('partidos terminados', L.length); const filas = []; let con = 0, sin = 0, noal = 0; const CL = {}, DIAG = [];
  await pool(L, 6, async e => {
    const b = C + e.lg + '/events/' + e.id + '/competitions/' + e.id + '/odds/100/propBets?limit=1000&page=', a = await g(b + 1); let it = (a && a.items) || [];
    for (let p = 2; p <= ((a && a.pageCount) || 1); p++) it = it.concat(((await g(b + p)) || {}).items || []);
    it = it.filter(x => x.athlete && TIPO[x.type && x.type.name] && x.open && x.open.over && x.open.over.decimal > 1); if (!it.length) { sin++; return; }
    const r = J.leerResumen(await g(S + e.lg + '/summary?event=' + e.id)); if (!r) { noal++; return; } con++; CL[e.t] = (CL[e.t] || 0) + 1;
    const por = {}; r.forEach(q => q.jug.forEach(x => { por[x.id] = x; }));
    const G = {}, O = {}; for (const x of it) { const id = (/athletes\/(\d+)/.exec(x.athlete.$ref) || [])[1]; if (TIPO[x.type.name] === 'gol') G[id] = 1 / x.open.over.decimal; if (TIPO[x.type.name] === 'sog') O[id] = [x.open.target && +x.open.target.value, x.current && x.current.target && +x.current.target.value, 1 / x.open.over.decimal]; }
    for (const id in G) if (por[id] && por[id].tit && por[id].sog !== null) DIAG.push({ g: G[id], o: O[id] || [0, 0, 0], s: por[id].sog });
    for (const x of it) {
      const id = (/athletes\/(\d+)/.exec(x.athlete.$ref) || [])[1], q = por[id]; if (!q || !q.jugo) continue;
      const k = TIPO[x.type.name], m = k === 'gol' ? 1 : x.open.target && +x.open.target.value; if (!m) continue;
      const v = k === 'gol' ? q.g : k === 'sog' ? q.sog : q.a; if (v === null) continue;
      filas.push({ t: e.t, ev: e.id, k: k + (k === 'gol' ? '' : m), p: 1 / x.open.over.decimal, y: v >= m ? 1 : 0, tit: q.tit ? 1 : 0 });
    }
  });
  console.log('con líneas', con, JSON.stringify(CL), 'sin líneas', sin, 'sin alineación', noal, 'filas', filas.length);
  for (const [x, y] of [[.05, .1], [.1, .15], [.15, .2], [.2, .25], [.25, .3], [.3, .35], [.35, .45]]) { const l = DIAG.filter(r => r.g >= x && r.g < y), f = z => z.length + ' → 1+:' + (100 * z.filter(r => r.s >= 1).length / (z.length || 1)).toFixed(1) + ' 2+:' + (100 * z.filter(r => r.s >= 2).length / (z.length || 1)).toFixed(1);
    console.log('DIAG gol', x, '| todos', f(l), '| línea 1+', f(l.filter(r => r.o[0] === 1)), 'precio', (100 * l.filter(r => r.o[0] === 1).reduce((s, r) => s + r.o[2], 0) / (l.filter(r => r.o[0] === 1).length || 1)).toFixed(1), '| línea 2+', f(l.filter(r => r.o[0] === 2)), '| otra', f(l.filter(r => r.o[0] !== 1 && r.o[0] !== 2)), '| actual 1', f(l.filter(r => r.o[1] === 1)), '| actual 2', f(l.filter(r => r.o[1] === 2))); }
  const lg = p => Math.log(p / (1 - p)), sg = z => 1 / (1 + Math.exp(-z));
  const ajusta = l => { let a = 1, b = 0; for (let i = 0; i < 40; i++) { let ga = 0, gb = 0, haa = 1e-6, hab = 0, hbb = 1e-6; for (const r of l) { const x = lg(r.p), q = sg(a * x + b), w = q * (1 - q), e = r.y - q; ga += e * x; gb += e; haa += w * x * x; hab += w * x; hbb += w; } const D = haa * hbb - hab * hab; a += (hbb * ga - hab * gb) / D; b += (haa * gb - hab * ga) / D; } return [a, b]; };
  const ll = (l, f) => l.reduce((s, r) => { const q = f(r.p); return s - (r.y ? Math.log(q) : Math.log(1 - q)); }, 0) / l.length;
  if (!process.env.DIAG) for (const grupo of ['todos', 'titulares']) for (const k of ['gol', 'sog1', 'sog2', 'sog3', 'ast1']) {
    const l = filas.filter(r => r.k === k && (grupo === 'todos' || r.tit)); if (l.length < 200) { console.log(grupo, k, 'n', l.length, '(pocos)'); continue; }
    console.log('\n' + grupo, k, 'n', l.length, 'dice', (100 * l.reduce((s, r) => s + r.p, 0) / l.length).toFixed(1), 'pasó', (100 * l.reduce((s, r) => s + r.y, 0) / l.length).toFixed(1));
    for (const [x, y] of [[0, .1], [.1, .2], [.2, .3], [.3, .4], [.4, .5], [.5, .6], [.6, .7], [.7, .8], [.8, 1]]) { const z = l.filter(r => r.p >= x && r.p < y); if (z.length >= 30) console.log('  ', x + '-' + y, 'n', z.length, 'dice', (100 * z.reduce((s, r) => s + r.p, 0) / z.length).toFixed(1), 'pasó', (100 * z.reduce((s, r) => s + r.y, 0) / z.length).toFixed(1)); }
    const A = l.filter(r => r.t === '2025-26'), B = l.filter(r => r.t === '2026-27'); const tot = ajusta(l); console.log('   corrección (todo) a', tot[0].toFixed(3), 'b', tot[1].toFixed(3), 'nA', A.length, 'nB', B.length);
    for (const [n, e, p] of [['25-26→26-27', A, B], ['26-27→25-26', B, A]]) if (e.length > 150 && p.length > 150) { const c = ajusta(e), f = q => sg(c[0] * lg(q) + c[1]); console.log('   ' + n, 'a', c[0].toFixed(3), 'b', c[1].toFixed(3), 'error precio', ll(p, q => q).toFixed(4), 'corregido', ll(p, f).toFixed(4), '| dice corregido', (100 * p.reduce((s, r) => s + f(r.p), 0) / p.length).toFixed(1), 'pasó', (100 * p.reduce((s, r) => s + r.y, 0) / p.length).toFixed(1)); }
  }
})();
