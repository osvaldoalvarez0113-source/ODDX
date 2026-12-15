/* ===================================================================
   PRECIO JUSTO DE PINNACLE PARA FUTBOL Y NBA (GitHub Actions, Node 20+)
   Quita el margen al precio de Pinnacle -> probabilidad "justa" del mercado.
   La app la pone al lado de lo que dice su modelo. Pocas llamadas: 1 por grupo de ligas.
   Salida: pinnacle-futbol.json, pinnacle-nba.json (+ informe en resultado2.md)
   =================================================================== */
const fs=require('fs'); const ENV=process.env; const KEY=ENV.ODDSPAPI_KEY||'';
const OP='https://api.oddspapi.io/v4';
const HORAS_F=parseFloat(ENV.HORAS_FUTBOL||'72'), HORAS_N=parseFloat(ENV.HORAS_NBA||'48');
const MAX_MES=parseInt(ENV.MAX_MES||'80',10);
const LIGAS={ /* id de OddsPapi -> nombre que usa la app */
  17:'Premier League', 8:'La Liga', 23:'Serie A', 35:'Bundesliga', 34:'Ligue 1' };   /* 5 ligas = 1 llamada */
const CHAMPIONS={id:'7',nombre:'Champions League'};
/* la Champions va en su propia llamada y solo la vispera y los dias de jornada (lunes a miercoles, UTC), para no gastar las otras semanas */
function diaChampions(d){ const n=d.getUTCDay(); return n>=1&&n<=3; }
const NBA_ID='132';
/* SOLO (lo pone la liga al disparar): futbol, champions, nba. Sin SOLO = todo, con la Champions de lunes a miercoles (UTC). */
const SOLO=/^[a-z,]+$/.test(ENV.SOLO||'')?ENV.SOLO.split(','):null; const quiere=d=>!SOLO||SOLO.includes(d);
const CDIR='.cache', CF=CDIR+'/valor2.json';
const out=[]; const P=(...a)=>{ const s=a.join(' '); out.push(s); console.log(s); };
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let cache={uso:{},mk:null}; try{ cache=Object.assign(cache,JSON.parse(fs.readFileSync(CF,'utf8'))); }catch(e){}
const mes=new Date().toISOString().slice(0,7);
function guardar(){ try{ fs.mkdirSync(CDIR,{recursive:true}); fs.writeFileSync(CF,JSON.stringify(cache)); }catch(e){} }
let ultimo=0;
async function op(path,params,gasta){
  if(gasta && (cache.uso[mes]||0)>=MAX_MES) throw new Error('tope mensual ('+MAX_MES+')');
  const esp=(/odds-by-tournaments/.test(path)?6000:1200)-(Date.now()-ultimo); if(esp>0) await sleep(esp);
  ultimo=Date.now(); if(gasta) cache.uso[mes]=(cache.uso[mes]||0)+1;
  const u=new URLSearchParams(params||{}); u.set('apiKey',KEY);
  let r=await fetch(OP+path+'?'+u.toString());
  if(r.status===429){ const t=await r.text().catch(()=>''); const m=/wait ([0-9.]+) seconds/.exec(t); await sleep(Math.min(15,(m?parseFloat(m[1]):2)+2)*1000); r=await fetch(OP+path+'?'+u.toString()); }
  if(!r.ok){ const t=(await r.text().catch(()=>'')).slice(0,200).replace(KEY,'***'); const e=new Error(path+' HTTP '+r.status+' '+t); e.status=r.status; throw e; }
  guardar(); return r.json();
}
function dec(x){ x=+x; if(!isFinite(x)) return NaN; if(x>=100) return 1+x/100; if(x<=-100) return 1+100/(-x); return x; }
function noVig(ds){ const a=ds.map(d=>1/d), s=a.reduce((x,y)=>x+y,0); return a.map(x=>x/s); }
/* Shin: quita el margen cargando mas a los perros (el sesgo favorito-perro del futbol). Medido con 9,880 partidos de 5 ligas y 6 temporadas contra
   el cierre de Pinnacle: el 'justo' multiplicativo le daba 10.9% a lo que ocurre 9.7%; Shin 10.6% contra 10.0%. Pierde menos en log-loss
   (-0.00022, z -1.7) y borra ~40% de los 'perros con valor' que no existian (docs/MEDICION-6-TEMPORADAS-2026-10.md). Solo para el 1X2. */
