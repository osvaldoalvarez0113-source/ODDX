/* OVA · Pestaña Al gane (window.OVAGanadores) — MLB, fútbol, NBA, NHL y NFL
   Reemplaza el ranking viejo: ese se sigue pintando oculto porque registra los juegos en Auto y publica el resumen del hub.
   Ordena los juegos por qué tan probable es que gane el favorito, con el % del mercado: es lo que mejor separa ganadores
   (medido en docs/MEDICION-PICKS-GANADORES-2026-11.md). Lee el registro automático (ova_auto_v1), que ya guarda cada juego
   antes de empezar con el modelo solo y el precio del mercado. No calcula apuestas ni toca ningún pick. */
(function(root){
"use strict";
var KEY='ova_auto_v1', MARGEN=0.03;
var REG={mlb:'ventaja_picks_v1',fut:'ova_futbol_registro_v1',nba:'ova_nba_registro_v1',nhl:'ova_nhl_registro_v1',nfl:'ova_nfl_registro_v1'};
/* separación modelo-mercado que solo pasa en 1 de cada 10 juegos, medida por deporte */
var ALERTA={mlb:11,fut:12,nba:16,nhl:9,nfl:15};
var NOMBRE={mlb:'MLB',fut:'Fútbol',nba:'NBA',nhl:'NHL',nfl:'NFL'};
/* Props de juego más usadas: cuántas veces pasó de verdad (docs/PROPS-2026-10.md, ~44,300 juegos con línea de cierre). Ninguna le gana a la línea. */
var PROPS={
 mlb:[['Ambos equipos anotan en el juego',.869],['El favorito va ganando tras 5 innings (sin empates)',.581],['Nadie anota en el 1er inning (NRFI)',.506],['Sí hay carrera en el 1er inning (YRFI)',.494],['El local anota en el 1er inning',.312],['La visita anota en el 1er inning',.267],['Empate tras 5 innings',.155]],
 fut:[['Gol en el 1er tiempo',.717],['Ambos anotan: sí',.545],['Ambos anotan: no',.455],['El favorito gana el 1er tiempo',.406],['Empate al descanso',.400],['Más de 1.5 goles en el 1er tiempo',.356]],
 nba:[['El favorito gana la 1a mitad (sin empates)',.626],['El favorito gana el 1er cuarto (sin empates)',.592],['El local gana la 1a mitad',.523],['El local gana el 1er cuarto',.506]],
 nhl:[['Ambos anotan (60 min)',.901],['Hay gol en el 1er periodo',.832],['El favorito gana el 1er periodo (sin empates)',.579],['Más de 1.5 goles en el 1er periodo',.539],['El favorito gana en los 60 minutos',.488],['Empate a los 60 minutos',.223]],
 nfl:[['Hay puntos en el 1er cuarto',.912],['Ambos anotan en la 1a mitad',.875],['El favorito gana la 1a mitad (sin empates)',.629],['Empate al medio tiempo',.072]]};

/* Hándicap de NHL (puck line ±1.5) por tramo del favorito: [desde %, hasta %, juegos, rival +1.5 pegó, rinde, favorito −1.5 pegó, rinde].
   Medido el 9-nov-2026 con datos-nhl.json: 5,258 juegos 2021-2026 con precio real de ESPN BET (docs/MEDICION-HANDICAP-2026-11.md).
   El +1.5 pega mucho más que el moneyline, pero ninguno de los dos lados le gana al precio. Solo informativo. */
var HCP={nhl:[[50,55,1405,.671,-6.5,.329,-2.4],[55,60,1680,.656,-2.4,.344,-8.4],[60,65,1056,.602,-2.6,.398,-5.7],[65,70,659,.557,-1.7,.443,-7.1],[70,100,458,.485,-2.6,.515,-6.4]]};
function hcpDe(app,p){ var t=HCP[app]; if(!t) return null; var v=p*100; for(var i=0;i<t.length;i++){ var f=t[i]; if(v>=f[0]&&(v<f[1]||i===t.length-1)) return {desde:f[0],hasta:f[1],n:f[2],dog:f[3],rDog:f[4],fav:f[5],rFav:f[6]}; } return null; }
/* «Solo los fuertes»: desde qué % del mercado se muestra, por deporte. Es donde el ⭐ de cada día pegó 71-84% en la medición. */
var FUERTE={mlb:.65,fut:.65,nba:.75,nhl:.65,nfl:.75};
function esFuerte(x,app){ return !!(x&&x.conMercado&&!x.alerta&&x.p>=(FUERTE[app]||.7)); }
/* Semáforo: ¿la app está pegando lo normal? Últimos N días de juegos ya resueltos, favorito del mercado (k) y pick del modelo (m).
   Compara lo que ganó contra lo que se esperaba por sus %; z = (ganó − esperado) / √Σp(1−p). */
function semaforo(items,app,ahora,dias){
 var desde=ahora-(dias||30)*864e5, mk={n:0,w:0,e:0,v:0}, md={n:0,w:0,e:0,v:0};
 (items||[]).forEach(function(r){
  if(!r||r.app!==app||!r.res||r.res==='X'||!(r.ts>=desde)||!(r.ts<ahora)) return;
  var k=r.k1||r.k0||null, m=r.m1||r.m0||null;
  if((app==='nba'||app==='nhl'||app==='nfl')&&!r.cr) m=null;
  [[k,mk],[m,md]].forEach(function(z){ var q=z[0], o=z[1]; if(!q) return; var f=favDe(q), p=q[f]; if(!(p>0&&p<1)) return; o.n++; o.e+=p; o.v+=p*(1-p); if(r.res===f) o.w++; });
 });
 function cerrar(o){ o.z=o.v>0?(o.w-o.e)/Math.sqrt(o.v):0; o.color=o.n<15?'gris':(o.z<=-2?'rojo':(o.z<=-1?'ambar':'verde')); return o; }
 return {mercado:cerrar(mk),modelo:cerrar(md),dias:dias||30};
}
/* Resumen para arriba de «Mis picks»: lo que la app guardó sola antes de cada juego (ova_auto_v1). El pick es el favorito
   del mercado; si no había precio, el de tu modelo (igual que el orden de Al gane). Mismo formato que la app de tenis. */
function resumenApp(items,app){
 var T=[[.5,.6],[.6,.7],[.7,.8],[.8,1.01]].map(function(t){ return {a:t[0],b:t[1],n:0,w:0,e:0}; }), o={n:0,w:0,pend:0,tramos:T};
 (items||[]).forEach(function(r){
  if(!r||r.app!==app) return;
  var k=r.k1||r.k0||null, m=r.m1||r.m0||null; if((app==='nba'||app==='nhl'||app==='nfl')&&!r.cr) m=null;
  var q=k||m; if(!q) return;
  if(!r.res){ o.pend++; return; } if(r.res==='X') return;
  var f=favDe(q), pp=q[f]; if(!(pp>0&&pp<1)) return;
  var g=r.res===f?1:0; o.n++; o.w+=g;
  for(var i=0;i<T.length;i++){ if(pp>=T[i].a&&pp<T[i].b){ T[i].n++; T[i].w+=g; T[i].e+=pp; break; } }
 });
 return o;
}
function favDe(p){ return p.L>=p.A?'L':'A'; }
/* cuántas victorias hacen falta para pagar una derrota a precio justo */
function borra(p){ return p/(1-p); }
function americana(p){ if(!(p>0&&p<1)) return ''; return p>=0.5?'−'+Math.round(p/(1-p)*100):'+'+Math.round((1-p)/p*100); }
function diaDe(ts){ var d=new Date(ts); return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
function tramo(p){ return p>=0.7?'alto':(p>=0.6?'medio':'bajo'); }

/* los juegos por empezar de una app → filas ordenadas por día y, dentro del día, de más a menos probable */
function lista(items,app,ahora,aciertos){
 var out=[];
 (items||[]).forEach(function(r){
  if(!r||r.app!==app||r.res||!(r.ts>ahora)) return;
  var k=r.k1||r.k0||null, m=r.m1||r.m0||null;
  if((app==='nba'||app==='nhl'||app==='nfl')&&!r.cr) m=null;   /* registro viejo: era casi todo mercado, no el modelo */
  var base=k||m; if(!base) return;
  var f=favDe(base), p=base[f], local=f==='L', dif=(k&&m)?(m[f]-k[f])*100:null;
  var o={id:r.id,ts:r.ts,dia:r.fecha||diaDe(r.ts),fav:local?r.local:r.visita,rival:local?r.visita:r.local,local:local,p:p,conMercado:!!k,fuente:r.ksrc||'',
   empate:base.D!=null?base.D:null,modelo:m?m[f]:null,dif:dif,alerta:dif!==null&&Math.abs(dif)>=(ALERTA[app]||12),borra:borra(p),justa:americana(p),centavos:Math.round(p*100),tramo:tramo(p),liga:r.liga||''};
  var ac=aciertos?aciertos.fila(app,p,local,!!k):null;
  if(ac) o.hist={w:ac.w,n:ac.n,pct:ac.pct};
  out.push(o);
 });
 out.sort(function(a,b){ if(a.dia!==b.dia) return a.dia<b.dia?-1:1; if(a.conMercado!==b.conMercado) return a.conMercado?-1:1; return b.p-a.p; });
 /* ⭐ = el más probable del día con mercado, solo si pasa de 50%. Si el mejor no llega (pasa en fútbol, con el empate), sale sin ⭐ y con aviso (flojo). */
 var visto={}; out.forEach(function(o){ if(o.conMercado&&!visto[o.dia]){ visto[o.dia]=1; if(o.p>=0.5) o.top=true; else o.flojo=true; } });
 return out;
}
/* cómo le fue a la lista: el más seguro de cada día, 1 unidad con el margen de una casa */
function marcadorLista(items,app,mes){
 var porDia={};
 (items||[]).forEach(function(r){
  if(!r||r.app!==app||!r.res||r.res==='X') return;
  var k=r.k1||r.k0; if(!k||!r.fecha||r.fecha.slice(0,7)!==mes) return;
  var f=favDe(k); if(!porDia[r.fecha]||k[f]>porDia[r.fecha].p) porDia[r.fecha]={p:k[f],gana:r.res===f};
 });
 var o={g:0,p:0,u:0};
 Object.keys(porDia).forEach(function(d){ var x=porDia[d]; if(x.p<0.5) return; /* ese día no hubo ⭐ */
  var dec=(1/x.p)/(1+MARGEN); if(x.gana){ o.g++; o.u+=dec-1; } else { o.p++; o.u-=1; } });
 return o;
}
function ganancia(p,app){
 var c=parseFloat(String(app==='mlb'?p.am:p.cuota).replace(/[−–—]/g,'-').replace(/[^0-9.+-]/g,'')); if(!isFinite(c)||c===0) return null;
 if(app==='mlb'&&p.plat==='kalshi') return c>0&&c<100?(100-c)/c:null;
 if(Math.abs(c)>=100) return c>0?c/100:100/-c;
 return c>1?c-1:null;
}
/* tus picks guardados en esta app, este mes */
function marcadorMio(picks,app,mes){
 var o={g:0,p:0,u:0,sinCuota:0};
 (picks||[]).forEach(function(x){
  if(!x) return;
  var fecha=x.f||x.fecha||(x.ts?diaDe(x.ts):''); if(String(fecha).slice(0,7)!==mes) return;
  var res=app==='mlb'?x.res:(x.estado==='ganado'?'G':(x.estado==='perdido'?'P':null));
  if(res==='G'){ o.g++; var u=ganancia(x,app); if(u===null) o.sinCuota++; else o.u+=u; }
  else if(res==='P'){ o.p++; o.u-=1; }
 });
 return o;
}
function esperados(filas){ var s=0; filas.forEach(function(x){ s+=x.p; }); return s; }
/* 🎲 SIMULADOR DE SUERTE (25-nov-2026, idea de Osvaldo). Con el % de cada pick se cuentan TODAS las formas en que pudieron salir
   (Poisson-binomial exacto: es lo mismo que simular millones de temporadas, sin azar). Dice el rango normal (8 de cada 10 veces),
   qué tan raro es lo que pasó y qué esperar en los próximos 100 picks iguales. */
function distAciertos(ps){
 var d=[1];
 for(var i=0;i<ps.length;i++){ var p=ps[i], n=[]; for(var j=0;j<=d.length;j++) n.push(0); for(var k=0;k<d.length;k++){ n[k]+=d[k]*(1-p); n[k+1]+=d[k]*p; } d=n; }
 return d;
}
function cuantil(d,q){ var s=0; for(var k=0;k<d.length;k++){ s+=d[k]; if(s>=q-1e-12) return k; } return d.length-1; }
function suerte(L){
 L=(L||[]).filter(function(x){ return x&&x.p>0&&x.p<1; }); if(!L.length) return null;
 var ps=L.map(function(x){ return x.p; }), w=L.filter(function(x){ return x.g; }).length, d=distAciertos(ps), e=0, menos=0, mas=0, k;
 ps.forEach(function(p){ e+=p; }); for(k=0;k<=w;k++) menos+=d[k]; for(k=w;k<d.length;k++) mas+=d[k];
 var cien=[]; for(k=0;k<100;k++) cien.push(ps[k%ps.length]); var d2=distAciertos(cien), e2=0; cien.forEach(function(p){ e2+=p; });
 return {n:L.length,w:w,e:e,lo:cuantil(d,.1),hi:cuantil(d,.9),menos:menos,mas:mas,veredicto:menos<=0.05?'peor':(mas<=0.05?'mejor':(w<cuantil(d,.1)?'bajo':(w>cuantil(d,.9)?'alto':'normal'))),prox:{lo:cuantil(d2,.1),hi:cuantil(d2,.9),e:e2}};
}
/* tus picks resueltos con cuota → % que pedía la cuota (con el margen de la casa adentro: es un poco más exigente) */
function suerteMia(picks,app){
 var L=[];
 (picks||[]).forEach(function(x){
  if(!x) return; var res=app==='mlb'?x.res:(x.estado==='ganado'?'G':(x.estado==='perdido'?'P':null)); if(res!=='G'&&res!=='P') return;
  var u=ganancia(x,app); if(u===null||!(u>0)) return; L.push({p:1/(1+u),g:res==='G'});
 });
 return {sinCuota:0,r:suerte(L),n:L.length};
}
/* el favorito del mercado de cada juego que Auto guardó y ya se jugó (toda la historia de esta app) */
function suerteApp(items,app){
 var L=[];
 (items||[]).forEach(function(r){ if(!r||r.app!==app||!r.res||r.res==='X') return; var k=r.k1||r.k0; if(!k) return; var f=favDe(k), p=k[f]; if(p>0&&p<1) L.push({p:p,g:r.res===f}); });
 return {r:suerte(L),n:L.length};
}
/* fútbol: Auto guarda todas las ligas juntas y Al gane las mezclaba (con Champions abierta salía Forest-Chelsea de la Premier).
   Ahora solo la liga abierta: por el slug de ESPN y, en registros viejos sin slug, por el nombre. Las otras apps no cambian. */
function deLiga(items,slug,nombre){
 if(!slug&&!nombre) return items||[];
 return (items||[]).filter(function(r){ return !!r&&(r.app!=='fut'||(slug&&r.slug?r.slug===slug:(!!nombre&&r.liga===nombre))); });
}
/* el % de cada juego en la lista de Juegos (auditoría 18-dic-2026: había que abrir cada juego para saber quién es favorito).
   texto = lo que dice la fila de la lista; se busca en el registro Auto el juego por empezar con los dos nombres → fila de lista() o null */
function sinTilde(s){ return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim(); }
function deLaLista(items,app,ahora,texto){
 var t=' '+sinTilde(texto)+' ', l=lista(items,app,ahora,null);
 for(var i=0;i<l.length;i++){ var a=sinTilde(l[i].fav), b=sinTilde(l[i].rival); if(a&&b&&t.indexOf(' '+a+' ')>=0&&t.indexOf(' '+b+' ')>=0) return l[i]; }
 return null;
}
var API={deLaLista:deLaLista,sinTilde:sinTilde,rachaFila:function(x,app){ var a=APP; APP=app; try{ return rachaFila(x); } finally{ APP=a; } },suerte:suerte,distAciertos:distAciertos,suerteMia:suerteMia,suerteApp:suerteApp,deLiga:deLiga,resumenApp:resumenApp,HCP:HCP,hcpDe:hcpDe,FUERTE:FUERTE,esFuerte:esFuerte,semaforo:semaforo,PROPS:PROPS,lista:lista,marcadorLista:marcadorLista,marcadorMio:marcadorMio,borra:borra,americana:americana,esperados:esperados,ALERTA:ALERTA};
root.OVAGanadores=API;
if(typeof module!=='undefined'&&module.exports) module.exports=API;
var doc=root.document; if(!doc) return;

/* ---------- pantalla ---------- */
function mk(t,c,x){ var e=doc.createElement(t); if(c) e.className=c; if(x!=null) e.textContent=x; return e; }
function boton(c,x,fn){ var b=mk('div',c,x); b.setAttribute('role','button'); b.tabIndex=0; b.addEventListener('click',function(e){ e.stopPropagation(); fn(); }); b.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); fn(); } }); return b; }
function json(k){ try{ var j=JSON.parse(root.localStorage.getItem(k)||'[]'); return Array.isArray(j)?j:[]; }catch(e){ return []; } }
function appActual(){ var a=doc.documentElement.getAttribute('data-app')||''; if(NOMBRE[a]) return a; var p=(root.location&&root.location.pathname)||''; return /futbol/.test(p)?'fut':(/nba/.test(p)?'nba':(/nhl/.test(p)?'nhl':(/nfl/.test(p)?'nfl':'mlb'))); }
function etiquetaDia(d,ahora){ var h=diaDe(ahora), m=diaDe(ahora+864e5); if(d===h) return 'Hoy'; if(d===m) return 'Mañana'; try{ var s=new Date(d+'T12:00:00').toLocaleDateString('es-US',{weekday:'long',day:'numeric',month:'short'}); return s.charAt(0).toUpperCase()+s.slice(1); }catch(e){ return d; } }
function hora(ts){ try{ return new Date(ts).toLocaleTimeString('es-US',{hour:'numeric',minute:'2-digit',hour12:true}); }catch(e){ return ''; } }
function sg(u){ return (u>=0?'+':'−')+Math.abs(u).toFixed(1)+' u'; }
var CSS=['#gane_zona,#algane,#vAlgane>.nota,#algane_btn,#pane-gane>.controls,#pane-gane>.vacio,#vistaAlgane>.vacio{display:none!important}',   /* .vacio: el «Sin ranking todavía» del ranking viejo; Al gane ya dice lo suyo cuando no hay juegos */
 '.gnPanel{margin:12px 0 0;color:var(--txt,#fff);padding-bottom:18px;font-family:system-ui,-apple-system,sans-serif}',
 '.gnTit{margin:0 2px 10px;font-size:13px;line-height:1.4;color:var(--mut,#9aa)}',
 '.gnMarc{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:0 0 12px}.gnMarc div{background:var(--bg1,#0d1420);border:1px solid var(--line2,#2a3340);border-radius:12px;padding:10px 12px;font-size:11.5px;color:var(--mut,#9aa);min-width:0}',
 '.gnMarc b{display:block;color:var(--txt,#fff);font-size:18px;margin:3px 0 1px}',
 '.gnDia{margin:16px 0 6px;font-size:13px;font-weight:800;color:var(--mut,#9aa);display:flex;justify-content:space-between;gap:10px}.gnDia span{font-weight:600}',
 '.gnFila{margin:8px 0;padding:12px;border-radius:14px;background:var(--bg1,#0d1420);border:1px solid var(--line2,#2a3340)}',
 '.gnFila.gnEstrella{border-color:var(--hot,#fbbf24)}',
 '.gnTop{display:flex;align-items:center;gap:10px}.gnPct{flex:0 0 auto;font-size:25px;font-weight:800;line-height:1}.gnPct.alto{color:var(--good,#34d399)}.gnPct.medio{color:var(--hot,#fbbf24)}.gnPct.bajo{color:var(--mut,#9aa)}',
 '.gnEq{flex:1;min-width:0}.gnEq b{display:block;font-size:15.5px;line-height:1.2}.gnEq span{display:block;font-size:12px;color:var(--mut,#9aa);margin-top:2px}',
 '.gnDet{margin-top:8px;font-size:12.5px;line-height:1.45;color:var(--mut,#9aa)}.gnDet b{color:var(--txt,#fff);font-weight:700}',
 '.gnAl{margin-top:8px;padding:8px 10px;border-radius:10px;font-size:12.5px;line-height:1.4;background:rgba(251,191,36,.12);color:var(--txt,#fff)}',
 '.gnNota{margin:14px 0;font-size:12.5px;line-height:1.5;color:var(--mut,#9aa)}.gnNota b{color:var(--txt,#fff)}',
 '.gnProps{margin:14px 0;border:1px solid var(--line2,#2a3340);border-radius:14px;background:var(--bg1,#0d1420);padding:10px 12px}.gnProps summary{font-weight:700;font-size:14.5px;cursor:pointer}.gnPr{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid var(--line2,#2a3340);font-size:13px}.gnPr b{white-space:nowrap}',
 '.gnSem{margin:0 0 12px;padding:10px 12px;border-radius:12px;border:1px solid var(--line2,#2a3340);background:var(--bg1,#0d1420);font-size:12.5px;line-height:1.45;color:var(--mut,#9aa)}.gnSem b{color:var(--txt,#fff)}.gnSem .gnLuz{font-size:14px;font-weight:800;color:var(--txt,#fff);margin-bottom:3px}.gnSuerte summary{font-size:14px;font-weight:800;color:var(--txt,#fff);cursor:pointer}',
 '.gnChips{display:flex;gap:8px;margin:0 0 6px}.gnChip{flex:1;text-align:center;border-radius:99px;padding:8px 6px;font-size:12.5px;white-space:nowrap;font-weight:700;cursor:pointer;border:1px solid var(--line2,#2a3340);background:var(--bg1,#0d1420);color:var(--mut,#9aa)}.gnChip.on{background:var(--hot,#fbbf24);color:#111;border-color:var(--hot,#fbbf24)}',
 '.gnHc{margin-top:6px;font-size:12px;line-height:1.4;color:var(--mut,#9aa)}.gnHc b{color:var(--txt,#fff)}',
 '.gnMini{display:inline-block;border-radius:99px;background:var(--bg2,#131c2a);color:var(--txt,#fff);padding:8px 13px;font-size:13px;font-weight:700;cursor:pointer;border:1px solid var(--line2,#2a3340)}'].join('');
