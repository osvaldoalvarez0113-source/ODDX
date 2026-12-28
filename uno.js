/* OVA UNO — todo OVA en una sola app (pedida por Osvaldo el 17-dic-2026: «más práctica, más directa, mejor diseñada… resumir todo en una sola app»).
   Página aparte (uno.html) con su icono. NO toca OVA: guarda solo en «uno_*» y no inventa cuentas nuevas, usa las piezas ya medidas:
     · Hoy: la mejor jugada del día y las demás que se sostienen (calculadora.js → mejorDeTodas).
     · Juegos: 5 días, por deporte y liga. Al tocar uno: qué jugar, por qué, todas las jugadas, tu modelo (liga.json), cómo llegan, quién falta, noticias y de dónde sale el % (juegoCompleto).
     · En vivo: el reloj de fútbol, NBA y MLB (tiempo.js, reloj.js, relojus.js). NHL y NFL solo el marcador: no tienen reloj medido.
     · Mis picks: se guardan con un toque y se califican solos; aciertos contra lo esperado, dinero con $10 en cada una y combinadas.
   La ficha de dominó es la jugada: a la izquierda el % que sale, a la derecha lo que cuesta, y el color del centro es la respuesta (verde sí, ámbar espera, gris no).
   Cuánto acierta la regla: docs/MEDICION-RAZONAMIENTO-2026-12.md (fútbol) y docs/MEDICION-RAZONAMIENTO-US-2026-12.md (NBA, NHL, NFL, MLB). */
