/* OVA · extras v1
   1) RESPALDO que sobrevive: copia automática de tus picks en IndexedDB (aparte de localStorage), con
      aviso para restaurar si Safari te borra el registro, y exportar/importar de un toque.
   2) HOY: resumen compartido para el hub (pendientes, récord, favoritos que cada app calculó).
   3) Registro del service worker (la app abre aunque no haya internet).
   No toca ningún cálculo de ninguna app. Todo va en try/catch: si algo falla, las apps siguen igual. */
(function(root){
"use strict";

var REG_KEYS={mlb:'ventaja_picks_v1', fut:'ova_futbol_registro_v1', nba:'ova_nba_registro_v1', nhl:'ova_nhl_registro_v1', nfl:'ova_nfl_registro_v1'};
var KEYS=['ventaja_picks_v1','ova_futbol_registro_v1','ova_futbol_combinada_v1','ova_futbol_params_v1',
  'ova_futbol_veredictos_v2','ova_nba_registro_v1','ova_nba_comb_v1','ova_nba_params_v1','ova_nba_ver_v1','ova_nhl_registro_v1','ova_nhl_params_v1','ova_nhl_ver_v1','ova_nfl_registro_v1','ova_nfl_params_v1','ova_nfl_ver_v1','ova_skin','ova_auto_v1','ova_tenis_registro_v1','ova_tenis_sup_v1','ova_tiempo_picks_v1'];
/* estas son listas de objetos con id: se mezclan sin duplicar. Lo demas solo se pone si falta. */
var MERGE={ventaja_picks_v1:1,ova_futbol_registro_v1:1,ova_futbol_combinada_v1:1,ova_nba_registro_v1:1,ova_nba_comb_v1:1,ova_nhl_registro_v1:1,ova_nfl_registro_v1:1,ova_auto_v1:1,ova_tenis_registro_v1:1};

function jparse(s){ try{ return JSON.parse(s); }catch(e){ return null; } }
function pad2(n){ return (n<10?'0':'')+n; }
function hoyLocal(d){ d=d||new Date(); return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate()); }

/* ===================== 1. RESPALDO ===================== */
var STORE=null;
function idbStore(){
  if(!root.indexedDB) return null;
  var dbp=null;
  function open(){
    if(dbp) return dbp;
    dbp=new Promise(function(res,rej){
      var r=root.indexedDB.open('ova_respaldo',1);
      r.onupgradeneeded=function(){ r.result.createObjectStore('snap'); };
      r.onsuccess=function(){ res(r.result); };
      r.onerror=function(){ rej(r.error); };
    });
    return dbp;
  }
  return {
    get:function(k){ return open().then(function(db){ return new Promise(function(res,rej){
      var q=db.transaction('snap','readonly').objectStore('snap').get(k);
      q.onsuccess=function(){ res(q.result===undefined?null:q.result); }; q.onerror=function(){ rej(q.error); }; }); }); },
    put:function(k,v){ return open().then(function(db){ return new Promise(function(res,rej){
      var tx=db.transaction('snap','readwrite'); tx.objectStore('snap').put(v,k);
      tx.oncomplete=function(){ res(true); }; tx.onerror=function(){ rej(tx.error); }; }); }); }
  };
}
function getStore(){ if(STORE===null){ try{ STORE=idbStore()||false; }catch(e){ STORE=false; } } return STORE||null; }

function tomar(ls){
  var d={};
  KEYS.forEach(function(k){ var v=ls.getItem(k); if(v!=null && v!=='') d[k]=v; });
  return d;
}
function contarPicks(datos){
  var n=0;
  Object.keys(REG_KEYS).forEach(function(a){
    var arr=jparse(datos[REG_KEYS[a]]); if(Array.isArray(arr)) n+=arr.length;
  });
  return n;
}

/* Copia en IndexedDB. Regla de oro: una copia con picks NUNCA se pisa con una vacia
   (eso es justo lo que pasa cuando Safari borra localStorage), salvo que tu lo hayas aceptado. */
function snapshot(ls){
  var st=getStore(); if(!st) return Promise.resolve({estado:'sin-almacen'});
  var d=tomar(ls), n=contarPicks(d), json=JSON.stringify(d);
  return Promise.all([st.get('ultimo'),st.get('ignorado')]).then(function(r){
    var prev=r[0], ign=r[1];
    if(prev && prev.json===json) return {estado:'igual',picks:n};
    if(prev && prev.picks>0 && n===0 && ign!==prev.t) return {estado:'protegido',picks:prev.picks};
    var p=Promise.resolve();
    if(prev && prev.picks>0 && prev.picks!==n) p=st.put('previo',prev);
    return p.then(function(){ return st.put('ultimo',{t:Date.now(),picks:n,json:json}); })
            .then(function(){ return {estado:'guardado',picks:n}; });
  }).catch(function(){ return {estado:'error'}; });
}
function necesitaRestaurar(ls){
  var st=getStore(); if(!st) return Promise.resolve(null);
  if(contarPicks(tomar(ls))>0) return Promise.resolve(null);
  return Promise.all([st.get('ultimo'),st.get('ignorado')]).then(function(r){
    var s=r[0];
    return (s && s.picks>0 && r[1]!==s.t) ? {t:s.t,picks:s.picks} : null;
  }).catch(function(){ return null; });
}
function estado(ls){
  var st=getStore(); if(!st) return Promise.resolve(null);
  return st.get('ultimo').then(function(s){ return s?{t:s.t,picks:s.picks}:null; }).catch(function(){ return null; });
}
function ignorar(){
  var st=getStore(); if(!st) return Promise.resolve();
  return st.get('ultimo').then(function(s){ return s?st.put('ignorado',s.t):null; }).catch(function(){});
}

/* aplica un objeto {clave: texto} sobre localStorage. Devuelve cuantos picks/filas nuevas entraron. */
function aplicar(datos, ls){
  var nuevos=0;
  Object.keys(datos||{}).forEach(function(k){
    if(KEYS.indexOf(k)<0) return;
    var raw=datos[k]; if(raw==null||raw==='') return;
    if(MERGE[k]){
      var cur=jparse(ls.getItem(k)); if(!Array.isArray(cur)) cur=[];
      var inc=jparse(raw); if(!Array.isArray(inc)) return;
      var ids={}, vistos={};
      cur.forEach(function(x){ if(x&&x.id) ids[x.id]=1; else vistos[JSON.stringify(x)]=1; });
      inc.forEach(function(x){
        if(!x) return;
        if(x.id){ if(!ids[x.id]){ cur.push(x); ids[x.id]=1; nuevos++; } }
        else { var s=JSON.stringify(x); if(!vistos[s]){ cur.push(x); vistos[s]=1; nuevos++; } }
      });
      ls.setItem(k,JSON.stringify(cur));
    }else if(ls.getItem(k)==null){
      ls.setItem(k,raw);
    }
  });
  return nuevos;
}
function restaurarSnapshot(ls){
  var st=getStore(); if(!st) return Promise.reject(new Error('sin almacen'));
  return st.get('ultimo').then(function(s){
    if(!s) throw new Error('no hay copia');
    return aplicar(jparse(s.json)||{},ls);
  });
}
function exportar(ls){
  return JSON.stringify({app:'ova-todo',v:1,fecha:new Date().toISOString(),datos:tomar(ls)});
}
/* acepta el formato nuevo y tambien los respaldos viejos de cada app */
function importar(texto, ls){
  var d=jparse(String(texto||'').trim());
  if(d===null) throw new Error('ese texto no es un respaldo');
  var datos=null;
  if(Array.isArray(d)){ datos={ventaja_picks_v1:JSON.stringify(d)}; }
  else if(d && d.app==='ova-todo' && d.datos){ datos=d.datos; }
  else if(d && d.app==='ova-nba'){
    datos={ova_nba_registro_v1:JSON.stringify(d.registro||[]),ova_nba_comb_v1:JSON.stringify(d.combinada||[])};
    if(d.params) datos.ova_nba_params_v1=JSON.stringify(d.params);
  }else if(d && (d.app==='ova-nhl'||d.app==='ova-nfl')){
    var dp=d.app.slice(4);
    datos={}; datos['ova_'+dp+'_registro_v1']=JSON.stringify(d.registro||[]);
    if(d.params) datos['ova_'+dp+'_params_v1']=JSON.stringify(d.params);
  }else if(d && d.app==='ova-futbol'){
    datos={ova_futbol_registro_v1:JSON.stringify(d.registro||[]),ova_futbol_combinada_v1:JSON.stringify(d.combinada||[])};
    if(d.params) datos.ova_futbol_params_v1=JSON.stringify(d.params);
  }
  if(!datos) throw new Error('formato no reconocido');
  return aplicar(datos,ls);
}
function compartir(ls){
  var txt=exportar(ls), name='ova-respaldo-'+hoyLocal()+'.json', nav=root.navigator||{};
  try{
    if(root.File && nav.canShare && nav.share){
      var f=new root.File([txt],name,{type:'application/json'});
      if(nav.canShare({files:[f]})){
        return nav.share({files:[f],title:'Respaldo OVA'}).then(
          function(){ return {via:'compartir',txt:txt}; },
          function(e){ if(e&&e.name==='AbortError') return {via:'cancelado',txt:txt}; return {via:'texto',txt:txt}; });
      }
    }
  }catch(e){}
  if(nav.clipboard && nav.clipboard.writeText){
    return nav.clipboard.writeText(txt).then(function(){ return {via:'portapapeles',txt:txt}; },function(){ return {via:'texto',txt:txt}; });
  }
  return Promise.resolve({via:'texto',txt:txt});
}

function banner(info){
  try{
    var doc=root.document; if(!doc||!doc.body||doc.getElementById('ovaRestBanner')) return;
    var f=new Date(info.t), cuando=pad2(f.getDate())+'/'+pad2(f.getMonth()+1)+' '+pad2(f.getHours())+':'+pad2(f.getMinutes());
    var d=doc.createElement('div'); d.id='ovaRestBanner';
    d.style.cssText='position:fixed;left:10px;right:10px;top:calc(env(safe-area-inset-top,0px) + 10px);z-index:2147483000;'+
      'background:#2A1A19;color:#F1F5FB;border:1px solid #F87171;border-radius:14px;padding:12px 14px;font:13px/1.45 system-ui,-apple-system,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.6)';
    d.innerHTML='<b style="color:#F87171">Tus picks se borraron de este navegador.</b><br>Tengo una copia del '+cuando+' con '+info.picks+
      ' picks. <div style="margin-top:9px;display:flex;gap:8px"><button id="ovaRestSi" style="flex:1;padding:10px;border:0;border-radius:10px;background:#34D399;color:#04140C;font-weight:700;font-size:14px">Restaurar</button>'+
      '<button id="ovaRestNo" style="flex:1;padding:10px;border:1px solid #6D8299;border-radius:10px;background:transparent;color:#9DB2C8;font-size:14px">Ignorar</button></div>';
    doc.body.appendChild(d);
    doc.getElementById('ovaRestSi').onclick=function(){
      restaurarSnapshot(root.localStorage).then(function(n){ d.innerHTML='<b style="color:#34D399">Listo: '+n+' registros restaurados.</b> Recargando…'; setTimeout(function(){ root.location.reload(); },900); },
        function(){ d.innerHTML='No se pudo restaurar. Prueba desde el inicio → Respaldo.'; });
    };
    doc.getElementById('ovaRestNo').onclick=function(){ ignorar().then(function(){ if(d.parentNode) d.parentNode.removeChild(d); }); };
  }catch(e){}
}

/* Recordatorio de respaldo EXPORTADO. La copia automatica de arriba vive en el mismo Safari que los picks: si borras
   los datos del sitio se van las dos. Un archivo guardado fuera (Notas, Archivos) es el unico respaldo que sobrevive.
   Avisa como mucho una vez al dia, y solo si ya hay picks y hace 14 dias o mas que no exportas (o nunca). */
var EXP_KEY='ova_ultimo_export', AVISO_KEY='ova_export_aviso_dia', DIAS_EXPORT=14;
function marcarExport(ls,ahora){ try{ ls.setItem(EXP_KEY,String(ahora||Date.now())); }catch(e){} }
function recordatorio(ls,ahora){
  try{
    ahora=ahora||Date.now();
    var picks=contarPicks(tomar(ls)); if(!(picks>0)) return null;
    var t=parseFloat(ls.getItem(EXP_KEY));
    var dias=isFinite(t)?Math.floor((ahora-t)/86400000):null;
    if(dias!==null && dias<DIAS_EXPORT) return null;
    if(ls.getItem(AVISO_KEY)===hoyLocal(new Date(ahora))) return null;
    return {dias:dias,picks:picks};
  }catch(e){ return null; }
}
function bannerExport(info){
  try{
    var doc=root.document; if(!doc||!doc.body||doc.getElementById('ovaExpBanner')||doc.getElementById('ovaRestBanner')) return;
    var d=doc.createElement('div'); d.id='ovaExpBanner';
    d.style.cssText='position:fixed;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom,0px) + 10px);z-index:2147482000;'+
      'background:#1B2431;color:#F1F5FB;border:1px solid #F59E0B;border-radius:14px;padding:12px 14px;font:13px/1.45 system-ui,-apple-system,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.6)';
    /* las apps estilizan todos los <button>; con !important por id mandan estos colores (Luego queda discreto, Respaldar resalta) */
    d.innerHTML='<style>#ovaExpBanner #ovaExpSi{background:#F59E0B!important;color:#1A1203!important;border:0!important}'+
      '#ovaExpBanner #ovaExpNo{background:transparent!important;color:#9DB2C8!important;border:1px solid #6D8299!important}</style>'+
      '<b style="color:#F59E0B">Respalda tus picks.</b> '+(info.dias===null?'Todavía no has exportado un respaldo.':'Hace '+info.dias+' días que no exportas un respaldo.')+
      ' Tienes '+info.picks+' picks guardados solo en este navegador.'+
      '<div style="margin-top:9px;display:flex;gap:8px"><button id="ovaExpSi" style="flex:1;padding:10px;border:0;border-radius:10px;background:#F59E0B;color:#1A1203;font-weight:700;font-size:14px">Respaldar ahora</button>'+
      '<button id="ovaExpNo" style="flex:1;padding:10px;border:1px solid #6D8299;border-radius:10px;background:transparent;color:#9DB2C8;font-size:14px">Luego</button></div>';
    doc.body.appendChild(d);
    function quitar(){ if(d.parentNode) d.parentNode.removeChild(d); }
    doc.getElementById('ovaExpSi').onclick=function(){
      compartir(root.localStorage).then(function(r){
        if(r.via==='cancelado') return;
        marcarExport(root.localStorage);
        d.innerHTML='<b style="color:#34D399">Respaldo '+(r.via==='compartir'?'enviado':(r.via==='portapapeles'?'copiado: pégalo en Notas':'generado'))+'.</b>';
        setTimeout(quitar,2500);
      });
    };
    doc.getElementById('ovaExpNo').onclick=function(){
      try{ root.localStorage.setItem(AVISO_KEY,hoyLocal()); }catch(e){}
      quitar();
    };
  }catch(e){}
}
/* cualquier boton de respaldo de las apps cuenta como exportado (index: reg_backup, futbol: btnRespaldar, nba: btnResp) */
function vigilarExport(){
  try{
    var doc=root.document; if(!doc||!doc.addEventListener) return;
    doc.addEventListener('click',function(e){
      try{
        var el=e.target&&e.target.closest?e.target.closest('#reg_backup,#btnRespaldar,#btnResp'):null;
        if(el) marcarExport(root.localStorage);
      }catch(x){}
    },true);
  }catch(e){}
}

var RESP={KEYS:KEYS,tomar:tomar,contarPicks:contarPicks,snapshot:snapshot,necesitaRestaurar:necesitaRestaurar,estado:estado,ignorar:ignorar,
  aplicar:aplicar,restaurarSnapshot:restaurarSnapshot,exportar:exportar,importar:importar,compartir:compartir,
  recordatorio:recordatorio,marcarExport:marcarExport,DIAS_EXPORT:DIAS_EXPORT,
  _setStore:function(s){ STORE=s; }};

/* ===================== 2. HOY ===================== */
function decB(a){ /* ganancia por 1 unidad con cuota americana */
  a=parseFloat(String(a==null?'':a).replace(/[\u2212\u2012-\u2015]/g,'-').replace(/[\s,]/g,''));
  if(!isFinite(a)||a===0) return null;
  return a>0?a/100:100/(-a);
}
function pagoMlb(p){
  if(p.plat==='kalshi'){
    var c=parseFloat(String(p.am)); if(!isFinite(c)) return null;
    if(c>=1&&c<100) c=c/100;
    if(!(c>0&&c<1)) return null;
    return {b:(1-c)/c,fee:0.07*(1-c)};
  }
  var b=decB(p.am); return b==null?null:{b:b,fee:0};
}
function nuevoRec(){ return {g:0,p:0,e:0,pend:0,u:0,n:0}; }
function publicar(app, items, extra){
  try{
    root.localStorage.setItem('ova_hoy_'+app,JSON.stringify({t:Date.now(),fecha:hoyLocal(),dia:(extra&&extra.dia)||null,items:(items||[]).slice(0,15)}));
  }catch(e){}
}
function resumen(ls, ahora){
  ahora=ahora||Date.now();
  var out={pend:[],rec:{mlb:nuevoRec(),fut:nuevoRec(),nba:nuevoRec(),nhl:nuevoRec(),nfl:nuevoRec()},apps:{},tops:[]};
  function cuenta(app,estadoRes,u){
    var r=out.rec[app]; r.n++;
    if(estadoRes==='G'){ r.g++; if(u!=null) r.u+=u; }
    else if(estadoRes==='P'){ r.p++; if(u!=null) r.u+=u; }
    else if(estadoRes==='E'){ r.e++; if(u!=null) r.u+=u; }
    else r.pend++;
  }
  (jparse(ls.getItem(REG_KEYS.mlb))||[]).forEach(function(p){
    if(!p) return;
    var pg=pagoMlb(p), u=null;
    if(p.res==='G') u=pg?pg.b-pg.fee:null; else if(p.res==='P') u=-(1+(pg?pg.fee:0)); else if(p.res==='E') u=-(pg?pg.fee:0);
    cuenta('mlb',p.res||null,u);
    if(!p.res) out.pend.push({app:'mlb',juego:p.juego||'',sel:p.m||'',cuota:p.am!=null?(p.plat==='kalshi'?p.am+'¢':String(p.am)):'',cuando:p.f||''});
  });
  (jparse(ls.getItem(REG_KEYS.fut))||[]).forEach(function(p){
    if(!p) return;
    var res=p.estado==='ganado'?'G':(p.estado==='perdido'?'P':(p.estado==='push'?'E':null)), u=null;
    if(res==='G'){ var b=decB(p.cuota); u=b==null?null:b; } else if(res==='P') u=p.cuota==='sin precio'?null:-1; else if(res==='E') u=0;
    cuenta('fut',res,u);
    if(!res) out.pend.push({app:'fut',juego:(p.local||'')+' vs '+(p.visita||''),sel:p.seleccion||'',cuota:p.cuota!=null?String(p.cuota):'',cuando:p.fecha||''});
  });
  ['nba','nhl','nfl'].forEach(function(ap){
  (jparse(ls.getItem(REG_KEYS[ap]))||[]).forEach(function(p){
    if(!p) return;
    var res=p.estado==='ganado'?'G':(p.estado==='perdido'?'P':(p.estado==='push'?'E':null)), u=null;
    if(res==='G'){ var b=decB(p.cuota); u=b==null?null:b; } else if(res==='P') u=-1; else if(res==='E') u=0;
    cuenta(ap,res,u);
    if(!res){ var dt=p.ts?new Date(p.ts):null;
      out.pend.push({app:ap,juego:(p.aN||'')+' @ '+(p.hN||''),sel:p.seleccion||'',cuota:p.cuota!=null?String(p.cuota):'',cuando:dt?hoyLocal(dt):''}); }
  });
  });
  /* dos picks del mismo juego no son dos apuestas: comparten el mismo resultado de fondo */
  var cont={};
  out.pend.forEach(function(x){ var k=x.app+'|'+x.juego; cont[k]=(cont[k]||0)+1; });
  out.pend.forEach(function(x){ x.corr=cont[x.app+'|'+x.juego]>1; });
  out.pend.sort(function(a,b){ return a.cuando<b.cuando?-1:(a.cuando>b.cuando?1:0); });
  var hoy=hoyLocal(new Date(ahora)), pool=[];
  ['mlb','fut','nba','nhl','nfl'].forEach(function(app){
    var s=jparse(ls.getItem('ova_hoy_'+app));
    if(!s||!Array.isArray(s.items)) return;
    var edadH=(ahora-s.t)/3600000, vigente=(s.fecha===hoy && edadH<12);
    out.apps[app]={t:s.t,edadH:edadH,vigente:vigente,items:s.items};
    if(vigente) s.items.forEach(function(it){ pool.push({app:app,n:it.n,p:+it.p,sub:it.sub||''}); });
  });
  pool.sort(function(a,b){ return b.p-a.p; });
  out.tops=pool.slice(0,6);
  return out;
}
var HOY={publicar:publicar,resumen:resumen,hoyLocal:hoyLocal};

/* ===================== 2b. CLV (futbol y NBA) =====================
   CLV = cuanto mejor (o peor) fue tu precio que el de cierre. Se mide en puntos de probabilidad implicita:
   (implicita del cierre) - (implicita de lo que pagaste). Positivo = compraste mas barato que el cierre.
   Igual que en MLB (index.html, clvPts): en los picks de ganador (ML / 1X2) cierre.js la rellena sola desde ESPN (sin margen); en el resto la escribes tu, del mismo lado y la misma casa.
   Acepta americana (-175, +120) o centavos de Kalshi (64). No inventa ningun cierre. */
function escH(x){ return String(x==null?'':x).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function impPct(x){
  var n=parseFloat(String(x==null?'':x).replace(/[−‒-―]/g,'-').replace(/[\s,]/g,'').replace(/(¢|c)$/i,''));
  if(!isFinite(n)||n===0) return null;
  if(Math.abs(n)<100) return (n>0&&n<100)?n:null;               /* centavos de Kalshi = probabilidad directa */
  return n>0?100/(n+100)*100:(-n)/(-n+100)*100;                  /* americana */
}
function clvPts(p){
  var a=impPct(p&&p.cuota), b=impPct(p&&p.cierre);
  if(a==null||b==null) return null;
  return b-a;
}
function resumenCLV(arr){
  var n=0,suma=0,gana=0;
  (arr||[]).forEach(function(p){ var c=clvPts(p); if(c!=null){ n++; suma+=c; if(c>0) gana++; } });
  return {n:n, prom:n?suma/n:null, ganaPct:n?gana/n*100:null};
}
function filaCLV(p){
  var c=clvPts(p), t=c==null?'sin cierre':('CLV '+(c>0?'+':'')+c.toFixed(1)+' pts');
  return '<div class="nota" style="margin:2px 0 9px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span>Cierre</span>'+
    '<input class="ova-cie" data-id="'+escH(p.id)+'" inputmode="text" autocomplete="off" placeholder="-175 o 64" value="'+escH(p.cierre==null?'':p.cierre)+'" '+
    'style="width:96px;padding:6px 8px;border-radius:8px;border:1px solid #6D8299;background:transparent;color:inherit;font:inherit">'+
    '<span style="'+(c==null?'':(c>0?'color:#34D399':'color:#F87171'))+'">'+escH(t)+'</span></div>';
}
function resumenCLVHtml(arr){
  var R=resumenCLV(arr);
  var h='<div class="kpi" style="margin-top:10px">'+
    '<div><b>'+(R.prom==null?'—':(R.prom>0?'+':'')+R.prom.toFixed(1))+'</b><small>CLV promedio en puntos ('+R.n+' con cierre)</small></div>'+
    '<div><b>'+(R.ganaPct==null?'—':R.ganaPct.toFixed(0)+'%')+'</b><small>picks que le ganaron al cierre</small></div></div>';
  if(R.n===0) h+='<div class="nota">En los picks de ganador el cierre se rellena solo cuando termina el juego. Para el resto, escribe la cuota de cierre de cada pick (la última antes de que empiece el juego, mismo lado y misma casa). Sin eso no hay CLV.</div>';
  else if(R.n<25) h+='<div class="nota">Con '+R.n+' picks el CLV todavía no dice nada firme. A partir de 30 o 40 empieza a tener lectura.</div>';
  else if(R.prom>0) h+='<div class="nota">CLV positivo: tus precios le están ganando al cierre. Vale más que el resultado de la semana.</div>';
  else h+='<div class="nota">CLV en cero o negativo: el cierre te está ganando. Si se sostiene sobre 40 picks, el método no está dando ventaja, por bien que te haya ido en resultados.</div>';
  h+='<div class="nota">CLV = tu precio contra el de cierre, en puntos de probabilidad. En spread y total, anota el cierre a la misma línea que tomaste; si la línea se movió, déjalo vacío.</div>';
  return h;
}
/* engancha el campo «Cierre» de cada fila. getArr/setArr leen y guardan el registro de la app; repintar vuelve a dibujarlo. */
function ligarCLV(cont,getArr,setArr,repintar){
  try{
    if(!cont||cont.__ovaClv) return; cont.__ovaClv=true;
    cont.addEventListener('change',function(e){
      var el=e.target; if(!el||!el.classList||!el.classList.contains('ova-cie')) return;
      var id=el.getAttribute('data-id'), a=getArr(), v=String(el.value||'').trim();
      for(var i=0;i<a.length;i++) if(String(a[i].id)===id){ a[i].cierre=v===''?null:v; }
      setArr(a); repintar();
    });
  }catch(e){}
}
var CLV={impPct:impPct,clvPts:clvPts,resumen:resumenCLV,fila:filaCLV,resumenHtml:resumenCLVHtml,ligar:ligarCLV};

/* ===================== 3. arranque ===================== */
function init(){
  try{ if(root.navigator && root.navigator.storage && root.navigator.storage.persist) root.navigator.storage.persist(); }catch(e){}
  try{
    if(root.navigator && 'serviceWorker' in root.navigator && /^https?:$/.test(root.location.protocol))
      root.navigator.serviceWorker.register('sw.js').catch(function(){});
  }catch(e){}
  setTimeout(function(){
    try{
      necesitaRestaurar(root.localStorage).then(function(info){ if(info) banner(info); });
      snapshot(root.localStorage);
    }catch(e){}
  },2500);
  SELLO.iniciar();
  vigilarExport();
  setTimeout(function(){
    try{ var r=recordatorio(root.localStorage); if(r) bannerExport(r); }catch(e){}
  },6000);
  try{
    setInterval(function(){ try{ snapshot(root.localStorage); }catch(e){} },30000);
    root.document.addEventListener('visibilitychange',function(){ if(root.document.hidden){ try{ snapshot(root.localStorage); }catch(e){} } });
  }catch(e){}
}

/* ===================== 4. MEMORIA DEL TELEFONO (auditoria 4) =====================
   Safari da ~5 MB para todo el sitio. Las apps guardan copias de datos que se pueden volver a bajar (archivo de NHL/NFL,
   temporada de NBA, lesionados, ligas de futbol). Antes, si se llenaba, guardar un pick fallaba EN SILENCIO.
   Ahora: si no cabe, se borran esas copias (nunca picks, banca ni ajustes) y se reintenta; si aun asi no cabe, se avisa. */
var CACHE_RE=/^(ova_(nhl|nfl)_hist_v2|ova_nba_temp_\d+|ova_les_(nba|nhl|nfl)|ova_odds_(nba|nhl|nfl)|ova_futbol_(actual|pasada|tiros)_.+|ova_sel_hist_v1)$/;
var MEM={
  CACHE_RE:CACHE_RE, TOPE:5*1024*1024, avisado:false,
  uso:function(ls){
    var t=0,c=0,n=0;
    try{ for(var i=0;i<ls.length;i++){ var k=ls.key(i), v=ls.getItem(k)||'', b=(k.length+v.length)*2; t+=b; n++; if(CACHE_RE.test(k)) c+=b; } }catch(e){}
    return {total:t,cache:c,claves:n,pct:t/MEM.TOPE};
  },
  liberar:function(ls,menos){
    var ks=[];
    try{ for(var i=0;i<ls.length;i++){ var k=ls.key(i); if(k!==menos && CACHE_RE.test(k)) ks.push(k); } ks.forEach(function(k){ ls.removeItem(k); }); }catch(e){}
    return ks.length;
  },
  avisar:function(){
    if(MEM.avisado) return; MEM.avisado=true;
    try{
      var d=root.document; if(!d||!d.body) return;
      var b=d.createElement('div');
      b.setAttribute('style','position:fixed;left:10px;right:10px;bottom:84px;z-index:99999;background:#7a1d1d;color:#fff;border-radius:12px;padding:12px 14px;font:600 13.5px system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.5)');
      b.textContent='⚠️ La memoria del teléfono para OVA está llena: lo último no se pudo guardar. Abre Herramientas → 🩺 Salud y exporta tus picks. (Toca para cerrar)';
      b.addEventListener('click',function(){ if(b.parentNode) b.parentNode.removeChild(b); });
      d.body.appendChild(b);
    }catch(e){}
  },
  /* envuelve setItem: si no cabe, libera copias y reintenta una vez */
  proteger:function(ls,Proto){
    try{
      if(!ls||!Proto||Proto.__ovaMem) return false;
      var orig=Proto.setItem;
      Proto.setItem=function(k,v){
        try{ return orig.call(this,k,v); }
        catch(err){
          if(this!==ls) throw err;
          if(MEM.liberar(ls,String(k))>0){ try{ return orig.call(this,k,v); }catch(err2){ if(!CACHE_RE.test(String(k))) MEM.avisar(); throw err2; } }
          if(!CACHE_RE.test(String(k))) MEM.avisar();
          throw err;
        }
      };
      Proto.__ovaMem=true; return true;
    }catch(e){ return false; }
  }
};
try{ if(root.localStorage && root.Storage) MEM.proteger(root.localStorage,root.Storage.prototype); }catch(e){}

root.OVAMemoria=MEM;

/* ===================== 5. SELLO DE ACTUALIZACION (todas las apps) =====================
   sello.js (lo genera scripts/sello.js en cada subida) trae la fecha del último cambio y una huella de la app.
   Aquí: la cabecera muestra «act. 11 nov» en vez de un número a mano, y si el sello del servidor ya es otro, avisa. */
var MESES_S=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
var SELLO={
  app:function(ruta){ ruta=String(ruta||''); var m=/(?:^|\/)(nhl|nfl|tenis|nba|futbol)\.html/.exec(ruta); if(m) return m[1]; return /(?:^|\/)(index\.html)?$/.test(ruta)?'mlb':null; },
  texto:function(f){ var m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(String(f||'')); return (m&&MESES_S[+m[2]-1])?'act. '+(+m[3])+' '+MESES_S[+m[2]-1]:''; },
  leer:function(txt){ try{ var m=/OVA_SELLO=\n(.+)\n/.exec(String(txt||'')); return m?JSON.parse(m[1]):null; }catch(e){ return null; } },
  hayNueva:function(mio,srv,ap){ return !!(mio&&srv&&mio[ap]&&srv[ap]&&mio[ap].h&&srv[ap].h&&mio[ap].h!==srv[ap].h); },
  avisar:function(){
    try{
      var d=root.document; if(!d||!d.body||d.getElementById('ovaNueva')) return;
      var b=d.createElement('button'); b.id='ovaNueva'; b.type='button';
      b.setAttribute('style','position:fixed;left:10px;right:10px;top:calc(8px + env(safe-area-inset-top,0px));z-index:99998;background:#1d4d7a;color:#fff;border:0;border-radius:12px;padding:11px 14px;font:600 13.5px system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.5);text-align:left');
      b.textContent='🔄 Hay una versión nueva de la app. Toca aquí para actualizar.';
      b.addEventListener('click',function(){ try{ root.location.reload(); }catch(e){} });
      d.body.appendChild(b);
    }catch(e){}
  },
  iniciar:function(){
    try{
      var ap=SELLO.app(root.location&&root.location.pathname), S=root.OVA_SELLO; if(!ap||!S||!S[ap]) return;
      var t=SELLO.texto(S[ap].f), sp=root.document.querySelector('h1 .ver');
      if(sp&&t){ sp.textContent=t; sp.setAttribute('title','Último cambio de la app: '+S[ap].f); }
      if(!root.fetch) return;
      root.fetch('sello.js?t='+Date.now(),{cache:'no-store'}).then(function(r){ return r.ok?r.text():null; }).then(function(x){ if(SELLO.hayNueva(S,SELLO.leer(x),ap)) SELLO.avisar(); }).catch(function(){});
    }catch(e){}
  }
};
root.OVASello=SELLO;
root.OVARespaldo=RESP; root.OVAHoy=HOY; root.OVACLV=CLV;
if(typeof module!=='undefined' && module.exports){ module.exports={OVARespaldo:RESP,OVAHoy:HOY,OVACLV:CLV,OVAMemoria:MEM,OVASello:SELLO}; }
else if(root.document){
  if(root.document.readyState==='loading') root.document.addEventListener('DOMContentLoaded',init); else init();
}
})(typeof window!=='undefined'?window:globalThis);