var cuerpo,APP,FILTRO='todos';
try{ if(root.localStorage&&root.localStorage.getItem('ova_gane_filtro')==='fuertes') FILTRO='fuertes'; }catch(e){}
var LUZ={verde:'🟢 Pegando lo normal',ambar:'🟡 Pegando un poco menos de lo esperado',rojo:'🔴 Mala racha: pega bastante menos de lo esperado',gris:'⚪ Todavía pocos juegos para juzgar'};
function cajaSemaforo(S){
 var c=mk('div','gnSem'), peor=[S.mercado,S.modelo].filter(function(o){ return o.n>=15; }).sort(function(a,b){ return a.z-b.z; })[0]||S.mercado;
 c.appendChild(mk('div','gnLuz',LUZ[peor.color]));
 function lin(nom,o){ if(!o.n) return; var d=mk('div'); d.appendChild(doc.createTextNode(nom+': ')); d.appendChild(mk('b','','ganó '+o.w+' de '+o.n)); d.appendChild(doc.createTextNode(' · se esperaban '+o.e.toFixed(1)+'.')); c.appendChild(d); }
 lin('Favorito del mercado',S.mercado); lin('Pick de tu modelo',S.modelo);
 c.appendChild(mk('div','',S.mercado.n||S.modelo.n?'Últimos '+S.dias+' días, juegos guardados en Auto. '+(peor.color==='rojo'?'Baja el tamaño de tus apuestas en esta app hasta que se enderece, o quédate solo con «Solo fuertes».':(peor.color==='ambar'?'Puede ser mala suerte; míralo otra vez en unos días.':'')):'Sin juegos resueltos en los últimos '+S.dias+' días.'));
 return c;
}
/* NBA: «📊 La racha engaña» también en Al gane (la misma señal medida de forma.js, con los juegos que nba.html ya bajó).
   GAMES y TEAMS son variables de nba.html (let de arriba): se leen dentro de try para no romper en otras apps. */