(function(root){
'use strict';
const nodo=typeof module!=='undefined'&&module.exports, C=root.OVACalculadora||(nodo?require('./calculadora.js'):null), T=root.OVATiempo||(nodo?require('./tiempo.js'):null), R=root.OVAReloj||(nodo?require('./relojus.js'):null);

/* =============== cuentas (puras, en pruebas.js) =============== */
const esc=C.esc, pct=p=>Math.round(100*p)+'%', HORA=36e5;
const hora=ts=>new Date(ts).toLocaleTimeString('es-US',{hour:'numeric',minute:'2-digit'});
const dias=(ts,a)=>{ const x=new Date(a), y=new Date(ts); return Math.round((new Date(y.getFullYear(),y.getMonth(),y.getDate())-new Date(x.getFullYear(),x.getMonth(),x.getDate()))/864e5); };
const diaTxt=(ts,a)=>{ const n=dias(ts,a); return n===0?'hoy':n===1?'mañana':n===-1?'ayer':n>1&&n<7?new Date(ts).toLocaleDateString('es-US',{weekday:'long'}):new Date(ts).toLocaleDateString('es-US',{day:'numeric',month:'short'}); };
const cuando=(ts,a)=>diaTxt(ts,a)+' '+hora(ts);
const hasta=(ts,a)=>{ const d=diaTxt(ts,a), h=hora(ts); return d==='hoy'?(/^1:/.test(h)?'la ':'las ')+h:(d==='mañana'?d:'el '+d)+' '+h; };
/* sin dos puntos seguidos: «p. m.» y «Giannis A.» ya traen el suyo */
const punto=s=>/\.$/.test(s)?s:s+'.';
const par=g=>g.dep==='fut'?[g.h,g.a]:[g.a,g.h], quienes=g=>par(g)[0].c+' – '+par(g)[1].c, mas=s=>s.charAt(0).toUpperCase()+s.slice(1);
/* la respuesta en una frase. j = jugada escogida o null, i = {dep, ts, once}, casi = le falta bajar de precio. k: si, es (espera) o no */
function respuesta(j,i,casi,a){
 if(!j) return {k:'no',t:'No hay jugada aquí',s:'Ninguna sale 55% o más, a buen precio y con razones. Déjalo pasar.'};
 if(casi) return {k:'es',t:'Espera a que baje a '+j.tope+'¢',s:'Ahora cuesta '+Math.round(j.c)+'¢ y así está cara. Si baja, es Sí.'};
 if(j.d<=-5) return {k:'es',t:'Busca la noticia primero',s:'Kalshi la vende '+Math.round(-j.d)+'¢ más barata de lo que vale. Casi siempre es que pasó algo.'};
 const cl=C.clave(j); if(cl) return {k:'es',t:'Confirma quién arranca',s:mas(cl.t)+'. Esa baja no está medida: entra solo si ya sabes quién juega y el precio sigue en '+j.tope+'¢ o menos.'};
 const va=i.ts-HORA; if(i.dep==='fut'&&!i.once) return va>a?{k:'es',t:'Espera hasta '+hasta(va,a),s:'Es la jugada de ahora. A esa hora sale la alineación: confírmala antes de entrar.'}:{k:'es',t:'Espera la alineación',s:'Debe salir en cualquier momento. Confírmala antes de entrar.'};
 if((i.dep==='nba'||i.dep==='nhl')&&i.ts-a>54e5) return {k:'es',t:'Espera hasta '+hasta(va,a),s:'Es la jugada de ahora. Todavía puede salir una baja: confírmala antes de entrar.'};
 return {k:'si',t:'Sí, esta es la jugada',s:j.d<0.5?'Está a buen precio.':'El precio es decente: '+Math.max(1,Math.round(j.d))+'¢ más que su %.'};
}
/* lado de la jugada como lo entiende T.calificar. id de calculadora.js → [lado, línea] */
const LADOS={L:['L'],V:['V'],E:['E'],LX:['LE'],XV:['VE'],o15:['M',1.5],o25:['M',2.5],o35:['M',3.5],u15:['N',1.5],u25:['N',2.5],u35:['N',3.5],bt:['A'],nbt:['NA'],h05:['H',0.5],h15:['H',1.5],Lg1:['GL',0.5],Lg2:['GL',1.5],Vg1:['GV',0.5],Vg2:['GV',1.5]};
const CONL={M:1,N:1,ML:1,MV:1,PL:1,PV:1,GL:1,GV:1,UL:1,UV:1};
const ladoDe=j=>CONL[j.id]?(j.l>0?[j.id,j.l]:null):LADOS[j.id]||null;
/* qué comprar en Kalshi: un solo cerebro, en calculadora.js */
const enKalshi=C.enKalshi;
/* lo que cuesta un contrato de verdad, en dólares: el precio más la comisión de Kalshi (7% × P × (1−P)); la casa no la cobra aparte */
const costo=(c,kal)=>{ const p=c/100; return p+(kal?0.07*p*(1-p):0); };
function conDiez(c,kal,plata){ const d=plata||10, u=costo(c,kal), n=Math.floor(d/u+1e-9); return {n:n,gasta:n*u,cobra:n,gana:n-n*u}; }
/* 1 acertó, 0 falló, 'x' no cuenta, null todavía no. Si el total cae justo en la línea entera, devuelven: no cuenta */
function nota(p,g){
 if(/^(ML|MV|PL|PV|UL|UV)$/.test(p.lado)){ if(!g||g.st!=='post') return null; if(g.anulado) return 'x'; const h=g.h.sc, a=g.a.sc, m=p.lado[1]==='L'?h-a:a-h; return {ML:m>p.l,MV:m>p.l,PL:m+p.l>0,PV:m+p.l>0,UL:h<p.l,UV:a<p.l}[p.lado]?1:0; }
 if(p.lado==='GL'||p.lado==='GV'){ if(!g||g.st!=='post') return null; if(g.anulado) return 'x'; let h=g.h.sc, a=g.a.sc; if(g.dep==='fut'&&g.extra){ if(!g.p90) return 'x'; h=g.p90[0]; a=g.p90[1]; } return (p.lado==='GL'?h:a)>p.l?1:0; }
 if(p.lado==='H'){ if(!g||g.st!=='post') return null; if(g.anulado||!g.p45) return 'x'; return g.p45[0]+g.p45[1]>p.l?1:0; }
 if(p.lado==='A'||p.lado==='NA'){ if(!g||g.st!=='post') return null; if(g.anulado) return 'x'; let h=g.h.sc, a=g.a.sc; if(g.dep==='fut'&&g.extra){ if(!g.p90) return 'x'; h=g.p90[0]; a=g.p90[1]; } return (h>0&&a>0)===(p.lado==='A')?1:0; }
 const r=T.calificar(p,g); if(r==null||r==='x') return r; if((p.lado==='M'||p.lado==='N')&&g.dep!=='fut'&&g.h.sc+g.a.sc===p.l) return 'x'; return r; }
/* {n, si, esperado, abiertos, plata: ganado o perdido poniendo $10 en cada una que tenía precio, con: cuántas tenían precio} */
function cuenta(l){
 const f=l.filter(p=>p.res===0||p.res===1), o={n:f.length,si:0,esperado:0,abiertos:l.filter(p=>p.res==null).length,plata:0,con:0};
 f.forEach(p=>{ o.si+=p.res; o.esperado+=p.p; if(p.c>0&&p.c<100){ o.con++; o.plata+=p.res?10/costo(p.c,p.kal)-10:-10; } }); return o;
}
/* ¿vas como se esperaba? Con menos de 10 no se puede decir nada. Se compara con el rango normal de la suerte (1.3 desviaciones, 8 de cada 10 veces) */
function comoVas(l){
 const f=l.filter(p=>p.res===0||p.res===1), o=cuenta(l); if(f.length<10) return 'Con menos de 10 terminadas todavía no se puede saber si vas bien o mal.';
 const d=o.si-o.esperado, s=1.3*Math.sqrt(f.reduce((z,p)=>z+p.p*(1-p.p),0)); return Math.abs(d)<=s?'Vas como se esperaba. La diferencia es suerte normal.':d>0?'Vas mejor de lo que decían los %. Puede ser buena racha: no subas lo que pones.':'Vas por debajo de lo que decían los %. Baja lo que pones hasta ver por qué.';
}
/* varias jugadas juntas: solo vale multiplicar si son de juegos distintos */
function combinada(l){ if(l.length<2) return null; const js=new Set(l.map(p=>p.key)); if(js.size<l.length) return {mal:'Hay dos del mismo juego: no se pueden multiplicar, una depende de la otra.'}; const p=l.reduce((z,x)=>z*x.p,1), con=l.every(x=>x.c>0); return {p:p,c:con?100*l.reduce((z,x)=>z*x.c/100,1):null,n:l.length}; }
/* lo que dice la liga de modelos de un juego: {modelo, mercado: [local, empate, visita], coinciden, dif en puntos, mod y mer: [aciertos, jugados]} */
const DEPL={fut:'futbol',nba:'nba',nhl:'nhl',nfl:'nfl',mlb:'mlb'};
function segunda(lg,g){
 const x=((lg&&lg.proximos)||[]).find(z=>z.dep===DEPL[g.dep]&&String(z.ext)===g.id), ps=x&&x.ps; if(!ps||!ps.modelo||!ps.mercado) return null;
 const v=a=>[a[0],a[2]||0,a[1]], m=v(ps.modelo), k=v(ps.mercado), top=a=>a.indexOf(Math.max(...a)), md=((lg.deportes||{})[DEPL[g.dep]]||{}).modelos||{}, ac=q=>md[q]&&md[q].jugados>=30?[md[q].aciertos,md[q].jugados]:null;
 return {modelo:m,mercado:k,coinciden:top(m)===top(k),dif:Math.round(100*Math.abs(m[top(k)]-k[top(k)])),mod:ac('modelo'),mer:ac('mercado')};
}
/* lo medido: lo que decía el % y lo que pasó con las jugadas que escoge la regla */
const MEDIDO=[['Fútbol',5787,65.9,67.8],['NBA',4228,69.0,70.2],['NHL',2855,64.2,64.2],['NFL',843,66.5,68.1],['MLB',3046,61.7,61.3]];
const vale=x=>x&&typeof x==='object'&&typeof x.key==='string'&&typeof x.t==='string'&&typeof x.lado==='string'&&x.p>0&&x.p<1&&x.ts>0;
/* junta un respaldo con lo que ya hay, sin repetir. null si el texto no es un respaldo */
function juntar(ya,txt){ let j; try{ j=JSON.parse(txt); }catch(e){ return null; } const l=j&&j.uno===1&&Array.isArray(j.picks)?j.picks.filter(vale):null; if(!l) return null; const v=new Set(ya.map(p=>p.id+'|'+p.anot)); return ya.concat(l.filter(p=>!v.has(p.id+'|'+p.anot))).sort((a,b)=>b.anot-a.anot); }
/* el récord del robot: {n, si, esp, var} → frase. Con menos de 10 no opina */
function comoVa(s){ if(!s||s.n<10) return ''; const d=s.si-s.esp, z=1.3*Math.sqrt(s.var||0.23*s.n); return Math.abs(d)<=z?'Va como se esperaba.':d>0?'Va mejor de lo esperado: puede ser buena racha.':'Va por debajo de lo esperado: hay que mirar por qué.'; }
/* lo mismo en una palabra, para las tablas por tipo y por %: con menos de 10, «pocas» */
function breve(s){ if(!s||s.n<10) return 'pocas'; const d=s.si-s.esp, z=1.3*Math.sqrt(s.var||0.23*s.n); return Math.abs(d)<=z?'normal':d>0?'mejor':'peor'; }
/* «Los números» de la jugada (18-dic-2026): los datos del equipo que tiene que cumplir, con ✅ y ⚠️. Solo se enseñan: no cambian la regla ni el % */
const MARCA={a:'✅',c:'⚠️'}, ul=l=>'<ul class="li">'+l.map(t=>'<li>'+t+'</li>').join('')+'</ul>', may=s=>s.charAt(0).toUpperCase()+s.slice(1);
/* lo que dice tu Modelo OVA del lado de la jugada (liga.json), si se aparta 8 puntos o más del mercado. s = segunda() */
function delModelo(j,g,s){
 if(!j||!s||!g) return null; const id=String(j.id||''), F=g.dep==='fut', m=s.modelo, k=s.mercado, P={L:a=>a[0],V:a=>a[2],LX:a=>a[0]+a[1],XV:a=>a[2]+a[1],Ldnb:a=>a[0]/(a[0]+a[2]),Vdnb:a=>a[2]/(a[0]+a[2]),ML:a=>a[0],MV:a=>a[2],PL:a=>a[0],PV:a=>a[2]};
 if(P[id]){ const d=P[id](m)-P[id](k); if(Math.abs(d)<0.08) return null; const eq=/^(L|LX|Ldnb|ML|PL)$/.test(id)?g.h.c:g.a.c, qu=/^(LX|XV)$/.test(id)?' de ganar o empatar':/dnb$/.test(id)?' de ganar (sin contar el empate)':' de ganar'; return {t:'Tu Modelo OVA le da a '+eq+' '+pct(P[id](m))+qu+', '+Math.round(100*Math.abs(d))+' puntos '+(d<0?'menos':'más')+' que el mercado ('+pct(P[id](k))+')',m:d<0?'c':'a'}; }
 const z=F&&/^([LV])g[12]$/.exec(id); if(!z) return null; const ri=z[1]==='L'?2:0, d=m[ri]-k[ri], nr=ri===0?g.h.c:g.a.c, yo=ri===0?g.a.c:g.h.c;
 if(Math.abs(d)<0.08) return null; return {t:'Tu Modelo OVA ve a '+nr+' '+(d>0?'más':'menos')+' fuerte que el mercado ('+pct(m[ri])+' contra '+pct(k[ri])+' para ganar): eso '+(d>0?'le resta':'le suma')+' a que '+yo+' meta',m:d>0?'c':'a'};
}
/* i = {eq, dep} para los números; g y s para lo del modelo (pueden faltar) */
function porque(j,i,g,s){
 const nu=i&&i.eq?C.numerosDe(j,i):null, l=nu?nu.l.slice():[], md=delModelo(j,g,s); if(md) l.push(md); const ec=l.some(x=>x.m==='c');
 return `<h3>Por qué</h3>${ul(j.f.slice(0,5).map(x=>esc(punto(may(x.t)))))}${l.length?`<h3>Los números</h3><p class="nuP">De sus últimos 5. ✅ apoya, ⚠️ va en contra, 📊 es un dato. Medido: no cambian el acierto, el % ya los trae.</p><ul class="li nuL">${l.map(x=>`<li><span aria-hidden="true">${MARCA[x.m]||'📊'}</span> ${x.m==='a'?'<span class="vh">Apoya: </span>':x.m==='c'?'<span class="vh">En contra: </span>':''}${esc(punto(may(x.t)))}</li>`).join('')}</ul>`:''}<h3>En contra</h3>${j.k.length?ul(j.k.slice(0,4).map(x=>esc(punto(may(x.t))))):ec?'<p>Ninguna razón fuerte, pero mira lo que tiene ⚠️ en los números.</p>':'<p>No encontré nada.</p>'}<h3>Cómo se pierde</h3><p>Si ${j.pierde}.${nu&&nu.pierde?' '+esc(nu.pierde):''} De cada 10 así, falla cerca de ${10-Math.round(10*j.p)}.</p>`;
}
/* «Los goles» (19-dic-2026, Osvaldo: «¿cómo sé lo que promedian, cuántos mete, cuántos le meten y el total que puede haber?»).
   Datos de cada uno (últimos 5 de ESPN, los mismos de «Los números») y lo que el PRECIO espera para hoy: fútbol con el 1X2 y la línea de goles (C.partido),
   NHL con C.lamUS, NBA/NFL con el total y el hándicap, MLB solo el total. Es un dato: no entra en la regla ni cambia el %. g = juego, x = juegoCompleto */
function golesDe(g,x){
 const d=g.dep, F=d==='fut', uni=F||d==='nhl'?'goles':d==='mlb'?'carreras':'puntos', eq=x&&x.i&&x.i.eq, q=x&&x.q, us=v=>C.dec(v,'us'), r1=v=>Math.round(v*10)/10;
 const lin=q&&q.linea>0?+q.linea:null, ord=k=>F?k:1-k;   /* en EE. UU. la visita va primero, como en toda la app */
 const lado=e=>{ const u=e&&e.e&&e.e.ult; if(!u||u.length<3) return null; const n=u.length, m=k=>u.reduce((a,z)=>a+z[k],0)/n, ti=(e.ti||[]).filter(Boolean);
  return {c:e.c,n,gf:r1(m('gf')),gc:r1(m('gc')),tot:r1(m('gf')+m('gc')),pasa:lin!=null?u.filter(z=>z.gf+z.gc>lin).length:null,cero:u.filter(z=>z.gf===0).length,sf:F&&ti.length>=3?r1(ti.reduce((a,z)=>a+z.sf,0)/ti.length):null,sc:F&&ti.length>=3?r1(ti.reduce((a,z)=>a+z.sc,0)/ti.length):null}; };
 const L=eq&&eq.length===2?[lado(eq[ord(0)]),lado(eq[ord(1)])]:null, eqs=L&&L[0]&&L[1]?L:null;
 let hoy=null;
 try{ if(q&&lin!=null){
  if(F&&q.d!=null&&q.mas!=null&&q.menos!=null){ const m=C.partido([us(q.h),us(q.d),us(q.a)],us(q.mas),us(q.menos),lin); if(m&&m.l>0&&m.m>0) hoy={t:r1(m.l+m.m),e:[r1(m.l),r1(m.m)]}; }
  else if(d==='nhl'&&q.mas!=null&&q.menos!=null){ const s=1/us(q.h)+1/us(q.a), po=1/us(q.mas)/(1/us(q.mas)+1/us(q.menos)), lm=C.lamUS(1/us(q.h)/s,lin,po); hoy={t:r1(lm[0]+lm[1]),e:[r1(lm[1]),r1(lm[0])]}; }
  else if((d==='nba'||d==='nfl')&&q.hl!=null){ const s=1/us(q.h)+1/us(q.a), mu=C.centroUS(d,q.hl,1/us(q.h)/s); hoy={t:lin,e:[r1((lin-mu)/2),r1((lin+mu)/2)]}; }
  else hoy={t:lin,e:null};
  hoy.l=lin;
 } }catch(e){ hoy=null; }
 if(!eqs&&!hoy) return null;
 const nom=F?[g.h.c,g.a.c]:[g.a.c,g.h.c];
 return {uni,nom,eq:eqs,hoy};
}
function golesHtml(g,x){
 const z=golesDe(g,x); if(!z) return ''; const U=z.uni, T=mas(U), f=v=>v==null?'—':String(v.toFixed(1)), e=z.eq;
 let h=`<section class="sec gl"><h2>Los ${U}</h2>`;
 if(z.hoy) h+=`<div class="gh"><b>${f(z.hoy.t)}</b><span>${U} espera el precio para hoy${z.hoy.e?`: ${esc(z.nom[0])} ${f(z.hoy.e[0])} y ${esc(z.nom[1])} ${f(z.hoy.e[1])}`:''}. La línea es ${z.hoy.l}.</span></div>`;
 if(e){ const fila=(t,a,b)=>`<tr><td>${t}</td><td>${a}</td><td>${b}</td></tr>`;
  h+=`<table class="gt"><thead><tr><th>Últimos ${Math.min(e[0].n,e[1].n)}</th><th>${esc(e[0].c)}</th><th>${esc(e[1].c)}</th></tr></thead><tbody>`+
   fila('Mete por partido',f(e[0].gf),f(e[1].gf))+fila('Le meten',f(e[0].gc),f(e[1].gc))+fila(T+' en sus partidos',f(e[0].tot),f(e[1].tot))+
   (e[0].pasa!=null&&z.hoy?fila('Pasaron de '+z.hoy.l,e[0].pasa+' de '+e[0].n,e[1].pasa+' de '+e[1].n):'')+
   (U==='goles'?fila('Se quedó en 0',e[0].cero+' de '+e[0].n,e[1].cero+' de '+e[1].n):'')+
   (e[0].sf!=null&&e[1].sf!=null?fila('Tiros a puerta (tira / le tiran)',f(e[0].sf)+' / '+f(e[0].sc),f(e[1].sf)+' / '+f(e[1].sc)):'')+`</tbody></table>`;
  const pr=r1((e[0].gf+e[1].gc)/2+(e[1].gf+e[0].gc)/2);
  h+=`<p class="nuP">Cruzando lo que mete cada uno con lo que le meten al otro salen ${f(pr)} ${U}.${z.hoy?` El precio dice ${f(z.hoy.t)}: ${Math.abs(pr-z.hoy.t)<(U==='goles'?0.4:U==='carreras'?1:6)?'van parecidos':'cuando no cuadran, manda el precio (medido: las rachas no le ganan)'}.`:''}</p>`; }
 return h+'</section>';
}
function r1(v){ return Math.round(v*10)/10; }
/* EL PARTIDO, EXPLICADO (19-dic-2026, pedido por Osvaldo: «entender por qué se llegó a esa conclusión… no solo ver el pick así de una»,
   para que el día de mañana el que use la app vea y entienda el partido). NO calcula nada nuevo ni toca el %: ordena en pasos lo que ya lee
   juegoCompleto (cómo llegan, quién falta, las razones, el precio y cuánto se movió desde que abrió) y la liga (tu Modelo OVA).
   El % sigue siendo el del mercado: los pasos explican por qué el mercado lo ve así. x = juegoCompleto(g), s = segunda(liga, g) o null.
   → {fav: 'l'|'v', pf, pasos: [{t, l: [html]}], fin: html, nota} o null sin precio */
const LISTA=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' y '+l[l.length-1];
function pctDe(q,F){ if(!q) return null; const us=v=>C.dec(v,'us'), z=[q.h,q.a].concat(F&&q.d!=null?[q.d]:[]).map(v=>1/us(v)), t=z.reduce((a,b)=>a+b,0); return t>0?{l:z[0]/t,v:z[1]/t}:null; }
function explicar(g,x,s){
 if(!x||!x.js) return null; const F=g.dep==='fut', pr=id=>{ const z=x.js.find(y=>y.id===id); return z?z.p:null; }, L=pr('L'), V=pr('V'); if(L==null||V==null) return null;
 const eq={l:g.h,v:g.a}, fav=L>=V?'l':'v', otro=fav==='l'?'v':'l', pf=fav==='l'?L:V, po=fav==='l'?V:L, nF=esc(eq[fav].c), nO=esc(eq[otro].c), pasos=[];
 /* 1 · cómo llegan */
 const est={l:x.est&&x.est[0],v:x.est&&x.est[1]}, ll=[];
 par(g).forEach(e=>{ const k=e===g.h?'l':'v', z=est[k]; if(!z) return; const q=[], u=z.ult||[];
  if(z.rec&&!F) q.push('va '+z.rec.join('-'));   /* en fútbol z.rec son ganados y EMPATADOS: «va 6-7» parecía 7 perdidos (24-dic-2026) */
  if(z.pos) q.push(z.pos+'.º '+(!F&&z.n&&z.n<=8?'de su división':(z.n?'de '+z.n+' ':'')+'en la tabla'));   /* en EE. UU. ESPN da la tabla de la división (5 equipos), no la de la conferencia */
  if(u.length>=3){ const w=u.filter(y=>y.gf>y.gc).length, p=u.filter(y=>y.gf<y.gc).length, d=u.length-w-p; q.push('de sus últimos '+u.length+' ganó '+w+(F?', empató '+d:'')+(p?' y perdió '+p:' y no perdió ninguno')); }
  const lc=k==='l'?z.casa:z.fuera; if(!F&&lc) q.push(lc.join('-')+(k==='l'?' en casa':' fuera'));
  if(q.length) ll.push('<b>'+esc(e.c)+'</b> '+(k==='l'?'(en casa)':'(de visita)')+': '+esc(q.join(', '))+'.'); });
 if(ll.length) pasos.push({t:'Cómo llegan',l:ll});
 /* 2 · quién falta */
 const fa=[]; (x.falta||[]).forEach(y=>(y.l||[]).slice(0,2).forEach(z=>fa.push('<b>'+esc(y.n)+'</b>: '+esc(C.faltaTxt(z))))); (x.fuera||[]).slice(0,4).forEach(t=>fa.push(esc(punto(String(t).replace(/\.+$/,'')))));
 pasos.push({t:'Quién falta',l:fa.length?fa:[F&&!(x.i&&x.i.once)?'La alineación sale como 1 hora antes. Hasta entonces no se sabe quién arranca.':'No falta nadie que pese.']});
 /* 3 · lo que inclina la balanza: las razones de cada lado (sin repetir las bajas, que ya van arriba) */
 const rz=((x.i&&x.i.rz)||[]).filter(r=>(r.a==='l'||r.a==='v')&&!/le falta|no arranca con|sale sin/.test(r.t)), de=k=>rz.filter(r=>r.a===k).slice(0,3).map(r=>esc(r.t)), aF=de(fav), aO=de(otro);
 pasos.push({t:'Lo que inclina la balanza',l:aF.length||aO.length?[aF.length?'<b>A favor de '+nF+'</b>: '+LISTA(aF)+'.':'', aO.length?'<b>A favor de '+nO+'</b>: '+LISTA(aO)+'.':''].filter(Boolean):['No hay nada que se salga de lo normal en cómo vienen. Se decide en la cancha.']});
 /* 4 · lo que dice el mercado, y cuánto se movió desde que abrió */
 const mk=['Las casas le dan a <b>'+nF+' '+pct(pf)+'</b> y a '+nO+' '+(F?pct(po):(100-Math.round(100*pf))+'%')+(F?', y el empate '+pct(Math.max(0,1-L-V)):'')+'. O sea: de cada 10 juegos así, '+nF+' gana unos '+Math.round(10*pf)+'.'];
 const ab=pctDe(x.q&&x.q.ab,F), ah=pctDe(x.q,F);
 /* el movimiento sale de las dos cuotas con la misma cuenta; el de ahora es el mismo % de arriba */
 if(ab&&ah){ const m=Math.round(100*(ah[fav]-ab[fav])), a0=pf-m/100, a1=pf;
  if(ab[otro]>ab[fav]) mk.push('Abrió con '+nO+' de favorito ('+pct(ab[otro])+'). El precio cambió de lado: casi siempre es por una baja o una noticia.');
  else if(Math.abs(m)>=3) mk.push('Abrió en '+pct(a0)+' y ahora está en '+pct(a1)+': se movió '+Math.abs(m)+' puntos '+(m>0?'hacia '+nF:'hacia '+nO)+'. Cuando se mueve así, casi siempre hay una baja o una noticia detrás.');
  else mk.push('Casi no se ha movido desde que abrió ('+pct(a0)+').'); }
 pasos.push({t:'Lo que dice el mercado',l:mk});
 /* 5 · tu Modelo OVA (segunda opinión, de la liga) */
 if(s){ const mF=s.modelo[fav==='l'?0:2]; pasos.push({t:'Lo que dice tu Modelo OVA',l:['Con su propia fórmula le da a '+nF+' <b>'+pct(mF)+'</b>. '+(s.coinciden?(s.dif<=5?'Dice lo mismo que el mercado: dos caminos distintos llegan al mismo lado.':'Ve al mismo favorito, pero con '+s.dif+' puntos de diferencia.'):'Ve favorito a '+nO+'. Puede que no sepa de una baja: cuando no cuadran, manda el precio (medido).')]}); }
 /* la conclusión */
 /* en la conclusión sí entran las bajas, y primero: son lo que más mueve un precio */
 const BJ=/le falta|no arranca con|sale sin/, lado=k=>((x.i&&x.i.rz)||[]).filter(r=>r.a===k).sort((a,b)=>(BJ.test(b.t)?1:0)-(BJ.test(a.t)?1:0)), cF=lado(fav).slice(0,2).map(r=>esc(r.t)), cO=lado(otro)[0];   /* las bajas de los DOS lados: si al favorito también le falta alguien, eso es lo que le puede salir mal */
 let fin=(pf<0.5?'Nadie llega a 50%: '+nF+' es el que más sale ('+pct(pf)+'), pero no gana la mayoría de las veces.':pf<0.55?'Es un juego parejo: '+nF+' sale apenas de favorito ('+pct(pf)+') y falla casi la mitad de las veces.':nF+' es el favorito ('+pct(pf)+')'+(cF.length?' porque '+LISTA(cF):'')+'.');
 if(cO) fin+=' Lo que le puede salir mal: '+esc(cO.t)+'.';
 const d=x.d, j=d&&(d.va||d.casi); fin+=j?' La jugada que escoge OVA: <b>'+claro(j,g)+'</b> ('+pct(j.p)+').':' Ninguna jugada se sostiene a buen precio: mejor mirarlo que jugarlo.';
 return {fav,pf,pasos,fin,nota:'El % sale del precio del mercado, que es lo que más acierta. Estos pasos explican por qué el mercado lo ve así: no le suman ni le quitan.'};
}
function explicadoHtml(g,x,s){
 const e=explicar(g,x,s); if(!e) return '';
 return `<section class="sec xp"><h2>El partido, explicado</h2><ol class="xpL">${e.pasos.map((p,n)=>`<li><b class="xpT"><i>${n+1}</i>${p.t}</b>${p.l.map(t=>`<p>${t}</p>`).join('')}</li>`).join('')}</ol><div class="xpF"><b>La conclusión</b><p>${e.fin}</p></div><p class="xpN">${e.nota}</p></section>`;
}
const API={explicar,explicadoHtml,golesDe,golesHtml,enKalshi,porque,delModelo,comoVa,breve,respuesta,ladoDe,LADOS,costo,conDiez,nota,cuenta,comoVas,combinada,segunda,MEDIDO,juntar,hasta,cuando,quienes};
root.OVAUno=API; if(nodo) module.exports=API;
if(!root.document||!root.document.getElementById('uno')) return;

/* =============== pantalla =============== */
const $=i=>document.getElementById(i), LIGA='https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/liga/liga.json', FRESCO=5*6e4;
const leer=(k,d)=>{ try{ const j=JSON.parse(localStorage.getItem(k)); return j&&typeof j==='object'&&Array.isArray(j)===Array.isArray(d)?j:d; }catch(e){ return d; } };
const poner=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); return true; }catch(e){ return false; } };
const S={v:'hoy',fdep:'',abre:null,desde:0,scan:leer('uno_scan_v1',{}),busca:'',fallo:false,dia:0,dep:'',liga:'',dj:{},det:{},lg:null,lgT:0,picks:leer('uno_picks_v1',[]).filter(vale),guia:!leer('uno_guia_v1',{}).vista,rec:leer('uno_rec_v1',null),recT:0,comb:{},resp:false,
 viejas:{},vj:{},lin:{},kal:{},vT:0,vB:0,vMal:false,ocupado:false};
