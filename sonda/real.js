const {chromium}=require('playwright-core');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
 for(const lg of ['seriea','pl','cl']){
  const c=await b.newContext({viewport:{width:430,height:932},deviceScaleFactor:2}),pg=await c.newPage(),errs=[];let nb=0;
  pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
  await pg.route('**/acceso.js*',r=>r.fulfill({body:'',contentType:'text/javascript'}));
  await pg.goto('http://localhost:8123/futbol.html');await pg.waitForTimeout(3000);
  await pg.evaluate(x=>cargarLiga(x),lg);await pg.waitForTimeout(lg==='cl'?30000:25000);
  console.log('\n##',lg,await pg.evaluate(()=>JSON.stringify({term:TERMINADOS.length,fuente:FUENTE_TERM,pend:PENDIENTES_TODOS.length,juegos:document.querySelectorAll('.game').length,eq:EQUIPOS.length})));
  const ok=await pg.evaluate(()=>{const p=PENDIENTES_TODOS[0];if(!p)return 'sin partidos';const d=document.createElement('div');d.id='prb';d.className='game open';d.style.cssText='position:fixed;inset:0;z-index:99999;background:#0A0908;overflow:auto;padding:14px';const q=document.createElement('div');q.className='gbody body';q.style.display='block';d.appendChild(q);document.body.appendChild(d);window.__p=p;
    let eL=buscarEquipo(p.local),eV=buscarEquipo(p.visita);eL=eL&&eL.eq;eV=eV&&eV.eq;if(!eL||!eV)return 'equipo sin tabla '+p.local+' '+p.visita;pintarGameBody(q,p,eL,eV);const t=document.querySelector('#prb .tb[data-t=jug]');if(!t)return 'sin pestaña';window.__t=performance.now();t.click();return p.local+' - '+p.visita+' '+p.fecha;});
  console.log('partido',ok);
  try{await pg.waitForFunction(()=>{const e=document.querySelector('#prb .pane.on');return e&&!/Cargando/.test(e.innerText)},null,{timeout:30000});}catch(e){console.log('NO TERMINÓ DE CARGAR')}
  console.log('tardó ms',await pg.evaluate(()=>Math.round(performance.now()-window.__t)));console.log(await pg.evaluate(()=>(document.querySelector('#prb .pane.on')||{}).innerText||''));
  await pg.screenshot({path:'fotos/'+lg+'.png'});console.log('errores',errs.slice(0,4));await c.close();
 }
 await b.close();
})().catch(e=>{console.log('FALLO',e);process.exit(1)});