function rachaFila(x){
 if(APP!=='nba'||!root.OVAForma||!root.OVAForma.rachaEngana||!x.conMercado) return null;
 var G,T; try{ G=GAMES; T=TEAMS; }catch(e){ return null; }
 if(!G||!G.length||!T) return null;
 function id(n){ for(var k in T){ if(T[k]&&T[k].n===n) return k; } return null; }
 var h=id(x.local?x.fav:x.rival), a=id(x.local?x.rival:x.fav); if(!h||!a) return null;
 var F=root.OVAForma; return F.rachaEngana(F.calc(G,h,x.ts,true,'nba'),F.calc(G,a,x.ts,false,'nba'),x.local,'nba');
}
var MIN_SUERTE=10;
function cajaSuerte(mia,app){
 var c=mk('details','gnSem gnSuerte'), sm=mk('summary','','🎲 ¿Suerte o algo más?'); c.appendChild(sm); c.open=true;
 function bloque(nom,o,que){
  var d=mk('div'); d.style.marginTop='8px';
  if(!o.r||o.n<MIN_SUERTE){ d.appendChild(mk('b','',nom+': ')); d.appendChild(doc.createTextNode('hacen falta '+MIN_SUERTE+' '+que+' resueltos para juzgar (van '+o.n+').')); c.appendChild(d); return; }
  var r=o.r, raro=Math.max(1,Math.round((r.w<r.e?r.menos:r.mas)*100));
  d.appendChild(mk('b','',nom+': ')); d.appendChild(doc.createTextNode((que==='juegos'?'acertó ':'acertaste ')+r.w+' de '+r.n+'. Por sus %, lo normal era entre '+r.lo+' y '+r.hi+' (ahí cae 8 de cada 10 veces; lo esperado, '+r.e.toFixed(1)+'). '));
  var V={peor:'⚠️ Peor que 95 de cada 100 formas en que pudo salir: es más que mala suerte. Revisa qué tipo de picks estás haciendo.',
   bajo:'🟡 Por debajo de lo normal, pero todavía puede ser mala suerte: algo así de malo pasa '+raro+' de cada 100 veces.',
   normal:'✅ Dentro de lo normal: es suerte, no un problema.',
   alto:'🟢 Por encima de lo normal: algo así de bueno pasa '+raro+' de cada 100 veces. Puede ser buena racha.',
   mejor:'🍀 Mucho mejor que lo normal: puede ser buena suerte. No subas las apuestas por eso.'};
  d.appendChild(mk('b','',V[r.veredicto]));
  d.appendChild(doc.createTextNode(' En los próximos 100 así, lo normal es acertar entre '+r.prox.lo+' y '+r.prox.hi+'.'));
  c.appendChild(d);
 }
 bloque('Tus picks',mia.m,'picks con cuota'); bloque('Favorito del mercado (Auto)',mia.a,'juegos');
 c.appendChild(mk('div','gnTit','Se cuentan todas las formas en que pudieron salir esos juegos con su %. Tus picks usan el % de su cuota, con el margen de la casa adentro (es un poco más exigente).'));
 return c;
}
function fila(x,i){
 var f=mk('div','gnFila'+(x.top?' gnEstrella':'')), t=mk('div','gnTop'), pc=mk('div','gnPct '+x.tramo,Math.round(x.p*100)+'%'), e=mk('div','gnEq');
 e.appendChild(mk('b','',(x.top?'⭐ ':'')+x.fav));
 e.appendChild(mk('span','',(x.local?'vs ':'@ ')+x.rival+' · '+hora(x.ts)+(x.empate!=null?' · empate '+Math.round(x.empate*100)+'%':'')+(x.conMercado?'':' · solo tu modelo')));
 t.appendChild(pc); t.appendChild(e); f.appendChild(t);
 var d=mk('div','gnDet');
 if(x.hist){ d.appendChild(doc.createTextNode('Este tramo ganó ')); d.appendChild(mk('b','',x.hist.w.toLocaleString('en-US')+' de '+x.hist.n.toLocaleString('en-US'))); d.appendChild(doc.createTextNode(' ('+Math.round(x.hist.pct*100)+'%). ')); }
 d.appendChild(doc.createTextNode('Precio justo: ')); d.appendChild(mk('b','',x.centavos+'¢ · '+x.justa)); d.appendChild(doc.createTextNode(', sin comisión.'));   /* auditoría 18-dic: sin «una derrota borra N victorias» (se mide en aciertos) y centavos primero (Kalshi) */
 f.appendChild(d);
 if(x.alerta) f.appendChild(mk('div','gnAl','⚠️ Tu modelo le da '+Math.round(x.modelo*100)+'%, '+Math.abs(x.dif).toFixed(0)+' puntos '+(x.dif<0?'menos':'más')+'. Revisa bajas y alineaciones antes de jugar.'));
 if(x.flojo){ var no=100-Math.round(x.p*100); f.appendChild(mk('div','gnAl','⚠️ Hoy no hay ⭐: ninguno pasa de 50%. Este es el más probable, pero es más fácil que no gane: '+(x.empate!=null?'pierde o empata ':'pierde ')+no+' de cada 100.')); }
 
 var rs=rachaFila(x); if(rs){ var R=root.OVAForma.RACHA_NBA, rr=mk('div','gnHc'); rr.appendChild(mk('b','','📊 La racha engaña: ')); rr.appendChild(doc.createTextNode(x.rival+' viene '+rs.no.w+'-'+rs.no.l+' en sus últimos 10 y '+x.fav+' '+rs.fav.w+'-'+rs.fav.l+'. Medido en '+R.n+' juegos así: el favorito ganó '+R.fav+'% cuando su precio decía '+R.precio+'%. Es más seguro de lo que parece.')); f.appendChild(rr); }
 var hc=hcpDe(APP,x.p); if(hc&&x.conMercado){ var h=mk('div','gnHc'); h.appendChild(doc.createTextNode('🏒 Hándicap en este tramo: ')); h.appendChild(mk('b','',x.rival+' +1.5 pegó '+Math.round(hc.dog*100)+'%')); h.appendChild(doc.createTextNode(' · '+x.fav+' −1.5 pegó '+Math.round(hc.fav*100)+'% ('+hc.n.toLocaleString('en-US')+' juegos).')); f.appendChild(h); }
 return f;
}
function ligaFut(){ var c=root.LIGA_ACTUAL, L=root.LIGAS, S=root.ESPN_SLUG; if(APP!=='fut'||!c) return null; return {slug:(S&&S[c])||'',nombre:(L&&L[c]&&L[c].nombre)||''}; }
function pintar(){
 var ahora=Date.now(), items=json(KEY), mes=diaDe(ahora).slice(0,7), lg=ligaFut(), filas=lista(lg?deLiga(items,lg.slug,lg.nombre):items,APP,ahora,root.OVAAciertos);
 var otras=lg?lista(items,APP,ahora,null).length-filas.length:0;
 while(cuerpo.firstChild) cuerpo.removeChild(cuerpo.firstChild);
 var mio=marcadorMio(json(REG[APP]),APP,mes), li=marcadorLista(items,APP,mes), mc=mk('div','gnMarc');
 var a=mk('div','','Tus picks este mes'); a.appendChild(mk('b','',mio.g+'–'+mio.p)); a.appendChild(doc.createTextNode((mio.g+mio.p)?sg(mio.u)+(mio.sinCuota?' · '+mio.sinCuota+' sin cuota':''):'Sin picks resueltos'));
 var b=mk('div','','El ⭐ de cada día este mes'); b.appendChild(mk('b','',li.g+'–'+li.p)); b.appendChild(doc.createTextNode((li.g+li.p)?sg(li.u)+' con margen de casa':'Sin juegos resueltos'));
 mc.appendChild(a); mc.appendChild(b); cuerpo.appendChild(mc);
 cuerpo.appendChild(cajaSemaforo(semaforo(items,APP,ahora,30)));
 cuerpo.appendChild(cajaSuerte({m:suerteMia(json(REG[APP]),APP),a:suerteApp(items,APP)},APP));
 var todas=filas.length, fuertes=filas.filter(function(x){ return esFuerte(x,APP); }).length;
 if(lg&&lg.nombre) cuerpo.appendChild(mk('div','gnTit','Solo '+lg.nombre+', la liga que tienes abierta. Los marcadores de arriba son de todo el fútbol.'));
 var ch=mk('div','gnChips');
 [['todos','Todos ('+todas+')'],['fuertes','💪 Fuertes ('+fuertes+')']].forEach(function(o){ var c=boton('gnChip'+(FILTRO===o[0]?' on':''),o[1],function(){ FILTRO=o[0]; try{ root.localStorage.setItem('ova_gane_filtro',FILTRO); }catch(e){} pintar(); }); c.setAttribute('aria-pressed',String(FILTRO===o[0])); ch.appendChild(c); });
 cuerpo.appendChild(ch);
 if(FILTRO==='fuertes'){
  cuerpo.appendChild(mk('div','gnTit','Solo favoritos de '+Math.round((FUERTE[APP]||.7)*100)+'% o más según el mercado, y sin choque con tu modelo. Menos juegos, más aciertos, pero pagan poco.'));
  filas=filas.filter(function(x){ return esFuerte(x,APP); });
  if(todas&&!filas.length) cuerpo.appendChild(mk('div','gnNota','Hoy no hay ningún juego fuerte. Mejor no forzar: vuelve a «Todos» si quieres ver el resto.'));
 }
 if(!todas) cuerpo.appendChild(mk('div','gnNota',lg&&lg.nombre?'No hay juegos de '+lg.nombre+' por empezar guardados (los que ya empezaron no salen).'+(otras>0?' Hay '+otras+' de otras ligas: cambia de liga arriba para verlos.':''):'No hay juegos por empezar guardados. Abre Juegos para que se guarden y vuelve aquí.'+(APP==='fut'?' En fútbol solo salen las ligas que hayas abierto.':'')));
 var dias={}; filas.forEach(function(x){ (dias[x.dia]=dias[x.dia]||[]).push(x); });
 Object.keys(dias).sort().forEach(function(d){
  var v=dias[d], con=v.filter(function(x){ return x.conMercado; }), cab=mk('div','gnDia',etiquetaDia(d,ahora));
  if(con.length) cab.appendChild(mk('span','','se esperan '+esperados(con).toFixed(1)+' ganadores de '+con.length));
  var sinM=v.length-con.length, nSin=sinM?mk('div','gnAl gnSinM',(sinM===v.length?'Todavía sin precio del mercado':sinM+' de '+v.length+' todavía sin precio del mercado')+': su % es solo de tu modelo («solo tu modelo»).'):null;
  cuerpo.appendChild(cab); if(nSin) cuerpo.appendChild(nSin); v.forEach(function(x,i){ cuerpo.appendChild(fila(x,i)); });
 });
 var n=mk('div','gnNota'); n.appendChild(mk('b','','Cómo se lee. ')); n.appendChild(doc.createTextNode('El orden sale del % del mercado, que es lo que mejor separa ganadores. El ⭐ es el más probable del día y solo sale si pasa de 50%. Que tu modelo esté de acuerdo casi no sube los aciertos. Acertar mucho no es lo mismo que ganar dinero: a cuota de cierre, los favoritos de 60% o más rindieron entre −2.8% y −4.4% en MLB, NBA, NHL y NFL, y +0.5% (±2.4) en fútbol con cuota de Pinnacle. Mira tu marcador del mes, no solo los aciertos.'));
 cuerpo.appendChild(n);
 var pr=PROPS[APP]; if(pr){
  var dp=mk('details','gnProps'); dp.appendChild(mk('summary','','🎯 Props de juego: cuántas veces pasan'));
  dp.appendChild(mk('div','gnTit','Cuota justa = lo mínimo que te tienen que pagar. Si tu casa paga menos, pagas de más. Ninguna le ganó a la línea en las pruebas. Props de jugador (478 mil líneas de apertura): el lado más probable pasa casi lo que dice su precio y rinde entre −4% y −8%; el Más pierde más que el Menos.'));
  pr.slice().sort(function(a,b){ return b[1]-a[1]; }).forEach(function(x){ var f=mk('div','gnPr'); f.appendChild(mk('span','',x[0])); f.appendChild(mk('b','',Math.round(x[1]*1000)/10+'% · '+americana(x[1]))); dp.appendChild(f); });
  cuerpo.appendChild(dp);
 }
 var hcT=HCP[APP]; if(hcT){
  var dh=mk('details','gnProps'); dh.appendChild(mk('summary','','🏒 Hándicap ±1.5: cuántas veces pasa'));
  dh.appendChild(mk('div','gnTit','5,258 juegos de NHL (2021-2026) con el precio real de ESPN BET. El rival +1.5 pega mucho más que el moneyline, pero viene caro: ningún lado ganó dinero.'));
  hcT.forEach(function(t){ var rg=t[1]>=100?t[0]+'%+':t[0]+'-'+t[1]+'%'; var f2=mk('div','gnPr'); f2.appendChild(mk('span','','Favorito '+rg+' · rival +1.5')); f2.appendChild(mk('b','',Math.round(t[3]*100)+'% · rinde '+t[4].toFixed(1)+'%')); dh.appendChild(f2);
   var f3=mk('div','gnPr'); f3.appendChild(mk('span','','Favorito '+rg+' · favorito −1.5')); f3.appendChild(mk('b','',Math.round(t[5]*100)+'% · rinde '+t[6].toFixed(1)+'%')); dh.appendChild(f3); });
  cuerpo.appendChild(dh);
 }
 cuerpo.appendChild(boton('gnMini','↻ Actualizar',alEntrar));
}
function contenedor(){ return doc.getElementById('vistaAlgane')||doc.getElementById('vAlgane')||doc.getElementById('pane-gane'); }
function visible(){ return !!(panel&&panel.offsetParent!==null); }
/* MLB calcula cada juego al pedirlo: sin esto no hay nada guardado en Auto. Una sola vez por fecha y cantidad de juegos. */
var hechoMlb='';
function calcularMlb(){
 if(APP!=='mlb') return;
 var gs=doc.querySelectorAll('.game'), b=doc.getElementById('algane_btn'); if(!gs.length||!b||b.disabled) return;
 var f=doc.getElementById('fecha'), k=(f&&f.value||'')+'|'+gs.length; if(k===hechoMlb) return;
 var faltan=[].some.call(gs,function(g){ return !g._calc; }); hechoMlb=k; if(!faltan) return;
 b.click(); estado.textContent='Calculando los juegos de MLB… esto tarda un minuto.';
 var n=0, t=root.setInterval(function(){ n++; if(!b.disabled||n>120){ root.clearInterval(t); estado.textContent=''; pintar(); root.setTimeout(pintar,2500); } },1000);
}
function alEntrar(){ calcularMlb(); pintar(); root.setTimeout(function(){ if(visible()) pintar(); },1800); root.setTimeout(function(){ if(visible()) pintar(); },6000); }
var panel, estado;
function armar(){
 if(doc.querySelector('.gnPanel')) return true;
 var c=contenedor(); if(!c) return false;
 APP=appActual();
 var st=mk('style'); st.textContent=CSS; (doc.head||doc.documentElement).appendChild(st);
 panel=mk('div','gnPanel'); panel.setAttribute('aria-label','Picks al gane');
 panel.appendChild(mk('div','gnTit','Los juegos más probables, de mayor a menor.'));
 estado=mk('div','gnTit'); panel.appendChild(estado);
 cuerpo=mk('div'); panel.appendChild(cuerpo); c.insertBefore(panel,c.firstChild);
 doc.addEventListener('click',function(e){ var b=e.target&&e.target.closest&&e.target.closest('[data-v="vAlgane"],[data-vista="algane"],.navbar [data-p="gane"]'); if(b) root.setTimeout(alEntrar,0); });
 root.addEventListener('ova-auto-cambio',function(){ if(visible()) pintar(); });
 var sel=doc.getElementById('ligaSel'); if(sel&&APP==='fut') sel.addEventListener('change',function(){ if(visible()) alEntrar(); });
 pintar(); return true;
}
/* ---------- arriba de «Mis picks» ---------- */
var CSS_RES='.gnRes{margin:4px 0 14px}.gnRes h3{margin:4px 2px 8px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--mut,#9aa)}'+
 '.gnKpi{display:flex;gap:8px}.gnKpi div{flex:1;border-radius:12px;background:var(--bg1,#0d1420);border:1px solid var(--line2,#2a3340);padding:10px 6px;text-align:center;font-size:12px;color:var(--mut,#9aa)}'+
 '.gnKpi b{display:block;font-size:21px;color:var(--txt,#fff);margin-bottom:2px}.gnRes details{margin-top:10px}.gnRes summary{font-size:13px;font-weight:700;color:var(--txt,#fff);cursor:pointer;padding:6px 2px}'+
 '.gnRes table{width:100%;border-collapse:collapse;font-size:13px;margin-top:6px}.gnRes th{text-align:left;color:var(--mut,#9aa);font-weight:700;padding:6px 4px;border-bottom:1px solid var(--line2,#2a3340)}'+
 '.gnRes td{padding:7px 4px;border-bottom:1px solid var(--line2,#2a3340);color:var(--txt,#fff)}.gnRes th:not(:first-child),.gnRes td:not(:first-child){text-align:center}'+
 '.gnRes .gnNota{margin:8px 2px 0}.gnRes .gnSep{margin:16px 2px 4px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--mut,#9aa)}';