const logo=e=>e.logo?`<img src="${esc(e.logo)}" alt="" loading="lazy">`:'<i class="sl"></i>';
const plano=h=>{ const t=document.createElement('textarea'); t.innerHTML=h; return t.value; };
let tA=0; const aviso=t=>{ const e=$('aviso'); e.textContent=t; e.className='on'; clearTimeout(tA); tA=setTimeout(()=>{ e.className=''; },2800); };
/* la ficha: p = lo que sale, c = lo que cuesta en centavos (null si no hay precio), k = color del centro */
const ficha=(p,c,k,g)=>`<div class="fi ${k||''} ${g?'gr':''}" role="img" aria-label="Sale ${pct(p)}${c==null?', sin precio':', cuesta '+Math.round(c)+' centavos'}"><div><b>${pct(p)}</b>${g?'<span>sale</span>':''}</div><i></i><div><b>${c==null?'—':Math.round(c)+'¢'}</b>${g?'<span>'+(c==null?'sin precio':'cuesta')+'</span>':''}</div></div>`;
const lista=l=>'<ul class="li">'+l.map(t=>'<li>'+t+'</li>').join('')+'</ul>';
const nada=(t,s,b)=>`<div class="va"><b>${t}</b>${s?`<p>${s}</p>`:''}${b||''}</div>`;

/* ---------- guardar ---------- */
const idDe=(key,lado,l)=>key+'|'+lado+(l==null?'':l), tengo=(key,lado,l)=>S.picks.find(p=>p.id===idDe(key,lado,l)&&p.res==null);
function guardar(g,o){
 const id=idDe(g.key,o.lado,o.l), ya=S.picks.findIndex(p=>p.id===id&&p.res==null);
 if(ya>=0){ S.picks.splice(ya,1); delete S.comb[id]; poner('uno_picks_v1',S.picks); aviso('Quitada de Mis picks'); return; }
 S.picks.unshift({id,key:g.key,dep:g.dep,ts:g.ts,liga:g.liga,par:quienes(g),t:o.t,lado:o.lado,l:o.l==null?null:o.l,p:Math.round(o.p*1000)/1000,c:o.c==null?null:Math.round(o.c),kal:!!o.kal,app:!!o.app,cuando:o.cuando||'antes',anot:Date.now(),res:null}); S.picks=S.picks.slice(0,600);
 aviso(poner('uno_picks_v1',S.picks)?'Guardada: '+o.t:'No se pudo guardar en este teléfono');
}
const boton=(g,j,app,gr)=>{ const z=ladoDe(j); if(!z) return ''; const ya=tengo(g.key,z[0],z[1]); return `<button type="button" class="${gr===2?'bt':gr?'bt pr':'mas'}${ya?' ya':''}" data-a="guarda" data-k="${esc(g.key)}" data-l="${z[0]}" data-n="${z[1]==null?'':z[1]}" data-app="${app?1:''}" aria-label="${ya?'Quitar de':'Guardar en'} Mis picks">${gr===2?(ya?'Guardada':'Guardar pick'):gr?(ya?'Guardada en Mis picks':'Guardar en Mis picks'):ya?'✓':'+'}</button>`; };

