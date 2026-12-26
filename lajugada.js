/* ¿QUÉ JUEGO? dentro de OVA (pedido por Osvaldo el 17-dic-2026, después de verlo en la Calculadora).
   Va arriba del Veredicto en fútbol, NBA, NHL, NFL y MLB: Sí, Espera o No, con la jugada, por qué, qué va en contra, cómo se pierde, hasta cuánto pagar y por qué no las otras.
   El cerebro es calculadora.js (`jugadaDe`): aquí solo se carga cuando abres un juego, se busca ese juego en ESPN y se pinta. No cambia ningún % ni registro de OVA.
   El Veredicto deja un hueco `<div data-jugada='{…}'>` (OVALaJugada.hueco) y esta pieza lo llena. Guarda lo leído 90 s para no pedir lo mismo si la tarjeta se repinta. */
(function(root){
'use strict';
var PIEZAS=[['OVAReloj','reloj.js'],['OVAReloj.mlb','relojus.js'],['OVAKalshiVivo','kalshivivo.js'],['OVATiempo','tiempo.js'],['OVACalculadora','calculadora.js']], MEM={}, listo=null;
var CSS='.rz .rzK{padding:8px 10px;border-radius:8px;background:rgba(127,127,127,.14)}.rz{border-left:6px solid var(--mut,#999);background:var(--bg2,rgba(127,127,127,.12));border-radius:12px;padding:12px 14px;margin:0 0 14px;color:var(--txt,inherit);font-size:14.5px;line-height:1.45;text-align:left}'+
 '.rz.si{border-color:var(--good,#3DD68C)}.rz.es{border-color:var(--hot,#FFB224)}.rz h3{font-size:20px;line-height:1.2;font-weight:800;margin:0 0 6px;letter-spacing:0;text-transform:none;color:var(--txt,inherit)}.rz.si h3{color:var(--good,#3DD68C)}.rz.es h3{color:var(--hot,#FFB224)}'+
 '.rz p{margin:6px 0}.rz ul{margin:0;padding-left:18px}.rz ul.nu{list-style:none;padding-left:0}.rz ul.tres{margin:4px 0 10px;padding:8px 10px;border-radius:10px;background:rgba(127,127,127,.12)}.rz ul.tres li{margin:3px 0}.rz li{margin:4px 0}.rz summary{cursor:pointer;font-weight:700;padding:11px 0;min-height:44px;box-sizing:border-box}.rz .rzN{font-size:12.5px;color:var(--mut,inherit)}.rz button{min-height:44px;padding:0 14px;border-radius:10px;border:1px solid var(--line2,#888);background:none;color:inherit;font:inherit;font-weight:700}.rzB{display:block;width:100%;min-height:52px;margin:0 0 14px;border-radius:14px;border:1px solid var(--hot,#F0CE6B);background:none;color:var(--hot,#F0CE6B);font:700 16px/1.2 inherit;font-family:inherit}.rzB:disabled{opacity:.6}'+
 /* un solo consejo: si la tarjeta ya contestó, la Conclusión de abajo se queda en decir quién es el favorito (sin «Qué haría», sin confianza y sin «ninguno llega con algo especial») */
 '.v4[data-rz] .v4An .anC,.v4[data-rz] .v4An .anChip,.v4[data-rz] .v4An .anS4,.v4[data-rz] .v4Concl>.rvLs{display:none}.v4[data-rz] .v4An .anHd b{font-size:0}.v4[data-rz] .v4An .anHd b:after{content:"Quién es el favorito";font-size:12px}';
function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return '&#'+c.charCodeAt(0)+';'; }); }
function hay(n){ return n.split('.').reduce(function(o,k){ return o&&o[k]; },root); }
/* ¿tiene sentido? solo antes del juego y hasta 7 días antes */
function toca(x,ahora){ return !!(x&&x.dep&&x.ts>ahora-3e5&&x.ts<ahora+6048e5&&(x.dep!=='fut'||x.slug)&&(x.id||(x.local&&x.visita))); }
/* empezó hace menos de 3 horas y media: se dice, para que no parezca que la tarjeta falló */
function empezo(x,ahora){ return !!(x&&x.dep&&x.ts&&x.ts<=ahora-3e5&&x.ts>ahora-126e5&&(x.dep!=='fut'||x.slug)); }
var YA='<div class="rz nv"><h3>Este partido ya empezó</h3><p>La jugada se escoge antes, con la cuota de antes. Para jugar en vivo mira la pestaña <b>En vivo</b> o Tiempo de Ganar.</p></div>';
function hueco(x){ if(empezo(x,Date.now())){ if(root.document) estilo(); return YA; } if(!toca(x,Date.now())) return ''; if(root.setTimeout&&root.document) root.setTimeout(buscar,0); return '<div data-jugada="'+esc(JSON.stringify({dep:x.dep,slug:x.slug||'',id:x.id?String(x.id):'',local:x.local||'',visita:x.visita||'',ts:x.ts}))+'">'+(guardado(x)||espera())+'</div>'; }
function clave(x){ return [x.dep,x.slug||'',x.id||x.local+'-'+x.visita,x.ts].join('|'); }
function guardado(x){ var m=MEM[clave(x)]; return m&&m.h!=null&&Date.now()-m.t<9e4?m.h:''; }
function espera(){ return '<div class="rz"><h3>Pensando la jugada…</h3><p>Leyendo cómo llegan, quién falta y los precios.</p></div>'; }
var NOTA='<p class="rzN">El % sale de la cuota de DraftKings: puede variar 1 o 2 puntos con el de arriba. Las razones explican la jugada, no le suben el %.</p>';
function script(f){ return new Promise(function(si,no){ var s=root.document.createElement('script'); s.src=f; s.onload=si; s.onerror=function(){ no(new Error(f)); }; root.document.head.appendChild(s); }); }
function cargar(){ if(listo) return listo; listo=PIEZAS.reduce(function(p,z){ return p.then(function(){ return hay(z[0])?null:script(z[1]); }); },Promise.resolve()); listo.catch(function(){ listo=null; }); return listo; }
function leer(x){ var k=clave(x), m=MEM[k]; if(m&&(m.p||(m.h!=null&&Date.now()-m.t<9e4))) return m.p||Promise.resolve(m.h);
 var p=cargar().then(function(){ return root.OVACalculadora.jugadaDe(x); }).then(function(h){ h=h?(/^<div class="rz (si|es)"/.test(h)?h.replace(/<\/div>$/,NOTA+'</div>'):h):'';   /* la nota del % solo cuando hay jugada (auditoría 18-dic: salía también en «Todavía no hay cuotas») */ MEM[k]={t:Date.now(),h:h}; return h; },function(e){ delete MEM[k]; throw e; }); MEM[k]={p:p}; return p; }
