'use strict';
/* LA EQUILIBRADA (23-dic-2026): docs/MEDICION-EQUILIBRADA-2026-12.md. Hecho desde lineas_us.js, con los mismos datos y los mismos argumentos */
/* Hándicap y puntos de cada equipo en NBA, NHL, NFL y MLB: ¿el % que sale del precio acierta, y la regla los escoge bien? (docs/MEDICION-LINEAS-US-2026-12.md)
   Igual que razonamiento_us.js, más las jugadas nuevas. ¿La jugada que escoge el razonamiento acierta lo que dice su % en NBA, NHL, NFL y MLB? Uso: node scripts/medicion/razonamiento_us.js carpeta
   carpeta: cierres-mlb.json, cierres-nba.json (rama cierres), datos-nhl.json, datos-nfl.json (rama datos-nhl-nfl), filas_nba.json (rama resultados-nba-6t) y nba-box.json (rama datos-nba-box).
   Cada juego solo con lo de antes de esa temporada: últimos 5, récord, casa y fuera, si jugó ayer y puntos. Sin bajas: no están en estos datos. */
const fs = require('fs'), C = require('../../calculadora.js'), D = process.argv[2] + '/', J = f => JSON.parse(fs.readFileSync(D + f));
const us = v => C.dec(v, 'us'), deTemps = j => Object.entries(j.temps).flatMap(([t, x]) => x.juegos.filter(g => g.done && !g.skip).map(g => ({ t, id: g.id, ts: g.ts, h: g.h, a: g.a, hs: g.hs, as: g.as, ml: g.linea && g.linea.ml, tot: g.linea && g.linea.tot, ou: g.linea && g.linea.ou, sp: g.linea && g.linea.sp, so: g.linea && g.linea.spOdds })));
const L = {}; L.mlb = deTemps(J('cierres-mlb.json')); L.nhl = deTemps(J('datos-nhl.json')); L.nfl = deTemps(J('datos-nfl.json'));
{ const F = {}; J('filas_nba.json').forEach(f => { F[f.id] = f; }); const b = J('nba-box.json').g, v = {}; L.nba = b.map(g => { const f = F[g.id] || {}; return { t: String(g.sk || ''), id: String(g.id), ts: g.ts, h: String(g.h), a: String(g.a), hs: g.hs, as: g.as, ml: f.mlH && f.mlA ? [f.mlH, f.mlA] : null, tot: f.total, ou: [-110, -110], sp: f.spread, so: null }; }); L.nba.forEach(g => { v[g.id] = 1; }); L.nba = L.nba.concat(deTemps(J('cierres-nba.json')).filter(g => !v[g.id])); }
const RANGO = { mlb: [6, 14], nhl: [4.5, 8], nfl: [30, 62], nba: [190, 260] }, gana = v => v && v.length === 2 && us(v[0]) && us(v[1]);
/* jugadas nuevas: hándicap (precio de DraftKings) y, con un modelo hecho del precio, hándicap alterno y puntos de cada equipo */
const poi = (l, k) => { let p = Math.exp(-l); for (let i = 1; i <= k; i++) p *= l / i; return p; }, cdfP = (l, k) => { let s = 0; for (let i = 0; i <= k; i++) s += poi(l, i); return s; };
const Phi = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
const SD = { nba: [12.75, 11.18], nfl: [11.75, 9.8] };
function lambdas(pH, E) { let a = 0.05, b = 0.95; for (let i = 0; i < 40; i++) { const r = (a + b) / 2, h = E * r, v = E - h; let w = 0, t = 0; for (let x = 0; x < 20; x++) for (let y = 0; y < 20; y++) { const q = poi(h, x) * poi(v, y); if (x > y) w += q; else if (x === y) t += q; } if (w + t / 2 < pH) a = r; else b = r; } const r = (a + b) / 2; return [E * r, E * (1 - r)]; }
function extras(dep, g, pH, tot, js) {
  const o = [], fin = (n, a, p, y, k) => { if (p > 0.02 && p < 0.98 && y != null) o.push({ n, a, p, y, tipo: k }); }, M = g.hs - g.as;
  if (g.sp != null && g.so && gana(g.so) && Math.abs(g.sp) % 1 === 0.5) { const z = 1 / us(g.so[0]) + 1 / us(g.so[1]), ph = 1 / us(g.so[0]) / z; fin('hcp', 'l', ph, M + g.sp > 0 ? 1 : 0, 'hándicap ' + (Math.abs(g.sp) === 1.5 ? '1.5' : 'main') + (g.sp > 0 ? ' perdedor' : ' favorito')); fin('hcp', 'v', 1 - ph, M + g.sp < 0 ? 1 : 0, 'hándicap ' + (Math.abs(g.sp) === 1.5 ? '1.5' : 'main') + (g.sp < 0 ? ' perdedor' : ' favorito')); }
  if (!tot) return o;
  if (dep === 'nba' || dep === 'nfl') { if (g.sp == null) return o; const mu = -g.sp, [sm, st] = SD[dep];
    [-12, -8, -4, 4, 8, 12].forEach(k => { const X = Math.abs(mu) + k + 0.5, F = mu >= 0 ? 'l' : 'v', mF = mu >= 0 ? M : -M; if (X <= 0) return; const p = 1 - Phi((X - Math.abs(mu)) / sm); fin('alt', F, p, mF > X ? 1 : 0, 'favorito gana por ' + (k < 0 ? 'menos línea' : 'más línea')); fin('alt', F === 'l' ? 'v' : 'l', 1 - p, mF < X ? 1 : 0, 'perdedor con ' + (k < 0 ? 'pocos puntos' : 'muchos puntos')); });
    [[(tot + mu) / 2, g.hs, 'l'], [(tot - mu) / 2, g.as, 'v']].forEach(([e, y, q]) => [-8, -4, 4, 8].forEach(k => { const X = Math.round(e + k) + 0.5, p = 1 - Phi((X - e) / st); fin('eq', '+' + tot, p, y > X ? 1 : 0, 'equipo más de (' + (k < 0 ? 'bajo' : 'alto') + ')'); fin('eq', '-' + tot, 1 - p, y < X ? 1 : 0, 'equipo menos de (' + (k < 0 ? 'bajo' : 'alto') + ')'); }));
  } else { const z = 1 / us(g.ou[0]) + 1 / us(g.ou[1]), po = 1 / us(g.ou[0]) / z; let a = 0.5, b = 20; for (let i = 0; i < 40; i++) { const E = (a + b) / 2, k = Math.floor(tot), pr = tot % 1 ? 1 - cdfP(E, k) : (1 - cdfP(E, k)) / (1 - poi(E, k)); if (pr < po) a = E; else b = E; } const [h, v] = lambdas(pH, (a + b) / 2);
    if (dep === 'mlb' && !process.env.MLB_EQUIPOS) return o;   /* carreras de cada equipo: Poisson no cuadra (más de 3.5 decía 64% y pasó 57%); se mide con MLB_EQUIPOS=1 */
    (dep === 'nhl' ? [0.5, 1.5, 2.5, 3.5] : [1.5, 2.5, 3.5, 4.5, 5.5]).forEach(X => [[h, g.hs], [v, g.as]].forEach(([l, y]) => { const p = 1 - cdfP(l, Math.floor(X)); fin('eq', '+' + tot, p, y > X ? 1 : 0, 'equipo más de ' + X); fin('eq', '-' + tot, 1 - p, y < X ? 1 : 0, 'equipo menos de ' + X); }));
  }
  return o;
}
const r = (n, l) => { if (!l.length) return; const p = l.reduce((s, x) => s + x.p, 0) / l.length, y = l.reduce((s, x) => s + x.y, 0) / l.length; console.log(n.padEnd(34), String(l.length).padStart(6), 'dice', (100 * p).toFixed(1), 'pasó', (100 * y).toFixed(1), 'z', ((y - p) / Math.sqrt(p * (1 - p) / l.length)).toFixed(2)); };

