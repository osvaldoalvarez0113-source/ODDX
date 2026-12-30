/* 🔝 LAS TOP DE HOY (30-dic-2026, aprobado por Osvaldo con muestra, la B «los círculos»): en Hoy, en el sitio de «La jugada del día».
   Separa las mejores de las que ya escoge OVA: 70% o más (el que se ve, redondeado), sin una figura en duda (el agente 2 la para por un dato) y 5 al día como mucho.
   No calcula ningún %, no cambia ninguna jugada y no inventa otra: solo escoge entre las ★.
   UNA SOLA REGLA para la pantalla y para el récord (scripts/uno_registro.js): `elige`. El robot mira 6 horas y la pantalla 24, por eso van primero las que empiezan
   en 6 horas y las de más tarde solo rellenan. La que ya empezó guarda su puesto: nadie la saca después de ver cómo va.
   El récord (uno.json → top): `antes` es la regla puesta a días que ya habían pasado; lo de verdad cuenta desde DESDE.
   Va aparte de uno.js porque uno.js entra en la huella del motor (scripts/historial_fijo.js). */
(function(root){
'use strict';
var MIN=70, MAX=5, CERCA=6*36e5, DESDE=Date.parse('2026-12-30T06:00:00Z'), COL={fut:'#3DD68C',nba:'#FF8A3D',nhl:'#7FB7FF',nfl:'#C98A5A',mlb:'#F0CE6B'};
/* ---------- puras ---------- */
var dia=function(ts){ return new Date(ts-6*36e5).toISOString().slice(0,10); };   /* día de Houston, igual que uno.js y uno_registro.js */
function pasa(z){ return Math.round(100*z.p+1e-9)>=MIN&&!z.duda; }
/* l = [{key, ts, p, duda, tp}] ; tp = 1 si ya era top cuando empezó. → las que entran ahora de ese día, sin contar las que ya empezaron */
function elige(l,ahora,d){
 var hoy=l.filter(function(z){ return dia(z.ts)===d; }), usadas=hoy.filter(function(z){ return z.ts<=ahora&&z.tp; }).length, c=function(z){ return z.ts-ahora<=CERCA?0:1; };
 return hoy.filter(function(z){ return z.ts>ahora&&pasa(z); }).sort(function(a,b){ return c(a)-c(b)||b.p-a.p||a.ts-b.ts||(a.key<b.key?-1:1); }).slice(0,Math.max(0,MAX-usadas));
}
/* el robot: marca las que siguen abiertas; las que ya empezaron no se tocan */
function marca(l,ahora){ var ds={}; l.forEach(function(z){ if(z.ts>ahora){ z.tp=0; ds[dia(z.ts)]=1; } }); Object.keys(ds).forEach(function(d){ elige(l,ahora,d).forEach(function(z){ z.tp=1; }); }); return l; }
/* la misma regla, juego por juego en orden de hora, puesta a días que ya pasaron */
function repaso(l){ var x=l.map(function(z){ return {key:z.key,ts:z.ts,p:z.p,duda:z.duda,res:z.res,tp:0}; }).sort(function(a,b){ return a.ts-b.ts; }); x.forEach(function(z){ if(z.ya) return; var t=z.ts-1, e=elige(x,t,dia(z.ts)); x.forEach(function(y){ if(y.ts===z.ts){ y.ya=1; y.tp=e.indexOf(y)>=0?1:0; } }); }); return x.filter(function(z){ return z.tp; }); }
function cuenta(l){ var f=l.filter(function(z){ return z.res===0||z.res===1; }); return {n:f.length,si:f.reduce(function(s,z){ return s+z.res; },0),esp:Math.round(10*f.reduce(function(s,z){ return s+z.p; },0))/10}; }
/* una fila guardada, dicha sin «+9.5»: par es «visita – local» (en fútbol al revés, pero ahí no hay hándicap) */
function dichoYa(p){ var e=String(p.par||'').split(' – '), m=/^([MP])([LV])$/.exec(p.lado||''); if(!m||!(p.l>0)||e.length!==2) return p.t; var n=Math.ceil(p.l), L=m[2]==='L'; return m[1]==='P'?(L?e[0]:e[1])+' no gana por '+n+' o más':(L?e[1]:e[0])+' gana por '+n+' o más'; }
/* lo que va a uno.json. picks = los del registro */
function resumen(picks,ahora){
 var l=picks.map(function(p){ return Object.assign({},p,{duda:p.fi==='es'}); }), v=l.filter(function(p){ return p.ts>=DESDE&&p.tp; }).sort(function(a,b){ return a.ts-b.ts; }), a=repaso(l.filter(function(p){ return p.ts<DESDE; })), ok=function(z){ return z.res===0||z.res===1; };
 return Object.assign(cuenta(v),{abiertos:v.filter(function(p){ return p.res==null; }).length,desde:DESDE,antes:cuenta(a),r:a.filter(ok).concat(v.filter(ok)).slice(-60).map(function(z){ return z.res; }),
  hoy:v.filter(function(p){ return dia(p.ts)===dia(ahora)&&p.ts<=ahora; }).map(function(p){ return {key:p.key,t:dichoYa(p),par:p.par,dep:p.dep,ts:p.ts,p:p.p,c:p.c,res:p.res,fin:p.fin||null}; })});
}

/* el hándicap dicho sin «+9.5» (igual que claro() en uno.js) */
var esc=function(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return '&#'+c.charCodeAt(0)+';'; }); }, limpio=function(s){ return String(s==null?'':s).replace(/<[^>]+>/g,''); }, pct=function(p){ return Math.round(100*p+1e-9); };
var hora=function(ts){ return new Date(ts).toLocaleTimeString('es-US',{hour:'numeric',minute:'2-digit',timeZone:'America/Chicago'}).replace(/^0/,''); };
function dilo(j,g){ var m=/^([MP])([LV])$/.exec(j.id||''); if(!m||!(j.l>0)) return limpio(j.n); var e=m[2]==='L'?g.h:g.a, r=m[2]==='L'?g.a:g.h, n=Math.ceil(j.l); return m[1]==='P'?limpio(r.c)+' no gana por '+n+' o más':limpio(e.c)+' gana por '+n+' o más'; }
/* el nombre corto debajo del círculo: el equipo de la jugada, o «Total» si es de todo el juego */
function corto(id,g){ return /^(L|LX|Lg[12]|[MPGU]L)$/.test(id)?g.h.c:/^(V|XV|Vg[12]|[MPGU]V)$/.test(id)?g.a.c:'Total'; }
function veces(l){ var e=l.reduce(function(s,z){ return s+1-z.p; },0), a=Math.floor(e+1e-9), b=Math.min(l.length,Math.ceil(e-1e-9)); return a<1?'Aun así puede fallar '+(b>1?b:1)+'.':a===b?'Lo normal es que falle'+(a>1?'n ':' ')+a+'.':'Lo normal es que fallen '+a+' o '+b+'.'; }
var EST='.tpS{margin:0 0 28px}.tpS *{font-weight:400!important}.tpC{padding:18px 12px 16px;border-radius:26px;background:radial-gradient(90% 70% at 50% 0,#2B2313,#13110D 75%);box-shadow:inset 0 0 0 1px #4A3C1E;text-align:center}.tpS .m{font-size:13.5px;color:var(--mut)}.tpS h1{font-weight:300!important;font-size:33px;margin:3px 0 16px}'+
 '.tpB{display:flex;justify-content:center;gap:4px;margin:0 0 14px}.tpB button{flex:0 1 74px;min-width:0;text-align:center;font-size:12.5px;line-height:1.35;color:var(--mut)}.tpB span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tpB .o{display:grid;place-items:center;width:60px;height:60px;margin:0 auto 7px;border-radius:50%;font-weight:300!important;font-size:23px;font-variant-numeric:tabular-nums;color:var(--c);background:radial-gradient(circle at 50% 35%,color-mix(in srgb,var(--c) 26%,transparent),transparent 72%);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 55%,transparent)}'+
 '.tpB .on{color:var(--tx)}.tpB .on .o{background:var(--c);color:#14110A;box-shadow:0 0 26px color-mix(in srgb,var(--c) 55%,transparent)}.tpB .no .o{color:var(--ma);box-shadow:inset 0 0 0 1px #6b352f;background:none}.tpB .si .o{color:var(--si);box-shadow:inset 0 0 0 1px #2E6B4A;background:none}.tpB .on.no .o{background:var(--ma);color:#14110A}.tpB .on.si .o{background:var(--si);color:#14110A}'+
 '.tpD{border-top:1px solid #2F281A;padding:15px 4px 0}.tpS .tpD .n{display:block;font-weight:500!important;font-size:22px;line-height:1.2}.tpD p{margin:6px 0 0;font-size:15px;line-height:1.4;color:var(--mut)}.tpS b{font-weight:500!important;color:var(--tx)}.tpD .e{color:var(--es)}.tpD .s{color:var(--si)}.tpD .x{color:var(--ma)}.tpD .bts{margin:15px 0 0}'+
 '.tpF{display:flex;gap:12px;align-items:center;margin:10px 0 0;padding:12px 14px;border-radius:16px;background:#1E190E;box-shadow:inset 0 0 0 1px #57451C;font-size:14.5px;line-height:1.38;color:#CFC4AC}.tpS .tpF b{color:var(--es)}.tpF i{flex:none;width:11px;height:11px;border-radius:50%;background:var(--es);box-shadow:0 0 12px var(--es)}.tpN{margin:12px 2px 0;font-size:14.5px;line-height:1.42;color:var(--mut)}'+
 '.tpR{margin:12px 0 0;padding:14px;border-radius:20px;box-shadow:inset 0 0 0 1px var(--raya);text-align:center}.tpP{display:flex;gap:5px;justify-content:center;flex-wrap:wrap;margin:0 0 10px}.tpP i{width:9px;height:9px;border-radius:50%;background:var(--si);box-shadow:0 0 7px rgba(61,214,140,.5)}.tpP i.x{background:#3A3222;box-shadow:none}.tpP u{width:2px;height:11px;margin:-1px 3px 0;background:var(--bt)}.tpS+.hero{display:none}';
