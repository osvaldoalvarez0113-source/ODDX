'use strict';
/* ¿Hay lecturas del agente sin grabar? Lo pregunta la liga (cada 30 min) para disparar voz.yml solo cuando hace falta. Imprime «si» o «no». */
const R = 'https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/', D2 = 48 * 36e5;
/* misma regla que faltan() en voz.py */
function toca(lec, voz, ahora) { const P = (lec && lec.partidos) || {}, H = (voz && voz.partidos) || {}; return Object.keys(P).some(k => P[k].t && ahora - P[k].t < D2 && (P[k].l || []).length > 0 && (H[k] || {}).t !== P[k].t); }
module.exports = { toca };
if (require.main === module) { const lee = u => fetch(R + u + '?v=' + Date.now()).then(r => r.ok ? r.json() : null).catch(() => null); Promise.all([lee('lecturas/lecturas.json'), lee('voz/voz.json')]).then(([l, v]) => console.log(toca(l, v, Date.now()) ? 'si' : 'no')); }
