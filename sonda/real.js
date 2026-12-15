const {chromium}=require('playwright-core');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
 for(const lg of ['seriea','pl','cl']){
  const c=await b.newContext({viewport:{width:430,height:932},deviceScaleFactor:2}),pg=await c.newPage(),errs=[];let nb=0;
  const mal={};pg.on('requestfailed',r=>{const u=r.url().slice(0,90);mal[u]=(r.failure()||{}).errorText});pg.on('response',r=>{if(r.status()>=400)mal[r.url().slice(0,90)]=r.status()});pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
  await pg.route('**/acceso.js*',r=>r.fulfill({body:'',contentType:'text/javascript'}));
  await pg.route(/espn\.com/,async r=>{try{const x=await fetch(r.request().url());nb++;await r.fulfill({status:x.status,body:Buffer.from(await x.arrayBuffer()),headers:{'content-type':'application/json','access-control-allow-origin':'*'}});}catch(e){await r.abort();}});
  await pg.goto('http://localhost:8123/futbol.html');await pg.waitForTimeout(3000);
  await pg.evaluate(x=>{cargarLiga(x)},lg);try{await pg.waitForFunction(()=>PENDIENTES_TODOS.length&&TERMINADOS.length,null,{timeout:80000});}catch(e){}await pg.waitForTimeout(3000);console.log('ESTADO',await pg.evaluate(()=>(document.getElementById('estado')||{}).textContent),'MAL',JSON.stringify(mal).slice(0,700));
  console.log('\n##',lg,await pg.evaluate(()=>JSON.stringify({term:TERMINADOS.length,fuente:FUENTE_TERM,pend:PENDIENTES_TODOS.length,juegos:document.querySelectorAll('.game').length,eq:EQUIPOS.length})));
  const ok=await pg.evaluate(()=>{const p=PENDIENTES_TODOS[0];if(!p)return 'sin partidos';const d=document.createElement('div');d.id='prb';d.className='game open';d.style.cssText='position:fixed;inset:0;z-index:99999;background:#0A0908;overflow:auto;padding:14px';const q=document.createElement('div');q.className='gbody body';q.style.display='block';d.appendChild(q);document.body.appendChild(d);window.__p=p;
    let eL=buscarEquipo(p.local),eV=buscarEquipo(p.visita);eL=eL&&eL.eq;eV=eV&&eV.eq;if(!eL||!eV)return 'equipo sin tabla '+p.local+' '+p.visita;pintarGameBody(q,p,eL,eV);const t=document.querySelector('#prb .tb[data-t=jug]');if(!t)return 'sin pestaña';window.__t=performance.now();t.click();return p.local+' - '+p.visita+' '+p.fecha;});
  console.log('partido',ok);
  try{await pg.waitForFunction(()=>{const e=document.querySelector('#prb .pane.on');return e&&!/Cargando/.test(e.innerText)},null,{timeout:30000});}catch(e){console.log('NO TERMINÓ DE CARGAR')}
  console.log('tardó ms',await pg.evaluate(()=>Math.round(performance.now()-window.__t)));console.log(await pg.evaluate(()=>(document.querySelector('#prb .pane.on')||{}).innerText||''));
  {const f=await pg.screenshot({type:'jpeg',quality:45,scale:'css'});console.log('FOTO'+lg+' '+f.toString('base64'));}console.log('pedidos ESPN',nb,'errores',errs.slice(0,4));await c.close();
 }
 await b.close();
})().catch(e=>{console.log('FALLO',e);process.exit(1)});