/* ---------- Hoy ---------- */
function vigentes(){ const x=S.scan.x, t=Date.now(); return x&&x.todas?x.todas.filter(z=>z.g.ts>t):[]; }
async function buscar(fuerza){
 if(S.busca||(!fuerza&&S.scan.t&&S.scan.x&&S.scan.x.jg&&Date.now()-S.scan.t<FRESCO)) return;   /* un escaneo de antes del 19-dic-2026 no trae la lista de juegos: se lee otra vez */ S.busca='Buscando los juegos…'; S.fallo=false; pintaSi('hoy');
 try{ const x=await C.mejorDeTodas(24,t=>{ S.busca=t; const e=$('paso'); if(e) e.textContent=t; });
  (S.scan.x&&S.scan.x.todas||[]).forEach(z=>{ S.viejas[z.g.key]=z; }); S.scan={t:Date.now(),x:{juegos:x.juegos,con:x.con,ve:x.ve,hembra:x.hembra?{g:x.hembra.g,j:x.hembra.j}:null,hembras:x.hembras||0,todas:x.r?x.r.todas.map(z=>({g:z.g,j:z.j,once:z.once,eq:z.eq||null})):[],jg:Object.values(x.jg||{}).map(z=>({g:z.g,gan:z.gan,em:z.em,val:z.val}))}}; poner('uno_scan_v1',S.scan); }catch(e){ S.fallo=true; }
 S.busca=''; pintaSi('hoy'); pintaSi('juegos');
}
const infoDe=z=>({dep:z.g.dep,ts:z.g.ts,once:z.once});
function dinero(j,g){ if(!j.kal) return `<p class="ch">Kalshi no la vende ahora. El precio es el de la casa. No pagues más de ${j.tope}¢.</p>`; const d=conDiez(j.c,true), k=enKalshi(g,j); return `${k?`<p class="ck">En Kalshi compra el <b>${k.s}</b> de «${esc(k.m)}».</p>`:''}<p class="ch"><b>No pagues más de ${j.tope}¢.</b> Con $10 compras ${d.n} contratos: si sale cobras $${d.cobra}, si falla pierdes $${d.gasta.toFixed(2)}.</p>`; }
function filaJ(z,et){ const r=respuesta(z.j,infoDe(z),false,Date.now()); return `<div class="fl"><button type="button" class="ir" data-a="abre" data-k="${esc(z.g.key)}">${ficha(z.j.p,z.j.c,r.k)}<span class="tx">${et?`<em>${et}</em>`:''}<b>${z.j.n}</b><span>${esc(quienes(z.g))}</span><span>${esc(z.g.liga)}, ${esc(cuando(z.g.ts,Date.now()))}</span></span></button>${boton(z.g,z.j,true)}</div>`; }
/* la hembra del día: aparte, con su aviso. Se juega poco */
/* lo que lleva la hembra con juegos de verdad (el robot guarda todas las que salen antes de empezar) */
const hemRec=()=>{ const s=S.rec&&S.rec.hembra; return s&&s.n?`<p><b>Con juegos de verdad:</b> ganaron ${s.si} de ${s.n}, se esperaban ${s.esp.toFixed(1)}. ${esc(comoVa(s)||'Con menos de 10 todavía no se sabe.')}</p>`:''; };
function hembra(){
 const x=S.scan.x, z=x&&x.hembra; if(!x) return ''; let h='<section class="sec"><h2>La hembra del día</h2>';
 if(!z||z.g.ts<Date.now()||diaH(z.g.ts)!==diaH(Date.now())) return h+'<p>Hoy no hay ninguna: ningún no favorito de 40 a 50% está a buen precio en Kalshi. En fútbol no se busca: el no favorito casi nunca llega a 40% por el empate.</p>'+hemRec()+'</section>';
 const j=z.j, d=conDiez(j.c,true); return h+`<p>El no favorito que sale ${pct(j.p)} y Kalshi vende a ${Math.round(j.c)}¢, su precio o menos. Paga más que el favorito, pero <b>falla más de la mitad de las veces</b>: pon la mitad de lo normal.</p><div class="ls"><div class="fl"><button type="button" class="ir" data-a="abre" data-k="${esc(z.g.key)}">${ficha(j.p,j.c,'es')}<span class="tx"><b>${j.n}</b><span>${esc(quienes(z.g))}</span><span>${esc(z.g.liga)}, ${esc(cuando(z.g.ts,Date.now()))}</span></span></button>${boton(z.g,j,false)}</div></div><p>Con $5 compras ${conDiez(j.c,true,5).n} contratos: si gana cobras $${conDiez(j.c,true,5).cobra}. Medido: a esta altura el precio no exagera (NBA, NHL, NFL y MLB). Por debajo de 40% sí, por eso nunca te doy una más larga.</p>${hemRec()}</section>`;
}
function medida(){ return `<section class="sec"><h2>Cuánto acierta esta regla</h2><p>La probé con juegos ya jugados, usando solo lo que se sabía antes de cada uno.</p><table><thead><tr><th>Deporte</th><th>Jugadas</th><th>Decía</th><th>Salió</th></tr></thead><tbody>${MEDIDO.map(m=>`<tr><td>${m[0]}</td><td>${m[1].toLocaleString('es-US')}</td><td>${Math.round(m[2])}%</td><td><b>${Math.round(m[3])}%</b></td></tr>`).join('')}</tbody></table><p>El % es de fiar: cuando dice 65, salen unas 65. Eso no quiere decir ganancia segura, porque el precio de Kalshi ya trae casi lo mismo.</p></section>`; }
const NOMD={fut:'Fútbol',nba:'NBA',nhl:'NHL',nfl:'NFL',mlb:'MLB'}, TIPO={gana:'Ganador',doble:'Gana o empata',total:'Más/Menos del juego',ambos:'Ambos anotan',t1:'Gol en el 1er tiempo',equipo:'Goles o puntos de un equipo',hand:'Hándicap'};
function record(){
 const R=S.rec; if(!R||!R.todo) return ''; const fila=(n,s)=>s&&s.n?`<tr><td>${n}</td><td>${s.n}</td><td>${s.esp.toFixed(1)}</td><td><b>${s.si}</b></td></tr>`:'', desde=new Date(R.desde).toLocaleDateString('es-US',{day:'numeric',month:'long'});
 let h=`<section class="sec" id="record"><h2>Su récord con juegos de verdad</h2><p>Desde el ${esc(desde)}, la app guarda sola la jugada que da justo antes de cada juego y la califica cuando termina. Nadie la toca.</p>`;
 if(!R.todo.n) h+=`<p><b>Todavía no termina ninguna.</b> ${R.abiertos?R.abiertos+(R.abiertos===1?' está por jugarse.':' están por jugarse.'):'La primera se guarda una hora antes del próximo juego.'}</p>`;
 else h+=`<table><thead><tr><th></th><th>Jugadas</th><th>Esperaba</th><th>Acertó</th></tr></thead><tbody>${Object.keys(NOMD).map(d=>fila(NOMD[d],R.dep&&R.dep[d])).join('')}${fila('Todas',R.todo)}${fila('La mejor de cada día',R.mejor)}${fila('Solo las de punto verde',R.verde)}${fila('La ◆ Equilibrada (aparte)',R.equi)}${fila('La que más sale (aparte)',R.mas)}${fila('Las buenas, pero caras (aparte)',R.caro)}${R.fil?fila('Con los tres de acuerdo',R.fil.si)+fila('Dividido entre los agentes',R.fil.div)+fila('Las que paró el agente 2',R.fil.es):''}${fila('El pick del agente 1 (aparte)',R.agente)}${fila('La hembra (aparte)',R.hembra)}</tbody></table><p>${esc(comoVa(R.todo)||'Con menos de 10 terminadas todavía no se puede decir si va bien o mal.')}${R.abiertos?' Por jugarse: '+R.abiertos+'.':''}</p>`;
 /* por tipo de jugada y por tramo de % (19-dic-2026): para ver con juegos de verdad qué clase de jugada cumple. Cada fila opina solo con 10 o más */
 const tt=R.tipo&&Object.keys(TIPO).filter(k=>R.tipo[k]&&R.tipo[k].n), tr=(R.tramo||[]).filter(x=>x.n), op=breve;
 const tb=(t,l)=>`<h3>${t}</h3><table><thead><tr><th></th><th>Jugadas</th><th>Esperaba</th><th>Acertó</th><th>Cómo va</th></tr></thead><tbody>${l.map(x=>`<tr><td>${x[0]}</td><td>${x[1].n}</td><td>${x[1].esp.toFixed(1)}</td><td><b>${x[1].si}</b></td><td>${op(x[1])}</td></tr>`).join('')}</tbody></table>`;
 const pt=R.todo.n&&((tt&&tt.length)||tr.length)?`<details class="sec"><summary>Por tipo de jugada y por %</summary>${tt&&tt.length?tb('Por tipo de jugada',tt.map(k=>[TIPO[k],R.tipo[k]])):''}${tr.length?tb('Por el % con que salió',tr.map(x=>[Math.round(100*x.de)+(x.de>=0.75?'% o más':'-'+Math.round(100*x.de+5)+'%'),x])):''}<p>Con pocas jugadas la suerte manda: mira estas filas cuando pasen de 30.</p></details>`:'';
 const vl=(R.ult||[]).length?`<details class="sec"><summary>Las últimas que terminaron</summary><div class="ls">${R.ult.map(p=>`<div class="fl"><div class="ir">${ficha(p.p,p.c,p.res?'si':'ma')}<span class="tx"><b>${esc(p.t)}</b><span>${esc(p.par)}</span><span>${p.res?'Acertó':'Falló'}, terminó ${esc(p.fin||'')}</span></span></div></div>`).join('')}</div></details>`:'';
 return h+'</section>'+pt+vl;
}
/* ---------- Hoy (19-dic-2026: la pantalla de entrada de OVA, todos los deportes juntos) ----------
   Arriba la jugada del día (la más probable de 70¢ o menos que se sostiene); debajo TODOS los juegos de las próximas 24 h por hora, cada uno con sus 3 picks:
   G = ganador (lado con más %), S = la más segura (la regla de siempre), V = la de valor (Kalshi, 40%+, valor 1.05-1.15). Arriba se filtra por deporte. */
const DEPS=[['','Todos'],['fut','Fútbol'],['nba','NBA'],['nhl','NHL'],['nfl','NFL'],['mlb','MLB']];
const lugar=g=>g.dep==='fut'?g.liga:NOMD[g.dep]||g.liga;
function chipsDep(deps){ return `<div class="chs" role="group" aria-label="Deporte">${DEPS.filter(d=>!d[0]||deps.has(d[0])).map(d=>`<button type="button" class="${S.fdep===d[0]?'on':''}" aria-pressed="${S.fdep===d[0]}" data-a="fdep" data-n="${d[0]}">${d[1]}</button>`).join('')}</div>`; }
/* un juego en la lista de Hoy (ajustado el 19-dic-2026 con el video de Osvaldo en su iPhone): a la derecha el favorito y su % (la G),
   debajo solo lo que hay: S si una jugada se sostiene, V si hay valor. Sin «ninguna se sostiene» ni la G repetida en una ficha */
