'use strict';
// Lo que dice el motor REAL de futbol.html (dcAjustar + calcularDC, 2 temporadas de historial, xi 1.0) antes de cada partido de las 5 ligas.
// Uso: node scripts/medicion/valor_futbol_preds.js partidos_actual.json preds.json   (entrada de valor_futbol.py)
const fs = require('fs'), vm = require('vm'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', '..', 'futbol.html'), 'utf8');
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw new Error('no encuentro ' + a); return html.slice(i, j); };
function bloqueVar(n) { const i = html.search(new RegExp('var ' + n + '\\s*=')); const j = html.indexOf(';', html.indexOf('}', i)); return html.slice(i, j + 1) + '\n'; }
const src = 'var ELOV=0;var localStorage={getItem:function(k){return null;}};var MAXG=8;\n'
  + cut('function pmf(lambda)', 'var CLAVES_1X2') + "var CLAVES_1X2=['pL','pD','pV'],CLAVES_GOLES=['o15','o25','o35','btts'];\n"
  + cut('function mezclar(d, d0, w, claves)', '// Todas las probabilidades del modelo')
  + cut('function buscarEnMapa(mapa, nombre)', 'var buscarSemilla')
  + bloqueVar('DC_CFG') + 'var DC_APP=JSON.parse(JSON.stringify(DC_CFG));\n'
  + cut('function dcAjustar(lista, hoyDia, cfg)', 'function calcular(eL, eV, P)')
  + 'function claveEq(n){return String(n);} function mismaClave(x,y){return x===y;} function tsPartido(p){return p.ts;}\n';
const ctx = { Math, Object, JSON, parseFloat, isFinite, console }; vm.createContext(ctx); vm.runInContext(src, ctx); vm.runInContext('var DCFIT=null;', ctx);
const APP = JSON.parse(JSON.stringify(ctx.DC_APP));

const filas = JSON.parse(fs.readFileSync(process.argv[2]));
const temps = [...new Set(filas.map(x => x.t))].sort(), ligas = [...new Set(filas.map(x => x.lg))];
const CFG = { ...APP, xi: 1.0, wt: 0.5 }; vm.runInContext('DC_CFG=' + JSON.stringify(CFG), ctx); console.log(temps.join(' '), ligas.join(' '), JSON.stringify(CFG));
const conv = x => ({ local: x.h, visita: x.a, golesLocal: x.gh, golesVisita: x.ga, ts: x.d }), out = [];
for (const lg of ligas) for (let si = 2; si < temps.length; si++) {
  const t = temps[si], prev = temps.slice(si - 2, si), base = filas.filter(x => x.lg === lg && prev.includes(x.t)).map(conv), act = filas.filter(x => x.lg === lg && x.t === t).sort((a, b) => a.d - b.d);
  let i = 0;
  while (i < act.length) {
    const d = act[i].d; let j = i; while (j < act.length && act[j].d === d) j++;
    ctx.lista = base.concat(act.slice(0, i).map(conv)); ctx.hoy = Math.floor(d / 864e5);
    const fit = vm.runInContext('dcAjustar(lista,hoy,DC_CFG)', ctx);
    if (fit) { fit.liga = lg; ctx.f = fit; vm.runInContext('DCFIT=f', ctx);
      for (let k = i; k < j; k++) { const x = act[k]; ctx.a = { nombre: x.h }; ctx.b = { nombre: x.a }; const r = vm.runInContext('calcularDC(a,b)', ctx);
        if (r) out.push({ t, lg, d: x.d, h: x.h, a: x.a, gh: x.gh, ga: x.ga, y: x.y, p: [r.pL, r.pD, r.pV], o25: r.overLin[2.5], mk: x.mk, ou: x.ou }); } }
    i = j;
  }
}
fs.writeFileSync(process.argv[3], JSON.stringify(out)); console.log('partidos con prediccion', out.length);
