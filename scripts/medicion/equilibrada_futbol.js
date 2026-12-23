'use strict';
/* LA EQUILIBRADA (23-dic-2026): docs/MEDICION-EQUILIBRADA-2026-12.md. Hecho desde razonamiento.js, con los mismos datos y los mismos argumentos */
/* ¿La jugada que escoge el razonamiento de la calculadora acierta lo que dice su %? Uso: node scripts/medicion/razonamiento.js partidos.json
   partidos.json: cinco ligas europeas (t temporada, lg, d fecha, h, a, gh, ga, mk = % de cierre local/empate/visita, ou = % del Más de 2.5).
   Las razones salen solo de los 5 partidos anteriores de cada equipo en su liga y de la tabla hasta ese día. Sin bajas: no están en estos datos. */
const C = require('../../calculadora.js'), P = JSON.parse(require('fs').readFileSync(process.argv[2])).sort((a, b) => a.d - b.d);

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
const hist = {}, tab = {}, N = {}, sale = [], base = [];
for (const m of P) {
  const K = m.lg + m.t, T = tab[K] = tab[K] || {}, q = n => { const k = m.lg + '|' + n; return hist[k] = hist[k] || []; }; [m.h, m.a].forEach(n => { T[n] = T[n] || { p: 0, j: 0 }; });
  if (m.mk && m.ou) {
    const ord = Object.keys(T).sort((x, y) => T[y].p - T[x].p), e = n => ({ ult: q(n).filter(z => m.d - z.ts < 90 * 864e5).slice(0, 5), pos: T[n].j >= 6 ? ord.indexOf(n) + 1 : null, n: ord.length, g: '' });
    const rz = C.razones({ dep: 'fut', linea: 2.5, ts: m.d, h: { c: m.h, e: e(m.h) }, a: { c: m.a, e: e(m.a) } }), g = C.goals(m.mk, m.ou, 2.5), c = { M: C.mat(g[0], g[1]), H: C.mat(g[0] * .45, g[1] * .45) };
    const js = ['L', 'V', 'LX', 'XV', 'o15', 'o25', 'u25', 'u35', 'o35', 'bt', 'nbt', 'Lg1', 'Lg2', 'Vg1', 'Vg2'].map(k => { const x = C.TODAS.find(y => y[0] === k), p = C.prob(c, x); return { k, n: k, a: C.LADO[k], p, c: 100 * p + 1.5, y: x[2](Math.min(m.gh, 9), Math.min(m.ga, 9)) ? 1 : 0 }; });
    N.n = (N.n || 0) + 1; const r = C.decide(js, rz); mete(js,r,m.t,new Date(m.d).toISOString().slice(0,10));
    js.filter(j => j.p >= .55 && j.c <= 75).forEach(j => base.push(j));
  }
  q(m.h).unshift({ gf: m.gh, gc: m.ga, ts: m.d }); q(m.a).unshift({ gf: m.ga, gc: m.gh, ts: m.d });
  T[m.h].j++; T[m.a].j++; T[m.h].p += m.gh > m.ga ? 3 : m.gh === m.ga ? 1 : 0; T[m.a].p += m.ga > m.gh ? 3 : m.gh === m.ga ? 1 : 0;
}

informe('FUTBOL');