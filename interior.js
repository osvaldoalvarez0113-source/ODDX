/* OVA · diseño interior v1  (MLB, fútbol, NBA, NHL y NFL)
   Cambia la FORMA de las pantallas de adentro (tarjetas de partido, pestañas, barra de abajo, iconos,
   números y animaciones). Es aparte del tema de color: se combinan.
   Diseños:  Clásico (como estaba) · Cristal · Broadcast · Pro · Boleto · Boleto noche · Prensa · Radar
   Cómo cambiar: mantén presionado el logo "OVA" de arriba unos 0.7 segundos.
   No toca ningún cálculo, ningún dato ni ningún botón de las apps. Solo CSS, iconos y un selector. */
(function(root){
"use strict";
var doc=root.document, html=doc&&doc.documentElement;
var KEY='ova_interior';
var UIS=[
 {id:'color',n:'Noche color',d:'Noche, con el partido por dentro como la portada: tarjetas, barras y el color de cada deporte',sw:'linear-gradient(90deg,#0A0908 0 16%,#FF8A3D 16% 30%,#0A0908 30% 36%,#7FB7FF 36% 58%,#0A0908 58% 64%,#3DD68C 64% 84%,#0A0908 84%)'},
 {id:'noche',n:'Noche',d:'Negro liso como la pantalla Hoy: letra Archivo, líneas finas, dorado y azul. Sin brillos ni colores de fondo',sw:'linear-gradient(135deg,#0A0908 0 62%,#F0CE6B 62% 70%,#6B6250 70% 78%,#7FB7FF 78%)'},
 {id:'clasico',n:'Oro negro',d:'Negro con dorado, sobrio y elegante',sw:'linear-gradient(135deg,#0A0908,#3b2d10 60%,#C9A24A)'},
 {id:'cristal',n:'Cristal',d:'Vidrio sobre aurora que se mueve',sw:'radial-gradient(circle at 22% 28%,#35d6c4aa,transparent 50%),radial-gradient(circle at 80% 30%,#ff5fa8aa,transparent 48%),radial-gradient(circle at 70% 80%,#ffb347aa,transparent 50%),linear-gradient(165deg,#1b1147,#3a1a5e 48%,#5e2742)'},
 {id:'broadcast',n:'Broadcast',d:'Gráficos de TV deportiva',sw:'linear-gradient(115deg,#0a0f1d 0 60%,#FBBF24 60% 64%,#0a0f1d 64%)'},
 {id:'pro',n:'Pro',d:'Datos primero: barras de probabilidad y números tabulares',sw:'linear-gradient(90deg,#3b82f6 0 46%,#0b121c 46% 48%,#fbbf24 48%)'},
 {id:'boleto',n:'Boleto',d:'Cada juego es un ticket: números grandes, sello de veredicto y cuota justa',sw:'linear-gradient(135deg,#0b0d12 0 34%,#F6F7F9 34% 80%,#FFD84A 80%)'},
 {id:'boletonoche',n:'Boleto noche',d:'El mismo ticket en oscuro, con acento coral',sw:'linear-gradient(135deg,#05070C 0 34%,#161C2A 34% 80%,#FF6B4A 80%)'},
 {id:'prensa',n:'Prensa',d:'Página de deportes de periódico: papel crema, tinta y letra serif. Se lee con sol',sw:'linear-gradient(135deg,#F3EEE1 0 52%,#17140E 52% 60%,#A61E16 60%)'},
 {id:'radar',n:'Radar',d:'Negro puro con cian y lima, marcos con esquinas y números en mono',sw:'radial-gradient(circle at 50% 130%,#22E4FFAA,transparent 62%),linear-gradient(#000,#000)'},
 {id:'historias',n:'Historias',d:'Un juego por pantalla, estilo Instagram: desliza de lado, anillo de probabilidad y estadio',sw:'radial-gradient(circle at 30% 20%,#5b4bd6aa,transparent 55%),radial-gradient(circle at 80% 80%,#e0709aaa,transparent 55%),#0c1030'},
 {id:'duelo',n:'Duelo',d:'Cartelera de pelea: cada juego es un cara a cara en diagonal con barra de tira y afloja',sw:'linear-gradient(115deg,#005A9C 0 48%,#FFCC29 48% 52%,#D8541D 52%)'},
 {id:'bento',n:'Bento',d:'Tablero de recuadros blancos con una franja de color (verde = pick, coral = en vivo), resumen arriba y el juego abierto a todo lo ancho',sw:'linear-gradient(135deg,#FFFFFF 0 60%,#5B3FD6 60% 66%,#F5F4FA 66%)'},
 {id:'agenda',n:'Agenda',d:'Cada juego es un pase de abordar: talón con la hora, nombres completos y el ✈ parado donde se reparte la probabilidad',sw:'linear-gradient(90deg,#2F6FDB 0 26%,#EEF3FA 26% 29%,#FFFFFF 29%)'},
 {id:'radarvalor',n:'Radar de valor',d:'Mapa del día: cada juego es una burbuja (hora contra probabilidad). Neón sobre negro',sw:'radial-gradient(circle at 35% 60%,#B8FF3C 0 9%,transparent 10%),radial-gradient(circle at 70% 35%,#22E4FF 0 12%,transparent 13%),#05060A'},
 {id:'cromos',n:'Cromos',d:'Cada juego es una carta coleccionable con borde holográfico, fotos de los abridores y estrellas',sw:'linear-gradient(135deg,#ff7ad9,#ffd84a 35%,#7cffb2 65%,#7fd8ff)'},
 {id:'campo',n:'Campo',d:'El juego sobre el diamante de béisbol: cada equipo es un banderín sobre el césped',sw:'repeating-linear-gradient(90deg,#1b6b3a 0 9px,#1f7a42 9px 18px)'},
 {id:'telemetria',n:'Telemetría',d:'Tablero de instrumentos: aguja de probabilidad y lecturas en letra de máquina',sw:'radial-gradient(circle at 50% 110%,#22E4FF 0 30%,transparent 31%),linear-gradient(#04080F,#04080F)'},
 {id:'marcador',n:'Marcador',d:'Tablero de estadio con fichas que giran, números en ámbar sobre negro',sw:'linear-gradient(90deg,#1d1d1d 0 46%,#FFB000 46% 50%,#1d1d1d 50% 54%,#FFB000 54% 58%,#1d1d1d 58%)'},
 {id:'recibo',n:'Recibo',d:'Cada juego se imprime como un recibo de caja: líneas con puntos, sello y código de barras',sw:'linear-gradient(135deg,#F6F2E6 0 70%,#C0261A 70%)'},
 {id:'paneles',n:'Paneles',d:'Franjas inclinadas con el color de cada deporte, títulos de contorno y movimiento: igual que el hub',sw:'linear-gradient(172deg,#F0CE6B 0 33%,#0a0a0a 33% 34%,#3DDC84 34% 66%,#0a0a0a 66% 67%,#FF8A3D 67%)'}
];
var BY={};UIS.forEach(function(u){BY[u.id]=u;});
/* 8-nov-2026: Osvaldo eligió quedarse con cuatro: Oro negro (Clásico con el tema Oro negro), Cristal, Paneles y Bento.
   Los demás ya no se ofrecen; quien tenía uno guardado pasa a Paneles. Oro negro y Cristal ponen su tema de color solos. */
/* 20-dic-2026: Osvaldo pidió adentro el mismo look oscuro de la pantalla Hoy (uno.html) → diseño «Noche», el primero de la lista y el suyo por defecto una vez (ova_ui_noche1). */
/* 21-dic-2026: «Noche color» = Noche + html[data-col]; lo de color vive en partido.js (Decidir, Jugadas y Números). Es el suyo una vez (ova_ui_color1) si tenía Noche. */
var VIS=['color','noche','clasico','cristal','paneles','bento'];
var TEMA={color:'oro',noche:'oro',clasico:'oro',cristal:'cristal'};

var CSS=`
.uiSec .uiSeg{display:none}
.topbar .brand,header h1{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
@keyframes uiRise{from{opacity:0;transform:translateY(26px) scale(.97)}}
@keyframes uiPop{from{opacity:0;transform:scale(.9)}}
@keyframes uiSlide{from{opacity:0;transform:translateX(-28px)}}
@keyframes uiGlow{0%,100%{box-shadow:0 0 0 0 var(--acc)}50%{box-shadow:0 0 22px -2px var(--acc)}}
@keyframes uiShine{0%,70%{transform:translateX(-120%) skewX(-18deg)}100%{transform:translateX(320%) skewX(-18deg)}}
@keyframes uiFade{from{opacity:0;transform:translateY(8px)}}
html[data-ui] .navbar svg.ic2,html[data-ui] .tabbar svg.ic2{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}

/* =========================================================== NOCHE (20-dic-2026) =========================================================== El look de la pantalla Hoy (uno.html) para adentro de las apps: negro liso #0A0908, Archivo, líneas finas, dorado #F0CE6B, azul #7FB7FF. Solo colores, letra, bordes y sombras: no cambia la forma de nada. Los colores pisan los del tema (por eso !important). */
html[data-ui="noche"]:root{color-scheme:dark;--bg:#0A0908!important;--bg1:#15130F!important;--bg2:#15130F!important;--bg3:#1F1B14!important;--line:#211D16!important;--line2:#2A251B!important;--txt:#F7F2E7!important;--mut:#B8AD95!important;--mut2:#857B66!important;--acc:#F0CE6B!important;--acc2:#F0CE6B!important;--accTx:#14110A!important;--hot:#F0CE6B!important;--hotTx:#14110A!important;--good:#3DD68C!important;--bad:#FF6B5E!important;--info:#F0CE6B!important;--pvV:#7FB7FF;--body:Archivo,"Helvetica Neue",-apple-system,system-ui,sans-serif!important;--cond:Archivo,"Helvetica Neue",-apple-system,system-ui,sans-serif!important;--mono:Archivo,system-ui,sans-serif!important;--x-fixed:none!important;--x-herobg:var(--bg1)!important;--x-shadow:none!important;--x-glow:transparent!important;--x-headglow:transparent!important;--x-lead:#F0CE6B!important;--x-leadglow:transparent!important;--x-topbg:#0A0908!important;--x-navbg:rgba(10,9,8,.97)!important;--x-fhead:#0A0908!important;--x-blur:none!important;--x-cabbg:#15130F!important;--x-stbg:#15130F!important;--x-onhead:#F0CE6B!important;--x-tabtx:#14110A!important}
html[data-ui="noche"] body{background:#0A0908!important;background-image:none!important;font-family:var(--body)!important;color:var(--txt)}
html[data-ui="noche"] body::before{display:none!important}
html[data-ui="noche"] header,html[data-ui="noche"] .topbar{background:#0A0908!important;border-bottom:1px solid var(--line)!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
html[data-ui="noche"] header h1,html[data-ui="noche"] .topbar .brand{font-family:Archivo,"Helvetica Neue",sans-serif!important;font-weight:800!important;letter-spacing:.12em!important;color:#F0CE6B!important;-webkit-text-fill-color:#F0CE6B!important;background:none!important;text-shadow:none!important;filter:none!important}
html[data-ui="noche"] .game{background:#15130F!important;border:1px solid var(--line)!important;border-radius:18px!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
html[data-ui="noche"] .game.open{border-color:var(--line2)!important}
html[data-ui="noche"] .game.open .body::before,html[data-ui="noche"] .game.open .head{box-shadow:none!important}
html[data-ui="noche"] .ovaHero{background:none!important;border:0!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
html[data-ui="noche"] .ovaHero .pc{color:var(--txt)!important;text-shadow:none!important;font-weight:600!important;background:none!important;-webkit-text-fill-color:var(--txt)!important}
html[data-ui="noche"] h3{border-bottom:1px solid var(--line)!important;font-family:var(--body)!important;letter-spacing:.04em}
html[data-ui="noche"] .tabs{background:none!important;border:0!important;border-bottom:1px solid var(--line)!important;border-radius:0!important;box-shadow:none!important}
html[data-ui="noche"] .tabs .tb{background:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;color:var(--mut)!important}
html[data-ui="noche"] .tabs .tb.on{color:#F0CE6B!important;box-shadow:inset 0 -2px 0 #F0CE6B!important;background:none!important}
html[data-ui="noche"] .navbar,html[data-ui="noche"] .tabbar{background:#0A0908!important;border-top:1px solid var(--line)!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
html[data-ui="noche"] .navbar button,html[data-ui="noche"] .navbar button span,html[data-ui="noche"] .tabbar .tbar-btn .lb{font-weight:500!important}
html[data-ui="noche"] body :is(b,strong,summary,h2,h3,h4,th,.th,.diaBtn,.diaHead,.tag,.mpTab,.gnLuz,.gnChip,.gnDia,.gnDia span,.gnMini,.btnAncho,.btnChico,.rvSig,.psCt,.anT,.anN,.ffHd span,.ffR .l,.dsItem>span,.evMas,.evTab,.evStP,.evTm span,.evSec,.evBtn){font-weight:500!important}
html[data-ui="noche"] body .gnPct{font-size:29px!important;font-weight:300!important;letter-spacing:-.02em}
html[data-ui="noche"] body .game>.head .eq>.ab{font-weight:500!important}
html[data-ui="noche"] body .game>.head .gnLp b{font-weight:400!important}
html[data-ui="noche"] body .game>.head .gnLp small{font-weight:400!important}
html[data-ui="noche"] body .game>.head:has(.eq>.ab)>.hora{font-weight:400!important}
html[data-ui="noche"] body .game>.head .hora .mv .n,html[data-ui="noche"] body .game>.head .hora .mv .n *{font-weight:400!important}
html[data-ui="noche"] body .game>.head:has(.eq>.ab) .eq>.tag{font-size:10.5px!important;font-weight:400!important}
html[data-ui="noche"] body .evScore,html[data-ui="noche"] body .evScore i{font-weight:300!important}
html[data-ui="noche"] body .evTm span{white-space:normal!important}
html[data-ui="noche"] body .dsItem{border-radius:16px!important;margin-bottom:8px;padding:14px 16px!important}
html[data-ui="noche"] body .diaSelector .sepTour:first-child{display:none}
html[data-ui="noche"] body #ovaAsFab,html[data-ui="noche"] body #btnCargar,html[data-ui="noche"] body .vacio p{font-weight:400!important}
html[data-ui="noche"] .navbar button.on,html[data-ui="noche"] .tabbar .tbar-btn.on{color:#F0CE6B!important;background:none!important;box-shadow:none!important}
html[data-ui="noche"] .navbar button.on svg,html[data-ui="noche"] .tabbar .tbar-btn.on svg{filter:none!important}
/* 28-dic-2026: el menú de abajo como los círculos de la portada (mismos colores de NC_COL en hubestilos.js). data-nk lo pone iconos() */
html[data-ui="noche"][data-col] [data-nk]>svg.ic2{display:none!important}
html[data-ui="noche"][data-col] [data-nk]{--c:#F0CE6B;gap:5px!important;padding:7px 2px 5px!important;color:var(--mut)!important;opacity:1!important}
html[data-ui="noche"][data-col] [data-nk]::before{content:"🏆";box-sizing:border-box;width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:21px;line-height:1;background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--c) 34%,transparent),color-mix(in srgb,var(--c) 10%,transparent) 72%);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--c) 46%,transparent);transition:transform .2s,box-shadow .2s,background .2s}
html[data-ui="noche"][data-col] [data-nk].on{color:var(--txt)!important}
html[data-ui="noche"][data-col] .navbar [data-nk]>span,html[data-ui="noche"][data-col] .tabbar [data-nk]>.lb{font-size:12px!important}
html[data-ui="noche"][data-col] [data-nk].on::before{background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--c) 72%,transparent),color-mix(in srgb,var(--c) 26%,transparent) 74%);box-shadow:inset 0 0 0 2px var(--c),0 0 16px color-mix(in srgb,var(--c) 38%,transparent)}
html[data-ui="noche"][data-col] [data-nk]:active::before{transform:scale(.92)}
html[data-ui="noche"][data-col] [data-nk="picks"]{--c:#FF8FA3}
html[data-ui="noche"][data-col] [data-nk="picks"]::before{content:"🎟️"}
html[data-ui="noche"][data-col] [data-nk="ajustes"]{--c:#7FC8D8}
html[data-ui="noche"][data-col] [data-nk="ajustes"]::before{content:"⚙️"}
html[data-ui="noche"][data-col][data-app="fut"] [data-nk="juegos"]{--c:#3DD68C}
html[data-ui="noche"][data-col][data-app="fut"] [data-nk="juegos"]::before{content:"⚽"}
html[data-ui="noche"][data-col][data-app="nba"] [data-nk="juegos"]{--c:#FF8A3D}
html[data-ui="noche"][data-col][data-app="nba"] [data-nk="juegos"]::before{content:"🏀"}
html[data-ui="noche"][data-col][data-app="nhl"] [data-nk="juegos"]{--c:#7FB7FF}
html[data-ui="noche"][data-col][data-app="nhl"] [data-nk="juegos"]::before{content:"🏒"}
html[data-ui="noche"][data-col][data-app="nfl"] [data-nk="juegos"]{--c:#C98A5A}
html[data-ui="noche"][data-col][data-app="nfl"] [data-nk="juegos"]::before{content:"🏈"}
html[data-ui="noche"][data-col][data-app="mlb"] [data-nk="juegos"]{--c:#F0CE6B}
html[data-ui="noche"][data-col][data-app="mlb"] [data-nk="juegos"]::before{content:"⚾"}
html[data-ui="noche"][data-col][data-app="tenis"] [data-nk="juegos"]{--c:#D7F04A}
html[data-ui="noche"][data-col][data-app="tenis"] [data-nk="juegos"]::before{content:"🎾"}
html[data-ui="noche"] .diaBtn{background:none!important;border:1px solid var(--line2)!important;color:var(--mut)!important}
html[data-ui="noche"] .diaBtn.on{background:#F0CE6B!important;border-color:#F0CE6B!important;color:#14110A!important}
html[data-ui="noche"] .btnAncho:not(.sec){background:#F0CE6B!important;color:#14110A!important}
html[data-ui="noche"] .bar .h,html[data-ui="noche"] .bar .lead{background:#F0CE6B!important;box-shadow:none!important}
html[data-ui="noche"] .rv,html[data-ui="noche"] .fcard,html[data-ui="noche"] .v4Caja,html[data-ui="noche"] details.comoLee,html[data-ui="noche"] .rz{box-shadow:none!important}
html:not([data-ui="noche"]) .game .eq>.ab,html:not([data-ui="noche"]) .game .eq>.rc{display:none}
html[data-ui="noche"] .game>.head:has(.eq>.ab){display:grid!important;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:start;gap:10px 8px;padding:16px 16px 14px!important;position:relative}
html[data-ui="noche"] .game>.head:has(.eq>.ab)>*{grid-column:1/-1;justify-self:center}
html[data-ui="noche"] .game>.head:has(.eq>.ab) .crestpair{display:contents!important}
html[data-ui="noche"] .game>.head:has(.eq>.ab) .crestpair>.eq{grid-row:1;display:flex!important;flex-direction:column;gap:3px;min-width:0;background:none!important;border:0!important;padding:0!important}
html[data-ui="noche"] .game>.head:has(.eq>.ab) .crestpair>.eq:first-child{grid-column:1;justify-self:start;align-items:flex-start;text-align:left}
html[data-ui="noche"] .game>.head:has(.eq>.ab) .crestpair>.eq:last-child{grid-column:3;justify-self:end;align-items:flex-end;text-align:right}
html[data-ui="noche"] .game>.head:has(.eq>.ab) .eq>img{order:0;width:52px!important;height:52px!important;object-fit:contain;margin:0 0 6px!important;border-radius:0!important;filter:drop-shadow(0 0 1.5px rgba(255,255,255,.35))!important;background:none!important;padding:0!important;border:0!important;box-shadow:none!important}
html[data-ui="noche"] .game>.head:has(.eq>.ab) .eq>span:not(.tag){display:none!important}
html[data-ui="noche"] .game>.head .eq>.ab{order:1;display:block;font:700 17px/1.1 Archivo,"Helvetica Neue",sans-serif;letter-spacing:.02em!important;color:var(--txt)}
html[data-ui="noche"] .game>.head .eq>.rc{order:2;display:block;letter-spacing:0!important;font:400 13px/1.2 Archivo,"Helvetica Neue",sans-serif;color:var(--mut);font-variant-numeric:normal!important;font-feature-settings:normal!important}
html[data-ui="noche"] .game>.head .eq>.rc:empty{display:none}
html[data-ui="noche"] .game>.head:has(.eq>.ab) .eq>.tag{order:3;margin:2px 0 0!important;font-size:9px!important;letter-spacing:.12em;color:var(--dim,#857B66)!important;background:none!important;border:0!important;padding:0!important}
html[data-ui="noche"] .game>.head:has(.eq>.ab)>.hora{grid-column:2;grid-row:1;justify-self:center;align-self:center;text-align:center;background:none!important;border:0!important;padding:0!important;font:600 20px/1.15 Archivo,"Helvetica Neue",sans-serif!important;color:var(--txt);white-space:nowrap;font-variant-numeric:tabular-nums}
html[data-ui="noche"] .game>.head:has(.eq>.ab)>.hora small{display:block;font:500 11px/1.3 Archivo,sans-serif!important;color:inherit;margin-top:3px}
html[data-ui="noche"] .game>.head:has(.eq>.ab)>.chev{display:none!important}
html[data-ui="noche"] .game>.head:has(.eq>.ab)>.gnLp{grid-row:2;flex-direction:row;gap:6px;margin:0!important;border:1px solid var(--line2);border-radius:999px;padding:4px 11px}
html[data-ui="noche"] .game.open>.body .pvHead .cu{display:none}
/* 28-dic-2026: tarjeta de la lista como los cuadros «NBA 71%» de la portada. data-fav y --fp los pone ganadores.js; .fm (últimos 5) cada app */
html:not([data-ui="noche"]) .game .eq>.fm,html[data-ui="noche"]:not([data-col]) .game .eq>.fm{display:none}
html[data-ui="noche"][data-col]{--dc:#F0CE6B}
html[data-ui="noche"][data-col][data-app="fut"]{--dc:#3DD68C}
html[data-ui="noche"][data-col][data-app="nba"]{--dc:#FF8A3D}
html[data-ui="noche"][data-col][data-app="nhl"]{--dc:#7FB7FF}
html[data-ui="noche"][data-col][data-app="nfl"]{--dc:#C98A5A}
html[data-ui="noche"][data-col][data-app="tenis"]{--dc:#D7F04A}
html[data-ui="noche"][data-col] .game:not(.open){--gx:50%;position:relative;overflow:hidden!important;border-radius:22px!important;border:1px solid color-mix(in srgb,var(--dc) 22%,#1d1912)!important;background:#13110D!important;box-shadow:none!important;transition:transform .2s}
html[data-ui="noche"][data-col] .game:not(.open)[data-fav="i"]{--gx:4%}
html[data-ui="noche"][data-col] .game:not(.open)[data-fav="d"]{--gx:96%}
html[data-ui="noche"][data-col] .game:not(.open)[data-fav]{background:radial-gradient(230px 170px at var(--gx) 34%,color-mix(in srgb,var(--dc) 30%,transparent),transparent 78%),#13110D!important}
html[data-ui="noche"][data-col] .game:not(.open):active{transform:scale(.985)}
html[data-ui="noche"][data-col] .game:not(.open)::after{content:"";position:absolute;bottom:0;height:3px;width:0;background:var(--dc);pointer-events:none}
html[data-ui="noche"][data-col] .game:not(.open)[data-fav]::after{width:var(--fp,0);transition:width .7s cubic-bezier(.2,.8,.2,1)}
html[data-ui="noche"][data-col] .game:not(.open)[data-fav="i"]::after{left:0;border-radius:0 3px 3px 0}
html[data-ui="noche"][data-col] .game:not(.open)[data-fav="d"]::after{right:0;border-radius:3px 0 0 3px}
html[data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab){grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)!important;gap:0 8px!important;padding:16px 18px 19px!important;background:none!important}
html[data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab) .crestpair>.eq{grid-row:1/3!important;align-items:center!important;text-align:center!important;min-width:74px;gap:2px!important}
html[data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab) .eq>img{width:56px!important;height:56px!important;margin:0 0 7px!important}
html[data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab) .eq>.ab{font-size:18px!important;font-weight:500!important}
html[data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab) .eq>.rc{font-size:13px!important}
html[data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab) .eq>.tag{display:none!important}
html[data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab) .eq>.fm{order:4;display:flex;gap:4px;margin-top:8px}
html[data-ui="noche"][data-col] .game.open>.head .eq>.fm{display:none}
html[data-ui="noche"][data-col] .game:not(.open) .fm u{width:7px;height:7px;border-radius:50%;box-sizing:border-box;border:1px solid #6b5f49;text-decoration:none}
html[data-ui="noche"][data-col] .game:not(.open) .fm .v{border-color:#6FD39A;background:#6FD39A;box-shadow:0 0 6px rgba(111,211,154,.5)}
html[data-ui="noche"][data-col] .game:not(.open) .fm .e{border-color:#8f8469;background:#5a513d}
html[data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab)>.hora{grid-column:2!important;grid-row:1!important;align-self:start!important;font:400 15px/1.2 Archivo,"Helvetica Neue",sans-serif!important;color:var(--mut)!important;padding-top:3px!important}
html[data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab)>.gnLp{grid-column:2!important;grid-row:2!important;flex-direction:column!important;gap:5px!important;align-self:center;padding:0!important;border:0!important;border-radius:0!important}
html[data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab)>.gnLp b{font-size:47px!important;font-weight:250!important;letter-spacing:-.05em;line-height:.9;color:var(--txt)!important;font-variant-numeric:tabular-nums}
html[data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab)>.gnLp small{max-width:132px!important;font-size:14px!important;letter-spacing:0!important;color:var(--mut)!important}
html[data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab)>.gnLp small::before{content:"gana "}
html[data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab)>.gnLp.mo b{color:var(--mut)!important}
html[data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab):has(.mv)>.hora{color:var(--txt)!important;align-self:center!important}
html[data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab):has(.mv)>.gnLp{flex-direction:row!important;align-items:baseline!important;gap:6px!important}
html[data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab):has(.mv)>.gnLp b{font-size:17px!important;font-weight:400!important;letter-spacing:0}
html[data-ui="noche"][data-col] .game:not(.open)>.head:has(.mcN) .gnLp{border:0!important;flex-direction:column!important;gap:4px!important}
html[data-ui="noche"][data-col] .game:not(.open)>.head:has(.mcN):not(:has(.mv)) .gnLp b{font-size:40px!important;font-weight:250!important;letter-spacing:-.05em;line-height:.9}
html[data-ui="noche"][data-col] .game:not(.open)>.head:has(.mcN) .gnLp small::before{content:"gana "}
/* 1-ene-2027: tenis con la misma tarjeta que las demás (Osvaldo: «así como se ve en la NBA»). La bandera de ESPN trae aire arriba y abajo: se recorta en círculo y se agranda */
html[data-app="tenis"][data-ui="noche"] .game>.head:has(.eq>.ab) .crestpair>.eq~.eq{grid-column:3;justify-self:end;align-items:flex-end;text-align:right}
html[data-app="tenis"][data-ui="noche"] .game>.head:has(.eq>.ab)>.gnLp{display:flex;align-items:center;line-height:1.1}
html[data-app="tenis"][data-ui="noche"] .game>.head:has(.eq>.ab)>.gnLp small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html[data-app="tenis"][data-ui="noche"] .game>.head:has(.eq>.ab) .crestpair>.ronda{grid-column:1/-1;grid-row:3;justify-self:center;margin:0!important;font-size:12.5px!important;line-height:1.2;color:var(--mut)}
html[data-app="tenis"][data-ui="noche"] .game>.head:has(.eq>.ab) .eq>img{object-fit:contain!important;clip-path:circle(28.5%);transform:scale(1.755);filter:none!important}
html[data-app="tenis"][data-ui="noche"] .game>.head:has(.eq>.ab) .eq>.sinBand{display:block!important;order:0;width:52px!important;height:52px!important;margin:0 0 6px!important;border-radius:50%!important;background:#1F1C15!important;box-shadow:inset 0 0 0 1px var(--line2)}
html[data-app="tenis"][data-ui="noche"] .game>.head .eq>.ab{letter-spacing:0!important}
html[data-app="tenis"][data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab) .eq>.sinBand{width:56px!important;height:56px!important;margin:0 0 7px!important}
html[data-app="tenis"][data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab) .crestpair>.eq{width:100%;max-width:132px}
html[data-app="tenis"][data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab) .eq>.ab{max-width:100%;font-size:16.5px!important;line-height:1.15!important;text-wrap:balance;display:-webkit-box!important;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
html[data-app="tenis"][data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab) .eq>.rc{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
html[data-app="tenis"][data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab) .crestpair>.ronda{margin-top:12px!important}
html[data-app="tenis"][data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab) .crestpair:has(.gano)>.eq:not(.gano)>*{opacity:.5}
html[data-app="tenis"][data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab)>.hora small{font-size:12.5px!important;font-weight:400!important;color:var(--mut)!important}
html[data-app="tenis"][data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab)>.gnLp.fin small::before{content:"iba con "}
html[data-app="tenis"][data-ui="noche"][data-col] .game.open>.head:has(.mv)>.hora small{display:none!important}
html[data-app="tenis"][data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab)>.gnLp small{max-width:118px!important}
html[data-app="tenis"][data-ui="noche"][data-col] .game:not(.open)>.head:has(.eq>.ab):has(.mv)>.gnLp{flex-direction:column!important;align-items:center!important;gap:1px!important;margin-top:7px!important}

/* =========================================================== CRISTAL =========================================================== */
html[data-ui="cristal"] body{background-attachment:fixed;background-image:radial-gradient(120% 55% at 10% -8%,rgba(80,120,255,.2),transparent 55%),radial-gradient(90% 45% at 100% 18%,rgba(170,90,255,.15),transparent 55%),radial-gradient(80% 40% at 50% 110%,rgba(34,211,238,.1),transparent 60%)}
html[data-ui="cristal"] body{padding-bottom:calc(env(safe-area-inset-bottom,0px) + 104px)!important}
/* barra de arriba */
html[data-ui="cristal"] .topbar,html[data-ui="cristal"] header{background:transparent!important;border-bottom:0!important;-webkit-backdrop-filter:blur(20px) saturate(160%);backdrop-filter:blur(20px) saturate(160%)}
html[data-ui="cristal"] .topbar .inner{padding:10px 16px 8px}
html[data-ui="cristal"] .brand{font:800 27px/1 ui-rounded,"SF Pro Rounded",system-ui,sans-serif;letter-spacing:.16em;background:linear-gradient(90deg,#fff 30%,var(--acc2));-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent}
html[data-ui="cristal"] header h1{font:800 24px/1 ui-rounded,"SF Pro Rounded",system-ui,sans-serif!important;letter-spacing:.1em!important;color:#fff;text-shadow:0 0 22px var(--acc)}
html[data-ui="cristal"] .brand svg{color:var(--acc2);filter:drop-shadow(0 0 8px var(--acc))}
html[data-ui="cristal"] .ver{display:none}
html[data-ui="cristal"] .ovaHome{width:40px!important;height:40px!important;min-height:0;padding:0!important;border-radius:50%;font-size:0!important;display:inline-flex;align-items:center;justify-content:center;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
html[data-ui="cristal"] .ovaHome::before{content:"‹";font-size:28px;line-height:1;color:var(--txt);padding-bottom:4px}
/* dock flotante */
html[data-ui="cristal"] .navbar,html[data-ui="cristal"] .tabbar{left:12px!important;right:12px!important;bottom:calc(env(safe-area-inset-bottom,0px) + 10px)!important;border-radius:30px!important;padding:7px!important;gap:3px;border:1px solid rgba(255,255,255,.18)!important;background:rgba(14,19,34,.6)!important;-webkit-backdrop-filter:blur(28px) saturate(190%)!important;backdrop-filter:blur(28px) saturate(190%)!important;box-shadow:0 22px 44px -14px rgba(0,0,0,.75),inset 0 1px 0 rgba(255,255,255,.2)!important}
html[data-ui="cristal"] .navbar button,html[data-ui="cristal"] .tabbar .tbar-btn{border-radius:22px!important;padding:9px 2px 7px!important;color:var(--mut)!important;transition:background .3s,color .3s,transform .2s}
html[data-ui="cristal"] .navbar button span,html[data-ui="cristal"] .tabbar .lb{font-size:11px!important;font-weight:700}
html[data-ui="cristal"] .navbar button.on,html[data-ui="cristal"] .tabbar .tbar-btn.on{background:linear-gradient(145deg,rgba(255,255,255,.2),rgba(255,255,255,.07))!important;color:#fff!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.26),0 0 26px -6px var(--acc)}
html[data-ui="cristal"] .navbar button.on svg,html[data-ui="cristal"] .tabbar .tbar-btn.on svg{filter:drop-shadow(0 0 7px var(--acc2))}
html[data-ui="cristal"] .navbar button:active,html[data-ui="cristal"] .tabbar .tbar-btn:active{transform:scale(.92)}
/* fecha y cargar */
html[data-ui="cristal"] .cargafila input[type=date]{border-radius:18px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.16)}
html[data-ui="cristal"] .cargafila button,html[data-ui="cristal"] #cargar{border-radius:18px;background:linear-gradient(135deg,var(--acc),var(--acc2));color:var(--accTx);box-shadow:0 12px 26px -10px var(--acc)}
html[data-ui="cristal"] .diaBtn{border-radius:99px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.14)}
html[data-ui="cristal"] .diaBtn.on{background:linear-gradient(135deg,var(--acc),var(--acc2));color:var(--accTx);border-color:transparent}
/* tarjeta de partido */
html[data-ui="cristal"] .game{border-radius:30px;border:1px solid rgba(255,255,255,.15);background:linear-gradient(160deg,rgba(255,255,255,.1),rgba(255,255,255,.025));-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);box-shadow:0 26px 52px -26px rgba(0,0,0,.85),inset 0 1px 0 rgba(255,255,255,.18);margin:16px 0;overflow:hidden;animation:uiRise .7s cubic-bezier(.2,.8,.2,1) backwards}
html[data-ui="cristal"] .game:nth-child(2){animation-delay:.06s}html[data-ui="cristal"] .game:nth-child(3){animation-delay:.12s}html[data-ui="cristal"] .game:nth-child(4){animation-delay:.18s}html[data-ui="cristal"] .game:nth-child(n+5){animation-delay:.22s}
html[data-ui="cristal"] .game::before{content:"";position:absolute;inset:0 0 auto 0;height:90px;pointer-events:none;background:radial-gradient(60% 100% at 25% 0%,var(--ta,transparent),transparent),radial-gradient(60% 100% at 75% 0%,var(--th,transparent),transparent);opacity:.3}
html[data-ui="cristal"] .game.open{border-color:rgba(255,255,255,.32)}
html[data-ui="cristal"] .game .head{position:relative;display:block;padding:50px 18px 18px}
html[data-ui="cristal"] .game .hrow{display:block}
html[data-ui="cristal"] .game.dsPC .head,html[data-ui="cristal"] .game.live.open .head{padding-top:50px!important}   /* la hora flota arriba a la derecha: el compacto de diseno.js no puede quitarle ese espacio */
html[data-ui="cristal"] .game .hrow>div:not(.match){position:absolute;top:14px;right:14px;z-index:3;text-align:right}
html[data-ui="cristal"] .game .match{display:grid;grid-template-columns:1fr auto 1fr;align-items:start;justify-items:center;text-align:center;gap:6px 8px;font:700 15px/1.2 ui-rounded,"SF Pro Rounded",system-ui,sans-serif}
html[data-ui="cristal"] .game .match .eq{flex-direction:column;gap:9px;align-items:center}
html[data-ui="cristal"] .game .match .esc,html[data-ui="cristal"] .game .match .esc img{width:58px!important;height:58px!important}
html[data-ui="cristal"] .game .match .esc img{filter:drop-shadow(0 8px 14px rgba(0,0,0,.5))}
html[data-ui="cristal"] .game .match .vs{align-self:center;margin-top:-14px;font-size:14px;font-weight:600;opacity:.55}
html[data-ui="cristal"] .game .match small{grid-column:1/-1;margin-top:10px;padding:8px 14px;border-radius:99px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1);font:500 12px/1.3 system-ui;color:var(--mut)}
html[data-ui="cristal"] .game .clock{border-radius:99px;padding:6px 12px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.08);color:var(--txt);font-weight:700}
html[data-ui="cristal"] .game .clock.vivo{background:#e5384a;border-color:#e5384a;color:#fff;box-shadow:0 0 22px -2px #e5384a}
html[data-ui="cristal"] .game .chev{display:none}
html[data-ui="cristal"] .game .bug .caja{border-radius:20px;background:rgba(0,0,0,.4);border-color:rgba(255,255,255,.18)}
/* futbol / nba: cabecera de partido */
html[data-ui="cristal"] .game .head .crestpair{display:grid;grid-template-columns:1fr 1fr;gap:6px 10px;width:100%}
html[data-ui="cristal"] .game .head .crestpair .eq{flex-direction:column;gap:9px;text-align:center;font:700 15px/1.2 ui-rounded,system-ui}
html[data-ui="cristal"] .game .head .crestpair .eq img{width:58px;height:58px;border-radius:14px;filter:drop-shadow(0 8px 14px rgba(0,0,0,.45))}
html[data-ui="cristal"] .game .head .crestpair .eq span.n,html[data-ui="cristal"] .game .head .crestpair .eq>span{white-space:normal;text-align:center}
html[data-ui="cristal"] .game .head .hora{position:absolute;top:14px;right:14px;border-radius:99px;padding:6px 12px;background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.22);color:var(--txt);font-weight:700}
html[data-ui="cristal"] .game .head:has(.crestpair){display:block}
/* pestañas */
html[data-ui="cristal"] .tabs{background:rgba(255,255,255,.07)!important;border:1px solid rgba(255,255,255,.12);border-radius:20px;padding:4px!important;margin:0 14px 14px!important;gap:3px!important}
html[data-ui="cristal"] .tb{border-radius:16px!important;background:transparent!important;color:var(--mut)!important;transition:background .3s,color .3s,box-shadow .3s}
html[data-ui="cristal"] .tb.on{background:linear-gradient(135deg,var(--acc),var(--acc2))!important;color:var(--accTx)!important;box-shadow:0 10px 22px -10px var(--acc);animation:uiPop .35s ease}
html[data-ui="cristal"] .tab,html[data-ui="cristal"] .pane.on{animation:uiFade .4s ease}
html[data-ui="cristal"] .game.open .head{position:relative!important;top:auto!important;background:transparent!important;box-shadow:none!important;border-radius:0!important}
/* las pestañas pegajosas no se pegan si el juego abierto recorta con overflow:hidden (crea su propio scroll): clip recorta igual sin eso */
html[data-ui] .game.open{overflow:clip!important}
html[data-ui="cristal"] .game{--headh:0px!important}
html[data-ui="cristal"] .game.open .tabs{position:sticky;top:calc(var(--barra,60px) + 6px)!important;z-index:8;background:rgba(30,19,74,.94)!important;-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px)}
html[data-ui="cristal"] .game .body{padding-left:14px;padding-right:14px}
/* tarjetas internas */
html[data-ui="cristal"] .ovaHero{border-radius:26px;background:linear-gradient(160deg,rgba(255,255,255,.1),rgba(255,255,255,.03))!important;border:1px solid rgba(255,255,255,.16);padding:18px 10px 14px}
html[data-ui="cristal"] .ovaHero .pc{font-size:clamp(28px,8.4vw,36px)}
html[data-ui="cristal"] .ovaHero .sg{stroke-width:11;stroke-linecap:round}
html[data-ui="cristal"] .ovaHero .sg.fv{filter:drop-shadow(0 0 7px var(--hot))}
html[data-ui="cristal"] .kpi div,html[data-ui="cristal"] .tarj div,html[data-ui="cristal"] .cmpg div{background:rgba(255,255,255,.06)!important;border:1px solid rgba(255,255,255,.11);border-radius:22px;animation:uiPop .5s cubic-bezier(.2,.8,.2,1) backwards}
html[data-ui="cristal"] .kpi div:nth-child(2){animation-delay:.07s}html[data-ui="cristal"] .kpi div:nth-child(3){animation-delay:.14s}
html[data-ui="cristal"] .kpi b{font-size:30px;letter-spacing:-.02em;background:linear-gradient(180deg,#fff,var(--acc2));-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent}
html[data-ui="cristal"] .pick{border-radius:22px;background:linear-gradient(135deg,rgba(255,255,255,.09),rgba(255,255,255,.03));border:1px solid rgba(255,255,255,.14);border-left-width:4px;box-shadow:0 14px 30px -18px rgba(0,0,0,.8)}
html[data-ui="cristal"] .cal,html[data-ui="cristal"] .row,html[data-ui="cristal"] .cuotasbox,html[data-ui="cristal"] .observ,html[data-ui="cristal"] .calc,html[data-ui="cristal"] .pk,html[data-ui="cristal"] .linea,html[data-ui="cristal"] .marcadores div,html[data-ui="cristal"] .leyenda,html[data-ui="cristal"] .receta{border-radius:20px!important;background:rgba(255,255,255,.055)!important;border-color:rgba(255,255,255,.1)}
html[data-ui="cristal"] .bar{height:44px;border-radius:99px;border-color:rgba(255,255,255,.14)}
html[data-ui="cristal"] .bar span{animation:uiBar .9s cubic-bezier(.2,.8,.2,1) backwards}
@keyframes uiBar{from{flex-grow:.01}}
html[data-ui="cristal"] h3{border-bottom-color:rgba(255,255,255,.12)}
html[data-ui="cristal"] input[type=text],html[data-ui="cristal"] input[type=number],html[data-ui="cristal"] select{border-radius:16px;background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.16)}
html[data-ui="cristal"] button.ghost{border-radius:16px;background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.16)}
html[data-ui] .fila{opacity:1;transform:none}
html[data-ui] .fila.gris{opacity:.5}
html[data-ui="cristal"] .fila,html[data-ui="cristal"] .fila-rank{border-radius:22px;border:1px solid rgba(255,255,255,.12)!important;background:rgba(255,255,255,.055)!important;margin:9px 0;padding:12px 14px;animation:uiRise .5s cubic-bezier(.2,.8,.2,1) backwards}
html[data-ui="cristal"] .fila .pct,html[data-ui="cristal"] .fila-rank .pct{font-size:19px}
html[data-ui="cristal"] .vacio{border-radius:30px;background:rgba(255,255,255,.05);border-color:rgba(255,255,255,.14)}
html[data-ui="cristal"] .ajustes{border-radius:26px;background:rgba(255,255,255,.05);border-color:rgba(255,255,255,.12)}

/* --- Cristal vivo (12-nov-2026): aurora que gira despacio, vidrio violeta y acento menta. Solo colores y fondo: no toca datos ni cálculos --- */
html[data-ui="cristal"]{--bg:#150D33!important;--bg1:#1F1447!important;--bg2:#281A57!important;--bg3:#33226B!important;--line:#3B2B70!important;--line2:#56429A!important;--txt:#F8F6FF!important;--mut:#D6CFF0!important;--mut2:#B0A6D6!important;--acc:#52E6D4!important;--acc2:#A7F5EA!important;--accTx:#082028!important;background:#150D33}
html[data-ui="cristal"]::before{content:"";position:fixed;z-index:-2;inset:0;pointer-events:none;background:linear-gradient(165deg,#1B1147 0%,#34185A 50%,#4E2040 100%)}
html[data-ui="cristal"] body{background-color:transparent!important;background-image:none!important}
html[data-ui="cristal"] body::after{content:"";display:block;position:fixed;z-index:-1;left:50%;top:50%;width:170vmax;height:170vmax;margin:-85vmax 0 0 -85vmax;pointer-events:none;opacity:.34;background:radial-gradient(circle at 28% 30%,#35D6C4 0,transparent 26%),radial-gradient(circle at 72% 34%,#FF5FA8 0,transparent 24%),radial-gradient(circle at 66% 72%,#FFB347 0,transparent 26%),radial-gradient(circle at 30% 70%,#5A6BFF 0,transparent 28%);animation:uiAurora 70s linear infinite}
@keyframes uiAurora{to{transform:rotate(360deg)}}
html[data-ui="cristal"] .game{background:linear-gradient(160deg,rgba(48,30,104,.66),rgba(26,15,66,.56));border-color:rgba(255,255,255,.3);-webkit-backdrop-filter:blur(20px) saturate(150%);backdrop-filter:blur(20px) saturate(150%);box-shadow:0 26px 52px -26px rgba(10,4,30,.9),inset 0 1px 0 rgba(255,255,255,.28)}
html[data-ui="cristal"] .game::after{content:"";position:absolute;top:0;bottom:0;left:-60%;width:45%;pointer-events:none;background:linear-gradient(100deg,transparent,rgba(255,255,255,.2),transparent);animation:uiShim 1.5s .45s ease-out both}
@keyframes uiShim{from{left:-60%}to{left:130%}}
html[data-ui="cristal"] .fila,html[data-ui="cristal"] .fila-rank,html[data-ui="cristal"] .vacio,html[data-ui="cristal"] .ajustes{background:rgba(34,20,80,.6)!important;border-color:rgba(255,255,255,.24)!important;-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px)}
html[data-ui="cristal"] .navbar,html[data-ui="cristal"] .tabbar{background:rgba(30,18,72,.62)!important;border-color:rgba(255,255,255,.3)!important}
html[data-ui="cristal"] .bar{position:relative;overflow:hidden}
html[data-ui="cristal"] .bar::after{content:"";position:absolute;top:0;bottom:0;left:-40%;width:30%;pointer-events:none;background:linear-gradient(100deg,transparent,rgba(255,255,255,.35),transparent);animation:uiShim 3.6s 1s ease-in-out infinite}
/* Veredicto en Cristal (12-nov-2026, tras la captura de NFL): el color del % sigue al equipo (visita menta, local ámbar), igual que el anillo y la barra; al favorito se le nota por el brillo, no por cambiarle el color */
html[data-ui="cristal"] .hero .side:first-child .pc{color:var(--acc)!important}
html[data-ui="cristal"] .hero .side:last-child .pc{color:var(--hot)!important}
html[data-ui="cristal"] .hero .side.fav .pc{text-shadow:0 0 20px currentColor}
html[data-ui="cristal"] .hero .side:not(.fav){opacity:.74}
/* lo mismo en MLB y fútbol (17-nov-2026): su aro es .ovaHero. MLB: visita menta, local ámbar (antes el aro coloreaba al favorito). Fútbol: local ámbar, visita menta, como su aro */
html[data-ui="cristal"] .ovaHero.mlb .row3>.side:first-child .pc{color:var(--acc)!important}
html[data-ui="cristal"] .ovaHero.mlb .row3>.side:last-child .pc{color:var(--hot)!important}
html[data-ui="cristal"] .ovaHero.mlb path.sg:nth-of-type(1){stroke:var(--acc)!important}
html[data-ui="cristal"] .ovaHero.mlb path.sg:nth-of-type(2){stroke:var(--hot)!important}
html[data-ui="cristal"] .ovaHero.fut .row3>.side:first-child .pc{color:var(--hot)!important}
html[data-ui="cristal"] .ovaHero.fut .row3>.side:last-child .pc{color:var(--acc)!important}
html[data-ui="cristal"] .ovaHero .side.fav .pc{text-shadow:0 0 20px currentColor}
html[data-ui="cristal"] .ovaHero .side:not(.fav){opacity:.74}
html[data-ui="cristal"] .ovaHero .side{animation:uiRise .6s cubic-bezier(.2,.8,.2,1) backwards}
html[data-ui="cristal"] .ovaHero .side:last-child{animation-delay:.12s}
html[data-ui="cristal"] .hero .gz svg{animation:uiRing 1.1s cubic-bezier(.2,.8,.2,1) backwards}
@keyframes uiRing{from{opacity:0;transform:rotate(-220deg) scale(.55)}}
html[data-ui="cristal"] .hero .side{animation:uiRise .6s cubic-bezier(.2,.8,.2,1) backwards}
html[data-ui="cristal"] .hero .side:last-child{animation-delay:.12s}
html[data-ui="cristal"] .bar{height:52px}
html[data-ui="cristal"] .bar span{position:relative;overflow:hidden;font-size:16px}
html[data-ui="cristal"] .bar .h{color:#2A1600!important}
html[data-ui="cristal"] .bar span::before{content:"";position:absolute;left:0;right:-100px;top:0;height:10px;pointer-events:none;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='10'%3E%3Cpath d='M0 5Q25 -3 50 5T100 5V0H0Z' fill='%23150D33' fill-opacity='.45'/%3E%3C/svg%3E") repeat-x;animation:uiWave 2.6s linear infinite}
html[data-ui="cristal"] .bar .h::before{animation-duration:3.4s;animation-direction:reverse}
@keyframes uiWave{to{transform:translateX(-100px)}}

/* Pestañas del juego en Cristal: son seis (con En vivo) y no caben legibles; se deslizan, el borde se difumina del lado donde hay más y la que tocas se centra sola */
html[data-ui="cristal"] .tabs{scrollbar-width:none}
html[data-ui="cristal"] .tabs::-webkit-scrollbar{display:none}
html[data-ui="cristal"] .tabs[data-fin="d"]{-webkit-mask-image:linear-gradient(90deg,#000 80%,transparent);mask-image:linear-gradient(90deg,#000 80%,transparent)}
html[data-ui="cristal"] .tabs[data-fin="i"]{-webkit-mask-image:linear-gradient(270deg,#000 80%,transparent);mask-image:linear-gradient(270deg,#000 80%,transparent)}
html[data-ui="cristal"] .tabs[data-fin="id"]{-webkit-mask-image:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent);mask-image:linear-gradient(90deg,transparent,#000 18%,#000 82%,transparent)}

@media (prefers-reduced-motion:reduce){html[data-ui="cristal"] body::after,html[data-ui="cristal"] .game::after,html[data-ui="cristal"] .bar::after,html[data-ui="cristal"] .bar span::before{animation:none}}

/* =========================================================== BROADCAST =========================================================== */
html[data-ui="broadcast"] body{background-image:repeating-linear-gradient(115deg,rgba(255,255,255,.028) 0 2px,transparent 2px 16px),radial-gradient(120% 50% at 50% -10%,rgba(255,255,255,.07),transparent 60%);background-attachment:fixed}
html[data-ui="broadcast"] body{padding-bottom:calc(env(safe-area-inset-bottom,0px) + 82px)!important}
html[data-ui="broadcast"] .topbar,html[data-ui="broadcast"] header{background:var(--bg1)!important;border-bottom:4px solid var(--acc)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;box-shadow:0 10px 30px -12px rgba(0,0,0,.8)}
html[data-ui="broadcast"] .brand,html[data-ui="broadcast"] header h1{font:900 italic 30px/1 "Avenir Next Condensed","Barlow Condensed","Arial Narrow",Inter,system-ui,sans-serif;letter-spacing:.02em;text-transform:uppercase;color:var(--txt);transform:skewX(-8deg)}
html[data-ui="broadcast"] .brand svg{color:var(--hot)}
html[data-ui="broadcast"] .ver{border-radius:0;transform:skewX(-12deg);background:var(--hot);color:var(--hotTx);border:0;font-weight:800}
html[data-ui="broadcast"] .ovaHome{border-radius:0;clip-path:polygon(0 0,100% 0,100% 68%,72% 100%,0 100%);background:var(--acc);color:var(--accTx);border:0;font-weight:800;text-transform:uppercase;letter-spacing:.04em;padding:8px 16px 10px}
/* barra de abajo plana con muesca */
html[data-ui="broadcast"] .navbar,html[data-ui="broadcast"] .tabbar{background:var(--bg1)!important;border-top:4px solid var(--acc)!important;border-radius:0!important;box-shadow:0 -14px 30px -14px rgba(0,0,0,.8)}
html[data-ui="broadcast"] .navbar button,html[data-ui="broadcast"] .tabbar .tbar-btn{position:relative;border-radius:0!important;color:var(--mut)!important;text-transform:uppercase;letter-spacing:.05em}
html[data-ui="broadcast"] .navbar button span,html[data-ui="broadcast"] .tabbar .lb{font-size:11px!important;font-weight:800}
html[data-ui="broadcast"] .navbar button.on,html[data-ui="broadcast"] .tabbar .tbar-btn.on{color:var(--txt)!important;background:linear-gradient(180deg,rgba(255,255,255,.12),transparent)!important}
html[data-ui="broadcast"] .navbar button.on::before,html[data-ui="broadcast"] .tabbar .tbar-btn.on::before{content:"";position:absolute;top:-4px;left:14%;right:14%;height:4px;background:var(--hot);box-shadow:0 0 18px 2px var(--hot)}
html[data-ui="broadcast"] .navbar button.on svg,html[data-ui="broadcast"] .tabbar .tbar-btn.on svg{color:var(--hot);filter:drop-shadow(0 0 6px var(--hot))}
html[data-ui="broadcast"] .cargafila input[type=date]{border-radius:0;clip-path:polygon(0 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%)}
html[data-ui="broadcast"] .cargafila button,html[data-ui="broadcast"] #cargar{border-radius:0;transform:skewX(-10deg);background:var(--hot);color:var(--hotTx);font-weight:900;text-transform:uppercase;letter-spacing:.04em}
html[data-ui="broadcast"] .diaBtn{border-radius:0;transform:skewX(-12deg);background:var(--bg2);border:0;font-weight:800;text-transform:uppercase}
html[data-ui="broadcast"] .diaBtn.on{background:var(--hot);color:var(--hotTx)}
/* tarjeta de partido: marcador de TV */
html[data-ui="broadcast"] .game{border:0;border-radius:0;margin:14px 0;background:linear-gradient(120deg,var(--bg2),var(--bg1) 70%);clip-path:polygon(0 0,calc(100% - 26px) 0,100% 26px,100% 100%,26px 100%,0 calc(100% - 26px));box-shadow:none;border-left:7px solid var(--ta,var(--acc));animation:uiSlide .55s cubic-bezier(.2,.8,.2,1) backwards;position:relative}
html[data-ui="broadcast"] .game:nth-child(2){animation-delay:.06s}html[data-ui="broadcast"] .game:nth-child(3){animation-delay:.12s}html[data-ui="broadcast"] .game:nth-child(n+4){animation-delay:.18s}
html[data-ui="broadcast"] .game.open{border-left-color:var(--hot)}
html[data-ui="broadcast"] .game::after{content:"";position:absolute;top:0;bottom:0;left:0;width:30%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.07),transparent);animation:uiShine 6s ease-in-out infinite;pointer-events:none}
html[data-ui="broadcast"] .game .head{padding:16px 16px 16px 14px}
html[data-ui="broadcast"] .game .match{display:flex;flex-direction:column;gap:7px;font:900 italic 21px/1.05 "Avenir Next Condensed","Barlow Condensed","Arial Narrow",Inter,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.01em}
html[data-ui="broadcast"] .game .match .eq{display:flex;flex-direction:row;gap:11px;align-items:center}
html[data-ui="broadcast"] .game .match .esc,html[data-ui="broadcast"] .game .match .esc img{width:36px!important;height:36px!important}
html[data-ui="broadcast"] .game .match .vs{display:none}
html[data-ui="broadcast"] .game .match small{display:block;margin-top:8px;padding:7px 10px;background:rgba(0,0,0,.4);border-left:3px solid var(--hot);font:700 11px/1.3 Inter,system-ui,sans-serif;letter-spacing:.07em;color:var(--mut);text-transform:uppercase}
html[data-ui="broadcast"] .game .clock{border:0;border-radius:0;background:var(--hot);color:var(--hotTx);font:900 13px Inter,system-ui;transform:skewX(-12deg);padding:6px 11px}
html[data-ui="broadcast"] .game .clock.vivo{background:#e5384a;color:#fff}
html[data-ui="broadcast"] .game .chev{margin-top:8px}
html[data-ui="broadcast"] .game .head .crestpair .eq{font:900 italic 20px/1.05 "Avenir Next Condensed","Barlow Condensed","Arial Narrow",Inter,system-ui,sans-serif;text-transform:uppercase}
html[data-ui="broadcast"] .game .head .crestpair .eq img{width:34px;height:34px}
html[data-ui="broadcast"] .game .head .hora{border:0;border-radius:0;background:var(--hot);color:var(--hotTx);font-weight:900;transform:skewX(-12deg)}
html[data-ui="broadcast"] .tabs{background:var(--bg1)!important;gap:4px!important;padding:2px 2px 10px!important;border-bottom:3px solid var(--line2)}
html[data-ui="broadcast"] .tb{border-radius:0!important;transform:skewX(-14deg);background:var(--bg2)!important;color:var(--mut)!important;font-weight:900!important;text-transform:uppercase;letter-spacing:.04em;padding:9px 15px!important}
html[data-ui="broadcast"] .tb.on{background:var(--hot)!important;color:var(--hotTx)!important;box-shadow:0 8px 0 -4px var(--hot)}
html[data-ui="broadcast"] .tab,html[data-ui="broadcast"] .pane.on{animation:uiFade .35s ease}
html[data-ui="broadcast"] .ovaHero{border-radius:0;border:0;border-top:5px solid var(--hot);background:linear-gradient(180deg,var(--bg2),var(--bg1))!important;clip-path:polygon(0 0,100% 0,100% calc(100% - 18px),calc(100% - 18px) 100%,0 100%)}
html[data-ui="broadcast"] .ovaHero .pc,html[data-ui="broadcast"] .kpi b{font-family:"Avenir Next Condensed","Barlow Condensed","Arial Narrow",Inter,system-ui,sans-serif;font-style:italic;font-weight:900}
html[data-ui="broadcast"] .ovaHero .pc{font-size:clamp(24px,7.2vw,32px);letter-spacing:-.02em}
html[data-ui="broadcast"] .ovaHero .row3{grid-template-columns:1fr 112px 1fr}
html[data-ui="broadcast"] .ovaHero .gz{width:112px}
html[data-ui="broadcast"] .ovaHero .ab{font-weight:900;letter-spacing:.12em}
html[data-ui="broadcast"] .kpi div,html[data-ui="broadcast"] .tarj div,html[data-ui="broadcast"] .cmpg div{border-radius:0!important;background:var(--bg1)!important;border-top:5px solid var(--hot);clip-path:polygon(0 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%);animation:uiSlide .45s cubic-bezier(.2,.8,.2,1) backwards}
html[data-ui="broadcast"] .kpi div:nth-child(2){animation-delay:.07s}html[data-ui="broadcast"] .kpi div:nth-child(3){animation-delay:.14s}
html[data-ui="broadcast"] .kpi b{font-size:34px}
html[data-ui="broadcast"] .kpi span,html[data-ui="broadcast"] .kpi small{text-transform:uppercase;letter-spacing:.07em;font-weight:700}
html[data-ui="broadcast"] .pick{border-radius:0;border-left-width:7px;background:var(--bg1);clip-path:polygon(0 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%)}
html[data-ui="broadcast"] .cal,html[data-ui="broadcast"] .row,html[data-ui="broadcast"] .cuotasbox,html[data-ui="broadcast"] .observ,html[data-ui="broadcast"] .calc,html[data-ui="broadcast"] .pk,html[data-ui="broadcast"] .linea,html[data-ui="broadcast"] .marcadores div,html[data-ui="broadcast"] .leyenda,html[data-ui="broadcast"] .receta{border-radius:0!important;border-left:4px solid var(--line2)}
html[data-ui="broadcast"] .bar{height:40px;border-radius:0;transform:skewX(-10deg);border-color:var(--line2)}
html[data-ui="broadcast"] .bar span{animation:uiBar .9s cubic-bezier(.2,.8,.2,1) backwards;font-style:italic;font-weight:900}
html[data-ui="broadcast"] h3{text-transform:uppercase;letter-spacing:.07em;font-weight:900;border-bottom:3px solid var(--hot);width:fit-content;padding-right:14px}
html[data-ui="broadcast"] input[type=text],html[data-ui="broadcast"] input[type=number],html[data-ui="broadcast"] select{border-radius:0}
html[data-ui="broadcast"] button.ghost{border-radius:0;font-weight:800;text-transform:uppercase}
html[data-ui="broadcast"] .fila,html[data-ui="broadcast"] .fila-rank{border-radius:0;border:0!important;border-left:6px solid var(--hot)!important;background:var(--bg1)!important;margin:8px 0;padding:11px 12px;animation:uiSlide .45s cubic-bezier(.2,.8,.2,1) backwards}
html[data-ui="broadcast"] .fila .pct,html[data-ui="broadcast"] .fila-rank .pct{font:900 italic 22px "Avenir Next Condensed","Barlow Condensed",Inter,system-ui}
html[data-ui="broadcast"] .vacio{border-radius:0;border:0;border-top:5px solid var(--hot)}
html[data-ui="broadcast"] .ajustes{border-radius:0;border-left:5px solid var(--hot)}

/* =========================================================== PRO (datos primero) =========================================================== */
html[data-ui="pro"] body{font-variant-numeric:tabular-nums;background-image:none;padding-bottom:calc(env(safe-area-inset-bottom,0px) + 84px)!important}
html[data-ui="pro"] .topbar,html[data-ui="pro"] header{background:var(--bg)!important;border-bottom:1px solid var(--line2)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;box-shadow:none!important}
html[data-ui="pro"] .brand,html[data-ui="pro"] header h1{font:800 19px/1 ui-monospace,"SF Mono",Menlo,monospace!important;letter-spacing:.16em;text-transform:uppercase}
html[data-ui="pro"] .ver{border-radius:4px;border:1px solid var(--line2);background:var(--bg1);color:var(--mut);font:600 11px ui-monospace,Menlo,monospace;padding:2px 6px}
html[data-ui="pro"] .navbar,html[data-ui="pro"] .tabbar{background:var(--bg)!important;border-top:1px solid var(--line2)!important;border-radius:0!important;box-shadow:none!important}
html[data-ui="pro"] .navbar button,html[data-ui="pro"] .tabbar .tbar-btn{position:relative;border-radius:0!important;color:var(--mut)!important;background:transparent!important}
html[data-ui="pro"] .navbar button span,html[data-ui="pro"] .tabbar .lb{font-size:11px!important;font-weight:700;letter-spacing:.02em}
html[data-ui="pro"] .navbar button.on,html[data-ui="pro"] .tabbar .tbar-btn.on{color:var(--txt)!important}
html[data-ui="pro"] .navbar button.on::before,html[data-ui="pro"] .tabbar .tbar-btn.on::before{content:"";position:absolute;top:-1px;left:22%;right:22%;height:2px;background:var(--hot);border-radius:0 0 2px 2px}
html[data-ui="pro"] .navbar button.on svg,html[data-ui="pro"] .tabbar .tbar-btn.on svg{color:var(--hot)}
html[data-ui="pro"] .diaBtn{border-radius:8px;background:var(--bg1);border:1px solid var(--line2);font-weight:700}
html[data-ui="pro"] .diaBtn.on{background:var(--hot);color:var(--hotTx);border-color:var(--hot)}
html[data-ui="pro"] .cargafila input[type=date]{border-radius:8px}
html[data-ui="pro"] .game{border-radius:12px;border:1px solid var(--line2);background:var(--bg1);margin:10px 0;position:relative;overflow:hidden;box-shadow:none}
html[data-ui="pro"] .game::before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:linear-gradient(180deg,var(--ta,var(--acc)),var(--th,var(--acc2)));pointer-events:none}
html[data-ui="pro"] .game.open{border-color:var(--mut2)}
html[data-ui="pro"] .game .head{padding:13px 14px 13px 19px}
html[data-ui="pro"] .game .match{font:700 17px/1.25 var(--body,system-ui,sans-serif);letter-spacing:-.005em}
html[data-ui="pro"] .game .match .vs{font-family:ui-monospace,Menlo,monospace;font-style:normal;font-size:13px;opacity:.6}
html[data-ui="pro"] .game .match small{font:500 12px/1.35 ui-monospace,Menlo,monospace;color:var(--mut)}
html[data-ui="pro"] .game .clock,html[data-ui="pro"] .game .head .hora{font:700 12px ui-monospace,Menlo,monospace;border-radius:6px;background:var(--bg2);border:1px solid var(--line2);color:var(--txt);padding:5px 8px}
html[data-ui="pro"] .game .clock.vivo{background:#e5384a;border-color:#e5384a;color:#fff}
html[data-ui="pro"] .dsProb{display:block;margin:11px 0 0}
html[data-ui="pro"] .dsProb .bb{display:flex;gap:2px;height:7px}
html[data-ui="pro"] .dsProb .bb i{display:block;border-radius:99px;min-width:6px}
html[data-ui="pro"] .dsProb .bb i{background:var(--line2)}
html[data-ui="pro"] .dsProb.fa .ba,html[data-ui="pro"] .dsProb.fh .bh{background:var(--hot)}
html[data-ui="pro"] .dsProb .bl{display:flex;justify-content:space-between;margin-top:5px;font:700 12px ui-monospace,Menlo,monospace;color:var(--mut)}
html[data-ui="pro"] .dsProb.fa .bl b:first-child,html[data-ui="pro"] .dsProb.fh .bl b:last-child{color:var(--txt)}
html[data-ui="pro"] .tabs{background:var(--bg1)!important;border-bottom:1px solid var(--line2);border-radius:0;padding:0 8px!important;gap:0!important}
html[data-ui="pro"] .tb{border-radius:0!important;background:transparent!important;border:0!important;border-bottom:2px solid transparent!important;color:var(--mut)!important;font-weight:700!important}
html[data-ui="pro"] .tb.on{color:var(--txt)!important;border-bottom-color:var(--hot)!important}
html[data-ui="pro"] .ovaHero{border-radius:12px;border:1px solid var(--line2);background:var(--bg1)!important}
html[data-ui="pro"] .ovaHero .pc,html[data-ui="pro"] .kpi b{font-family:ui-monospace,"SF Mono",Menlo,monospace;font-weight:800;letter-spacing:-.03em}
html[data-ui="pro"] .kpi div,html[data-ui="pro"] .tarj div,html[data-ui="pro"] .cmpg div{border-radius:10px!important;background:var(--bg1)!important;border:1px solid var(--line2)}
html[data-ui="pro"] .kpi span,html[data-ui="pro"] .kpi small{text-transform:uppercase;letter-spacing:.08em;font-weight:600}
html[data-ui="pro"] .pick{border-radius:10px;border-left-width:4px;background:var(--bg1)}
html[data-ui="pro"] .cal,html[data-ui="pro"] .row,html[data-ui="pro"] .cuotasbox,html[data-ui="pro"] .observ,html[data-ui="pro"] .calc,html[data-ui="pro"] .pk,html[data-ui="pro"] .linea{border-radius:10px}
html[data-ui="pro"] .bar{height:28px;border-radius:6px}
html[data-ui="pro"] .fila,html[data-ui="pro"] .fila-rank{border-radius:10px;border:1px solid var(--line2)!important;background:var(--bg1)!important;margin:6px 0}
html[data-ui="pro"] .fila .pct,html[data-ui="pro"] .fila-rank .pct{font:800 18px ui-monospace,"SF Mono",Menlo,monospace}
html[data-ui="pro"] h3{font-size:11px;text-transform:uppercase;letter-spacing:.14em;color:var(--mut);border-bottom:1px solid var(--line2);padding-bottom:6px}
html[data-ui="pro"] input[type=text],html[data-ui="pro"] input[type=number],html[data-ui="pro"] select{border-radius:8px}
html[data-ui="pro"] button.ghost{border-radius:8px}
html[data-ui="pro"] .vacio{border-radius:12px;border:1px dashed var(--line2);background:var(--bg1)}
html[data-ui="pro"] .ajustes{border-radius:12px;border:1px solid var(--line2);background:var(--bg1)}
html[data-ui="pro"] .dsCard,html[data-ui="pro"] .dsAv{border-radius:12px}

/* =========================================================== BOLETO (cada juego es un ticket) =========================================================== */
html[data-ui="boleto"]{--bzBg1:#F6F7F9;--bzBg2:#E9ECF1;--bzBg3:#DDE2EA;--bzLine:#E2E5EC;--bzLine2:#CBD1DC;--bzTxt:#10131C;--bzMut:#414B5E;--bzMut2:#566079;--bzInk:#10131C;--bzOnInk:#FFFFFF;--bzHi:#FFD84A;--bzHiTx:#10131C;--bzHiSoft:#FFF1B3;--bzGood:#0B7F57;--bzBad:#C3302B;--bzStamp:#D9381E;--bzIn:#FFFFFF;--bzOk:#DDF2E6;--bzNo:#F7DEDB;--bzSh:rgba(0,0,0,.45)}
html[data-ui="boletonoche"]{--bzBg1:#161C2A;--bzBg2:#202838;--bzBg3:#2B3548;--bzLine:#283044;--bzLine2:#394560;--bzTxt:#F2F5FA;--bzMut:#BBC6DA;--bzMut2:#9AA7BF;--bzInk:#F2F5FA;--bzOnInk:#10131C;--bzHi:#FF6B4A;--bzHiTx:#1B0A05;--bzHiSoft:#3B2019;--bzGood:#3DDC97;--bzBad:#FF7A59;--bzStamp:#FF7A59;--bzIn:#0E1320;--bzOk:#16301F;--bzNo:#3A1D1D;--bzSh:rgba(0,0,0,.6)}
html[data-ui^="boleto"]{--bzCond:"Avenir Next Condensed","DIN Condensed","Roboto Condensed","Arial Narrow",system-ui,sans-serif;--cond:"Avenir Next Condensed","DIN Condensed","Roboto Condensed","Arial Narrow",system-ui,sans-serif}
html[data-ui^="boleto"] body{background-image:none;padding-bottom:calc(env(safe-area-inset-bottom,0px) + 96px)!important}
html[data-ui^="boleto"] .topbar,html[data-ui^="boleto"] header{background:var(--bg)!important;border-bottom:0!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
html[data-ui^="boleto"] .brand,html[data-ui^="boleto"] header h1{font:800 30px/1 var(--bzCond)!important;letter-spacing:.05em;color:var(--txt)}
html[data-ui^="boleto"] .ver{border-radius:5px;border:1.5px solid var(--mut2);background:transparent;color:var(--mut);font:700 11px var(--body,system-ui);padding:2px 6px}
html[data-ui^="boleto"] :is(header,.topbar) button:not(.ovaHome){background:transparent!important;border:1.5px solid var(--line2)!important;color:var(--txt)!important;border-radius:10px!important;box-shadow:none!important}
html[data-ui^="boleto"] header h1{font-size:20px!important;letter-spacing:.04em!important}
html[data-ui^="boleto"] .ovaHome{background:transparent;border:1.5px solid var(--line2)}
/* barra de abajo: solo el botón activo enseña su nombre */
html[data-ui^="boleto"] .navbar,html[data-ui^="boleto"] .tabbar{left:14px!important;right:14px!important;width:auto!important;bottom:calc(env(safe-area-inset-bottom,0px) + 12px)!important;display:flex!important;gap:4px!important;padding:6px!important;border-radius:22px!important;background:#10131C!important;border:1px solid rgba(255,255,255,.16)!important;box-shadow:0 20px 34px -12px rgba(0,0,0,.85)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
html[data-ui^="boleto"] .navbar button,html[data-ui^="boleto"] .tabbar .tbar-btn{position:relative;flex:1 1 0!important;min-width:0;height:46px;display:flex;flex-direction:row!important;align-items:center;justify-content:center;gap:7px;padding:0 6px!important;border-radius:16px!important;background:transparent!important;color:#A3ACBE!important;transition:flex-grow .28s cubic-bezier(.3,.8,.3,1),background .2s}
html[data-ui^="boleto"] .navbar button.on,html[data-ui^="boleto"] .tabbar .tbar-btn.on{flex:2.5 1 0!important;background:var(--bzHi)!important;color:var(--bzHiTx)!important}
html[data-ui^="boleto"] .navbar button:not(.on) span,html[data-ui^="boleto"] .tabbar .tbar-btn:not(.on) .lb{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
html[data-ui^="boleto"] .navbar button.on span,html[data-ui^="boleto"] .tabbar .tbar-btn.on .lb{font:800 13px/1 var(--body,system-ui)!important;white-space:nowrap;letter-spacing:0}
html[data-ui^="boleto"] .navbar button.on svg,html[data-ui^="boleto"] .tabbar .tbar-btn.on svg{color:var(--bzHiTx);filter:none}
/* fecha y días */
html[data-ui^="boleto"] .cargafila input[type=date]{border-radius:10px;background:var(--bzBg1);color:var(--bzTxt);border:0}
html[data-ui="boleto"] .cargafila input[type=date]{color-scheme:light}
html[data-ui="boletonoche"] .cargafila input[type=date]{color-scheme:dark}
html[data-ui^="boleto"] .diaBtn{border-radius:9px;background:transparent;border:1.5px solid var(--line2);color:var(--mut);font-weight:700}
html[data-ui^="boleto"] .diaBtn.on{background:var(--bzHi);border-color:var(--bzHi);color:var(--bzHiTx)}
/* botones de página: el principal en amarillo, los secundarios con borde */
html[data-ui^="boleto"] button:not(.tbar-btn):not(.tb):not(.diaBtn):not(.teq):not(.ovaSk):not(.ovaHome):not(.fab):not(.ghost):not(.navbar button):not(.game button):not(.ajustes button):not(.dsAv button):not(.dsSeg button):not(header button):not(.topbar button){background:var(--bzHi)!important;color:var(--bzHiTx)!important;border:0!important;border-radius:12px!important;font-weight:800;box-shadow:none!important}
html[data-ui^="boleto"] button.ghost:not(.game button):not(.ajustes button){background:transparent!important;color:var(--txt)!important;border:1.5px solid rgba(255,255,255,.3)!important;font-weight:700}
html[data-ui^="boleto"] .cargafila #cargar{background:transparent!important;color:var(--txt)!important;border:1.5px solid rgba(255,255,255,.3)!important;border-radius:12px!important}
/* ---- superficies de papel: el ticket y todo lo que vive dentro de él ---- */
html[data-ui^="boleto"] :is(.game,.fila,.fila-rank,.pk,.vacio,.ajustes,.dsCard,.dsAv,.cuotasbox,.observ,.calc,.ova-d-card){--bg1:var(--bzBg1);--bg2:var(--bzBg2);--bg3:var(--bzBg3);--line:var(--bzLine);--line2:var(--bzLine2);--txt:var(--bzTxt);--mut:var(--bzMut);--mut2:var(--bzMut2);--acc:var(--bzInk);--acc2:var(--bzMut);--accTx:var(--bzOnInk);--hot:var(--bzHi);--hotTx:var(--bzHiTx);--good:var(--bzGood);--bad:var(--bzBad);--info:var(--bzTxt);--ia:var(--bzMut);color:var(--txt);color-scheme:light}
html[data-ui="boletonoche"] :is(.game,.fila,.fila-rank,.pk,.vacio,.ajustes,.dsCard,.dsAv,.cuotasbox,.observ,.calc,.ova-d-card){color-scheme:dark}
html[data-ui^="boleto"] :is(.fila,.fila-rank,.pk,.vacio,.ajustes,.dsCard,.dsAv,.cuotasbox,.observ,.calc,.ova-d-card){background:var(--bg1)!important;border:0!important;border-radius:14px;box-shadow:0 10px 18px -12px rgba(0,0,0,.6)}
html[data-ui^="boleto"] :is(.fila,.fila-rank,.pk){margin:10px 0!important}
html[data-ui^="boleto"] :is(.fila,.fila-rank) .pct{color:var(--txt)!important;font-weight:800}
html[data-ui^="boleto"] .ova-d-card{padding:12px 14px}
html[data-ui^="boleto"] .ova-d-teams{color:var(--txt);font-weight:800;font-size:15px}
html[data-ui^="boleto"] .ova-d-time{color:var(--mut);font:800 16px var(--bzCond);margin-top:4px}
/* ---- el ticket ---- */
html[data-ui^="boleto"] .game{background:transparent!important;border:0!important;border-radius:16px;margin:16px 0;overflow:hidden;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;filter:drop-shadow(0 12px 12px var(--bzSh)) drop-shadow(0 0 .6px rgba(255,255,255,.22));animation-name:none!important;opacity:1}
html[data-ui^="boleto"] .game.dsPC{opacity:.86}
html[data-ui^="boleto"] .game::before,html[data-ui^="boleto"] .game::after{display:none!important}
html[data-ui^="boleto"] .game .head{display:block!important;position:static!important;padding:0!important;background:var(--bg1)!important;color:var(--txt)!important;border:0!important;border-radius:16px 16px 0 0;box-shadow:none!important;cursor:pointer}
html[data-ui^="boleto"] .game.bzOn .head{-webkit-mask:radial-gradient(circle 10px at 0 calc(100% - 46px),#0000 96%,#000) left/51% 100% no-repeat,radial-gradient(circle 10px at 100% calc(100% - 46px),#0000 96%,#000) right/51% 100% no-repeat;mask:radial-gradient(circle 10px at 0 calc(100% - 46px),#0000 96%,#000) left/51% 100% no-repeat,radial-gradient(circle 10px at 100% calc(100% - 46px),#0000 96%,#000) right/51% 100% no-repeat}
html[data-ui^="boleto"] .game.open:not(.bzOn) .head{border-radius:16px 16px 0 0}
html[data-ui^="boleto"] .game.bzOn .head>:not(.bzT):not(.bug){display:none!important}
html[data-ui^="boleto"] .game.bzOn .head .bug{margin:0;padding:0 16px 10px}
html[data-ui^="boleto"] .game.bzOn .head .bug:empty{display:none}
html[data-ui^="boleto"] .game .bzT{display:block}
html[data-ui^="boleto"] .bzTop{display:flex;align-items:center;gap:10px;padding:13px 16px 0}
html[data-ui^="boleto"] .bzHora{flex:0 0 auto;background:var(--bzInk);color:var(--bzOnInk);border-radius:6px;padding:4px 8px;font:800 14px/1 var(--bzCond);letter-spacing:.04em}
html[data-ui^="boleto"] .bzHora.vivo{background:var(--bzStamp);color:#fff}
html[data-ui^="boleto"] .bzInfo{flex:1 1 auto;min-width:0;font:600 12.5px/1.3 var(--body,system-ui);color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html[data-ui^="boleto"] .bzConf{flex:0 0 auto;font:700 12px/1 var(--body,system-ui);color:var(--mut);display:inline-flex;align-items:center;gap:5px}
html[data-ui^="boleto"] .bzConf::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--good)}
html[data-ui^="boleto"] .bzConf.media::before{background:#D69A00}
html[data-ui^="boleto"] .bzConf.baja::before{background:var(--bad)}
html[data-ui^="boleto"] .bzTop::after{content:"";flex:0 0 auto;width:8px;height:8px;border-right:2px solid var(--mut);border-bottom:2px solid var(--mut);transform:rotate(45deg) translateY(-2px);transition:transform .2s}
html[data-ui^="boleto"] .game.open .bzTop::after{transform:rotate(-135deg) translateY(-2px)}
html[data-ui^="boleto"] .bzVs{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:end;gap:6px;padding:12px 16px 10px}
html[data-ui^="boleto"] .bzSide{display:flex;flex-direction:column;gap:5px;min-width:0}
html[data-ui^="boleto"] .bzSide.h{align-items:flex-end;text-align:right}
html[data-ui^="boleto"] .bzSide.a{align-items:flex-start;text-align:left}
html[data-ui^="boleto"] .bzEsc{width:34px;height:34px;object-fit:contain;display:block}
html[data-ui^="boleto"] .bzNom{max-width:100%;font:700 14px/1.15 var(--body,system-ui);color:var(--txt);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
html[data-ui^="boleto"] .bzPc{display:inline-block;font:800 60px/.92 var(--bzCond);letter-spacing:-.02em;color:var(--mut2);font-variant-numeric:tabular-nums;padding:0 2px}
html[data-ui^="boleto"] .bzPc sup{font-size:20px;vertical-align:top;letter-spacing:0;margin-left:2px}
html[data-ui^="boleto"] .bzSide.w .bzPc{color:var(--txt);background:linear-gradient(transparent 68%,var(--bzHi) 68% 94%,transparent 94%)}
html[data-ui^="boleto"] .bzSin .bzVs{align-items:start;padding:14px 16px 16px}
html[data-ui^="boleto"] .bzSin .bzNom{font-size:17px}
html[data-ui^="boleto"] .bzSin .bzEsc{width:40px;height:40px}
html[data-ui^="boleto"] .bzSin .bzMid{align-self:center;padding-top:20px}
html[data-ui^="boleto"] .bzMid{align-self:center;padding-bottom:6px;font:700 13px var(--body,system-ui);color:var(--mut2)}
html[data-ui^="boleto"] .bzBar{display:flex;gap:3px;height:8px;margin:0 16px 14px}
html[data-ui^="boleto"] .bzBar i{display:block;border-radius:99px;background:var(--line2);min-width:8px}
html[data-ui^="boleto"] .bzBar i.w{background:var(--bzInk)}
html[data-ui^="boleto"] .bzStub{box-sizing:border-box;height:46px;display:flex;align-items:center;gap:16px;padding:0 16px;border-top:2px dashed var(--line2)}
html[data-ui^="boleto"] .bzC{display:flex;flex-direction:column;gap:2px;line-height:1}
html[data-ui^="boleto"] .bzC small{font:600 12px/1 var(--body,system-ui);color:var(--mut)}
html[data-ui^="boleto"] .bzC b{font:800 20px/1 var(--bzCond);color:var(--txt);letter-spacing:.01em}
html[data-ui^="boleto"] .bzSello{margin-left:auto;max-width:56%;transform:rotate(-3deg);border:2px solid currentColor;border-radius:6px;padding:4px 9px;font:800 14px/1.05 var(--bzCond);letter-spacing:.06em;text-transform:uppercase;color:var(--bad);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html[data-ui^="boleto"] .bzSello.gris{color:var(--mut)}
html[data-ui^="boleto"] .bzSello.si{color:var(--good)}
/* ---- lo de adentro ---- */
html[data-ui^="boleto"] .game .body{background:var(--bg1)!important;color:var(--txt)!important;padding:4px 16px 18px!important;border:0!important;border-radius:0 0 16px 16px}
html[data-ui^="boleto"] .game .body::before,html[data-ui^="boleto"] .game .body::after,html[data-ui^="boleto"] .game .body .wm{display:none!important}
html[data-ui^="boleto"] .game .tabs{display:flex!important;gap:2px!important;padding:3px!important;margin:4px 0 14px!important;background:var(--bg2)!important;border:0!important;border-radius:12px!important;overflow-x:auto;position:static!important;-webkit-overflow-scrolling:touch}
html[data-ui^="boleto"] .game .tb{flex:1 0 auto;display:flex;align-items:center;justify-content:center;padding:9px 10px!important;border-radius:9px!important;background:transparent!important;border:0!important;color:var(--mut)!important;font:700 13px/1 var(--body,system-ui)!important;white-space:nowrap;box-shadow:none!important}
html[data-ui^="boleto"] .game .tb svg{display:none}
html[data-ui^="boleto"] .game .tb.on{background:var(--bzInk)!important;color:var(--bzOnInk)!important}
html[data-ui^="boleto"] .game :is(.ovaHero,.hero){background:transparent!important;border:0!important;padding:0!important;margin:0 0 10px!important;box-shadow:none!important;border-radius:0}
html[data-ui^="boleto"] .game .hero{display:block!important}
html[data-ui^="boleto"] .game :is(.ovaHero,.hero) .cx>*{display:inline!important}
html[data-ui^="boleto"] .game :is(.ovaHero,.hero) :is(.row3,.side,.gz svg,.gz>svg){display:none!important}
html[data-ui^="boleto"] .game :is(.ovaHero,.hero) .mid,html[data-ui^="boleto"] .game .ovaHero .gz{display:block;width:auto}
html[data-ui^="boleto"] .game :is(.ovaHero,.hero) .cx{position:static;display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;transform:none;text-align:left}
html[data-ui^="boleto"] .game :is(.ovaHero,.hero) .cx small{font-size:12px;color:var(--mut)}
html[data-ui^="boleto"] .game :is(.ovaHero,.hero) .cx b{font:800 22px/1 var(--bzCond);color:var(--txt)}
html[data-ui^="boleto"] .game :is(.ovaHero,.hero) .cap{margin:0;padding:10px 12px;background:var(--bg2);border-radius:10px;font-size:14px;color:var(--txt);text-align:left}
html[data-ui^="boleto"] .game .hero .mid{margin:0}
html[data-ui^="boleto"] .game :is(.bar,.hero+.bar){display:none!important}
html[data-ui^="boleto"] .game .pick{background:var(--bzHiSoft)!important;border:2px solid var(--bzInk)!important;border-left-width:2px!important;border-radius:12px;padding:12px 14px;color:var(--txt);transform:rotate(-.5deg);box-shadow:3px 3px 0 var(--bzInk)}
html[data-ui^="boleto"] .game .pick.no{background:var(--bg2)!important;border-style:dashed!important;box-shadow:none}
html[data-ui^="boleto"] .game .pick .q,html[data-ui^="boleto"] .game .pick>b:first-child{display:block;font:800 24px/1.05 var(--bzCond);letter-spacing:.01em;color:var(--txt)}
html[data-ui^="boleto"] .game .pick .r{margin-top:6px;font-size:14px;line-height:1.45;color:var(--txt)}
html[data-ui^="boleto"] .game .cal{display:flex;align-items:center;gap:12px;padding:10px 0;margin:10px 0 0;background:transparent!important;border:0!important;border-top:1px dotted var(--line2)!important;border-radius:0}
html[data-ui^="boleto"] .game .cal .n{flex:0 0 auto;min-width:46px;text-align:center;font:800 32px/1 var(--bzCond);color:var(--txt)}
html[data-ui^="boleto"] .game .cal .t{font-size:13px;color:var(--mut)}
html[data-ui^="boleto"] .game .cal .t b{display:block;font-size:14px;color:var(--txt)}
html[data-ui^="boleto"] .game .kpi{display:flex!important;gap:0!important;margin:12px 0;border-top:2px solid var(--bzInk);border-bottom:1px dotted var(--line2)}
html[data-ui^="boleto"] .game .kpi>div{flex:1 1 0;min-width:0;background:transparent!important;border:0!important;border-left:1px dotted var(--line2)!important;border-radius:0!important;box-shadow:none!important;padding:10px 8px!important;text-align:left}
html[data-ui^="boleto"] .game .kpi>div:first-child{border-left:0!important;padding-left:0!important}
html[data-ui^="boleto"] .game .kpi b{display:block;font:800 26px/1 var(--bzCond)!important;color:var(--txt)!important;letter-spacing:0}
html[data-ui^="boleto"] .game .kpi :is(span,small){display:block;margin-top:5px;font-size:12px;line-height:1.2;color:var(--mut);text-transform:none;letter-spacing:0}
html[data-ui^="boleto"] .game table{width:100%;border-collapse:collapse;background:transparent}
html[data-ui^="boleto"] .game :is(th,td){background:transparent!important;border:0!important;border-bottom:1px dotted var(--line2)!important;padding:8px 4px!important;color:var(--txt)}
html[data-ui^="boleto"] .game th{font:700 12px/1.2 var(--body,system-ui)!important;color:var(--mut)!important;text-align:right;border-bottom:2px solid var(--bzInk)!important}
html[data-ui^="boleto"] .game th:first-child{text-align:left}
html[data-ui^="boleto"] .game td.n{font:800 17px/1 var(--bzCond);text-align:right}
html[data-ui^="boleto"] .game tr.usa td{background:var(--bzHiSoft)!important;color:var(--txt)!important;font-weight:800}
html[data-ui^="boleto"] .game .par.pv{background:var(--bzOk)!important;border-radius:10px}
html[data-ui^="boleto"] .game .par.pr{background:var(--bzNo)!important;border-radius:10px}
html[data-ui^="boleto"] .game .srv-compara [style*="f1f5fb" i]{color:var(--txt)!important}
html[data-ui^="boleto"] .game .srv-compara [style*="9db2c8" i]{color:var(--mut)!important}
html[data-ui^="boleto"] .game h3{display:flex;align-items:center;gap:8px;margin:18px 0 8px;padding:0 0 6px;font:800 15px/1.2 var(--body,system-ui);color:var(--txt);text-transform:none;letter-spacing:0;border-bottom:2px solid var(--bzInk)}
html[data-ui^="boleto"] .game h3 svg{width:18px;height:18px;flex:0 0 auto;color:var(--txt)}
html[data-ui^="boleto"] .game .medido{margin-left:auto;font:700 12px/1 var(--body,system-ui);padding:3px 7px;border-radius:99px;border:1.5px solid currentColor;background:transparent;color:var(--mut)}
html[data-ui^="boleto"] .game .medido.ok{color:var(--good)}
html[data-ui^="boleto"] .game .medido.flojo{color:#9A6B00}
html[data-ui^="boleto"] .game :is(.flag,.aviso,.nota,.leyenda,.status,.srv-compara){background:transparent!important;border:0!important;border-left:3px solid var(--line2)!important;border-radius:0!important;padding:4px 0 4px 10px!important;margin:8px 0;color:var(--mut)!important;font-size:13px;line-height:1.45}
html[data-ui^="boleto"] .game :is(.flag,.aviso,.nota,.leyenda,.srv-compara) b{color:var(--txt)}
/* nota cerrada: la regla de arriba (font-size:13px y padding!important) le ganaba al font-size:0 y el texto se encimaba sobre la etiqueta */
/* cerrada vuelve a quedar solo la barrita; abierta deja espacio a la derecha para la i y la × */
html[data-ui^="boleto"] .game .leyenda:not(.abierta):not(.err){font-size:0!important;line-height:0!important;padding:0 38px 0 10px!important;height:38px;overflow:hidden}
html[data-ui^="boleto"] .game .leyenda:not(.abierta):not(.err):before{padding-left:10px;left:0}
html[data-ui^="boleto"] .game .leyenda.abierta,html[data-ui^="boleto"] .game .leyenda.err{padding-right:34px!important}
/* tabla de salidas del abridor: 7 columnas caben en el iPhone con numeros mas chicos */
/* tres casillas de cuota en una fila (1X2): el texto de ejemplo en chico para que no se corte */
html[data-ui^="boleto"] .game .cuotasbox input::placeholder{font-size:12px;font-weight:600}
html[data-ui^="boleto"] .game table.log td.n{font-size:15px}
html[data-ui^="boleto"] .game table.log th{font-size:11px!important}
html[data-ui^="boleto"] .game .cal .t b{font-family:var(--body,system-ui)}
html[data-ui^="boleto"] .game input{background:var(--bzIn)!important;color:var(--bzTxt)!important;border:1.5px solid var(--line2)!important;border-radius:9px!important;font:700 17px/1 var(--body,system-ui)!important;font-variant-numeric:tabular-nums;padding:10px 8px}
html[data-ui^="boleto"] .game input:focus{outline:0;border-color:var(--bzInk)!important;box-shadow:0 0 0 3px var(--bzHi)}
html[data-ui^="boleto"] .game :is(.row,.cuotasbox,.fila){background:transparent!important;border:0!important;box-shadow:none!important}
html[data-ui^="boleto"] .game .row.hcrow{background:var(--bg2)!important;border-radius:12px!important;padding:10px!important}
html[data-ui^="boleto"] .game :is(.btnAncho,.row button,button.ghost,.teq){background:var(--bzInk)!important;color:var(--bzOnInk)!important;border:0!important;border-radius:10px!important;font-weight:800;box-shadow:none!important}
html[data-ui^="boleto"] .game .teq:not(.on){background:var(--bg3)!important;color:var(--txt)!important}
html[data-ui^="boleto"] .game .out{color:var(--txt)}
html[data-ui^="boleto"] .dsItem{background:var(--bg2)!important;color:var(--txt)!important;border:0!important;border-radius:12px!important}
html[data-ui^="boleto"] .dsSeg{background:transparent;border:1.5px solid var(--line2);border-radius:12px;padding:3px}
html[data-ui^="boleto"] .dsSeg button{border-radius:9px;background:transparent!important;color:var(--mut)!important;font-weight:700;border:0!important}
html[data-ui^="boleto"] .dsSeg button.on{background:var(--bzHi)!important;color:var(--bzHiTx)!important}
html[data-ui^="boleto"] .game :is(.receta,.cabp,.cmpg>div){background:var(--bg2)!important;border-radius:12px!important;border:0!important}
html[data-ui^="boleto"] .game .cabp .nm b{color:var(--txt)}
/* ---------- seccion dentro de Apariencia ---------- */
.uiSec{margin:12px 0 6px}
.uiSec .uiTit{font:700 12px system-ui,-apple-system,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--mut);margin:0 2px 8px}
.uiSec .uiRow{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.uiSec .ovaSk .pv{height:50px}
.uiSec .ovaSk .tx{padding:7px 6px 8px;text-align:center}
.uiSec .ovaSk .tx b{font-size:12.5px}
.uiSec .uiTit.col{margin-top:16px}
.uiSeg{display:flex;gap:4px;margin:4px 0 12px;padding:4px;border-radius:99px;background:var(--bg1,#0d1420);border:1px solid var(--line2,#2a3340)}
.uiSeg .uiTab{flex:1;display:flex;align-items:center;justify-content:center;text-align:center;border-radius:99px;padding:10px 6px;font:700 13px system-ui,-apple-system,sans-serif;background:transparent;color:var(--mut,#9aa);cursor:pointer;min-height:40px;-webkit-tap-highlight-color:transparent}
.uiSeg .uiTab.on{background:var(--acc,#3b82f6);color:var(--accTx,#fff)}
.uiSec .uiPanel{display:none}
.uiSec .uiPanel.on{display:block}
.uiSec .uiCat{display:flex;align-items:center;gap:8px;margin:16px 2px 8px;font:700 12.5px system-ui,-apple-system,sans-serif;color:var(--txt)}
.uiSec .uiCat:first-of-type{margin-top:4px}
.uiSec .uiCat::after{content:"";flex:1;height:1px;background:var(--line2,#2a3340)}
.uiSec .uiCat i{font-style:normal;font-weight:600;font-size:11px;color:var(--mut);letter-spacing:.04em}
.uiSec .uiCur{color:var(--hot,#FBBF24);text-transform:none;letter-spacing:0}
.uiSec .uiRow{grid-template-columns:repeat(3,minmax(0,1fr))}
.uiSec .ovaSk .pv{height:44px}
.uiSec .ovaSk .tx b{font-size:11.5px}
.uiSec .uiTile.on{border-color:var(--hot,#FBBF24)!important;box-shadow:0 0 0 3px rgba(255,255,255,.1)}
/* ---------- hoja para elegir ---------- */
#uiSheet{position:fixed;inset:0;z-index:100001;display:none;align-items:flex-end;background:rgba(0,0,0,.6);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}
#uiSheet.on{display:flex}
#uiSheet .box{width:100%;max-width:520px;margin:0 auto;background:#0f141e;color:#F1F5FB;border-top:1px solid rgba(255,255,255,.18);border-radius:22px 22px 0 0;padding:16px 14px calc(20px + env(safe-area-inset-bottom));font-family:-apple-system,system-ui,sans-serif;animation:uiRise .35s cubic-bezier(.22,.7,.3,1)}
#uiSheet h2{margin:2px 0 3px;font-size:18px;font-weight:700}
#uiSheet p{margin:0 0 12px;font-size:12px;color:#9DB2C8}
#uiSheet .tiles{display:grid;grid-template-columns:1fr;gap:10px}
#uiSheet .tile{display:flex;align-items:center;gap:12px;padding:0;text-align:left;background:#141C2B!important;color:#F2F5FA!important;border:2px solid rgba(255,255,255,.12);border-radius:16px;overflow:hidden;cursor:pointer;font-family:inherit}
#uiSheet .tile.on{border-color:#FBBF24;box-shadow:0 0 0 3px rgba(251,191,36,.16)}
#uiSheet .tile .sw{flex:0 0 96px;align-self:stretch;min-height:64px}
#uiSheet .tile .tx{padding:10px 8px}
#uiSheet .tile b{display:block;font-size:15px}
#uiSheet .tile .tx>span{display:block;font-size:12px;color:#B4C2D6!important;margin-top:2px}
@media (prefers-reduced-motion:reduce){html[data-ui] *,html[data-ui] *::before,html[data-ui] *::after{animation-duration:.01ms!important;animation-delay:0s!important;animation-iteration-count:1!important}}
`;

/* ===================================================================== v2: legibilidad + diseños Prensa y Radar */
function dis(id,rules){ var p='html[data-ui="'+id+'"][data-ui]'; return rules.map(function(r){ return r.split('&').join(p); }).join('\n'); }
var SERIF='Georgia,"Iowan Old Style","Palatino Linotype",Palatino,"Times New Roman",serif';
var MONO='ui-monospace,"SF Mono",Menlo,Consolas,monospace';
var LEGIBLE=[
 '/* legibilidad: el % del que pierde, las notas y los números "sin medir" ya no se apagan */',
 'html[data-ui^="boleto"] .bzPc{color:var(--mut)}',
 'html[data-ui^="boleto"] .bzMid{color:var(--mut)}',
 'html[data-ui^="boleto"] .game .nota{color:var(--mut)!important}',
 'html[data-ui] .kpi div.sinmed{opacity:1!important;border-bottom:2px dashed var(--mut2)}',
 'html[data-ui] .kpi div.sinmed b{color:var(--mut)}',
 '#uiSheet .box{max-height:86vh;overflow-y:auto;-webkit-overflow-scrolling:touch}'
].join('\n');

/* ---------- PRENSA: página de deportes de periódico (papel crema, tinta, serif, filetes) ---------- */
var PRENSA=dis('prensa',[
 '&{--bg:#F3EEE1;--bg1:#FBF8EF;--bg2:#ECE6D6;--bg3:#DFD7C2;--line:#D6CDB5;--line2:#8E8468;--txt:#17140E;--mut:#3F392B;--mut2:#5A523C;--acc:#17140E;--acc2:#3F392B;--accTx:#F3EEE1;--hot:#A61E16;--hotTx:#FFFFFF;--good:#0A6B3B;--bad:#A61E16;--info:#17140E;--ia:#3F392B;--r:2px;--r2:3px;--body:'+SERIF+';--cond:'+SERIF+';color-scheme:light}',
 '& body{background:var(--bg)!important;background-image:none!important;color:var(--txt)!important;font-family:'+SERIF+';padding-bottom:calc(env(safe-area-inset-bottom,0px) + 84px)!important}',
 '& :is(button,input,select,textarea){font-family:inherit}',
 '&,& body{background:var(--bg)!important;background-image:none!important}',
 '& body::before,& body::after{display:none!important}',
 '& :is(.topbar,header){background:var(--bg)!important;border-bottom:3px double var(--txt)!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}',
 '& :is(.brand,header h1){font:900 20px/1 '+SERIF+'!important;letter-spacing:.01em;text-transform:uppercase;color:var(--txt)!important;background:none!important;-webkit-text-fill-color:currentColor!important;text-shadow:none!important}',
 '& .ver{border:1px solid var(--line2);border-radius:2px;background:transparent;color:var(--mut);font:700 10px '+SERIF+';padding:1px 4px}',
 '& :is(header,.topbar) :is(button,select,.ovaHome):not(.ovaHome),& .ovaHome,& select#ligaSel{background:var(--bg1)!important;border:1.5px solid var(--txt)!important;color:var(--txt)!important;border-radius:2px!important;box-shadow:none!important}',
 '& :is(.navbar,.tabbar){left:0!important;right:0!important;bottom:0!important;width:auto!important;background:var(--bg)!important;border:0!important;border-top:3px double var(--txt)!important;border-radius:0!important;box-shadow:none!important;padding:3px 0 calc(env(safe-area-inset-bottom,0px) + 2px)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}',
 '& :is(.navbar button,.tabbar .tbar-btn){position:relative;flex:1 1 0!important;min-width:0!important;background:transparent!important;color:var(--mut)!important;border-radius:0!important;box-shadow:none!important}',
 '& :is(.navbar button span,.tabbar .lb){font:800 10.5px/1.1 '+SERIF+'!important;letter-spacing:.08em;text-transform:uppercase}',
 '& :is(.navbar button.on,.tabbar .tbar-btn.on){color:var(--txt)!important;box-shadow:inset 0 3px 0 var(--hot)!important;background:var(--bg2)!important}',
 '& .diaHead{font:800 12px '+SERIF+';letter-spacing:.16em;text-transform:uppercase;color:var(--txt);border-bottom:1px solid var(--txt);padding-bottom:5px}',
 '& .diaBtn{border-radius:2px;background:transparent;border:1.5px solid var(--txt);color:var(--txt);font-weight:800}',
 '& .diaBtn.on{background:var(--txt);color:var(--bg)}',
 '& .estado{color:var(--mut)}',
 '& .estado.bad{color:var(--bad)}',
 '& .game{background:var(--bg1)!important;border:1px solid var(--line2)!important;border-top:4px double var(--txt)!important;border-radius:2px!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;margin:14px 0;position:relative;animation-name:none!important;opacity:1}',
 '& .game::before,& .game::after{display:none!important}',
 '& .game .head{background:transparent!important;color:var(--txt)!important;padding:12px 14px!important}',
 '& .game .eq span,& .game .match{font:800 17px/1.2 '+SERIF+';color:var(--txt)}',
 '& .game .match small{font:600 12.5px/1.3 '+SERIF+';color:var(--mut)}',
 '& .game :is(.hora,.clock){font:800 12px '+SERIF+';background:transparent!important;border:1px solid var(--txt)!important;color:var(--txt)!important;border-radius:2px;padding:3px 7px}',
 '& .game .clock.vivo{background:var(--hot)!important;border-color:var(--hot)!important;color:#fff!important}',
 '& .game .chev{color:var(--txt)}',
 '& .game .body{background:transparent!important;color:var(--txt)!important;border-top:1px solid var(--line2)!important;border-radius:0!important}',
 '& .game .tabs{background:transparent!important;border:0!important;border-bottom:2px solid var(--txt)!important;border-radius:0!important;padding:0!important;gap:0!important}',
 '& .game .tb{background:transparent!important;border:0!important;border-bottom:4px solid transparent!important;border-radius:0!important;margin-bottom:-2px;color:var(--mut)!important;font:800 12.5px '+SERIF+'!important;letter-spacing:.07em;text-transform:uppercase;padding:10px 9px!important;box-shadow:none!important}',
 '& .game .tb.on{color:var(--txt)!important;border-bottom-color:var(--hot)!important}',
 '& :is(.ovaHero,.hero){background:transparent!important;background-image:none!important;border:1px solid var(--line2)!important;border-radius:2px!important;box-shadow:none!important}',
 '& :is(.ovaHero,.hero) .pc{font-family:'+SERIF+';font-weight:900;color:var(--txt)}',
 '& .pick{background:var(--bg2)!important;border:1px solid var(--txt)!important;border-left:6px solid var(--good)!important;border-radius:2px!important;color:var(--txt)!important;box-shadow:none!important;transform:none}',
 '& .pick b{color:var(--txt)!important;font:900 20px/1.15 '+SERIF+'}',
 '& .pick.no{border-left-color:var(--line2)!important}',
 '& .pick.no b{color:var(--mut)!important}',
 '& .kpi div{background:var(--bg1)!important;border:1px solid var(--line2)!important;border-radius:2px!important;box-shadow:none}',
 '& .kpi b{font:900 22px '+SERIF+';color:var(--txt)}',
 '& .kpi :is(small,span){color:var(--mut)!important;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.06em}',
 '& .kpi div.sinmed{border-style:dashed!important}',
 '& :is(.fila,.fila-rank,.pk,.vacio,.ajustes,.dsCard,.dsAv,.cuotasbox,.observ,.calc,.linea,.estadio,.h2h,.cal,.row){background:var(--bg1)!important;border:1px solid var(--line2)!important;border-radius:2px!important;box-shadow:none!important;color:var(--txt)}',
 '& :is(.fila,.fila-rank) .pct{font:900 20px '+SERIF+';color:var(--txt)!important}',
 '& h3{font:800 12px '+SERIF+';text-transform:uppercase;letter-spacing:.16em;color:var(--txt);border-bottom:1px solid var(--txt);padding-bottom:5px}',
 '& :is(.nota,.observ,.egol,.noticia){color:var(--mut)!important}',
 '& :is(.nota,.observ,.egol) b{color:var(--txt)}',
 '& .aviso{background:var(--bg2)!important;border:1px solid var(--line2)!important;color:var(--txt)!important;border-radius:2px}',
 '& .bar{border-radius:2px!important;border:1px solid var(--txt)}',
 '& :is(input,select,textarea){background:#FFFFFF!important;color:var(--txt)!important;border:1.5px solid var(--txt)!important;border-radius:2px!important}',
 '& :is(.btnAncho,button.ghost,#cargar):not(.sec){background:var(--txt)!important;color:var(--bg)!important;border:1.5px solid var(--txt)!important;border-radius:2px!important;font-weight:800;box-shadow:none!important}',
 '& .btnAncho.sec{background:transparent!important;color:var(--txt)!important;border:1.5px solid var(--txt)!important;border-radius:2px!important}',
 '& .btnChico{background:var(--bg1)!important;color:var(--txt)!important;border:1.5px solid var(--txt)!important;border-radius:2px!important;box-shadow:none!important}'
]);

/* ---------- RADAR: negro puro (OLED), cian y lima, marcos con esquinas, números en mono ---------- */
var ESQ='linear-gradient(var(--acc),var(--acc))';
var RADAR=dis('radar',[
 '&{--bg:#000000;--bg1:#07090D;--bg2:#0E1218;--bg3:#18202B;--line:#1D2530;--line2:#334155;--txt:#FFFFFF;--mut:#C7D0DD;--mut2:#9AA6B8;--acc:#22E4FF;--acc2:#7BEFFF;--accTx:#001318;--hot:#C8FF3D;--hotTx:#0B1400;--good:#36F5A0;--bad:#FF7A7A;--info:#7BEFFF;--ia:#C7D0DD;--r:6px;--r2:6px;--body:system-ui,-apple-system,sans-serif;--cond:system-ui,-apple-system,sans-serif;color-scheme:dark}',
 '&,& body{background:#000!important;background-image:none!important}',
 '& body::before,& body::after{display:none!important}',
 '& body{color:var(--txt)!important;padding-bottom:calc(env(safe-area-inset-bottom,0px) + 100px)!important}',
 '& :is(.topbar,header){background:#000!important;border-bottom:1px solid var(--acc)!important;box-shadow:0 10px 26px -14px rgba(34,228,255,.65)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}',
 '& :is(.brand,header h1){font:800 18px/1 '+MONO+'!important;letter-spacing:.1em;text-transform:uppercase;color:var(--acc)!important;background:none!important;-webkit-text-fill-color:currentColor!important;text-shadow:0 0 14px rgba(34,228,255,.65)!important}',
 '& .ver{border:1px solid var(--acc);border-radius:3px;background:transparent;color:var(--acc2);font:700 10px '+MONO+';letter-spacing:0;padding:2px 4px}',
 '& :is(header,.topbar) :is(button,select):not(.ovaHome),& .ovaHome,& select#ligaSel{background:#000!important;border:1px solid var(--line2)!important;color:var(--txt)!important;border-radius:8px!important;box-shadow:none!important}',
 '& :is(.navbar,.tabbar){left:12px!important;right:12px!important;bottom:calc(env(safe-area-inset-bottom,0px) + 10px)!important;width:auto!important;display:flex!important;gap:2px!important;padding:5px!important;border-radius:999px!important;background:#05070A!important;border:1px solid var(--line2)!important;box-shadow:0 0 0 1px rgba(34,228,255,.18),0 18px 30px -12px #000!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}',
 '& :is(.navbar button,.tabbar .tbar-btn){flex:1 1 0!important;min-width:0!important;border-radius:999px!important;background:transparent!important;color:var(--mut)!important;box-shadow:none!important;padding:7px 1px 6px!important}',
 '& :is(.navbar button span,.tabbar .lb){font:700 9px/1.1 '+MONO+'!important;letter-spacing:.02em;text-transform:uppercase;white-space:nowrap}',
 '& :is(.navbar button.on,.tabbar .tbar-btn.on){color:var(--acc)!important;background:rgba(34,228,255,.1)!important;box-shadow:inset 0 0 0 1px var(--acc),0 0 16px -4px var(--acc)!important}',
 '& .diaHead{font:700 12px '+MONO+';letter-spacing:.18em;text-transform:uppercase;color:var(--acc2);border-bottom:1px solid var(--line2)}',
 '& .diaBtn{border-radius:999px;background:transparent;border:1px solid var(--line2);color:var(--mut);font:700 12px '+MONO+'}',
 '& .diaBtn.on{background:var(--acc);border-color:var(--acc);color:var(--accTx)}',
 '& .estado{color:var(--mut)}',
 '& .estado.bad{color:var(--bad)}',
 '& .game{background:var(--bg1)!important;border:1px solid var(--line2)!important;border-radius:4px!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;margin:14px 0;position:relative;animation-name:none!important;opacity:1}',
 '& .game::before{content:"";display:block!important;position:absolute;inset:-1px;pointer-events:none;border-radius:4px;background:'+ESQ+' 0 0/16px 2px no-repeat,'+ESQ+' 0 0/2px 16px no-repeat,'+ESQ+' 100% 0/16px 2px no-repeat,'+ESQ+' 100% 0/2px 16px no-repeat,'+ESQ+' 0 100%/16px 2px no-repeat,'+ESQ+' 0 100%/2px 16px no-repeat,'+ESQ+' 100% 100%/16px 2px no-repeat,'+ESQ+' 100% 100%/2px 16px no-repeat;z-index:2}',
 '& .game::after{display:none!important}',
 '& .game.open{border-color:var(--acc)!important;box-shadow:0 0 28px -10px rgba(34,228,255,.6)!important}',
 '& .game .head{background:transparent!important;color:var(--txt)!important;padding:13px 14px!important}',
 '& .game .eq span,& .game .match{font:700 17px/1.2 var(--body);color:var(--txt)}',
 '& .game .match small{font:500 12px/1.3 '+MONO+';color:var(--mut)}',
 '& .game :is(.hora,.clock){font:700 12px '+MONO+';background:transparent!important;border:1px solid var(--acc)!important;color:var(--acc)!important;border-radius:3px;padding:3px 7px}',
 '& .game .clock.vivo{background:var(--bad)!important;border-color:var(--bad)!important;color:#000!important}',
 '& .game .chev{color:var(--acc)}',
 '& .game .body{background:transparent!important;color:var(--txt)!important;border-top:1px solid var(--line2)!important;border-radius:0!important}',
 '& .game .tabs{background:transparent!important;border:0!important;border-radius:0!important;padding:0!important;gap:6px!important}',
 '& .game .tb{background:transparent!important;border:1px solid var(--line2)!important;border-radius:999px!important;color:var(--mut)!important;font:700 12px '+MONO+'!important;letter-spacing:.06em;text-transform:uppercase;padding:8px 11px!important;box-shadow:none!important}',
 '& .game .tb.on{border-color:var(--acc)!important;color:var(--acc)!important;background:rgba(34,228,255,.08)!important;box-shadow:0 0 14px -4px var(--acc)!important}',
 '& :is(.ovaHero,.hero){background:transparent!important;background-image:none!important;border:1px solid var(--line2)!important;border-radius:6px!important;box-shadow:none!important}',
 '& :is(.ovaHero,.hero) .pc{font-family:'+MONO+';font-weight:800;color:var(--txt);text-shadow:0 0 14px rgba(34,228,255,.45)}',
 '& .pick{background:rgba(200,255,61,.07)!important;border:1px solid var(--hot)!important;border-left:4px solid var(--hot)!important;border-radius:4px!important;color:var(--txt)!important;box-shadow:none!important;transform:none}',
 '& .pick b{color:var(--hot)!important;font:800 19px/1.15 var(--body);text-shadow:0 0 12px rgba(200,255,61,.35)}',
 '& .pick.no{background:var(--bg2)!important;border-color:var(--line2)!important}',
 '& .pick.no b{color:var(--mut)!important;text-shadow:none}',
 '& .kpi div{background:var(--bg2)!important;border:1px solid var(--line2)!important;border-radius:6px!important;box-shadow:none}',
 '& .kpi b{font:800 22px '+MONO+';color:var(--txt);text-shadow:0 0 12px rgba(34,228,255,.45)}',
 '& .kpi :is(small,span){color:var(--mut)!important;font:700 11px '+MONO+';text-transform:uppercase;letter-spacing:.05em}',
 '& .kpi div.sinmed{border-style:dashed!important}',
 '& :is(.fila,.fila-rank,.pk,.vacio,.ajustes,.dsCard,.dsAv,.cuotasbox,.observ,.calc,.linea,.estadio,.h2h,.cal,.row){background:var(--bg1)!important;border:1px solid var(--line2)!important;border-radius:6px!important;box-shadow:none!important;color:var(--txt)}',
 '& :is(.fila,.fila-rank) .pct{font:800 19px '+MONO+';color:var(--acc)!important}',
 '& h3{font:700 12px '+MONO+';text-transform:uppercase;letter-spacing:.08em;color:var(--acc2);border-bottom:1px solid var(--line2);padding-bottom:6px}',
 '& h3::before{content:"";display:inline-block;width:6px;height:6px;margin-right:8px;background:var(--hot);box-shadow:0 0 8px var(--hot);vertical-align:1px}',
 '& :is(.nota,.observ,.egol,.noticia){color:var(--mut)!important}',
 '& :is(.nota,.observ,.egol) b{color:var(--txt)}',
 '& .aviso{background:var(--bg2)!important;border:1px solid var(--line2)!important;color:var(--txt)!important;border-radius:6px}',
 '& .bar{border-radius:6px!important}',
 '& :is(input,select,textarea){background:#000!important;color:var(--txt)!important;border:1px solid var(--line2)!important;border-radius:6px!important}',
 '& :is(input,select,textarea):focus{outline:0;border-color:var(--acc)!important;box-shadow:0 0 0 3px rgba(34,228,255,.25)}',
 '& :is(.btnAncho,button.ghost,#cargar):not(.sec){background:var(--acc)!important;color:var(--accTx)!important;border:0!important;border-radius:8px!important;font-weight:800;text-transform:uppercase;letter-spacing:.05em;box-shadow:none!important}',
 '& .btnAncho.sec{background:transparent!important;color:var(--acc)!important;border:1px solid var(--acc)!important;border-radius:8px!important}',
 '& .btnChico{background:#000!important;color:var(--txt)!important;border:1px solid var(--line2)!important;border-radius:8px!important;box-shadow:none!important}'
]);
CSS+='\n'+LEGIBLE+'\n/* ---- diseño Prensa ---- */\n'+PRENSA+'\n/* ---- diseño Radar ---- */\n'+RADAR+'\n';

/* ===================================================================== iconos nuevos */
var IC={
 ball:'<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6c3.4 3 3.4 9.8 0 12.8M18.4 5.6c-3.4 3-3.4 9.8 0 12.8"/>',
 soccer:'<circle cx="12" cy="12" r="9"/><path d="M12 7.6l3.3 2.4-1.3 3.9h-4L8.7 10z"/><path d="M12 7.6V3.1M15.3 10l4.5-1.5M14 13.9l2.8 3.8M10 13.9l-2.8 3.8M8.7 10L4.2 8.5"/>',
 basket:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.6 5.6c3.4 3 3.4 9.8 0 12.8M18.4 5.6c-3.4 3-3.4 9.8 0 12.8"/>',
 puck:'<ellipse cx="12" cy="9" rx="8" ry="3.4"/><path d="M4 9v5c0 1.9 3.6 3.4 8 3.4s8-1.5 8-3.4V9"/><path d="M4 12c0 1.9 3.6 3.4 8 3.4s8-1.5 8-3.4" opacity=".5"/>',
 football:'<path d="M3.5 20.5C2.5 12 8 5.5 20.5 3.5 21.5 12 16 18.5 3.5 20.5z"/><path d="M9 15l6-6M10.5 10.5l3 3M8 13l3 3M12.5 8l3 3"/>',
 trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5v1.5A3 3 0 0 0 8 10.5M16 6h3v1.5a3 3 0 0 1-3 3M12 13v4M8.5 20h7"/>',
 layers:'<path d="M12 3 3 8l9 5 9-5z"/><path d="M3 12.5l9 5 9-5"/><path d="M3 17l9 5 9-5" opacity=".5"/>',
 mark:'<path d="M6 4h12v17l-6-4-6 4z"/><path d="M9.5 9h5"/>',
 sliders:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
 bars:'<path d="M5 20V11M12 20V4M19 20v-6"/>',
 chart:'<path d="M3 17l5-5 4 3 8-9"/><path d="M15 6h5v5"/>'
};
function claveIcono(txt){
  var t=String(txt||'').toLowerCase().replace(/[^a-záéíóúñ ]/g,'').trim();
  if(t==='juegos'){ var ap=(html && html.getAttribute && html.getAttribute('data-app'))||''; return ({fut:'soccer',nba:'basket',nhl:'puck',nfl:'football'})[ap]||'ball'; } if(t==='al gane') return 'trophy';
  if(t==='mis picks'||t==='registro') return 'mark'; if(t==='ajustes') return 'sliders'; if(t==='ratings') return 'bars'; if(t==='backtest') return 'chart';
  return null;
}
function iconos(){
  var ui=html.getAttribute('data-ui');
  [].forEach.call(doc.querySelectorAll('.navbar button, .tabbar .tbar-btn'),function(b){
    var lab=b.querySelector('.lb')||b.querySelector('span:not(.ic)'), txt=lab?lab.textContent:'', k=claveIcono(txt);
    if(k) b.setAttribute('data-nk',({trophy:'gane',mark:'picks',sliders:'ajustes'})[k]||(k==='bars'||k==='chart'?'otro':'juegos')); var host=b.querySelector('svg')||b.querySelector('.ic'); if(!host||!k) return;
    if(!ui){   /* clásico: devolver el original */
      var o=b.getAttribute('data-ui-orig'); if(o!==null&&b.querySelector('svg.ic2')){ var s=b.querySelector('svg.ic2'); var tmp=doc.createElement('div'); tmp.innerHTML=o; var nuevo=tmp.firstChild; if(nuevo&&s.parentNode) s.parentNode.replaceChild(nuevo,s); b.removeAttribute('data-ui-orig'); }
      return;
    }
    if(host.classList&&host.classList.contains('ic2')){ host.innerHTML=IC[k]; return; }
    if(b.getAttribute('data-ui-orig')===null) b.setAttribute('data-ui-orig',host.outerHTML);
    var svg=doc.createElementNS('http://www.w3.org/2000/svg','svg'); svg.setAttribute('viewBox','0 0 24 24'); svg.setAttribute('class','ic2'); svg.innerHTML=IC[k];
    host.parentNode.replaceChild(svg,host);
  });
}
/* colores de equipo de la MLB (para la franja de cada tarjeta) */
var COL={108:'#BA0021',109:'#A71930',110:'#DF4601',111:'#BD3039',112:'#0E3386',113:'#C6011F',114:'#E31937',115:'#33006F',116:'#FA4616',117:'#EB6E1F',118:'#004687',119:'#005A9C',120:'#AB0003',121:'#FF5910',133:'#00A38B',134:'#FDB827',135:'#FFC425',136:'#005C5C',137:'#FD5A1E',138:'#C41E3A',139:'#8FBCE6',140:'#C0111F',141:'#134A8E',142:'#D31145',143:'#E81828',144:'#CE1141',145:'#C4CED4',146:'#00A3E0',147:'#0C2340',158:'#FFC52F'};
function colorear(){
  [].forEach.call(doc.querySelectorAll('#slate .game'),function(g){
    if(g.__col||!g._eq) return; g.__col=1;
    var a=COL[g._eq.a&&g._eq.a.id], h=COL[g._eq.h&&g._eq.h.id];
    if(a) g.style.setProperty('--ta',a); if(h) g.style.setProperty('--th',h);
  });
}

/* ===================================================================== selector */
var ST={id:'clasico'};
function leer(){ try{ if(!root.localStorage.getItem('ova_ui_noche1')){ root.localStorage.setItem('ova_ui_noche1','1'); root.localStorage.setItem('ova_ui_r6','1'); root.localStorage.setItem(KEY,'noche'); root.localStorage.setItem('ova_skin','oro'); }
 if(!root.localStorage.getItem('ova_ui_color1')){ root.localStorage.setItem('ova_ui_color1','1'); if(root.localStorage.getItem(KEY)==='noche') root.localStorage.setItem(KEY,'color'); }
 if(!root.localStorage.getItem('ova_ui_r6')){ root.localStorage.setItem('ova_ui_r6','1'); root.localStorage.setItem(KEY,'clasico'); }
 /* 28-dic-2026: Noche color es la predeterminada de OVA. Se le pone UNA vez a todos los teléfonos, también a quien tenía otra; después manda lo que cada uno escoja */
 if(!root.localStorage.getItem('ova_ui_def1')){ root.localStorage.setItem('ova_ui_def1','1'); root.localStorage.setItem(KEY,'color'); root.localStorage.setItem('ova_skin','oro'); if(html&&html.getAttribute&&html.getAttribute('data-skin')) html.setAttribute('data-skin','oro'); }
 var v=root.localStorage.getItem(KEY); if(VIS.indexOf(v)>=0) return v; if(v&&BY[v]){ root.localStorage.setItem(KEY,'paneles'); return 'paneles'; } return 'color'; }catch(e){ return 'color'; } }
function inyectar(){
  if(doc.getElementById('uiInteriorCss')) return;
  var s=doc.createElement('style'); s.id='uiInteriorCss'; s.textContent=CSS; (doc.head||html).appendChild(s);
}
function aplicar(id,opts){
  opts=opts||{}; if(!BY[id]) id='color'; ST.id=id; inyectar();
  if(opts.guardar!==false){ try{ root.localStorage.setItem(KEY,id); }catch(e){} }
  if(id==='clasico') html.removeAttribute('data-ui'); else html.setAttribute('data-ui',id==='color'?'noche':id);
  if(id==='color') html.setAttribute('data-col','1'); else html.removeAttribute('data-col');
  if((id==='noche'||id==='color')&&!doc.getElementById('uiArchivo')){ try{ var lk=doc.createElement('link'); lk.id='uiArchivo'; lk.rel='stylesheet'; lk.href='https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100,300..800&display=swap'; (doc.head||html).appendChild(lk); }catch(e){} }
  if(!opts.inicial){ iconos(); colorear(); marcar(); ponerTema(id); }
  /* cambiar de diseño cambia si la cabecera del juego es pegajosa: se vuelve a medir para que las pestañas no queden flotando */
  try{ root.requestAnimationFrame(function(){ if(typeof root.medirHead==='function') [].forEach.call(doc.querySelectorAll('.game.open'),root.medirHead); }); }catch(e){}
  return id;
}
var CATS=[
 {t:'Tus diseños',ids:VIS}
];
/* Oro negro y Cristal traen su tema de color: se toca el botón del tema de la app (cada app lo pinta a su manera) */
function ponerTema(id){
  var t=TEMA[id]; if(!t) return;
  var b=doc.querySelector('.ovaSk[data-sk="'+t+'"]');
  if(b&&b.click) b.click(); else { try{ root.localStorage.setItem('ova_skin',t); }catch(e){} }
}
var TKEY='ova_ui_tab';
function pestana(){ return 'd'; }   /* el tema de color ya va con el diseño: solo queda la pestaña de diseños */
function ponerPestana(s,t){
  [].forEach.call(s.querySelectorAll('.uiSeg .uiTab'),function(b){ var on=b.getAttribute('data-tab')===t; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false'); });
  [].forEach.call(s.querySelectorAll('.uiPanel'),function(p){ p.classList.toggle('on',p.getAttribute('data-tab')===t); });
}
function marcar(){
  [].forEach.call(doc.querySelectorAll('.uiSec .uiTile'),function(b){ var on=b.getAttribute('data-ui-id')===ST.id; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on?'true':'false'); });
  [].forEach.call(doc.querySelectorAll('.uiSec .uiCur'),function(e){ e.textContent=(BY[ST.id]||UIS[0]).n; });
}
function tile(u){ return '<button type="button" class="ovaSk uiTile" data-ui-id="'+u.id+'" aria-pressed="false"><span class="pv" style="background:'+u.sw+'"></span><span class="tx"><b>'+u.n+'</b></span></button>'; }
function seccion(){
  var s=doc.createElement('div'); s.className='uiSec'; var usados={}, t='';
  CATS.forEach(function(c,i){
    var fila='';
    c.ids.forEach(function(id){ if(BY[id]){ usados[id]=1; fila+=tile(BY[id]); } });

    if(fila) t+='<div class="uiCat">'+c.t+'</div><div class="uiRow">'+fila+'</div>';
  });
  s.innerHTML='<div class="uiSeg" role="tablist"><div class="uiTab" role="tab" tabindex="0" data-tab="d">🧩 Diseño de adentro</div><div class="uiTab" role="tab" tabindex="0" data-tab="t">🎨 Tema de color</div></div>'+
    '<div class="uiPanel" data-tab="d"><div class="uiTit">Diseño de adentro · <span class="uiCur"></span></div>'+t+'</div>'+
    '<div class="uiPanel" data-tab="t"><div class="uiTit">Tema de color</div><div class="uiSkinHost"></div></div>';
  s.addEventListener('click',function(ev){
    var el=ev.target;
    while(el&&el!==s){
      if(el.classList&&el.classList.contains('uiTab')){ var tb=el.getAttribute('data-tab'); try{ root.localStorage.setItem(TKEY,tb); }catch(e){} ponerPestana(s,tb); return; }
      if(el.getAttribute&&el.getAttribute('data-ui-id')){ aplicar(el.getAttribute('data-ui-id'),{}); marcar(); return; }
      el=el.parentNode;
    }
  });
  s.addEventListener('keydown',function(ev){ if((ev.key==='Enter'||ev.key===' ')&&ev.target.classList&&ev.target.classList.contains('uiTab')){ ev.preventDefault(); ev.target.click(); } });
  ponerPestana(s,pestana());
  return s;
}
function montar(){
  /* MLB: Ajustes → Apariencia.  Fútbol y NBA: la hoja del botón 🎨.  Dos pestañas: Diseño de adentro (por categorías) y Tema de color. */
  var hosts=[].slice.call(doc.querySelectorAll('#pane-ajustes .ovaApar, .ovaSheet .card'));
  hosts.forEach(function(h){
    if(!h.__uiDone){ h.__uiDone=1; var p=h.querySelector('p'); h.insertBefore(seccion(),p?p.nextSibling:h.firstChild); }
    var sec=h.querySelector('.uiSec'), sk=h.querySelector('.ovaSkins'), dest=sec&&sec.querySelector('.uiSkinHost');
    if(sk&&dest&&sk.parentNode!==dest) dest.appendChild(sk);       /* los temas de color (los pinta cada app) van en su pestaña */
  });
  marcar();
}
function abrirHoja(){
  var h=doc.getElementById('uiSheet');
  if(!h){
    h=doc.createElement('div'); h.id='uiSheet'; var t='';
    UIS.filter(function(u){ return VIS.indexOf(u.id)>=0; }).forEach(function(u){ t+='<button type="button" class="tile" data-id="'+u.id+'"><span class="sw" style="background:'+u.sw+'"></span><span class="tx"><b>'+u.n+'</b><span>'+u.d+'</span></span></button>'; });
    h.innerHTML='<div class="box"><h2>Diseño de adentro</h2><p>Cambia la forma de las pantallas. Va aparte del tema de color.</p><div class="tiles">'+t+'</div></div>';
    h.addEventListener('click',function(ev){
      var el=ev.target,tile=null;
      while(el&&el!==h){ if(el.getAttribute&&el.getAttribute('data-id')){ tile=el; break; } el=el.parentNode; }
      if(tile){ aplicar(tile.getAttribute('data-id'),{}); h.classList.remove('on'); return; }
      if(ev.target===h) h.classList.remove('on');
    });
    doc.body.appendChild(h);
  }
  [].forEach.call(h.querySelectorAll('.tile'),function(b){ b.classList.toggle('on',b.getAttribute('data-id')===ST.id); });
  h.classList.add('on');
}
function pulsacion(el){
  if(!el||el.__ui) return; el.__ui=1;
  var t=null,x0=0,y0=0;
  function ini(e){ x0=e.clientX; y0=e.clientY; if(t) root.clearTimeout(t); t=root.setTimeout(function(){ t=null; abrirHoja(); },650); }
  function can(){ if(t){ root.clearTimeout(t); t=null; } }
  function mov(e){ if(t&&(Math.abs(e.clientX-x0)>12||Math.abs(e.clientY-y0)>12)) can(); }
  el.addEventListener('pointerdown',ini); el.addEventListener('pointermove',mov); el.addEventListener('pointerup',can); el.addEventListener('pointercancel',can); el.addEventListener('pointerleave',can);
  el.addEventListener('contextmenu',function(e){ if(e.preventDefault) e.preventDefault(); });
}
function params(){ try{ var m=String(root.location.search||'').match(/[?&]ui=([^&]+)/); return m&&BY[decodeURIComponent(m[1])]?decodeURIComponent(m[1]):null; }catch(e){ return null; } }

/* fútbol y NBA no definen --barra (alto del encabezado fijo): sin él las pestañas pegajosas del tema Cristal quedaban encima del título */
function barra(){
  try{
    if(root.getComputedStyle(html).getPropertyValue('--barra').trim()&&!html.__barraMia) return;
    var h=doc.querySelector('.topbar, header'); if(!h) return;
    var alto=h.offsetHeight; if(alto>0){ html.style.setProperty('--barra',alto+'px'); html.__barraMia=1; }
  }catch(e){}
}
/* Cristal: borde difuminado y centrado de las pestañas del juego (12-nov-2026) */
function finTabs(t){
  try{
    if(!t) return;
    var i=t.scrollLeft>4, d=t.scrollLeft+t.clientWidth<t.scrollWidth-4, v=(i?'i':'')+(d?'d':'');
    if(t.getAttribute('data-fin')!==v) t.setAttribute('data-fin',v);
  }catch(e){}
}
function finTodas(){ try{ [].forEach.call(doc.querySelectorAll('.game.open .tabs'),finTabs); }catch(e){} }
function pestanasCristal(){
  try{
    doc.addEventListener('scroll',function(e){ var t=e.target; if(t&&t.classList&&t.classList.contains('tabs')) finTabs(t); },true);
    doc.addEventListener('click',function(e){
      if(ST.id!=='cristal') return;
      var b=e.target&&e.target.closest?e.target.closest('.tabs .tb'):null;
      if(b){ var t=b.parentNode; try{ var r=b.getBoundingClientRect(), R=t.getBoundingClientRect(); t.scrollTo({left:t.scrollLeft+(r.left-R.left)-(R.width-r.width)/2,behavior:'smooth'}); }catch(x){} }
      root.setTimeout(finTodas,80); root.setTimeout(finTodas,500);
    },true);
  }catch(e){}
}
function arrancar(){
  var url=params(), id=url||leer();
  aplicar(id,{inicial:true,guardar:!!url});     /* en <head>: marca el diseño antes de pintar (sin parpadeo) */
  function listo(){
    try{
      [].forEach.call(doc.querySelectorAll('.topbar .brand, header h1'),pulsacion);
      iconos(); colorear(); montar(); barra();
      [250,800,1800,3500,6000].forEach(function(ms){ root.setTimeout(function(){ iconos(); colorear(); montar(); barra(); },ms); });
      root.addEventListener('resize',barra);
      pestanasCristal(); finTodas();
      var slate=doc.getElementById('slate');
      if(slate&&root.MutationObserver) new root.MutationObserver(function(){ colorear(); }).observe(slate,{childList:true});
      var nav=doc.querySelector('.navbar, .tabbar');
      if(nav&&root.MutationObserver) new root.MutationObserver(function(){ iconos(); }).observe(nav,{childList:true});
    }catch(e){ try{ if(root.console) root.console.error('interior',e); }catch(x){} }
  }
  if(doc.readyState==='loading') doc.addEventListener('DOMContentLoaded',listo); else listo();
}

var API={VIS:VIS,UIS:UIS,css:CSS,aplicar:aplicar,leer:leer,abrirHoja:abrirHoja,actual:function(){ return ST.id; },_icons:IC,_clave:claveIcono,_seccion:seccion};
root.OVAInterior=API;
if(typeof module!=='undefined'&&module.exports){ module.exports=API; }
else if(doc&&html){ try{ arrancar(); }catch(e){} }
})(typeof window!=='undefined'?window:globalThis);