const pc=x=>(100*x).toFixed(1), av=(l,f)=>l.length?l.reduce((s,x)=>s+f(x),0)/l.length:0;
const net=x=>{const c=x.c/100,fee=.07*c*(1-c);return x.y?(1-c-fee)/(c+fee):-1;};
const REG=[]; const mete=(js,d,t,dia,id)=>{ const all=[d.va,d.casi].concat(d.otras).filter(Boolean); REG.push({t,dia,id,va:d.va,all}); };
function fila(n,l){ if(l.length<30) return; const p=av(l,x=>x.p),y=av(l,x=>x.y),v=l.map(net),m=av(v,x=>x),se=Math.sqrt(av(v,x=>(x-m)**2)/v.length); console.log('  '+n.padEnd(44),String(l.length).padStart(5),'dice',pc(p),'paso',pc(y),'z',((y-p)/Math.sqrt(p*(1-p)/l.length)).toFixed(1),'| cuesta',av(l,x=>x.c).toFixed(0),'gana x $10:',(10*av(l,x=>100/x.c-1)).toFixed(1),'| neto x $10',(10*m).toFixed(2),'+-',(20*se).toFixed(2)); }
const B=[[.45,.5],[.5,.55],[.55,.6],[.6,.65],[.65,.7],[.7,.75]];
const buena=j=>j.f.length>=2&&j.k.length<j.f.length&&j.a!=='-2.5'&&j.n!=='nbt';
const ord=(a,b)=>(b.f.length-b.k.length)-(a.f.length-a.k.length)||b.p-a.p;
const OUT={};
function informe(nom){
 console.log('\n### '+nom,REG.length,'juegos'); fila('ESTRELLA de hoy',REG.filter(r=>r.va).map(r=>r.va));
 B.forEach(([a,b])=>fila('todas '+100*a+'-'+100*b,REG.flatMap(r=>r.all.filter(j=>j.p>=a&&j.p<b))));
 B.forEach(([a,b])=>fila('con razones, 1 por juego '+100*a+'-'+100*b,REG.map(r=>r.all.filter(j=>j.p>=a&&j.p<b&&buena(j)).sort(ord)[0]).filter(Boolean)));
 const M=REG.map(r=>Object.assign({t:r.t,dia:r.dia},r.all.filter(j=>j.p>=.52&&j.p<.61&&buena(j)).sort(ord)[0]||{})).filter(x=>x.p); const X=REG.map(r=>r.all.filter(j=>j.p>=.55&&j.p<.615&&j.c<=62&&buena(j)).sort(ord)[0]).filter(Boolean); fila('EXACTA',X); const Y=REG.filter(r=>r.va).map(r=>[r.va,r.all.filter(j=>j.p>=.55&&j.p<.615&&j.c<=62&&buena(j)).sort(ord)[0]]).filter(z=>z[1]&&z[1].p!==z[0].p); console.log('ambas en el juego',Y.length,'estrella',pc(av(Y,z=>z[0].y)),'eq',pc(av(Y,z=>z[1].y)));return;
 [...new Set(M.map(x=>x.t))].sort().forEach(t=>fila('    temp '+t,M.filter(x=>x.t===t)));
 /* combinada de 2: por dia, las 2 estrellas mas probables de juegos distintos */
 const D={}; REG.filter(r=>r.va&&r.dia).forEach(r=>(D[r.dia]=D[r.dia]||[]).push(r.va)); const C2=Object.values(D).filter(l=>l.length>1).map(l=>{l.sort((x,y)=>y.p-x.p);const [a,b]=l;return {p:a.p*b.p,y:a.y*b.y,c:a.c*b.c/100};}); fila('COMBINADA de 2 (mejores del dia)',C2);
 const D3=Object.entries(D).filter(([k,l])=>l.length>1).map(([k])=>k), MM={}; M.forEach(x=>{if(!MM[x.dia]||x.p>MM[x.dia].p)MM[x.dia]=x;}); fila('la MEDIA mas probable del dia, sola',Object.values(MM));
 return {M,C2};
}
for (const dep of ['nba', 'nhl', 'nfl', 'mlb']) {
  REG.length=0; const E = {}, sale = [], base = []; let n = 0, ult = 0, T = 0;
  L[dep].sort((a, b) => a.ts - b.ts).forEach(g => {
    if (g.ts - ult > 60 * 864e5) { T++; Object.keys(E).forEach(k => delete E[k]); } ult = g.ts;   /* temporada nueva: más de 60 días sin juegos */
    const e = k => E[k] = E[k] || { ult: [], r: [0, 0], c: [0, 0], f: [0, 0] }, H = e(g.h), A = e(g.a), m = x => x[0] + x[1] >= 8 ? x.slice() : null, st = x => ({ ult: x.ult.slice(0, 5), pos: null, n: 0, rec: m(x.r), casa: m(x.c), fuera: m(x.f) });
    if (gana(g.ml) && g.hs !== g.as) {
      const s = 1 / us(g.ml[0]) + 1 / us(g.ml[1]), tot = g.tot >= RANGO[dep][0] && g.tot <= RANGO[dep][1] && gana(g.ou) ? g.tot : null;
      if (s > 1 && s < 1.12 && (dep !== 'nfl' || tot)) {
        n++; const rz = C.razones({ dep, linea: tot, ts: g.ts, h: { c: 'H', e: st(H), sin: [] }, a: { c: 'A', e: st(A), sin: [] } }), js = [{ n: 'gana', a: 'l', p: 1 / us(g.ml[0]) / s, y: g.hs > g.as ? 1 : 0 }, { n: 'gana', a: 'v', p: 1 / us(g.ml[1]) / s, y: g.as > g.hs ? 1 : 0 }];
        if (tot && g.hs + g.as !== tot) { const z = 1 / us(g.ou[0]) + 1 / us(g.ou[1]); js.push({ n: 'más', a: '+' + tot, p: 1 / us(g.ou[0]) / z, y: g.hs + g.as > tot ? 1 : 0 }, { n: 'menos', a: '-' + tot, p: 1 / us(g.ou[1]) / z, y: g.hs + g.as < tot ? 1 : 0 }); }
        const pH = 1 / us(g.ml[0]) / s, X = extras(dep, g, pH, tot, js); X.forEach(x => js.push(x));
        js.forEach(j => { j.c = 100 * j.p + 1.5; if (j.p >= .55 && j.c <= 75) base.push(j); }); const d = C.decide(js, rz); mete(js,d,T,new Date(g.ts - 18e6).toISOString().slice(0, 10)); if (false) sale.push(Object.assign({ T, dia: new Date(g.ts - 18e6).toISOString().slice(0, 10) }, d.va));
      }
    }
    const gh = g.hs > g.as ? 0 : 1; if (g.hs !== g.as) { H.r[gh]++; H.c[gh]++; A.r[1 - gh]++; A.f[1 - gh]++; } H.ult.unshift({ gf: g.hs, gc: g.as, ts: g.ts }); A.ult.unshift({ gf: g.as, gc: g.hs, ts: g.ts });
  });
  informe(dep.toUpperCase());
}