function filaHoy(z,s,t){
 const g=z.g, gan=z.gan, r=s?respuesta(s.j,infoDe(s),false,t):null, nm=gan?String(gan.n).replace(/^Gana\s+/,''):'', bajo=gan&&g.dep==='fut'&&gan.p<0.5;
 const ch=(s?`<span class="c s ${r.k}"><i>★</i>${claro(s.j,z.g)} ${pct(s.j.p)}${r.k==='es'?' · espera':''}</span>`:'')+(z.val?`<span class="c v"><i>V</i>${z.val.n} ${pct(z.val.p)} a ${Math.round(z.val.c)}¢</span>`:'');
 return `<button type="button" class="jh${s?' con':''}" data-a="abre" data-k="${esc(g.key)}"><span class="jl">${esc(lugar(g))} · ${esc(hora(g.ts))}</span><span class="jt"><b>${esc(quienes(g))}</b>${gan?`<span class="fv"><em>${pct(gan.p)}</em><small>${bajo?'favorito ':''}${nm}</small></span>`:''}</span>${ch?`<span class="pk">${ch}</span>`:''}</button>`;
}
/* el día de Houston de un momento, para separar Hoy y Mañana en la lista */
const diaH=ts=>new Date(ts-6*36e5).toISOString().slice(0,10);
function vistaHoy(){
 const x=S.scan.x, t=Date.now(), dep=S.fdep, act=S.busca?`<p class="paso" aria-live="polite"><i></i><span id="paso">${esc(S.busca)}</span></p>`:'';
 let h=S.guia?guia():''; if(!x) return h+(S.busca?`<div class="cab"><div class="fi gr pen" aria-hidden="true"><div></div><i></i><div></div></div><h1>Pensando la jugada</h1>${act}<p>Leo los precios de todos los deportes, cómo llega cada equipo y quién falta. Tarda cerca de medio minuto.</p></div>`:nada('No pude leer los juegos','Revisa la conexión y prueba otra vez.','<button type="button" class="bt pr" data-a="busca">Probar otra vez</button>'));
 const vg=vigentes(), todos=(x.jg||[]).filter(z=>z.g.ts>t), deps=new Set(todos.map(z=>z.g.dep).concat(vg.map(z=>z.g.dep))); if(dep&&!deps.has(dep)) S.fdep='';
 const D=S.fdep, l0=vg.filter(z=>!D||z.g.dep===D), hoyD=diaH(t), lh=l0.filter(z=>diaH(z.g.ts)===hoyD), l=lh.length?lh:l0, manana=!lh.length&&l0.length, jg=todos.filter(z=>!D||z.g.dep===D).sort((a,b)=>a.g.ts-b.g.ts||(a.g.key<b.g.key?-1:1)), r=C.escoger(l.map(z=>({g:z.g,j:z.j,once:z.once,eq:z.eq||null})),true), nom=D?' de '+(DEPS.find(d=>d[0]===D)||['',''])[1]:'';
 h+=chipsDep(deps);
 if(!r) h+=`<div class="hero no"><p class="su">La jugada del día${esc(nom)}</p><h1>Hoy no hay jugada</h1><p class="rs">${jg.length?`Miré ${jg.length===1?'1 juego':jg.length+' juegos'}${esc(nom)} de las próximas 24 horas y ninguno tiene una jugada que salga 55% o más, a buen precio y con razones. Dejarlo pasar también cuenta.`:'No hay juegos con cuota en las próximas 24 horas. Mira los otros días en Más.'}</p>${act}</div>`;
 else{ const m=r.mejor, j=m.j, q=respuesta(j,infoDe(m),false,t);
  h+=`<article class="hero ${q.k}"><p class="su">${manana?'Hoy ya no queda: la de mañana':'La jugada del día'}${esc(nom)}</p><div class="hr">${ficha(j.p,j.c,q.k)}<div class="tx"><h1>${claro(j,m.g)}</h1><span>${esc(quienes(m.g))}</span><span>${esc(lugar(m.g))}, ${esc(cuando(m.g.ts,t))}</span></div></div>${t-S.scan.t>FRESCO?`<p class="vi2">Precio de las ${esc(hora(S.scan.t))}. Puede haber cambiado: <button type="button" class="lk" data-a="busca">Actualizar</button></p>`:''}<div class="re ${q.k}"><b>${esc(q.t)}</b><p>${esc(q.s)}</p></div><div class="bts"><button type="button" class="bt pr" data-a="abre" data-k="${esc(m.g.key)}">Ver por qué</button>${boton(m.g,j,true,2)}</div>${act}</article>`; }
 const sd=k=>vg.find(y=>y.g.key===k)||null;
 /* solo los de HOY (19-dic-2026, Osvaldo: «¿por qué me pone los de mañana?»): el escaneo mira 24 h y de tarde ya agarra mañana; esos van detrás de un botón. Si hoy ya no queda ninguno, salen los de mañana con su título */
 const jgH=jg.filter(z=>diaH(z.g.ts)===hoyD), jgM=jg.filter(z=>diaH(z.g.ts)!==hoyD), ver1=jgH.length?jgH:jgM, nS=l=>l.filter(z=>sd(z.g.key)).length;
 const tit=jgH.length?'Hoy':'Hoy ya no quedan juegos · mañana';
 h+=`<section class="sec"><h2>Los juegos${esc(nom)}</h2><p class="ley">A la derecha, el favorito (G). <b class="lS">★</b> la que escoge OVA · <b class="lV">V</b> la de valor, cuando hay.</p>${ver1.length?`<h3 class="dia">${tit} · ${ver1.length===1?'1 juego':ver1.length+' juegos'}${nS(ver1)?', '+nS(ver1)+' con ★':''}</h3><div class="lj">${ver1.map(z=>filaHoy(z,sd(z.g.key),t)).join('')}</div>${jgH.length&&jgM.length?`<button type="button" class="bt otro" data-a="manana">Ver los de mañana ›</button>`:''}`:`<p>${x.jg?'Ningún juego con cuota todavía.':'Toca Actualizar para leer los juegos con la versión nueva.'}</p>`}</section>`;
 h+=`<p class="pie">${S.fallo?'No pude actualizar: revisa la conexión. ':''}Mirado a las ${esc(hora(S.scan.t))}: ${x.juegos} juegos, ${x.con} con cuota. <button type="button" class="lk" data-a="busca">Actualizar</button></p>`; return h+hembra();
}
/* ---------- Más: otros días, las apps de cada deporte, el récord y cómo se usa ---------- */
const APPS=[['futbol.html','Fútbol'],['nba.html','NBA'],['nhl.html','NHL'],['nfl.html','NFL'],['index.html','MLB'],['tenis.html','Tenis']];
function vistaMas(){
 const ini=leer('uno_inicio_v1',{}).hoy===1?'hoy':'hub';
 return `<h1 class="ti">Más</h1><section class="sec"><div class="me"><button type="button" data-a="vista" data-v="juegos"><b>Otros días</b><span>Los juegos de los próximos 5 días, por deporte y liga</span></button><a href="herramientas.html"><b>Herramientas</b><span>La liga de modelos, el escáner y lo medido</span></a></div></section>
<section class="sec"><h2>Las apps de cada deporte</h2><p>Todo el análisis a fondo: tu Modelo OVA, Jugadores, primer tiempo, periodos, posiciones y la liga.</p><div class="ap">${APPS.map(a=>`<a href="${a[0]}">${a[1]}</a>`).join('')}</div></section>
<section class="sec"><h2>Al abrir OVA</h2><div class="chs" role="group" aria-label="Al abrir OVA"><button type="button" class="${ini==='hoy'?'on':''}" aria-pressed="${ini==='hoy'}" data-a="inicio" data-n="hoy">Empieza en Hoy</button><button type="button" class="${ini==='hub'?'on':''}" aria-pressed="${ini==='hub'}" data-a="inicio" data-n="hub">El inicio de antes</button></div><p><a href="hub.html?apps=1">Ver el inicio de antes ahora</a></p></section>
${record()}${medida()}<section class="sec"><button type="button" class="bt" data-a="guia">Cómo se usa</button></section>`;
}

/* ---------- Juegos ---------- */
async function cargarDia(n){
 const k=T.diaJuego(Date.now()+n*864e5), d=S.dj[n]; if(d&&d.k===k&&(d.carga||Date.now()-d.t<6e5)) return; const o=S.dj[n]={k,t:Date.now(),carga:true,l:d&&d.k===k?d.l:[],mal:false}; pintaSi('juegos'); let bien=0; const m={};
 await C.enFila(C.LIGAS.slice(),6,async l=>{ const j=await C.pedir(C.url.dia(l,k)); bien++; T.leerJuegos(j,l).forEach(g=>{ if(!g.anulado) m[g.key]=g; }); });
 o.carga=false; o.mal=!bien; if(bien) o.l=Object.values(m).sort((a,b)=>a.ts-b.ts||(a.key<b.key?-1:1)); if(!bien) o.t=0; pintaSi('juegos');
}
const REC='https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/uno/uno.json';
async function cargarRec(){ if(S.rec&&Date.now()-S.recT<6e5) return; try{ S.rec=await C.pedir(REC+'?v='+Math.floor(Date.now()/3e5)); S.recT=Date.now(); poner('uno_rec_v1',S.rec); }catch(e){} pintaSi('hoy'); pintaSi('mis'); pintaSi('mas'); alRecord(); }
async function cargarLiga(){ if(S.lg&&Date.now()-S.lgT<6e5) return S.lg; try{ S.lg=await C.pedir(LIGA+'?v='+Math.floor(Date.now()/3e5)); S.lgT=Date.now(); }catch(e){} return S.lg; }
const tenis=n=>((S.lg&&S.lg.proximos)||[]).filter(x=>x.dep==='tenis'&&x.ts>Date.now()&&dias(x.ts,Date.now())===n&&x.p>0);
function filaG(g){
 const z=vigentes().find(y=>y.g.key===g.key)||(g.st==='pre'?S.viejas[g.key]||((S.scan.x&&S.scan.x.todas)||[]).find(y=>y.g.key===g.key):null), ve=S.scan.x&&S.scan.x.ve&&S.scan.x.ve[g.key], r=z?respuesta(z.j,infoDe(z),false,Date.now()):null, p=par(g), fin=g.st==='post', vivo=g.st==='in';
 return `<button type="button" class="ju" data-a="abre" data-k="${esc(g.key)}"><time>${vivo?'<b>En vivo</b>':fin?'Final':g.ts<Date.now()?'Por empezar':esc(hora(g.ts))}</time><span class="eqs">${p.map(e=>`<span>${logo(e)}<b>${esc(e.c)}</b>${fin||vivo?`<em>${e.sc}</em>`:''}</span>`).join('')}</span>${r?`<span class="ve">${ficha(z.j.p,z.j.c,r.k)}<small>${z.j.n}</small></span>`:`<span class="ve"><small>${ve==='no'&&g.st==='pre'?'No hay jugada':ve==='sin'&&g.st==='pre'?'Sin cuota':''}</small></span>`}</button>`;
}
function vistaJuegos(){
 const d=S.dj[S.dia]||{l:[],carga:true}, tn=tenis(S.dia), deps=['fut','nba','nhl','nfl','mlb'].filter(k=>d.l.some(g=>g.dep===k)).concat(tn.length?['ten']:[]); if(S.dep&&!deps.includes(S.dep)&&!d.carga) S.dep='';
 const dep=S.dep, ls=d.l.filter(g=>!dep||g.dep===dep), ligas=[...new Set(ls.filter(g=>g.dep==='fut').map(g=>g.liga))]; if(S.liga&&!ligas.includes(S.liga)&&!d.carga) S.liga=''; const v=ls.filter(g=>!S.liga||g.liga===S.liga), gr={}; v.forEach(g=>{ (gr[g.liga]=gr[g.liga]||[]).push(g); });
 const chip=(on,a,t)=>`<button type="button" class="${on?'on':''}" aria-pressed="${on}" ${a}>${t}</button>`, nom={fut:'Fútbol',nba:'NBA',nhl:'NHL',nfl:'NFL',mlb:'MLB',ten:'Tenis'};
 let h=`<button type="button" class="vl" data-a="vista" data-v="mas">‹ Más</button><h1 class="ti">Otros días</h1><div class="chs" role="group" aria-label="Día">${[0,1,2,3,4].map(n=>chip(S.dia===n,`data-a="dia" data-n="${n}"`,n===0?'Hoy':n===1?'Mañana':esc(mas(new Date(Date.now()+n*864e5).toLocaleDateString('es-US',{weekday:'short',day:'numeric'}))))).join('')}</div>`;
 if(deps.length>1) h+=`<div class="chs" role="group" aria-label="Deporte">${chip(!dep,'data-a="dep" data-n=""','Todos')}${deps.map(k=>chip(dep===k,`data-a="dep" data-n="${k}"`,nom[k])).join('')}</div>`;
 if(ligas.length>1&&(!dep||dep==='fut')) h+=`<label class="sl2">Liga o copa<select id="liga"><option value="">Todas</option>${ligas.map(n=>`<option${n===S.liga?' selected':''}>${esc(n)}</option>`).join('')}</select></label>`;
 const orden=Object.keys(gr).sort((a,b)=>gr[a][0].ts-gr[b][0].ts); h+=orden.filter(()=>dep!=='ten').map(n=>`<section class="sec"><h2>${esc(n)}</h2><div class="ls">${gr[n].map(filaG).join('')}</div></section>`).join('');
 if(tn.length&&!S.liga&&(!dep||dep==='ten')) h+=`<section class="sec"><h2>Tenis</h2><p>Aquí solo va el % del modelo de OVA: no leo precio ni razones. <a href="tenis.html">Más en OVA Tenis</a>.</p><div class="ls">${tn.map(x=>`<div class="fl"><div class="ir">${ficha(x.p,null,'no')}<span class="tx"><b>Gana ${esc(x.pick==='L'?x.local:x.visita)}</b><span>${esc(x.local)} – ${esc(x.visita)}</span><span>${esc(hora(x.ts))}</span></span></div></div>`).join('')}</div></section>`;
 if(!v.length&&!(tn.length&&(!dep||dep==='ten'))) h+=d.carga?nada('Buscando los juegos…'):d.mal?nada('No pude leer los juegos','Revisa la conexión y prueba otra vez.','<button type="button" class="bt pr" data-a="redia">Probar otra vez</button>'):nada('No hay juegos ese día','Toca otro día arriba.'); return h;
}

/* ---------- un juego ---------- */
const buscaG=k=>{ const z=vigentes().find(y=>y.g.key===k); let g=S.vj[k]; if(!g) for(const n in S.dj){ const y=S.dj[n].l.find(q=>q.key===k); if(y){ g=y; break; } } const w=((S.scan.x&&S.scan.x.jg)||[]).find(y=>y.g.key===k); return g||(z&&z.g)||(S.det[k]&&S.det[k].g)||(w&&w.g)||null; };   /* w: los juegos de Hoy sin S no abrían al tocarlos (22-dic-2026) */
/* lo leído al abrir un juego es más nuevo que lo de Hoy: se cambia ahí también (o se quita si ya no se sostiene) */
function al(k,x){ const l=S.scan.x&&S.scan.x.todas, n=l?l.findIndex(z=>z.g.key===k):-1; if(n<0||!x.js) return; if(x.d&&x.d.va) l[n]=Object.assign({},l[n],{j:x.d.va,once:x.i.once,eq:x.i.eq||null}); else l.splice(n,1); poner('uno_scan_v1',S.scan); }
async function cargarJuego(k,fuerza){
 const g=buscaG(k), d=S.det[k]; if(!g||g.st!=='pre'||(d&&(d.carga||(!fuerza&&Date.now()-d.t<9e4)))) return; const o=S.det[k]=Object.assign({},d,{g,carga:true,mal:false}); if(S.abre===k) pinta();
 try{ o.x=await C.juegoCompleto(g); o.t=Date.now(); al(k,o.x); }catch(e){ o.mal=true; o.t=0; } o.carga=false; if(S.abre===k) pinta(); await cargarLiga(); if(S.abre===k) pinta();
 if(!o.no){ try{ o.no=await C.noticiasDe(g); }catch(e){} o.noT=true; if(S.abre===k) pinta(); }
}
const barra=(l)=>`<div class="ba" aria-hidden="true">${l.map((x,n)=>`<i class="b${n}" style="flex:${Math.max(0.01,x[1]).toFixed(3)}"></i>`).join('')}</div><div class="bl">${l.map(x=>`<span><b>${pct(x[1])}</b>${esc(x[0])}</span>`).join('')}</div>`;
function racha(e,s){ if(!s||!s.ult.length) return ''; const r=s.rec||null, q=[]; if(s.pos) q.push(s.pos+'.º en la tabla'); if(r) q.push(r.join('-')+' en la temporada');
 return `<div class="rc"><h3>${logo(e)}${esc(e.c)}</h3>${q.length?`<p>${esc(q.join(', '))}</p>`:''}<div class="ul">${s.ult.slice(0,5).map(u=>{ const w=u.gf>u.gc?'g':u.gf<u.gc?'p':'e'; return `<span class="${w}"><b>${{g:'Ganó',p:'Perdió',e:'Empató'}[w]}</b>${u.gf}–${u.gc}</span>`; }).join('')}</div></div>`; }
