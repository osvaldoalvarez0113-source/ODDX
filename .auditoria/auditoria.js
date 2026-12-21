'use strict';
// Auditoría de pantallas con datos REALES (GitHub Actions): cada app, cada vista de la barra de abajo, el primer juego y todas sus pestañas.
const { chromium } = require('playwright'), fs = require('fs');
const BASE = 'http://127.0.0.1:8080/', out = 'salida'; fs.mkdirSync(out, { recursive: true });
const log = []; const L = (...a) => { const t = a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '); log.push(t); console.log(t); };
const espera = ms => new Promise(r => setTimeout(r, ms));
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1';
async function abrir(b, pagina) {
  const ctx = await b.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 1, userAgent: UA, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage(), errs = [], fallas = [], kal = {};
  pg.on('pageerror', e => errs.push(e.message.slice(0, 200)));
  pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
  pg.on('response', r => { if (/workers\.dev/.test(r.url())) { kal[r.status()] = (kal[r.status()] || 0) + 1; const u = r.url(); kal.u = kal.u || {}; if (kal.u[u] !== 200) kal.u[u] = r.status(); } if (r.status() >= 400 && !/favicon/.test(r.url())) fallas.push(r.status() + ' ' + r.url().slice(0, 140)); });
  await pg.route(/espn\.com|kalshi|polymarket|workers\.dev/, async r => { try { const res = await fetch(r.request().url(), { headers: { 'user-agent': 'ova' } }); const body = Buffer.from(await res.arrayBuffer()); await r.fulfill({ status: res.status, body, headers: { 'content-type': res.headers.get('content-type') || 'application/json', 'access-control-allow-origin': '*' } }); } catch (e) { await r.abort(); } });
  await pg.route('**/acceso.js*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await pg.route('**/sw.js*', r => r.fulfill({ status: 404, body: '' }));
  const t0 = Date.now();
  await pg.goto(BASE + pagina, { waitUntil: 'domcontentloaded' });
  await pg.evaluate(() => { document.documentElement.style.visibility = 'visible'; const a = document.getElementById('ovaAcc'); if (a) a.remove(); });
  if (pagina === 'uno.html') { let i = 0; for (; i < 120; i++) { await espera(1000); const t = await pg.evaluate(() => document.body.innerText); if (i > 5 && !/Leyendo|Buscando|Revisando/.test(t)) break; } L('hoy terminó de leer en', i, 's'); await espera(3000); } else await espera(12000);
  return { pg, ctx, errs, fallas, t0, kal };
}
const foto = async (pg, nombre, el) => { try { if (el) await el.screenshot({ path: `${out}/${nombre}.jpg`, type: 'jpeg', quality: 55 }); else await pg.screenshot({ path: `${out}/${nombre}.jpg`, type: 'jpeg', quality: 55 }); } catch (e) { L('foto falló', nombre, e.message.slice(0, 80)); } };
const PAGS = [['uno.html', 'hoy'], ['nba.html', 'nba']];
(async () => {
  const b = await chromium.launch();
  for (const [pagina, nombre] of PAGS) {
    let x; try { x = await abrir(b, pagina); } catch (e) { L(nombre, 'NO ABRIÓ', e.message.slice(0, 200)); continue; }
    const { pg, ctx, errs, fallas, t0 } = x;
    try {
      const info = await pg.evaluate(() => ({ alto: document.documentElement.scrollHeight, juegos: document.querySelectorAll('.game').length, texto: document.body.innerText.replace(/\s+/g, ' ').slice(0, 300) }));
      L('==========', nombre, JSON.stringify(info));
      await foto(pg, nombre);
      // abre el primer juego y cada pestaña
      const g = await pg.$('.game .head');
      if (g) {
        await g.click({ timeout: 5000 }).catch(() => { }); await espera(9000);
        const tabs = await pg.$$eval('.game.open [data-pv],.game.open .tabs button,.game.open [data-t]', els => els.map(e => (e.innerText || '').trim()).filter(Boolean).slice(0, 8));
        L(nombre, 'pestañas:', tabs.join(' · '));
        const cuerpo = await pg.evaluate(() => { const o = document.querySelector('.game.open .body') || document.querySelector('.game.open'); return o ? o.innerText.replace(/\s+/g, ' ').slice(0, 500) : 'sin cuerpo'; });
        L(nombre, 'abierto:', cuerpo);
        await foto(pg, nombre + '-abierto');
      }
    } catch (e) { L(nombre, 'ERROR', e.message.slice(0, 200)); }
    L(nombre, 'errores JS:', JSON.stringify([...new Set(errs)].slice(0, 10)));
    const ku = Object.values((x.kal || {}).u || {}); L(nombre, 'kalshi:', JSON.stringify({ '200': x.kal['200'], '429': x.kal['429'], urls: ku.length, nunca_ok: ku.filter(v => v !== 200).length }));
    L(nombre, 'pedidos que fallaron:', JSON.stringify([...new Set(fallas)].slice(0, 15)));
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(out + '/salida.txt', log.join('\n') + '\n');
})().catch(e => { console.error(e); fs.writeFileSync(out + '/salida.txt', log.join('\n') + '\nERROR ' + e.stack); process.exit(0); });
