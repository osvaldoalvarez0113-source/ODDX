/* CALCULADORA DE VALOR — página aparte (calculadora.html), con su icono. Pedida por Osvaldo el 17-dic-2026 para aprender a sacar los % él mismo.
   Tocas un partido de hoy y se llena sola: cuota de DraftKings y alineación por ESPN, y el precio de compra en Kalshi (kalshivivo.js).
   De la cuota al %: 1) cuota → %, 2) se quita el recorte de la casa, 3) los goles que dan esos % (Poisson con la corrección de Dixon-Coles, −0.06),
   4) cada jugada = suma de los marcadores que la ganan, 5) valor = % × lo que paga; se juega desde 1.05.
   Medido en 12,911 partidos (scripts/medicion/metodo_calculadora.py): cada jugada queda a 1-2.5 puntos de lo que pasó.
   No toca OVA: guarda solo en «valor_calc_v1». Las funciones de arriba son puras (pruebas.js). */
(function(root){
"use strict";
const nodo=typeof module!=='undefined'&&module.exports, T=root.OVATiempo||(nodo?require('./tiempo.js'):null), K=root.OVAKalshiVivo||(nodo?require('./kalshivivo.js'):null);

/* =============== cuentas (puras) =============== */
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
/* texto → lo que devuelve $1. f: us, dec o cent. «62¢» siempre es Kalshi. Con comisión: 7% × P × (1−P) */
function dec(s,f,fee){
 const tx=String(s==null?'':s), n=parseFloat(tx.replace(',','.').replace('−','-').replace(/[^\d.+-]/g,'')); if(!isFinite(n)) return null;
 const c=f==='cent'||tx.indexOf('¢')>=0; if(c){ if(!(n>0&&n<100)) return null; const p=n/100; return 1/(p+(fee?0.07*p*(1-p):0)); }
 if(f==='dec') return n>1?n:null; return Math.abs(n)<100?null:(n>0?1+n/100:1+100/-n);
}
function show(d,f){ if(!isFinite(d)||d<=1) return '—'; if(f==='dec') return d.toFixed(2); if(f==='cent') return Math.floor(100/d+1e-9)+'¢'; const a=d<2?-100/(d-1):100*(d-1); return (a>0?'+':'−')+Math.abs(Math.round(a)); }
/* lo más que se paga en Kalshi para que el valor, ya con comisión, llegue a 1.05 */
function maxCent(p){ for(let c=98;c>0;c--) if(p*dec(c,'cent',true)>=1.05) return c; return 0; }
const pc=(p,d=1)=>(100*p).toFixed(d)+'%',N=9,FA=[1];for(let i=1;i<=N;i++)FA[i]=FA[i-1]*i;
function mat(l,m){const M=[];let s=0;for(let i=0;i<=N;i++){M[i]=[];for(let j=0;j<=N;j++){let p=Math.exp(-l-m)*l**i/FA[i]*m**j/FA[j];if(i+j===0)p*=1+.06*l*m;else if(i===0&&j===1)p*=1-.06*l;else if(i===1&&j===0)p*=1-.06*m;else if(i===1&&j===1)p*=1.06;M[i][j]=p;s+=p}}return M.map(r=>r.map(x=>x/s))}
const add=(M,g)=>{let s=0;M.forEach((r,i)=>r.forEach((p,j)=>{if(g(i,j))s+=p}));return s};
function goals(t,o,line){const e=(l,m)=>{const M=mat(l,m);let L=0,E=0,O=0;M.forEach((r,i)=>r.forEach((p,j)=>{if(i>j)L+=p;else if(i===j)E+=p;if(i+j>line)O+=p}));return (L-t[0])**2+(E-t[1])**2*(o==null?1:.6)+(1-L-E-t[2])**2+(o==null?0:(O-o)**2)};
 let b=[1.4,1.1,9];for(let l=.2;l<4.6;l+=.2)for(let m=.2;m<4.6;m+=.2){const v=e(l,m);if(v<b[2])b=[l,m,v]}
 for(const h of[.1,.05,.02,.01,.004,.002]){let go=true;while(go){go=false;for(const[x,y]of[[h,0],[-h,0],[0,h],[0,-h],[h,h],[-h,-h],[h,-h],[-h,h]]){const l=b[0]+x,m=b[1]+y;if(l<.05||m<.05)continue;const v=e(l,m);if(v<b[2]-1e-12){b=[l,m,v];go=true}}}}return b}
const PL=(l,v)=>[['Ganador',[['L',`Gana ${l}`,(i,j)=>i>j],['E','Empate',(i,j)=>i===j],['V',`Gana ${v}`,(i,j)=>i<j],['LX',`${l} o empate`,(i,j)=>i>=j],['XV',`${v} o empate`,(i,j)=>i<=j],['Ldnb',`${l}, empate devuelve`,(i,j)=>i>j,1],['Vdnb',`${v}, empate devuelve`,(i,j)=>i<j,1],['L2',`${l} por 2 o más`,(i,j)=>i-j>1],['V2',`${v} por 2 o más`,(i,j)=>j-i>1]]],
['Goles',[['o15','Más de 1.5',(i,j)=>i+j>1],['o25','Más de 2.5',(i,j)=>i+j>2],['u25','Menos de 2.5',(i,j)=>i+j<3],['o35','Más de 3.5',(i,j)=>i+j>3],['u35','Menos de 3.5',(i,j)=>i+j<4],['bt','Ambos anotan',(i,j)=>i&&j],['nbt','Ambos anotan: no',(i,j)=>!i||!j],['Lg1',`${l} mete gol`,i=>i>0],['Lg2',`${l} mete 2 o más`,i=>i>1],['Vg1',`${v} mete gol`,(i,j)=>j>0],['Vg2',`${v} mete 2 o más`,(i,j)=>j>1]]],
['Combinadas',[['Lo15',`${l} gana y más de 1.5`,(i,j)=>i>j&&i+j>1],['Vo15',`${v} gana y más de 1.5`,(i,j)=>i<j&&i+j>1],['Lo25',`${l} gana y más de 2.5`,(i,j)=>i>j&&i+j>2],['Vo25',`${v} gana y más de 2.5`,(i,j)=>i<j&&i+j>2],['Lu25',`${l} gana y menos de 2.5`,(i,j)=>i>j&&i+j<3],['Vu25',`${v} gana y menos de 2.5`,(i,j)=>i<j&&i+j<3],['Lu45',`${l} gana y menos de 4.5`,(i,j)=>i>j&&i+j<5],['Vu45',`${v} gana y menos de 4.5`,(i,j)=>i<j&&i+j<5],['Lbt',`${l} gana y ambos anotan`,(i,j)=>i>j&&j>0],['Vbt',`${v} gana y ambos anotan`,(i,j)=>i<j&&i>0],['Lcero',`${l} gana sin recibir gol`,(i,j)=>i>j&&!j],['Vcero',`${v} gana sin recibir gol`,(i,j)=>i<j&&!i]]],
['Primer tiempo',[['h05','Gol en el 1.er tiempo',(i,j)=>i+j>0,2],['h15','2 goles o más en el 1.er tiempo',(i,j)=>i+j>1,2],['hL',`${l} gana el 1.er tiempo`,(i,j)=>i>j,2],['hE','Empate al descanso',(i,j)=>i===j,2],['hV',`${v} gana el 1.er tiempo`,(i,j)=>i<j,2]]]];

const TODAS=PL('L','V').flatMap(g=>g[1]);
/* o = [cuota local, empate, visita] en decimal; mas y menos, en decimal o null */
function partido(o,mas,menos,linea,al,av){
 if(o.some(x=>!x)) return null; const r=o.map(x=>1/x), s=r[0]+r[1]+r[2]; if(s<0.85||s>1.6) return {bad:s};
 const t=r.map(x=>x/s), q=mas&&menos?[1/mas,1/menos]:null, ov=q?q[0]/(q[0]+q[1]):null, g=goals(t,ov,linea), l=g[0]*(1+(al||0)/100), m=g[1]*(1+(av||0)/100);
 return {r,s,t,q,ov,g,l,m,M:mat(l,m),H:mat(l*0.45,m*0.45)};
}
/* por debajo de 40% no se habla de valor: la cuota infla al no favorito. En 12,911 partidos, los de 25-35% ganaron de 7 a 10% menos de lo que decían (27.5 → 24.8, 32.5 → 30.3)
   y «no favorito o empate» de 25-40% lo mismo (32.6 → 29.5): un valor de 1.07 ahí es de mentira. De 40% para arriba cumple */
const juega=p=>p>=0.4;
const prob=(c,x)=>x[3]===2?add(c.H,x[2]):(x[3]===1?add(c.M,x[2])/(1-add(c.M,(i,j)=>i===j)):add(c.M,x[2]));

/* =============== leer ESPN y Kalshi (puras) =============== */
const SITIO='https://site.api.espn.com/apis/site/v2/sports/', CORE='https://sports.core.api.espn.com/v2/sports/';
const RUTA={nba:['basketball/nba','basketball/leagues/nba'],nhl:['hockey/nhl','hockey/leagues/nhl'],nfl:['football/nfl','football/leagues/nfl'],mlb:['baseball/mlb','baseball/leagues/mlb']};
const DEPN={fut:'Fútbol',nba:'NBA',nhl:'NHL',nfl:'NFL',mlb:'MLB'};
/* copas de fútbol: en el filtro van aparte de las ligas. Las supercopas (enero) solo están aquí */
const COPAS={'uefa.champions':1,'uefa.europa':1,'uefa.europa.conf':1,'esp.copa_del_rey':1,'eng.league_cup':1,'eng.fa':1,'ita.coppa_italia':1,'ger.dfb_pokal':1,'fra.coupe_de_france':1,'esp.super_cup':1,'ita.super_cup':1}, DIAS=5;
const LIGAS=T.LIGAS.filter(l=>l.dep==='fut').concat([['esp.super_cup','Supercopa de España'],['ita.super_cup','Supercopa de Italia']].map(l=>({dep:'fut',slug:l[0],n:l[1],k:'fut/'+l[0]})),['nba','nhl','nfl','mlb'].map(d=>({dep:d,slug:'',n:DEPN[d],k:d})));
const url={dia:(l,dia)=>SITIO+(l.dep==='fut'?'soccer/'+l.slug:RUTA[l.dep][0])+'/scoreboard?limit=200&dates='+dia+'&_='+Date.now(),
 linea:g=>CORE+(g.dep==='fut'?'soccer/leagues/'+g.slug:RUTA[g.dep][1])+'/events/'+g.id+'/competitions/'+g.id+'/odds?limit=25&_='+Date.now(),
 resumen:g=>SITIO+(g.dep==='fut'?'soccer/'+g.slug:RUTA[g.dep][0])+'/summary?event='+g.id+'&_='+Date.now()};
function am(o){ if(o==null) return null; let v=typeof o==='object'?(o.american!=null?o.american:o.moneyLine):o; if(typeof v==='string'){ if(/^even$/i.test(v)) return 100; v=parseFloat(v.replace('−','-').replace('+','')); } return typeof v==='number'&&isFinite(v)&&Math.abs(v)>=100?v:null; }
const nu=o=>{ const v=parseFloat(o&&typeof o==='object'?(o.american!=null?o.american:o.alternateDisplayValue):o); return isFinite(v)?v:null; };
/* línea de antes del juego, tal como la vende la casa (sin quitarle nada): {casa, h, d, a, linea, mas, menos, hl, hh, ha} */
function cuotas(j){
 for(const it of ((j&&j.items)||[])){
  const nom=String((it.provider&&it.provider.name)||''); if(String((it.provider&&it.provider.id)||'')==='200'||/live/i.test(nom)) continue;
  const H=it.homeTeamOdds||{}, A=it.awayTeamOdds||{};
  for(const q of ['current','close','open',null]){
   const h=q?H[q]||{}:H, a=q?A[q]||{}:A, g=q?it[q]||{}:it, o={casa:nom,h:am(h.moneyLine),a:am(a.moneyLine),d:am(q?g.draw:it.drawOdds)}; if(o.h==null||o.a==null) continue;
   const l=q?nu(g.total):nu(it.overUnder), m=am(q?g.over:it.overOdds), n=am(q?g.under:it.underOdds); if(l>0&&m!=null&&n!=null){ o.linea=l; o.mas=m; o.menos=n; }
   const hl=q?nu(h.pointSpread):nu(it.spread), hh=am(q?h.spread:H.spreadOdds), ha=am(q?a.spread:A.spreadOdds); if(hl!=null&&Math.abs(hl)<60&&hh!=null&&ha!=null){ o.hl=hl; o.hh=hh; o.ha=ha; }
   /* la línea con que abrió (19-dic-2026, para «El partido, explicado»: cuánto se movió el precio) */
   if(q==='current'&&it.open){ const ab={h:am((H.open||{}).moneyLine),a:am((A.open||{}).moneyLine),d:am(it.open.draw)}; if(ab.h!=null&&ab.a!=null) o.ab=ab; }
   return o;
  }
 }
 return null;
}
const serie=g=>g.dep==='fut'?K.SERIES[g.slug]:{nba:'KXNBA',mlb:'KXMLB',nhl:'KXNHL',nfl:'KXNFL'}[g.dep];
/* precio de compra en Kalshi de cada jugada que vende: {clave: '58¢'} */
function pagosKalshi(k){
 const o={}, pon=(c,lado,l)=>{ const x=K.precio(k,lado,l); if(x) o[c]=x.c+'¢'; };
 pon('L','L'); pon('E','E'); pon('V','V'); pon('LX','LE'); pon('XV','VE'); pon('o15','M',1.5); pon('o25','M',2.5); pon('u25','N',2.5); pon('o35','M',3.5); pon('u35','N',3.5); pon('bt','A'); pon('nbt','NA'); pon('h05','H',0.5); pon('h15','H',1.5); pon('Lg1','GL',0.5); pon('Lg2','GL',1.5); pon('Vg1','GV',0.5); pon('Vg2','GV',1.5); return o;
}
/* el % de Kalshi para ganador, empate y visita (precio medio entre compra y venta, sumando 1); null si falta alguno */
function medioKalshi(k){ const m=['L','E','V'].map(x=>{ const p=K.precio(k,x); return p&&p.m; }); if(m.some(x=>!(x>0))) return null; const s=m[0]+m[1]+m[2]; return s>0.8&&s<1.25?m.map(x=>x/s):null; }
/* ---- lesionados (24-dic-2026) ----
   1. El resumen de ESPN manda máximo 5 por equipo (a OVA se le escapó que Barkley estaba fuera): si alguno trae 5, se baja la lista completa de la liga y se usa esa.
   2. «Out» con fecha de regreso de ese día o antes = la baja era del juego anterior (LeBron, 23-dic): está en duda, no fuera. ESPN pone la fecha del próximo juego cuando no sabe. */
const vuelve=(i,ts)=>{ const d=i&&i.details&&i.details.returnDate; return !!(ts&&/^\d{4}-\d\d-\d\d$/.test(d||'')&&/^(out|injured reserve|ir\b)/i.test(String(i.status||''))&&d<=new Date(ts-18e6).toISOString().slice(0,10)); };
const LISTA={};
async function conBajas(g,r){
 const l=(r&&r.injuries)||[]; if(!r||g.dep==='fut'||!RUTA[g.dep]||!l.some(x=>(x.injuries||[]).length>=5)) return r; let c=LISTA[g.dep]; if(!c||Date.now()-c.t>6e5){ c=LISTA[g.dep]={t:Date.now(),p:callado(pedir(SITIO+RUTA[g.dep][0]+'/injuries'))}; c.p.then(j=>{ if(!j) delete LISTA[g.dep]; }); }
 const j=await c.p, t=(j&&j.injuries)||[]; if(!t.length) return r; return Object.assign({},r,{injuries:l.map(x=>{ const id=String((x.team&&x.team.id)||''), y=t.find(z=>String(z.id)===id); return y&&(y.injuries||[]).length>=(x.injuries||[]).length?{team:x.team,injuries:y.injuries.filter(i=>!/^active/i.test(String(i.status||'')))}:x; })});
}
/* alineaciones (fútbol) y los que no juegan (NBA, NHL, NFL, MLB) */
function plantel(j,g){
 const o={once:false,news:[]};
 if(g.dep==='fut'){ const r=((j&&j.rosters)||[]).map(x=>({h:x.homeAway==='home',l:(x.roster||[]).filter(p=>p.starter===true).map(p=>String((p.athlete&&(p.athlete.shortName||p.athlete.displayName))||''))})).filter(x=>x.l.length===11);
  if(r.length===2){ o.once=true; r.forEach(x=>o.news.push({t:'Arrancan con '+(x.h?g.h.c:g.a.c)+': '+x.l.join(', ')+'.',s:x.h?'l':'v',e:true})); } }
 else ((j&&j.injuries)||[]).forEach(x=>{ const id=String((x.team&&x.team.id)||''), n=(x.injuries||[]).filter(i=>/^(out|injured reserve|doubtful)/i.test(String(i.status||''))&&!vuelve(i,g.ts)).map(i=>String((i.athlete&&i.athlete.displayName)||'')).filter(Boolean); if(n.length) o.news.push({t:'No juegan con '+(id===g.h.id?g.h.c:g.a.c)+': '+n.slice(0,12).join(', ')+(n.length>12?' y '+(n.length-12)+' más':'')+'.',s:'',e:false}); });
 return o;
}
/* ---- noticias y titulares que faltan ---- */
const BAJA=/lesi[oó]n|lesionad|\bbajas?\b|\bduda\b|convocatoria|convocad|descartad|suspendid|sanci[oó]n|sancionad|rotaci|alineaci|once (inicial|probable|titular)|parte m[eé]dico|se pierde|se perder[aá]|fuera (de|por|ante|hasta)|no jugar[aá]|regresa de|operad|esguince|molestias|injur|ruled out|sidelined|suspended|line-?up|doubtful|questionable|to miss |soreness|inflammation|\bexits\b|hurts? (his |left |right )|without /i;
url.noticias=(g,id,en)=>SITIO+(g.dep==='fut'?'soccer/'+g.slug:RUTA[g.dep][0])+'/news?team='+id+(en?'':'&lang=es&region=us')+'&limit=20&_='+Date.now();
url.pasado=id=>SITIO+'soccer/all/summary?event='+id;
/* js = [[respuesta de ESPN, true si es en inglés]], ids = los dos equipos. Solo artículos marcados con uno de los dos (si no tiene nada, ESPN manda cosas de otros), sin repetir:
   los de bajas primero; videos de jugadas y crónicas del partido anterior solo si hablan de bajas. Hasta 5 días atrás */
function noticias(js,ids,ahora){
 const v={}, o=[]; js.forEach(([j,en])=>((j&&j.articles)||[]).forEach(a=>{
  const t=String(a.headline||'').trim(), d=String(a.description||'').trim(), ts=Date.parse(a.published||''), k=t.toLowerCase(); if(!t||v[k]||!(ahora-ts<432e6)||ts>ahora+36e5) return;
  const eq=(a.categories||[]).filter(c=>c&&c.type==='team').map(c=>String(c.teamId)), baja=BAJA.test(t+' '+d), w=a.links&&a.links.web&&a.links.web.href; if(eq.length>4||!eq.some(x=>ids.indexOf(x)>=0)||(/media|recap|preview/i.test(a.type||'')&&!baja)) return;
  v[k]=1; o.push({t:t,d:d===t?'':d.slice(0,220),ts:ts,url:/^https:\/\//.test(w||'')?w:'',baja:baja,en:!!en}); }));
 return o.sort((x,y)=>y.baja-x.baja||y.ts-x.ts).slice(0,8);
}
/* los últimos partidos de cada equipo, del más nuevo al más viejo: {id del equipo: [ids]} */
function ultimos(j){ const o={}; ((j&&j.lastFiveGames)||[]).forEach(x=>{ o[String((x.team&&x.team.id)||'')]=(x.events||[]).slice().sort((a,b)=>Date.parse(b.gameDate)-Date.parse(a.gameDate)).map(e=>String(e.id)).slice(0,5); }); return o; }
/* la gente que un equipo llevó a un partido: [{id, n, tit, g, a}]; null si ESPN no trae el once completo */
function gente(j,id){ const r=((j&&j.rosters)||[]).find(x=>String((x.team&&x.team.id)||'')===id); if(!r) return null; const st=(p,k)=>{ const s=(p.stats||[]).find(x=>x&&x.name===k); return s&&+s.value||0; };
 const l=(r.roster||[]).map(p=>({id:String((p.athlete&&p.athlete.id)||''),n:String((p.athlete&&(p.athlete.displayName||p.athlete.shortName))||''),tit:p.starter===true,g:st(p,'totalGoals'),a:st(p,'goalAssists')})).filter(p=>p.id&&p.n); return l.filter(p=>p.tit).length===11?l:null; }
/* titulares fijos (3 o más de los últimos partidos leídos) que faltan. Con el once de hoy: los que no arrancan. Sin él: los que ni fueron convocados al último.
   js = partidos del más nuevo al más viejo (listas de gente); hoy = gente de hoy o null. null si no hay con qué comparar (menos de 4 partidos) */
function faltan(js,hoy){
 if(js.length<4||(!hoy&&js[0].ultimo===false)) return null; const o={}; js.forEach(l=>l.forEach(p=>{ const r=o[p.id]=o[p.id]||{id:p.id,n:p.n,tit:0,g:0,a:0}; if(p.tit) r.tit++; r.g+=p.g; r.a+=p.a; }));
 const b=hoy||js[0]; return Object.values(o).filter(r=>r.tit>=3).map(r=>{ const x=b.find(p=>p.id===r.id); r.de=js.length; r.q=hoy?(!x?'no está':(x.tit?'':'banca')):(x?'':'ultimo'); return r; }).filter(r=>r.q).sort((x,y)=>(y.g+y.a/2)-(x.g+x.a/2)||y.tit-x.tit);
}
const faltaTxt=r=>r.n+': titular en '+r.tit+' de los últimos '+r.de+(r.g||r.a?', '+[r.g?r.g+(r.g===1?' gol':' goles'):'',r.a?r.a+(r.a===1?' asistencia':' asistencias'):''].filter(Boolean).join(' y '):'')+'. '+{'no está':'Hoy no está ni en la banca.','banca':'Hoy empieza en la banca.','ultimo':'No estuvo ni en la banca en el último.'}[r.q];
/* ---- el razonamiento: qué jugada, por qué, cómo se pierde y si va o no ----
   Las razones EXPLICAN la jugada, no le suben el %: medido en 2 temporadas de 5 ligas, lo que escoge acierta lo que dice su % (docs/MEDICION-RAZONAMIENTO-2026-12.md) */
/* cómo llega cada equipo, del resumen de ESPN: {ult: [{gf, gc, ts}] del más nuevo al más viejo, pos: puesto en la tabla, n: cuántos hay, rec, casa, fuera: [ganados, perdidos]} */
function estado(j,id){
 const o={ult:[],pos:null,n:0,rec:null,casa:null,fuera:null}, x=((j&&j.lastFiveGames)||[]).find(x=>String((x.team&&x.team.id)||'')===id);
 ((x&&x.events)||[]).forEach(e=>{ const l=String(e.homeTeamId)===id, h=parseInt(e.homeTeamScore,10), a=parseInt(e.awayTeamScore,10); if(isFinite(h)&&isFinite(a)) o.ult.push({gf:l?h:a,gc:l?a:h,ts:Date.parse(e.gameDate)||0}); }); o.ult.sort((a,b)=>b.ts-a.ts);
 ((j&&j.standings&&j.standings.groups)||[]).forEach(g=>{ const l=(g.standings&&g.standings.entries)||[], i=l.findIndex(e=>String(e.id||(e.team&&e.team.id)||'')===id); if(i<0||o.pos!=null) return; const s=(l[i].stats||[]).find(s=>s.name==='rank'||s.type==='rank'); o.pos=(s&&+s.value)||i+1; o.n=l.length; o.g=g.header||''; });
 const c=((((j&&j.header)||{}).competitions||[])[0]||{}).competitors||[], k=c.find(y=>String(y.id||(y.team&&y.team.id)||'')===id), r=t=>{ const q=((k&&k.record)||[]).find(z=>z.type===t), m=/^(\d+)-(\d+)/.exec((q&&(q.summary||q.displayValue))||''); return m&&+m[1]+ +m[2]>=8?[+m[1],+m[2]]:null; };
 o.rec=r('total'); o.casa=r('home'); o.fuera=r('road')||r('away'); return o;
}
const media=(l,k)=>l.reduce((s,x)=>s+x[k],0)/l.length, f1=x=>x.toFixed(1), gp=r=>r[0]/(r[0]+r[1]), y2=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' y '+l[l.length-1];
/* por línea de goles: qué parte de los partidos la pasa normalmente (no), desde dónde es mucho o poco (hi, lo) y qué promedio lo apoya (mh, ml) */
const GOLES={1.5:{hi:0.9,lo:0.5,no:0.76,mh:3.2,ml:1.6},2.5:{hi:0.7,lo:0.3,no:0.53,mh:3,ml:2},3.5:{hi:0.5,lo:0.1,no:0.31,mh:3.6,ml:2.2}};
/* x = {dep, linea, ts, h, a}; cada lado {c: nombre, e: estado(), falta: faltan() o null, sin: [{n, v}] los que no juegan y pesan}
   → [{a: a quién ayuda (l local, v visita, «+2.5» más de esa línea, «-2.5» menos), t: la razón}]. Una razón por tema y por lado */
function razones(x){
 const o=[], fut=x.dep==='fut', L=[[x.h,'l','v',x.a],[x.a,'v','l',x.h]], pon=(a,t)=>o.push({a:a,t:t});
 L.forEach(([T,yo,el,R])=>{
  const u=T.e.ult, n=u.length, g=u.filter(z=>z.gf>z.gc).length, p=u.filter(z=>z.gf<z.gc).length;
  if(n>=4){ if(g>=n-1) pon(yo,T.c+' ganó '+g+' de sus últimos '+n); else if(fut&&p===0&&g>=3) pon(yo,T.c+' no ha perdido en sus últimos '+n); else if(p>=3) pon(el,T.c+' perdió '+p+' de sus últimos '+n); }
  if(fut&&n>=4&&R.e.ult.length>=4){ const m=media(u,'gf'), r=media(R.e.ult,'gc'); if(m>=2&&r>=1.4) pon(yo,T.c+' mete '+f1(m)+' por partido y '+R.c+' recibe '+f1(r)); else if(m<=0.8) pon(el,T.c+' casi no mete: '+f1(m)+' por partido'); }
  if(T.falta){ const go=T.falta.filter(z=>z.g>=2), k=T.falta.length; if(go.length) pon(el,(go[0].q&&go[0].q!=='ultimo'?T.c+' no arranca con ':'a '+T.c+(go.length>1?' le faltan ':' le falta '))+y2(go.slice(0,2).map(z=>z.n+' ('+z.g+' goles en los últimos '+z.de+')'))); else if(k>=4) pon(el,T.c+' sale sin '+k+' de sus titulares fijos'); }
  if(T.sin&&T.sin.length){ const pie=x.dep==='nhl'?' su portero ':x.dep==='nfl'?' su mariscal ':' '; o.push({a:el,t:'a '+T.c+(T.sin.length>1?' le faltan':' le falta')+(T.sin.length>1&&pie!==' '?pie.replace('su ','sus ').replace(/o $/,'os ').replace(/l $/,'les '):pie)+y2(T.sin.slice(0,3).map(z=>z.n)),clave:x.dep==='nhl'||x.dep==='nfl'}); }
  if(!fut&&x.dep!=='nfl'&&n&&R.e.ult.length){ const a=(x.ts-u[0].ts)/36e5, b=(x.ts-R.e.ult[0].ts)/36e5; if(a>0&&a<30&&b>=40) pon(el,T.c+' jugó ayer y '+R.c+' descansó'); }
 });
 const h=x.h.e, a=x.a.e;
 if(h.pos&&a.pos&&h.n===a.n&&h.g===a.g&&Math.abs(h.pos-a.pos)>=Math.max(5,h.n/4)) pon(h.pos<a.pos?'l':'v',(h.pos<a.pos?x.h.c+' va '+h.pos+'.º y '+x.a.c+' '+a.pos:x.a.c+' va '+a.pos+'.º y '+x.h.c+' '+h.pos)+'.º en la tabla');
 if(!fut&&h.rec&&a.rec&&Math.abs(gp(h.rec)-gp(a.rec))>=0.15){ const s=gp(h.rec)>gp(a.rec), z=s?[x.h.c,h.rec,x.a.c,a.rec]:[x.a.c,a.rec,x.h.c,h.rec]; pon(s?'l':'v',z[0]+' lleva '+z[1].join('-')+' y '+z[2]+' '+z[3].join('-')); }
 if(!fut&&h.casa&&a.fuera){ if(gp(h.casa)>=0.6&&gp(a.fuera)<=0.45) pon('l',x.h.c+' lleva '+h.casa.join('-')+' en casa y '+x.a.c+' '+a.fuera.join('-')+' fuera'); else if(gp(a.fuera)>=0.6&&gp(h.casa)<=0.45) pon('v',x.a.c+' lleva '+a.fuera.join('-')+' fuera y '+x.h.c+' '+h.casa.join('-')+' en casa'); }
 const t=h.ult.concat(a.ult), uni=fut||x.dep==='nhl'?' goles':x.dep==='mlb'?' carreras':' puntos', N=t.length;
 /* cada línea con su cuenta: «3 goles o más» no apoya un Más de 3.5. Y solo cuenta si se sale de lo normal: 2 goles o más pasa en 3 de cada 4 partidos, no es una razón */
 if(h.ult.length>=4&&a.ult.length>=4) (fut?[1.5,2.5,3.5]:x.linea?[x.linea]:[]).forEach(l=>{ const k=t.filter(z=>z.gf+z.gc>l).length, G=fut?GOLES[l]:{hi:0.7,lo:0.3,no:null,mh:l+(x.dep==='nba'?6:x.dep==='nfl'?5:0.8),ml:l-(x.dep==='nba'?6:x.dep==='nfl'?5:0.8)}, nor=(p,q)=>p==null?'':' (lo normal es '+Math.round((q?1-p:p)*N)+')';
  if(k>=N*G.hi) pon('+'+l,k+' de los últimos '+N+' partidos de los dos '+(fut?'tuvieron '+Math.ceil(l)+' goles o más':'pasaron de '+l)+nor(G.no)); else if(k<=N*G.lo) pon('-'+l,(N-k)+' de los últimos '+N+' partidos de los dos se quedaron en '+(fut?Math.floor(l)+(l<2?' gol o menos':' goles o menos'):l+' o menos')+nor(G.no,1));
  const s=(media(h.ult,'gf')+media(h.ult,'gc')+media(a.ult,'gf')+media(a.ult,'gc'))/2; if(s>=G.mh) pon('+'+l,'sus partidos promedian '+f1(s)+uni); else if(s<=G.ml) pon('-'+l,'sus partidos promedian '+f1(s)+uni); });
 return o;
}
/* los que no juegan y pesan: en NBA, 20 o más de producción (valores-nba.json); en NFL el mariscal; en NHL el portero */
const limpia=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f.'’]/g,'').toLowerCase().trim();
function principal(j,id,dep){
 if(dep==='nfl'){ const t=((j&&j.leaders)||[]).find(x=>String((x.team&&x.team.id)||'')===id), l=t&&(t.leaders||[]).find(x=>x.name==='passingYards'), a=l&&l.leaders&&l.leaders[0]; return a&&a.athlete?limpia(a.athlete.displayName):''; }
 const g=(j&&j.goalies)||{}, t=[g.homeTeam,g.awayTeam].find(x=>x&&String(x.teamId)===id), n=a=>{ const s=(a.statistics||[]).find(z=>z.name==='games'); return s?parseFloat(s.displayValue)||0:0; }, l=((t&&t.athletes)||[]).slice().sort((a,b)=>n(b)-n(a)); return l.length&&n(l[0])?limpia(l[0].displayName):'';
}
function ausentes(j,id,dep,val,ts){
 const x=((j&&j.injuries)||[]).find(x=>String((x.team&&x.team.id)||'')===id), l=((x&&x.injuries)||[]).filter(i=>/^(out|injured reserve|ir\b)/i.test(String(i.status||''))&&!vuelve(i,ts)).map(i=>({n:String((i.athlete&&i.athlete.displayName)||''),p:String((i.athlete&&i.athlete.position&&i.athlete.position.abbreviation)||'')}));
 if(dep==='nba'){ const V=(val&&val.eq&&val.eq[id])||[]; return l.map(i=>{ const v=V.find(z=>limpia(z[1])===limpia(i.n)); return {n:i.n,v:v?v[2]:0}; }).filter(i=>i.v>=20).sort((a,b)=>b.v-a.v); }
 /* con la lista completa salen también los suplentes: solo cuenta el mariscal que más yardas lleva y el portero que más ha jugado; sin ese dato, como antes */
 const f=principal(j,id,dep); return l.filter(i=>((dep==='nfl'&&i.p==='QB')||(dep==='nhl'&&i.p==='G'))&&(!f||limpia(i.n)===f)).map(i=>({n:i.n,v:0}));
}
const LADO={L:'l',LX:'l',Ldnb:'l',V:'v',XV:'v',Vdnb:'v',o15:'+1.5',o25:'+2.5',o35:'+3.5',bt:'+2.5',h05:'+2.5',h15:'+2.5',Lg1:'+2.5',Lg2:'+2.5',Vg1:'+2.5',Vg2:'+2.5',u25:'-2.5',u35:'-3.5',nbt:'-2.5'}, contra=a=>a==='l'?'v':a==='v'?'l':(a[0]==='+'?'-':'+')+a.slice(1);
/* «Menos de 2.5» nunca se recomienda: con 2 razones a favor decía 62% y acertó 52% en 389 partidos (6 de 8 temporadas por debajo). Los equipos que vienen con pocos goles vuelven a lo normal */
/* lo más que se paga a precio decente: 3¢ sobre su %, y nunca más de 75¢ */
const tope=p=>Math.min(75,Math.floor(100*p+3.05));
/* js = [{n, a: lado, p, c: centavos que cuesta, pierde}]. Va si sale 55% o más, cuesta 75¢ o menos, no más de 3¢ por encima de su % y tiene 2 razones o más, y más que las que hay en contra */
function decide(js,rz){
 const l=js.map(j=>{ const f=rz.filter(r=>r.a===j.a), k=rz.filter(r=>r.a===contra(j.a)), d=j.c-100*j.p; const caro=d>3.05, mala=j.a==='-2.5', bien=!mala&&j.p>=0.55&&f.length>=2&&k.length<f.length; return Object.assign({},j,{f:f,k:k,d:d,tope:tope(j.p),casi:bien&&(caro||j.c>75)&&j.c-tope(j.p)<=4,no:j.p<0.55?'sale '+Math.round(100*j.p)+'%, falla '+(j.p<0.5?'más de la mitad':'casi la mitad'):j.c>75?'paga muy poco ('+Math.round(j.c)+'¢ para ganar '+(100-Math.round(j.c))+')':caro?'está cara: cuesta '+Math.round(j.c)+'¢ y el tope es '+tope(j.p)+'¢':mala?(j.id==='nbt'?'medida: «ambos anotan: no» decía 59% y acertó 52%':'medida: cuando todo apuntaba a pocos goles decía 62% y acertó 52%'):f.length<2?(f.length?'solo tiene una razón: '+f[0].t:'no tiene razones, solo la cuota'):k.length>=f.length?'hay tantas razones en contra como a favor':''}); });
 const ord=(a,b)=>(b.f.length-b.k.length)-(a.f.length-a.k.length)||b.p-a.p, si=l.filter(j=>!j.no).sort(ord), ca=si[0]?null:l.filter(j=>j.casi).sort(ord)[0]||null; return {va:si[0]||null,casi:ca,otras:l.filter(j=>j!==si[0]&&j!==ca).sort((a,b)=>(a.no?1:0)-(b.no?1:0)||b.p-a.p)};
}
/* jugadas con precio: Kalshi si la vende; si no, la casa. c = centavos */
const cen=d=>d?100/d:null;
function candDos(mk,linea,f){
 const o=[]; mk.forEach(m=>{ if(m.n==='Hándicap'||!m.a[1]||!m.b[1]) return; const s=1/m.a[1]+1/m.b[1], g=m.n==='Ganador';
  [[m.a,g?'v':'+'+linea,m.b],[m.b,g?'l':'-'+linea,m.a]].forEach(([y,a,z])=>o.push({id:g?(a==='l'?'L':'V'):(a[0]==='+'?'M':'N'),l:g?null:linea,n:esc(g?'Gana '+y[0]:y[0]),a,p:1/y[1]/s,c:cen(y[2]?f(y[2]):y[1]),kal:!!y[2],pierde:g?'gana '+esc(z[0]):(a[0]==='+'?'suman '+Math.floor(linea)+' o menos':'suman '+Math.ceil(linea+0.001)+' o más')})); }); return o;
}
/* l = [{k: clave, n, p}], pk y pc = lo que pagan Kalshi y la casa por clave, en decimal */
function candFut(l,pk,pc,local,visita){
 const L=esc(local), v=esc(visita), PI={L:'empatan o gana '+v,V:'empatan o gana '+L,LX:'gana '+v,XV:'gana '+L,o15:'hay 1 gol o ninguno',o25:'hay 2 goles o menos',o35:'hay 3 goles o menos',u25:'hay 3 goles o más',u35:'hay 4 goles o más',Ldnb:'gana '+v,Vdnb:'gana '+L,bt:'uno de los dos no mete',nbt:'meten los dos',h05:'llegan 0–0 al descanso',Lg1:L+' no mete',Lg2:L+' mete 1 o ninguno',Vg1:v+' no mete',Vg2:v+' mete 1 o ninguno',h15:'hay 1 gol o ninguno en el 1.er tiempo'};
 return l.filter(x=>LADO[x.k]&&(pk[x.k]||pc[x.k])).map(x=>({id:x.k,n:x.n,a:LADO[x.k],p:x.p,c:cen(pk[x.k]||pc[x.k]),kal:!!pk[x.k],pierde:PI[x.k]}));
}
/* ¿hay que esperar? '' si ya se puede decidir. i = {dep, ts, once} */
/* si al lado de la jugada le falta el portero (NHL) o el mariscal (NFL), no se dice Sí: hay que confirmar quién arranca. Esa baja no está medida */
const clave=j=>(j.k||[]).find(r=>r.clave)||null;
const mas1=s=>s.charAt(0).toUpperCase()+s.slice(1);
const avisoDe=(i,j)=>clave(j)?mas1(clave(j).t)+'. Confirma quién arranca antes de entrar y que el precio siga igual.':j.d<=-5?'Kalshi la vende '+Math.round(-j.d)+'¢ por debajo de su %. Algo pasó: busca la noticia antes.':i.dep==='fut'&&!i.once?'Falta la alineación. Sale como 1 hora antes: vuelve a mirar entonces, puede cambiar.':(i.dep==='nba'||i.dep==='nhl')&&(i.ts||0)-Date.now()>54e5?'Todavía puede salir una baja. Vuelve a mirar como 1 hora antes, puede cambiar.':'';
/* qué comprar en Kalshi, dicho como lo enseña Kalshi: {s:'Sí'|'No', m:'mercado'} o null (sin precio de Kalshi o jugada desconocida).
   El +4.5 no existe allá: es el No de «el rival gana por más de 4.5». Lo usan la tarjeta de OVA, «La mejor de todas» y OVA Uno */
const FIJAS={o15:['M',1.5],o25:['M',2.5],o35:['M',3.5],u15:['N',1.5],u25:['N',2.5],u35:['N',3.5],h05:['H',0.5],h15:['H',1.5],Lg1:['GL',0.5],Lg2:['GL',1.5],Vg1:['GV',0.5],Vg2:['GV',1.5]};
function enKalshi(g,j){
 if(!j||!j.kal||!g||!g.h||!g.a) return null; const f=FIJAS[j.id], d=f?f[0]:j.id, l=f?f[1]:j.l; if(/^(M|N|H|ML|MV|PL|PV|GL|GV|UL|UV)$/.test(d)&&!(l>0)) return null;
 const H=g.h.c, A=g.a.c, u=g.dep==='fut'||g.dep==='nhl'?'goles':g.dep==='mlb'?'carreras':'puntos';
 const m={L:['Sí',H+' gana'],V:['Sí',A+' gana'],E:['Sí','Empate'],LX:['No',A+' gana'],XV:['No',H+' gana'],M:['Sí','Más de '+l+' '+u],N:['No','Más de '+l+' '+u],bt:['Sí','Ambos anotan'],nbt:['No','Ambos anotan'],H:['Sí','Más de '+l+' goles en el 1er tiempo'],
  GL:['Sí',H+' más de '+l+' '+u],GV:['Sí',A+' más de '+l+' '+u],UL:['No',H+' más de '+l+' '+u],UV:['No',A+' más de '+l+' '+u],ML:['Sí',H+' gana por más de '+l],MV:['Sí',A+' gana por más de '+l],PL:['No',A+' gana por más de '+l],PV:['No',H+' gana por más de '+l]}[d];
 return m?{s:m[0],m:m[1]}:null; }
const kalshiTxt=(g,j)=>{ const k=enKalshi(g,j); return k?`<p class="rzK">En Kalshi compra el <b>${k.s}</b> de «${esc(k.m)}».</p>`:''; };
/* la tarjeta con la respuesta. i = {rz, dep, ts, once}; sin i, la de espera */
/* LOS 3 PICKS (19-dic-2026, pedido por Osvaldo al quedarse con una sola app: «en el veredicto salga el pick de valor, el pick probable y el ganador, moderadamente»).
   Tres líneas arriba de la tarjeta, sin cuentas nuevas:
   · Ganador: el lado con más % (sin el empate; en fútbol, si no llega a 50%, dice cuánto sale el empate).
   · La más segura: la que escoge la regla (decide). Si no hay, lo dice.
   · De valor: la de más valor con precio de Kalshi, 40% o más y valor de 1.05 a 1.15 (lo mismo que «Con ventaja en el precio» de la mejor de todas;
     de 40% para arriba el % cumple, medido; más de 1.15 suele ser una noticia). Paga más, no acierta más: se dice. */
/* los 3 picks como datos (los usa tresPicks y la pantalla nueva del partido, partido.js): {gan, em, seg, casi, val:{j,v}} */
/* LA EQUILIBRADA (23-dic-2026, pedida por Osvaldo: «otra entre valor y acierto»): sale de 55 a 61%, cuesta 62¢ o menos y tiene 2 razones o más y más que en contra.
   Medido en 5,456 juegos de cinco deportes: decía 57.8% y acertó 58.0%. Paga cerca de $7 por cada $10 (la ★, $5). No da más ganancia a la larga: paga más porque falla más. */
function equilibrada(r){
 const e=j=>j&&j.kal&&j.p>=0.55&&j.p<0.615&&j.c<=62&&j.c-100*j.p<=3.05&&j.a!=='-2.5'&&j.id!=='nbt'&&(j.f||[]).length>=2&&(j.k||[]).length<j.f.length;
 return [r.va].concat(r.otras||[]).filter(e).sort((a,b)=>(b.f.length-b.k.length)-(a.f.length-a.k.length)||b.p-a.p)[0]||null;
}
/* LA QUE MÁS SALE (24-dic-2026, decisión de Osvaldo): si OVA no escoge ninguna, se enseña la de más % que cueste 75¢ o menos en Kalshi, dicha como lo que es. «Menos de 2.5» y «ambos anotan: no» no: medido, no cumplen su %.
   Medido antes: escoger siempre la de más % hasta 75¢ acierta 3 a 5 puntos más que la ★ y cuesta 4 a 6¢ más. La enseñan lector.js (fútbol) y lectorus.js (NBA, NHL y NFL), y el robot le lleva récord aparte */
function masSale(js){ return js.filter(j=>j.kal&&j.c>0&&j.c<=75&&j.p>=0.55&&j.a!=='-2.5'&&j.id!=='nbt').sort((a,b)=>b.p-a.p||a.c-b.c)[0]||null; }
function tresDe(js,r){
 const gan=js.filter(j=>j.id==='L'||j.id==='V').sort((a,b)=>b.p-a.p)[0]||null, em=js.find(j=>j.id==='E')||null, seg=r.va||r.casi||null;
 const val=js.filter(j=>j.kal&&juega(j.p)&&j.c>0&&j.c<100).map(j=>({j,v:valorDe(j)})).filter(z=>z.v>=1.05&&z.v<=1.15).sort((a,b)=>b.v-a.v)[0]||null;
 return {gan,em,seg,casi:!!r.casi,val,eq:equilibrada(r)};
}
function tresPicks(js,r,g){
 const P=j=>Math.round(100*j.p)+'%'+(j.c>0&&j.c<100?', '+Math.round(j.c)+'¢':''), t=tresDe(js,r), gan=t.gan, em=t.em, seg=t.seg, val=t.val;
 const li=[gan?`🏆 <b>${gan.p<0.5?'Favorito (no llega a 50%)':'Ganador'}:</b> ${gan.n}, ${P(gan)}${g&&g.dep==='fut'&&gan.p<0.5&&em?` (el empate sale ${Math.round(100*em.p)}%)`:''}.`:null,
  `★ <b>La que escoge OVA:</b> ${seg?`${seg.n}, ${P(seg)}${r.casi?', espera el precio':''}.`:'ninguna se sostiene (abajo el porqué).'}`,
  `💰 <b>De valor:</b> ${val?`${val.j.n}, ${P(val.j)}, paga ${(Math.floor(val.v*100+1e-9)/100).toFixed(2)}.${val.j.p<0.5?' Falla más de la mitad: juega poco.':' Paga más, no acierta más.'}`:'ninguna ahora: todo está a su precio.'}`].filter(Boolean);
 return '<ul class="nu tres">'+li.map(t=>'<li>'+t+'</li>').join('')+'</ul>';
}
function tarjeta(i,js,g){
 if(!i) return '<div class="rz"><h3>Pensando la jugada…</h3><p>Leyendo cómo llegan, quién falta y los precios.</p></div>';
 const r=decide(js,i.rz), j=r.va||r.casi, mas=s=>s.charAt(0).toUpperCase()+s.slice(1), li=l=>'<ul>'+l.slice(0,5).map(x=>'<li>'+esc(mas(x.t))+'.</li>').join('')+'</ul>';
 const otras=r.otras.filter(x=>x.p>=0.2).slice(0,7), ot=otras.length?`<details><summary>Por qué no las otras</summary><ul>${otras.map(x=>`<li><b>${x.n}</b>, ${Math.round(x.c)}¢: ${esc(x.no||(j&&x.a===j.a?'se apoya en lo mismo y sale menos':'tiene menos razones'))}.</li>`).join('')}</ul></details>`:'';
 if(!j) return `<div class="rz nv"><h3>${g&&g.kf?'Faltan precios de Kalshi: todavía no se puede decir':'No: aquí no hay una jugada que se sostenga'}</h3>${tresPicks(js,r,g||{})}${i.rz.length?'<p><b>Lo que encontré:</b></p>'+li(i.rz)+'<p>No alcanza para apoyar una jugada que salga 55% o más a buen precio.</p>':'<p>No encontré nada a favor de ninguno fuera de la cuota. «Es el favorito» no es una razón.</p>'}${ot}</div>`;
 const nu=i.eq?numerosDe(j,i):null, quien=j.kal?'Kalshi la vende':'la casa la da', ya=Math.round(j.c), es=r.casi?'Cuesta '+ya+'¢ y el tope es '+j.tope+'¢. Si baja a '+j.tope+'¢ o menos, es Sí.':avisoDe(i,j);
 const pr=r.casi?'Está cara por '+Math.max(1,ya-j.tope)+'¢':j.d<0.5?'Buen precio':'Precio decente: '+Math.max(1,Math.round(j.d))+'¢ más que su %';
 return `<div class="rz ${es?'es':'si'}"><h3>${r.casi?'Espera el precio':es?'Espera':'Sí'}: ${j.n}</h3>${tresPicks(js,r,g||{})}${es?`<p>${esc(es)}</p>`:''}<p><b>Por qué la escoge:</b></p>${li(j.f)}${numerosHtml(nu)}<p><b>En contra:</b>${j.k.length?'</p>'+li(j.k):enContraNu(nu)?' ninguna razón fuerte, pero mira lo que tiene ⚠️ en los números.</p>':' no encontré nada.</p>'}<p><b>Se pierde si</b> ${j.pierde}.${nu&&nu.pierde?' '+esc(nu.pierde):''}</p>${kalshiTxt(g,j)}<p><b>${pr}.</b> Sale ${pc(j.p,0)} y ${quien} a ${ya}¢. No pagues más de ${j.tope}¢. De cada 10 así, acierta cerca de ${Math.round(10*j.p)}.</p>${ot}</div>`;
}
/* dos lados (ganador, total, hándicap): [{n, a: [nombre, cuota, paga], b: [...]}] en decimal y lo que paga como texto */
function dosLados(q,k,g){
 const d=x=>dec(x,'us'), m=[], px=(lado,l)=>{ const x=K.precio(k,lado,l); return x?x.c+'¢':null; }, sg=x=>(x>0?'+':'')+String(x).replace('-','−');
 m.push({n:'Ganador',a:[g.a.c,d(q.a),px('V')],b:[g.h.c,d(q.h),px('L')]});
 if(q.linea) m.push({n:'Total',a:['Más de '+q.linea,d(q.mas),px('M',q.linea)],b:['Menos de '+q.linea,d(q.menos),px('N',q.linea)]});
 if(q.hl!=null) m.push({n:'Hándicap',a:[g.a.c+' '+sg(-q.hl),d(q.ha),null],b:[g.h.c+' '+sg(q.hl),d(q.hh),null]});
 return m;
}
/* =============== leer un partido (ESPN y Kalshi) =============== */
let EV={};
const pedir1=u=>{ const c=new AbortController(), t=setTimeout(()=>c.abort(),9000); return fetch(u,{signal:c.signal}).then(x=>{ if(!x.ok) throw new Error(x.status); return x.json(); }).finally(()=>clearTimeout(t)); }, callado=p=>p.catch(()=>null);
/* 21-dic-2026 (auditoría): Hoy le mandaba ~25 pedidos a la vez al puente de Kalshi y Kalshi contestaba 429 (demasiados): esas jugadas salían sin precio.
   Ahora al puente van máximo 6 a la vez y, si contesta 429, se espera y se reintenta (hasta 3 veces). ESPN y lo demás siguen igual. */
const KCOLA={n:0,f:[]}, KMAX=4, esperaK=ms=>new Promise(r=>setTimeout(r,ms));
function turnoK0(){ return KCOLA.n<KMAX?(KCOLA.n++,Promise.resolve()):new Promise(r=>KCOLA.f.push(r)); }
/* y separados: uno cada 150 ms como mínimo (Kalshi corta si pasan de ~8 por segundo) */
async function turnoK(){ await turnoK0(); const ya=Date.now(), t=Math.max(ya,(KCOLA.u||0)+((KCOLA.lento||0)>ya?600:150)); KCOLA.u=t; if(t>ya) await esperaK(t-ya); }   /* después de un 429, 15 s más despacio */
function sueltaK(){ const r=KCOLA.f.shift(); if(r) r(); else KCOLA.n--; }
async function pedirK(u){ await turnoK(); try{ for(let i=0;;i++){ try{ return await pedir1(u); }catch(e){ if(String(e&&e.message)!=='429'||i>=3) throw e; KCOLA.lento=Date.now()+15e3; await esperaK(1000*Math.pow(2,i)+Math.random()*500); } } } finally{ sueltaK(); } }
const pedir=u=>K&&K.PUENTE&&String(u).indexOf(K.PUENTE)===0?pedirK(u):pedir1(u);
/* KALSHI A MEDIAS (25-dic-2026): si un pedido no llegaba, esa clase de jugada salía como si Kalshi no la vendiera y OVA decía «no escoge ninguna» habiendo una.
   Ahora se prueba otra vez (con 429 no: pedirK ya insistió 3 veces) y, si sigue sin llegar, el juego lleva g.kf = cuántos faltaron, para no decidir con eso. Un 4xx (menos 429) es que no existe, no una falla */
async function deKalshi(g,q){ for(let i=0;i<2;i++){ try{ return await pedir(K.PUENTE+q); }catch(e){ if(/^4(?!29)\d\d$/.test(String(e&&e.message))) return null; if(String(e&&e.message)==='429') break; if(!i) await esperaK(1200); } } g.kf=(g.kf||0)+1; return null; }
async function kalshi(g){ g.kf=0; const s=serie(g); if(!s) return null; const e=EV[s]; if(!e||Date.now()-e.t>(e.mal?1e4:6e4)){ const j=await deKalshi(g,'/events?series_ticker='+s+'GAME&status=open&with_nested_markets=true&limit=200'); EV[s]={t:Date.now(),l:(j&&j.events)||[],mal:g.kf>0}; }
 if(EV[s].mal){ g.kf=1; return null; }
 const k=K.juego(EV[s].l,T.paraKalshi(g),s); if(!k) return null; const F=g.dep==='fut', [m,b,h,te,sp]=await Promise.all([deKalshi(g,'/markets?limit=100&event_ticker='+k.total),F?deKalshi(g,'/markets?limit=10&event_ticker='+k.ev.replace(s+'GAME-',s+'BTTS-')):null,F?deKalshi(g,'/markets?limit=20&event_ticker='+k.ev.replace(s+'GAME-',s+'1HTOTAL-')):null,deKalshi(g,'/markets?limit=40&event_ticker='+k.ev.replace(s+'GAME-',s+'TEAMTOTAL-')),F?null:deKalshi(g,'/markets?limit=80&event_ticker='+k.ev.replace(s+'GAME-',s+'SPREAD-'))]); k.t=m&&K.leerGoles(m.markets); k.b=b&&K.leerBtts(b.markets); k.h1=h&&K.leerGoles(h.markets); const P=T.paraKalshi(g); k.e=te&&(F?K.leerEquipos(te.markets,{h:g.h.n,a:g.a.n}):K.leerLados(te.markets,P)); k.mg=sp&&K.leerLados(sp.markets,P); return k; }
/* quién falta de cada equipo, con las últimas 5 alineaciones (solo fútbol) */
function leerFaltan(g,r,once){
 if(g.dep!=='fut') return Promise.resolve(null); const ya=new Map(), u=ultimos(r), pas=id=>{ if(!ya.has(id)) ya.set(id,callado(pedir(url.pasado(id)))); return ya.get(id); };
 return Promise.all([g.h,g.a].map(async e=>{ const raw=await Promise.all((u[e.id]||[]).map(pas)), l=raw.map(j=>gente(j,e.id)), js=l.filter(Boolean); if(js.length&&!l[0]) js[0].ultimo=false; return {n:e.c,s:e===g.h?'al':'av',l:faltan(js,once?gente(r,e.id):null),ti:raw.map(j=>tirosDe(j,e.id))}; }));
}
const leerValores=g=>g.dep==='nba'?callado(pedir('valores-nba.json?v='+Math.floor(Date.now()/36e5))):Promise.resolve(null);
/* ---- LOS NÚMEROS de la jugada (pedidos por Osvaldo el 18-dic-2026: «tal equipo mete gol porque tira tanto a puerta y promedia tantos goles») ----
   Los datos del equipo que tiene que cumplir la jugada y de su rival, con ✅ si apoyan y ⚠️ si van en contra. Últimos 5 de ESPN; en fútbol, tiros a puerta de esos mismos partidos.
   SOLO SE ENSEÑAN (OVA y OVA Uno): no entran en `decide`, así que la regla medida no cambia. Explican; el % sigue saliendo del precio.
   MEDIDO (docs/MEDICION-NUMEROS-2026-12.md): no cambian el acierto en ningún deporte; las de más ⚠️ aciertan lo que dice su %. No frenan ni cambian la jugada. */
/* tiros a puerta de un equipo y de su rival en un partido ya jugado (resumen de ESPN) → {sf, sc} o null */
function tirosDe(j,id){
 const T=((j&&j.boxscore&&j.boxscore.teams)||[]), a=T.find(t=>String((t.team&&t.team.id)||'')===id), b=T.find(t=>t!==a), v=t=>{ const s=((t&&t.statistics)||[]).find(s=>s&&s.name==='shotsOnTarget'), n=s?parseFloat(s.displayValue!=null?s.displayValue:s.value):NaN; return isFinite(n)?n:null; };
 if(!a||!b) return null; const sf=v(a), sc=v(b); return sf!=null&&sc!=null?{sf:sf,sc:sc}:null;
}
const eqDe=(g,r,f)=>[g.h,g.a].map((e,k)=>({c:e.c,e:estado(r,e.id),ti:f&&f[k]?f[k].ti||null:null}));
const LADO_N=id=>/^(L|LX|Ldnb|Lg1|Lg2|ML|PL|GL|UL)$/.test(id)?'L':/^(V|XV|Vdnb|Vg1|Vg2|MV|PV|GV|UV)$/.test(id)?'V':null;
/* j = jugada, i = {dep, eq: [local, visita]} → {l: [{t, m: 'a' apoya, 'c' en contra, '' dato}], pierde: texto o ''}; null si no hay con qué */
function numerosDe(j,i){
 if(!j||!i||!i.eq||i.eq.length!==2) return null; const [H,A]=i.eq, d=i.dep, fut=d==='fut', id=String(j.id||''), ok=x=>x&&x.c&&x.e&&x.e.ult&&x.e.ult.length>=4; if(!ok(H)||!ok(A)) return null;
 const st=x=>{ const u=x.e.ult, ti=(x.ti||[]).filter(Boolean); return {n:u.length,u:u,gf:media(u,'gf'),gc:media(u,'gc'),g:u.filter(z=>z.gf>z.gc).length,e:u.filter(z=>z.gf===z.gc).length,p:u.filter(z=>z.gf<z.gc).length,m1:u.filter(z=>z.gf>=1).length,m2:u.filter(z=>z.gf>=2).length,c0:u.filter(z=>z.gc===0).length,bt:u.filter(z=>z.gf>0&&z.gc>0).length,sf:ti.length>=3?media(ti,'sf'):null,sc:ti.length>=3?media(ti,'sc'):null}; };
 const o=[], pon=(t,m)=>o.push({t:t,m:m||''}), sg=(x,up,lo)=>x>=up?'a':x<=lo?'c':'', uni=fut||d==='nhl'?'goles':d==='mlb'?'carreras':'puntos', lado=LADO_N(id), h=st(H), a=st(A);
 const T=lado==='V'?A:H, R=lado==='V'?H:A, t=lado==='V'?a:h, r=lado==='V'?h:a, s1=x=>(x>0?'+':x<0?'−':'')+f1(Math.abs(x));
 const forma=(s,c)=>c+' ganó '+s.g+(fut?', empató '+s.e+' y perdió ':' y perdió ')+s.p+' de sus últimos '+s.n;
 let pierde='';
 const km=fut&&/^[LV]g([12])$/.exec(id);
 if(km){   /* «X mete gol» / «X mete 2 o más» */
  const k=+km[1], c=k===1?t.m1:t.m2;
  pon(T.c+' metió '+(k===1?'gol':'2 o más')+' en '+c+' de sus últimos '+t.n+(k===1&&c<t.n?' (se quedó en 0 en '+(t.n-c)+')':''),k===1?(c>=t.n-1?'a':t.n-c>=2?'c':''):(c>=3?'a':c<=1?'c':''));
  pon(T.c+' mete '+f1(t.gf)+' por partido y '+R.c+' recibe '+f1(r.gc),sg((t.gf+r.gc)/2,k===1?1.4:2,k===1?0.9:1.2));
  if(t.sf!=null&&r.sc!=null) pon(T.c+' tira '+f1(t.sf)+' a puerta por partido y a '+R.c+' le tiran '+f1(r.sc),sg((t.sf+r.sc)/2,k===1?4.5:5.5,k===1?3:3.5));
  pon(R.c+' dejó en 0 a su rival en '+r.c0+' de sus últimos '+r.n,r.c0>=2?'c':r.c0===0?'a':'');
  pierde=k===1?(t.n-t.m1?'A '+T.c+' le pasó en '+(t.n-t.m1)+' de sus últimos '+t.n+'.':'En sus últimos '+t.n+' metió en todos.'):'';
 } else if(fut&&(id==='bt'||id==='nbt')){   /* ambos anotan: sí / no */
  const v=id==='bt'?1:-1;
  pon(H.c+' metió en '+h.m1+' de sus últimos '+h.n+' y '+A.c+' en '+a.m1+' de '+a.n,sg(v*((h.m1+a.m1)/(h.n+a.n)-0.75),0.1,-0.1));
  pon('Metieron los dos en '+h.bt+' de los últimos '+h.n+' de '+H.c+' y en '+a.bt+' de '+A.c,sg(v*((h.bt+a.bt)/(h.n+a.n)-0.5),0.15,-0.15));
  if(h.sf!=null&&a.sf!=null) pon(H.c+' tira '+f1(h.sf)+' a puerta por partido y '+A.c+' '+f1(a.sf),sg(v*(Math.min(h.sf,a.sf)-3.5),1,-0.8));
  const z0=[[H,h],[A,a]].filter(([X,x])=>x.n-x.m1>=2).map(([X,x])=>X.c+' se quedó en 0 en '+(x.n-x.m1)); if(z0.length) pon(y2(z0)+' de sus últimos 5',v>0?'c':'a');
 } else if((fut&&/^[ou](15|25|35)$|^h[01]5$/.test(id))||(!fut&&(id==='M'||id==='N'))){   /* goles / puntos del partido */
  const pri=fut&&id[0]==='h', l=fut?(pri?(id==='h05'?2.5:3.5):+(id.slice(1,2)+'.'+id.slice(2))):+j.l, v=(fut?id[0]!=='u':id==='M')?1:-1, th=fut?0.5:d==='nhl'?0.6:d==='mlb'?1:d==='nfl'?4:6;
  if(!(l>0)) return null; const sh=h.gf+h.gc, sa=a.gf+a.gc;
  pon((pri?'Del partido completo (no tengo el 1.er tiempo): ':'')+'los partidos de '+H.c+' promedian '+f1(sh)+' '+uni+' y los de '+A.c+' '+f1(sa),sg(v*((sh+sa)/2-l),th,-th));
  if(!pri){ const kh=h.u.filter(z=>z.gf+z.gc>l).length, ka=a.u.filter(z=>z.gf+z.gc>l).length, base=fut&&GOLES[l]?GOLES[l].no:0.5; pon((v>0?'Pasaron de ':'Se quedaron en menos de ')+l+' en '+(v>0?kh:h.n-kh)+' de los últimos '+h.n+' de '+H.c+' y '+(v>0?ka:a.n-ka)+' de '+A.c,sg(v*((kh+ka)/(h.n+a.n)-base),0.15,-0.15)); }
  if(fut&&h.sf!=null&&a.sf!=null) pon('En los partidos de los dos se tiran '+f1((h.sf+h.sc+a.sf+a.sc)/2)+' a puerta por partido (lo normal es 8 a 9)',sg(v*((h.sf+h.sc+a.sf+a.sc)/2-8.5),1.5,-1.5));
 } else if(!fut&&/^[GU][LV]$/.test(id)&&j.l!=null){   /* puntos de un equipo */
  const X=+j.l, v=id[0]==='G'?1:-1, th=d==='nhl'?0.4:d==='nfl'?3:4, k=t.u.filter(z=>z.gf>X).length;
  pon(T.c+' hace '+f1(t.gf)+' '+uni+' por juego y '+R.c+' permite '+f1(r.gc),sg(v*((t.gf+r.gc)/2-X),th,-th));
  pon(T.c+' pasó de '+X+' en '+k+' de sus últimos '+t.n,sg(v*(k/t.n-0.5),0.2,-0.2));
 } else if(lado){   /* gana, o empate, sin empate, hándicap */
  const sc=fut||d==='nhl'?0.8:d==='mlb'?1.2:d==='nfl'?5:6;
  pon(forma(t,T.c),t.g>=3?'a':t.p>=3||(t.p>=2&&t.g<=1)?'c':'');
  pon(forma(r,R.c),r.p>=3?'a':r.g>=4?'c':'');
  pon(fut?T.c+' mete '+f1(t.gf)+' y recibe '+f1(t.gc)+' por partido; '+R.c+' mete '+f1(r.gf)+' y recibe '+f1(r.gc):T.c+' termina '+s1(t.gf-t.gc)+' por juego en promedio y '+R.c+' '+s1(r.gf-r.gc),sg((t.gf-t.gc)-(r.gf-r.gc),sc,-sc/1.5));
  if(fut&&t.sf!=null&&r.sf!=null) pon(T.c+' tira '+f1(t.sf)+' a puerta y le tiran '+f1(t.sc)+'; '+R.c+' tira '+f1(r.sf)+' y le tiran '+f1(r.sc),sg((t.sf-t.sc)-(r.sf-r.sc),2,-1));
  if(!fut&&j.l!=null&&/^[MP]/.test(id)){ const X=+j.l, k=id[0]==='M'?t.u.filter(z=>z.gf-z.gc>X).length:t.u.filter(z=>z.gf-z.gc>-X).length; pon(T.c+(id[0]==='M'?' ganó por más de '+X:' no perdió por más de '+X)+' en '+k+' de sus últimos '+t.n,sg(k/t.n,0.7,0.4)); }
  const E=T.e, F=R.e; if(E.pos&&F.pos&&E.n===F.n&&E.g===F.g) pon(T.c+' va '+E.pos+'.º y '+R.c+' '+F.pos+'.º en la tabla',sg(F.pos-E.pos,3,-3));
  const rc=lado==='L'?E.casa:E.fuera; if(!fut&&rc) pon(T.c+' lleva '+rc.join('-')+(lado==='L'?' en casa':' fuera'),sg(gp(rc),0.6,0.42));
 } else return null;
 return o.length?{l:o.slice(0,5),pierde:pierde}:null;
}
const MARCA={a:'✅',c:'⚠️'};
/* el bloque para la tarjeta; f = cómo escapar (la tarjeta escapa con esc) */
function numerosHtml(nu){ if(!nu||!nu.l.length) return ''; return '<p><b>Los números</b> (últimos 5; ✅ apoya, ⚠️ va en contra, 📊 dato; medido: no cambian el acierto, el % ya los trae):</p><ul class="nu">'+nu.l.map(x=>'<li>'+(MARCA[x.m]||'📊')+' '+esc(x.t.charAt(0).toUpperCase()+x.t.slice(1))+'.</li>').join('')+'</ul>'; }
const enContraNu=nu=>!!(nu&&nu.l.some(x=>x.m==='c'));
function razonesDe(g,r,linea,f,val){ const un=(e,k)=>({c:e.c,e:estado(r,e.id),falta:f?f[k].l:null,sin:f?[]:ausentes(r,e.id,g.dep,val,g.ts)}); return razones({dep:g.dep,linea:linea,ts:g.ts,h:un(g.h,0),a:un(g.a,1)}); }
/* el juego de ESPN que corresponde al que abriste en OVA: por id, o por los dos nombres y la hora más cercana */
function buscarJuego(l,x){
 if(x.id){ const g=l.find(g=>g.id===String(x.id)); if(g) return g; }
 return l.map(g=>({g,a:K.parecido(g.h.n,x.local),b:K.parecido(g.a.n,x.visita),d:Math.abs(g.ts-x.ts)})).filter(z=>z.a>=0.5&&z.b>=0.5&&z.d<36e5*20).sort((p,q)=>(q.a+q.b)-(p.a+p.b)||p.d-q.d).map(z=>z.g)[0]||null;
}
/* la cuota de DraftKings de un partido de fútbol, en %: {r: [local, empate, visita], ou25: [más, menos]}; null si ESPN no la trae. Es la de ANTES del partido, también si ya empezó */
async function cuotaDe(x){
 const l={dep:x.dep,slug:x.slug||'',n:'',k:x.dep+'/'+(x.slug||'')}, g=buscarJuego(T.leerJuegos(await pedir(url.dia(l,T.diaJuego(x.ts))),l),x); if(!g||g.dep!=='fut') return null;
 const q=cuotas(await pedir(url.linea(g))), us=v=>dec(v,'us'), c=q&&q.d!=null?partido([q.h,q.d,q.a].map(us),us(q.mas),us(q.menos),q.linea||2.5):null; if(!c||c.bad) return null; const o=prob(c,TODAS.find(z=>z[0]==='o25')); return {r:c.t.slice(),ou25:c.q?[o,1-o]:null};
}
/* x = {dep, slug, id, local, visita, ts} → la tarjeta hecha, o '' si ya empezó, no está en ESPN o no tiene cuotas. La usa OVA (lajugada.js) */
async function jugadaDe(x){ const z=await leerJugada(x); return !z?'':z.sin?SIN_CUOTAS:tarjeta(z.i,z.js,z.g); }
const SIN_CUOTAS='<div class="rz nv"><h3>Todavía no hay cuotas</h3><p>Sin precio no se puede escoger una jugada. Vuelve a mirar más cerca de la hora.</p></div>';
/* lo mismo que jugadaDe, pero en datos y no en HTML: null (ya empezó o no está), {sin:1} sin cuotas, o {g, js, i}. Un solo cerebro para la tarjeta y la pantalla nueva */
async function leerJugada(x){
 if(!(x.ts>Date.now()-3e5)) return null; const l={dep:x.dep,slug:x.slug||'',n:'',k:x.dep+'/'+(x.slug||'')}, g=buscarJuego(T.leerJuegos(await pedir(url.dia(l,T.diaJuego(x.ts))),l),x); if(!g||g.st!=='pre'||g.anulado) return null;
 const [li,r,k]=await Promise.all([callado(pedir(url.linea(g))),callado(pedir(url.resumen(g)).then(r=>conBajas(g,r))),callado(kalshi(g))]), q=cuotas(li); if(!r||!li) throw new Error('ESPN'); if(!q||(g.dep==='fut'&&q.d==null)) return {sin:1};
 const z=await razonar(g,r,q,k); return z?{g,js:z.js,i:z.i}:null;
}
/* PANTALLA NUEVA DEL PARTIDO (partido.js, 20-dic-2026): la jugada en datos. Mismas cuentas que la tarjeta (decide, tresDe, avisoDe, enKalshi, numerosDe): no cambia la regla.
   → null | {sin:1} | {g, js, i, d: decide, t: tresDe, j: la jugada o null, est: 'si'|'es'|'casi'|'no', aviso, kal: enKalshi, nu: numerosDe} */
function datosJugada(z){
 if(!z||z.sin) return z||null; const d=decide(z.js,z.i.rz), j=d.va||d.casi||null, av=j?(d.casi?'Cuesta '+Math.round(j.c)+'¢ y el tope es '+j.tope+'¢. Si baja a '+j.tope+'¢ o menos, es Sí.':avisoDe(z.i,j)):'';
 return {g:z.g,corta:!!(z.g&&z.g.kf),js:z.js,i:z.i,d,t:tresDe(z.js,d),j,est:!j?'no':d.casi?'casi':av?'es':'si',aviso:av,kal:j?enKalshi(z.g,j):null,nu:j&&z.i.eq?numerosDe(j,z.i):null};
}
async function jugadaDatos(x){ return datosJugada(await leerJugada(x)); }
/* las jugadas con precio de un partido, desde la cuota de ESPN y lo de Kalshi; null si la cuota no se puede usar */
/* =============== hándicap y puntos de cada equipo (NBA, NHL, NFL, MLB) ===============
   Solo las líneas que Kalshi vende. El % sale del precio de DraftKings (docs/MEDICION-LINEAS-US-2026-12.md):
   NBA y NFL: diferencia ~ normal con centro entre la línea y el precio del ganador (centroUS) y ancho 12.75 / 11.75; puntos de cada equipo ~ normal con centro (total ± línea)/2 y desvío 11.2 / 9.1 (NFL era 9.8 hasta el 27-dic-2026: docs/MEDICION-ANCHO-EQUIPO-2026-12.md).
   NHL: goles de cada equipo Poisson, sacados del ganador y el total (diferencia a ±1.5 del precio de DraftKings). MLB: solo ±1.5, del precio de DraftKings (las carreras de cada equipo no cuadran: no entran). */
/* 22-dic-2026: el ancho del hándicap pasó de 13.57 a 12.75 (NBA) y de 13.5 a 11.75 (NFL). Cerca de la línea caen más juegos que en la campana: decía 70.6% y pasaba 73.7% en NFL
   (docs/MEDICION-ANCHO-HANDICAP-2026-12.md). El mismo número va en pasoapaso.js (SD) y scripts/jugadas.js (ALT.sMm); el inspector los compara */
const SDUS={nba:[12.75,11.18],nfl:[11.75,9.1]};
/* 27-dic-2026: el centro del margen es la mitad entre la línea del hándicap y el margen que dice el precio del ganador. Cuando los dos no cuadraban
   (1 de cada 3 juegos) el % salía inflado: NBA decía 69.7% y pasó 68.3%; NFL 68.8% y 67.5% (docs/MEDICION-CENTRO-HANDICAP-2026-12.md).
   La misma cuenta va en pasoapaso.js y scripts/jugadas.js; el inspector las compara. hl = línea del local (−5.5 si es favorito) */
const PESO_GANE=0.5;
function centroUS(d,hl,pH){ if(!SDUS[d]||hl==null) return null; if(!(pH>0.02&&pH<0.98)) return -hl; let a=-4,b=4; for(let i=0;i<50;i++){ const m=(a+b)/2; if(Phi(m)<pH) a=m; else b=m; } return (1-PESO_GANE)*-hl+PESO_GANE*SDUS[d][0]*(a+b)/2; }
const Phi=z=>{ const t=1/(1+0.2316419*Math.abs(z)), d=0.3989423*Math.exp(-z*z/2), p=d*t*(0.3193815+t*(-0.3565638+t*(1.781478+t*(-1.821256+t*1.330274)))); return z>0?1-p:p; };
const poi=(l,k)=>{ let p=Math.exp(-l); for(let i=1;i<=k;i++) p*=l/i; return p; }, cdfP=(l,k)=>{ let s=0; for(let i=0;i<=k;i++) s+=poi(l,i); return s; };
/* NHL: goles esperados de cada uno con el % del ganador (empate = mitad y mitad) y el total */
function lamUS(pH,linea,po){ let a=0.5,b=20; for(let i=0;i<40;i++){ const E=(a+b)/2, k=Math.floor(linea), pr=linea%1?1-cdfP(E,k):(1-cdfP(E,k))/(1-poi(E,k)); if(pr<po) a=E; else b=E; } const E=(a+b)/2; let x=0.05,y=0.95; for(let i=0;i<40;i++){ const r=(x+y)/2, h=E*r, v=E-h; let w=0,t=0; for(let u=0;u<20;u++) for(let z=0;z<20;z++){ const q=poi(h,u)*poi(v,z); if(u>z) w+=q; else if(u===z) t+=q; } if(w+t/2<pH) x=r; else y=r; } const r=(x+y)/2; return [E*r,E*(1-r)]; }
function candLineas(g,q,k){
 if(!k||(!k.mg&&!k.e)) return []; const us=v=>dec(v,'us'), o=[], s=1/us(q.h)+1/us(q.a), pH=1/us(q.h)/s, d=g.dep, nom={L:esc(g.h.c),V:esc(g.a.c)}, otro={L:'V',V:'L'}, pts=d==='nhl'?'goles':d==='mlb'?'carreras':'puntos';
 const sd=SDUS[d], mu=centroUS(d,q.hl,pH), zo=q.linea&&q.mas!=null?1/us(q.mas)/(1/us(q.mas)+1/us(q.menos)):null, lam=d==='nhl'&&q.linea&&zo!=null?lamUS(pH,q.linea,zo):null;
 const dk15=(q.hl!=null&&Math.abs(q.hl)===1.5)?(()=>{ const z=1/us(q.hh)+1/us(q.ha), ph=1/us(q.hh)/z; return q.hl<0?{L:ph}:{V:1-ph}; })():null;   /* DraftKings solo da el favorito a −1.5 (y el otro a +1.5): el % de que el favorito gane por 2 o más */
 const margen=(T,X)=>{ if(sd&&mu!=null){ const m=T==='L'?mu:-mu; return 1-Phi((X-m)/sd[0]); } if((d==='nhl'||d==='mlb')&&X===1.5&&dk15&&dk15[T]!=null) return dk15[T]; return null; };
 const anota=(T,X)=>{ if(sd&&mu!=null&&q.linea){ const e=T==='L'?(q.linea+mu)/2:(q.linea-mu)/2; return 1-Phi((X-e)/sd[1]); } if(lam) return 1-cdfP(T==='L'?lam[0]:lam[1],Math.floor(X)); return null; };
 const pon=(id,l,n,a,p,lado,pierde)=>{ const x=K.precio(k,lado,l); if(p==null||!x||p<0.55||p>0.85) return; o.push({id,l,n,a,p,c:x.c,kal:true,pierde}); };
 ['L','V'].forEach(T=>{ const mg=(k.mg||{})[T]||{}, e=(k.e||{})[T]||{};
  Object.keys(mg).map(Number).forEach(X=>{ const p=margen(T,X); if(p==null) return; pon('M'+T,X,nom[T]+' gana por más de '+X,T.toLowerCase(),p,'M'+T,'gana por '+Math.floor(X)+' o menos, o pierde'); pon('P'+otro[T],X,nom[otro[T]]+' +'+X,otro[T].toLowerCase(),1-p,'P'+otro[T],nom[T]+' gana por '+Math.ceil(X)+' o más'); });
  if(q.linea&&d!=='mlb') Object.keys(e).map(Number).forEach(X=>{ const p=anota(T,X); if(p==null) return; pon('G'+T,X,nom[T]+' más de '+X+' '+pts,'+'+q.linea,p,'G'+T,nom[T]+' hace '+Math.floor(X)+' o menos'); pon('U'+T,X,nom[T]+' menos de '+X+' '+pts,'-'+q.linea,1-p,'U'+T,nom[T]+' hace '+Math.ceil(X)+' o más'); });
 });
 /* muchas líneas por juego: de cada clase se quedan las 2 más cerca de 62% y 72% (las que pueden salir como jugada) */
 const by={}; o.forEach(x=>{ (by[x.id]=by[x.id]||[]).push(x); }); return Object.values(by).flatMap(l=>[0.62,0.72].map(t=>l.slice().sort((a,b)=>Math.abs(a.p-t)-Math.abs(b.p-t))[0])).filter((x,i,a)=>a.indexOf(x)===i);
}
function candDe(g,q,k){
 const us=v=>dec(v,'us'); if(g.dep!=='fut'){ const b=candDos(dosLados(q,k,g),q.linea||null,us); return b.length?b.concat(candLineas(g,q,k)):b; }
 const c=partido([q.h,q.d,q.a].map(us),us(q.mas),us(q.menos),q.linea||2.5); if(!c||c.bad) return null; const pk={}, h={L:us(q.h),V:us(q.a)}, p=k?pagosKalshi(k):{}; Object.keys(p).forEach(z=>{ pk[z]=us(p[z]); }); if([1.5,2.5,3.5].indexOf(q.linea)>=0){ const z=String(q.linea).replace('.',''); h['o'+z]=us(q.mas); h['u'+z]=us(q.menos); }
 return candFut(PL(esc(g.h.c),esc(g.a.c)).flatMap(z=>z[1]).map(z=>({k:z[0],n:z[1],p:prob(c,z)})),pk,h,g.h.c,g.a.c);
}
async function razonar(g,r,q,k){ const js=candDe(g,q,k); if(!js) return null; const once=plantel(r,g).once, [f,val]=await Promise.all([leerFaltan(g,r,once),leerValores(g)]); return {js,i:{rz:razonesDe(g,r,q.linea||null,f,val),dep:g.dep,ts:g.ts,once:once,eq:eqDe(g,r,f)}}; }
/* todo lo de un juego para enseñarlo completo: {g, q cuota, k Kalshi, js jugadas, i, d decisión, r resumen de ESPN, falta, gana} ; js null si no hay cuota que sirva */
/* NBA: los que no juegan, separando los que llegaron en un cambio (su producción es de otro equipo) y los que ya no están (salen en valores-nba.json con este equipo y no en su plantilla).
   r = resumen de ESPN, val = valores-nba.json, ros = {id del equipo: [ids de la plantilla]} o null → [textos] */
function bajasNba(r,g,val,ros){
 const o=[], eq=(val&&val.eq)||{}, ya=n=>Object.keys(eq).find(t=>eq[t].some(z=>limpia(z[1])===limpia(n)));
 [g.h,g.a].forEach(e=>{
  const x=((r&&r.injuries)||[]).find(x=>String((x.team&&x.team.id)||'')===e.id), V=eq[e.id]||[], fu=[], ll=[];
  ((x&&x.injuries)||[]).filter(i=>/^(out|injured reserve|doubtful)/i.test(String(i.status||''))&&!vuelve(i,g.ts)).forEach(i=>{ const n=String((i.athlete&&i.athlete.displayName)||''); if(!n) return; const v=V.find(z=>limpia(z[1])===limpia(n)), t=v?null:ya(n); if(t&&t!==e.id) ll.push(n); else fu.push(n+(v&&v[2]>=10?' ('+v[2].toFixed(1)+' de producción)':'')); });
  if(fu.length) o.push('No juegan con '+e.c+': '+fu.slice(0,10).join(', ')+'.');
  if(ll.length) o.push('Llegaron a '+e.c+' en un cambio y todavía no juegan: '+ll.join(', ')+'. No es una baja: no habían jugado con ellos.');
  const pl=ros&&ros[e.id]; if(pl&&pl.length>=8){ const se=V.filter(z=>z[2]>=10&&pl.indexOf(String(z[0]))<0).map(z=>z[1]); if(se.length) o.push('Ya no está con '+e.c+': '+se.join(', ')+'. Se fue en un cambio o lo dejaron ir.'); }
 });
 return o;
}
url.plantilla=(g,id)=>SITIO+RUTA[g.dep][0]+'/teams/'+id+'/roster?_='+Date.now();
const idsPlantilla=j=>((j&&j.athletes)||[]).flatMap(a=>a&&a.items?a.items:[a]).map(a=>String((a&&a.id)||'')).filter(Boolean);
async function juegoCompleto(g){
 const [li,r,k]=await Promise.all([callado(pedir(url.linea(g))),callado(pedir(url.resumen(g)).then(r=>conBajas(g,r))),callado(kalshi(g))]); if(!li&&!r) throw new Error('ESPN');
 const q=cuotas(li), once=plantel(r,g).once, [falta,val]=await Promise.all([leerFaltan(g,r,once),leerValores(g)]), js=q&&!(g.dep==='fut'&&q.d==null)?candDe(g,q,k):null, i={rz:r?razonesDe(g,r,q&&q.linea||null,falta,val):[],dep:g.dep,ts:g.ts,once,eq:r?eqDe(g,r,falta):null};
 let fuera=r?plantel(r,g).news.map(x=>x.t):[]; if(r&&g.dep==='nba'){ const p=await Promise.all([g.h,g.a].map(e=>callado(pedir(url.plantilla(g,e.id))))), ros={}; [g.h,g.a].forEach((e,n)=>{ ros[e.id]=idsPlantilla(p[n]); }); fuera=bajasNba(r,g,val,ros); }
 return {g,q,k,js,i,d:js?decide(js,i.rz):null,falta,est:r?[estado(r,g.h.id),estado(r,g.a.id)]:null,fuera};
}
async function noticiasDe(g){ const n=await Promise.all([[g.h,false],[g.a,false],[g.h,true],[g.a,true]].map(([e,en])=>callado(pedir(url.noticias(g,e.id,en))).then(j=>[j,en]))); return n.some(x=>x[0])?noticias(n,[g.h.id,g.a.id],Date.now()):null; }
/* =============== la mejor de todas =============== */
/* valor con la comisión de Kalshi (si el precio es de la casa, sin comisión) */
const valorDe=j=>j.p*(j.kal?dec(j.c+'¢','cent',true):100/j.c);
/* l = [{g, j}] jugadas que ya pasaron la regla. Las tres respuestas: la más probable, la mejor pagada y la mejor de las dos = entre las de cuota decente (70¢ o menos) y mejor pagadas (a 1¢ o menos de la mejor), la más probable.
   aciertos = true (OVA Uno y su récord, desde el 19-dic-2026): la mejor es la más probable de las de 70¢ o menos, sin mirar quién paga más. Es justo lo que se midió
   (y lo que Osvaldo busca: aciertos): la más probable de cada día hasta 70¢ decía 65.0% y acertó 67.6% en 929 días; hasta 75¢, 69.5% → 71.3% en 1,040.
   Escoger por el precio de Kalshi no está medido: cuando Kalshi la vende más barata que el % de la casa, casi siempre es porque sabe algo (ver respuesta() en uno.js) */
function escoger(l,aciertos){
 if(!l.length) return null; const x=l.map(z=>Object.assign({v:valorDe(z.j)},z)), de=x.filter(z=>z.j.c<=70.5), b=de.length?de:x, v=Math.max(...b.map(z=>z.v)), P=(a,b)=>b.j.p-a.j.p||b.v-a.v;
 const F=x.slice().sort(P)[0], R=x.slice().sort((a,b)=>b.v-a.v||b.j.p-a.j.p)[0]; return {mejor:aciertos?b.slice().sort(P)[0]:b.filter(z=>z.v>=v-0.01).sort(P)[0],facil:F,precio:R,todas:x.sort((a,b)=>b.v-a.v||P(a,b))};
}
const entra=j=>j.p>=0.55&&j.c<=75&&j.c-100*j.p<=3.05&&j.a!=='-2.5';
const enFila=async(l,n,f)=>{ const c=l.slice(), o=[]; await Promise.all(Array.from({length:n},async()=>{ while(c.length){ const x=c.shift(); try{ o.push(await f(x)); }catch(e){} } })); return o; };
/* lee todos los juegos que empiezan en las próximas horas: primero solo precios, y de los que tienen algo que pase la regla, las razones. aviso(texto) va diciendo por dónde va */
/* LA HEMBRA DEL DÍA (pedida por Osvaldo el 17-dic-2026): el no favorito de 40 a 50% para ganar, en NBA, NHL, NFL o MLB, que Kalshi vende a su precio o más barato.
   Medido (docs/MEDICION-RAZONAMIENTO-US-2026-12.md): a esa altura el precio no exagera (NHL 44.7% → 44.8%, MLB 45.1 → 45.9, NFL 44.2 → 43.9, NBA 44.6 → 43.7).
   Por debajo de 40% sí exagera, y en fútbol el no favorito casi nunca llega a 40% (el empate): no entran. Se escoge la de más % (empate: la más barata). */
const esHembra=(g,j)=>g.dep!=='fut'&&(j.id==='L'||j.id==='V')&&j.kal&&j.p>=0.4&&j.p<0.5&&j.c<=100*j.p+1e-9;
const hembraDe=l=>l.slice().sort((x,y)=>y.j.p-x.j.p||valorDe(y.j)-valorDe(x.j))[0]||null;
/* lo mínimo de cada juego con cuota para la pantalla Hoy (19-dic-2026): el ganador (lado con más %, y el empate en fútbol) y la de valor (como en tresPicks).
   La más segura sale de la regla (decide) y solo la tienen los juegos que pasan: esa va en r.todas */
function valorDel(js){ const z=js.filter(j=>j.kal&&juega(j.p)&&j.c>0&&j.c<100).map(j=>({j,v:valorDe(j)})).filter(z=>z.v>=1.05&&z.v<=1.15).sort((a,b)=>b.v-a.v)[0]; return z?{n:z.j.n,p:z.j.p,c:z.j.c,v:Math.floor(z.v*100+1e-9)/100}:null; }
function resumenJuego(g,js){ const gan=js.filter(j=>j.id==='L'||j.id==='V').sort((a,b)=>b.p-a.p)[0], em=js.find(j=>j.id==='E'); return {g,gan:gan?{n:gan.n,p:gan.p,c:gan.c,lado:gan.id}:null,em:em?em.p:null,val:valorDel(js)}; }
/* op.caras (28-dic-2026, solo los robots: el teléfono no la pide): mira también los juegos donde lo único por encima de 55% cuesta 76 a 90¢ y devuelve en «caras» lo que decidió, para que el agente 2 las ataque y lleven su récord aparte. No cambia ninguna otra lista */
const puedeCara=j=>!!j.kal&&j.c>75&&j.c<=90&&j.c-100*j.p<=3.05&&j.a!=='-2.5';
async function mejorDeTodas(horas,aviso,op){
 const t=Date.now(), fin=t+horas*36e5, di=aviso||(()=>{}), dias=[...new Set([t,t+864e5,fin].map(T.diaJuego))], m={}; let leidas=0, lineas=0; di('Buscando los juegos…');
 await enFila(dias.flatMap(d=>LIGAS.map(l=>[l,d])),6,async([l,d])=>{ const j=await pedir(url.dia(l,d)); leidas++; T.leerJuegos(j,l).forEach(g=>{ if(g.st==='pre'&&!g.anulado&&g.ts>t&&g.ts<fin) m[g.key]=g; }); });
 if(!leidas) throw new Error('ESPN');   /* sin internet no se dice «no hay jugada» */
 const gs=Object.values(m); let n=0, con=0; const ser=[...new Set(gs.map(serie).filter(Boolean))]; await enFila(ser,4,s=>callado(kalshi(gs.find(g=>serie(g)===s))));
 const ventaja=[], hem=[], eqs=[], caras=[], conCaras=!!(op&&op.caras), mas={}, ve={}, jg={}, mira=async g=>{ const [li,k]=await Promise.all([callado(pedir(url.linea(g))),callado(kalshi(g))]); di('Leyendo precios: '+Math.min(++n,gs.length)+' de '+gs.length); if(li) lineas++; const q=cuotas(li); ve[g.key]='sin'; if(!q||(g.dep==='fut'&&q.d==null)) return null; const js=candDe(g,q,k); if(!js) return null; ve[g.key]='no'; con++; jg[g.key]=resumenJuego(g,js); if(g.dep!=='mlb'){ const m=masSale(js); if(m) mas[g.key]={g,j:m}; } js.forEach(j=>{ const v=valorDe(j); if(j.kal&&juega(j.p)&&v>=1.05&&v<=1.15) ventaja.push({g,j,v}); if(esHembra(g,j)) hem.push({g,j}); }); return js.some(entra)?{g,q,k}:conCaras&&js.some(puedeCara)?{g,q,k,sc:1}:null; };
 let pasan=(await enFila(gs,5,mira)).filter(Boolean); const mal=gs.filter(g=>g.kf);
 if(mal.length){   /* a esos les faltó algo de Kalshi: una vuelta más, borrando lo que dejaron a medias */
  await esperaK(5000); const fuera=l=>{ for(let i=l.length-1;i>=0;i--) if(mal.includes(l[i].g)) l.splice(i,1); }; fuera(ventaja); fuera(hem); fuera(pasan); mal.forEach(g=>{ if(jg[g.key]){ delete jg[g.key]; con--; } delete mas[g.key]; });
  pasan=pasan.concat((await enFila(mal,3,mira)).filter(Boolean));
 }
 const corta={}; gs.forEach(g=>{ if(g.kf) corta[g.key]=1; });
 let a=0; const l=(await enFila(pasan,3,async({g,q,k,sc})=>{ const r=await conBajas(g,await pedir(url.resumen(g))), z=await razonar(g,r,q,k); di('Buscando razones: '+(++a)+' de '+pasan.length); const d=z&&decide(z.js,z.i.rz); if(d&&d.va) ve[g.key]='si'; if(conCaras&&d&&!d.va) caras.push({g,d,once:z.i.once}); if(sc) return null; if(d&&(d.va||d.casi)) delete mas[g.key]; const eq=d&&equilibrada(d); if(eq) eqs.push({g,j:eq,once:z.i.once}); return d&&d.va?{g,j:d.va,once:z.i.once,eq:z.i.eq}:null; })).filter(Boolean);
 Object.keys(corta).forEach(k=>{ if(ve[k]!=='si') ve[k]='sin'; });   /* no se pudo leer entero: no es que ya no se sostenga */
 if(gs.length&&!lineas) throw new Error('ESPN'); return {juegos:gs.length,con,pasan:pasan.length,hora:Date.now(),r:escoger(l),ve,corta,jg,hembra:hembraDe(hem),hembras:hem.length,hems:hem,eqs,caras,mas:Object.values(mas),ventaja:ventaja.sort((x,y)=>y.v-x.v)};
}
const cuando=ts=>{ const d=new Date(ts), h=new Date(), k=d.toLocaleTimeString('es-US',{hour:'numeric',minute:'2-digit'}); return (d.toDateString()===h.toDateString()?'hoy ':d.toDateString()===new Date(h.getTime()+864e5).toDateString()?'mañana ':d.toLocaleDateString('es-US',{weekday:'long'})+' ')+k; };
const quienes=g=>esc(g.dep==='fut'?g.h.c+' – '+g.a.c:g.a.c+' – '+g.h.c);
function tarjetaMejor(x,horas){
 const r=x.r, pie=`<p class="rzN">Miré ${x.juegos} juegos de las próximas ${horas} horas: ${x.con} tienen cuota y ${r?r.todas.length:0} tienen una jugada que se sostiene.</p>`, vt=z=>(Math.floor(z.v*100+1e-9)/100).toFixed(2);
 const ve=x.ventaja.length?`<p><b>Con ventaja en el precio (1.05 o más):</b></p><ul>${x.ventaja.slice(0,4).map(z=>`<li>${z.j.n}, ${quienes(z.g)}: sale ${Math.round(100*z.j.p)}%, a ${Math.round(z.j.c)}¢, valor ${vt(z)}.${z.j.p<0.5?' Falla más de la mitad.':''}</li>`).join('')}</ul>`:'<p><b>Con ventaja en el precio:</b> ninguna ahora mismo.</p>';
 if(!r) return `<div class="rz nv"><h3>Ninguna, por ahora</h3><p>${x.con?'Ningún juego tiene una jugada de 55% o más, a buen precio y con razones. Dejarlo pasar también es buena decisión.':'Todavía no hay cuotas. Prueba más cerca de la hora.'}</p>${ve}${pie}</div>`;
 const m=r.mejor, j=m.j, espera=clave(j)?mas1(clave(j).t)+': confirma quién arranca.':m.g.dep==='fut'&&!m.once?'Falta la alineación: confírmala 1 hora antes.':(m.g.dep==='nba'||m.g.dep==='nhl')&&m.g.ts-Date.now()>54e5?'Puede salir una baja: confírmala 1 hora antes.':'', otra=(t,z)=>z.g.key===m.g.key&&z.j.n===j.n?'':`<p><b>${t}:</b> ${z.j.n}, ${quienes(z.g)}. Sale ${Math.round(100*z.j.p)}% y cuesta ${Math.round(z.j.c)}¢.</p>`;
 return `<div class="rz ${espera?'es':'si'}" data-mejor="${esc(m.g.key)}"><h3>La mejor: ${j.n}</h3><p>${quienes(m.g)}, ${cuando(m.g.ts)}</p>${espera?`<p>${espera}</p>`:''}<p>Sale <b>${Math.round(100*j.p)}%</b> y ${j.kal?'Kalshi la vende':'la casa la da'} a <b>${Math.round(j.c)}¢</b>. No pagues más de ${j.tope}¢. Valor ${vt(m)}${m.v<1?', precio normal sin ventaja':''}.</p>${kalshiTxt(m.g,j)}<p><b>Por qué:</b></p><ul>${j.f.slice(0,4).map(z=>'<li>'+esc(z.t.charAt(0).toUpperCase()+z.t.slice(1))+'.</li>').join('')}</ul>${j.k.length?`<p><b>En contra:</b></p><ul>${j.k.slice(0,3).map(z=>'<li>'+esc(z.t.charAt(0).toUpperCase()+z.t.slice(1))+'.</li>').join('')}</ul>`:''}<p><b>Se pierde si</b> ${j.pierde}.</p>${r.facil===r.precio?otra('La más fácil de acertar y la mejor pagada',r.facil):otra('La más fácil de acertar',r.facil)+otra('La mejor pagada',r.precio)}${ve}${r.todas.length>1?`<details><summary>Las ${r.todas.length} que se sostienen</summary><ul>${r.todas.slice(0,15).map(z=>`<li><b>${z.j.n}</b>, ${quienes(z.g)}, ${cuando(z.g.ts)}: ${Math.round(100*z.j.p)}% a ${Math.round(z.j.c)}¢.</li>`).join('')}</ul></details>`:''}${pie}</div>`;
}
const API={conBajas,vuelve,tresPicks,tresDe,leerJugada,datosJugada,jugadaDatos,resumenJuego,valorDel,enKalshi,tirosDe,eqDe,numerosDe,numerosHtml,enContraNu,dec,show,maxCent,juega,mat,add,goals,PL,TODAS,partido,prob,LIGAS,COPAS,DIAS,DEPN,url,cuotas,serie,pagosKalshi,medioKalshi,plantel,dosLados,noticias,ultimos,gente,faltan,faltaTxt,estado,razones,ausentes,decide,tope,LADO,candDos,candFut,tarjeta,buscarJuego,jugadaDe,cuotaDe,centroUS,candLineas,lamUS,equilibrada,masSale,esHembra,hembraDe,valorDe,escoger,entra,mejorDeTodas,tarjetaMejor,avisoDe,clave,bajasNba,idsPlantilla,juegoCompleto,noticiasDe,kalshi,pedir,callado,enFila,esc};
root.OVACalculadora=API; if(nodo) module.exports=API;
if(!root.document||!root.document.getElementById('slip')) return;

/* =============== pantalla =============== */
const $=i=>document.getElementById(i), KEY='valor_calc_v1', copy=o=>JSON.parse(JSON.stringify(o));
const DEMO={f:'us',nl:'Granada',nv:'Athletic',o1:'+425',ox:'+290',o2:'-164',ln:'2.5',oo:'-125',ou:'+100',al:0,av:0,pay:{V:'-145',Vdnb:'-350',E:'+260',L:'+400',o25:'-125',u25:'+100',bt:'-134',nbt:'+100',Vo25:'+162',Vu25:'+333',Vbt:'+260',Vcero:'+200'},see:'V',a:'-150',b:'+130',pa:'-135',pb:'',demo:1};
const EXTRA={info:null};
const EMPTY={f:'us',nl:'Local',nv:'Visita',o1:'',ox:'',o2:'',ln:'2.5',oo:'',ou:'',al:0,av:0,pay:{},see:'L',a:'',b:'',pa:'',pb:'',demo:0,info:null};
let S=Object.assign(copy(EXTRA),copy(DEMO));
const IDS=['nl','nv','o1','ox','o2','ln','oo','ou','a','b','pa','pb'];
let C=null,LIST=[];
const dF=(x,fee)=>dec(x,S.f,fee), sh=d=>show(d,S.f);
function calc(){ return partido([S.o1,S.ox,S.o2].map(x=>dF(x)),dF(S.oo),dF(S.ou),+S.ln,S.al,S.av); }
function vals(p,k){const d=dF(S.pay[k],true);return d?p*d:null}
/* sin redondear para arriba: 1.049 es 1.04, no 1.05 */
const v2=v=>(Math.floor(v*100+1e-9)/100).toFixed(2);
const tag=(v,p)=>v==null?'':!juega(p)?`<span class="v no">menos de 40%: no cuenta</span>`:v>1.15?`<span class="v no">${v2(v)} revísala</span>`:v>=1.05?`<span class="v ok">${v2(v)} hay valor</span>`:v>=1?`<span class="v no">${v2(v)} justa</span>`:`<span class="v no">${v2(v)} no</span>`;
function table(){const c=C;LIST=[];$('rows').innerHTML=PL(esc(S.nl),esc(S.nv)).map(([g,ps])=>`<tr class="g"><td colspan="5">${g}</td></tr>`+ps.map(x=>{const p=c&&!c.bad?prob(c,x):null;if(p!=null)LIST.push({k:x[0],n:x[1],p});
 return `<tr id="r-${x[0]}"><td>${x[1]}</td><td>${p==null?'—':pc(p,0)}</td><td>${p==null?'—':sh(1/p)}</td><td>${p==null?'—':sh(1.05/p)}</td><td><input id="p-${x[0]}" data-k="${x[0]}" aria-label="Te pagan por ${x[1]}" autocomplete="off" value="${esc(S.pay[x[0]]||'')}"><span data-v="${x[0]}"></span></td></tr>`}).join('')).join('');marks()}
function marks(){LIST.forEach(x=>{const v=vals(x.p,x.k);x.v=v;document.querySelector(`[data-v="${x.k}"]`).innerHTML=tag(v,x.p)+(juega(x.p)&&String(S.pay[x.k]||'').indexOf('¢')>=0&&v<1.05?`<span class="v no">hasta ${maxCent(x.p)}¢</span>`:'');$('r-'+x.k).classList.toggle('hit',juega(x.p)&&v>=1.05&&v<=1.15)});verdict()}
function precios(){ const i=S.info; if(i.mk) return candDos(i.mk,i.linea,x=>dF(x)); const k={}, h={L:dF(S.o1),V:dF(S.o2)}; LIST.forEach(x=>{ k[x.k]=dF(S.pay[x.k]); }); if(/^[123]\.5$/.test(S.ln)){ h['o'+S.ln.replace('.','')]=dF(S.oo); h['u'+S.ln.replace('.','')]=dF(S.ou); } return candFut(LIST,k,h,S.nl,S.nv); }
function razon(){ const i=S.info; return !i?'':i.carga?tarjeta(null):i.rz?tarjeta(i,precios()):''; }
function verdict(){const c=C,n=$('res');$('rz').innerHTML=!S.info||S.info.mk||(c&&!c.bad)?razon():'';if(S.info&&S.info.mk){n.innerHTML=dosHtml();$('best').innerHTML='';return}if(!c){n.innerHTML='<h3>Faltan cuotas</h3><p>Escribe las tres: local, empate y visita. Con Más y Menos sale más exacto.</p>';$('best').innerHTML='';return}
 if(c.bad){n.innerHTML=`<h3>Revisa las cuotas</h3><p>Los tres suman ${pc(c.bad,0)}. Lo normal es de 102% a 115%. Mira si el tipo de cuota es el correcto.</p>`;$('best').innerHTML='';return}
 const con=LIST.filter(x=>x.v!=null&&juega(x.p)).sort((a,b)=>b.v-a.v),w=con.filter(x=>x.v>=1.05&&x.v<=1.15).sort((a,b)=>(b.p>=.55)-(a.p>=.55)||b.v-a.v),raro=con.filter(x=>x.v>1.15),f=LIST.filter(x=>x.p>=.45&&x.p<=.62&&x.k[0]!=='h').sort((a,b)=>b.p-a.p).slice(0,4),P=k=>LIST.find(x=>x.k===k).p;
 n.innerHTML=`<h3>${w.length?'Ventaja en el precio: '+w[0].n:raro.length?'Revisa el precio de '+raro[0].n:con.length?'Ventaja en el precio: ninguna':'Pon abajo lo que te pagan'}</h3><p>${w.length?`Sale ${pc(w[0].p,0)} y te pagan ${esc(S.pay[w[0].k])}: valor ${v2(w[0].v)}. Acierta cerca de ${Math.round(10*w[0].p)} de cada 10${w[0].p<.55?', así que falla seguido aunque pague bien':''}.`:raro.length?`Da ${v2(raro[0].v)}, demasiado bueno. Casi siempre es un precio viejo o de otro mercado.`:con.length?`La más cercana es ${con[0].n}: valor ${v2(con[0].v)}. Hay ventaja desde 1.05.`:'Así se sabe cuál tiene valor.'}</p><div class="three">${[['1 · '+esc(S.nl),'L'],['X · Empate','E'],['2 · '+esc(S.nv),'V']].map(x=>`<div class="box"><div class="big">${pc(P(x[1]),0)}</div><span>${x[0]}</span></div>`).join('')}</div><p>Goles esperados: <b>${c.l.toFixed(2)}</b> y <b>${c.m.toFixed(2)}</b>, total <b>${(c.l+c.m).toFixed(2)}</b>.</p>${filters(w,raro)}`;
 $('best').innerHTML=f.length?`<h3 style="margin-top:14px">Las más factibles sin cuota ridícula</h3><div class="calc" style="margin:8px 0 6px">${f.map(x=>`<div><span>${x.n}</span><span><b>${pc(x.p,0)}</b> · juega si pagan ${sh(1.05/x.p)} o mejor</span></div>`).join('')}</div>`:''}
// filtros antes de jugar: 1 bien, 0 falta, -1 mal
const ICON={'1':'<circle cx="11" cy="11" r="10" fill="var(--ok)"/><path d="M6 11.5l3.4 3.4L16 8" fill="none" stroke="var(--bg)" stroke-width="2.4"/>','0':'<circle cx="11" cy="11" r="9" fill="none" stroke="var(--mut)" stroke-width="2"/><path d="M11 6v6M11 15v1.4" stroke="var(--mut)" stroke-width="2.4"/>','-1':'<circle cx="11" cy="11" r="10" fill="var(--red)"/><path d="M7 7l8 8M15 7l-8 8" stroke="var(--bg)" stroke-width="2.4"/>'};
const hoyTxt=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function filters(w,raro){const c=C,i=S.info&&!S.info.mano?S.info:null,o=[];
 o.push(c.s>=1.01&&c.s<=1.12?[1,`Las cuotas suman ${pc(c.s)}, normal`]:[-1,`Las cuotas suman ${pc(c.s)}: alguna está mal`]);
 if(!c.q)o.push([0,'Falta Más y Menos de goles']);
 if(i){ if(i.two){ const d=Math.max(...i.two.map((x,k)=>Math.abs(x-c.t[k]))); o.push(d<0.035?[1,'Kalshi dice casi lo mismo']:[-1,`Kalshi se aparta ${(100*d).toFixed(0)} puntos: busca por qué`]); } else o.push([0,i.kal?'Kalshi no tiene los tres precios':'Kalshi no vende este partido: pon tú lo que te pagan']);
  o.push([1,`Cuotas de ${esc(i.casa)} leídas a las ${esc(i.hora)}`]);
  o.push(i.once?[1,'Alineación confirmada, abajo']:[0,'Alineación sin confirmar: sale 1 hora antes']);
  const f=i.falta&&i.falta.filter(x=>x.l), n=f?f.reduce((s,x)=>s+x.l.length,0):0; o.push(i.carga?[0,'Buscando quién falta…']:!f||!f.length?[0,'No pude comparar alineaciones: mira las bajas']:n?[0,(n===1?'Falta 1 titular fijo':'Faltan '+n+' titulares fijos')+', abajo']:[f.length===2?1:0,f.length===2?'No falta ningún titular fijo':'Solo pude revisar a un equipo']);
  if(i.noti&&i.noti.some(x=>x.baja)) o.push([0,'Hay noticias de bajas o alineación: léelas abajo']); }
 else if(!S.demo)o.push([0,'Cuotas puestas a mano: revisa bajas y alineación']);
 o.push(w.length?[1,'Una jugada paga 1.05 o más']:raro.length?[0,'Un precio se ve raro: confírmalo']:!LIST.some(x=>x.v!=null)?[0,'Falta lo que te pagan: ponlo abajo']:[0,'Nada paga 1.05: precio normal, sin ventaja']);
 return `<ul class="chk">${o.map(x=>`<li><svg viewBox="0 0 22 22" role="img" aria-label="${x[0]===1?'Bien':x[0]?'Mal':'Falta'}">${ICON[x[0]]}</svg><span>${x[1]}</span></li>`).join('')}</ul>`}
/* quién falta, noticias y alineación, debajo del resultado */
const hace=t=>{ const h=Math.round((Date.now()-t)/36e5); return h<1?'hace minutos':h<24?'hace '+h+' h':'hace '+Math.round(h/24)+(Math.round(h/24)===1?' día':' días'); };
function news(){ const i=S.info, n=$('news'); n.hidden=!i; if(!i){ n.innerHTML=''; return; } let h='<h2>Quién falta y noticias</h2>'; if(i.carga) h+='<p>Buscando…</p>';
 (i.falta||[]).forEach((e,k)=>{ h+='<h3>'+esc(e.n)+'</h3>'+(e.l===null?'<p>ESPN no trae sus últimas alineaciones.</p>':e.l.length?'<ul>'+e.l.map((r,m)=>`<li><p>${esc(faltaTxt(r))}</p>${r.g>1&&!i.once?`<button type="button" data-n="${k}-${m}">${r.on?'Quitar el ajuste':'Bajarle 5% de goles'}</button>`:''}</li>`).join('')+'</ul>':'<p>No falta ningún titular fijo'+(i.once?' hoy.':' desde el último partido.')+'</p>'); });
 if(!i.once&&i.falta&&i.falta.some(e=>e.l&&e.l.some(r=>r.g>1))) h+='<p class="small mut">Baja los goles solo si la cuota no se ha movido todavía. Si ya se movió, la baja ya está contada.</p>';
 if(i.news.length) h+='<h3>'+(i.once?'Los que arrancan':'Los que no juegan')+'</h3><ul>'+i.news.map(x=>`<li><p>${esc(x.t)}</p></li>`).join('')+'</ul>';
 if(i.noti) h+='<h3>Noticias</h3>'+(i.noti.length?'<ul>'+i.noti.map(x=>`<li><p>${x.baja?'<b class="al">Bajas o alineación</b> ':''}${x.url?`<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.t)}</a>`:esc(x.t)}</p>${x.d?`<p class="small">${esc(x.d)}</p>`:''}<p class="small mut">ESPN${x.en?' en inglés':''}, ${hace(x.ts)}</p></li>`).join('')+'</ul>':'<p>ESPN no tiene noticias de estos dos equipos en los últimos 5 días.</p>');
 else if(!i.carga) h+='<p>No pude leer las noticias. Toca Actualizar.</p>'; n.innerHTML=h; }
/* NBA, NHL, NFL y MLB: todo el resultado va arriba, sin goles ni marcadores */
function dosHtml(){ const i=S.info; let best=null; const fs=i.mk.map(m=>{ if(!m.a[1]||!m.b[1]) return ''; const s=1/m.a[1]+1/m.b[1]; return `<h3 style="margin-top:14px">${esc(m.n)}</h3><div class="calc" style="margin-top:6px">`+[m.a,m.b].map(y=>{ const p=1/y[1]/s, v=y[2]?p*dF(y[2],true):null; if(v!=null&&juega(p)&&v<=1.15&&(!best||v>best.v)) best={v,p,n:m.n==='Ganador'?'Gana '+y[0]:y[0]};
   return `<div><span>${esc(y[0])} ${sh(y[1])}<br><span class="small mut">${(100/y[1]).toFixed(1)} ÷ ${s.toFixed(3)} = <b>${pc(p)}</b></span></span><span style="text-align:right;margin-left:auto">justa ${sh(1/p)}<br><span class="small">${v!=null?`Kalshi ${esc(y[2])} ${tag(v,p)}`:'pide '+sh(1.05/p)}${v!=null&&juega(p)&&v<1.05?` hasta ${maxCent(p)}¢`:''}</span></span></div>`; }).join('')+'</div>'; }).join('');
 return `<h3>${best&&best.v>=1.05?'Ventaja en el precio: '+esc(best.n):best?'Ventaja en el precio: ninguna':'Esto es lo que debes pedir'}</h3><p>${best?(best.v>=1.05?`Sale ${pc(best.p,0)}: acierta cerca de ${Math.round(10*best.p)} de cada 10${best.p<.55?', así que falla seguido aunque pague bien':''}. Valor ${v2(best.v)}.`:`La más cercana es ${esc(best.n)}: valor ${v2(best.v)}. Hay ventaja desde 1.05.`):'Kalshi no vende este juego ahora. Si tu casa paga lo que dice «pide» o mejor, hay valor.'}</p><p class="small mut">Cuotas de ${esc(i.casa)} leídas a las ${esc(i.hora)} Cada % es la cuota pasada a % y dividida entre lo que suman los dos lados.</p>${fs}<div class="row" style="margin-top:14px"><button type="button" data-mano>Poner un partido a mano</button></div>`; }
function steps(){const c=C,e='<div>Faltan cuotas</div>';if(!c||c.bad){['s1','s2','s3'].forEach(i=>$(i).innerHTML=e);$('s3t').textContent='';$('grid').innerHTML='';$('sum').textContent='';return}
 const nm=[S.nl,'Empate',S.nv].map(esc),os=[S.o1,S.ox,S.o2].map(esc),way=s=>{const n=parseFloat(s.replace('−','-'));return S.f==='us'?(n<0?`${-n} ÷ ${-n+100}`:`100 ÷ ${n+100}`):S.f==='dec'?`1 ÷ ${n}`:`${n} ÷ 100`};
 $('s1').innerHTML=nm.map((x,i)=>`<div><span>${x} ${os[i]}</span><span>${way(os[i])} = <b>${pc(c.r[i])}</b></span></div>`).join('')+(c.q?`<div><span>Más de ${S.ln} ${esc(S.oo)}</span><span>${way(S.oo)} = <b>${pc(c.q[0])}</b></span></div><div><span>Menos de ${S.ln} ${esc(S.ou)}</span><span>${way(S.ou)} = <b>${pc(c.q[1])}</b></span></div>`:'');
 $('s2').innerHTML=`<div><span>Suma de los tres</span><span><b>${pc(c.s)}</b>, la casa se queda ${pc(c.s-1)}</span></div>`+nm.map((x,i)=>`<div><span>${x}</span><span>${(100*c.r[i]).toFixed(1)} ÷ ${c.s.toFixed(3)} = <b>${pc(c.t[i])}</b></span></div>`).join('')+(c.q?`<div><span>Más de ${S.ln}</span><span>${(100*c.q[0]).toFixed(1)} ÷ ${(c.q[0]+c.q[1]).toFixed(3)} = <b>${pc(c.ov)}</b></span></div>`:'');
 const adj=S.al||S.av;$('s3').innerHTML=`<div><span>${nm[0]}</span><span><b>${c.g[0].toFixed(2)}</b> goles${S.al?` → ${c.l.toFixed(2)}`:''}</span></div><div><span>${nm[2]}</span><span><b>${c.g[1].toFixed(2)}</b> goles${S.av?` → ${c.m.toFixed(2)}`:''}</span></div><div><span>Total</span><span><b>${(c.l+c.m).toFixed(2)}</b> goles</span></div>`;
 $('s3t').textContent=(c.q?'':'Sin Más y Menos, el total es menos seguro. ')+(adj?'Ya tiene tu ajuste por noticias.':'');look()}
function look(){const c=C;if(!c||c.bad)return;const x=PL(S.nl,S.nv).flatMap(g=>g[1]).find(x=>x[0]===S.see)||PL(S.nl,S.nv)[0][1][0],M=x[3]===2?c.H:c.M,mx=Math.max(...M.flat());
 let h='<div class="h"></div>'+[0,1,2,3,4,5].map(j=>`<div class="h">${j}</div>`).join('');for(let i=0;i<5;i++){h+=`<div class="h">${i}</div>`;for(let j=0;j<6;j++){const p=M[i][j],on=x[2](i,j),a=Math.round(on?14+86*p/mx:30*p/mx);h+=`<div class="${on?'on':'off'}" style="background:color-mix(in srgb,var(--field) ${a}%,var(--bg));color:${a>48?'#fff':'var(--ink)'}">${(100*p).toFixed(1)}</div>`}}$('grid').innerHTML=h;
 const p=prob(c,x);$('sum').innerHTML=`Los cuadros marcados suman <b>${pc(x[3]===1?add(c.M,x[2]):p)}</b>.${x[3]===1?` Sin contar el empate: ${pc(p)}.`:''} Cuota justa: 1 ÷ ${p.toFixed(3)} = <b>${sh(1/p)}</b>.`;
 $('axis').textContent=`Filas: goles de ${S.nl}. Columnas: goles de ${S.nv}.${x[3]===2?' Solo el primer tiempo.':''} Los marcadores más grandes también cuentan en la suma.`}
function two(){const a=dF(S.a),b=dF(S.b);if(!a||!b){$('two').innerHTML='<div>Escribe los dos lados</div>';return}const s=1/a+1/b,f=(n,d,y)=>{const p=1/d/s,v=dF(y,true);return `<div><span>${n}: <b>${pc(p)}</b>, justa ${sh(1/p)}</span><span>${v?tag(p*v,p):'pide '+sh(1.05/p)}</span></div>`};$('two').innerHTML=f('Lado A',a,S.pa)+f('Lado B',b,S.pb)}
function small(){document.body.classList.toggle('dos',!!(S.info&&S.info.mk));$('al').textContent='Goles de '+S.nl;$('av').textContent='Goles de '+S.nv;$('lv').textContent=(S.al>0?'+':'')+S.al+'%';$('vv').textContent=(S.av>0?'+':'')+S.av+'%';['us','dec','cent'].forEach(f=>$('f-'+f).setAttribute('aria-pressed',S.f===f));
 $('src').textContent=S.demo?'Ejemplo: Granada – Athletic, Copa del Rey, 17 de diciembre de 2026. Cuotas de ese día; toca un partido de hoy para ver las de ahora.':''}
function all(){C=calc();small();steps();table();two();news()}
function fill(){IDS.forEach(i=>$(i).value=S[i]);const s=$('see');s.innerHTML=PL(esc(S.nl),esc(S.nv)).map(([g,p])=>`<optgroup label="${g}">${p.map(x=>`<option value="${x[0]}">${x[1]}</option>`).join('')}</optgroup>`).join('');s.value=S.see}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
IDS.forEach(i=>$(i).addEventListener('input',()=>{S[i]=$(i).value;if(!['a','b','pa','pb'].includes(i)){S.demo=0;if(S.info)S.info.mano=1;C=calc();small();steps();table();if(i==='nl'||i==='nv')fill()}else two();save()}));
$('rows').addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;S.pay[k]=e.target.value;marks();save()});
$('see').addEventListener('change',()=>{S.see=$('see').value;look();save()});
// al cambiar el tipo de cuota, lo escrito se convierte
['us','dec','cent'].forEach(f=>$('f-'+f).addEventListener('click',()=>{if(f===S.f)return;const cv=x=>{if(String(x).indexOf('¢')>=0)return x;const d=dF(x);return d?f==='cent'?String(Math.round(100/d)):show(d,f).replace('−','-'):''};['o1','ox','o2','oo','ou','a','b','pa','pb'].forEach(i=>S[i]=cv(S[i]));Object.keys(S.pay).forEach(k=>S.pay[k]=cv(S.pay[k]));S.f=f;fill();all();save()}));
[['l-','al',-5],['l+','al',5],['v-','av',-5],['v+','av',5]].forEach(([i,k,d])=>$(i).addEventListener('click',()=>{S[k]=Math.max(-40,Math.min(40,S[k]+d));all();save()}));
$('demo').addEventListener('click',()=>{S=Object.assign(copy(EXTRA),copy(DEMO));fill();all();save()});$('clear').addEventListener('click',()=>{const f=S.f;S=copy(EMPTY);S.f=f;fill();all();save();$('nl').select()});
$('news').addEventListener('click',e=>{const b=e.target.closest('[data-n]');if(!b)return;const [k,m]=b.dataset.n.split('-'),q=S.info.falta[k],x=q.l[m];x.on=!x.on;S[q.s]=Math.max(-40,Math.min(40,S[q.s]+(x.on?-5:5)));all();save()});
function start(d){try{const x=d&&d.f?d:JSON.parse(localStorage.getItem(KEY)||'null');if(x&&x.f&&x.pay)S=Object.assign(copy(EMPTY),x)}catch(e){}if(S.info)S.info.carga=false;if(S.info&&Date.now()-(S.info.t||0)>36e5*3)S=Object.assign(copy(EXTRA),copy(DEMO));fill();all()}

/* ---------- partidos de hoy ---------- */
let JS=[], dep='fut', cual='', turno=0, ult=null;
const hhmm=t=>new Date(t).toLocaleTimeString('es-US',{hour:'numeric',minute:'2-digit'}), dia=t=>{ const d=new Date(t), h=new Date(); return d.toDateString()===h.toDateString()?'':(d.toDateString()===new Date(h.getTime()+864e5).toDateString()?'mañana ':d.toLocaleDateString('es-US',{weekday:'short'})+' '); };
const par=g=>g.dep==='fut'?[g.h,g.a]:[g.a,g.h];
function lista(){ const ya=Date.now(), todos=JS.filter(g=>g.dep===dep&&g.st==='pre'&&!g.anulado&&g.ts>ya-9e5).sort((a,b)=>a.ts-b.ts), l=dep==='fut'&&cual?todos.filter(g=>g.slug===cual):todos;
 /* filtro por liga o copa: las que no tienen partido en estos días se ven, pero apagadas */
 const cu={}; todos.forEach(g=>{ cu[g.slug]=(cu[g.slug]||0)+1; }); const op=c=>LIGAS.filter(x=>x.dep==='fut'&&!!COPAS[x.slug]===c).sort((a,b)=>(cu[b.slug]?1:0)-(cu[a.slug]?1:0)).map(x=>`<option value="${x.slug}"${cu[x.slug]||x.slug===cual?'':' disabled'}>${esc(x.n)} ${cu[x.slug]?'('+cu[x.slug]+')':'· sin partidos'}</option>`).join('');
 $('cualL').hidden=dep!=='fut'; if(document.activeElement!==$('cual')){ $('cual').innerHTML=`<option value="">Todas las ligas y copas (${todos.length})</option><optgroup label="Copas">${op(true)}</optgroup><optgroup label="Ligas">${op(false)}</optgroup>`; $('cual').value=cual; }
 $('deps').innerHTML=Object.keys(DEPN).filter(d=>d==='fut'||JS.some(g=>g.dep===d&&g.st==='pre')).map(d=>`<button type="button" data-d="${d}" aria-pressed="${d===dep}">${DEPN[d]}</button>`).join('');
 $('juegos').innerHTML=l.slice(0,150).map(g=>`<button type="button" data-g="${esc(g.key)}"${ult&&ult.key===g.key?' aria-current="true"':''}><span>${dia(g.ts)}${hhmm(g.ts)}</span><b>${esc(par(g)[0].c)} – ${esc(par(g)[1].c)}</b><small>${esc(g.liga)}</small></button>`).join('')||`<p>${JS.length?'No hay partidos por empezar en los próximos '+DIAS+' días.':'Cargando partidos…'}</p>`; }
async function cargar(){ const t=Date.now(), ds=Array.from({length:DIAS},(_,i)=>T.diaJuego(t+i*864e5)), cola=ds.flatMap(d=>LIGAS.map(l=>[l,d])), v={}; let bien=0;
 const uno=async()=>{ while(cola.length){ const [l,d]=cola.shift(), j=await callado(pedir(url.dia(l,d))); if(!j) continue; bien++; T.leerJuegos(j,l).forEach(g=>{ v[g.key]=g; }); JS=Object.values(v); lista(); } };
 await Promise.all([1,2,3,4,5,6].map(uno)); if(!bien) $('juegos').innerHTML='<p>No pude leer los partidos. Revisa la conexión y toca Actualizar.</p>'; else lista(); }
async function abrir(g){ const yo=++turno, st=$('st'); ult=g; lista(); st.textContent='Leyendo las cuotas de '+par(g)[0].c+' – '+par(g)[1].c+'…';
 const [l,r,k]=await Promise.all([callado(pedir(url.linea(g))),callado(pedir(url.resumen(g))),callado(kalshi(g))]); if(yo!==turno) return;
 const q=cuotas(l); if(!q||(g.dep==='fut'&&q.d==null)){ st.textContent=l?'Todavía no hay cuotas de ese partido. Prueba más cerca de la hora.':'No pude leer las cuotas. Revisa la conexión y tócalo otra vez.'; return; }
 const d=Object.assign(copy(EMPTY),{f:S.f}), p=plantel(r,g), pon=x=>S.f==='cent'?(100/dec(x,'us')).toFixed(1)+'¢':show(dec(x,'us'),S.f).replace('−','-'), info={t:Date.now(),hora:hhmm(Date.now()),casa:q.casa||'DraftKings',once:p.once,news:p.news,kal:!!k,key:g.key,two:null,ts:g.ts,dep:g.dep,linea:q.linea||null};
 d.nl=g.h.c; d.nv=g.a.c;
 if(g.dep==='fut'){ d.o1=pon(q.h); d.ox=pon(q.d); d.o2=pon(q.a); if(q.linea&&q.linea%1===0.5&&q.linea>1&&q.linea<5){ d.ln=String(q.linea); d.oo=pon(q.mas); d.ou=pon(q.menos); } d.pay=k?pagosKalshi(k):{}; info.two=k?medioKalshi(k):null; d.see=dec(q.h,'us')<dec(q.a,'us')?'L':'V'; }
 else info.mk=dosLados(q,k,g);
 info.carga=true; d.info=info; S=d; fill(); all(); save(); st.textContent=par(g)[0].c+' – '+par(g)[1].c+', '+dia(g.ts)+hhmm(g.ts); $('slip').scrollIntoView({behavior:'smooth',block:'start'}); extra(g,r,info,yo); }
/* después de enseñar el resultado: noticias y, en fútbol, quién falta. No repinta la tabla para no quitarte lo que estés escribiendo */
async function extra(g,r,info,yo){
 const [n,f,val]=await Promise.all([Promise.all([[g.h,false],[g.a,false],[g.h,true],[g.a,true]].map(([e,en])=>callado(pedir(url.noticias(g,e.id,en))).then(j=>[j,en]))), leerFaltan(g,r,info.once), leerValores(g)]);
 if(yo!==turno||S.info!==info) return; info.carga=false; info.noti=n.some(x=>x[0])?noticias(n,[g.h.id,g.a.id],Date.now()):null; if(f) info.falta=f; info.rz=r?razonesDe(g,r,info.linea,f,val):null; verdict(); news(); save(); }
$('deps').addEventListener('click',e=>{ const b=e.target.closest('[data-d]'); if(b){ dep=b.dataset.d; lista(); } });
$('cual').addEventListener('change',()=>{ cual=$('cual').value; $('cual').blur(); lista(); $('juegos').scrollTop=0; });
$('juegos').addEventListener('click',e=>{ const b=e.target.closest('[data-g]'), g=b&&JS.find(x=>x.key===b.dataset.g); if(g) abrir(g); });
$('res').addEventListener('click',e=>{ if(e.target.closest('[data-mano]')) $('clear').click(); });
/* ⭐ la mejor de todas las de las próximas 24 horas */
let busca=false;
$('mejorB').addEventListener('click',async()=>{ if(busca) return; busca=true; const b=$('mejorB'), c=$('mejor'); b.disabled=true; c.hidden=false; c.innerHTML='<div class="rz"><h3>Mirando todos los juegos…</h3><p id="mejorT">Tarda como medio minuto.</p></div>';
 try{ c.innerHTML=tarjetaMejor(await mejorDeTodas(24,t=>{ const e=$('mejorT'); if(e) e.textContent=t; }),24); const z=c.querySelector('[data-mejor]'); if(z) z.insertAdjacentHTML('beforeend','<button type="button" data-ir>Abrir este juego</button>'); }
 catch(e){ c.innerHTML='<div class="rz"><h3>No pude leer los juegos</h3><p>Revisa la conexión y toca el botón otra vez.</p></div>'; } b.textContent='Buscar otra vez'; b.disabled=false; busca=false; });
$('mejor').addEventListener('click',e=>{ if(!e.target.closest('[data-ir]')) return; const k=$('mejor').querySelector('[data-mejor]').dataset.mejor, g=JS.find(x=>x.key===k); if(g){ dep=g.dep; cual=''; abrir(g); } });
$('upd').addEventListener('click',()=>{ cargar(); if(ult) abrir(ult); });
start(null); lista(); cargar();
})(typeof window!=='undefined'?window:globalThis);