/* ---------- un juego (19-dic-2026): los 3 picks, las fichas de colores y lo demás plegado ---------- */
function tresDe(js){ const gan=(js||[]).filter(j=>j.id==='L'||j.id==='V').sort((a,b)=>b.p-a.p)[0]||null, em=(js||[]).find(j=>j.id==='E'); return {gan,em:em?em.p:null,val:C.valorDel(js||[])}; }
/* el hándicap dicho como se compra en Kalshi (23-dic-2026, igual que partido.js): «Raptors no gana por 9 o más» en vez de «Wizards +8.5» */
function claro(j,g){ const m=/^([MP])([LV])$/.exec(j.id||''); if(!m||!(j.l>0)||!g||!g.h||!g.a) return j.n; const e=m[2]==='L'?g.h:g.a, r=m[2]==='L'?g.a:g.h, n=Math.ceil(j.l); return m[1]==='P'?esc(r.c)+' no gana por '+n+' o más':esc(e.c)+' gana por '+n+' o más'; }
const tp=(cls,l,lab,nm,der)=>`<div class="tp ${cls}"><i aria-hidden="true">${l}</i><span class="tx"><span class="tl">${lab}</span><b>${nm}</b></span><span class="tv">${der}</span></div>`;
const pc=(p,c)=>`<b>${pct(p)}</b>${c>0&&c<100?`<span>${Math.round(c)}¢</span>`:''}`;
function tresHtml(js,j,r,g){
 const t=tresDe(js), em=g.dep==='fut'&&t.gan&&t.gan.p<0.5&&t.em?` (empate ${pct(t.em)})`:'';
 return `<section class="tres" aria-label="Los 3 picks">${t.gan?tp('g','G',t.gan.p<0.5?'Favorito · no llega a 50%':'Ganador',t.gan.n+em,pc(t.gan.p,t.gan.c)):''}${j?tp('s '+r.k,'★','La de OVA · '+(r.k==='si'?'Sí':r.k==='es'?'Espera':'No'),claro(j,g),pc(j.p,j.c)):tp('s no','★','La de OVA','Ninguna se sostiene','')}${t.val?tp('v','V','De valor',t.val.n+(t.val.p<0.5?' · falla más de la mitad':''),pc(t.val.p,t.val.c)):tp('v nada','V','De valor','Ninguna ahora','<span>todo a su precio</span>')}</section>`;
}
/* quién falta, corto: los dos primeros */
function faltaCorta(x,F){ const l=[]; (x.falta||[]).forEach(y=>(y.l||[]).slice(0,2).forEach(z=>l.push(y.n+': '+C.faltaTxt(z)))); (x.fuera||[]).forEach(t=>l.push(t.replace(/\.+$/,''))); return l.length?l.slice(0,2).join('. '):F&&!x.i.once?'La alineación sale como 1 hora antes':''; }
/* las fichas de colores (de la propuesta B): a favor, en contra, cómo se pierde, quién falta y qué comprar */
function fichas(j,x,g){
 const it=[]; j.f.slice(0,3).forEach(z=>it.push(['fa','A favor',esc(punto(may(z.t)))])); j.k.slice(0,2).forEach(z=>it.push(['fc','En contra',esc(punto(may(z.t)))]));
 it.push(['fp','Se pierde si',`${j.pierde}. Falla cerca de ${10-Math.round(10*j.p)} de cada 10.`]); const fa=faltaCorta(x,g.dep==='fut'); if(fa) it.push(['fq','Quién falta',esc(punto(fa))]);
 const k=j.kal?enKalshi(g,j):null; it.push(['fk','En Kalshi',k?`Compra el <b>${k.s}</b> de «${esc(k.m)}». Hasta ${j.tope}¢.`:`Kalshi no la vende ahora. No pagues más de ${j.tope}¢.`]);
 return `<div class="fz">${it.map(z=>`<div class="${z[0]}"><b>${z[1]}</b><p>${z[2]}</p></div>`).join('')}</div>`;
}
/* tu Modelo OVA en una línea (lo de la liga) */
function modeloLinea(j,g,s){ if(!s) return ''; const md=j?delModelo(j,g,s):null; return `<p class="mo"><b>Tu Modelo OVA:</b> ${s.coinciden?(s.dif<=5?'coincide con el mercado.':'coincide en el favorito, pero lo ve '+s.dif+' puntos distinto.'):'no coincide: ve favorito al otro. Mira si hay una baja que no conoce.'}${md?' '+esc(punto(md.t)):''}</p>`; }
function detalle(g){
 const o=S.det[g.key]||{carga:true}, x=o.x, p=par(g), F=g.dep==='fut'; let h=`<button type="button" class="vl" data-a="cierra">‹ Volver</button><div class="en">${p.map(e=>`<div>${logo(e)}<b>${esc(e.c)}</b></div>`).join(`<span>${esc(cuando(g.ts,Date.now()))}<br>${esc(lugar(g))}</span>`)}</div>`;
 if(g.st!=='pre') return h+(g.st==='in'?detVivo(g):nada('Este juego ya terminó',esc(p[0].c+' '+p[0].sc+', '+p[1].c+' '+p[1].sc+'.')));
 if(g.ts<Date.now()-3e5) return h+nada('Este juego ya empezó','Búscalo en En vivo.','<button type="button" class="bt pr" data-a="vista" data-v="vivo">Ir a En vivo</button>');
 if(!x) return h+(o.mal?nada('No pude leer este juego','Revisa la conexión y prueba otra vez.','<button type="button" class="bt pr" data-a="rejuego">Probar otra vez</button>'):nada('Pensando la jugada…','Leo los precios, cómo llegan y quién falta.'));
 if(x.js){ const pr=id=>{ const z=x.js.find(y=>y.id===id); return z?z.p:null; }, L=pr('L'), V=pr('V'); if(L!=null&&V!=null) h+=`<section class="sec qg">${barra(F?[[g.h.c,L],['Empate',Math.max(0,1-L-V)],[g.a.c,V]]:[[g.a.c,V],[g.h.c,L]])}</section>`; }
 const d=x.d, j=d&&(d.va||d.casi), r=x.js?respuesta(j,x.i,!!(d&&!d.va&&d.casi),Date.now()):{k:'no',t:'Todavía no hay cuota',s:'Sin precio no se puede escoger. Vuelve más cerca de la hora.'}, s=segunda(S.lg,g);
 if(x.js) h+=tresHtml(x.js,j,r,g);
 h+=explicadoHtml(g,x,s);
 h+=`<div class="re ${r.k}"><b>${esc(r.t)}</b><p>${esc(r.s)}</p></div>`;
 if(j){ const nu=x.i&&x.i.eq?C.numerosDe(j,{eq:x.i.eq,dep:g.dep}):null; h+=`<h2 class="pq2">Por qué ${claro(j,g)}</h2>${fichas(j,x,g)}${modeloLinea(j,g,s)}<div class="bts">${boton(g,j,!!d.va,1)}</div>${nu&&nu.l.length?`<details class="sec"><summary>Los números de la jugada</summary><p class="nuP">De sus últimos 5. ✅ apoya, ⚠️ va en contra, 📊 es un dato. Medido: no cambian el acierto, el % ya los trae.</p><ul class="li nuL">${nu.l.map(z=>`<li><span aria-hidden="true">${MARCA[z.m]||'📊'}</span> ${esc(punto(may(z.t)))}</li>`).join('')}</ul></details>`:''}`; }
 else{ if(x.i&&x.i.rz.length) h+=`<h2 class="pq2">Lo que encontré</h2><div class="fz">${x.i.rz.slice(0,4).map(z=>`<div class="fq"><b>Dato</b><p>${esc(punto(mas(z.t)))}</p></div>`).join('')}</div>`; h+=modeloLinea(null,g,s); }
 h+=golesHtml(g,x);
 if(d){ const l=(j?[j]:[]).concat(d.otras).filter(y=>y.p>=0.2); h+=`<details class="sec"><summary>Todas las jugadas</summary><p>Toca + para guardar la que tú quieras.</p><div class="ls">${l.map(y=>`<div class="fl"><div class="ir">${ficha(y.p,y.c,y===j?r.k:'no')}<span class="tx"><b>${y.n}</b><span>${y===j?'La que escoge la app.':esc(mas(y.no||(j&&y.a===j.a?'se apoya en lo mismo y sale menos':'tiene menos razones')))+(y.kal?'':'. Precio de la casa')}${y===j?'':'.'}</span></span></div>${boton(g,y,y===j&&!!d.va)}</div>`).join('')}</div></details>`; }
 if(s){ const v=a=>F?[a[0],a[1],a[2]].map(pct).join(', '):[a[2],a[0]].map(pct).join(', '), n=F?g.h.c+', empate, '+g.a.c:g.a.c+', '+g.h.c; h+=`<details class="sec"><summary>Tu modelo en números</summary><table><thead><tr><th>${esc(n)}</th><th>${S.lg?'Acierta en la liga':''}</th></tr></thead><tbody><tr><td>Modelo OVA: <b>${v(s.modelo)}</b></td><td>${s.mod?pct(s.mod[0]/s.mod[1]):'—'}</td></tr><tr><td>Mercado: <b>${v(s.mercado)}</b></td><td>${s.mer?pct(s.mer[0]/s.mer[1]):'—'}</td></tr></tbody></table></details>`; }
 if(x.est){ const q=[x.est[F?0:1],x.est[F?1:0]], t=p.map((e,n)=>racha(e,q[n])).join(''); if(t) h+=`<details class="sec"><summary>Cómo llegan</summary><p>Sus últimos juegos, del más nuevo al más viejo.</p>${t}</details>`; }
 const fa=[]; (x.falta||[]).forEach(y=>(y.l||[]).slice(0,6).forEach(z=>fa.push('<b>'+esc(y.n)+'</b>, '+esc(C.faltaTxt(z))))); x.fuera.forEach(t=>fa.push(esc(t.replace(/\.\.$/,'.'))));
 h+=`<details class="sec"><summary>Quién falta</summary>${fa.length?lista(fa):`<p>${F&&!x.i.once?'Ningún titular fijo faltó en el último partido, o ESPN no tiene con qué comparar. La alineación de hoy sale como 1 hora antes.':'No veo ningún titular fuera.'}</p>`}</details>`;
 h+=`<details class="sec"><summary>Noticias</summary>${!o.noT?'<p>Buscando…</p>':!o.no?'<p>No pude leer las noticias.</p>':!o.no.length?'<p>ESPN no tiene nada de estos dos en los últimos 5 días.</p>':`<ul class="nw">${o.no.map(z=>`<li>${z.url?`<a href="${esc(z.url)}" target="_blank" rel="noopener">${esc(z.t)}</a>`:esc(z.t)}<span>${esc(mas(cuando(z.ts,Date.now())))}${z.baja?', habla de bajas':''}${z.en?', en inglés':''}</span></li>`).join('')}</ul>`}</details>`;
 return h+deDonde(g,x)+(x.js?`<p class="pie">Precios leídos a las ${esc(punto(hora(o.t)))} <button type="button" class="lk" data-a="rejuego">Leer otra vez</button></p>`:'')+`<a class="bt ap1" href="${{fut:'futbol',nba:'nba',nhl:'nhl',nfl:'nfl',mlb:'index'}[g.dep]}.html">Jugadores, primer tiempo y más: abre OVA ${esc(NOMD[g.dep]||'')}</a>`;
}
function deDonde(g,x){
 const q=x.q; if(!x.js||!q) return ''; const us=v=>C.dec(v,'us'), sg=v=>(v>0?'+':'')+v, F=g.dep==='fut', c=F?[[g.h.c,q.h],['Empate',q.d],[g.a.c,q.a]]:[[g.a.c,q.a],[g.h.c,q.h]], s=c.reduce((z,y)=>z+1/us(y[1]),0);
 return `<details class="sec"><summary>De dónde sale el %</summary><p>${esc(q.casa)} paga ${c.map(y=>esc(y[0])+' '+sg(y[1])).join(', ')}.</p><ol><li>Cada cuota se pasa a %: ${c.map(y=>(100/us(y[1])).toFixed(1)).join(' + ')} = ${(100*s).toFixed(1)}%.</li><li>Lo que pasa de 100 es lo que se queda la casa. Se reparte y queda en ${c.map(y=>(100/us(y[1])/s).toFixed(1)+'%').join(', ')}.</li>${F?'<li>Con esos % y la línea de goles saco cuántos goles se esperan de cada uno, y de ahí sale cada jugada.</li>':''}<li>Las razones explican la jugada. No le suben el %.</li></ol></details>`;
}

