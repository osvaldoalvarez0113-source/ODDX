/* TIEMPO DE GANAR — app hermana de OVA, solo para lo que se está jugando AHORA (idea y nombre de Osvaldo, 16-dic-2026).
   Junta fútbol, NBA y MLB en una pantalla y usa los relojes ya medidos (reloj.js y relojus.js): con la línea de antes, el marcador y lo
   que falta dice cuánto le queda a cada jugada y su cuota justa. Mediciones: docs/MEDICION-EN-VIVO-2026-12.md y …-US-2026-12.md.
     · En vivo: cada juego con su reloj, lo que le queda a cada lado y la jugada más probable.
     · Mejores: las más probables ahora y los favoritos a los que les mejoró la cuota (van perdiendo o empatados).
     · Mis picks: lo que se anota con ＋, calificado solo al terminar, y si acierta lo que el reloj decía.
   Osvaldo juega en Kalshi: todo va en centavos (un «Sí» a 64¢ paga $1; el % del reloj es el precio justo) con el precio real de compra (kalshivivo.js).
   Fuentes: ESPN (marcador, línea de cierre y línea en vivo de DraftKings) y Kalshi por el Worker kalshi-ova. Solo lee. No cambia nada de OVA: guarda aparte (ova_tiempo_*). */
(function(root){
"use strict";
var R=root.OVAReloj; if(!R&&typeof require!=='undefined') R=require('./relojus.js');
var K=root.OVAKalshiVivo; if(!K&&typeof require!=='undefined') K=require('./kalshivivo.js');
var SITIO='https://site.api.espn.com/apis/site/v2/sports/', CORE='https://sports.core.api.espn.com/v2/sports/';
var LIGAS=[['nba','','NBA'],['mlb','','MLB'],['fut','eng.1','Premier League'],['fut','esp.1','LaLiga'],['fut','ita.1','Serie A'],['fut','ger.1','Bundesliga'],['fut','fra.1','Ligue 1'],
 ['fut','uefa.champions','Champions'],['fut','uefa.europa','Europa League'],['fut','uefa.europa.conf','Conference'],['fut','mex.1','Liga MX'],['fut','usa.1','MLS'],
 ['fut','esp.copa_del_rey','Copa del Rey'],['fut','eng.league_cup','Copa de la Liga (Inglaterra)'],['fut','eng.fa','FA Cup'],['fut','ita.coppa_italia','Coppa Italia'],['fut','ger.dfb_pokal','DFB-Pokal'],['fut','fra.coupe_de_france','Coupe de France']]
 .map(function(l){ return {dep:l[0],slug:l[1],n:l[2],k:l[0]+(l[1]?'/'+l[1]:'')}; });
var RUTA={nba:'basketball/nba',mlb:'baseball/mlb'}, RUTAC={nba:'basketball/leagues/nba',mlb:'baseball/leagues/mlb'};

/* =============== funciones puras (pruebas.js) =============== */
var esc=R.esc, pct=R.pct;
/* el precio justo en Kalshi es el mismo % en centavos */
function cen(p){ return Math.max(1,Math.min(99,Math.round(p*100)))+'¢'; }
function serie(g){ return g.dep==='fut'?K.SERIES[g.slug]:(g.dep==='nba'?'KXNBA':'KXMLB'); }
function paraKalshi(g){ return {us:g.dep!=='fut',h:g.h.n,a:g.a.n,sh:g.h.ab,sa:g.a.ab,ts:g.ts}; }
function num(v){ var n=parseInt(v,10); return isFinite(n)?n:0; }
/* el día de ESPN es el de Nueva York; hasta las 5 a. m. cuenta el anterior (juegos del oeste) */
function diaJuego(ms){ return new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(ms-18e6)).replace(/-/g,''); }
function urlDia(l,dia,ahora){ return SITIO+(l.dep==='fut'?'soccer/'+l.slug:RUTA[l.dep])+'/scoreboard?limit=200&dates='+dia+'&_='+ahora; }
function urlLinea(g,ahora){ return CORE+(g.dep==='fut'?'soccer/leagues/'+g.slug:RUTAC[g.dep])+'/events/'+g.id+'/competitions/'+g.id+'/odds?limit=25&_='+ahora; }
function equipo(c){ var t=c.team||{}, u=String(t.logo||''); return {id:String(t.id||''),n:t.displayName||'?',c:t.shortDisplayName||t.displayName||'?',ab:String(t.abbreviation||''),logo:/^https:\/\//.test(u)?u:'',sc:num(c.score)}; }
/* marcador a los 90 de una copa que siguió en prórroga o penales: ESPN no lo da, se cuentan los goles con minuto 90 o menos (90'+4' vale).
   Solo si todos los goles de la lista cuadran con el marcador final; si no, null y ese pick no se califica */
function a90(ds,h,a){
 var t={}, o={}; t[h.id]=t[a.id]=o[h.id]=o[a.id]=0;
 (ds||[]).forEach(function(d){ if(!d.scoringPlay||d.shootout) return; var q=String((d.team||{}).id), m=/^(\d+)/.exec(String((d.clock||{}).displayValue||'')); if(t[q]==null||!m) return; t[q]++; if(+m[1]<=90) o[q]++; });
 return t[h.id]===h.sc&&t[a.id]===a.sc?[o[h.id],o[a.id]]:null;
}
/* goles del 1er tiempo (los anotados hasta el 45 y su reposición), con el mismo chequeo que a90: si no cuadra con el final, null */
function a45(ds,h,a){
 var t={}, o={}; t[h.id]=t[a.id]=o[h.id]=o[a.id]=0;
 (ds||[]).forEach(function(d){ if(!d.scoringPlay||d.shootout) return; var q=String((d.team||{}).id), m=/^(\d+)/.exec(String((d.clock||{}).displayValue||'')); if(t[q]==null||!m) return; t[q]++; if(+m[1]<=45) o[q]++; });
 return t[h.id]===h.sc&&t[a.id]===a.sc?[o[h.id],o[a.id]]:null;
}
function leerJuegos(j,l){
 return ((j&&j.events)||[]).map(function(e){
  var c=(e.competitions||[])[0]||{}, x=c.competitors||[], h=x.filter(function(y){ return y.homeAway==='home'; })[0], a=x.filter(function(y){ return y.homeAway==='away'; })[0]; if(!h||!a) return null;
  var s=e.status||c.status||{}, ty=s.type||{}, q=c.situation||{}, det=String(ty.shortDetail||ty.detail||''), nom=String(ty.name||'');
  var g={id:String(e.id),key:l.k+'/'+e.id,dep:l.dep,slug:l.slug,liga:l.n,ts:Date.parse(e.date)||0,st:ty.state||'pre',nom:nom,h:equipo(h),a:equipo(a),per:num(s.period),clk:String(s.displayClock||''),
   anulado:/POSTPONED|CANCEL|SUSPEND|ABANDON|FORFEIT/.test(nom)};
  if(l.dep==='fut'){
   g.mi=R.minuto(s.displayClock,det); var roja=function(id){ return (c.details||[]).filter(function(d){ return d.redCard&&String((d.team||{}).id)===id; }).length; };
   g.rl=roja(g.h.id); g.rv=roja(g.a.id); g.extra=/AET|PEN|EXTRA|SHOOTOUT|OVERTIME/.test(nom)||g.per>2||!!(g.mi&&g.mi.m>90&&g.st==='in');
   if(g.extra&&g.st==='post') g.p90=a90(c.details,g.h,g.a);
   if(g.st==='post') g.p45=a45(c.details,g.h,g.a);
  } else if(l.dep==='mlb'){
   var m=/^(top|mid|bot|end)/i.exec(det), z=m?m[1].toLowerCase():'top'; g.inn=g.per||1; g.baja=z==='bot'||z==='mid'?1:0; g.outs=z==='top'||z==='bot'?num(q.outs):0; g.b=z==='top'||z==='bot'?(q.onFirst?1:0)+(q.onSecond?2:0)+(q.onThird?4:0):0;
   if(z==='end') g.inn++; if(g.outs>=3){ g.outs=0; g.b=0; if(g.baja){ g.baja=0; g.inn++; } else g.baja=1; }
   g.post=!!(e.season&&e.season.type===3); if(g.inn>9&&!g.outs&&!g.b&&!g.post) g.b=2;
  }
  return g;
 }).filter(Boolean);
}
/* {f: parte del juego que ya pasó, a: texto grande del reloj, b: texto chico} */
function reloj(g){
 if(g.dep==='fut'){ if(g.extra) return {f:1,a:'ET',b:'prórroga'}; var m=g.mi||{m:0,x:0}; return {f:Math.min(1,m.m/90),a:m.ht?'½':m.m+"'",b:m.ht?'descanso':(m.x?'+'+m.x:'')}; }
 if(g.dep==='nba'){ var t=R.segundos(g.per||1,g.clk)||0, d=/HALFTIME/.test(g.nom), sinMin=g.clk.indexOf(':')<0; return g.per>4?{f:1,a:'TE'+(g.per>5?g.per-4:''),b:g.clk}:{f:t/2880,a:d?'½':'C'+(g.per||1),b:d?'descanso':(sinMin&&parseFloat(g.clk)===0?'fin':g.clk)}; }
 return {f:Math.min(1,((g.inn-1)*6+g.baja*3+g.outs)/54),a:(g.baja?'▼':'▲')+g.inn,b:g.outs+(g.outs===1?' out':' outs')};
}
/* ¿se está acabando? Ahí el precio cambia en segundos y la app llega tarde (visto con Denver–Portland a 1:01: cuando el dato llegó, quedaban segundos).
   NBA: últimos 2 minutos del 4.º o de la prórroga; fútbol: del 85 en adelante; MLB: de la 9.ª en adelante */
function alFinal(g){ return g.st==='in'&&(g.dep==='nba'?g.per>=4&&2880-(R.segundos(g.per,g.clk)||0)<=120:(g.dep==='fut'?!!g.mi&&g.mi.m>=85:g.inn>=9)); }
var GOL={}, FZA={};
/* todo lo que se sabe de un juego con su línea: % de cada lado, antes y ahora, y la lista de jugadas [{t, k, p, antes, casa, lado, l, kal: precio en Kalshi}] */
function calcular(g,lin,kal){
 var P=lin&&lin.pre, v=(lin&&lin.vivo)||null; if(!P||P.L==null) return null;
 var vivo=g.st==='in', fin=alFinal(g), o={ops:[],fin:fin}, h=g.h.c, a=g.a.c, T=g.h.sc+g.a.sc, k, r, A;
 function ag(t,kind,p,antes,casa,lado,l){ if(p>0.03&&p<0.97) o.ops.push({t:t,k:kind,p:p,antes:antes,casa:vivo&&casa!=null?casa:null,lado:lado,l:l==null?null:l,kal:K.precio(kal,lado,l),fin:fin}); }
 if(g.dep==='fut'){
  k=[P.L,P.V,P.linea,P.over].join(); var go=GOL[k]||(GOL[k]=R.goles(P.L,P.V,P.linea,P.over)); if(!go) return null;
  A=R.antes(go.l,go.v); if(vivo&&(g.extra||!g.mi)) return null;
  r=vivo?R.calcular({l:go.l,v:go.v,gl:g.h.sc,gv:g.a.sc,mi:g.mi,rl:g.rl,rv:g.rv}):{L:A.L,E:A.E,V:A.V,mas:A.masde};
  o.L=r.L; o.E=r.E; o.V=r.V; o.aL=A.L; o.aE=A.E; o.aV=A.V; o.cL=v&&v.L; o.cV=v&&v.V;
  ag('Gana '+h,'gana',r.L,A.L,v&&v.L,'L'); ag('Gana '+a,'gana',r.V,A.V,v&&v.V,'V'); ag('Empate','gana',r.E,A.E,v&&v.E,'E');
  ag(h+' o empate','doble',r.L+r.E,A.L+A.E,v&&v.L+v.E,'LE'); ag(a+' o empate','doble',r.V+r.E,A.V+A.E,v&&v.V+v.E,'VE');
  [0,1,2,3].forEach(function(i){ var l=T+i+0.5, m=r.mas(l), am=A.masde(l), c=v&&v.linea===l?v.over:null; ag('Más de '+l+' goles','total',m,am,c,'M',l); ag('Menos de '+l+' goles','total',1-m,1-am,c==null?null:1-c,'N',l); });
 } else {
  if(!P.T) return null; var l=v&&v.T?v.T:P.T, uni=g.dep==='nba'?' puntos':' carreras', ks=Object.keys((kal&&kal.t)||{}).map(Number); if(l%1===0) l+=0.5;
  if(ks.length&&ks.indexOf(l)<0) l=ks.reduce(function(a,b){ return Math.abs(b-l)<Math.abs(a-l)?b:a; });   /* la línea que sí vende Kalshi */
  if(g.dep==='nba'){ A=R.nba({p:P.L,T:P.T,t:0,h:0,a:0}); r=vivo?R.nba({p:P.L,T:P.T,t:R.segundos(g.per||1,g.clk)||0,h:g.h.sc,a:g.a.sc}):A; }
  else { k=[P.L.toFixed(3),P.T,(P.over||0.5).toFixed(2)].join(); var F=FZA[k]||(FZA[k]=R.fuerzaMlb(P.L,P.T,P.over||0.5)), en=function(i,b,u,bs,x,y){ return R.mlb({mh:F.mh,ma:F.ma,inn:i,baja:b,outs:u,b:bs,h:x,a:y,post:g.post}); }; A=en(1,0,0,0,0,0); r=vivo?en(g.inn,g.baja,g.outs,g.b,g.h.sc,g.a.sc):A; }
  o.L=r.L; o.E=0; o.V=r.V; o.aL=P.L; o.aE=0; o.aV=1-P.L; o.cL=v&&v.L; o.cV=v&&v.L!=null?1-v.L:null; o.total=r.total;
  ag('Gana '+h,'gana',r.L,P.L,o.cL,'L'); ag('Gana '+a,'gana',r.V,1-P.L,o.cV,'V');
  var m2=r.mas(l), c2=v&&v.T===l?v.over:null; ag('Más de '+l+uni,'total',m2,A.mas(l),c2,'M',l); ag('Menos de '+l+uni,'total',1-m2,1-A.mas(l),c2==null?null:1-c2,'N',l);
 }
 o.ops.sort(function(x,y){ return y.p-x.p; });
 return o;
}
/* la jugada más probable que todavía paga algo: entre 55 y 90%. No propone nada al final del juego ni donde el mercado está lejos (Ojo) */
function mejor(c){ return c&&!c.fin?c.ops.filter(function(x){ return x.p>=0.55&&x.p<=0.90&&!lejos(x); })[0]||null:null; }
/* el favorito de antes (55%+) que ahora vale menos: le mejoró la cuota. null si sigue igual o ya casi no le queda */
function mejoro(g,c){
 if(!c||g.st!=='in') return null; var L=c.aL>=c.aV, antes=L?c.aL:c.aV, ya=L?c.L:c.V, d=L?g.h.sc-g.a.sc:g.a.sc-g.h.sc, casa=L?c.cL:c.cV;
 if(antes<0.55||ya>antes-0.05||ya<0.2||d>0) return null;
 return {eq:L?g.h:g.a,lado:L?'L':'V',antes:antes,p:ya,casa:casa==null?null:casa,d:d,noPierde:g.dep==='fut'?ya+c.E:null,op:c.ops.filter(function(x){ return x.k==='gana'&&x.lado===(L?'L':'V'); })[0]||null,np:c.ops.filter(function(x){ return x.lado===(L?'LE':'VE'); })[0]||null};
}
/* lo que pasó de verdad con favoritos así, solo donde se midió; si no hay caso parecido, nada */
function historia(g,m){
 if(!m) return ''; var d=-m.d;
 if(g.dep==='fut') return m.antes>=0.6&&d===1&&g.h.sc+g.a.sc===1?'De 39 favoritos de 60%+ que recibieron el primer gol, 46% remontó y 77% no perdió.':'';
 if(g.dep==='nba'){
  var t=R.segundos(g.per||1,g.clk)||0, f=t>=1260&&t<=1620?0:(t>=2040&&t<=2280?1:-1), i=d>=1&&d<=5?0:(d>=6&&d<=10?1:(d>=11&&d<=15?2:-1)); if(f<0||i<0||m.antes<0.6) return '';
  var tb=m.antes>=0.7?[[66,60,33],[61,38,22]][f]:(f===0?[53,40,22]:null); return tb?'Favoritos de '+(m.antes>=0.7?'70%+':'60-70%')+' abajo por '+['1-5','6-10','11-15'][i]+(f?' tras el 3.er cuarto':' al descanso')+': ganaron '+tb[i]+' de cada 100.':'';
 }
 var q={4:[45,37,24],6:[41,24,16],8:[30,15,10]}[g.baja||g.outs?0:g.inn]; return q&&m.antes>=0.6&&d>=1&&d<=3?'Favoritos de 60%+ perdiendo por '+d+' tras la '+(g.inn-1)+'.ª: ganaron '+q[d-1]+' de cada 100.':'';
}
/* lo que se paga de verdad: Kalshi si vende, si no la línea en vivo sin margen, si no el reloj */
function cuesta(c,lado){ var o=c.ops.filter(function(x){ return x.k==='gana'&&x.lado===lado; })[0]; if(!o) return null; return o.kal?o.kal.c:Math.round(100*(o.casa!=null?o.casa:o.p)); }
/* ¿el reloj y el mercado están lejos? 8 puntos o más */
function lejos(o){ var m=o.kal&&o.kal.m!=null?o.kal.m:o.casa; return m!=null&&Math.abs(o.p-m)>=0.08; }
/* el semáforo: el precio de Kalshi (con su comisión) contra el % del reloj, en una palabra. Es según el reloj: todavía no se ha medido si lo «Barato» acierta más.
   ojo = 8 puntos o más de diferencia con el mercado; barato = 3¢ o más por debajo ya con comisión; caro = 4¢ o más por encima; si Kalshi no vende, '' */
function semaforo(o){
 if(o.fin) return {k:'fin',t:'Final'};
 if(lejos(o)) return {k:'ojo',t:'Ojo'}; if(!o.kal) return null;
 var d=o.p*100-o.kal.c, q=o.kal.c/100; return d-7*q*(1-q)>=3?{k:'bto',t:'Barato'}:(d<=-4?{k:'car',t:'Caro'}:{k:'nor',t:'Normal'});
}
/* cómo se compra en Kalshi: «Gana o empata» es el No del rival y el Menos es el No del Más */
function comoNo(g,o){ return o.lado==='LE'?'No de '+g.a.c:(o.lado==='VE'?'No de '+g.h.c:(o.lado==='N'?'No de Más de '+o.l:'')); }
/* califica un pick con el juego terminado: 1 acertó, 0 falló, null todavía no termina, 'x' no cuenta (suspendido o sin marcador de los 90). El fútbol se cuenta a 90 minutos */
function calificar(p,g){
 if(!g||g.st!=='post') return null; if(g.anulado) return 'x';
 var h=g.h.sc, a=g.a.sc; if(g.dep==='fut'&&g.extra){ if(!g.p90) return 'x'; h=g.p90[0]; a=g.p90[1]; }
 var s={L:h>a,V:a>h,E:h===a,LE:h>=a,VE:a>=h,M:h+a>p.l,N:h+a<p.l}[p.lado]; return s==null?null:(s?1:0);
}
function resumen(l){ var f=l.filter(function(p){ return p.res===0||p.res===1; }), s=0, e=0; f.forEach(function(p){ s+=p.res; e+=p.p; }); return {n:f.length,si:s,esperado:e,abiertos:l.filter(function(p){ return p.res==null; }).length}; }

var API={LIGAS:LIGAS,diaJuego:diaJuego,urlDia:urlDia,urlLinea:urlLinea,leerJuegos:leerJuegos,reloj:reloj,calcular:calcular,mejor:mejor,mejoro:mejoro,historia:historia,cen:cen,serie:serie,paraKalshi:paraKalshi,cuesta:cuesta,lejos:lejos,alFinal:alFinal,semaforo:semaforo,comoNo:comoNo,calificar:calificar,resumen:resumen};
root.OVATiempo=API;
if(typeof module!=='undefined'&&module.exports) module.exports=API;
if(!root.document||!root.document.getElementById('tg')) return;

/* =============== pantalla =============== */
var doc=root.document, KP='ova_tiempo_picks_v1', KA='ova_tiempo_avisos_v2', KG='ova_tiempo_guia_v1', TICK=15000;
var S={v:'vivo',abre:null,js:{},lin:{},serie:{},kev:{},kt:{},kMal:false,barrido:0,upd:0,error:false,ocupado:false,picks:leer(KP,[]),avisos:leer(KA,{}),guia:!leer(KG,{}).vista};
function leer(k,d){ try{ var j=JSON.parse(root.localStorage.getItem(k)); return j&&typeof j==='object'&&Array.isArray(j)===Array.isArray(d)?j:d; }catch(e){ return d; } }
function guardar(k,v){ try{ root.localStorage.setItem(k,JSON.stringify(v)); return true; }catch(e){ return false; } }
function pedir(u){ var c=new AbortController(), t=setTimeout(function(){ c.abort(); },9000); return fetch(u,{signal:c.signal}).then(function(r){ clearTimeout(t); if(!r.ok) throw new Error(r.status); return r.json(); },function(e){ clearTimeout(t); throw e; }); }
function tandas(l,n,f){ var i=0; function uno(){ if(i>=l.length) return Promise.resolve(); var x=l[i++]; return Promise.resolve(f(x)).catch(function(){}).then(uno); } var p=[]; for(var k=0;k<Math.min(n,l.length);k++) p.push(uno()); return Promise.all(p); }
function lista(){ return Object.keys(S.js).map(function(k){ return S.js[k]; }); }
function vivos(){ return lista().filter(function(g){ return g.st==='in'; }).sort(function(a,b){ return a.ts-b.ts||(a.key<b.key?-1:1); }); }
function proximos(){ var t=Date.now(); return lista().filter(function(g){ return g.st==='pre'&&!g.anulado&&g.ts>t-54e5; }).sort(function(a,b){ return a.ts-b.ts||(a.key<b.key?-1:1); }); }
function kalshi(g){ var e=S.kev[serie(g)], j=e&&e.l&&K.juego(e.l,paraKalshi(g),serie(g)), t=S.kt[g.key]; return j?{g:j.g,total:j.total,t:t?t.t:null}:null; }
function calc(g){ var c=S.lin[g.key]; return c?calcular(g,c.lin,kalshi(g)):null; }

function bajarDias(ls,dia){
 var bien=0; return tandas(ls,6,function(l){ return pedir(urlDia(l,dia,Date.now())).then(function(j){ bien++; leerJuegos(j,l).forEach(function(g){ S.js[g.key]=g; }); }); }).then(function(){ return bien; });
}
function bajarLineas(gs){
 return tandas(gs.filter(function(g){ var c=S.lin[g.key], cada=g.st==='in'?(c&&c.lin&&!c.lin.pre?12e4:25e3):6e5; return !c||Date.now()-c.t>(c.mal?2e4:cada); }),6,function(g){
  return pedir(urlLinea(g,Date.now())).then(function(j){ var l=g.dep==='fut'?R.leerLineas(j):R.leer2(j), c=S.lin[g.key]; if(!l.pre&&c&&c.lin&&c.lin.pre) l.pre=c.lin.pre; S.lin[g.key]={t:Date.now(),lin:l}; },
   function(){ var c=S.lin[g.key]; S.lin[g.key]={t:Date.now(),mal:true,lin:c?c.lin:null}; });
 });
}
/* Kalshi: una llamada por liga trae todos los ganadores; los goles o puntos, una por juego en vivo (o el que está abierto) */
function bajarKalshi(vs,ps){
 var t=Date.now(), ss={}; ps.forEach(function(g){ var k=serie(g); if(k&&!ss[k]) ss[k]=12e4; }); vs.forEach(function(g){ var k=serie(g); if(k) ss[k]=3e4; });
 var l=Object.keys(ss).filter(function(k){ var e=S.kev[k]; return !e||t-e.t>ss[k]; }), mal=0;
 return tandas(l,4,function(k){ return pedir(K.PUENTE+'/events?series_ticker='+k+'GAME&status=open&with_nested_markets=true&limit=200').then(function(j){ S.kev[k]={t:Date.now(),l:(j&&j.events)||[],ok:Date.now()}; },function(){ mal++; var e=S.kev[k]; S.kev[k]={t:Date.now(),l:e&&Date.now()-e.ok<18e4?e.l:null,ok:e?e.ok:0}; }); })
 .then(function(){ if(l.length) S.kMal=mal===l.length; var ab=S.abre&&S.js[S.abre], gs=ab&&ab.st==='pre'?vs.concat([ab]):vs;
  return tandas(gs.filter(function(g){ var e=S.kt[g.key]; return !e||Date.now()-e.c>3e4; }),4,function(g){ var k=kalshi(g); if(!k) return; return pedir(K.PUENTE+'/markets?limit=100&event_ticker='+k.total).then(function(j){ S.kt[g.key]={c:Date.now(),ok:Date.now(),t:K.leerGoles(j&&j.markets)}; },function(){ var e=S.kt[g.key]; S.kt[g.key]={c:Date.now(),ok:e?e.ok:0,t:e&&Date.now()-e.ok<18e4?e.t:null}; }); }); });
}
function ciclo(){
 if(S.ocupado||doc.hidden) return; S.ocupado=true;
 var t=Date.now(), dia=diaJuego(t), todo=t-S.barrido>24e4||S.dia!==dia, ls=todo?LIGAS:LIGAS.filter(function(l){ return lista().some(function(g){ return g.key.indexOf(l.k+'/')===0&&(g.st==='in'||(g.st==='pre'&&g.ts-t<6e5)); }); });
 if(S.dia!==dia){ S.dia=dia; S.js={}; }
 (ls.length?bajarDias(ls,dia):Promise.resolve(1)).then(function(n){
  S.error=ls.length>0&&!n; if(n){ S.upd=Date.now(); if(todo) S.barrido=t; }
  if(todo&&n&&!vivos().length&&!proximos().length) return bajarDias(LIGAS,diaJuego(t+864e5));        /* no queda nada hoy: lo de mañana */
 }).then(function(){ pintar(); var v=vivos(), p=proximos().slice(0,24); return Promise.all([bajarLineas(v.concat(p)),bajarKalshi(v,p)]); }).then(function(){
  vivos().forEach(function(g){ var c=calc(g); if(!c) return; var s=S.serie[g.key]||(S.serie[g.key]=[]), f=reloj(g).f; if(!s.length||s[s.length-1][0]!==f||s[s.length-1][1]!==c.L) s.push([f,c.L]); if(s.length>400) s.shift(); });
  revisarAvisos(); return cerrarPicks();
 }).catch(function(){}).then(function(){ S.ocupado=false; pintar(); });
}
/* ---------- picks ---------- */
function anotar(g,lado,l){
 var c=calc(g), o=c&&c.ops.filter(function(x){ return x.lado===lado&&x.l===l; })[0]; if(!o) return;
 var id=g.key+'|'+lado+(l==null?'':l); if(S.picks.some(function(p){ return p.id===id&&p.res==null; })){ S.picks=S.picks.filter(function(p){ return !(p.id===id&&p.res==null); }); guardar(KP,S.picks); aviso('Quitado de Mis picks'); return pintar(); }
 var r=reloj(g); S.picks.unshift({id:id,key:g.key,dep:g.dep,slug:g.slug,gid:g.id,ts:g.ts,liga:g.liga,par:nombres(g),t:o.t,lado:lado,l:l,p:Math.round(o.p*1000)/1000,kal:o.kal?o.kal.c:null,
  cuando:g.st==='in'?(r.a+' '+r.b).trim()+' · '+tanteo(g):'antes',anot:Date.now(),res:null});
 S.picks=S.picks.slice(0,500); aviso(guardar(KP,S.picks)?'Anotado: '+o.t:'No se pudo guardar en este teléfono'); pintar();
}
function cerrarPicks(){
 var ab=S.picks.filter(function(p){ return p.res==null&&Date.now()-p.ts>54e5; }), falta={};
 function mirar(){ var n=0; ab.forEach(function(p){ if(p.res!=null) return; var g=S.js[p.key]||falta[p.key], r=calificar(p,g); if(r!=null){ p.res=r; p.fin=tanteo(g); n++; } }); if(n) guardar(KP,S.picks); }
 mirar(); var v={}; ab.forEach(function(p){ if(p.res==null&&!S.js[p.key]&&Date.now()-(p.busco||0)>6e5){ p.busco=Date.now(); v[p.dep+'/'+p.slug+'/'+diaJuego(p.ts)]=p; } });
 return tandas(Object.keys(v),4,function(k){ var p=v[k], l=LIGAS.filter(function(x){ return x.dep===p.dep&&x.slug===p.slug; })[0]; if(!l) return; return pedir(urlDia(l,diaJuego(p.ts),Date.now())).then(function(j){ leerJuegos(j,l).forEach(function(g){ falta[g.key]=g; }); }); }).then(mirar);
}
/* ---------- avisos de cuota (solo con la app abierta) ---------- */
function revisarAvisos(){
 Object.keys(S.avisos).forEach(function(k){ var w=S.avisos[k], g=S.js[k]; if(w.ts<Date.now()-864e5||(g&&g.st==='post')){ delete S.avisos[k]; guardar(KA,S.avisos); return; }
  if(!g||g.st!=='in'||w.ya) return; var c=calc(g); if(!c) return; var q=cuesta(c,w.lado); if(q==null||q>w.meta||q<3) return;
  w.ya=true; guardar(KA,S.avisos); var t='🎯 '+w.n+' bajó a '+q+'¢ ('+conMarcador(g)+')'; aviso(t,9000);
  try{ if(root.Notification&&Notification.permission==='granted') navigator.serviceWorker.ready.then(function(r){ return r.showNotification('Tiempo de Ganar',{body:t,icon:'tiempo-192.png',tag:k}); }).catch(function(){}); }catch(e){}
 });
}
var tAv=0; function aviso(t,ms){ var e=doc.getElementById('tgAviso'); e.textContent=t; e.className='on'; clearTimeout(tAv); tAv=setTimeout(function(){ e.className=''; },ms||2600); }

/* ---------- piezas ---------- */
/* quién va primero: en fútbol el local, en NBA y MLB la visita (como los pone Kalshi) */
function par(g){ return g.dep==='fut'?[g.h,g.a]:[g.a,g.h]; }
function nombres(g){ var q=par(g); return q[0].c+' – '+q[1].c; }
function tanteo(g){ var q=par(g); return q[0].sc+'–'+q[1].sc; }
function conMarcador(g){ var q=par(g); return q[0].c+' '+tanteo(g)+' '+q[1].c; }
function hora(ts){ var d=new Date(ts), h=new Date(), t=d.toLocaleTimeString('es-US',{hour:'numeric',minute:'2-digit'}); return (d.toDateString()===h.toDateString()?'':(d.toDateString()===new Date(h.getTime()+864e5).toDateString()?'mañana ':d.toLocaleDateString('es-US',{weekday:'short',day:'numeric'})+' '))+t; }
function aro(g,gr){ var r=reloj(g), C=2*Math.PI*25; return '<div class="aro'+(gr?' gr':'')+'"><svg viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="25" class="f"/><circle cx="29" cy="29" r="25" class="p" stroke-dasharray="'+(C*r.f).toFixed(1)+' '+C.toFixed(1)+'"/></svg><div><b>'+esc(r.a)+'</b>'+(r.b?'<i>'+esc(r.b)+'</i>':'')+'</div></div>'; }
function logo(e){ return e.logo?'<img src="'+esc(e.logo)+'" alt="" loading="lazy">':'<span class="sl"></span>'; }
function barra(g,c){ var f=g.dep==='fut', i=function(k,p){ return '<i class="'+k+'" style="flex:'+p.toFixed(3)+'"></i>'; }; return '<div class="bar" aria-hidden="true">'+i('l',f?c.L:c.V)+(c.E>0.005?i('e',c.E):'')+i('v',f?c.V:c.L)+'</div>'; }

function tarjeta(g){
 var c=calc(g), L=S.lin[g.key], m=mejoro(g,c), b=mejor(c), gana=c?(c.L>c.V?'h':'a'):'';
 function eq(e,k,p){ return '<div class="eq'+(gana===k?' on':'')+'">'+logo(e)+'<span>'+esc(e.c)+'</span><em>'+e.sc+'</em><u>'+(p==null?'':pct(p))+'</u></div>'; }
 return '<button type="button" class="cd" data-a="abre" data-k="'+esc(g.key)+'"><div class="lg"><span class="pt"></span>'+esc(g.liga)+'</div><div class="cu">'+aro(g)+'<div class="eqs">'+(g.dep==='fut'?eq(g.h,'h',c&&c.L)+eq(g.a,'a',c&&c.V):eq(g.a,'a',c&&c.V)+eq(g.h,'h',c&&c.L))+'</div></div>'+
  (c?barra(g,c)+(c.E>0.005?'<div class="em">Empate '+pct(c.E)+'</div>':''):'<div class="em">'+(g.extra?'Prórroga: los 90 minutos ya se acabaron.':(L&&L.lin&&!L.lin.pre?'ESPN no publicó la línea: sin ella no hay reloj.':'Buscando la línea…'))+'</div>')+
  (m?'<div class="mj">💵 <b>'+esc(m.eq.c)+'</b> valía '+cen(m.antes)+' y ahora <b>'+cen(m.p)+'</b>'+(m.op&&m.op.kal?' · en Kalshi a <b>'+m.op.kal.c+'¢</b>':'')+'</div>':(b?'<div class="mp">Más probable: <b>'+esc(b.t)+'</b> '+pct(b.p)+(b.kal?' <s>· Kalshi '+b.kal.c+'¢</s>':'')+'</div>':''))+'</button>';
}
function filaOp(g,o,par){
 var ya=S.picks.some(function(p){ return p.id===g.key+'|'+o.lado+(o.l==null?'':o.l)&&p.res==null; }), r=reloj(g), no=o.kal&&o.kal.no?comoNo(g,o):'';
 var z=semaforo(o), d=(z?'<em class="sm '+z.k+'">'+z.t+'</em> ':'')+(o.kal?'pagas <b>'+o.kal.c+'¢</b>, cobras $1':'sin precio en Kalshi · vale '+cen(o.p));
 return '<div class="op"><div class="x"'+(par?' data-a="abre" data-k="'+esc(g.key)+'" role="button" tabindex="0"':'')+'><b>'+esc(o.t)+'</b>'+(par?'<span>'+esc(conMarcador(g))+' · '+esc((r.a+' '+r.b).trim())+'</span>':'')+(no?'<span class="no">En Kalshi: '+esc(no)+'</span>':'')+'<span class="pr">'+d+'</span>'+
  '</div><div class="n"><b>'+pct(o.p)+'</b><span>acierta</span></div>'+
  '<button type="button" class="mas'+(ya?' ya':'')+'" data-a="anota" data-k="'+esc(g.key)+'" data-l="'+o.lado+'" data-n="'+(o.l==null?'':o.l)+'" aria-label="'+(ya?'Quitar de':'Anotar en')+' Mis picks">'+(ya?'✓':'＋')+'</button></div>';
}
function vacio(t,s){ return '<div class="va"><b>'+t+'</b>'+(s?'<span>'+s+'</span>':'')+'</div>'; }
function filaProx(g){ var c=calc(g); return '<button type="button" class="px" data-a="abre" data-k="'+esc(g.key)+'"><time>'+esc(hora(g.ts))+'</time><div><b>'+esc(nombres(g))+'</b><span>'+esc(g.liga)+(c?' · '+esc((c.aL>=c.aV?g.h:g.a).c)+' '+pct(Math.max(c.aL,c.aV))+(function(o){ return o?' · Kalshi '+o.kal.c+'¢':''; })(c.ops.filter(function(o){ return o.k==='gana'&&o.kal&&o.lado===(c.aL>=c.aV?'L':'V'); })[0]):'')+'</span></div><i>›</i></button>'; }
/* la guía: una jugada de ejemplo explicada; sale la primera vez y con el botón «?» */
function guia(){
 return '<section class="gu"><h2>Cómo se lee</h2><div class="ls"><div class="op"><div class="x"><b>Napoli o empate</b><span class="no">En Kalshi: No de Fiorentina</span><span class="pr"><em class="sm nor">Normal</em> pagas <b>60¢</b>, cobras $1</span></div><div class="n"><b>59%</b><span>acierta</span></div></div></div>'+
 '<ol><li><b>59% acierta</b>: de 100 juegos así, sale en unos 59. En 41 pierdes.</li><li><b>No de Fiorentina</b>: eso es lo que tocas en Kalshi. Si esa línea no sale, compras el Sí.</li><li><b>Pagas 60¢, cobras $1</b>: si falla, pierdes los 60¢.</li><li>La palabra te dice cómo está el precio:</li></ol>'+
 '<dl><dt><em class="sm bto">Barato</em></dt><dd>Cuesta menos de lo que calcula el reloj.</dd><dt><em class="sm nor">Normal</em></dt><dd>Cuesta lo que vale. Es lo que más verás.</dd><dt><em class="sm car">Caro</em></dt><dd>Espera a que baje o déjalo.</dd><dt><em class="sm ojo">Ojo</em></dt><dd>Muy lejos del mercado. Busca si hay una lesión antes de entrar.</dd><dt><em class="sm fin">Final</em></dt><dd>Se está acabando y la app llega tarde. No entres.</dd></dl>'+
 '<p class="nt">Barato no quiere decir seguro: mira siempre el % primero.</p><button type="button" class="ok" data-a="entendido">Entendido</button></section>';
}
function vistaVivo(){
 var v=vivos(), p=proximos(), s='';
 if(v.length) s+='<h2>Ahora <em>'+v.length+'</em></h2>'+v.map(tarjeta).join('');
 else s+=vacio(S.upd?'Ahora no hay nada en vivo':(S.error?'No pude cargar los juegos':'Buscando juegos…'),S.upd&&p.length?'Empieza '+esc(hora(p[0].ts))+': '+esc(nombres(p[0])):'');
 if(p.length) s+='<h2>Lo que viene</h2><p class="nt">Toca un juego y mira desde ahora cuándo convendría entrar si el favorito empieza perdiendo.</p>'+p.slice(0,40).map(filaProx).join('');
 return s;
}
function vistaMejores(){
 var v=vivos().map(function(g){ return {g:g,c:calc(g)}; }), top=v.map(function(x){ return {g:x.g,o:mejor(x.c)}; }).filter(function(x){ return x.o; }).sort(function(a,b){ return b.o.p-a.o.p; }),
  mj=v.map(function(x){ return {g:x.g,m:mejoro(x.g,x.c),c:x.c}; }).filter(function(x){ return x.m&&x.m.op&&!x.c.fin; }).sort(function(a,b){ return b.m.p-a.m.p; });
 var s='<h2>🏆 Más probables ahora</h2><p class="nt">Una por juego. El % es de cada 100 veces, cuántas acierta.</p>';
 s+=top.length?'<div class="ls">'+top.slice(0,12).map(function(x){ return filaOp(x.g,x.o,true); }).join('')+'</div>':vacio('Nada claro ahora',v.length?'Los juegos de ahora están por acabar, muy parejos, o el reloj y Kalshi no se ponen de acuerdo.':'Sale cuando hay juegos en vivo.');
 s+='<h2>💵 Favoritos que bajaron de precio</h2><p class="nt">Van perdiendo o empatados. Cuestan menos porque ganan menos veces: mira el % de ahora, no el de antes.</p>';
 s+=mj.length?mj.map(function(x){ var m=x.m, h=historia(x.g,m); return '<div class="ls mjr"><div class="cmb"><span>Antes <b>'+cen(m.antes)+'</b></span><i>→</i><span>Ahora vale <b>'+cen(m.p)+'</b></span></div>'+filaOp(x.g,m.op,true)+(m.noPierde?'<p>Gana o empata: <b>'+pct(m.noPierde)+'</b>'+(m.np&&m.np.kal?' · Kalshi, No de '+esc((m.lado==='L'?x.g.a:x.g.h).c)+' a <b>'+m.np.kal.c+'¢</b>':'')+'</p>':'')+(h?'<p>📊 '+esc(h)+'</p>':'')+'</div>'; }).join(''):vacio('Ningún favorito en apuros','Aquí sale cuando uno de 55% o más empieza perdiendo o se le complica.');
 return s+'<p class="nt">Aquí no salen las jugadas con <b>Ojo</b> (el reloj y Kalshi no coinciden) ni los juegos que se están acabando. Las ves entrando al juego.</p>'+pieK();
}
function pieK(){ return '<p class="nt">'+(S.kMal?'Kalshi no contesta ahora mismo: donde dice «vale» es lo que calcula el reloj.':'Kalshi se lee cada medio minuto y puede venir hasta un minuto atrás: confirma el precio antes de comprar. La comisión va aparte, hasta unos 2¢ por contrato.')+'</p>'; }
function vistaPicks(){
 var r=resumen(S.picks), s='<h2>Mis picks</h2>';
 if(!S.picks.length) return s+vacio('Todavía no has anotado ninguno','Toca ＋ al lado de una jugada. Se califica sola cuando termina el juego.');
 s+='<div class="rs"><div><b>'+(r.n?r.si+' de '+r.n:'—')+'</b><span>acertados</span></div><div><b>'+(r.n?r.esperado.toFixed(1):'—')+'</b><span>esperaba el reloj</span></div><div><b>'+r.abiertos+'</b><span>por terminar</span></div></div>';
 if(r.n&&r.n<30) s+='<p class="nt">Con menos de 30 todavía manda la suerte.</p>';
 return s+'<div class="ls">'+S.picks.slice(0,120).map(function(p,i){ var g=S.js[p.key], e=p.res===1?'✅':(p.res===0?'❌':(p.res==='x'?'➖':'⏳')); return '<div class="op"><div class="x"><b>'+e+' '+esc(p.t)+'</b><span>'+esc(p.par)+(p.fin?' · final '+esc(p.fin):(g&&g.st==='in'?' · va '+tanteo(g):''))+'</span><span>Anotado: '+esc(p.cuando)+(p.res==='x'?' · no cuenta: se suspendió o no hay marcador de los 90':'')+'</span></div><div class="n"><b>'+pct(p.p)+'</b><span>'+(p.kal?'a '+p.kal+'¢':'justo '+cen(p.p))+'</span></div><button type="button" class="mas" data-a="borra" data-i="'+i+'" aria-label="Borrar">×</button></div>'; }).join('')+'</div><p class="nt">Fútbol a 90 minutos. NBA y MLB con tiempo extra. Se guardan en este teléfono.</p>';
}
function linea(g,c){
 var s=S.serie[g.key]||[]; if(s.length<4) return ''; var p=s.map(function(x){ return (x[0]*300).toFixed(1)+','+(70-x[1]*70).toFixed(1); }).join(' ');
 return '<div class="sk"><svg viewBox="0 0 300 70" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="300" y1="35" y2="35"/><polyline points="'+p+'"/></svg><span>'+esc(g.h.c)+' arriba ↑ · desde que abriste la app</span></div>';
}
/* las tablas del reloj vienen de OVA con cuota americana: aquí sobra, el % ya es el precio */
function enCentavos(h){ return h.replace(/<th>Cuota justa<\/th>/g,'').replace(/<td class="m">[+−]\d+<\/td>/g,'').replace(/<td class="m"><\/td>/g,'').replace(/<div class="rjQ">[^<]*<\/div>/g,'').replace(/Debajo de cada %, la cuota justa\./g,'El % es el precio justo: 43% = 43¢.'); }
function vistaJuego(g){
 var c=calc(g), L=S.lin[g.key], lin=L&&L.lin, s='<button type="button" class="vl" data-a="cierra">‹ Volver</button>';
 function eq(e){ return '<div class="te">'+logo(e)+'<b>'+esc(e.c)+'</b></div>'; }
 s+='<div class="lg ct">'+(g.st==='in'?'<span class="pt"></span>':'')+esc(g.liga)+'</div><div class="hd">'+eq(par(g)[0])+'<div class="md">'+(g.st==='pre'?'<strong class="hr">'+esc(hora(g.ts))+'</strong>':'<strong>'+par(g)[0].sc+'<i>–</i>'+par(g)[1].sc+'</strong>')+(g.st==='in'?aro(g,true):(g.st==='post'?'<span>'+(g.anulado?'No se jugó':'Final')+'</span>':''))+'</div>'+eq(par(g)[1])+'</div>';
 if(g.st==='post') return s+vacio('El juego terminó','Si lo anotaste, ya está calificado en Mis picks.');
 var fl=c?c.aL>=c.aV:true, f=fl?g.h:g.a, w=S.avisos[g.key], pf=c?(fl?c.L:c.V):0, dec=c&&g.st==='in'&&Math.max(c.L,c.V)>=0.97;
 var av=c&&!dec&&(g.st==='pre'||pf>=0.1)?'<div class="bx"><h3>🎯 Avísame cuando '+esc(f.c)+' baje a</h3><div class="ch">'+[60,50,40,30,25,20].map(function(q){ return '<button type="button" class="'+(w&&w.meta===q?'on':'')+'" data-a="meta" data-k="'+esc(g.key)+'" data-q="'+q+'">'+q+'¢</button>'; }).join('')+'</div><p>'+(w&&w.ya?'Ya bajó a '+w.meta+'¢. ':'')+(g.st==='pre'?'Ahora: ':'Antes del juego valía ')+(g.st==='pre'?cuesta(c,fl?'L':'V')+'¢':cen(fl?c.aL:c.aV))+'. Avisa solo con la app abierta en pantalla.</p></div>':'';
 if(g.st==='pre'){
  var x={state:'pre',home:g.h.c,away:g.a.c,lin:lin,error:L&&L.mal}; s+=av+enCentavos(g.dep==='fut'?R.html(x):(g.dep==='nba'?R.htmlNba(x):R.htmlMlb(x)));
  return s;
 }
 if(!c) return s+vacio(g.extra?'Prórroga':'Sin reloj',g.extra?'Los 90 minutos ya se acabaron y estas jugadas ya se decidieron.':(lin&&!lin.pre?'ESPN no publicó la línea de este juego y sin ella no hay de dónde partir.':'Buscando la línea de antes…'));
 var m=mejoro(g,c), hi=historia(g,m);
 s+=barra(g,c)+'<div class="le"><span>'+pct(g.dep==='fut'?c.L:c.V)+'</span>'+(c.E>0.005?'<span>Empate '+pct(c.E)+'</span>':'')+'<span>'+pct(g.dep==='fut'?c.V:c.L)+'</span></div>'+linea(g,c);
 if(m) s+='<div class="mj">💵 <b>'+esc(m.eq.c)+'</b> valía '+cen(m.antes)+' y ahora <b>'+cen(m.p)+'</b>'+(m.op&&m.op.kal?' · en Kalshi a <b>'+m.op.kal.c+'¢</b>':'')+''+(hi?'<br>📊 '+esc(hi):'')+'</div>';
 if(dec&&!c.ops.length) return s+'<div class="dc">El ganador ya está casi decidido: <b>'+esc((c.L>c.V?g.h:g.a).c)+' '+pct(Math.max(c.L,c.V))+'</b>. No queda nada que escoger.</div>'+pieK();
 if(dec) s+='<div class="dc">El ganador ya está casi decidido: <b>'+esc((c.L>c.V?g.h:g.a).c)+' '+pct(Math.max(c.L,c.V))+'</b>. Lo que sigue abierto es esto:</div>';
 s+='<h2>Lo que queda</h2>'+(c.fin?'<p class="nt"><b>Final</b>: se está acabando. El precio cambia en segundos y la app llega tarde, así que no entres guiándote por estos números.</p>':c.ops.some(lejos)?'<p class="nt"><b>Ojo</b>: el reloj y Kalshi no se ponen de acuerdo. Si no sabes por qué, mejor no entrar.</p>':'')+'<div class="ls">'+c.ops.filter(function(o){ return o.k!=='total'||g.dep!=='fut'||o.p>=0.5; }).map(function(o){ return filaOp(g,o,false); }).join('')+'</div>'+av;
 return s+'<p class="nt">'+{fut:'A 90 minutos. Cuenta la línea de antes, el marcador, el minuto y las rojas. Los tiros y el «peligro» no: en 725 partidos no ayudaron.',nba:'Cuenta la línea de antes, el marcador y el tiempo. Las rachas no: en 3,705 juegos no siguieron. No ve lesiones ni faltas.',mlb:'Cuenta la línea de antes, el marcador, la entrada, los outs y los corredores, medido con 9,889 juegos. No ve quién está lanzando.'}[g.dep]+' ESPN llega unos segundos tarde.</p>'+pieK();
}
var ult='';
function pintar(){
 var g=S.abre&&S.js[S.abre], h=g?vistaJuego(g):(S.v==='mej'?vistaMejores():(S.v==='mis'?vistaPicks():vistaVivo())), n=vivos().length, e=doc.getElementById('tg');
 if(S.guia&&!g) h=guia()+h;
 if(S.error) h='<div class="er">Sin conexión con ESPN. Lo intento otra vez solo.</div>'+h;
 if(h!==ult){ var foco=doc.activeElement&&doc.activeElement.getAttribute&&e.contains(doc.activeElement)?doc.activeElement.outerHTML:''; e.innerHTML=h; ult=h; if(foco) Array.prototype.some.call(e.querySelectorAll('button,[tabindex]'),function(b){ if(b.outerHTML===foco){ b.focus({preventScroll:true}); return true; } return false; }); }
 Array.prototype.forEach.call(doc.querySelectorAll('#tgNav button'),function(b){ var on=b.getAttribute('data-v')===S.v; b.className=on?'on':''; b.setAttribute('aria-current',on?'page':'false'); });
 doc.getElementById('tgN').textContent=n||''; doc.getElementById('tgUpd').textContent=S.upd?new Date(S.upd).toLocaleTimeString('es-US',{hour:'numeric',minute:'2-digit',second:'2-digit'}):'';
}
var subir=0;
function tocar(ev){
 var b=ev.target.closest&&ev.target.closest('[data-a]'); if(!b) return; var a=b.getAttribute('data-a'), k=b.getAttribute('data-k'), g=k&&S.js[k];
 if(a==='abre'){ subir=root.scrollY; S.abre=k; pintar(); root.scrollTo(0,0); if(g) Promise.all([S.lin[k]?null:bajarLineas([g]),bajarKalshi(vivos(),[g])]).then(pintar,pintar); }
 else if(a==='cierra'){ S.abre=null; pintar(); root.scrollTo(0,subir); }
 else if(a==='vista'){ S.v=b.getAttribute('data-v'); S.abre=null; pintar(); root.scrollTo(0,0); }
 else if(a==='anota'&&g){ var l=b.getAttribute('data-n'); anotar(g,b.getAttribute('data-l'),l===''?null:parseFloat(l)); }
 else if(a==='guia'){ S.guia=!S.guia; S.abre=null; pintar(); root.scrollTo(0,0); }
 else if(a==='entendido'){ S.guia=false; guardar(KG,{vista:1}); pintar(); root.scrollTo(0,0); }
 else if(a==='borra'){ S.picks.splice(+b.getAttribute('data-i'),1); guardar(KP,S.picks); pintar(); }
 else if(a==='meta'&&g){ var q=+b.getAttribute('data-q'), c=calc(g); if(!c) return; if(S.avisos[k]&&S.avisos[k].meta===q) delete S.avisos[k]; else { var fl=c.aL>=c.aV; S.avisos[k]={meta:q,lado:fl?'L':'V',n:(fl?g.h:g.a).c,ts:g.ts};
   try{ if(root.Notification&&Notification.permission==='default') Notification.requestPermission(); }catch(e){} aviso('Te aviso cuando baje a '+q+'¢'); } guardar(KA,S.avisos); revisarAvisos(); pintar(); }
}
doc.addEventListener('click',tocar);
doc.addEventListener('keydown',function(e){ if((e.key==='Enter'||e.key===' ')&&e.target.getAttribute&&e.target.getAttribute('role')==='button'){ e.preventDefault(); tocar(e); } });
doc.addEventListener('visibilitychange',function(){ if(!doc.hidden) ciclo(); });
pintar(); ciclo(); setInterval(ciclo,TICK);
})(typeof window!=='undefined'?window:globalThis);