function shin(ds){
  const q=ds.map(d=>1/d), B=q.reduce((x,y)=>x+y,0); if(!(B>1)) return q.map(x=>x/B);
  const pz=z=>q.map(v=>(Math.sqrt(z*z+4*(1-z)*v*v/B)-z)/(2*(1-z)));
  let lo=0, hi=0.4; for(let i=0;i<60;i++){ const z=(lo+hi)/2, s=pz(z).reduce((x,y)=>x+y,0); if(s>1) lo=z; else hi=z; }
  const p=pz((lo+hi)/2), t=p.reduce((x,y)=>x+y,0); return p.map(x=>x/t);
}
function precio(book,mk,oc){
  const m=book&&book.markets&&book.markets[mk]; if(!m||m.marketActive===false) return null;
  const o=m.outcomes&&m.outcomes[oc]; if(!o) return null;
  const pl=o.players||{}; let x=pl['0']||pl[Object.keys(pl)[0]]; if(Array.isArray(x)) x=x[0];
  if(!x||x.active===false) return null; const d=dec(x.price); return d>1?d:null;
}
function listaFix(j){ if(!j) return []; if(Array.isArray(j)) return j; if(j.fixtureId) return [j];
  for(const k of ['fixtures','data','results','items']) if(Array.isArray(j[k])) return j[k];
  return Object.values(j).filter(x=>x&&typeof x==='object'&&x.fixtureId); }