/* ---------- En vivo ---------- */
const vivos=()=>Object.values(S.vj).filter(g=>g.st==='in').sort((a,b)=>a.ts-b.ts||(a.key<b.key?-1:1)), CONR={fut:1,nba:1,mlb:1};
const calc=g=>{ const c=S.lin[g.key]; return CONR[g.dep]&&c&&c.lin?T.calcular(g,c.lin,S.kal[g.key]||null):null; };
async function ciclo(){
 if(S.ocupado||document.hidden||!(S.v==='vivo'||(S.abre&&S.vj[S.abre]&&S.vj[S.abre].st==='in'))) return; S.ocupado=true;
 try{ const t=Date.now(), k=T.diaJuego(t), todo=t-S.vB>24e4||S.vD!==k, ls=todo?C.LIGAS:C.LIGAS.filter(l=>Object.values(S.vj).some(g=>g.key.lastIndexOf('/')===l.k.length&&g.key.indexOf(l.k)===0&&(g.st==='in'||(g.st==='pre'&&g.ts-t<6e5)))); let bien=0; if(S.vD!==k){ S.vD=k; S.vj={}; }
  await C.enFila(ls.slice(),6,async l=>{ const j=await C.pedir(C.url.dia(l,k)); bien++; T.leerJuegos(j,l).forEach(g=>{ S.vj[g.key]=g; }); }); S.vMal=ls.length>0&&!bien; if(bien||!ls.length){ S.vT=Date.now(); if(todo&&bien) S.vB=t; } pintaVivo();
  await C.enFila(vivos(),5,async g=>{ const c=S.lin[g.key]; if(!c||(Date.now()-c.t>2e4&&(CONR[g.dep]||!c.lin||!c.lin.pre))){ try{ const j=await C.pedir(C.url.linea(g)), l=g.dep==='fut'?R.leerLineas(j):R.leer2(j); if(!l.pre&&c&&c.lin&&c.lin.pre) l.pre=c.lin.pre; S.lin[g.key]={t:Date.now(),lin:l}; }catch(e){ S.lin[g.key]={t:Date.now(),lin:c?c.lin:null}; } } const q=await C.callado(C.kalshi(g)); S.kal[g.key]=q; });
 }catch(e){ S.vMal=true; } S.ocupado=false; pintaVivo(); calificarTodo();
}
/* NHL y NFL: sin reloj medido, solo lo que hay: el favorito de antes con su % y lo que Kalshi cobra ahora por él */
function mercadoV(g){
 const l=S.lin[g.key]&&S.lin[g.key].lin, P=l&&l.pre, k=S.kal[g.key], K=root.OVAKalshiVivo; if(!P||P.L==null) return 'Solo el marcador: para este deporte no tengo reloj medido.';
 const L=P.L>=0.5, e=L?g.h:g.a, q=k&&K?K.precio(k,L?'L':'V'):null;
 return `Antes del juego, <b>${esc(e.c)}</b> salía ${pct(L?P.L:1-P.L)}.${q?` En Kalshi ahora cuesta <b>${q.c}¢</b>.`:''} No tengo reloj medido para ${esc(g.liga)}: lo de Kalshi es lo que el mercado cree que le queda.`;
}
const tanteo=g=>par(g).map(e=>e.sc).join('–'), colorV=o=>{ const z=T.semaforo(o); return !z?'no':z.k==='bto'||z.k==='nor'?'si':z.k==='fin'?'no':'es'; };
const PRE={bto:'Barata para lo que vale.',nor:'Precio normal.',car:'Cara: espera a que baje.',ojo:'El reloj y Kalshi no coinciden: busca qué pasó.',fin:'Se está acabando: el precio llega tarde.'};
/* la más probable que se puede comprar ahora en Kalshi; si no vende ninguna, la más probable a secas */
const mejorV=c=>!c||c.fin?null:c.ops.find(o=>o.kal&&o.p>=0.55&&o.p<=0.9&&o.kal.c<=90&&!T.lejos(o))||T.mejor(c);
function tarjetaV(g){
 const c=calc(g), r=CONR[g.dep]?T.reloj(g):null, b=mejorV(c), m=T.mejoro(g,c), p=par(g), q=c?(g.dep==='fut'?[['',c.L],['',c.E],['',c.V]]:[['',c.V],['',c.L]]):null;
 return `<button type="button" class="vi" data-a="abre" data-k="${esc(g.key)}"><span class="vc"><b>${esc(CONR[g.dep]?(r.a+' '+r.b).trim():'P'+g.per+' '+g.clk)}</b>${esc(g.liga)}</span>${p.map((e,n)=>`<span class="ve2">${logo(e)}<b>${esc(e.c)}</b><u>${q?pct(q[n?q.length-1:0][1]):''}</u><em>${e.sc}</em></span>`).join('')}${q?`<span class="ba">${q.map((y,n)=>`<i class="b${n}" style="flex:${Math.max(0.01,y[1]).toFixed(3)}"></i>`).join('')}</span>`:''}${b?`<span class="vb">${ficha(b.p,b.kal?b.kal.c:null,colorV(b))}<span class="tx"><b>${esc(b.t)}</b><span>La más probable ahora.${(z=>z?' '+PRE[z.k]:' Kalshi no la vende.')(T.semaforo(b))}</span></span></span>`:`<span class="vn">${!CONR[g.dep]?mercadoV(g):c?'Nada claro ahora mismo.':g.extra?'Prórroga: los 90 minutos ya se acabaron.':'Buscando la línea…'}</span>`}${m&&m.op?`<span class="vn"><b>${esc(m.eq.c)}</b> valía ${T.cen(m.antes)} antes del juego y ahora vale ${T.cen(m.p)}.</span>`:''}</button>`;
}
function detVivo(g){
 const c=calc(g), p=par(g); let h=`<div class="mk"><strong>${esc(tanteo(g))}</strong><span>${esc(CONR[g.dep]?(x=>(x.a+' '+x.b).trim())(T.reloj(g)):'Período '+g.per+', '+g.clk)}</span></div>`;
 if(!c) return h+(CONR[g.dep]?nada(g.extra?'Se fueron a prórroga':'Buscando la línea…',g.extra?'En Kalshi el partido se cuenta a 90 minutos, y esos ya se acabaron.':'Sin la línea de antes no hay reloj.'):`<div class="va"><b>Sin reloj</b><p>${mercadoV(g)}</p></div>`);
 const m=T.mejoro(g,c), hi=T.historia(g,m); h+=`<section class="sec"><h2>Quién gana desde ahora</h2>${barra(g.dep==='fut'?[[g.h.c,c.L],['Empate',c.E],[g.a.c,c.V]]:[[g.a.c,c.V],[g.h.c,c.L]])}${hi?`<p>${esc(hi)}</p>`:''}</section>`;
 const l=c.ops.filter(o=>o.p>=0.1); h+=`<section class="sec"><h2>Lo que le queda a cada jugada</h2>${c.fin?'<p><b>Se está acabando.</b> El precio cambia en segundos y la app llega tarde: no entres.</p>':''}<div class="ls">${l.map(o=>{ const z=T.semaforo(o), ya=tengo(g.key,o.lado,o.l), no=o.kal&&o.kal.no?T.comoNo(g,o):''; return `<div class="fl"><div class="ir">${ficha(o.p,o.kal?o.kal.c:null,colorV(o))}<span class="tx"><b>${esc(o.t)}</b><span>${z?PRE[z.k]:'Kalshi no la vende ahora.'}</span>${no?`<span>En Kalshi es el ${esc(no)}.</span>`:''}</span></div><button type="button" class="mas${ya?' ya':''}" data-a="guardaV" data-k="${esc(g.key)}" data-l="${o.lado}" data-n="${o.l==null?'':o.l}" aria-label="${ya?'Quitar de':'Guardar en'} Mis picks">${ya?'✓':'+'}</button></div>`; }).join('')}</div></section>`;
 return h+'<p class="pie">El precio puede venir hasta un minuto atrás. Míralo en Kalshi antes de comprar.</p>';
}
function vistaVivo(){
 const v=vivos(), t=Date.now(), p=Object.values(S.vj).filter(g=>g.st==='pre'&&!g.anulado&&g.ts>t-54e5).sort((a,b)=>a.ts-b.ts).slice(0,6); let h='<h1 class="ti">En vivo</h1>';
 if(S.vMal) h+='<p class="er">No pude leer los marcadores. Lo intento otra vez en unos segundos.</p>';
 h+=v.length?v.map(tarjetaV).join(''):S.vT?nada('No hay nada en vivo ahora',p.length?'Lo próximo: '+esc(quienes(p[0]))+', '+esc(punto(cuando(p[0].ts,t))):''):nada('Buscando juegos en vivo…');
 if(p.length) h+=`<section class="sec"><h2>Lo que viene</h2><div class="ls">${p.map(filaG).join('')}</div></section>`; return h;
}

