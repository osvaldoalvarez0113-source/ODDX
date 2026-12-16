/* OVA · Reloj en vivo (fútbol) — idea de Osvaldo, 15-dic-2026: «cuando empieza el juego todo cambia».
   Con la línea de ANTES del juego, el marcador, el minuto y las rojas dice cuánto le queda a cada equipo, a 90 minutos (sin prórroga).
   Cómo sale: de la línea de cierre se sacan los goles que se esperaban de cada equipo (mismo ajuste de scripts/jugadas.js), se deja solo la
   parte que falta según la curva de goles por minuto y se suman al marcador de ahora. Medido con 725 partidos jugada por jugada
   (docs/MEDICION-EN-VIVO-2026-12.md):
     · curva: qué parte de los goles cae después de cada minuto (2,221 goles);
     · roja: el equipo con 10 mete menos (x0.55) y el rival más (x1.4); lo visto fue x0.37 y x1.57 en 71 rojas, se deja más suave por ser pocas;
     · el que va perdiendo aprieta: x1.10 y el que gana x0.90, solo para quién gana (mejoró en las dos mitades de la prueba; en goles no);
     · tiros y «peligro» NO entran: antes del minuto 70 casi no adelantan goles y fuera de muestra no mejoran.
   No escribe en ningún registro ni cambia el modelo de antes del juego. Las funciones de arriba son puras (pruebas.js). */
