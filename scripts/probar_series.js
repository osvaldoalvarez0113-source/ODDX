'use strict';
/* ¿Qué vende Kalshi de cada liga de fútbol? 1) cuenta los eventos abiertos de ganador, ambos anotan y 1er tiempo; 2) lista todas las series de esas ligas. vivo.yml, modo probar, partido = series */
const K = require('../kalshivivo.js');
(async () => {
  for (const [liga, s] of Object.entries(K.SERIES)) { const n = await Promise.all(['GAME', 'BTTS', '1HTOTAL'].map(x => fetch(K.PUENTE + '/events?series_ticker=' + s + x + '&status=open&limit=200').then(r => r.json()).then(j => (j.events || []).length).catch(() => 'error'))); console.log('SERIES ' + liga.padEnd(22) + ' ganador ' + n[0] + ' · ambos anotan ' + n[1] + ' · 1er tiempo ' + n[2]); }
  try { const j = await (await fetch('https://api.elections.kalshi.com/trade-api/v2/series?category=Sports')).json(), pre = Object.values(K.SERIES).concat(['KXNBA', 'KXNHL', 'KXNFL', 'KXMLB']);
    (j.series || []).filter(x => pre.some(p => String(x.ticker).indexOf(p) === 0)).forEach(x => console.log('SERIE ' + x.ticker + ' | ' + x.title)); } catch (e) { console.log('SERIE lista falló ' + e.message); }
})();