/* todas = las ★ de la pantalla (uno_scan_v1); dudas = {id: ataque}; R = uno.json → top */
function arma(todas,dudas,R,ahora,LX){
 var l=(todas||[]).filter(function(z){ return z&&z.g&&z.j&&z.g.ts>ahora&&z.j.p; }).map(function(z){ var a=dudas&&dudas[z.g.id], f=a&&a.j&&LX&&LX.filtros({j:z.j,est:'si'},null,a); return {key:z.g.key,ts:z.g.ts,p:z.j.p,duda:!!(f&&f.a2.para),c:f&&f.a2.para?a.c:'',z:z}; });
 var ya=((R&&R.hoy)||[]).filter(function(p){ return dia(p.ts)===dia(ahora); }).map(function(p){ return {key:p.key,ts:p.ts,p:p.p,tp:1,ya:p}; }), k={}; ya.forEach(function(y){ k[y.key]=1; }); l=l.filter(function(z){ return !k[z.key]; });
 var d=dia(ahora), hay=l.some(function(z){ return dia(z.ts)===d; }), man=!hay&&!ya.length&&l.length>0; if(man) d=l.map(function(z){ return dia(z.ts); }).sort()[0];
 var ab=elige(l.concat(ya),ahora,d), del=l.filter(function(z){ return dia(z.ts)===d; });
 return {man:man,ab:ab,ya:ya,total:del.length+ya.length,fuera:del.filter(function(z){ return z.duda&&Math.round(100*z.p+1e-9)>=MIN; })};
}
function record(R){
 if(!R||!R.antes) return ''; var a=R.antes, n=R.n||0, r=R.r||[], q=Math.max(0,r.length-n); 
 return '<div class="tpR"><div class="tpP" aria-hidden="true">'+r.map(function(x,i){ return (i===q&&q>0?'<u></u>':'')+'<i'+(x?'':' class="x"')+'></i>'; }).join('')+'</div><div class="m">'+(n?'Desde el 30 de diciembre: <b>'+R.si+' de '+n+'</b>'+(n<30?', pocas todavía':', esperaba '+Math.round(R.esp))+'.<br>':'Empieza a contar el 30 de diciembre.<br>')+'La misma regla en los 12 días de antes: '+a.si+' de '+a.n+'.</div></div>';
}
/* U = OVAUno, o = {dep, sel, scanT, picks} */
function html(A,R,ahora,U,o){
 o=o||{}; var en=function(z){ return !o.dep||(z.ya?z.ya.dep:z.z.g.dep)===o.dep; }, l=A.ya.concat(A.ab).filter(en).sort(function(a,b){ return a.ts-b.ts||b.p-a.p; }); if(!A.ab.filter(en).length&&!(l.length&&!A.man)) return '';
 var s=l.filter(function(z){ return z.key===o.sel; })[0]||l.filter(function(z){ return !z.ya; }).sort(function(a,b){ return b.p-a.p||a.ts-b.ts; })[0]||l[l.length-1];
 var cir=l.map(function(z){ var y=z.ya, g=y?null:z.z.g, dep=y?y.dep:g.dep, r=y&&(y.res===1?' si':y.res===0?' no':''), nm=y?String(y.par).split(' – ')[0]:corto(z.z.j.id,g); if(y){ var pr=String(y.par).split(' – '); nm=pr.filter(function(e){ return limpio(y.t).indexOf(e)>=0; })[0]||'Total'; }
  return '<button type="button" data-top="'+esc(z.key)+'" aria-pressed="'+(z===s)+'" class="'+(z===s?'on':'')+(r||'')+'" style="--c:'+(COL[dep]||'#F0CE6B')+'" aria-label="'+esc(nm)+', '+pct(z.p)+'%, '+(y?(y.res===1?'acertó':y.res===0?'falló':'en juego'):hora(z.ts))+'"><span class="o">'+(y&&y.res===1?'✓':y&&y.res===0?'✕':pct(z.p))+'</span><span>'+esc(limpio(nm))+'</span><span>'+(y?(y.res===1?'Acertó':y.res===0?'Falló':'En juego'):esc(hora(z.ts).replace(/\s*[ap]\.?\s?m\.?$/i,'')))+'</span></button>'; }).join('');
 var d=''; if(s.ya){ var y=s.ya; d='<span class="n">'+esc(limpio(y.t))+'</span><p>'+esc(y.par)+' · '+esc(hora(y.ts))+'</p><p>Salía '+pct(y.p)+' de 100'+(y.c?' a '+Math.round(y.c)+'¢':'')+'.</p><p class="'+(y.res===1?'s':y.res===0?'x':'e')+'">'+(y.res===1?'Acertó':y.res===0?'Falló':'Ya empezó: el marcador está en En vivo.')+(y.fin&&y.res!=null?', terminó '+esc(y.fin):'')+'</p>'; }
 else{ var z=s.z, g=z.g, j=z.j, k=U.enKalshi(g,j), q=U.respuesta(j,{dep:g.dep,ts:g.ts,once:z.once},false,ahora), L=U.ladoDe(j), n=L&&L[1]!=null?L[1]:null, ya=L&&(o.picks||[]).some(function(p){ return p.id===g.key+'|'+L[0]+(n==null?'':n)&&p.res==null; });
  d='<span class="n">'+esc(dilo(j,g))+'</span><p>'+esc(U.quienes(g))+' · '+esc(hora(g.ts))+'</p><p>'+(j.kal&&k?'En Kalshi compra el <b>'+esc(k.s)+'</b> de «'+esc(limpio(k.m))+'»':'Kalshi no la vende ahora')+'</p><p>Sale '+pct(j.p)+' de 100 y cuesta <b>'+Math.round(j.c)+'¢</b>. No pagues más de '+j.tope+'¢.</p><p class="'+(q.k==='si'?'s':'e')+'">'+esc(q.t)+'</p>'+
   '<div class="bts"><button type="button" class="bt pr" data-a="abre" data-k="'+esc(g.key)+'">Ver por qué</button>'+(L?'<button type="button" class="bt'+(ya?' ya':'')+'" data-a="guarda" data-k="'+esc(g.key)+'" data-l="'+L[0]+'" data-n="'+(n==null?'':n)+'" data-app="1">'+(ya?'Guardada':'Guardar pick')+'</button>':'')+'</div>'; }
 var ab=A.ab.filter(en), c=ab.reduce(function(x,z){ return x*z.p; },1);
 return '<div class="tpC"><div class="m">'+l.length+' de '+(o.dep?A.ab.length+A.ya.length+' top':A.total+(A.total===1?' jugada':' jugadas')+' de OVA')+'</div><h1>'+(A.man?'Las top de mañana':'Las top de hoy')+'</h1><div class="tpB">'+cir+'</div><div class="tpD">'+d+'</div></div>'+
  (o.vieja?'<p class="tpN">Precio de las '+esc(hora(o.scanT))+'. Puede haber cambiado: <button type="button" class="lk" data-a="busca">Actualizar</button></p>':'')+
  A.fuera.filter(en).slice(0,2).map(function(z){ return '<div class="tpF"><i></i><div><b>Fuera por ahora: '+esc(U.quienes(z.z.g))+' ('+pct(z.p)+')</b><br>'+esc(z.c)+'. Entra si se aclara.</div></div>'; }).join('')+
  (ab.length>1?'<p class="tpN"><b>Van sueltas.</b> '+veces(ab)+' Las '+ab.length+' juntas en un combo salen solo '+pct(c)+' de 100.</p>':'')+record(R);
}
var API={arma:arma,html:html,dilo:dilo,corto:corto,veces:veces,record:record,elige:elige,marca:marca,repaso:repaso,resumen:resumen,pasa:pasa,dia:dia,MAX:MAX,MIN:MIN,DESDE:DESDE}; root.OVATop=API; if(typeof module!=='undefined'&&module.exports) module.exports=API;
/* ---------- pantalla ---------- */
var doc=root.document, m=doc&&doc.getElementById('uno'); if(!m||!root.MutationObserver||!root.OVAUno) return;
var RAIZ='https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/', AT=null, atT=0, sel='', st=doc.createElement('style'); st.textContent=EST; doc.head.appendChild(st);
function lee(k,d){ try{ return JSON.parse(root.localStorage.getItem(k))||d; }catch(e){ return d; } }
function traer(t){ if(t-atT<6e5) return; atT=t; root.fetch(RAIZ+'lecturas/ataques.json?v='+Math.floor(t/3e5)).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ AT=j.partidos||{}; pon(); }).catch(function(){ atT=t-54e4; }); }   /* si falla, otra vez en 1 minuto */
function pon(){
 try{
  var h=m.querySelector('.hero'), s=m.querySelector('.tpS'); if(!h){ if(s) s.remove(); return; }
  var t=Date.now(), S=lee('uno_scan_v1',{}), R=(lee('uno_rec_v1',{})||{}).top, c=m.querySelector('.chs [data-a="fdep"].on'), pk=lee('uno_picks_v1',[]); traer(t);
  var x=html(arma((S.x||{}).todas,AT,R,t,root.OVALector),R,t,root.OVAUno,{dep:c?c.getAttribute('data-n'):'',sel:sel,scanT:S.t,vieja:t-(S.t||t)>5*6e4,picks:Array.isArray(pk)?pk:[]});
  if(!x){ if(s) s.remove(); return; } if(s&&s._x===x&&s.nextElementSibling===h) return; if(!s){ s=doc.createElement('section'); s.className='tpS'; } s._x=x; s.innerHTML=x; if(s.nextElementSibling!==h) h.insertAdjacentElement('beforebegin',s);
 }catch(e){ var q=m.querySelector('.tpS'); if(q) q.remove(); if(root.console) root.console.error('top',e); }   /* si algo falla, vuelve a salir «La jugada del día» */
}
m.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('[data-top]'); if(b){ sel=b.getAttribute('data-top'); pon(); var f=m.querySelector('.tpB .on'); if(f) f.focus({preventScroll:true}); } });
new root.MutationObserver(pon).observe(m,{childList:true,subtree:true}); pon();
})(typeof window!=='undefined'?window:globalThis);
