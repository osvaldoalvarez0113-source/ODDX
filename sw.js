/* OVA · service worker v1
   RED PRIMERO: con internet siempre baja la version nueva (nunca te quedas con un archivo viejo).
   Solo si no hay red (o tarda mas de 1.5 s) responde con la copia guardada; la descarga sigue por detras
   y la proxima vez abre con lo nuevo (1-dic-2026: antes esperaba 4 s por archivo con mala senal).
   Las letras de Google (fonts.googleapis / fonts.gstatic) van COPIA PRIMERO: casi nunca cambian y frenaban el inicio.
   No toca las APIs (MLB, ESPN, Kalshi, Railway...): solo archivos de este mismo sitio y las letras. */
var CACHE = 'ova-shell-v182';
/* 1-dic-2026: lo que pinta la pantalla de inicio (el hub) abre AL MOMENTO desde la copia del telefono
   y se actualiza por detras: el cambio nuevo del hub se ve en la siguiente apertura. Las apps siguen red primero. */
var RAPIDO = ['hub.html','acceso.js','tuspicks.js','hubestilos.js','banca.js','ovaextra.js','manifest.json','icon-180.png','icon-192.png','icon-512.png'];
var FUENTES = 'ova-fuentes-v1';
var ESPERA = 1500;
var SHELL = ['bajas.js','top.js','cambio.js','historial.html','historial.js','historial-datos.js','veredicto4.js','lectura.js','desglose.js','lector.js','lectorus.js','opinion-muse.js','partido.js','ventana.js','tira.js','arco.js','familia.js','partidotenis.js','partidomlb.js','invierno.js','invierno-mlb.json','marcador.js','tuspicks.js','masprobable.js','hub.html','panel.html','index.html','futbol.html','nba.html','nhl.html','nfl.html','tenis.html','tenis.js','modelo-tenis.js','modelo-nhl.js','modelo-nfl.js','usdeporte.js','prediccion.js','periodos.js','publico.js','jugadores.js','jugfutbol.js','posiciones.js','animar.js','forma.js','memoria.js','observaciones.js','analista.js','pasoapaso.js','liga.js','mlbextra.js','sello.js','ovaextra.js','ovaedge.js','hubestilos.js','interior.js','interior2.js','ajustes.js','asistente.js','autoregistro.js','aciertos.js','ganadores.js','top5.js','todas.html','reloj.js','relojus.js','tiempo.html','tiempo.js','kalshivivo.js','tiempo.json','tiempo-180.png','tiempo-192.png','tiempo-512.png','uno.html','uno.js','uno.json','uno-180.png','uno-192.png','uno-512.png','calculadora.html','calculadora.js','lajugada.js','calculadora.json','calculadora-180.png','calculadora-192.png','calculadora-512.png','envivo.js','cierre.js','banca.js','herramientas.html','herramientas.js','obsidiana.js','mejoras.js','selecciones.js','torneos.js',
  'pinnacle.js','diseno.js','acceso.js','manifest.json','icon-180.png','icon-192.png','icon-512.png'];

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){
      /* uno por uno: si algun archivo no existe, no se cae la instalacion entera */
      return Promise.all(SHELL.map(function(u){ return c.add(u).catch(function(){}); }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(ks){
      return Promise.all(ks.filter(function(k){ return k!==CACHE && k.indexOf('ova-shell-')===0; }).map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url;
  try{ url = new URL(req.url); }catch(err){ return; }
  if(url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com'){
    /* letras: copia primero; si no hay copia, se baja una vez y se guarda */
    e.respondWith(
      caches.open(FUENTES).then(function(c){
        return c.match(req).then(function(m){
          if(m) return m;
          return fetch(req).then(function(r){ if(r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()).catch(function(){}); return r; });
        });
      })
    );
    return;
  }
  if(url.origin !== self.location.origin) return;   /* APIs: pasan directo */
  var nombre = url.pathname.split('/').pop() || 'hub.html';
  if(RAPIDO.indexOf(nombre) >= 0){
    var bajar = fetch(req, {cache:'no-cache'}).then(function(r){
      if(r && r.ok){ var c2 = r.clone(); return caches.open(CACHE).then(function(c){ return c.put(req, c2); }).then(function(){ return r; }, function(){ return r; }); }
      return r;
    });
    if(e.waitUntil) e.waitUntil(bajar.catch(function(){}));
    e.respondWith(
      caches.match(req, {ignoreSearch:true}).then(function(m){ return m || bajar; })
    );
    return;
  }
  e.respondWith(
    new Promise(function(resolve, reject){
      var listo = false;
      var t = setTimeout(function(){
        caches.match(req, {ignoreSearch:true}).then(function(m){ if(m && !listo){ listo = true; resolve(m); } });
      }, ESPERA);
      fetch(req, {cache:'no-cache'}).then(function(r){
        clearTimeout(t);
        if(r && r.ok){
          var copia = r.clone();
          caches.open(CACHE).then(function(c){ c.put(req, copia); }).catch(function(){});
        }
        if(!listo){ listo = true; resolve(r); }
      }).catch(function(err){
        clearTimeout(t);
        caches.match(req, {ignoreSearch:true}).then(function(m){
          if(listo) return;
          listo = true;
          if(m) resolve(m); else reject(err);
        });
      });
    })
  );
});
