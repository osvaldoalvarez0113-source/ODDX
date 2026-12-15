const g=async u=>{try{const r=await fetch(u);if(!r.ok)return{__e:r.status};return await r.json()}catch(e){return{__e:String(e)}}};
const S='https://site.api.espn.com/apis/site/v2/sports/soccer/',C='https://sports.core.api.espn.com/v2/sports/soccer/leagues/';
const d=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10).replace(/-/g,'');
const props=async(lg,id)=>{const b=C+lg+'/events/'+id+'/competitions/'+id+'/odds/100/propBets?limit=1000&page=';const a=await g(b+1);if(a.__e)return{e:a.__e,it:[]};let it=a.items||[];for(let p=2;p<=(a.pageCount||1);p++){const x=await g(b+p);it=it.concat(x.items||[]);}return{it,pc:a.pageCount,n:a.count}};
(async()=>{
 console.log('HORA',new Date().toISOString()); let muestra=0;
 for(const lg of ['eng.1','esp.1','ita.1','ger.1','fra.1','uefa.champions']){
  let ev=[];for(let n=-4;n<=8;n++){const j=await g(S+lg+'/scoreboard?dates='+d(n));ev=ev.concat(j.events||[]);}
  const v={};ev=ev.filter(e=>!v[e.id]&&(v[e.id]=1)).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));console.log('\n##',lg,ev.length);
  const viejos=lg==='uefa.champions'?await (async()=>{let z=[];for(const n of [-5,-6,-19,-20]){z=z.concat((await g(S+lg+'/scoreboard?dates='+d(n))).events||[])}return z.slice(0,3)})():[];
  for(const e of viejos.concat(ev)){const r=await props(lg,e.id),a=r.it.filter(x=>x.athlete),t={};a.forEach(x=>{const n=x.type.name;t[n]=t[n]||[0,0,new Set()];t[n][0]++;if(x.odds&&x.odds.american&&x.odds.american.value)t[n][1]++;t[n][2].add(x.athlete.$ref)});
   console.log(((Date.parse(e.date)-Date.now())/36e5).toFixed(0)+'h',e.status.type.state,e.name,'| total',r.it.length,'pag',r.pc,r.e||'','| jugador',a.length);
   if(a.length&&muestra<2){muestra++;console.log('  TIPOS',Object.entries(t).map(([k,x])=>k+' '+x[0]+'/'+x[1]+'/'+x[2].size).join(' ; '));
    for(const n of ['Anytime Goalscorer','Shots on Target Milestones','Shots On Target Milestones','Shots on Goal Milestones','Assists Milestones','To Score or Assist','Total Shots on Target'])console.log('  ',n,JSON.stringify(a.filter(x=>x.type.name===n).slice(0,2)).slice(0,1500));}
   else if(a.length)console.log('   tiros/gol:',Object.entries(t).filter(([k])=>/shot|anytime|assist/i.test(k)).map(([k,x])=>k+' '+x[0]+'/'+x[1]).join(' ; '));
  }
 }
})();