function esTenis(){ return doc.documentElement.getAttribute('data-app')==='tenis'||/tenis/.test((root.location&&root.location.pathname)||''); }
function vistaPicks(){ return doc.getElementById('pane-picks')||doc.getElementById('vistaRegistro')||doc.getElementById('vReg'); }
function pct(x){ return Math.round(x*100)+'%'; }
function pintarRes(){
 var v=vistaPicks(); if(!v) return false;
 var box=doc.getElementById('gnRes');
 if(!box){
  if(!doc.getElementById('gnResCss')){ var st=mk('style'); st.id='gnResCss'; st.textContent=CSS_RES; (doc.head||doc.documentElement).appendChild(st); }
  box=mk('div','gnRes'); box.id='gnRes'; v.insertBefore(box,v.firstChild);
 }
 var app=APP||appActual(), o=resumenApp(json(KEY),app), abierto=!!(box.querySelector('details')&&box.querySelector('details').open);
 while(box.firstChild) box.removeChild(box.firstChild);
 box.appendChild(mk('h3','','Aciertos de la app'));
 var k=mk('div','gnKpi');
 [[o.n?(Math.round(o.w/o.n*1000)/10)+'%':'—','aciertos'],[o.w+'-'+(o.n-o.w),'ganados-perdidos'],[String(o.pend),'por jugarse']].forEach(function(x){ var d=mk('div','',x[1]); d.insertBefore(mk('b','',x[0]),d.firstChild); k.appendChild(d); });
 box.appendChild(k);
 var det=mk('details'); det.open=abierto; det.appendChild(mk('summary','','Por tramo: lo que dijo contra lo que pasó'));
 var tb=mk('table'), tr=mk('tr'); ['Prob. del pick','Picks','Acertó','Esperado'].forEach(function(h){ tr.appendChild(mk('th','',h)); }); tb.appendChild(tr);
 o.tramos.forEach(function(t){ var r=mk('tr'); [Math.round(t.a*100)+'–'+Math.min(100,Math.round(t.b*100))+'%',String(t.n),t.n?pct(t.w/t.n):'—',t.n?pct(t.e/t.n):'—'].forEach(function(c){ r.appendChild(mk('td','',c)); }); tb.appendChild(r); });
 det.appendChild(tb);
 det.appendChild(mk('div','gnNota','La app guarda sola cada juego antes de que empiece: el favorito del mercado o, si no había precio, el de tu modelo. Con menos de 100 picks los % todavía brincan mucho. El detalle completo está en Herramientas → 🤖 Auto.'));
 box.appendChild(det);
 if(!o.n&&!o.pend) box.appendChild(mk('div','gnNota','Todavía no hay juegos guardados. Abre Juegos para que se vayan guardando.'));
 box.appendChild(mk('div','gnSep','Tus apuestas'));
 return true;
}
function arrancarRes(){
 if(esTenis()) return;
 var n=0; (function intento(){ try{ if(pintarRes()) return; }catch(e){ if(root.console) root.console.error('gnRes',e); return; } if(++n<40) root.setTimeout(intento,500); })();
 doc.addEventListener('click',function(e){ var b=e.target&&e.target.closest&&e.target.closest('[data-v="vReg"],[data-vista="registro"],.navbar [data-p="picks"]'); if(b) root.setTimeout(function(){ try{ pintarRes(); }catch(er){} },0); });
 root.addEventListener('ova-auto-cambio',function(){ try{ pintarRes(); }catch(er){} });
}
/* ---------- el % en la lista de Juegos ---------- */
var CSS_LP='.gnLp{display:flex;flex-direction:column;align-items:center;line-height:1.1;margin-left:auto;flex:none}.gnLp b{font-size:15.5px;font-weight:900;color:var(--txt,#fff)}'+
 '.gnLp small{font-size:10.5px;font-weight:700;letter-spacing:.03em;color:var(--mut,#9aa);max-width:60px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.gnLp.mo b{color:var(--mut,#9aa)}.gnLp+.hora{margin-left:8px}';
