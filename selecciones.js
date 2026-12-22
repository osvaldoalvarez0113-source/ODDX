/* OVA Fútbol · Selecciones (países) — v2.
   Se carga DESPUÉS de mejoras.js. Todo sale de ESPN (no toca worldfootball).
   Agrega al selector: UEFA Nations League, Concacaf Nations League y Amistosos.
   Sin modelo Poisson. En su lugar:
     1) Rating Elo de cada selección (con probabilidad de ganar/empatar/perder),
     2) Forma: últimos 6 partidos con rival, marcador, tipo de partido y Elo del rival,
     3) Cara a cara de los últimos 4 años,
     4) Tipo de partido (amistoso / Liga de Naciones / eliminatoria / torneo / Mundial);
        los amistosos pesan menos en el Elo (K 25 contra 50-75).
   El historial se baja una sola vez y queda guardado en el teléfono (después solo baja lo nuevo). */
(function(){
/* nombres y escudos de ESPN: se limpian en el origen porque luego se pintan con innerHTML */
function nomSeguro(s){ return String(s==null?'':s).replace(/[<>"`]/g,'').trim(); }
function urlSegura(u){ u=String(u||''); return /^https?:\/\/[^\s"'<>`]+$/.test(u)?u:''; }
 try{
  var SEL = {
   uefanl:     {nombre:'UEFA Nations League',      slugs:['uefa.nations']},
   concacafnl: {nombre:'Concacaf Nations League',  slugs:['concacaf.nations.league']},
   amistosos:  {nombre:'Amistosos de selecciones', slugs:['fifa.friendly']},
   /* todos los torneos de selecciones (eliminatorias, Copa Asia, AFCON, Copa Oro...): la lista sale de hist-selecciones.json (torneos.yml) */
   seltodas:   {nombre:'Selecciones: todos los torneos', slugs:['fifa.friendly'], todas:true}
  };
  var TIPO_LIGA = {uefanl:'liga de naciones', concacafnl:'liga de naciones', amistosos:'amistoso'};
  var ARCH = null, ARCH_PROM = null;   /* hist-selecciones.json: 4 años de partidos + próximos 21 días + medición */
  function cargarArchivo(){
   if(ARCH_PROM) return ARCH_PROM;
   ARCH_PROM = fetch('hist-selecciones.json?v='+Math.floor(Date.now()/36e5)).then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })
    .then(function(j){ if(!j || !j.p || j.p.length < 500) throw new Error('archivo incompleto'); ARCH = j; return j; })
    .catch(function(e){ ARCH_PROM = null; throw e; });
   return ARCH_PROM;
  }
  var DIAS_ATRAS = 1, DIAS_ADELANTE = 21;

  // Competencias de selecciones para armar el historial (el código de ESPN es mi mejor intento en varias:
  // las que no respondan se saltan solas y salen en 🔍 Diagnóstico).
  var SLUGS_H = [
   ['fifa.friendly','amistoso'],
   ['uefa.nations','liga de naciones'],
   ['concacaf.nations.league','liga de naciones'],
   ['fifa.worldq.uefa','eliminatoria'],
   ['fifa.worldq.concacaf','eliminatoria'],
   ['fifa.worldq.conmebol','eliminatoria'],
   ['fifa.worldq.afc','eliminatoria'],
   ['fifa.worldq.caf','eliminatoria'],
   ['uefa.euroq','eliminatoria'],
   ['fifa.world','mundial'],
   ['uefa.euro','torneo'],
   ['conmebol.america','torneo'],
   ['concacaf.gold','torneo'],
   ['caf.nations','torneo'],
   ['afc.asian.cup','torneo']
  ];
  // K del Elo por tipo de partido (los amistosos pesan la mitad que un partido oficial)
  /* Medido fuera de muestra (docs/MEDICION-HUECOS-2026-11.md), 3,329 partidos 2023-26: 0.9165 -> 0.9050, z -4.8. El mercado sigue mejor (0.893 contra 0.829). */
  var KT = {amistoso:25, 'liga de naciones':50, eliminatoria:50, torneo:62.5, mundial:75};
  // ventaja de local (en puntos Elo): menor en amistosos y torneos, donde parte de los partidos son en cancha neutral
  var HA = {eliminatoria:60, 'liga de naciones':60, amistoso:40, torneo:40, mundial:40};
  var TIPO_TXT = {amistoso:'amistoso', 'liga de naciones':'Liga de Naciones', eliminatoria:'eliminatoria', torneo:'torneo', mundial:'Mundial'};
  var CK = 'ova_sel_hist_v1';

  // registrar en las tablas globales que ya usa la app
  Object.keys(SEL).forEach(function(k){
   LIGAS[k] = {nombre:SEL[k].nombre, esCopa:true, esSeleccion:true, urlPartidos:''};
   ESPN_SLUG[k] = SEL[k].slugs[0];
  });

  // opciones en el selector
  var sel = document.getElementById('ligaSel');
  if(sel && !sel.querySelector('optgroup[data-sel]')){
   var og = document.createElement('optgroup');
   og.label = 'Selecciones (países)';
   og.setAttribute('data-sel','1');
   og.innerHTML =
    '<option value="uefanl">🇪🇺 UEFA Nations League</option>'+
    '<option value="concacafnl">🌎 Concacaf Nations League</option>'+
    '<option value="amistosos">🌍 Amistosos de selecciones</option>'+
    '<option value="seltodas">🌐 Selecciones: todos los torneos</option>';
   sel.appendChild(og);
  }

  function esSel(){ return !!(LIGAS[LIGA_ACTUAL] && LIGAS[LIGA_ACTUAL].esSeleccion); }
  function escS(s){ return String(s==null?'':s).replace(/[<>&"]/g,function(c){ return {'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]; }); }

  // ================= ESPN: partidos de los próximos días (con bandera) =================
  function parseDia(json){
   var out = [];
   ((json && json.events) || []).forEach(function(e){
    var comp = e.competitions && e.competitions[0];
    if(!comp || !comp.competitors || comp.competitors.length < 2) return;
    var h = null, a = null;
    comp.competitors.forEach(function(c){ if(c.homeAway==='home') h = c; else if(c.homeAway==='away') a = c; });
    if(!h || !a){ h = comp.competitors[0]; a = comp.competitors[1]; }
    if(!h.team || !a.team) return;
    var st = (e.status && e.status.type) || (comp.status && comp.status.type) || {};
    var ts = Date.parse(e.date); if(!isFinite(ts)) return;
    var gl = numESPN(h.score), gv = numESPN(a.score);
    var terminado = st.completed === true && gl !== null && gv !== null;
    var enVivo = st.state === 'in';
    var d = new Date(ts);
    out.push({
     id: e.id,
     local: nomSeguro(h.team.displayName || h.team.name), visita: nomSeguro(a.team.displayName || a.team.name),
     escudoLocal: urlSegura(h.team.logo), escudoVisita: urlSegura(a.team.logo),
     hrefLocal: null, hrefVisita: null,
     ts: ts, fecha: fechaPunto(d), hora: '',
     horaLocal: d.toLocaleTimeString([], {hour:'numeric', minute:'2-digit'}),
     terminado: terminado, enVivo: enVivo && !terminado,
     marcadorVivo: (enVivo && !terminado && gl !== null && gv !== null) ? {l:gl, v:gv} : null,
     golesLocal: terminado ? gl : null, golesVisita: terminado ? gv : null
    });
   });
   return out;
  }
  function bajarSlug(slug, dias, errores){
   var out = [], i = 0, activos = 0;
   return new Promise(function(resolve){
    function sig(){
     while(activos < 8 && i < dias.length){
      (function(dia){
       activos++;
       fetch(ESPN_BASE + slug + '/scoreboard?dates=' + ymd(dia))
        .then(function(r){ if(!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function(j){ out = out.concat(parseDia(j)); })
        .catch(function(e){ errores.push(ymd(dia) + ': ' + e.message); })
        .then(function(){ activos--; sig(); });
      })(dias[i++]);
     }
     if(i >= dias.length && activos === 0) resolve(out);
    }
    sig();
   });
  }

  // ================= historial de selecciones (para Elo, forma y cara a cara) =================
  var HIST = [], HIST_PROM = null, HIST_ANIOS = 4, HIST_DIAG = null;
  var ELO = {mapa:{}, d0:0.25, bt:{n:0}, total:0};

  function prog(txt){
   var e = document.getElementById('estado');
   if(e && esSel()){ e.className = 'estado'; e.textContent = txt; }
  }
  function pool(tareas, n){
   return new Promise(function(res){
    var out = new Array(tareas.length), i = 0, act = 0, hechos = 0;
    if(!tareas.length) return res(out);
    function sig(){
     while(act < n && i < tareas.length){
      (function(k){
       act++;
       tareas[k]().then(function(r){ out[k] = r; }, function(){ out[k] = []; }).then(function(){
        act--; hechos++;
        if(hechos === tareas.length) res(out); else sig();
       });
      })(i++);
     }
    }
    sig();
   });
  }
  function bajarRango(slug, desde, hasta, errores){
   var trozos = trozosMensuales(desde, hasta);
   return pool(trozos.map(function(t){
    return function(){
     return espnJSON(ESPN_BASE+slug+'/scoreboard?dates='+ymd(t[0])+'-'+ymd(t[1])+'&limit=1000').then(parseESPN).catch(function(e){
      errores.push(slug+' '+ymd(t[0]).slice(0,6)+': '+e.message); return [];
     });
    };
   }), 8).then(function(arrs){ return [].concat.apply([], arrs); });
  }

  /* v3: el historial sale de hist-selecciones.json (lo arma GitHub Actions con los 4 años y todos los torneos).
     Antes el teléfono lo bajaba solo, pero ESPN dejó de aceptar rangos de fechas y se quedaba con 1 año y 4 torneos
     (UAE salía con 1 partido y sin Elo). Encima del archivo solo se bajan los días que faltan. Si el archivo no baja, queda el modo viejo. */
  function iniciarHistorial(){
   if(HIST_PROM) return HIST_PROM;
   HIST_PROM = cargarArchivo().then(function(j){
    var mapa = {}, hoy = new Date(), errores = [];
    j.p.forEach(function(r){ mapa[r[0]] = {id:r[0], l:r[1], v:r[2], gl:r[3], gv:r[4], ts:r[5], t:r[6], sl:r[7]}; });
    /* lo que falta desde que se armó el archivo (normalmente 0-1 día), solo de los torneos con partidos recientes */
    var gen = Date.parse(j.generado) || Date.now(), desde = new Date(gen - 86400000);
    var recientes = {}; j.p.forEach(function(r){ if(r[5] > Date.now()-45*86400000 && r[7]) recientes[r[7]] = 1; });
    (j.prox||[]).forEach(function(x){ if(x.d < Date.now()+86400000) recientes[x.sl] = 1; });
    var slugs = Object.keys(recientes).slice(0, 8);
    var tipoDe = {}; SLUGS_H.forEach(function(s){ tipoDe[s[0]] = s[1]; }); j.p.forEach(function(r){ if(r[7]) tipoDe[r[7]] = r[6]; });
    return Promise.all(slugs.map(function(sl){
     return bajarPorDias(sl, desde, hoy, errores).then(function(evs){
      evs.forEach(function(e){ if(e.terminado && e.id && e.ts) mapa[e.id] = {id:e.id, l:e.local, v:e.visita, gl:e.golesLocal, gv:e.golesVisita, ts:e.ts, t:tipoDe[sl]||'amistoso', sl:sl}; });
     }).catch(function(){});
    })).then(function(){
     var corte = Date.now() - (4*366+10)*86400000;
     var lst = Object.keys(mapa).map(function(k){ return mapa[k]; }).filter(function(m){ return m.ts >= corte; });
     lst.forEach(function(m){ m.kl = claveEq(m.l); m.kv = claveEq(m.v); });
     HIST = lst; HIST_ANIOS = j.anios || 4;
     construirElo();
     HIST_DIAG = {modo:'archivo del repo ('+String(j.generado).slice(0,16).replace('T',' ')+' UTC) + días nuevos', full:false, anios:HIST_ANIOS, total:lst.length,
                  nuevos:lst.length-j.p.length, ok:Object.keys(j.slugs||{}), skip:j.sinRespuesta||[], errores:errores, equipos:Object.keys(ELO.mapa).length};
     if(esSel()){ try{ if(PARTIDOS) pintarEstado(LIGAS[LIGA_ACTUAL]); }catch(e){} }
    });
   }, function(){ HIST_PROM = null; return iniciarHistorialViejo(); });
   return HIST_PROM;
  }
  function iniciarHistorialViejo(){
   if(HIST_PROM) return HIST_PROM;
   var hoy = new Date(), errores = [];
   var cache = leerJSON(CK);
   HIST_PROM = descubrirModoESPN('eng.1').then(function(sonda){
    var modo = sonda.modo;
    var full = !(cache && cache.p && cache.p.length);
    var anios = full ? (modo==='rango' ? 4 : 1) : (cache.anios || 4);
    var desde;
    if(full){ desde = new Date(hoy.getFullYear()-anios, hoy.getMonth(), hoy.getDate()); }
    else { desde = new Date(cache.hasta); desde.setDate(desde.getDate()-6); }
    var lista = full ? SLUGS_H.slice(0, modo==='rango' ? SLUGS_H.length : 4)
                     : SLUGS_H.filter(function(s){ return (cache.ok||[]).indexOf(s[0]) > -1; });
    var nuevos = {}, ok = [], skip = [], i = 0;
    if(full) prog('Bajando historial de selecciones (solo la primera vez, puede tardar)…');
    function siguiente(){
     if(i >= lista.length) return Promise.resolve();
     var s = lista[i++], slug = s[0], tipo = s[1];
     prog('Historial de selecciones: '+i+' de '+lista.length+' ('+slug+')…');
     var prueba = full ? espnJSON(ESPN_BASE+slug+'/scoreboard?dates='+ymd(hoy)) : Promise.resolve(null);
     return prueba.then(function(){
      ok.push(slug);
      var pedido = modo==='rango' ? bajarRango(slug, desde, hoy, errores) : bajarPorDias(slug, desde, hoy, errores);
      return pedido.then(function(evs){
       evs.forEach(function(e){
        if(e.terminado && e.id && e.ts) nuevos[e.id] = {id:e.id, l:e.local, v:e.visita, gl:e.golesLocal, gv:e.golesVisita, ts:e.ts, t:tipo};
       });
      });
     }, function(e){ skip.push(slug+' ('+e.message+')'); }).then(siguiente);
    }
    return siguiente().then(function(){
     if(full && !ok.length) throw new Error('ESPN no respondió para ninguna competencia de selecciones');
     var mapa = {};
     if(cache && cache.p) cache.p.forEach(function(r){ mapa[r[0]] = {id:r[0], l:r[1], v:r[2], gl:r[3], gv:r[4], ts:r[5], t:r[6]}; });
     Object.keys(nuevos).forEach(function(k){ mapa[k] = nuevos[k]; });
     var corte = Date.now() - (anios*366+10)*86400000;
     var lst = Object.keys(mapa).map(function(k){ return mapa[k]; }).filter(function(m){ return m.ts >= corte; });
     lst.forEach(function(m){ m.kl = claveEq(m.l); m.kv = claveEq(m.v); });
     HIST = lst; HIST_ANIOS = anios;
     var okGuardar = full ? ok : (cache.ok || []);
     if(lst.length > 100){
      try{
       localStorage.setItem(CK, JSON.stringify({hasta:hoy.toISOString(), anios:anios, ok:okGuardar,
        p:lst.map(function(m){ return [m.id, m.l, m.v, m.gl, m.gv, m.ts, m.t]; })}));
      }catch(e){}
     }
     construirElo();
     HIST_DIAG = {modo:modo, full:full, anios:anios, total:lst.length, nuevos:Object.keys(nuevos).length,
                  ok:okGuardar, skip:skip, errores:errores, equipos:Object.keys(ELO.mapa).length};
     if(esSel()){ try{ if(PARTIDOS) pintarEstado(LIGAS[LIGA_ACTUAL]); }catch(e){} }
    });
   }).catch(function(e){ HIST_PROM = null; throw e; });
   return HIST_PROM;
  }

  // ================= Elo =================
  function probsDe(dr, d0){
   var E = 1/(1+Math.pow(10, -dr/400));
   var pD = Math.max(0.05, Math.min(0.34, d0*1.2*(1-Math.pow(2*E-1, 2))));
   var pW = Math.max(E-pD/2, 0.01), pL = Math.max(1-E-pD/2, 0.01);
   var s = pW+pD+pL;
   return {L:pW/s, D:pD/s, V:pL/s};
  }
  function construirElo(){
   var lista = HIST.slice().sort(function(a,b){ return a.ts-b.ts; });
   var emp = 0; lista.forEach(function(m){ if(m.gl===m.gv) emp++; });
   var d0 = lista.length ? Math.max(0.15, Math.min(0.32, emp/lista.length)) : 0.25;
   var hoy = Date.now(), desdeBt = hoy - 365*86400000;
   var mapa = {}, bt = {n:0, ok:0, ll:0, llb:0}, fr = {L:1, D:1, V:1}, nfr = 3;
   lista.forEach(function(m){
    var a = mapa[m.kl] || (mapa[m.kl] = {nombre:m.l, r:1500, n:0, ult:0});
    var b = mapa[m.kv] || (mapa[m.kv] = {nombre:m.v, r:1500, n:0, ult:0});
    var ha = HA[m.t] || 0;
    var dr = a.r - b.r + ha, E = 1/(1+Math.pow(10, -dr/400));
    var real = m.gl>m.gv ? 'L' : (m.gl<m.gv ? 'V' : 'D');
    if(m.ts >= desdeBt && a.n >= 5 && b.n >= 5){
     var pr = probsDe(dr, d0);
     var pred = (pr.L>=pr.D && pr.L>=pr.V) ? 'L' : (pr.V>=pr.D ? 'V' : 'D');
     bt.n++; if(pred===real) bt.ok++;
     bt.ll += -Math.log(Math.max(pr[real], 1e-9));
     bt.llb += -Math.log(fr[real]/nfr);
    }
    var S = m.gl>m.gv ? 1 : (m.gl===m.gv ? 0.5 : 0);
    var diff = Math.abs(m.gl-m.gv);
    var G = diff<=1 ? 1 : (diff===2 ? 1.5 : (11+diff)/8);
    var delta = (KT[m.t] || 30) * G * (S-E);
    a.r += delta; b.r -= delta; a.n++; b.n++; a.ult = m.ts; b.ult = m.ts; a.nombre = m.l; b.nombre = m.v;
    fr[real]++; nfr++;
   });
   var rank = Object.keys(mapa).filter(function(k){ return mapa[k].n >= 8 && mapa[k].ult >= hoy-730*86400000; })
    .sort(function(x,y){ return mapa[y].r - mapa[x].r; });
   rank.forEach(function(k,i){ mapa[k].rank = i+1; });
   ELO = {mapa:mapa, d0:d0, bt:bt, total:rank.length};
  }

  // ================= pintar un partido de selecciones =================
  function fechaCorta(ts){ var d = new Date(ts); return d.getDate()+'/'+(d.getMonth()+1)+'/'+String(d.getFullYear()).slice(2); }
  function cuando(ts){ var n = Math.round((new Date().setHours(0,0,0,0)-new Date(ts).setHours(0,0,0,0))/864e5); return n<=0 ? 'hoy' : n===1 ? 'ayer' : (n<45 ? 'hace '+n+' d' : fechaCorta(ts)); }
  function pct1(x){ return (x*100).toFixed(1)+'%'; }
  function am(p){ var v = cuotaJustaAmericana(p); return v===null ? '—' : (v>0?'+':'')+v; }

  function formaHtml(nombre){
   var k = claveEq(nombre);
   var js = HIST.filter(function(m){ return m.kl===k || m.kv===k; }).sort(function(a,b){ return b.ts-a.ts; }).slice(0,6);
   var h = '<div class="observ"><b>'+escS(nombre)+'</b></div>';
   if(!js.length) return h+'<div class="nota">Sin partidos de esta selección en el historial.</div>';
   var v=0, e=0, d=0, gf=0, gc=0, filas = '';
   js.forEach(function(m){
    var local = m.kl===k;
    var f = local ? m.gl : m.gv, c = local ? m.gv : m.gl;
    var rival = local ? m.v : m.l, kr = local ? m.kv : m.kl;
    var res = f>c ? 'V' : (f<c ? 'D' : 'E');
    if(res==='V') v++; else if(res==='D') d++; else e++;
    gf += f; gc += c;
    var er = ELO.mapa[kr];
    filas += '<div class="linea"><span><span class="forma" style="display:inline-flex;margin:0 8px 0 0;vertical-align:middle"><span class="'+res+'">'+res+'</span></span>'+
     escS(rival)+'<br><small style="color:var(--mut2)">'+(TIPO_TXT[m.t]||m.t)+' · '+cuando(m.ts)+(er ? ' · rival Elo '+Math.round(er.r) : '')+'</small></span>'+
     '<b>'+f+'–'+c+'</b></div>';
   });
   return h+'<div class="lineas">'+filas+'</div>'+
    '<div class="nota" style="margin-top:6px">Últimos '+js.length+': '+v+'V '+e+'E '+d+'D · goles '+gf+' a favor, '+gc+' en contra.</div>';
  }

  function h2hHtml(p){
   var kL = claveEq(p.local), kV = claveEq(p.visita);
   var js = HIST.filter(function(m){ return (m.kl===kL && m.kv===kV) || (m.kl===kV && m.kv===kL); })
    .sort(function(a,b){ return b.ts-a.ts; });
   if(!js.length) return '<div class="nota">No se han enfrentado en los últimos '+HIST_ANIOS+' '+(HIST_ANIOS===1?'año':'años')+' (en las competencias que cubre el historial).</div>';
   var vL=0, vV=0, e=0, filas = [];
   js.forEach(function(m){
    var localEsL = m.kl===kL;
    var gA = localEsL ? m.gl : m.gv, gB = localEsL ? m.gv : m.gl;
    if(gA>gB) vL++; else if(gA<gB) vV++; else e++;
    filas.push('<div class="linea"><span>'+escS(m.l)+' – '+escS(m.v)+'<br><small style="color:var(--mut2)">'+(TIPO_TXT[m.t]||m.t)+' · '+fechaCorta(m.ts)+'</small></span><b>'+m.gl+'–'+m.gv+'</b></div>');
   });
   return '<div class="h2h"><div><b>'+vL+'</b><small>'+escS(p.local)+'</small></div><div><b>'+e+'</b><small>Empates</small></div><div><b>'+vV+'</b><small>'+escS(p.visita)+'</small></div></div>'+
    '<div class="lineas">'+filas.slice(0,6).join('')+'</div>'+
    '<div class="nota" style="margin-top:6px">'+js.length+' '+(js.length===1?'partido':'partidos')+' en los últimos '+HIST_ANIOS+' '+(HIST_ANIOS===1?'año':'años')+'. Los amistosos cuentan igual aquí, pero no pesan igual en el Elo.</div>';
  }

  function eloHtml(p){
   var kL = claveEq(p.local), kV = claveEq(p.visita);
   var tipoComp = p.tipo || TIPO_LIGA[LIGA_ACTUAL] || 'amistoso';
   var ha = p.neutral ? 0 : (HA[tipoComp] || 0);
   var eL = ELO.mapa[kL], eV = ELO.mapa[kV];
   if(!eL || !eV || eL.n < 5 || eV.n < 5){
    var falta = (!eL || eL.n<5) ? p.local : p.visita;
    return '<div class="nota">No hay muestra suficiente de '+escS(falta)+' en el historial (menos de 5 partidos) para calcular un Elo confiable.</div>';
   }
   var dr = eL.r - eV.r + ha, pr = probsDe(dr, ELO.d0);
   var mejor = Math.max(pr.L, pr.V);
   var h = '<div class="egol"><span>'+escS(p.local)+'</span><b>Elo '+Math.round(eL.r)+(eL.rank?' · #'+eL.rank+' de '+ELO.total:'')+' · '+eL.n+' part.</b></div>'+
    '<div class="egol"><span>'+escS(p.visita)+'</span><b>Elo '+Math.round(eV.r)+(eV.rank?' · #'+eV.rank+' de '+ELO.total:'')+' · '+eV.n+' part.</b></div>'+
    '<div class="bar">'+
     '<span class="h" style="flex-grow:'+Math.max(pr.L,0.06)+'">'+pct1(pr.L)+'</span>'+
     '<span class="d" style="flex-grow:'+Math.max(pr.D,0.06)+'">'+pct1(pr.D)+'</span>'+
     '<span class="a" style="flex-grow:'+Math.max(pr.V,0.06)+'">'+pct1(pr.V)+'</span></div>';
   if(mejor >= 0.5){
    var fav = pr.L>=pr.V ? p.local : p.visita;
    h += '<div class="pick"><b>Favorito: '+escS(fav)+'</b>'+pct1(mejor)+' según el Elo.</div>';
   } else {
    h += '<div class="pick no"><b>Muy parejo</b>Ninguno llega al 50% según el Elo.</div>';
   }
   h += '<div class="lineas">'+
    '<div class="linea"><span>'+escS(p.local)+' gana</span><b>'+pct1(pr.L)+' · '+am(pr.L)+'</b></div>'+
    '<div class="linea"><span>Empate</span><b>'+pct1(pr.D)+' · '+am(pr.D)+'</b></div>'+
    '<div class="linea"><span>'+escS(p.visita)+' gana</span><b>'+pct1(pr.V)+' · '+am(pr.V)+'</b></div></div>';
   var b = ELO.bt, nota;
   if(b.n >= 40){
    var llm = b.ll/b.n, llb = b.llb/b.n;
    var vered = llm < llb-0.01 ? 'le gana a la frecuencia' : (llm > llb+0.01 ? 'salió peor que la frecuencia' : 'no se distingue de la frecuencia');
    nota = 'Chequeo: en '+b.n+' partidos del último año (ambos con 5+ partidos previos) el Elo acertó '+(b.ok/b.n*100).toFixed(0)+'% del 1X2; pérdida '+llm.toFixed(3)+' contra '+llb.toFixed(3)+' sin modelo → '+vered+'.';
   } else {
    nota = 'Todavía no hay suficientes partidos para chequear qué tan bien acierta este Elo.';
   }
   var mE = ARCH && ARCH.med && ARCH.med.elo && ARCH.med.elo.x12;
   if(mE && mE.n) nota += ' En '+mE.n.toLocaleString()+' partidos de selecciones de los últimos 2 años (todos los torneos, cada uno con lo anterior) el favorito del Elo acertó '+(mE.acierto*100).toFixed(0)+'% del 1X2, contra '+(mE.aciertoBase*100).toFixed(0)+'% de ir siempre con el resultado más común.';
   nota += ' Contra las cuotas (2,197 partidos) el mercado le gana: error 0.829 contra 0.904, y apostar donde el Elo se separa perdió −21%. Es referencia, no valor.';
   h += '<div class="nota" style="margin-top:6px">'+nota+' '+(ha ? 'Incluye ventaja de local (+'+ha+') por ser '+TIPO_TXT[tipoComp]+'.' : (p.neutral ? 'Cancha neutral: sin ventaja de local.' : 'Sin ventaja de local.'))+
    ' No sabe de lesiones, alineaciones ni de lo que se juega cada equipo: úsalo como referencia, no como pick.</div>';
   return h;
  }

  function probsPartido(p){
   var kL = claveEq(p.local), kV = claveEq(p.visita), eL = ELO.mapa[kL], eV = ELO.mapa[kV];
   if(!eL || !eV || eL.n < 5 || eV.n < 5) return null;
   var tipo = p.tipo || TIPO_LIGA[LIGA_ACTUAL] || 'amistoso', ha = p.neutral ? 0 : (HA[tipo] || 0);
   return probsDe(eL.r - eV.r + ha, ELO.d0);
  }
  /* partidos de una selección (más reciente primero) en formato {f, c, ts} para rachas y goles */
  function partidosEq(nombre){
   var k = claveEq(nombre);
   return HIST.filter(function(m){ return m.kl===k || m.kv===k; }).sort(function(a,b){ return b.ts-a.ts; })
    .map(function(m){ var L = m.kl===k; return {f:L?m.gl:m.gv, c:L?m.gv:m.gl, ts:m.ts, casa:L}; });
  }
  /* goles: promedio de goles a favor de uno y en contra del otro (últimos 10), encogido hacia la media (K=4).
     Mismo cálculo que mide scripts/torneos_datos.js (medirGolesSel). */
  function golesSel(p){
   var a = partidosEq(p.local).slice(0,10), b = partidosEq(p.visita).slice(0,10);
   if(a.length < 5 || b.length < 5) return null;
   var media = (ARCH && ARCH.med && ARCH.med.goles && ARCH.med.goles.media) || 1.3, K = 4;
   function prom(xs, f){ var s = 0; xs.forEach(function(x){ s += f(x); }); return {s:s, n:xs.length}; }
   var gfL = prom(a, function(x){ return x.f; }), gcV = prom(b, function(x){ return x.c; }), gfV = prom(b, function(x){ return x.f; }), gcL = prom(a, function(x){ return x.c; });
   var lL = ((gfL.s+K*media)/(gfL.n+K) + (gcV.s+K*media)/(gcV.n+K))/2;
   var lV = ((gfV.s+K*media)/(gfV.n+K) + (gcL.s+K*media)/(gcL.n+K))/2;
   return {lamL:lL, lamV:lV};
  }
  function golesHtml(p){
   var T = window.OVATorneos, g = golesSel(p);
   if(!g || !T) return '<div class="nota">No hay 5+ partidos de cada selección en el historial para estimar goles.</div>';
   var mg = ARCH && ARCH.med && ARCH.med.goles;
   var nota = 'Goles esperados con lo que cada selección mete y recibe en sus últimos 10 partidos (de todos los torneos), encogido hacia la media. No sabe de alineaciones.';
   if(mg && mg.o25 && mg.o25.n) nota += ' Medido en '+mg.o25.n.toLocaleString()+' partidos de los últimos 2 años: Más de 2.5 acertó '+(mg.o25.acierto*100).toFixed(0)+'% (ir siempre con lo más común: '+(mg.o25.aciertoBase*100).toFixed(0)+'%), Ambos anotan '+(mg.btts.acierto*100).toFixed(0)+'% ('+(mg.btts.aciertoBase*100).toFixed(0)+'%).'+
    ((mg.o25.perdida < mg.o25.perdidaBase-0.003) ? ' Más/Menos le gana a la frecuencia.' : ' Más/Menos no le gana a la frecuencia: tómalo como referencia.')+
    ((mg.btts.perdida < mg.btts.perdidaBase-0.003) ? ' Ambos anotan le gana a la frecuencia.' : ' Ambos anotan NO le gana a la frecuencia: no te guíes por ese número.');
   return T.golesBloque(g.lamL, g.lamV, p.local, p.visita, 0, nota);
  }
  function htmlSel(p){
   var T = window.OVATorneos;
   if(!T) return '<h3>Rating Elo</h3>'+eloHtml(p)+'<h3>Forma reciente</h3>'+formaHtml(p.local)+formaHtml(p.visita)+'<h3>Cara a cara</h3>'+h2hHtml(p);
   var obs = T.observacionesHtml([{nombre:p.local, escudo:p.escudoLocal, js:partidosEq(p.local)}, {nombre:p.visita, escudo:p.escudoVisita, js:partidosEq(p.visita)}]);
   return T.tabsHtml([
    {t:'Veredicto', html:'<h3>Rating Elo</h3>'+eloHtml(p)+'<h3>Observaciones</h3>'+obs},
    {t:'Goles', html:golesHtml(p)},
    {t:'Forma', html:formaHtml(p.local)+formaHtml(p.visita)+T.casaVisitaHtml(p.local, partidosEq(p.local), p.visita, partidosEq(p.visita))},
    {t:'Cara a cara', html:'<h3>Últimos '+HIST_ANIOS+' '+(HIST_ANIOS===1?'año':'años')+'</h3>'+h2hHtml(p)}
   ]);
  }
  /* Al gane de selecciones: el favorito del Elo en cada partido del día, de mayor a menor */
  function alGaneSel(partidos){
   var cont = document.getElementById('algane'); if(!cont) return;
   cont.innerHTML = '<div class="estado">Calculando el Elo de los partidos…</div>';
   iniciarHistorial().then(function(){
    if(!esSel()) return;
    var filas = [], reg = [];
    (partidos||[]).forEach(function(p){
     var pr = probsPartido(p); if(!pr) return;
     var esL = pr.L >= pr.V;
     filas.push({nombre:esL?p.local:p.visita, rival:esL?p.visita:p.local, escudo:esL?p.escudoLocal:p.escudoVisita, pct:Math.max(pr.L,pr.V), cuando:(p.horaLocal||'')+(p.tipoTxt?' · '+p.tipoTxt:'')});
     if(p.ts && p.ts > Date.now()) reg.push({ts:p.ts, local:p.local, visita:p.visita, p:{L:pr.L, D:pr.D, A:pr.V}, liga:LIGAS[LIGA_ACTUAL].nombre, slug:p.sl||SEL[LIGA_ACTUAL].slugs[0], ext:p.id});
    });
    try{ if(window.OVARegAuto && reg.length) OVARegAuto.registrar('fut', reg); }catch(e){}
    filas.sort(function(a,b){ return b.pct-a.pct; });
    if(!filas.length){ cont.innerHTML = '<div class="estado">Ningún partido de este día tiene 5+ partidos de cada selección en el historial.</div>'; return; }
    cont.innerHTML = filas.map(function(f,i){
     return '<div class="fila-rank"><div class="pos">'+(i+1)+'</div><img src="'+escS(f.escudo)+'" alt="">'+
      '<div class="nom">'+escS(f.nombre)+' vs '+escS(f.rival)+'<small>'+escS(f.cuando)+'</small></div><div class="pct">'+(f.pct*100).toFixed(1)+'%<em>Elo</em></div></div>';
    }).join('')+'<div class="estado" style="margin-top:10px">Probabilidad de ganar según el Elo de selecciones (con ventaja de local según el tipo de partido). No sabe de alineaciones ni de lo que se juega cada uno.</div>';
   }).catch(function(e){ cont.innerHTML = '<div class="estado bad">No pude bajar el historial: '+escS(e.message)+'</div>'; });
  }
  window.OVASel = {esSel:esSel, alGane:alGaneSel, probs:probsPartido};

  // ================= carga de una competencia de selecciones =================
  var _cargarLiga = cargarLiga;
  cargarLiga = function(clave){
   if(!SEL[clave]) return _cargarLiga(clave);
   var mio = ++CARGA_ID;
   LIGA_ACTUAL = clave;
   CACHE_PERFIL = {}; DIAG = {}; MUESTRAS = {pend:[], term:[]};
   LIGA_ES_COPA = true;
   var liga = LIGAS[clave];
   var estado = document.getElementById('estado');
   estado.className = 'estado';
   estado.textContent = 'Bajando ' + liga.nombre + ' de ESPN...';
   document.getElementById('juegos').innerHTML = '';
   document.getElementById('algane').innerHTML = '';
   document.getElementById('backtestOut').innerHTML = '';
   document.getElementById('diagOut').style.display = 'none';
   EQUIPOS = []; TERMINADOS = []; FUENTE_TERM = 'ESPN';

   var dias = [], hoy = new Date();
   for(var k = -DIAS_ATRAS; k <= DIAS_ADELANTE; k++){
    dias.push(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + k));
   }
   var errores = [];
   var fuente = SEL[clave].todas ? cargarArchivo().then(function(j){
    var tipoTxt = {}; Object.keys(TIPO_TXT).forEach(function(k){ tipoTxt[k] = TIPO_TXT[k]; });
    return (j.prox||[]).filter(function(x){ return x.d > Date.now()-2.5*3600e3; }).map(function(x){
     var d = new Date(x.d);
     return {id:x.id, local:nomSeguro(x.h), visita:nomSeguro(x.a), escudoLocal:urlSegura(x.eh), escudoVisita:urlSegura(x.ea), hrefLocal:null, hrefVisita:null,
      ts:x.d, fecha:fechaPunto(d), hora:'', horaLocal:d.toLocaleTimeString([], {hour:'numeric', minute:'2-digit'}),
      terminado:false, enVivo:false, marcadorVivo:null, golesLocal:null, golesVisita:null, sl:x.sl, tipo:x.t, tipoTxt:tipoTxt[x.t]||x.t, neutral:!!x.n};
    });
   }, function(e){ errores.push('hist-selecciones.json: '+e.message); return []; }) : bajarSlug(SEL[clave].slugs[0], dias, errores);
   fuente.then(function(todos){
    if(mio !== CARGA_ID) return;
    var vistos = {}, unicos = [];
    todos.forEach(function(p){ if(p.id && vistos[p.id]) return; if(p.id) vistos[p.id] = true; unicos.push(p); });
    var term = unicos.filter(function(p){ return p.terminado; });
    var inicioHoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()).getTime();
    var pend = unicos.filter(function(p){ return !p.terminado && p.ts >= inicioHoy; })
                     .sort(function(a, b){ return a.ts - b.ts; });
    DIAG.espn = {modo:SEL[clave].todas ? 'archivo del repo' : 'día por día', nota:'selecciones (' + (SEL[clave].todas ? 'todos los torneos' : SEL[clave].slugs[0]) + ')', leidos:unicos.length,
                 terminados:term.length, errores:errores, enCache:0, desde:ymd(dias[0])};
    if(!unicos.length && errores.length){
     estado.textContent = '✗ ESPN no respondió para ' + liga.nombre + ' (' + errores[0] + '). Toca 🔍 Diagnóstico.';
     estado.className = 'estado bad';
     return;
    }
    TERMINADOS = term;
    PENDIENTES_TODOS = pend;
    DIA_SELECCIONADO = null;
    pintarSelectorDias();
    aplicarSelectorDias();
    pintarEstado(liga);
    if(!unicos.length){
     estado.textContent = 'ESPN respondió pero no trae partidos de ' + liga.nombre + ' en estas fechas (o el código del torneo no es ese). Toca 🔍 Diagnóstico.';
     estado.className = 'estado warn';
    }
    // el historial arranca en segundo plano para que el Elo esté listo al abrir un partido
    iniciarHistorial().catch(function(){});
   }).catch(function(e){
    if(mio !== CARGA_ID) return;
    estado.textContent = '✗ No se pudo cargar ' + liga.nombre + ': ' + e.message;
    estado.className = 'estado bad';
   });
  };

  // cuerpo de cada partido: Elo + forma + cara a cara
  var _copa = pintarGameBodyCopa;
  pintarGameBodyCopa = function(bodyEl, p){
   if(!esSel()) return _copa(bodyEl, p);
   var id = 's' + Math.random().toString(36).slice(2);
   bodyEl.innerHTML =
    (p.tipoTxt ? '<div class="nota" style="margin:0 0 8px">🏆 '+escS(p.tipoTxt)+(p.neutral?' · cancha neutral':'')+'</div>' : '')+
    '<div id="'+id+'" class="nota">Cargando historial de selecciones (la primera vez tarda; después queda guardado)...</div>';
   var box = document.getElementById(id);
   iniciarHistorial().then(function(){
    box.className = '';
    box.innerHTML = htmlSel(p);
   }).catch(function(e){
    box.className = 'estado bad';
    box.textContent = 'No pude bajar el historial: ' + e.message + '. Toca 🔍 Diagnóstico.';
   });
  };

  // diagnóstico: agrega lo del historial
  var _armarDiag = armarDiag;
  armarDiag = function(){
   var t = _armarDiag();
   if(HIST_DIAG){
    t += '\nHistorial selecciones (Elo): '+HIST_DIAG.total+' partidos, '+HIST_DIAG.equipos+' equipos, '+HIST_DIAG.anios+' año(s), modo '+HIST_DIAG.modo+
     (HIST_DIAG.full ? ' (descarga completa)' : ' (actualización: '+HIST_DIAG.nuevos+' nuevos)')+
     '\n  competencias que respondieron: '+(HIST_DIAG.ok.join(', ')||'ninguna')+
     (HIST_DIAG.skip.length ? '\n  sin respuesta: '+HIST_DIAG.skip.join(' | ') : '')+
     (HIST_DIAG.errores.length ? '\n  '+HIST_DIAG.errores.length+' errores, ej: '+HIST_DIAG.errores.slice(0,2).join(' | ') : '');
   }
   return t;
  };
 }catch(e){ if(window.console) console.error('selecciones.js', e); }
})();