async function pinnacle(ids){
  const lista=[]; const grupos=[]; for(let i=0;i<ids.length;i+=5) grupos.push(ids.slice(i,i+5));
  for(const g of grupos){
    try{ listaFix(await op('/odds-by-tournaments',{tournamentIds:g.join(','),bookmaker:'pinnacle'},true)).forEach(f=>lista.push(f)); }
    catch(e){ P('  ligas '+g.join(',')+': '+e.message.slice(0,160)); if(/tope/.test(e.message)) break; }
  }
  return lista;
}
/* nombres de equipos: OddsPapi manda solo el numero; se pide la lista una vez por deporte y se guarda */
async function nombres(sportId){
  cache.nom=cache.nom||{}; if(cache['nomOk'+sportId]) return;
  try{
    const j=await op('/participants',{sportId:String(sportId)},false); let n=0;
    if(Array.isArray(j)) j.forEach(x=>{ const id=x.participantId||x.id, nm=x.participantName||x.name; if(id!=null&&nm){ cache.nom[id]=nm; n++; } });
    else Object.keys(j||{}).forEach(id=>{ if(typeof j[id]==='string'){ cache.nom[id]=j[id]; n++; } });
    P('Nombres de equipos (deporte '+sportId+'): '+n); if(n>50) cache['nomOk'+sportId]=true; guardar();
  }catch(e){ P('No pude traer nombres (deporte '+sportId+'): '+String(e.message).replace(KEY,'***').slice(0,200)); }
}
const nm=(f,i)=>f['participant'+i+'Name']||(cache.nom&&cache.nom[f['participant'+i+'Id']])||('Equipo '+f['participant'+i+'Id']);
/* mercado ganador a 2 vias del basquet: se busca en la lista de mercados de OddsPapi */
async function mercadoNba(){
  if(cache.mk) return cache.mk;
  const m=await op('/markets',{},false); const a=Array.isArray(m)?m:Object.values(m);
  const c=a.filter(x=>x.sportId===11&&x.marketLength===2&&(x.handicap===0||x.handicap==null)&&/fulltime|full_time|incl|match/i.test(String(x.period||'')+' '+x.marketName)&&!x.playerProp);
  P('Candidatos de ganador en basquet: '+JSON.stringify(c.slice(0,10).map(x=>({id:x.marketId,n:x.marketName,t:x.marketType,p:x.period,o:(x.outcomes||[]).map(o=>o.outcomeId+'='+o.outcomeName)}))));
  const el=c.find(x=>/moneyline|winner|1x2|ml/i.test(String(x.marketType)))||c.find(x=>/winner|moneyline/i.test(x.marketName))||c[0];
  if(!el) throw new Error('no encontre el mercado ganador del basquet');
  const ids=(el.outcomes||[]).map(o=>String(o.outcomeId)).sort((p,q)=>+p-+q);
  cache.mk={id:String(el.marketId),a:ids[0],b:ids[1],nombre:el.marketName,orden:(el.outcomes||[]).map(o=>o.outcomeId+'='+o.outcomeName)}; guardar(); return cache.mk;
}
(async()=>{
  if(!KEY){ P('Falta ODDSPAPI_KEY'); process.exit(1); }
  const ahora=Date.now(); let salio=0;
  try{
    /* ---- futbol ---- */
   if(!quiere('futbol')) P('Futbol: omitido en esta corrida');
   else{
    await nombres(10);
    const fx=await pinnacle(Object.keys(LIGAS));
    if(SOLO?quiere('champions'):diaChampions(new Date())){
      LIGAS[CHAMPIONS.id]=CHAMPIONS.nombre;
      const cl=await pinnacle([CHAMPIONS.id]);
      P('Champions: OddsPapi devolvio '+cl.length+' partidos');
      cl.forEach(f=>fx.push(f));
    }
    P('Futbol: OddsPapi devolvio '+fx.length+' partidos');
    const fut=[]; const razon={lejos:0,empezado:0,sinPin:0,sinPrecio:0};
    fx.forEach(f=>{
      const t=Date.parse(f.startTime); if(!isFinite(t)||t<ahora){razon.empezado++;return;} if(t>ahora+HORAS_F*3600e3){razon.lejos++;return;}
      const pin=f.bookmakerOdds&&f.bookmakerOdds.pinnacle; if(!pin){razon.sinPin++;return;}
      const a=precio(pin,'101','101'), x=precio(pin,'101','102'), b=precio(pin,'101','103');
      if(!a||!x||!b){razon.sinPrecio++;return;}
      const fair=shin([a,x,b]);
      const o=precio(pin,'1010','1010'), u=precio(pin,'1010','1011');
      const fila={t:new Date(t).toISOString(),liga:LIGAS[f.tournamentId]||String(f.tournamentId||''),n:[nm(f,1),nm(f,2)],
        r:fair.map(v=>+v.toFixed(4))};
      if(o&&u){ const nv=noVig([o,u]); fila.ou25=[+nv[0].toFixed(4),+nv[1].toFixed(4)]; }
      fut.push(fila);
    });
    fut.sort((p,q)=>Date.parse(p.t)-Date.parse(q.t));
    P('Futbol usable: '+fut.length+' · descartados '+JSON.stringify(razon));
    P('Muestra nombres: '+fut.slice(0,12).map(x=>x.liga+': '+x.n.join(' vs ')+' '+x.r.join('/')).join(' | '));
    if(fx[0]) P('Campos de un partido: '+Object.keys(fx[0]).join(','));
    /* si OddsPapi no devolvio nada (cuota agotada, tope mensual o error) NO se pisa el archivo bueno con uno vacio: la app prefiere precios de hace unas horas a ninguno */
    if(fx.length) { fs.writeFileSync('pinnacle-futbol.json',JSON.stringify({generado:new Date().toISOString(),ventanaH:HORAS_F,uso:{mes:mes,n:cache.uso[mes]||0,max:MAX_MES},juegos:fut})); salio++; }
    else P('Futbol: OddsPapi no devolvio partidos -> se conserva pinnacle-futbol.json anterior');
   }
    /* ---- NBA ---- */
    if(!quiere('nba')) P('NBA: omitido en esta corrida');
    else try{
      await nombres(11);
      const mk=await mercadoNba(); P('Mercado NBA: '+JSON.stringify(mk));
      const nx=await pinnacle([NBA_ID]);
      P('NBA: OddsPapi devolvio '+nx.length+' partidos');
      const nba=[]; const rz={lejos:0,empezado:0,sinPin:0,sinPrecio:0};
      nx.forEach(f=>{
        const t=Date.parse(f.startTime); if(!isFinite(t)||t<ahora){rz.empezado++;return;} if(t>ahora+HORAS_N*3600e3){rz.lejos++;return;}
        const pin=f.bookmakerOdds&&f.bookmakerOdds.pinnacle; if(!pin){rz.sinPin++;return;}
        const a=precio(pin,mk.id,mk.a), b=precio(pin,mk.id,mk.b); if(!a||!b){rz.sinPrecio++;return;}
        const fair=noVig([a,b]);
        nba.push({t:new Date(t).toISOString(),n:[nm(f,1),nm(f,2)],ml:fair.map(v=>+v.toFixed(4))});
      });
      P('NBA usable: '+nba.length+' · descartados '+JSON.stringify(rz));
      P('Muestra NBA: '+nba.slice(0,8).map(x=>x.n.join(' vs ')+' '+x.ml.join('/')).join(' | '));
      if(nx.length) { fs.writeFileSync('pinnacle-nba.json',JSON.stringify({generado:new Date().toISOString(),ventanaH:HORAS_N,uso:{mes:mes,n:cache.uso[mes]||0,max:MAX_MES},juegos:nba})); salio++; }
      else P('NBA: OddsPapi no devolvio partidos -> se conserva pinnacle-nba.json anterior');
    }catch(e){ P('NBA ERROR: '+String(e.message).replace(KEY,'***')); }
  }catch(e){ P('ERROR: '+String(e.message).replace(KEY,'***')); process.exitCode=1; }
  /* sin un solo archivo nuevo (cuota agotada, tope propio, API caida): la corrida sale en ROJO, no verde con datos viejos */
  if(!salio){ P('FALLO: no salio ningun precio nuevo; se conservan los archivos anteriores.'); process.exitCode=1; }
  P('Llamadas este mes (este escaner): '+(cache.uso[mes]||0)+' de '+MAX_MES);
  try{ fs.writeFileSync('resultado2.md',out.join('\n')); }catch(e){}
  guardar();
})();
