const J=require('../jugfutbol.js');
const g=async u=>{try{const r=await fetch(u);if(!r.ok)return{__e:r.status};return await r.json()}catch(e){return{__e:String(e)}}};
const S='https://site.api.espn.com/apis/site/v2/sports/soccer/',C='https://sports.core.api.espn.com/v2/sports/soccer/leagues/';
const d=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10).replace(/-/g,'');
(async()=>{
 console.log('clave ODDS_API_KEY puesta:',process.env.HAY==='true');
 for(const lg of ['eng.1','esp.1','ita.1','ger.1','fra.1','uefa.champions']){
  let ev=[];for(let n=-9;n<=7;n++){const j=await g(S+lg+'/scoreboard?dates='+d(n));if(j.__e)console.log(lg,d(n),'err',j.__e);ev=ev.concat(j.events||[]);}
  const vis={};ev=ev.filter(e=>!vis[e.id]&&(vis[e.id]=1));
  const fin=ev.filter(e=>e.status.type.completed),pr=ev.filter(e=>e.status.type.state==='pre');
  console.log('\n##',lg,'terminados',fin.length,'proximos',pr.length);
  for(const e of pr.slice(0,2)){const q=await g(C+lg+'/events/'+e.id+'/competitions/'+e.id+'/odds/100/propBets?limit=1000');const it=q.items||[];console.log('  props ESPN',e.name,q.__e||'',it.length,'de jugador',it.filter(x=>x.athlete).length,[...new Set(it.map(x=>x.type&&x.type.name))].slice(0,12).join(' | '));}
  for(const e of fin.slice(-3)){const s=await g(S+lg+'/summary?event='+e.id),r=J.leerResumen(s);
   if(!r){console.log('  ',e.name,'SIN alineación',s.__e||Object.keys(s).join());continue;}
   for(const t of r){const c=e.competitions[0].competitors.find(x=>x.homeAway===t.ha),ju=t.jug.filter(x=>x.jugo),su=k=>ju.reduce((a,x)=>a+(x[k]||0),0),bx=((s.boxscore||{}).teams||[]).find(x=>x.homeAway===t.ha||(x.team&&x.team.id===t.id)),eq=bx&&(bx.statistics||[]).find(x=>x.name==='shotsOnTarget');
    console.log('  ',t.nombre,'jug',t.jug.length,'titulares',t.jug.filter(x=>x.tit).length,'jugaron',ju.length,'| goles jug/marcador',su('g')+'/'+c.score,'| tiros a puerta jug/equipo',su('sog')+'/'+(eq&&eq.displayValue),'| nulos sog',ju.filter(x=>x.sog===null).length,'a',ju.filter(x=>x.a===null).length,'| pos',[...new Set(t.jug.map(x=>x.pos))].join());}
  }
  if(lg==='eng.1'&&fin.length){const s=await g(S+lg+'/summary?event='+fin[fin.length-1].id);const p=s.rosters[0].roster;console.log('MUESTRA titular',JSON.stringify(p.find(x=>x.starter&&x.position&&x.position.abbreviation!=='G')).slice(0,1800));console.log('MUESTRA suplente',JSON.stringify(p.find(x=>x.subbedIn)||null).slice(0,600));}
 }
})();
