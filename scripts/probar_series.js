'use strict';
/* ¿En qué ligas vende Kalshi «Ambos anotan» y el 1er tiempo? Cuenta los eventos abiertos de cada serie. vivo.yml, modo probar, partido = series */
const K = require('../kalshivivo.js');
(async () => { for (const [liga, s] of Object.entries(K.SERIES)) { const n = await Promise.all(['GAME', 'BTTS', '1HTOTAL'].map(x => fetch(K.PUENTE + '/events?series_ticker=' + s + x + '&status=open&limit=200').then(r => r.json()).then(j => (j.events || []).length).catch(() => 'error'))); console.log('SERIES ' + liga.padEnd(22) + ' ganador ' + n[0] + ' · ambos anotan ' + n[1] + ' · 1er tiempo ' + n[2]); } })();