(function(root){
"use strict";
var RHO=-0.06, N=10;
/* parte de los goles que falta por caer después de cada minuto (el descuento cuenta dentro del 45 y del 90) */
var CURVA=[[0,1],[5,0.964],[10,0.911],[15,0.864],[20,0.819],[25,0.771],[30,0.731],[35,0.685],[40,0.637],[45,0.592],[45.01,0.568],[50,0.516],[55,0.457],[60,0.405],[65,0.349],[70,0.290],[75,0.237],[80,0.177],[85,0.118],[90,0.063]];
var ROJA={menos:0.55,mas:1.4}, APRIETA={pierde:1.10,gana:0.90};

function ok(p){ return typeof p==='number'&&isFinite(p)&&p>0.003&&p<0.997; }
/* «63'» → {m:63,x:0}; «45'+2'» → {m:45,x:2}; «HT» / «Medio tiempo» → {m:45,x:0,ht:1} */
function minuto(clock,det){
 var d=String(det||''), c=String(clock||'');
 if(/medio tiempo|half ?time|^ht$/i.test(d)) return {m:45,x:0,ht:1};
 var r=/(\d+)\s*'?\s*(?:\+\s*(\d+))?/.exec(/\d+\s*'/.test(c)?c:(/\d+\s*'/.test(d)?d:c)); if(!r) return null;
 return {m:parseInt(r[1],10),x:r[2]?parseInt(r[2],10):0,ht:0};
}
function falta(mi){
 if(!mi) return 1;
 if(mi.ht) return 0.568;
 var t=mi.m;
 if(t>=90) return Math.max(0.008,0.063*(1-Math.min(mi.x||0,6)/7));
 if(t===45&&mi.x) return 0.58;
 for(var i=1;i<CURVA.length;i++) if(t<=CURVA[i][0]){ var a=CURVA[i-1], b=CURVA[i]; return a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0]); }
 return 0.063;
}
function pois(l){ var o=[Math.exp(-l)]; for(var i=1;i<=N;i++) o.push(o[i-1]*l/i); return o; }
/* goles que faltan: L/E/V según la diferencia de ahora. dc = la corrección de empates bajos, solo tiene sentido con el partido en 0-0 desde cero */
function reparto(la,lb,dif,dc){
 var a=pois(la), b=pois(lb), L=0,E=0,V=0,s=0;
 for(var i=0;i<=N;i++) for(var j=0;j<=N;j++){
  var p=a[i]*b[j];
  if(dc){ if(!i&&!j) p*=1-la*lb*RHO; else if(!i&&j===1) p*=1+la*RHO; else if(i===1&&!j) p*=1+lb*RHO; else if(i===1&&j===1) p*=1-RHO; }
  if(p<0) p=0; s+=p; var d=i-j+dif; if(d>0) L+=p; else if(d===0) E+=p; else V+=p;
 }
 return {L:L/s,E:E/s,V:V/s};
}
function masDe(lt,faltan){ if(faltan<=0) return 1; var a=pois(lt), s=0; for(var i=0;i<faltan&&i<=N;i++) s+=a[i]; return Math.max(0,1-s); }
function antes(la,lb){
 var r=reparto(la,lb,0,true), a=pois(la), b=pois(lb), o25=0, s=0;
 for(var i=0;i<=N;i++) for(var j=0;j<=N;j++){ var p=a[i]*b[j]; if(!i&&!j) p*=1-la*lb*RHO; else if(!i&&j===1) p*=1+la*RHO; else if(i===1&&!j) p*=1+lb*RHO; else if(i===1&&j===1) p*=1-RHO; s+=p; if(i+j>2) o25+=p; }
 return {L:r.L,E:r.E,V:r.V,o25:o25/s,masde:function(l){ var t=0; for(var i=0;i<=N;i++) for(var j=0;j<=N;j++) if(i+j>l) t+=a[i]*b[j]; return t; }};
}
/* los goles que esperaba la línea: los que reproducen su 1X2 y, si hay, su Más/Menos */
function goles(L,V,linea,pOver){
 if(!ok(L)||!ok(V)) return null;
 function err(a,b){ var d=antes(a,b), e=(d.L-L)*(d.L-L)+(d.V-V)*(d.V-V); if(linea&&ok(pOver)){ var o=d.masde(linea)-pOver; e+=o*o; } return e; }
 var m=[1.4,1.1], be=Infinity, a, b;
 for(a=0.2;a<=4.6;a+=0.2) for(b=0.2;b<=4.6;b+=0.2){ var e=err(a,b); if(e<be){ be=e; m=[a,b]; } }
 for(var paso=0.1;paso>=0.004;paso/=2){
  var sigue=true;
  while(sigue){ sigue=false; var D=[[paso,0],[-paso,0],[0,paso],[0,-paso]]; for(var k=0;k<4;k++){ a=m[0]+D[k][0]; b=m[1]+D[k][1]; if(a<0.05||b<0.05) continue; var e2=err(a,b); if(e2<be-1e-12){ be=e2; m=[a,b]; sigue=true; } } }
 }
 return {l:m[0],v:m[1]};
}
/* x = {l,v: goles esperados antes; gl,gv: marcador; mi: minuto(); rl,rv: rojas} */
function calcular(x){
 var f=falta(x.mi), la=x.l*f, lb=x.v*f, i;
 for(i=0;i<Math.min(2,x.rl||0);i++){ la*=ROJA.menos; lb*=ROJA.mas; }
 for(i=0;i<Math.min(2,x.rv||0);i++){ lb*=ROJA.menos; la*=ROJA.mas; }
 var lt=la+lb, d=(x.gl||0)-(x.gv||0), ra=la, rb=lb;
 if(d<0){ ra*=APRIETA.pierde; rb*=APRIETA.gana; } else if(d>0){ rb*=APRIETA.pierde; ra*=APRIETA.gana; }
 var r=reparto(ra,rb,d,false), T=(x.gl||0)+(x.gv||0);
 return {L:r.L,E:r.E,V:r.V,faltan:lt,total:T,otro:masDe(lt,1),mas:function(l){ return masDe(lt,Math.floor(l)+1-T); }};
}
/* cuota americana justa de un % */
function cuota(p){ if(!(p>0.01&&p<0.99)) return ''; return p>=0.5?('−'+Math.round(100*p/(1-p))):('+'+Math.round(100*(1-p)/p)); }
function pct(p){ return p>0.995?'99%+':(p<0.005?'<1%':Math.round(p*100)+'%'); }

/* ---------- línea de ESPN (DraftKings): proveedor 100 = antes del juego (cierre), 200 = en vivo ---------- */
function am(o){ if(!o) return null; var v=o.american!=null?o.american:(o.moneyLine!=null?o.moneyLine:o); if(typeof v==='string'){ if(/^even$/i.test(v)) return 100; v=parseFloat(v.replace('−','-').replace('+','')); } return (typeof v==='number'&&isFinite(v)&&Math.abs(v)>=100)?v:null; }
function imp(a){ return a>0?100/(a+100):-a/(-a+100); }
function trio(a,b,c){ if(a==null||b==null||c==null) return null; var x=imp(a),y=imp(b),z=imp(c),s=x+y+z; return (s>0.9&&s<1.6)?{L:x/s,E:y/s,V:z/s}:null; }
function tramo(it,cual){
 var h=(it.homeTeamOdds||{})[cual]||{}, a=(it.awayTeamOdds||{})[cual]||{}, g=it[cual]||{};
 var t=trio(am(h.moneyLine),am(g.draw),am(a.moneyLine)); if(!t) return null;
 var l=parseFloat((g.total||{}).american||(g.total||{}).alternateDisplayValue), o=am(g.over), u=am(g.under);
 if(isFinite(l)&&l>0&&o!=null&&u!=null&&Math.abs(l%1)===0.5){ t.linea=l; t.over=imp(o)/(imp(o)+imp(u)); }
 return t;
}
function leerLineas(j){
 var out={pre:null,vivo:null};
 ((j&&j.items)||[]).forEach(function(it){
  var id=String((it.provider&&it.provider.id)||''), nom=String((it.provider&&it.provider.name)||'');
  if(id==='200'||/live/i.test(nom)){ var v=tramo(it,'current'); if(v) out.vivo=v; return; }
  if(out.pre) return;
  var t=tramo(it,'close')||tramo(it,'current')||tramo(it,'open');
  if(!t){ var m=trio(am(it.homeTeamOdds&&it.homeTeamOdds.moneyLine),am(it.drawOdds&&it.drawOdds.moneyLine),am(it.awayTeamOdds&&it.awayTeamOdds.moneyLine)); if(m){ t=m; var o=am(it.overOdds), u=am(it.underOdds); if(it.overUnder>0&&o!=null&&u!=null&&it.overUnder%1===0.5){ t.linea=it.overUnder; t.over=imp(o)/(imp(o)+imp(u)); } } }
  if(t) out.pre=t;
 });
 return out;
}

/* ---------- lo que se enseña ---------- */
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
var CSS='.rjT{width:100%;border-collapse:collapse;font-size:13.5px}.rjT th{color:var(--mut,#9db2c8);font-size:11px;font-weight:700;text-align:right;padding:4px 3px}.rjT td{padding:9px 3px;text-align:right;border-top:1px solid var(--line,#1c2838);white-space:nowrap}.rjT th:first-child,.rjT td:first-child{text-align:left;white-space:normal;font-weight:700}.rjT td.p{font-weight:800;font-size:16px}.rjT td.m{color:var(--mut,#9db2c8)}.rjT tr.on td{background:rgba(251,191,36,.10)}.rjQ{font-size:11px;font-weight:600;color:var(--mut,#9db2c8)}.rjP{font-size:13px;line-height:1.5;color:var(--mut,#9db2c8);margin:8px 2px 0}.rjA{border-left:3px solid var(--hot,#fbbf24);padding:6px 10px;margin:8px 0 0;font-size:13.5px;line-height:1.45;background:var(--bg2,#131d2c);border-radius:0 10px 10px 0}';
function fila(n,p,a,casa,on){ return '<tr'+(on?' class="on"':'')+'><td>'+esc(n)+'</td><td class="p">'+pct(p)+'</td><td>'+esc(cuota(p)||'—')+'</td><td class="m">'+(a==null?'':pct(a))+'</td>'+(casa===undefined?'':'<td class="m">'+(casa==null?'—':pct(casa))+'</td>')+'</tr>'; }
/* x = {state, home, away (nombres), lin: leerLineas(), gl, gv, mi, rl, rv} */
function html(x){
 var s='<style>'+CSS+'</style>', pre=x.lin&&x.lin.pre;
 if(!x.lin) return s+'<div class="evCard"><div class="evVacio">'+(x.error?'No pude traer la línea de este partido. Lo intento otra vez solo.':'Buscando la línea de antes del juego…')+'</div></div>';
 if(!pre) return s+'<div class="evCard"><div class="evVacio">ESPN no publicó la línea de este partido y sin ella el reloj no tiene de dónde partir.</div></div>';
 var g=goles(pre.L,pre.V,pre.linea,pre.over); if(!g) return s+'<div class="evCard"><div class="evVacio">La línea de este partido no se puede usar.</div></div>';
 var A=antes(g.l,g.v), favL=pre.L>=pre.V, fav=favL?x.home:x.away, perro=favL?x.away:x.home, pf=favL?pre.L:pre.V;
 if(x.state==='in'&&x.mi&&x.mi.m>90) return s+'<div class="evCard"><h3>⏱️ Reloj</h3><div class="rjA">Ya se acabaron los 90 minutos. Lo de la prórroga y los penales no cuenta para estas jugadas.</div></div>';
 if(x.state==='in'&&x.mi){
  var r=calcular({l:g.l,v:g.v,gl:x.gl,gv:x.gv,mi:x.mi,rl:x.rl,rv:x.rv}), cv=x.lin.vivo, hay=!!cv, T=x.gl+x.gv, fp=favL?x.gl<x.gv:x.gv<x.gl;
  s+='<div class="evCard"><h3>⏱️ Lo que queda · '+(x.mi.ht?'descanso':'min '+x.mi.m+(x.mi.x?'+'+x.mi.x:''))+' · '+x.gl+'–'+x.gv+'</h3><table class="rjT"><tr><th></th><th>Ahora</th><th>Cuota justa</th><th>Antes</th>'+(hay?'<th>Casa vivo</th>':'')+'</tr>';
  var mx=Math.max(r.L,r.E,r.V), C=function(v){ return hay?v:undefined; };
  s+=fila('Gana '+x.home,r.L,A.L,C(cv&&cv.L),r.L===mx)+fila('Empate',r.E,A.E,C(cv&&cv.E),r.E===mx)+fila('Gana '+x.away,r.V,A.V,C(cv&&cv.V),r.V===mx);
  s+=fila(x.home+' o empate',r.L+r.E,A.L+A.E,C(cv&&cv.L+cv.E))+fila(x.away+' o empate',r.V+r.E,A.V+A.E,C(cv&&cv.V+cv.E))+'</table>';
  if(fp) s+='<div class="rjA">'+esc(fav)+' era favorito ('+pct(pf)+') y va perdiendo: le queda '+pct(favL?r.L:r.V)+' de ganar y '+pct((favL?r.L:r.V)+r.E)+' de no perder.</div>';
  if(x.rl||x.rv) s+='<div class="rjA">🟥 La roja ya está contada: el que queda con 10 mete casi la mitad y el otro sube.</div>';
  s+='</div><div class="evCard"><h3>Goles</h3><table class="rjT"><tr><th></th><th>Ahora</th><th>Cuota justa</th><th>Antes</th>'+(hay?'<th>Casa vivo</th>':'')+'</tr>'+fila('Cae otro gol',r.otro,null,C(null));
  for(var k=0;k<3;k++){ var l=T+0.5+k; if(k===0) continue; s+=fila('Más de '+l,r.mas(l),A.masde(l),C(cv&&cv.linea===l?cv.over:null)); }
  s+='</table><div class="rjP">Goles que faltan por caer, en promedio: '+r.faltan.toFixed(1)+'.</div></div>';
 } else if(x.state==='post'){
  s+='<div class="evCard"><h3>⏱️ Reloj</h3><div class="rjP">El partido terminó. Antes de empezar: '+esc(x.home)+' '+pct(A.L)+', empate '+pct(A.E)+', '+esc(x.away)+' '+pct(A.V)+'.</div></div>';
 } else {
  s+='<div class="evCard"><h3>⏱️ Prepárate antes de que empiece</h3><div class="rjP">Antes: '+esc(x.home)+' '+pct(A.L)+' · empate '+pct(A.E)+' · '+esc(x.away)+' '+pct(A.V)+' · Más de 2.5 '+pct(A.masde(2.5))+'</div>';
  s+='<h3 style="margin-top:14px">Si '+esc(perro)+' mete el primero</h3><table class="rjT"><tr><th>Minuto</th><th>Gana '+esc(fav)+'</th><th>Cuota justa</th><th>No pierde</th><th>Cuota justa</th></tr>';
  [10,20,30,45,60,70].forEach(function(m){ var r=calcular({l:g.l,v:g.v,gl:favL?0:1,gv:favL?1:0,mi:{m:m,x:0,ht:m===45?1:0}}), p=favL?r.L:r.V; s+='<tr><td>'+(m===45?'Descanso':m+"'")+'</td><td class="p">'+pct(p)+'</td><td class="m">'+cuota(p)+'</td><td class="p">'+pct(p+r.E)+'</td><td class="m">'+cuota(p+r.E)+'</td></tr>'; });
  s+='</table></div><div class="evCard"><h3>Más de 2.5 goles</h3><table class="rjT"><tr><th>Minuto</th><th>Si va 1 gol</th><th>Cuota justa</th><th>Si va 0-0</th><th>Cuota justa</th></tr>';
  [10,20,30,45,60].forEach(function(m){ var mi={m:m,x:0,ht:m===45?1:0}, a=calcular({l:g.l,v:g.v,gl:1,gv:0,mi:mi}).mas(2.5), b=calcular({l:g.l,v:g.v,gl:0,gv:0,mi:mi}).mas(2.5); s+='<tr><td>'+(m===45?'Descanso':m+"'")+'</td><td class="p">'+pct(a)+'</td><td class="m">'+cuota(a)+'</td><td class="p">'+pct(b)+'</td><td class="m">'+cuota(b)+'</td></tr>'; });
  s+='</table></div>';
 }
 return s+'<div class="evNota">Todo a 90 minutos, sin prórroga. Sale de la línea de antes del juego (DraftKings por ESPN), el marcador, el minuto y las rojas. Los tiros y el «peligro» no mueven el %: en 725 partidos casi no adelantaron goles antes del 70. ESPN llega unos 30 segundos tarde.</div>';
}
var API={esc:esc,pct:pct,fila:fila,CSS:CSS,minuto:minuto,falta:falta,antes:antes,goles:goles,calcular:calcular,cuota:cuota,leerLineas:leerLineas,html:html,reparto:reparto,masDe:masDe};
root.OVAReloj=API;
if(typeof module!=='undefined'&&module.exports) module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
