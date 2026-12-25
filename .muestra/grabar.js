'use strict';
/* abre la app de MLB en dos fechas de 2026 y guarda lo que contesta la API, para repetirlo sin internet */
const {chromium}=require('playwright-core'),fs=require('fs'),path=require('path'),zlib=require('zlib');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}),M={};
for(const f of ['2026-08-18','2026-04-02']){const c=await b.newContext({viewport:{width:440,height:956},timezoneId:'America/Chicago',locale:'es-US',serviceWorkers:'block'}),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('**/*',async r=>{const u=r.request().url();try{if(u.startsWith('http://ova.test/')){const q=decodeURIComponent(new URL(u).pathname);if(q==='/acceso.js')return r.fulfill({body:'',contentType:'text/javascript'});const a=path.join(process.cwd(),q);return fs.existsSync(a)?r.fulfill({path:a}):r.fulfill({status:404,body:''})}
 if(/statsapi|baseballsavant|open-meteo/.test(u)){if(!M[u]){const x=await fetch(u);M[u]={s:x.status,b:await x.text()}}return r.fulfill({status:M[u].s,body:M[u].b,contentType:'application/json',headers:{'access-control-allow-origin':'*'}})}
 return r.abort()}catch(e){try{await r.abort()}catch(_){}}});
await p.goto('http://ova.test/index.html');await p.waitForTimeout(6000);
await p.evaluate(f=>{document.getElementById('fecha').value=f;document.getElementById('cargar').click()},f);await p.waitForTimeout(8000);
const n=await p.evaluate(async()=>{const l=[...document.querySelectorAll('.game')].filter(e=>e._cargar);let ok=0;for(const e of l){const d=await e._cargar();if(d)ok++}return [l.length,ok]});console.log(f,'juegos',n[0],'cargados',n[1]);await p.waitForTimeout(3000);await c.close()}
await b.close();fs.mkdirSync('salida',{recursive:true});fs.writeFileSync('salida/respuestas.json.gz',zlib.gzipSync(JSON.stringify(M)));console.log('pedidos',Object.keys(M).length)})();