var lpTimer=null;
/* el texto de la fila con espacio entre cada pedazo (textContent pegaba «BruinsNew Jersey») */
function textoDe(el){ var w=doc.createTreeWalker(el,4,null), o=[], n; while((n=w.nextNode())) o.push(n.nodeValue); return o.join(' '); }
/* etiqueta corta del favorito: la sigla de ESPN en NBA/NHL/NFL/MLB (data-ab-h / data-ab-a de la fila); en fútbol, su primera palabra (sin FC, AFC…) o sus 3 primeras letras si es larga */
function corto(g,x){
 var ab=g&&g.getAttribute&&g.getAttribute(x.local?'data-ab-h':'data-ab-a'); if(ab) return ab;
 var w=String(x.fav||'').split(' ').filter(function(y){ return y&&!/^(fc|afc|cf|sc|ac|as|ss|rc|cd|ud|sd|vfb|vfl|tsg|rb|1\.|club|real|olympique|stade)$/i.test(y); }), m=w[0]||x.fav||'';
 return m.length<=6?m:m.slice(0,3).toUpperCase(); }
function ponerPct(){
 lpTimer=null; var app=appActual(), items=json(KEY), ahora=Date.now(), gs=doc.querySelectorAll('.game');
 [].forEach.call(gs,function(g){
  var h=g.querySelector('.head'); if(!h||h.querySelector('.gnLp')) return;
  var x=deLaLista(items,app,ahora,textoDe(h)); if(!x) return;
  var c=mk('div','gnLp'+(x.conMercado?'':' mo')); c.appendChild(mk('b','',Math.round(x.p*100)+'%')); var eq=app==='fut'?h.querySelectorAll('.eq')[x.local?0:1]:null, si=eq&&eq.querySelector('.ab'); c.appendChild(mk('small','',((si&&si.textContent.trim())||corto(g,x))+(x.conMercado?'':' · mod.')));
  g.setAttribute('data-fav',(!!x.local)===(app==='fut')?'i':'d'); g.style.setProperty('--fp',Math.round(x.p*100)+'%');
  c.title=x.fav+' gana: '+Math.round(x.p*100)+'%'+(x.conMercado?' (mercado)':' (solo tu modelo)');
  var ref=h.querySelector('.hora')||h.querySelector('.chev'); if(ref&&ref.parentNode===h) h.insertBefore(c,ref); else h.appendChild(c);
 });
}
function arrancarPct(){
 if(!doc.body||!root.MutationObserver) return; var st=mk('style'); st.textContent=CSS_LP; (doc.head||doc.documentElement).appendChild(st);
 var pide=function(){ if(!lpTimer) lpTimer=root.setTimeout(function(){ try{ ponerPct(); }catch(e){} },400); };
 new root.MutationObserver(pide).observe(doc.body,{childList:true,subtree:true});
 root.addEventListener('ova-auto-cambio',pide); pide();
}
function arrancar(){ var n=0; (function intento(){ try{ if(armar()) return; }catch(e){ if(root.console) root.console.error('ganadores',e); return; } if(++n<40) root.setTimeout(intento,500); })(); }
if(doc.readyState==='loading'){ doc.addEventListener('DOMContentLoaded',arrancar); doc.addEventListener('DOMContentLoaded',arrancarRes); doc.addEventListener('DOMContentLoaded',arrancarPct); } else { arrancar(); arrancarRes(); arrancarPct(); }
})(typeof window!=='undefined'?window:globalThis);
