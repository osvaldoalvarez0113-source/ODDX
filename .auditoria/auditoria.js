'use strict';
// Auditoría de pantallas con datos REALES (GitHub Actions): cada app, cada vista de la barra de abajo, el primer juego y todas sus pestañas.
const { chromium } = require('playwright'), fs = require('fs');
const BASE = 'http://127.0.0.1:8080/', out = 'salida'; fs.mkdirSync(out, { recursive: true });
const log = []; const L = (...a) => { const t = a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' '); log.push(t); console.log(t); };
const espera = ms => new Promise(r => setTimeout(r, ms));
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1';
async function abrir(b, pagina) {
  const ctx = await b.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 1.5, userAgent: UA, isMobile: true, hasTouch: true });
  const pg = await ctx.newPage(), errs = [], fallas = [];
  pg.on('pageerror', e => errs.push(e.message.slice(0, 200)));
  pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
  pg.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) fallas.push(r.status() + ' ' + r.url().slice(0, 140)); });
  await pg.route(/espn\.com|kalshi|polymarket|workers\.dev/, async r => { try { const res = await fetch(r.request().url(), { headers: { 'user-agent': 'ova' } }); const body = Buffer.from(await res.arrayBuffer()); await r.fulfill({ status: res.status, body, headers: { 'content-type': res.headers.get('content-type') || 'application/json', 'access-control-allow-origin': '*' } }); } catch (e) { await r.abort(); } });
  await pg.route('**/acceso.js*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await pg.route('**/sw.js*', r => r.fulfill({ status: 404, body: '' }));
  const t0 = Date.now();
  await pg.goto(BASE + pagina, { waitUntil: 'domcontentloaded' });
  await pg.evaluate(() => { document.documentElement.style.visibility = 'visible'; const a = document.getElementById('ovaAcc'); if (a) a.remove(); });
  await espera(12000);
  return { pg, ctx, errs, fallas, t0 };
}
const foto = async (pg, nombre, el) => { try { if (el) await el.screenshot({ path: `${out}/${nombre}.jpg`, type: 'jpeg', quality: 55 }); else await pg.screenshot({ path: `${out}/${nombre}.jpg`, type: 'jpeg', quality: 55, fullPage: true }); } catch (e) { L('foto falló', nombre, e.message.slice(0, 80)); } };
const texto = async (el, n) => ((await el.innerText()) || '').replace(/\s+/g, ' ').slice(0, n || 1500);
(async () => {
  const b = await chromium.launch();
  for (const [pagina, nombre] of [['nba.html', 'nba'], ['nhl.html', 'nhl'], ['nfl.html', 'nfl'], ['futbol.html', 'futbol']]) {
    let x; try { x = await abrir(b, pagina); } catch (e) { L(nombre, 'NO ABRIÓ', e.message); continue; }
    const { pg, ctx, errs, fallas } = x;
    try {
    L('==========', nombre, '==========');
    L(nombre, 'diseño:', await pg.evaluate(() => [document.documentElement.getAttribute('data-ui'), document.documentElement.getAttribute('data-col'), document.documentElement.getAttribute('data-app'), localStorage.getItem('ova_interior')].join(' | ')));
    L(nombre, 'pantalla:', await texto(await pg.$('body'), 2500));
    await foto(pg, nombre + '-0inicio');
    // vistas de la barra de abajo
    const bts0 = await pg.$$('.tabbar .tbar-btn, .tabbar button'), bts = []; for (const y of bts0) { if (await y.isVisible()) bts.push(y); }
    L(nombre, 'barra de abajo:', await Promise.all(bts.map(async y => (await y.innerText()).replace(/\s+/g, ' '))));
    for (let i = 1; i < 1; i++) { try { await bts[i].click({ timeout: 5000 }); await espera(4000); const lb = (await bts[i].innerText()).replace(/\s+/g, ' ').trim(); L('--- vista', nombre, lb, await texto(await pg.$('body'), 1800)); await foto(pg, nombre + '-v' + i); } catch (e) { L('vista falló', e.message.slice(0, 80)); } }
    if (bts.length) { try { await bts[0].click({ timeout: 5000 }); } catch (e) { } await espera(2500); }
    // primer juego y sus pestañas
    const todos = await pg.$$('.game'), juegos = []; for (const y of todos) { if (await y.isVisible()) juegos.push(y); } L(nombre, 'juegos en la lista:', todos.length, 'visibles:', juegos.length);
    let g = null; for (const y of juegos) { const t = ((await y.innerText()) || ''); if (!/final|terminó|en vivo|^\s*\d+\s*-\s*\d+/i.test(t.slice(0, 120))) { g = y; break; } } if (!g) g = juegos[0];
    if (g) {
      const h = await g.$('.head'); try { await (h || g).click({ timeout: 5000 }); } catch (e) { L('click falló', e.message.slice(0, 60)); }
      await espera(9000);
      if (!(await g.$('.tb'))) { try { await (h || g).click({ timeout: 5000 }); } catch (e) { L('click falló', e.message.slice(0, 60)); } await espera(8000); }
      const tabs = await g.$$('.tabs .tb, .tb');
      const nombres = await Promise.all(tabs.map(async y => (await y.innerText()).replace(/\s+/g, ' ').trim()));
      L(nombre, 'pestañas del juego:', nombres);
      await foto(pg, nombre + '-g0', g);
      L('--- juego abierto', nombre, await texto(g, 4000));
      for (let i = 0; i < tabs.length && i < 10; i++) { try { await tabs[i].click({ timeout: 5000 }); await espera(i === 0 ? 9000 : 5000); L('--- pestaña', nombre, nombres[i], await texto(g, 3000)); await foto(pg, nombre + '-t' + i, g); L('ancho de más', nombre, nombres[i], await g.evaluate(e => { const W = document.documentElement.clientWidth; return [...e.querySelectorAll('.pane.on *')].filter(x => { const r = x.getBoundingClientRect(); return r.width > 0 && r.right > W + 2 && !x.closest('.pvFil,.tabs'); }).slice(0, 3).map(x => (x.className && x.className.baseVal === undefined ? x.className : x.tagName) + ':' + x.textContent.trim().slice(0, 40)); })); if (i === tabs.length - 1) fs.writeFileSync(out + '/' + nombre + '.html', await pg.evaluate(() => document.documentElement.outerHTML.replace(/<script[\s\S]*?<\/script>/g, ''))); } catch (e) { L('pestaña falló', nombres[i], e.message.slice(0, 80)); } }
      try { await tabs[2].click(); await espera(500); const ds = await g.$$('.pane.on details.pvPl'); L('plegados', nombre, await Promise.all(ds.map(async y => (await (await y.$('summary')).innerText()).replace(/\s+/g, ' ')))); if (ds[0]) { await (await ds[0].$('summary')).click(); await espera(500); L('abre', nombre, await texto(ds[0], 160)); await foto(pg, nombre + '-abierto', g); } if (nombre === 'nba') L('copia NBA', await pg.evaluate(() => { const c = JSON.parse(localStorage.getItem('ova_nba_temp_2026')); return [c.v, c.hasta, c.g.length, typeof DIA_MAL !== 'undefined' ? DIA_MAL.length : '?']; })); } catch (e) { L('plegados falló', e.message.slice(0, 120)); }
      try { await tabs[0].click(); await pg.evaluate(() => document.documentElement.removeAttribute('data-col')); await espera(800); await foto(pg, nombre + '-noche0', g); await tabs[2].click(); await espera(800); await foto(pg, nombre + '-noche2', g); } catch (e) { L('noche falló', e.message.slice(0, 80)); }
      const alto = await g.evaluate(e => e.scrollHeight); L(nombre, 'alto del juego abierto (px):', alto);
    }
    } catch (e) { L(nombre, 'ERROR en la app', e.message.slice(0, 200)); }
    L(nombre, 'errores JS:', [...new Set(errs)].slice(0, 12));
    L(nombre, 'fallas de red:', [...new Set(fallas)].slice(0, 12));
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(out + '/salida.txt', log.join('\n') + '\n');
})().catch(e => { console.error(e); fs.writeFileSync(out + '/salida.txt', log.join('\n') + '\nERROR ' + e.stack); process.exit(0); });
