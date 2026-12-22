/* 🔄 CAMBIÓ EL FAVORITO (22-dic-2026, aprobado por Osvaldo con muestra): tarjeta en Hoy, debajo de la jugada del día.
   Sale cuando el favorito de un juego de HOY (NBA, NHL, NFL) no es el mismo con que abrió y su % se movió 5 puntos o más.
   Abrió = moneyline de apertura de DraftKings (rama «datos», odds-<dep>.json). Ahora = el mismo % que enseña la lista de Hoy (uno_scan_v1).
   La razón sale de los lesionados (lesiones-<dep>.json): solo se dice «Qué pasó» si falta alguien que pesa en el equipo que dejó de ser favorito;
   si no, dice lo que se sabe o que no hay baja que lo explique. No calcula ni cambia ningún %, no guarda nada y no es una jugada:
   el favorito nuevo gana 54 de cada 100 (docs/MEDICION-MOVIMIENTO-2026-11.md).
   Va aparte de uno.js porque uno.js entra en la huella del motor (scripts/historial_fijo.js). */
(function(root){
'use strict';
var MIN=0.05, MAX=3, DEPS={nba:1,nhl:1,nfl:1}, BASE='https://raw.githubusercontent.com/osvaldoalvarez0113-source/ODDX/datos/';
/* ---------- puras ---------- */
function imp(a){ a=parseFloat(String(a==null?'':a).replace('−','-').replace(/^even$/i,'100')); return isFinite(a)&&Math.abs(a)>=100?(a>0?100/(a+100):-a/(100-a)):null; }
/* % del local con que abrió, sin comisión; null si no está */
function abrio(o){ var m=o&&o.o&&o.o.moneyline, h=m&&m.home&&m.home.open&&imp(m.home.open.odds), a=m&&m.away&&m.away.open&&imp(m.away.open.odds); return h&&a?h/(h+a):null; }
var dia=function(ts){ return new Date(ts-6*36e5).toISOString().slice(0,10); };   /* el mismo «día de Houston» de uno.js */
/* las bajas del equipo: {n:[nombres], pesa, ts}; primero las que pesan de las últimas 36 h; si no hay, las «Out» de las últimas 48 h */
function faltan(les,id,ahora){
 var E=(les&&les.equipos)||{}, nom=Object.keys(E).find(function(k){ return String(E[k].id)===String(id); }); if(!nom) return null;
 var out=(E[nom].l||[]).filter(function(p){ return /^out/i.test(p.s||''); }), sigue=function(n){ return out.some(function(p){ return p.n===n; }); };
 var b=((les.bajas)||[]).filter(function(x){ return x.eq===nom&&sigue(x.n); }).sort(function(x,y){ return (y.pesa?1:0)-(x.pesa?1:0); });
 if(b.some(function(x){ return x.pesa; })) return {pesa:true,n:b.slice(0,3).map(function(x){ return x.n; }),ts:Date.parse(b[0].v)||0};
 var r=out.filter(function(p){ var t=Date.parse(p.f); return t&&ahora-t<48*36e5; }).slice(0,3); return r.length?{pesa:false,n:r.map(function(p){ return p.n; }),ts:0}:null;
}
/* jg = los juegos de Hoy {g, gan:{p, lado}}; odds y les = {dep: archivo} */
function cambios(jg,odds,les,ahora,dep){
 return (jg||[]).map(function(z){
  var g=z&&z.g, n=z&&z.gan; if(!g||!n||!DEPS[g.dep]||(dep&&g.dep!==dep)||!(g.ts>ahora)||dia(g.ts)!==dia(ahora)||!(n.p>0.5)) return null;
  var A=odds[g.dep], ab=abrio(A&&A.juegos&&A.juegos[g.id]); if(ab===null) return null;
  var ya=n.lado==='L'?n.p:1-n.p; if((ab-0.5)*(ya-0.5)>=0||Math.abs(ya-ab)<MIN) return null;
  var L=ya>0.5; return {g:g,ab:ab,ya:ya,sube:L?g.h:g.a,baja:L?g.a:g.h,p:n.p,falta:faltan(les[g.dep],(L?g.a:g.h).id,ahora)};
 }).filter(Boolean).sort(function(a,b){ return a.g.ts-b.g.ts; });
}
var esc=function(s){ return String(s).replace(/[&<>"']/g,function(c){ return '&#'+c.charCodeAt(0)+';'; }); }, y=function(l){ return l.length<2?l.join(''):l.slice(0,-1).join(', ')+' y '+l[l.length-1]; };
var hora=function(ts){ return new Date(ts).toLocaleTimeString('es-US',{hour:'numeric',minute:'2-digit',timeZone:'America/Chicago'}).replace(/^0/,''); };
function razon(c,ahora){
 var f=c.falta, b=esc(c.baja.c); if(!f) return '<p><b>Por qué:</b> no encontré una baja que lo explique.</p>'; var n=esc(y(f.n)), v=f.n.length>1;
 if(f.pesa) return '<p><b>Qué pasó:</b> '+b+' juega sin '+n+'.'+(f.ts?(v?' Se supo':' La baja se supo')+(dia(f.ts)===dia(ahora)?' hoy cerca de las '+hora(f.ts).replace(/\.?$/,'.'):' ayer.'):'')+'</p>';
 return '<p><b>Lo que se sabe:</b> a '+b+(v?' le faltan ':' le falta ')+n+'. No está claro que sea por eso.</p>';
}
function tarjeta(c,ahora){
 var fila=function(t,h){ var L=Math.round(100*h), V=100-L; return '<div class="cfG"><span>'+t+'</span><div class="cfB"><i class="v" style="width:'+V+'%">'+V+'%</i><i class="l" style="width:'+L+'%">'+L+'%</i></div></div>'; };
 return '<button type="button" class="cfT" data-a="abre" data-k="'+esc(c.g.key)+'"><span class="cfK"><span>'+esc(c.g.liga||c.g.dep.toUpperCase())+'</span><span>'+esc(hora(c.g.ts))+'</span></span><span class="cfF">'+esc(c.sube.c)+' pasó a ser el favorito contra '+esc(c.baja.c)+'</span>'+
  '<span class="cfN"><b>'+esc(c.g.a.c)+'</b><b>'+esc(c.g.h.c)+'</b></span>'+fila('Abrió',c.ab)+fila('Ahora',c.ya)+'<span class="cfQ">'+razon(c,ahora)+'<p class="m">'+(c.p<0.55?'Sigue siendo un juego parejo.':c.falta&&c.falta.pesa?'El '+Math.round(100*c.p)+'% ya cuenta '+(c.falta.n.length>1?'esas bajas. No las sumes':'esa baja. No la sumes')+' otra vez.':'El '+Math.round(100*c.p)+'% ya cuenta lo que se sabe.')+'</p></span></button>';
}
function html(l,ahora){ return l.length?'<h2>Cambió el favorito</h2>'+l.slice(0,MAX).map(function(c){ return tarjeta(c,ahora); }).join('')+'<p class="ley">No es una jugada: es para que no uses la información de la mañana. El favorito nuevo gana 54 de cada 100.</p>':''; }
var API={abrio:abrio,faltan:faltan,cambios:cambios,razon:razon,html:html}; root.OVACambio=API; if(typeof module!=='undefined'&&module.exports) module.exports=API;
/* ---------- pantalla ---------- */
var doc=root.document, m=doc&&doc.getElementById('uno'); if(!m||!root.MutationObserver) return;
var O={}, X={}, T={}, st=doc.createElement('style');
st.textContent='.cfT{display:block;width:100%;background:var(--hoja);border:1px solid var(--raya);border-radius:16px;padding:14px 16px;margin:10px 0}.cfT p{margin:0 0 6px}.cfT .m,.cfK,.cfG,.cfN{color:var(--mut)}.cfT .m{font-size:15px;margin:0}.cfK,.cfN{display:flex;justify-content:space-between;gap:10px;font-size:14px}.cfF{display:block;font-size:20px;font-weight:500;line-height:1.2;margin:8px 0 12px}'+
 '.cfN{padding-left:64px}.cfN b{font-weight:500}.cfN b:first-child{color:var(--b2)}.cfN b:last-child{color:var(--bt)}.cfG{display:grid;grid-template-columns:54px minmax(0,1fr);gap:10px;align-items:center;margin:7px 0;font-size:14px}.cfB{display:flex;height:32px;border-radius:9px;overflow:hidden}.cfB i{display:flex;align-items:center;padding:0 9px;font-style:normal;font-size:18px;font-weight:300;font-variant-numeric:tabular-nums}.cfB .v{background:#16273a;color:var(--b2)}.cfB .l{background:#2e2714;color:var(--bt);justify-content:flex-end}.cfQ{display:block;border-top:1px solid var(--raya);margin-top:12px;padding-top:10px;font-size:16px}.cfQ b{font-weight:500}';
doc.head.appendChild(st);
function juegos(){ try{ return ((JSON.parse(root.localStorage.getItem('uno_scan_v1')||'{}').x)||{}).jg||[]; }catch(e){ return []; } }
/* un pedido por deporte con juegos hoy, cada 10 min como mucho */
function traer(){ var t=Date.now(), d={}; juegos().forEach(function(z){ if(z&&z.g&&DEPS[z.g.dep]&&z.g.ts>t&&dia(z.g.ts)===dia(t)) d[z.g.dep]=1; });
 Object.keys(d).forEach(function(k){ if(t-(T[k]||0)<6e5) return; T[k]=t; var q='?v='+Math.floor(t/3e5), j=function(u){ return root.fetch(BASE+u+q).then(function(r){ if(!r.ok) throw 0; return r.json(); }); };
  Promise.all([j('odds-'+k+'.json'),j('lesiones-'+k+'.json').catch(function(){ return null; })]).then(function(r){ O[k]=r[0]; X[k]=r[1]; pon(); }).catch(function(){ T[k]=t-54e4; }); }); }   /* si falla, otra vez en 1 minuto */
function pon(){
 try{ var h=m.querySelector('.hero'), s=m.querySelector('.cfS'); if(!h){ if(s) s.remove(); return; } traer();
  var c=m.querySelector('.chs [data-a="fdep"].on'), t=Date.now(), x=html(cambios(juegos(),O,X,t,c?c.getAttribute('data-n'):''),t);
  if(!x){ if(s) s.remove(); return; } if(s&&s._x===x&&s.previousElementSibling===h) return; if(!s){ s=doc.createElement('section'); s.className='sec cfS'; } s._x=x; s.innerHTML=x; h.insertAdjacentElement('afterend',s);
 }catch(e){ if(root.console) root.console.error('cambio',e); }
}
new MutationObserver(pon).observe(m,{childList:true,subtree:true}); pon();
})(typeof window!=='undefined'?window:globalThis);