function estilo(){ var d=root.document; if(!d.getElementById('rzCss')){ var st=d.createElement('style'); st.id='rzCss'; st.textContent=CSS; d.head.appendChild(st); } }
/* la cuota de DraftKings para el aro de fútbol cuando no hay Pinnacle ni Polymarket */
function cuota(x){ return cargar().then(function(){ return root.OVACalculadora.cuotaDe(x); }); }
/* ⭐ la mejor de todas, para «Lo mejor de hoy»: un botón y debajo la respuesta */
function mejor(caja){
 estilo(); caja.innerHTML='<button type="button" class="rzB">⭐ Buscar la mejor de todas</button><div aria-live="polite"></div>'; var b=caja.firstChild, c=caja.lastChild;
 b.onclick=function(){ b.disabled=true; c.innerHTML='<div class="rz"><h3>Mirando todos los juegos…</h3><p>Tarda como medio minuto.</p></div>';
  cargar().then(function(){ return root.OVACalculadora.mejorDeTodas(24,function(t){ var p=c.querySelector('.rz p'); if(p) p.textContent=t; }); }).then(function(x){ c.innerHTML=root.OVACalculadora.tarjetaMejor(x,24); },function(){ c.innerHTML='<div class="rz"><h3>No pude leer los juegos</h3><p>Revisa la conexión y toca el botón otra vez.</p></div>'; }).then(function(){ b.disabled=false; b.textContent='Buscar otra vez'; }); };
}
function buscar(){
 var d=root.document; estilo();
 [].forEach.call(d.querySelectorAll('[data-jugada]:not([data-ya])'),function(el){ el.setAttribute('data-ya','1'); llenar(el); });
}
/* ¿la tarjeta da un consejo? «Todavía no hay cuotas» no cuenta */
function contesto(h){ return /class="rz (si|es|nv)"/.test(h||'')&&!/Todavía no hay cuotas/.test(h); }
function llenar(el){
 var x; try{ x=JSON.parse(el.getAttribute('data-jugada')); }catch(e){ el.innerHTML=''; return; }
 leer(x).then(function(h){ el.innerHTML=h||''; var v=el.closest&&el.closest('.v4'); if(v&&contesto(h)) v.setAttribute('data-rz','1'); },function(){ el.innerHTML='<div class="rz"><h3>No pude leer los precios</h3><p>Revisa la conexión.</p><button type="button">Probar otra vez</button></div>'; el.querySelector('button').onclick=function(e){ e.stopPropagation(); el.innerHTML=espera(); llenar(el); }; });
}
/* la jugada en DATOS para la pantalla nueva del partido (partido.js): mismo cerebro (OVACalculadora.jugadaDatos), guardada 90 s */
function datos(x){ var k='d|'+clave(x), m=MEM[k]; if(m&&(m.p||(m.t&&Date.now()-m.t<(m.v&&m.v.corta?5e3:9e4)))) return m.p||Promise.resolve(m.v);
 var p=cargar().then(function(){ return root.OVACalculadora.jugadaDatos(x); }).then(function(v){ MEM[k]={t:Date.now(),v:v}; return v; },function(e){ delete MEM[k]; throw e; }); MEM[k]={p:p}; return p; }
var API={datos:datos,mejor:mejor,empezo:empezo,cuota:cuota,contesto:contesto,hueco:hueco,toca:toca,buscar:buscar,clave:clave,PIEZAS:PIEZAS};
root.OVALaJugada=API; if(typeof module!=='undefined'&&module.exports) module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