/* ---------- Mis picks ---------- */
let calT=0; async function calificarTodo(){
 const ab=S.picks.filter(p=>p.res==null&&Date.now()-p.ts>54e5), v={}, g={}; if(!ab.length) return; ab.forEach(p=>{ const x=S.vj[p.key]; if(x&&x.st==='post') g[p.key]=x; else if(Date.now()-calT>12e4||!calT) v[p.key.slice(0,p.key.lastIndexOf('/'))+'|'+T.diaJuego(p.ts)]=1; });
 if(Object.keys(v).length){ calT=Date.now(); await C.enFila(Object.keys(v),4,async k=>{ const [q,d]=k.split('|'), l=C.LIGAS.find(x=>x.k===q); if(l) T.leerJuegos(await C.pedir(C.url.dia(l,d)),l).forEach(x=>{ g[x.key]=x; }); }); }
 let n=0; ab.forEach(p=>{ const x=g[p.key], r=x?nota(p,x):null; if(r!=null&&p.res==null){ p.res=r; p.fin=tanteo(x); n++; } }); if(n){ poner('uno_picks_v1',S.picks); if(S.v==='mis'&&!S.abre) pinta(); }
}
const plata=x=>(x<0?'−':'+')+'$'+Math.abs(x).toFixed(2);
function filaP(p){
 const ab=p.res==null, est=ab?(p.ts>Date.now()?mas(cuando(p.ts,Date.now())):'Esperando el final'):p.res==='x'?'No cuenta: '+(p.fin?'terminó '+p.fin:'suspendido'):(p.res?'Acertó':'Falló')+', terminó '+(p.fin||''), on=!!S.comb[p.id];
 return `<div class="fl"><div class="ir">${ficha(p.p,p.c,ab?'no':p.res===1?'si':p.res===0?'ma':'no')}<span class="tx"><b>${esc(p.t)}</b><span>${esc(p.par)}</span><span>${esc(est)}${p.cuando&&p.cuando!=='antes'?', guardada en vivo ('+esc(p.cuando)+')':''}</span></span></div><div class="ac">${ab&&p.ts>Date.now()?`<button type="button" class="mas q${on?' ya':''}" data-a="comb" data-k="${esc(p.id)}" aria-pressed="${on}">${on?'Junta':'Juntar'}</button>`:''}<button type="button" class="mas q" data-a="borra" data-k="${esc(p.id)}" data-n="${p.anot}" aria-label="Borrar ${esc(p.t)}">Borrar</button></div></div>`;
}
/* 20-dic-2026: los picks que guardaste DENTRO de cada app (fútbol, NBA, NHL, NFL, MLB) también salen aquí, con tuspicks.js. Se califican cuando abres esa app. */
const APPNOM={fut:'Fútbol',nba:'NBA',nhl:'NHL',nfl:'NFL',mlb:'MLB'};
function deApps(){
 try{ const P=window.OVAPicks; if(!P) return ''; const l=P.todos(localStorage).filter(x=>x.src==='app'); if(!l.length) return '';
  const r=P.record(l), ab=l.filter(x=>!x.est).sort((a,b)=>(a.ts||0)-(b.ts||0)).slice(0,20), ce=l.filter(x=>x.est).slice(0,15), est={G:'Acertó',P:'Falló',E:'Devuelta'};
  const fila=x=>`<div class="fl"><span class="tx"><b>${esc(x.sel)}</b><span>${esc(x.juego)} · ${esc(APPNOM[x.app]||'')}</span><span>${x.est?est[x.est]:x.ts&&x.ts>Date.now()?mas(cuando(x.ts,Date.now())):'Por terminar'}</span></span></div>`;
  return `<section class="sec"><h2>En las apps</h2><p>Los que guardaste dentro de cada deporte: <b>${r.g} ${r.g===1?'acertado':'acertados'} y ${r.p} ${r.p===1?'fallado':'fallados'}</b>${r.e?', '+r.e+' devueltos':''}${r.pend?', '+r.pend+' por terminar':''}. Cada uno se califica cuando abres su app.</p>${ab.length?`<div class="ls">${ab.map(fila).join('')}</div>`:''}${ce.length?`<details class="sec"><summary>Terminados en las apps</summary><div class="ls">${ce.map(fila).join('')}</div></details>`:''}</section>`;
 }catch(e){ return ''; }
}
function vistaMis(){
 const o=cuenta(S.picks), ab=S.picks.filter(p=>p.res==null), ce=S.picks.filter(p=>p.res!=null); let h='<h1 class="ti">Mis picks</h1>';
 if(!S.picks.length) return h+nada('Todavía no has guardado ninguna','Toca «Guardar en Mis picks» o el + al lado de una jugada. Cuando termina el juego se califica sola.','<button type="button" class="bt pr" data-a="vista" data-v="hoy">Ver la de hoy</button>')+deApps()+respaldo();
 const RA=S.rec&&S.rec.todo; if(o.n) h+=`<section class="cu"><div class="gd"><b>${o.si} de ${o.n}</b><span>acertadas</span></div><p>Se esperaban ${o.esperado.toFixed(1)}. ${comoVas(S.picks)}</p>${RA&&RA.n?`<p>La app sola, con todas sus jugadas: ${RA.si} de ${RA.n} (esperaba ${RA.esp.toFixed(1)}).</p>`:''}${o.con?`<p>Con $10 en cada una: <b>${plata(o.plata)}</b>${o.con<o.n?' (contando '+(o.con===1?'la única que tenía':'las '+o.con+' que tenían')+' precio)':''}, ya con la comisión.</p>`:''}${(a=>a[0].n&&a[1].n?`<p>Las que escogió la app: ${a[0].si} de ${a[0].n}. Las tuyas: ${a[1].si} de ${a[1].n}.</p>`:'')([cuenta(S.picks.filter(p=>p.app)),cuenta(S.picks.filter(p=>!p.app))])}</section>`;
 if(ab.length){ h+=`<section class="sec"><h2>Por terminar</h2>${ab.filter(p=>p.ts>Date.now()).length>1?'<p>Toca «Juntar» en dos o más para ver cuánto sale la combinada.</p>':''}<div class="ls">${ab.map(filaP).join('')}</div>${(x=>x?x.mal?`<p class="er">${x.mal}</p>`:`<div class="co">${ficha(x.p,x.c,'es')}<p><b>Las ${x.n} juntas salen ${pct(x.p)}.</b> Falla ${Math.round(100-100*x.p)} de cada 100. ${x.c?'Por separado cuestan como '+Math.round(x.c)+'¢: si Kalshi cobra más por la combinada, no vale la pena.':'A alguna le falta el precio.'}</p></div>`:'')(combinada(ab.filter(p=>S.comb[p.id]&&p.ts>Date.now())))}</section>`; }
 if(ce.length) h+=`<section class="sec"><h2>Terminadas</h2><div class="ls">${ce.slice(0,60).map(filaP).join('')}</div></section>`; return h+deApps()+respaldo();
}
const respaldo=()=>`<section class="sec"><h2>Respaldo</h2><p>Los picks viven solo en este teléfono. Copia el respaldo y guárdalo en Notas.</p><div class="bts">${S.picks.length?'<button type="button" class="bt" data-a="copia">Copiar respaldo</button>':''}<button type="button" class="bt" data-a="resp" aria-expanded="${S.resp}">Traer un respaldo</button></div>${S.resp?'<label class="sl2">Pega aquí el texto<textarea id="txR" rows="4"></textarea></label><button type="button" class="bt pr" data-a="trae">Traer</button>':''}</section>`;

/* ---------- cómo se usa ---------- */
function guia(){ return `<section class="gu"><h2>Cómo se usa</h2><div class="gf">${ficha(0.64,62,'si',1)}</div><ol><li><b>Izquierda, 64%:</b> de 100 juegos así, sale en unos 64. Falla en 36.</li><li><b>Derecha, 62¢:</b> lo que cuesta en Kalshi. Si sale cobras $1, si falla pierdes los 62¢.</li><li><b>El punto del centro es la respuesta:</b><span class="pt si">Verde: sí.</span><span class="pt es">Ámbar: espera, falta confirmar algo.</span><span class="pt no">Gris: no, o todavía sin respuesta.</span></li><li><b>Mira hasta cuánto pagar.</b> Si Kalshi cobra más que eso, déjala.</li><li><b>Guárdala en Mis picks</b> y se califica sola cuando termina.</li></ol><p>Juega siempre lo mismo en cada una y solo lo que puedes perder: una de 64% falla más de 1 de cada 3 veces.</p><button type="button" class="bt pr" data-a="entendido">Entendido</button></section>`; }

/* ---------- pintar y tocar ---------- */
function pinta(){
 const g=S.abre&&buscaG(S.abre), m=$('uno'); if(S.abre&&!g) S.abre=null; m.innerHTML=g?detalle(g):{hoy:vistaHoy,juegos:vistaJuegos,vivo:vistaVivo,mis:vistaMis,mas:vistaMas}[S.v]();
 const f=$('fecha'); if(f) f.textContent=new Date().toLocaleDateString('es-US',{weekday:'long',day:'numeric',month:'short'});
 document.querySelectorAll('#nav button').forEach(b=>{ const on=b.dataset.v===(S.v==='juegos'?'mas':S.v); b.className=on?'on':''; if(on) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current'); }); const n=vivos().length; $('nV').textContent=n?' '+n:'';
}
/* no repinta si estás escribiendo el respaldo o escogiendo la liga */
const libre=()=>{ const a=document.activeElement; return !(a&&/^(TEXTAREA|SELECT)$/.test(a.tagName)); };
const pintaSi=v=>{ if(S.v===v&&!S.abre&&libre()) pinta(); }, pintaVivo=()=>{ const n=vivos().length; $('nV').textContent=n?' '+n:''; if((S.v==='vivo'&&!S.abre)||(S.abre&&S.vj[S.abre]&&S.vj[S.abre].st!=='pre')) pinta(); };
function ver(v){ S.v=v; S.abre=null; pinta(); scrollTo(0,0); entrar(); }
function entrar(){ if(S.v==='hoy'||S.v==='mis'||S.v==='mas') cargarRec(); if(S.v==='hoy'&&!S.lg) cargarLiga(); if(S.v==='hoy') buscar(); if(S.v==='juegos'){ cargarDia(S.dia); cargarLiga().then(()=>pintaSi('juegos')); } if(S.v==='vivo') ciclo(); if(S.v==='mis') calificarTodo(); }
function abrir(k){ if(!buscaG(k)) return; S.desde=scrollY; S.abre=k; try{ history.pushState({k},''); }catch(e){} pinta(); scrollTo(0,0); const g=buscaG(k); if(g.st==='in') ciclo(); else cargarJuego(k); }
function cerrar(){ if(!S.abre) return; S.abre=null; pinta(); scrollTo(0,S.desde); }
root.addEventListener('popstate',cerrar);
const A={
 vista:b=>{ if(S.abre){ try{ history.replaceState(null,''); }catch(e){} } ver(b.dataset.v); }, abre:b=>abrir(b.dataset.k), cierra:()=>{ if(history.state&&history.state.k) history.back(); else cerrar(); },
 busca:()=>buscar(true), manana:()=>{ S.dia=1; ver('juegos'); }, dia:b=>{ S.dia=+b.dataset.n; pinta(); cargarDia(S.dia); }, redia:()=>{ delete S.dj[S.dia]; cargarDia(S.dia); }, dep:b=>{ S.dep=b.dataset.n; S.liga=''; pinta(); }, rejuego:()=>cargarJuego(S.abre,true),
 guarda:b=>{ const k=b.dataset.k, g=buscaG(k), x=S.abre===k&&S.det[k]&&S.det[k].x, z=vigentes().find(y=>y.g.key===k), hm=S.scan.x&&S.scan.x.hembra&&S.scan.x.hembra.g.key===k?[S.scan.x.hembra.j]:[], l=x&&x.js?x.js:(z?[z.j]:[]).concat(hm), n=b.dataset.n===''?null:+b.dataset.n, j=l.find(y=>{ const q=ladoDe(y); return q&&q[0]===b.dataset.l&&(q[1]==null?null:q[1])===n; }); if(!g||!j) return; guardar(g,{t:plano(j.n),lado:b.dataset.l,l:n,p:j.p,c:j.c,kal:j.kal,app:!!b.dataset.app}); pinta(); },
 guardaV:b=>{ const g=S.vj[b.dataset.k], c=g&&calc(g), n=b.dataset.n===''?null:+b.dataset.n, o=c&&c.ops.find(y=>y.lado===b.dataset.l&&y.l===n); if(!o) return; const r=T.reloj(g); guardar(g,{t:o.t,lado:o.lado,l:o.l,p:o.p,c:o.kal?o.kal.c:null,kal:!!o.kal,cuando:(r.a+' '+r.b).trim()+', '+tanteo(g)}); pinta(); },
 comb:b=>{ const k=b.dataset.k; if(S.comb[k]) delete S.comb[k]; else S.comb[k]=1; pinta(); },
 borra:b=>{ if(!b.dataset.s){ b.dataset.s=1; b.textContent='¿Seguro?'; setTimeout(()=>{ if(b.isConnected){ delete b.dataset.s; b.textContent='Borrar'; } },3000); return; } S.picks=S.picks.filter(p=>!(p.id===b.dataset.k&&p.anot===+b.dataset.n)); delete S.comb[b.dataset.k]; poner('uno_picks_v1',S.picks); aviso('Borrada'); pinta(); },
 copia:()=>{ const t=JSON.stringify({uno:1,picks:S.picks}); (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>aviso('Copiado. Pégalo en Notas.'),()=>aviso('El teléfono no dejó copiar')); },
 resp:()=>{ S.resp=!S.resp; pinta(); }, trae:()=>{ const l=juntar(S.picks,$('txR').value); if(!l) return aviso('Ese texto no es un respaldo de OVA Uno'); const n=l.length-S.picks.length; S.picks=l; S.resp=false; poner('uno_picks_v1',l); aviso(n?'Entraron '+n:'Ya los tenías todos'); pinta(); calificarTodo(); },
 fdep:b=>{ S.fdep=b.dataset.n; pinta(); }, inicio:b=>{ poner('uno_inicio_v1',{hoy:b.dataset.n==='hoy'?1:0}); aviso(b.dataset.n==='hub'?'OVA abrirá con el inicio de antes':'OVA abrirá en Hoy'); pinta(); },
 guia:()=>{ S.guia=true; ver('hoy'); }, entendido:()=>{ S.guia=false; poner('uno_guia_v1',{vista:1}); pinta(); scrollTo(0,0); }
};
document.addEventListener('click',e=>{ const b=e.target.closest('[data-a]'); if(b&&A[b.dataset.a]) A[b.dataset.a](b); });
document.addEventListener('change',e=>{ if(e.target.id==='liga'){ S.liga=e.target.value; e.target.blur(); pinta(); } });
document.addEventListener('visibilitychange',()=>{ if(!document.hidden) entrar(); });
setInterval(()=>{ ciclo(); if(S.v==='hoy'&&!S.abre&&!document.hidden) buscar(); },2e4);
/* 20-dic-2026: la portada Noche manda aquí con #record («Ver el récord completo»): abre Más y baja directo a «Su récord con juegos de verdad» */
const alRecord=()=>{ if(!S.irRec) return; const e=document.getElementById('record'); if(e){ S.irRec=false; e.scrollIntoView({block:'start'}); } };
if(/record/.test(location.hash||'')){ S.v='mas'; S.irRec=true; try{ history.replaceState(null,'',location.pathname); }catch(e){} }
pinta(); entrar(); calificarTodo(); alRecord();
})(typeof window!=='undefined'?window:globalThis);
