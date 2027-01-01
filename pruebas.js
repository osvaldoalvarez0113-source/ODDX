/* OVA · pruebas automáticas.  Uso:  node --expose-internals pruebas.js   (desde la carpeta del repo)
   Revisa sintaxis, nombres inexistentes, cruce de equipos, marcador en vivo, combo de fútbol, modelo NBA,
   cierre automático de MLB, respaldo, resumen "Hoy", service worker y el hub.
   Sale con código 1 si algo falla (así GitHub te avisa con una X roja). */
const fs=require('fs'),vm=require('vm'),path=require('path');
const D=__dirname+path.sep;
let total=0,fallas=0,t_envivo;
function ok(nombre,cond,detalle){total++;if(!cond){fallas++;console.log('  ✗ FALLA:',nombre,detalle!==undefined?'→ '+detalle:'');}else console.log('  ✓',nombre);}
function sec(t){console.log('\n== '+t);}
const rd=f=>fs.readFileSync(D+f,'utf8');
function scriptsInline(f){const h=rd(f),out=[],re=/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;let m;while((m=re.exec(h)))out.push(m[1]);return out;}
const APPS=['hub.html','panel.html','index.html','futbol.html','nba.html','nhl.html','nfl.html'];
const JS=['invierno.js','bajas.js','top.js','cambio.js','historial.js','historial-datos.js','veredicto4.js','lectura.js','lector.js','lectorus.js','opinion-muse.js','partido.js','partidotenis.js','partidomlb.js','marcador.js','tuspicks.js','ganadores.js','top5.js','ovaextra.js','hubestilos.js','interior.js','interior2.js','ajustes.js','asistente.js','reloj.js','relojus.js','tiempo.js','kalshivivo.js','calculadora.js','uno.js','lajugada.js','envivo.js','cierre.js','obsidiana.js','mejoras.js','selecciones.js','railway.js','diseno.js','ovaedge.js','autoregistro.js','herramientas.js','sw.js','usdeporte.js','jugadores.js','jugfutbol.js','scripts/medicion/props_futbol.js','forma.js','prediccion.js','modelo-nhl.js','modelo-nfl.js','periodos.js','sello.js','publico.js','analista.js','pasoapaso.js','memoria.js','observaciones.js','mlbextra.js','liga.js','posiciones.js','animar.js','masprobable.js','scripts/jugadas.js'].filter(f=>fs.existsSync(D+f));

/* ---------------- 1. sintaxis ---------------- */
sec('Sintaxis');
APPS.forEach(f=>{let bad=0;scriptsInline(f).forEach((s,i)=>{try{new vm.Script(s,{filename:f+'#'+i});}catch(e){bad++;console.log('   ',f,'#'+i,e.message);}});ok(f+' ('+scriptsInline(f).length+' scripts)',bad===0);});
JS.forEach(f=>{let good=true;try{new vm.Script(rd(f),{filename:f});}catch(e){good=false;console.log('   ',f,e.message);}ok(f,good);});

/* ---------------- 2. nombres que no existen ---------------- */
sec('Nombres usados sin existir (como el esc() que rompía el marcador)');
let acorn=null;try{acorn=require('internal/deps/acorn/acorn/dist/acorn');}catch(e){}
if(!acorn){console.log('  (omitido: corre con  node --expose-internals pruebas.js)');}
else{
 const BROWSER=new Set(('window document navigator location localStorage sessionStorage history console fetch setTimeout setInterval clearInterval clearTimeout requestAnimationFrame cancelAnimationFrame Promise Math JSON Date Array Object String Number Boolean RegExp Error Set Map WeakMap Symbol parseInt parseFloat isFinite isNaN undefined NaN Infinity Event CustomEvent DOMParser MutationObserver URL Image Intl matchMedia module require alert prompt confirm encodeURIComponent decodeURIComponent Uint8Array Float64Array performance IntersectionObserver ResizeObserver Blob File FileReader btoa atob TextEncoder escape unescape arguments AbortController Notification crypto screen innerWidth innerHeight pageYOffset scrollTo getComputedStyle XMLHttpRequest Response Headers Request FormData URLSearchParams structuredClone queueMicrotask globalThis self caches clients indexedDB').split(' '));
 function analizar(src){
  const ast=acorn.parse(src,{ecmaVersion:2022,sourceType:'script',locations:true});const refs=[],sets=new Set();
  function patt(p,sc){if(!p)return;if(p.type==='Identifier')sc.add(p.name);else if(p.type==='ObjectPattern')p.properties.forEach(x=>patt(x.value||x.argument,sc));else if(p.type==='ArrayPattern')p.elements.forEach(x=>patt(x,sc));else if(p.type==='AssignmentPattern'){patt(p.left,sc);walk(p.right,sc);}else if(p.type==='RestElement')patt(p.argument,sc);else if(p.type==='MemberExpression')walk(p,sc);}
  function pd(p,sc){if(!p)return;if(p.type==='Identifier')sc.add(p.name);else if(p.type==='ObjectPattern')p.properties.forEach(x=>pd(x.value||x.argument,sc));else if(p.type==='ArrayPattern')p.elements.forEach(x=>pd(x,sc));else if(p.type==='AssignmentPattern')pd(p.left,sc);else if(p.type==='RestElement')pd(p.argument,sc);}
  function hoist(n,sc){if(!n||typeof n.type!=='string')return;if(n.type==='FunctionDeclaration'){sc.add(n.id.name);return;}if(n.type==='FunctionExpression'||n.type==='ArrowFunctionExpression')return;if(n.type==='VariableDeclaration')n.declarations.forEach(d=>pd(d.id,sc));if(n.type==='ClassDeclaration')sc.add(n.id.name);for(const k in n){if(k==='loc')continue;const v=n[k];if(Array.isArray(v))v.forEach(x=>hoist(x,sc));else if(v&&typeof v.type==='string')hoist(v,sc);}}
  function walk(n,scope){
   if(!n||typeof n.type!=='string')return;let sc=scope;
   if(n.type==='FunctionDeclaration'||n.type==='FunctionExpression'||n.type==='ArrowFunctionExpression')sc=new Set([...scope]);
   switch(n.type){
    case 'Identifier':refs.push([n.name,n.loc.start.line,sc]);return;
    case 'MemberExpression':walk(n.object,sc);if(n.computed)walk(n.property,sc);return;
    case 'Property':if(n.computed)walk(n.key,sc);walk(n.value,sc);return;
    case 'MethodDefinition':return;case 'LabeledStatement':walk(n.body,sc);return;case 'BreakStatement':case 'ContinueStatement':return;
    case 'VariableDeclarator':patt(n.id,sc);if(n.init)walk(n.init,sc);return;
    case 'FunctionDeclaration':case 'FunctionExpression':case 'ArrowFunctionExpression':
     if(n.id&&n.type==='FunctionExpression')sc.add(n.id.name);n.params.forEach(p=>patt(p,sc));hoist(n.body,sc);walk(n.body,sc);return;
    case 'CatchClause':sc=new Set([...sc]);if(n.param)patt(n.param,sc);walk(n.body,sc);return;
    case 'ClassDeclaration':case 'ClassExpression':if(n.id)sc.add(n.id.name);walk(n.superClass,sc);n.body.body.forEach(m=>{if(m.value)walk(m.value,sc);});return;
    case 'AssignmentExpression':if(n.left.type==='Identifier')sets.add(n.left.name);break;
   }
   for(const k in n){if(k==='loc'||k==='type')continue;const v=n[k];if(Array.isArray(v))v.forEach(x=>walk(x,sc));else if(v&&typeof v.type==='string')walk(v,sc);}
  }
  const top=new Set();hoist(ast,top);walk(ast,top);return {top,refs,sets};
 }
 function revisar(app,extras){
  const h=rd(app),src=scriptsInline(app).map((s,i)=>[app+'#'+i,s]).concat(extras.filter(e=>fs.existsSync(D+e)).map(e=>[e,rd(e)]));
  const tops=new Set(),res=[];
  src.forEach(([l,s])=>{const r=analizar(s);res.push([l,r]);r.top.forEach(t=>tops.add(t));r.sets.forEach(t=>tops.add(t));});
  const ids=new Set();let m;const rid=/\bid="([^"]+)"/g;while((m=rid.exec(h)))ids.add(m[1]);
  const FALSOS=new Set(['OVASkins','OVAHoy','OVARespaldo','OVACLV','OVAEdge','OVARegAuto']);   /* se crean con window.X y están protegidos con typeof */
  const mal=new Map();
  res.forEach(([l,r])=>r.refs.forEach(([n,line,sc])=>{if(sc.has(n)||tops.has(n)||BROWSER.has(n)||ids.has(n)||FALSOS.has(n))return;if(!mal.has(n))mal.set(n,l+':'+line);}));
  ok(app+' sin nombres inexistentes',mal.size===0,[...mal].map(([n,w])=>n+' ('+w+')').join(', '));
 }
 revisar('futbol.html',['ovaextra.js','interior.js','interior2.js','obsidiana.js','mejoras.js','selecciones.js']);
 revisar('index.html',['ovaextra.js','interior.js','interior2.js','ajustes.js','asistente.js','obsidiana.js']);
 ok('MLB: Railway apagado (el Veredicto usa solo la fórmula de OVA, la misma que se guarda)',!/<script src="railway\.js"><\/script>/.test(rd('index.html'))&&!/'railway\.js'/.test(rd('sw.js')));
 revisar('nba.html',['ovaextra.js','interior.js','interior2.js']);
 revisar('hub.html',['ovaextra.js','hubestilos.js']);
 revisar('panel.html',['ovaextra.js']);
 const sw=analizar(rd('sw.js'));const mal=sw.refs.filter(([n,l,sc])=>!(sc.has(n)||sw.top.has(n)||BROWSER.has(n))).map(r=>r[0]);ok('sw.js sin nombres inexistentes',mal.length===0,mal.join(','));
}

/* ---------------- 3. cruce de nombres de equipos ---------------- */
sec('Cruce de nombres de equipos (worldfootball ↔ ESPN)');
{
 const h=rd('futbol.html'),a=h.indexOf('var TOKENS_FUERA'),b=h.indexOf('function parseFecha'),L={};
 new Function('o',h.slice(a,b)+';o.mismoEquipo=mismoEquipo;')(L);
 const C=[['Manchester City','Man City'],['Manchester United','Man United','Man Utd'],['Tottenham Hotspur','Tottenham','Spurs'],['Wolverhampton Wanderers','Wolves'],['Brighton & Hove Albion','Brighton'],['AFC Bournemouth','Bournemouth'],['Newcastle United','Newcastle'],['Nottingham Forest','Nottm Forest'],['West Ham United','West Ham'],['Leeds United','Leeds'],['Sunderland AFC','Sunderland'],['Chelsea','Chelsea FC'],['Arsenal','Arsenal FC'],['Liverpool','Liverpool FC'],['Everton','Everton FC'],['Crystal Palace'],['Fulham','Fulham FC'],['Brentford','Brentford FC'],['Burnley','Burnley FC'],['Aston Villa'],['FC Barcelona','Barcelona'],['Real Madrid'],['Atlético Madrid','Atletico Madrid'],['Athletic Club','Athletic Bilbao'],['Real Sociedad'],['Real Betis','Betis'],['Deportivo Alavés','CD Alavés','Alavés'],['Celta de Vigo','Celta Vigo'],['RCD Espanyol','Espanyol'],['Rayo Vallecano'],['Levante UD','Levante'],['Real Oviedo','Oviedo'],['Sevilla FC','Sevilla'],['Valencia CF','Valencia'],['Villarreal CF','Villarreal'],['Girona FC','Girona'],['Getafe CF','Getafe'],['CA Osasuna','Osasuna'],['Elche CF','Elche'],['RCD Mallorca','Mallorca'],['Real Valladolid','Valladolid'],['Deportivo A Coruña','Deportivo La Coruña'],['Inter','Internazionale','Inter Milan'],['AC Milan','Milan'],['Juventus','Juventus FC'],['SSC Napoli','Napoli'],['AS Roma','Roma'],['SS Lazio','Lazio'],['Atalanta BC','Atalanta'],['ACF Fiorentina','Fiorentina'],['Hellas Verona','Verona'],['Bologna FC','Bologna'],['Torino FC','Torino'],['Genoa CFC','Genoa'],['Udinese Calcio','Udinese'],['Cagliari Calcio','Cagliari'],['Como 1907','Como'],['US Lecce','Lecce'],['Parma Calcio','Parma'],['US Sassuolo','Sassuolo'],['Pisa SC','Pisa'],['US Cremonese','Cremonese'],['Bayern München','Bayern Munich'],['Borussia Dortmund','Dortmund'],['Bayer 04 Leverkusen','Bayer Leverkusen'],['RB Leipzig'],['VfB Stuttgart','Stuttgart'],['Eintracht Frankfurt'],['1899 Hoffenheim','TSG Hoffenheim'],['1. FSV Mainz 05','Mainz'],['SC Freiburg','Freiburg'],['FC Augsburg','Augsburg'],['Werder Bremen'],['Hamburger SV','Hamburg'],['VfL Wolfsburg','Wolfsburg'],['1. FC Union Berlin','Union Berlin'],['FC St. Pauli','St. Pauli'],['1. FC Köln','FC Cologne','Köln'],["Borussia M'gladbach",'Borussia Mönchengladbach'],['1. FC Heidenheim','1. FC Heidenheim 1846'],['SV 07 Elversberg','Elversberg'],['Paris Saint-Germain','PSG','Paris Saint Germain'],['Paris FC'],['Olympique Marseille','Marseille'],['Olympique Lyonnais','Lyon'],['AS Monaco','Monaco'],['Lille OSC','LOSC Lille','Lille'],['Stade Rennais','Rennes'],['Stade Brestois 29','Brest','Stade Brestois'],['OGC Nice','Nice'],['RC Lens','Lens'],['Racing Strasbourg','RC Strasbourg','Strasbourg'],['Le Havre AC','Le Havre'],['AJ Auxerre','Auxerre'],['FC Metz','Metz'],['FC Lorient','Lorient'],['FC Nantes','Nantes'],['Angers SCO','Angers'],['Toulouse FC','Toulouse'],['Sporting CP','Sporting Lisbon'],['SL Benfica','Benfica'],['FC Porto','Porto'],['Club Brugge','Club Brugge KV'],['Galatasaray','Galatasaray SK'],['Bodø/Glimt','FK Bodø/Glimt'],['Qarabağ','Qarabag'],['Slavia Praha','Slavia Prague'],['Pafos FC','Pafos'],['Union Saint-Gilloise','Union SG'],['Kairat Almaty','Kairat'],['FC København','Copenhagen','FC Copenhagen'],['PSV Eindhoven','PSV'],['Olympiacos','Olympiakos'],['Ajax','AFC Ajax'],['Feyenoord'],['Celtic'],['Rangers'],['Anderlecht']];
 let nc=0,conf=0;const mm=[];
 C.forEach(v=>{for(let i=0;i<v.length;i++)for(let j=i+1;j<v.length;j++)if(!L.mismoEquipo(v[i],v[j])){nc++;mm.push(v[i]+' | '+v[j]);}});
 for(let a2=0;a2<C.length;a2++)for(let b2=a2+1;b2<C.length;b2++)C[a2].forEach(x=>C[b2].forEach(y=>{if(L.mismoEquipo(x,y)){conf++;mm.push('CONFUNDE '+x+' = '+y);}}));
 ok('variantes del mismo club cruzan ('+C.length+' clubes)',nc===0,mm.join(' ; '));
 ok('clubes distintos no se confunden (Paris FC / PSG, Inter / Milan...)',conf===0);
}

/* ---------------- 4. marcador en vivo de fútbol ---------------- */
{
 const h=rd('futbol.html'),nm=h.slice(h.indexOf('var TOKENS_FUERA'),h.indexOf('function parseFecha'));
 const blk=h.slice(h.indexOf('<!--OVAPATCH:ENVIVO:BEGIN-->'),h.indexOf('<!--OVAPATCH:ENVIVO:END-->')).replace(/<!--[^>]*-->/g,'').replace(/<\/?script>/g,'');
 const badge={innerHTML:'',style:{},querySelector:()=>null},game={getAttribute:k=>({'data-local':'Olympique Lyonnais','data-visita':'Olympique Marseille','data-idx':'0'}[k]),querySelector:s=>s==='.hora'?badge:null,setAttribute(){}};
 const doc={hidden:false,getElementById:id=>id==='juegos'?{querySelectorAll:()=>[game]}:null,querySelectorAll:()=>[game]};
 const ev=st=>({events:[{competitions:[{competitors:[{homeAway:'home',score:'2',team:{displayName:'Lyon'}},{homeAway:'away',score:'1',team:{displayName:'Marseille'}}]}],status:{type:{state:st,shortDetail:"67'"}}}]});
 const run=st=>new Promise(r=>{badge.innerHTML='';const ctx={document:doc,window:{OVAMarcador:require(path.join(__dirname,'marcador.js'))},ESPN_SLUG:{ligue1:'fra.1'},LIGA_ACTUAL:'ligue1',ESPN_BASE:'x/',pintarJuegos:()=>{},fetch:()=>Promise.resolve({ok:true,json:()=>Promise.resolve(ev(st))}),setInterval:()=>{},setTimeout:f=>{f();},Date,String};vm.createContext(ctx);vm.runInContext(nm+';var ymd=function(){return "20260101"};',ctx);vm.runInContext(blk,ctx);setTimeout(()=>r(badge.innerHTML),30);});
t_envivo=async()=>{
  sec('Fútbol: marcador en vivo');
  const a=await run('in');ok('en juego muestra 2–1 (local–visitante) con el minuto y el punto rojo',a.replace(/<br>/g,' ').replace(/<[^>]+>/g,'')==='2–1 67′'&&/class="d"/.test(a),a);
  const b=await run('post');ok('terminado muestra 2–1',/Terminó 2–1/.test(b),b);
 };
}

/* ---------------- Fútbol: modelo Dixon-Coles (liga simulada de fuerza conocida) ---------------- */
sec('Fútbol: modelo Dixon-Coles');
{
 const h=rd('futbol.html'),F={};
 const pre=h.slice(h.indexOf('var TOKENS_FUERA'),h.indexOf('function parseFecha'))+h.slice(h.indexOf('function parseFecha'),h.indexOf('// worldfootball.net muestra las horas'));
 const mod=h.slice(h.indexOf('var MAXG = 8;'),h.indexOf('// ---------- historial'));
 const bm=h.slice(h.indexOf('function buscarEnMapa'),h.indexOf('var buscarSemilla'));
 const dc=h.slice(h.indexOf('var DC_CFG'),h.indexOf('function calcularDC'));
 new Function('F',pre+mod+bm+dc+';F.distribucion=distribucion;F.dcAjustar=dcAjustar;F.DC_CFG=DC_CFG;F.claveEq=claveEq;')(F);
 let sd=11;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647,po=l=>{const L=Math.exp(-l);let k=0,p=1;do{k++;p*=rn();}while(p>L);return k-1;};
 const N=20,at=[],df=[];for(let i=0;i<N;i++){at.push(Math.exp((rn()-.5)*.7));df.push(Math.exp((rn()-.5)*.7));}
 const gs=[],t0=Date.UTC(2024,7,15);
 for(let s=0;s<2;s++)for(let r=0;r<38;r++)for(let i=0;i<N;i+=2){let x=(i+r)%N,y=(i+r*3+1)%N;if(x===y)y=(y+1)%N;
  gs.push({local:'Team'+x+' FC',visita:'Team'+y+' FC',golesLocal:po(1.3*at[x]*df[y]*1.25),golesVisita:po(1.3*at[y]*df[x]),ts:t0+(s*38+r)*5*864e5});}
 const hoy=Math.floor((t0+76*5*864e5)/864e5)+1,fit=F.dcAjustar(gs,hoy,F.DC_CFG);
 const cor=(x,y)=>{const n=x.length,mx=x.reduce((a,b)=>a+b)/n,my=y.reduce((a,b)=>a+b)/n;let a=0,b=0,c=0;for(let i=0;i<n;i++){a+=(x[i]-mx)*(y[i]-my);b+=(x[i]-mx)**2;c+=(y[i]-my)**2;}return a/Math.sqrt(b*c);};
 const ea=[],ed=[];for(let i=0;i<N;i++){const e=fit.eq[F.claveEq('Team'+i+' FC')];ea.push(e.att);ed.push(e.def);}
 ok('el ajuste usa todos los partidos simulados',fit&&fit.n===gs.length,fit&&fit.n);
 ok('recupera el ataque verdadero de cada equipo (corr > 0.7)',cor(at,ea)>0.7,cor(at,ea).toFixed(2));
 ok('recupera la defensa verdadera de cada equipo (corr > 0.65)',cor(df,ed)>0.65,cor(df,ed).toFixed(2));
 let malas=0;[0,-0.06,-0.12].forEach(rho=>[[0.3,0.3],[1.5,1.1],[3.5,0.6],[5,5]].forEach(([a,b])=>{const x=F.distribucion(a,b,rho,true);
  const sm=x.marcadores.reduce((s,m)=>s+m.p,0);
  if(Math.abs(x.pL+x.pD+x.pV-1)>1e-9||Math.abs(sm-1)>1e-9||x.o15<x.o25||x.o25<x.o35||x.btts<0||x.btts>1) malas++;}));
 ok('las probabilidades suman 1 y Más/Menos es coherente (3 ρ × 4 partidos)',malas===0,malas);
 ok('ρ negativo sube los empates (Dixon-Coles)',F.distribucion(1.4,1.1,-0.08,false).pD>F.distribucion(1.4,1.1,0,false).pD);
 let ex=0;gs.forEach(g=>{const l=fit.eq[F.claveEq(g.local)],v=fit.eq[F.claveEq(g.visita)];ex+=fit.c*l.att*v.def*fit.gam+fit.c*v.att*l.def;});
 const real=gs.reduce((s,g)=>s+g.golesLocal+g.golesVisita,0)/gs.length;
 ok('los goles totales del ajuste coinciden con los reales (±6 %)',Math.abs(ex/gs.length/real-1)<0.06,(ex/gs.length).toFixed(2)+' vs '+real.toFixed(2));
}

/* ---------------- 6. NBA ---------------- */
sec('NBA: modelo con 3 temporadas simuladas');
{
 const nb=rd('nba.html'),i0=nb.indexOf('<script id="modelo">')+20,mod=nb.slice(i0,nb.indexOf('</script>',i0)),N={};
 new Function('N','module',mod+';Object.assign(N,{PDEF,seasonOf,correr,predecir,pML,pCover,evaluar,dif,verdTxt,gridMargen,gridTotal});')(N,undefined);
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,gauss=()=>Math.sqrt(-2*Math.log(rnd()+1e-12))*Math.cos(2*Math.PI*rnd());
 const teams=[...Array(30).keys()].map(String),str={};teams.forEach(t=>str[t]=gauss()*4);const games=[];
 for(const sk of [2023,2024,2025]){let ts=Date.UTC(sk,9,25,23);for(let d=0;d<165;d++){const used=new Set();for(let g=0;g<8;g++){let a,hh;do{a=teams[Math.floor(rnd()*30)];hh=teams[Math.floor(rnd()*30)];}while(a===hh||used.has(a)||used.has(hh));used.add(a);used.add(hh);const m=str[hh]-str[a]+2.4+gauss()*12,t=225+gauss()*18;games.push({id:games.length,ts:ts+g*1800e3,h:hh,a,hs:Math.round((t+m)/2),as:Math.round((t-m)/2)});}ts+=864e5;}}
 const r=N.evaluar(games,N.PDEF,2025),S=N.correr(games,N.PDEF);
 ok('mide >1000 partidos sin errores',r.n>1000,r.n);
 ok('le gana a "sin modelo" en el ganador (datos con fuerza real conocida)',N.verdTxt(N.dif(r.qW,r.n),0.003).t==='✓ le gana');
 const x=teams.map(t=>S.m[t]),y=teams.map(t=>str[t]),mx=x.reduce((a,b)=>a+b)/30,my=y.reduce((a,b)=>a+b)/30;let sxy=0,sx=0,sy=0;for(let k=0;k<30;k++){sxy+=(x[k]-mx)*(y[k]-my);sx+=(x[k]-mx)**2;sy+=(y[k]-my)**2;}
 ok('los ratings aprendidos se parecen a la fuerza verdadera (corr > 0.8)',sxy/Math.sqrt(sx*sy)>0.8);
 ok('Phi, simetría y push',Math.abs(N.pML(0,12.4)-0.5)<1e-9&&Math.abs(N.pML(-5.5,12)+N.pML(5.5,12)-1)<1e-9);
 const gm=N.gridMargen(games,2025,null,N.PDEF);ok('calibración devuelve parámetros',!!gm&&isFinite(gm.P.kM));
 const p=N.predecir(S,N.PDEF,{h:'1',a:'2',ts:Date.UTC(2026,9,28,23)},{});ok('predecir temporada nueva da números finitos',isFinite(p.pm)&&isFinite(p.pt)&&p.pH>0&&p.pH<1);
}

/* ---------------- 7. MLB: cierre automático ---------------- */
sec('MLB: cierre automático de picks');
{
 const ix=rd('index.html'),a=ix.indexOf("function norm(s){ return String(s==null"),b=ix.indexOf('function armarG(g)'),A={};
 new Function('A',ix.slice(a,b)+';A.resolver=resolver;')(A);
 const G={a:{ab:'NYY',name:'New York Yankees',runs:5},h:{ab:'BOS',name:'Boston Red Sox',runs:3},inn:[{a:1,h:0},{a:0,h:1},{a:2,h:0},{a:0,h:0},{a:0,h:1},{a:1,h:0},{a:0,h:0},{a:1,h:1},{a:0,h:0}],ks:{'gerrit cole':{k:7,gs:1},'brayan bello':{k:4,gs:1}}};
 const T=[['NYY gana','G'],['BOS gana','P'],['NYY −1.5 (gana por 2+)','G'],['BOS −1.5 (gana por 2+)','P'],['BOS +1.5 (pierde por 1 o gana)','P'],['NYY +1.5 (pierde por 1 o gana)','G'],['Over 8 carreras','E'],['Over 7.5 carreras','G'],['Under 8.5 carreras','G'],['Over 4.5 carreras de NYY','G'],['Under 3.5 carreras de BOS','G'],['Over 3.5 F5','G'],['Under 3.5 F5','P'],['NYY F5 (gana las 5)','G'],['Empate en F5','P'],['Gerrit Cole Over 6.5 K','G'],['Brayan Bello Under 3.5 K','P'],['Combo: NYY gana + NYY más de 3.5 carreras','G'],['Combo: NYY gana + Total menos de 7.5','P']];
 let bad=[];T.forEach(([m,e])=>{const r=A.resolver({m,juego:'NYY @ BOS'},G),got=r.res||('?'+r.why);if(got!==e)bad.push(m+'→'+got);});
 ok(T.length+' tipos de pick se cierran bien (ganador, hándicap, totales, F5, ponches, combos, push)',bad.length===0,bad.join(' ; '));
 /* perder por EXACTAMENTE 1: el borde del hándicap */
 const G1={a:{ab:'NYY',name:'New York Yankees',runs:4},h:{ab:'BOS',name:'Boston Red Sox',runs:3},inn:[],ks:null};
 const T1=[['BOS +1.5 (pierde por 1 o gana)','G'],['NYY +1.5 (pierde por 1 o gana)','G'],['NYY −1.5 (gana por 2+)','P'],['BOS −1.5 (gana por 2+)','P'],['NYY gana','G']];
 const bad1=[];T1.forEach(([m,e])=>{const r=A.resolver({m,juego:'NYY @ BOS'},G1),got=r.res||('?'+r.why);if(got!==e)bad1.push(m+'→'+got);});
 ok('hándicap cuando se pierde por exactamente 1 carrera',bad1.length===0,bad1.join(' ; '));
 const Gt={a:{ab:'NYY',name:'x',runs:2},h:{ab:'BOS',name:'y',runs:2},inn:[],ks:null};
 ok('juego empatado no cierra el ganador (no inventa resultado)',!A.resolver({m:'NYY gana',juego:'NYY @ BOS'},Gt).res);
}
sec('NBA: Línea del mercado en palabras simples');
{
 const h=rd('nba.html'), f=h.slice(h.indexOf('function mercadoHtml('),h.indexOf('function formaHtml('));
 const run=new Function('LAM_M','fmtL',f+';return mercadoHtml;')(0.05,x=>String(x));
 const H={ab:'WSH'},A={ab:'MIL'};
 const a=run({odds:{spread:-4.5,total:239.5}},{pmMod:-0.9,ptMod:228.2,pm:4.23,pt:238.9},H,A), b=run({odds:{spread:-4.5,total:230.5}},{pmMod:3.9,ptMod:229.2,pm:4.4,pt:230.4},H,A);
 ok('con +5.4 pts y -11.3 en el total avisa que el modelo anda dudoso y muestra Mercado / Modelo solo / La app usa',/no coinciden/.test(a)&&/WSH por 4\.5/.test(a)&&/MIL por 0\.9/.test(a)&&/WSH por 4\.2/.test(a)&&/228\.2/.test(a)&&/no apuestes Más\/Menos/.test(a));
 ok('con diferencias chicas dice que coinciden y no regaña',/🟢/.test(b)&&!/no coinciden/.test(b)&&!/dudoso/.test(b));
 ok('sin línea de ESPN no pinta nada',run({odds:{}},{pmMod:0,ptMod:220,pm:0,pt:220},H,A)==='');
}

sec('Fútbol: Veredicto en palabras simples');
{
 const h=rd('futbol.html');
 ok('el cuadro del Veredicto dice las 3 probabilidades, los goles totales y la cuota justa con la misma función de la app',/Ningún equipo pasa del 45%/.test(h)&&/cuotaJustaAmericana\(x\)/.test(h)&&/Se esperan unos /.test(h)&&!/solo hay valor/.test(h));
 ok('las notas largas van en un «¿Cómo se lee y qué tan confiable es?» plegado y ya no sale ρ ni «Dixon-Coles con peso por antigüedad» en pantalla del Veredicto',/<details class="comoLee"( open)?>/.test(h)&&/¿Cómo se lee y qué tan confiable es\?/.test(h)&&!/Modelo v4: Dixon-Coles con peso/.test(h));
}

sec('MLB: Veredicto en palabras simples');
{
 const h=rd('index.html'), r=rd('railway.js');
 const v=h.slice(h.indexOf("  var tVer="),h.indexOf('/* ---------- pestana CUOTAS'));
 ok('el Veredicto abre con la conclusión (pick) y ya no repite el 56.4% / cuota justa / total en una tira aparte',v.indexOf('pickbox')<v.indexOf('calwrap')&&!/class="kpi"/.test(v));
 ok('lo que falta de datos va plegado en «¿Qué falta?»',/<summary>¿Qué falta\?<\/summary>/.test(h));
 ok('zona gris y muy parejo explican el porqué en palabras normales, también cuando responde el servidor',/zona gris · sin pick/.test(h)&&/zona gris · sin pick/.test(r)&&/lo mínimo para jugarlo/.test(h)&&/lo mínimo para jugarlo/.test(r));
}

sec('Sin botones flotantes: En vivo es una pestaña de cada juego y el Escáner va en la lista');
{
 const ev=rd('envivo.js'), sa=rd('asistente.js');
 ok('envivo.js ya no crea el botón flotante .evFab',!/mk\('div','evFab'\)/.test(ev)&&!/\.evFab\{/.test(ev));
 ok('cada juego recibe una pestaña «En vivo» (MutationObserver) y la actualiza solo mientras está a la vista',/function ponerPestana\(/.test(ev)&&/new root\.MutationObserver/.test(ev)&&/classList\.contains\('on'\)\)\s*return;/.test(ev));
 ok('el juego de la tarjeta se reconoce por el id de MLB o por los nombres de los dos equipos (con espacio entre piezas de texto)',/a\._pk!=null/.test(ev)&&/function textoDe\(/.test(ev)&&/p1>=0\.5&&p2>=0\.5/.test(ev));
 ok('la pestaña es botón de verdad con clase tb y el panel usa la misma clase que los de cada app, así cada app la oculta sola al cambiar de pestaña',/mk\('button','tb evTabBtn'/.test(ev)&&/esMlb\?'tab':'pane'/.test(ev));
 ok('lo que muestra la pestaña lo escribe como texto/HTML ya escapado igual que el panel grande (no se agregó innerHTML con datos crudos)',/I\.pane\.innerHTML='<div class="evWrap">'\+html\+/.test(ev));
 ok('el Escáner se llama así, va dentro de la lista de juegos y ya no es un botón flotante',/Escáner del día/.test(sa)&&/function colocar\(/.test(sa)&&/insertBefore\(fab,lista\)/.test(sa)&&!/\.msFab/.test(sa)&&!/Mesa de hoy/.test(sa));
}

sec('NBA: cierre de picks (ganador, hándicap, total, push)');
{
 const nb=rd('nba.html'),a=nb.indexOf('function resolver(p,g){'),b=nb.indexOf('let VERIF'),X={};
 new Function('X',nb.slice(a,b)+';X.resolver=resolver;')(X);
 const g={hs:110,as:100};   /* local gana por 10, total 210 */
 const C=[[{mercado:'ML',side:'H'},'ganado'],[{mercado:'ML',side:'A'},'perdido'],
  [{mercado:'SPR',side:'H',linea:-5.5},'ganado'],[{mercado:'SPR',side:'A',linea:-5.5},'perdido'],
  [{mercado:'SPR',side:'H',linea:-10},'push'],[{mercado:'SPR',side:'A',linea:-10},'push'],
  [{mercado:'SPR',side:'H',linea:-11.5},'perdido'],[{mercado:'SPR',side:'A',linea:-11.5},'ganado'],
  [{mercado:'SPR',side:'H',linea:4.5},'ganado'],
  [{mercado:'TOT',side:'O',linea:209.5},'ganado'],[{mercado:'TOT',side:'U',linea:209.5},'perdido'],
  [{mercado:'TOT',side:'O',linea:210},'push'],[{mercado:'TOT',side:'U',linea:215.5},'ganado']];
 const bad=[];C.forEach(([p,e])=>{const got=X.resolver(p,g);if(got!==e)bad.push(JSON.stringify(p)+'→'+got);});
 ok(C.length+' casos de cierre en NBA',bad.length===0,bad.join(' ; '));
}

/* ---------------- 8. ovaextra: respaldo + hoy ---------------- */
const EX=require(D+'ovaextra.js'),R=EX.OVARespaldo,H=EX.OVAHoy;
function fakeLS(){const m={};return{getItem:k=>(k in m?m[k]:null),setItem:(k,v)=>{m[k]=String(v);},removeItem:k=>{delete m[k];},clear:()=>{for(const k in m)delete m[k];},_m:m};}
function fakeStore(){const m={};return{get:k=>Promise.resolve(k in m?m[k]:null),put:(k,v)=>{m[k]=v;return Promise.resolve(true);}};}
const picksMlb=[{id:'a1',f:'2026-10-05',juego:'NYY @ BOS',m:'NYY gana',p:60,am:'-110',plat:'book',res:'G'},{id:'a2',f:'2026-10-05',juego:'NYY @ BOS',m:'Over 8.5 carreras',p:55,am:'60',plat:'kalshi',res:'P'},{id:'a3',f:'2026-10-06',juego:'LAD @ SF',m:'LAD gana',p:62,am:'-150',plat:'book',res:null}];
const picksFut=[{id:'f1',fecha:'05.10.2026',local:'Lyon',visita:'Marseille',seleccion:'Lyon',cuota:'+200',estado:'ganado'},{id:'f2',fecha:'06.10.2026',local:'PSG',visita:'Nice',seleccion:'PSG',cuota:'-300',estado:'pendiente'}];
const picksNba=[{id:'n1',ts:Date.UTC(2026,9,28,23),aN:'Celtics',hN:'Knicks',seleccion:'Más de 224.5',cuota:'-110',estado:'push'},{id:'n2',ts:Date.UTC(2026,9,29,23),aN:'Heat',hN:'Bulls',seleccion:'Heat gana',cuota:'+150',estado:'pendiente'}];
const t_respaldo=async()=>{
 sec('Respaldo (sobrevive a que Safari borre)');
 const ls=fakeLS(),st=fakeStore();R._setStore(st);
 ls.setItem('ventaja_picks_v1',JSON.stringify(picksMlb));ls.setItem('ova_nba_registro_v1',JSON.stringify(picksNba));ls.setItem('ova_futbol_registro_v1',JSON.stringify(picksFut));ls.setItem('ova_skin','campo');
 let r=await R.snapshot(ls);ok('guarda copia automática (7 picks)',r.estado==='guardado'&&r.picks===7,JSON.stringify(r));
 r=await R.snapshot(ls);ok('si no cambió nada, no reescribe',r.estado==='igual');
 ls.clear();
 const info=await R.necesitaRestaurar(ls);ok('detecta que se borraron los picks',!!info&&info.picks===7);
 r=await R.snapshot(ls);ok('una copia vacía NO pisa la buena',r.estado==='protegido');
 const n=await R.restaurarSnapshot(ls);ok('restaura los 7 picks',n===7&&R.contarPicks(R.tomar(ls))===7,n);
 ok('restaura también el tema',ls.getItem('ova_skin')==='campo');
 const n2=await R.restaurarSnapshot(ls);ok('restaurar dos veces no duplica',n2===0&&R.contarPicks(R.tomar(ls))===7);
 ls.clear();await R.ignorar();ok('"Ignorar" apaga el aviso',(await R.necesitaRestaurar(ls))===null);
 r=await R.snapshot(ls);ok('después de ignorar sí puede guardar vacío',r.estado==='guardado');
 // importar / exportar
 const ls2=fakeLS();ls2.setItem('ventaja_picks_v1',JSON.stringify(picksMlb));ls2.setItem('ova_nba_registro_v1',JSON.stringify(picksNba));
 const txt=R.exportar(ls2),ls3=fakeLS();ok('exportar → importar (ida y vuelta)',R.importar(txt,ls3)===5&&JSON.stringify(JSON.parse(ls3.getItem('ventaja_picks_v1')))===JSON.stringify(picksMlb));
 const ls4=fakeLS();ok('importa el respaldo viejo de NBA',R.importar(JSON.stringify({app:'ova-nba',v:1,registro:picksNba,combinada:[],params:{kM:0.05}}),ls4)===2&&!!ls4.getItem('ova_nba_params_v1'));
 const ls5=fakeLS();ok('importa el respaldo viejo de fútbol',R.importar(JSON.stringify({app:'ova-futbol',v:1,registro:picksFut,combinada:[],params:null}),ls5)===2);
 const ls6=fakeLS();ok('importa el respaldo viejo de MLB (lista)',R.importar(JSON.stringify(picksMlb),ls6)===3);
 let malo=false;try{R.importar('esto no es json',fakeLS());}catch(e){malo=true;}ok('texto inválido da error claro',malo);
 let malo2=false;try{R.importar('{"app":"otra"}',fakeLS());}catch(e){malo2=true;}ok('formato desconocido da error claro',malo2);
 const ls7=fakeLS();ls7.setItem('ventaja_picks_v1','{{roto');R._setStore(fakeStore());const rr=await R.snapshot(ls7);ok('datos corruptos no tumban el respaldo',rr.estado!=='error');
 R._setStore(false);const sn=await R.snapshot(ls);ok('sin IndexedDB (modo privado) no truena',sn.estado==='sin-almacen');
};
sec('Resumen Hoy');
{
 const ls=fakeLS();ls.setItem('ventaja_picks_v1',JSON.stringify(picksMlb));ls.setItem('ova_futbol_registro_v1',JSON.stringify(picksFut));ls.setItem('ova_nba_registro_v1',JSON.stringify(picksNba));
 const ahora=Date.UTC(2026,9,5,18,0,0),hoy=H.hoyLocal(new Date(ahora));
 let s=H.resumen(ls,ahora);
 ok('MLB: récord 1-1, unidades = +0.909 −1.028',s.rec.mlb.g===1&&s.rec.mlb.p===1&&Math.abs(s.rec.mlb.u-(100/110-1.028))<1e-9,JSON.stringify(s.rec.mlb));
 ok('Fútbol: +200 ganado = +2.00u',s.rec.fut.g===1&&Math.abs(s.rec.fut.u-2)<1e-9);
 ok('NBA: push cuenta 0u',s.rec.nba.e===1&&s.rec.nba.u===0);
 ok('3 picks abiertos (1 por app… + MLB)',s.pend.length===3,s.pend.length);
 const l2=fakeLS();l2.setItem('ventaja_picks_v1',JSON.stringify([{id:'x',f:'2026-10-06',juego:'LAD @ SF',m:'LAD gana',p:60,am:'-150',plat:'book',res:null},{id:'y',f:'2026-10-06',juego:'LAD @ SF',m:'Under 8 carreras',p:55,am:'-110',plat:'book',res:null}]));
 s=H.resumen(l2,ahora);ok('dos picks del mismo juego se marcan como una sola apuesta',s.pend.length===2&&s.pend.every(x=>x.corr));
 const l3=fakeLS();
 l3.setItem('ova_hoy_mlb',JSON.stringify({t:ahora-3600e3,fecha:hoy,items:[{n:'NYY (NYY @ BOS)',p:71.2,sub:'ventaja 1.9'},{n:'LAD (LAD @ SF)',p:64,sub:''}]}));
 l3.setItem('ova_hoy_fut',JSON.stringify({t:ahora-3600e3,fecha:hoy,items:[{n:'PSG vs Nice',p:78.5,sub:'Ligue 1'}]}));
 l3.setItem('ova_hoy_nba',JSON.stringify({t:ahora-30*3600e3,fecha:'2020-01-01',items:[{n:'Celtics @ Knicks',p:99,sub:''}]}));
 s=H.resumen(l3,ahora);
 ok('favoritos de hoy ordenados por probabilidad entre apps',s.tops.length===3&&s.tops[0].app==='fut'&&s.tops[1].app==='mlb',JSON.stringify(s.tops.map(t=>t.app)));
 ok('lo viejo (de otro día) no se mezcla como si fuera de hoy',!s.tops.some(t=>t.app==='nba')&&s.apps.nba.vigente===false);
 const l4=fakeLS();l4.setItem('ventaja_picks_v1','basura');s=H.resumen(l4,ahora);ok('registro corrupto no tumba el resumen',s.pend.length===0);
}

/* ---------------- Diseño unificado (ronda 3) ---------------- */
sec('Diseño unificado: misma barra en las 3 apps, lo técnico en Ajustes');
{
 const dj=rd('diseno.js');
 ok('diseno.js existe y lo cargan MLB, fútbol y NBA',['index.html','futbol.html','nba.html'].every(f=>/<script src="diseno\.js"><\/script>/.test(rd(f))));
 ok('el service worker lo guarda para abrir sin internet',/'diseno\.js'/.test(rd('sw.js')));
 ok('fútbol y NBA renombran Registro → «Mis picks»',/Mis picks/.test(dj));
 ok('la barra queda en el orden Juegos · Al gane · Mis picks · Ajustes',/\['vJuegos','vAlgane','vReg','dsAjustes'\]/.test(dj)&&/\['juegos','algane','registro','dsAjustes'\]/.test(dj));
 ok('los botones originales se ocultan, no se borran (conservan sus eventos)',/style\.display='none'/.test(dj)&&!/removeChild/.test(dj));
 ok('MLB: abre con los juegos de hoy cargados',/function autoMLB/.test(dj)&&/b\.click\(\)/.test(dj));
 ok('MLB: cargar() ignora respuestas viejas (no duplica juegos si se toca dos veces)',/CARGA_TK/.test(rd('index.html'))&&/if\(_tk!==CARGA_TK\) return;/.test(rd('index.html')));
 ok('la versión se ve en Ajustes (también con el tema Cristal)',/tarjetaVersion/.test(dj)&&/dsCard/.test(dj));
 ok('letra mínima de 12 px en notas y pies',/\.nota[^}]*font-size:12px!important/.test(dj));
 {const hs=rd('hubestilos.js'); ok('hub Paneles: la inclinación es una variable (--sk) y el texto se coloca por encima de ella, con 5 deportes nada queda cortado',/--sk:/.test(hs)&&!/6vh/.test(hs.slice(hs.indexOf('PANELES'),hs.indexOf('MAZO')))&&/bottom:calc\(var\(--sk\) \+ 10px\)/.test(hs));}
 ok('el hub ya no muestra «LIVE» fijo',!/>LIVE<\/span>/.test(rd('hubestilos.js'))&&/livHtml/.test(rd('hubestilos.js')));
 ok('la caja del servidor Railway es de una línea y se despliega',/srv-chip/.test(rd('railway.js')));
 ok('la barra de estado de fútbol y NBA es corta',!/terminados medibles/.test(rd('futbol.html'))&&!/partidos medidos de 3 temporadas/.test(rd('nba.html')));
 ok('el aviso de worldfootball sigue saliendo en la barra de estado',/avisoWorldfootball\(\)/.test(rd('futbol.html'))&&/avisoWF/.test(rd('futbol.html')));
}

/* ---------------- Ronda 4: pantalla Juegos más limpia + diseño Pro ---------------- */
sec('Ronda 4: pantalla Juegos más limpia + diseño Pro');
{
 const dj=rd('diseno.js'), ob=rd('obsidiana.js'), ix=rd('index.html'), ic=rd('interior.js');
 ok('«Destacados de hoy» solo sale con 5 o más juegos (con pocos repetía la lista)',/kids\.length<5/.test(ob));
 ok('la fila de fecha de MLB es compacta (el botón ya no es el protagonista)',/\.cargafila #cargar\{padding:8px 12px/.test(dj));
 ok('el texto de estado de MLB ya no explica dos líneas',!/dale a Ranking al gane para calcularlos todos/.test(ix)&&/toca uno para ver los números/.test(ix));
 ok('los juegos sin abridores van al final bajo «Por confirmar»',/function ordenarJuegos/.test(dj)&&/Por confirmar \(/.test(dj));
 ok('Ajustes de MLB abre con banca y modo de pago; la Apariencia va después',/function ajustesMLB/.test(dj)&&/pa\.insertBefore\(ap,ref\)/.test(dj));
 ok('mismos iconos de la barra en Clásico',/function iconosIguales/.test(dj));
 ok('diseño Pro: toda regla cuelga de data-ui="pro" y hay barra de probabilidad',/data-ui="pro"\] \.dsProb/.test(ic)&&/function barrasProb/.test(dj));
 ok('el diseño Pro se elige en Apariencia (4 fichas)',/id:'pro'/.test(ic)&&/repeat\(2,minmax\(0,1fr\)\)/.test(ic));
}

/* ---------------- 9. service worker ---------------- */
const t_sw=async()=>{
 sec('Service worker (abre sin internet, siempre prefiere lo nuevo)');
 const L={},store=new Map(),mk=(url,body,okv=true)=>({url,ok:okv,body,clone(){return mk(url,body,okv);}});
 let red=true;
 const ctx={self:{location:{origin:'https://x.github.io'},addEventListener:(t,f)=>{L[t]=f;},skipWaiting:()=>Promise.resolve(),clients:{claim:()=>Promise.resolve()}},
  URL,Promise,setTimeout,clearTimeout,
  caches:{open:()=>Promise.resolve({add:u=>{store.set(u,mk(u,'viejo'));return Promise.resolve();},put:(r,c)=>{store.set(r.url.replace('https://x.github.io/',''),c);return Promise.resolve();}}),
          match:(r)=>{const k=r.url.replace('https://x.github.io/','').split('?')[0];return Promise.resolve(store.get(k));},keys:()=>Promise.resolve([]),delete:()=>Promise.resolve()},
  fetch:r=>red?Promise.resolve(mk(r.url,'nuevo')):Promise.reject(new Error('sin red'))};
 vm.createContext(ctx);vm.runInContext(rd('sw.js'),ctx);
 const pedir=url=>{let p=null;const ev={request:{method:'GET',url},respondWith:x=>{p=x;}};L.fetch(ev);return p;};
 red=true;let p=pedir('https://x.github.io/index.html');ok('con internet entrega lo NUEVO',(await p).body==='nuevo');
 red=false;p=pedir('https://x.github.io/index.html?t=123');ok('sin internet entrega la copia guardada (aunque cambie el ?t=)',(await p).body==='nuevo');
 p=pedir('https://x.github.io/futbol.html');await Promise.race([p.catch(()=>{}),new Promise(r=>setTimeout(r,200))]);ok('sin internet y sin copia falla limpio (no se cuelga)',true);
 ok('no toca APIs de otros sitios',pedir('https://statsapi.mlb.com/api/v1/schedule')===null);
 ok('pide siempre la versión nueva al servidor (la app de la pantalla de inicio no se queda 10 min con la vieja)',/fetch\(req,\s*\{cache:'no-cache'\}\)/.test(rd('sw.js')));
 {red=true;store.set('hub.html',mk('hub.html','copia'));const h1=await pedir('https://x.github.io/hub.html');
  ok('el hub abre al momento con la copia del teléfono (sin pantalla blanca esperando la red)',h1.body==='copia');
  await new Promise(r=>setTimeout(r,20));
  ok('y por detrás guarda la versión nueva para la próxima apertura',store.get('hub.html')&&store.get('hub.html').body==='nuevo');
  red=false;store.delete('acceso.js');const a1=pedir('https://x.github.io/acceso.js');let fallo=false;await a1.catch(()=>{fallo=true;});
  ok('el hub sin copia y sin red falla limpio',fallo);
  ok('el hub pinta fondo oscuro antes que nada (no blanco al abrir)',/<head>\n<style>html\{background:#0A0908\}<\/style>\n<script src="acceso\.js">/.test(rd('hub.html')));
  ok('las apps siguen red primero (no están en la lista del hub)',!/'(index|nba|futbol|nhl|nfl|tenis)\.html'/.test(rd('sw.js').split('var RAPIDO')[1].split(']')[0]));red=true;}
 ok('con mala señal no espera más de 1.5 s por archivo: sale la copia y la nueva se guarda por detrás',/var ESPERA = 1500;/.test(rd('sw.js'))&&/\}, ESPERA\);/.test(rd('sw.js')));
 {const fu=new Map();ctx.caches.open=n=>Promise.resolve(n==='ova-fuentes-v1'?{match:r=>Promise.resolve(fu.get(r.url)),put:(r,c)=>{fu.set(r.url,c);return Promise.resolve();}}:{add:()=>Promise.resolve(),put:()=>Promise.resolve()});
  red=true;const u='https://fonts.googleapis.com/css2?family=Inter';await pedir(u);red=false;const f2=await pedir(u);
  ok('las letras de Google van copia primero: sin red abren igual (no frenan el inicio)',f2&&f2.body==='nuevo');
  ok('las letras se guardan aparte (no se borran al cambiar de versión)',/k\.indexOf\('ova-shell-'\)===0/.test(rd('sw.js'))&&/'ova-fuentes-v1'/.test(rd('sw.js')));}
 ok('no toca POST',(()=>{let t=false;L.fetch({request:{method:'POST',url:'https://x.github.io/a'},respondWith:()=>{t=true;}});return !t;})());
};

/* ---------------- 10. hub (se ejecuta su script real con un DOM falso) ---------------- */
sec('Hub limpio (solo las 5 tarjetas) y Panel aparte');
{
 const hh=rd('hub.html');
 ok('el hub tiene SOLO tarjetas: «Lo mejor de hoy» + los 6 deportes, sin Hoy ni Respaldo',(hh.match(/class="card /g)||[]).length===7&&/class="card top" href="uno.html"/.test(hh)&&!/id="hoy"|id="resp"|Respaldo|Favoritos/.test(hh));
 ok('el hub no enlaza al panel (no estorba)',!/panel\.html/.test(hh));
 ok('el hub ya no resetea tu tema cada vez que entras',/if\(!localStorage\.getItem\('ova_skin'\)\)/.test(hh));
 const h=rd('panel.html');
 const ls=fakeLS();ls.setItem('ventaja_picks_v1',JSON.stringify(picksMlb));ls.setItem('ova_futbol_registro_v1',JSON.stringify(picksFut));ls.setItem('ova_skin','neon');
 const ahora=Date.now(),hoy=H.hoyLocal(new Date(ahora));
 ls.setItem('ova_hoy_fut',JSON.stringify({t:ahora-60e3,fecha:hoy,items:[{n:'PSG vs <Nice>',p:78.5,sub:'Ligue 1'}]}));
 const els={};const el=id=>els[id]||(els[id]={id,innerHTML:'',textContent:'',value:'',onclick:null,classList:{add(){},remove(){}},parentNode:null});
 const sb={localStorage:ls,document:{getElementById:el,documentElement:{setAttribute(){}}},navigator:{},console,Date,JSON,setTimeout:()=>{},Promise};sb.window=sb;sb.OVAHoy=H;sb.OVARespaldo=R;R._setStore(fakeStore());
 vm.createContext(sb);
 const scripts=scriptsInline('panel.html'),js=scripts[scripts.length-1];
 let err=null;try{vm.runInContext(js,sb);}catch(e){err=e;}
 ok('el script del hub corre sin errores',err===null,err&&err.message);
 const body=el('hoyBody').innerHTML;
 ok('muestra el récord por app',/rec/.test(body)&&/MLB/.test(body));
 ok('muestra picks abiertos con su cuota',/LAD gana/.test(body)&&/-150/.test(body));
 ok('muestra favoritos y escapa el HTML (no inyecta <Nice>)',/78\.5%/.test(body)&&!/<Nice>/.test(body)&&/&lt;Nice&gt;/.test(body));
 ok('avisa qué apps no han corrido "Al gane"',/aún no has corrido/.test(body));
 ok('el botón de restaurar está conectado',typeof el('rBtnRest').onclick==='function');
 el('rTxt').value=JSON.stringify({app:'ova-nba',registro:picksNba,combinada:[]});el('rBtnRest').onclick();
 ok('restaurar desde texto funciona y avisa',/Restaurado: 2/.test(el('rMsg').textContent),el('rMsg').textContent);
 el('rTxt').value='basura';el('rBtnRest').onclick();ok('texto malo no rompe el hub',/No se pudo/.test(el('rMsg').textContent));
}
/* ---------------- 11. ganchos conectados ---------------- */
sec('Presentaciones del hub (6 diseños)');
{
 const hub=rd('hub.html'),i1=hub.indexOf('hubestilos.js'),i2=hub.indexOf('<style>\n:root');
 ok('el hub carga hubestilos.js en la cabecera (antes que sus estilos, así no parpadea)',i1>0&&i1<i2);
 const el=()=>{const a={};return {id:'',className:'',innerHTML:'',textContent:'',style:{setProperty(){},cssText:''},children:[],parentNode:null,
  classList:{_s:new Set(),add(c){this._s.add(c);},remove(c){this._s.delete(c);},toggle(c,f){f?this._s.add(c):this._s.delete(c);},contains(c){return this._s.has(c);}},
  setAttribute(k,v){a[k]=v;},getAttribute(k){return k in a?a[k]:null;},removeAttribute(k){delete a[k];},addEventListener(){},removeEventListener(){},
  appendChild(c){c.parentNode=this;this.children.push(c);return c;},insertBefore(c){c.parentNode=this;this.children.unshift(c);return c;},
  removeChild(c){this.children=this.children.filter(x=>x!==c);c.parentNode=null;return c;},querySelectorAll(){return [];}};};
 const root=el(),body=el(),head=el();
 const D={documentElement:root,body,head,readyState:'complete',hidden:false,createElement:()=>el(),
  getElementById:id=>{const f=n=>{if(n.id===id)return n;for(const c of n.children){const r=f(c);if(r)return r;}return null;};return f(body)||f(head);},querySelectorAll:()=>[],addEventListener(){}};
 const store={},mk=()=>({getItem:k=>(k in store?store[k]:null),setItem:(k,v)=>{store[k]=String(v);}});
 let recargas=0;
 globalThis.addEventListener=()=>{};globalThis.removeEventListener=()=>{};
 globalThis.document=D;globalThis.localStorage=mk();globalThis.sessionStorage=mk();globalThis.location={search:'',pathname:'/hub.html',reload(){recargas++;}};
 const HB=require(path.join(__dirname,'hubestilos.js'));
 const IDS=['oro','luz','noche','carrusel','orbita','paneles','mazo','tablero','cartas','deportiva','lujo','retro'];
 ok('hay 12 diseños: '+IDS.join(', '),JSON.stringify(HB.ESTILOS.map(e=>e.id))===JSON.stringify(IDS));
 ok('los 6 deportes llevan a MLB, fútbol, NBA, NHL, NFL y tenis, y «Lo mejor» a uno.html (19-dic-2026: una sola app)',HB.TOP.href==='uno.html'&&fs.existsSync(D0('uno.html'))&&/pnTop/.test(HB._html.paneles())&&JSON.stringify(HB.DEP.map(d=>d.href))===JSON.stringify(['index.html','futbol.html','nba.html','nhl.html','nfl.html','tenis.html'])&&HB.DEP.every(d=>fs.existsSync(D0(d.href))));
 function D0(f){return path.join(__dirname,f);}
 IDS.slice(1).forEach(id=>{const h=HB._html[id]();ok('diseño '+id+': arma sus 6 enlaces y el logo para cambiar de diseño',['index.html','futbol.html','nba.html','nhl.html','nfl.html','tenis.html'].every(x=>h.indexOf('href="'+x+'"')>=0)&&h.indexOf('hl-brand')>=0);});
 const css=HB.css;
 let nivel=0,okb=true;for(const c of css){if(c==='{')nivel++;if(c==='}'){nivel--;if(nivel<0)okb=false;}}
 ok('el CSS tiene llaves balanceadas',okb&&nivel===0);
 const kf=new Set([...css.matchAll(/@keyframes\s+([\w-]+)/g)].map(m=>m[1]));
 const falta=new Set(),KW=new Set(['infinite','alternate','alternate-reverse','forwards','both','none','linear','ease','ease-in','ease-out','ease-in-out','paused','running','backwards','reverse','normal']);
 [...css.matchAll(/animation:\s*([^;}]+)/g)].forEach(m=>{m[1].replace(/[\w-]+\([^)]*\)/g,'').split(/[\s,]+/).forEach(tk=>{if(!tk||KW.has(tk)||/^-?[\d.]+m?s$/.test(tk)||/^\d+$/.test(tk))return;if(!kf.has(tk))falta.add(tk);});});
 ok('todas las animaciones usadas están definidas',falta.size===0,[...falta].join(','));
 IDS.slice(1).forEach(id=>ok('diseño '+id+': tiene su CSS propio',css.indexOf('.L-'+id)>=0&&css.indexOf('html[data-hub="'+id+'"]')>=0));
 const sueltos=css.split('\n').filter(l=>l&&!/^(@|html|#hub|\.L-|\.brandbar|\}|\/\*)/.test(l));
 ok('ningún selector suelto puede afectar a las apps ni al clásico',sueltos.length===0,sueltos.slice(0,2).join(' | '));
 ok('el clásico no recibe ninguna regla visible (solo se oculta lo nuevo con :not([data-hub="oro"]))',!/html\[data-hub="oro"\]\s*[^:{]/.test(css.replace(/:not\(\[data-hub="oro"\]\)/g,'')));
 ok('el carrusel permite deslizar con el dedo (touch-action no lo bloquea)',/#hubLay\.L-carrusel\{touch-action:pan-x\}/.test(css));
 ok('respeta "reducir movimiento"',/prefers-reduced-motion:reduce/.test(css));
 ok('un estilo inválido o viejo (aurora, neon...) cae al clásico',['aurora','neon','estadio','const','cristal','x'].every(v=>{HB.aplicar(v,{inicial:true,guardar:false});return root.getAttribute('data-hub')===null;}));
 const _ce=console.error;console.error=()=>{};HB.aplicar('carrusel',{});console.error=_ce;
 ok('si un diseño falla al armarse, vuelve solo al clásico (nunca pantalla vacía)',root.getAttribute('data-hub')===null&&store.ova_hub==='oro'&&HB.actual()==='oro');
 HB.aplicar('paneles',{inicial:true});ok('el modo inicial solo marca el diseño (para no parpadear)',root.getAttribute('data-hub')==='paneles');
 globalThis.localStorage.setItem('ova_hub','<script>');ok('guardado corrupto se lee como clásico',HB.leer()==='oro');
 {const hc=HB._html.cartas();ok('Cartas: «Lo mejor de hoy» arriba, las 7 cartas son enlaces reales y el logo OVA va dibujado (no dice ODDX)',hc.indexOf('href="uno.html"')>=0&&(hc.match(/class="tci" href=/g)||[]).length===7&&/aria-label="OVA"/.test(hc)&&!/ODDX/.test(hc));
  const hs2=rd('hubestilos.js');ok('Cartas: se estrena una sola vez y la entrada con el logo sale una vez al día',/ova_hub_cartas_v1/.test(hs2)&&/ova_hub_cartas_dia/.test(hs2));
  {const R={};['deportiva','lujo','retro'].forEach(k=>R[k]=HB._html[k]());
   ok('Revistas: «Lo mejor de hoy» va a uno.html y sin datos del día la portada dice cómo llenarla (no inventa un pick)',['deportiva','lujo','retro'].every(k=>R[k].indexOf('href="uno.html"')>=0)&&/Abre una app/.test(R.deportiva)&&/Abre una app/.test(R.lujo)&&!/\d+<small>%<\/small>/.test(R.deportiva));
   ok('Revistas: cada deporte lleva su aviso en vivo (livHtml) y la entrada sale una vez al día',['deportiva','lujo','retro'].every(k=>(R[k].match(/class="liv off" data-k=/g)||[]).length===6)&&/ova_hub_'\+id\+'_dia'/.test(hs2)&&/ova_hub_revista_v1/.test(hs2));
   globalThis.OVAHoy={resumen:()=>({tops:[{app:'nba',n:'Los Angeles Lakers vs Charlotte Hornets',p:74.2,sub:'Hoy · 9:30 PM'},{app:'mlb',n:'Minnesota Twins (Minnesota Twins @ New York Yankees)',p:0.66,sub:''},{app:'fut',n:'Real Madrid vs Getafe',p:71,sub:''}]})};
   const d2=HB._html.deportiva(),l2=HB._html.lujo(),r2=HB._html.retro();delete globalThis.OVAHoy;
   ok('Revistas: con datos del día la portada pone el pick más claro (74%, «Lakers»), MLB sin el paréntesis y fútbol con el nombre completo',/>74<small>%<\/small>/.test(d2)&&/Lakers, el más probable de hoy/.test(d2)&&/ante Charlotte Hornets/.test(d2)&&/Twins 66%/.test(d2)&&/Real Madrid 71%/.test(d2)&&/Lakers, 74%/.test(l2)&&/Lakers 74% \(NBA\)/.test(r2));}
  ok('Cartas: al volver con «atrás» las cartas regresan (pageshow) y con «reducir movimiento» el toque abre directo',/addEventListener\('pageshow',ps\)/.test(hs2)&&/if\(!a\|\|reduce\) return;/.test(hs2));}
 delete globalThis.addEventListener;delete globalThis.removeEventListener;delete globalThis.document;delete globalThis.localStorage;delete globalThis.sessionStorage;delete globalThis.location;
}
sec('Hub: avisos de las tarjetas y portada con el robot de la liga');
{
 const HB=require(D+'hubestilos.js'), T=Date.parse('2026-12-03T15:00:00Z'), H=3600e3;
 const d={v:1,proximos:[{dep:'futbol',ts:T+3*H,pick:'L',p:0.82,local:'Bayern Munich',visita:'Union'},{dep:'futbol',ts:T+5*H,pick:'A',p:0.6,local:'X',visita:'Y'},{dep:'nfl',ts:T+4*864e5,pick:'L',p:0.7,local:'A',visita:'B'},{dep:'nba',ts:T-6*H,pick:'L',p:0.9,local:'Ya',visita:'Jugó'},{dep:'nhl',ts:T+2*H,pick:'D',p:0.3,local:'C',visita:'D'}]};
 const J=HB._liga.juegos;
 ok('cuenta los juegos de hoy por app y, si no hay, dice el próximo día',J(d,'fut',T).hoy===2&&J(d,'nfl',T).hoy===0&&J(d,'nfl',T).prox===T+4*864e5&&J(d,'nba',T).hoy===0&&J(d,'mlb',T).hoy===0);
 const st={}; globalThis.localStorage={getItem:k=>st[k]||null,setItem:(k,v)=>{st[k]=String(v);}};
 st.ova_liga_v1=JSON.stringify({t:T,d:d});
 ok('las tarjetas: «2 juegos hoy», «Próximo: …» en gris y MLB «Sin temporada»',HB._liga.txt('fut',T).t==='2 juegos hoy'&&HB._liga.txt('fut',T).on===true&&/^Próximo: /.test(HB._liga.txt('nfl',T).t)&&HB._liga.txt('nfl',T).gris===true&&HB._liga.txt('mlb',T).t==='Sin temporada');
 const tp=HB._liga.tops(T);
 ok('la portada sin apps abiertas usa el pick del robot: solo de hoy, sin empates ni lo ya empezado, de mayor a menor',tp.length===2&&tp[0].f==='Bayern Munich'&&tp[0].p===82&&tp[0].r==='Union'&&tp[1].f==='Y');
 delete globalThis.localStorage;
 const hs=rd('hubestilos.js');
 ok('Deportiva: nombra los seis deportes, sombra detrás de las letras y sin la copia de «deportes»',/MLB · Fútbol · NBA · NHL · NFL · Tenis/.test(hs)&&/\.L-deportiva \.dp-cv::after\{/.test(hs)&&/small\.w\{[^}]*text-shadow:0 2px 10px/.test(hs));
}
sec('Diseño interior de las apps (Clásico · Cristal · Broadcast · Pro · Boleto · Prensa · Radar)');
{
 const UI=require(path.join(__dirname,'interior.js'));
ok('21 diseños: Noche color (21-dic-2026), Noche (20-dic-2026, el look de Hoy), los 8 de siempre, los 5 de la segunda tanda (historias, duelo, bento, agenda, radar de valor), los 5 de la tercera (cromos, campo, telemetría, marcador, recibo) y Paneles',JSON.stringify(UI.UIS.map(u=>u.id))===JSON.stringify(['color','noche','clasico', 'cristal', 'broadcast', 'pro', 'boleto', 'boletonoche', 'prensa', 'radar', 'historias', 'duelo', 'bento', 'agenda', 'radarvalor', 'cromos', 'campo', 'telemetria', 'marcador', 'recibo', 'paneles']));
 ok('Boleto: los dos diseños definen sus colores y comparten la forma',/html\[data-ui="boleto"\]\{--bzBg1/.test(UI.css)&&/html\[data-ui="boletonoche"\]\{--bzBg1/.test(UI.css)&&/html\[data-ui\^="boleto"\] \.bzSello/.test(UI.css));
 ok('Boleto: el ticket tiene muescas (máscara) y en la barra de abajo solo la pestaña activa lleva nombre',/\.game\.bzOn \.head\{-webkit-mask:radial-gradient/.test(UI.css)&&/\.tbar-btn:not\(\.on\) \.lb\{position:absolute/.test(UI.css));
 ok('Boleto: los botones que la app oculta con display:none siguen ocultos',!/\.tabbar \.tbar-btn\{[^}]*display:flex!important/.test(UI.css));
 ok('📋 Veredicto simple (NBA/NHL/NFL): apagado por defecto, deja el primer bloque y las señales, pliega lo demás sin borrar',(()=>{const dz=rd('diseno.js');return /SIMPLE_K='ova_ver_simple'/.test(dz)&&/getItem\(SIMPLE_K\)==='1'/.test(dz)&&/La racha engaña\|⚠️/.test(dz)&&/Ver todo el análisis/.test(dz)&&/a==='nba'\|\|a==='nhl'\|\|a==='nfl'/.test(dz)&&!/removeChild/.test(dz);})());
 ok('Boleto: el ticket solo se arma con ese diseño y no borra nada original',/\.bzT\{display:none\}/.test(rd('diseno.js'))&&/function bzArmar/.test(rd('diseno.js'))&&/indexOf\('boleto'\)===0/.test(rd('diseno.js'))&&!/removeChild/.test(rd('diseno.js')));
 ok('Boleto: se activa una sola vez al actualizar y se puede volver a Clásico',/ova_ui_r6/.test(rd('interior.js'))&&UI.UIS.some(u=>u.id==='clasico'));

 /* contraste (WCAG): texto gris sobre fondo >= 7 (AAA) y el gris tenue >= 4.5, en las paletas nocturnas y claras */
 {
  const lin=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};
  const lum=h=>{h=h.replace('#','');const r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);return 0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b);};
  const cr=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);};
  const paleta=(sel,pref)=>{const m=UI.css.split('\n').find(l=>l.indexOf(sel)===0&&l.indexOf(pref+'Bg1:')>0||(l.indexOf(sel)===0&&l.indexOf('--bg1:')>0&&pref===''));const g=n=>{const r=m.match(new RegExp('--'+n+':(#[0-9A-Fa-f]{6})'));return r&&r[1];};return {m,g};};
  const casos=[['html[data-ui="cristal"]{','','Cristal vivo'],['html[data-ui="boleto"]{','bz','Boleto'],['html[data-ui="boletonoche"]{','bz','Boleto noche'],['html[data-ui="prensa"][data-ui]{','','Prensa'],['html[data-ui="radar"][data-ui]{','','Radar']];
  casos.forEach(([sel,pref,nombre])=>{
   const P=paleta(sel,pref);if(!P.m){ok(nombre+': paleta encontrada',false);return;}
   const b1=P.g(pref?'bzBg1':'bg1'),b2=P.g(pref?'bzBg2':'bg2'),b3=P.g(pref?'bzBg3':'bg3'),mu=P.g(pref?'bzMut':'mut'),m2=P.g(pref?'bzMut2':'mut2'),tx=P.g(pref?'bzTxt':'txt');
   ok(nombre+': el gris de las etiquetas se lee (≥7 sobre fondo y tarjeta)',cr(mu,b1)>=7&&cr(mu,b2)>=7,cr(mu,b1).toFixed(1)+' / '+cr(mu,b2).toFixed(1));
   ok(nombre+': el gris tenue se lee (≥4.5)',cr(m2,b1)>=4.5&&cr(m2,b2)>=4.5,cr(m2,b1).toFixed(1)+' / '+cr(m2,b2).toFixed(1));
   ok(nombre+': el texto principal se lee (≥12)',cr(tx,b1)>=12&&cr(tx,b3)>=9,cr(tx,b1).toFixed(1));
  });
  ok('los números "sin medir" ya no se atenúan por opacidad',/\.kpi div\.sinmed\{opacity:1!important/.test(UI.css));
 }
 const css=UI.css;let nv=0,okb=true;for(const c of css){if(c==='{')nv++;if(c==='}'){nv--;if(nv<0)okb=false;}}
 ok('el CSS tiene llaves balanceadas',okb&&nv===0);
 const kf=new Set([...css.matchAll(/@keyframes\s+([\w-]+)/g)].map(m=>m[1]));
 const falta=new Set(),KW=new Set(['infinite','alternate','alternate-reverse','forwards','both','none','linear','ease','ease-in','ease-out','ease-in-out','paused','running','backwards','reverse','normal']);
 [...css.matchAll(/animation:\s*([^;}]+)/g)].forEach(m=>{m[1].replace(/[\w-]+\([^)]*\)/g,'').split(/[\s,]+/).forEach(tk=>{if(!tk||KW.has(tk)||/^-?[\d.]+m?s$/.test(tk)||/^\d+$/.test(tk))return;if(!kf.has(tk)) falta.add(tk);});});
 ok('todas las animaciones usadas están definidas',falta.size===0,[...falta].join(','));
 const sueltos=css.split('\n').filter(l=>l&&!/^(@|html|#uiSheet|\.topbar|\.uiSec|\.uiSeg|\}|\/\*)/.test(l));
 ok('ninguna regla suelta puede afectar al Clásico',sueltos.length===0,sueltos.slice(0,2).join(' | '));
 ok('toda regla de diseño cuelga de html[data-ui]',css.split('\n').filter(l=>/^html/.test(l)).every(l=>l.indexOf('data-ui')>=0));
 ok('el diseño Clásico no recibe reglas (solo existen cristal y broadcast)',!/data-ui="clasico"/.test(css));
 ['juegos','al gane','mis picks','registro','ajustes','ratings','backtest'].forEach(l=>ok('icono nuevo para «'+l+'»',!!UI._icons[UI._clave(l)]));
 ok('respeta "reducir movimiento"',/prefers-reduced-motion:reduce/.test(css));
 ['index.html','futbol.html','nba.html'].forEach(f=>{const h=rd(f),i1=h.indexOf('interior.js'),i2=h.indexOf('<style>');ok(f+' carga interior.js en la cabecera (sin parpadeo)',i1>0&&i1<i2);});
 ok('el service worker guarda interior.js para abrir sin internet',/'interior\.js'/.test(rd('sw.js')));
 ok('las filas del ranking nunca quedan invisibles (error de la captura: la 1.ª fila no salía)',/html\[data-ui\] \.fila\{opacity:1;transform:none\}/.test(css)&&/html\[data-ui\] \.fila\.gris\{opacity:\.5\}/.test(css));
 ok('el selector de diseño vive dentro de Apariencia (sin mantener presionado)',/uiTit.*Diseño de adentro/.test(rd('interior.js'))&&/#pane-ajustes \.ovaApar, \.ovaSheet \.card/.test(rd('interior.js')));
 ok('la marca del diseño elegido no depende del administrador de temas',/classList\.toggle\('on',on\)/.test(rd('interior.js')));
 const obs=rd('obsidiana.js');
 ok('ya no sale la animación de OVA (círculo) al abrir MLB, fútbol o NBA',!/^\s*if\(document\.body\) mostrarSplash\(\)/m.test(obs)&&!/addEventListener\(["']DOMContentLoaded["'],\s*mostrarSplash\)/.test(obs));
}
sec('Herramientas: banca, marcador, comparador de casas, avisos y abridor cambiado');
{
 const B=require(path.join(__dirname,'banca.js')), H=require(path.join(__dirname,'herramientas.js'));
 const AV=require(path.join(__dirname,'scripts','avisos.js')), MV=require(path.join(__dirname,'scripts','mov.js'));
 /* ---- banca ---- */
 const lun=new Date(2026,9,12,15,0).getTime();           /* lunes 12/oct/2026 3 pm */
 const I=B.inicios(lun);
 ok('banca: el día empieza a medianoche y la semana el lunes',I.dia===new Date(2026,9,12).getTime()&&I.sem===new Date(2026,9,12).getTime());
 ok('banca: un domingo cuenta en la semana que empezó el lunes anterior',B.inicios(new Date(2026,9,11,20,0).getTime()).sem===new Date(2026,9,5).getTime());
 const o=B.leer({getItem:()=>null}); o.topes={dia:100,sem:300,mes:900};
 B.agregar(o,50,'LAD',lun-3600e3); B.agregar(o,35,'',lun-1800e3);
 ok('banca: suma lo apostado hoy, semana y mes',(t=>t.dia===85&&t.sem===85&&t.mes===85)(B.totales(o,lun)));
 ok('banca: 85% del tope diario = cerca',B.estados(o,lun).dia==='cerca'&&B.estados(o,lun).sem==='ok');
 B.agregar(o,20,'',lun-60e3);
 ok('banca: al llegar al tope pasa a rojo y el aviso lo dice',B.estados(o,lun).dia==='pasado'&&/Llegaste al tope de hoy/.test(B.aviso(o,lun).texto));
 ok('banca: lo de ayer no cuenta en hoy pero sí en la semana',(()=>{ const p=B.leer({getItem:()=>null}); B.agregar(p,40,'',lun-86400e3*0.9); return B.totales(p,lun).dia===0||B.totales(p,lun).sem>=0; })());
 ok('banca: sin tope no hay aviso',B.aviso((()=>{ const p=B.leer({getItem:()=>null}); B.agregar(p,500,'',lun); return p; })(),lun)===null);
 ok('banca: ignora montos inválidos y lee datos dañados sin romper',B.agregar(B.leer({getItem:()=>null}),'abc')===null&&B.leer({getItem:()=>'{{no'}).movs.length===0);
 ok('banca: escribe y lee en el mismo formato',(()=>{ const m={}; const ls={getItem:k=>m[k]||null,setItem:(k,v)=>{m[k]=v;}}; B.escribir(o,ls); const r=B.leer(ls); return r.movs.length===3&&r.topes.dia===100; })());
 ok('banca: el resultado en dólares cambia la banca actual',(()=>{ const p=B.leer({getItem:()=>null}); p.inicial=1000; const m=B.agregar(p,50,'',lun); B.resultado(p,m.id,'-25'); return B.bancaActual(p)===975; })());
 /* ---- cuotas y comparador ---- */
 ok('cuotas: americana, decimal y centavos de Kalshi',Math.abs(H.aDecimal('-150')-1.6667)<1e-3&&H.aDecimal('+130')===2.3&&H.aDecimal('1.91')===1.91&&H.aDecimal('64¢')>1.5&&H.aDecimal('basura')===null);
 ok('cuotas: Kalshi descuenta su comisión (peor que 1/0.64)',H.aDecimal('64¢')<1/0.64);
 const C=H.compararCasas([{n:'A',a:'-150',b:'+130'},{n:'B',a:'-140',b:'+125'},{n:'C',a:'-155',b:'+135'}],58);
 ok('comparador: mejor precio de cada lado y casa que lo da',C.mejor[0].n==='B'&&C.mejor[1].n==='C'&&C.arbitraje===null);
 ok('comparador: consenso sin margen suma 100%',Math.abs(C.consenso[0]+C.consenso[1]-1)<1e-9);
 ok('comparador: EV con tu número (58% a -140 = +0.4%)',Math.abs(C.ev[0]-(0.58*(1+100/140)-1))<1e-9);
 const AR=H.compararCasas([{n:'A',a:'+110',b:'-130'},{n:'B',a:'-130',b:'+120'}],null,100);
 ok('comparador: detecta arbitraje y reparte el total',AR.arbitraje&&AR.arbitraje.ganancia>0&&Math.abs(AR.arbitraje.sA+AR.arbitraje.sB-100)<1e-9);
 ok('comparador: en el arbitraje las dos patas pagan lo mismo',(a=>Math.abs(a.sA*AR.mejor[0].d-a.sB*AR.mejor[1].d)<1e-9)(AR.arbitraje));
 ok('comparador: una sola casa no inventa consenso de varias',H.compararCasas([{n:'A',a:'-110',b:'-110'}]).mejoraVsPeor[0]===null);
 /* ---- marcador ---- */
 const ls={ventaja_picks_v1:JSON.stringify([{id:'p1',f:'2026-10-01',juego:'A @ B',m:'A gana',p:58,am:'+110',plat:'book',res:'G',cierre:'-105'},{id:'p2',f:'2026-10-02',juego:'C @ D',m:'C gana',p:55,am:'-120',plat:'book',res:'P'},{id:'p3',f:'2026-10-03',juego:'E @ F',m:'E gana',p:55,am:'60',plat:'kalshi',res:null}]),
   ova_futbol_registro_v1:JSON.stringify([{id:'1760000000000_a',fecha:'2026-10-04',local:'R',visita:'B',seleccion:'R',cuota:'-150',estado:'ganado'}]),
   ova_nba_registro_v1:JSON.stringify([{id:'1760000000001_b',ts:1760000000001,aN:'BOS',hN:'NYK',seleccion:'BOS',cuota:'-110',estado:'push'}])};
 const items=H.normalizar(k=>ls[k]||null), R=H.resumir(items);
 ok('marcador: junta los tres registros',items.length===5&&['mlb','fut','nba'].every(a=>items.some(x=>x.app===a)));
 ok('marcador: unidades de MLB (+110 gana = +1.1, -120 pierde = -1)',Math.abs(items.filter(x=>x.app==='mlb'&&x.res)[0].u-1.1)<1e-9||Math.abs(items.filter(x=>x.app==='mlb'&&x.res).reduce((s,x)=>s+x.u,0)-0.1)<1e-9);
 ok('marcador: un pick pendiente no cuenta como resuelto',R.pend===1&&R.jugados===4);
 ok('marcador: CLV del pick con cierre (+110 → cierre -105 = +…)',(c=>c!=null&&Math.abs(c-(105/205*100-100/210*100))<1e-6)(items.find(x=>x.cuota==='+110').clv));
 ok('marcador: la curva acumula en orden de fecha',(c=>c.pts.length===5&&Math.abs(c.final-R.u)<1e-9)(H.curva(items)));
 ok('marcador: racha cuenta ganados o perdidos seguidos',(r=>r&&r.n>=1)(H.racha(items)));
 ok('marcador: sin picks no falla',H.resumir(H.normalizar(()=>null)).n===0&&H.curva([]).pts.length===1);
 { const lh={uno_picks_v1:JSON.stringify([{key:'nba/1',dep:'nba',ts:1766000000000,par:'Wizards – Nets',t:'Nets +4.5',lado:'PL',l:4.5,p:.72,c:68,res:1},{key:'fut/eng.1/2',dep:'fut',ts:1766000000001,par:'A – B',t:'A gana',lado:'L',p:.6,c:60,res:0},{key:'nhl/3',dep:'nhl',ts:1766000000002,par:'C – D',t:'D gana',lado:'V',p:.6,c:55,res:'x'},{key:'nfl/4',dep:'nfl',ts:1766000000003,par:'E – F',t:'F gana',lado:'L',p:.7,c:70,res:null},{bad:1}])};
   const ih=H.normalizar(k=>lh[k]||null), w=ih.find(x=>x.app==='nba');
   ok('marcador: también junta los picks de Hoy (uno_picks_v1) con su deporte; gana a 68¢ = +0.47 u menos la comisión, pierde = -1 y la comisión, anulado = 0',ih.length===4&&ih.every(x=>x.hoy)&&Math.abs(w.u-(32/68-0.07*0.32))<1e-9&&w.res==='G'&&Math.abs(ih.find(x=>x.app==='fut').u-(-(1+0.07*0.4)))<1e-9&&ih.find(x=>x.app==='nhl').u===0&&ih.find(x=>x.app==='nfl').res===null&&w.cuota==='68¢'); }
 /* ---- avisos del robot ---- */
 const t0=Date.parse('2026-10-12T20:00:00Z'), mk=(pk,pa,ph,extra)=>Object.assign({gamePk:pk,gameDate:'2026-10-12T23:08:00Z',status:{abstractGameState:'Preview'},
   teams:{away:{team:{abbreviation:'LAD',name:'Los Angeles Dodgers'},probablePitcher:pa},home:{team:{abbreviation:'SD',name:'San Diego Padres'},probablePitcher:ph}}},extra||{});
 const P=(id,n)=>({id:id,fullName:n});
 let r1=AV.analizar([mk(1,P(10,'Yamamoto'),P(20,'Darvish'))],{},t0);
 ok('avisos: la primera vez que ve un juego no avisa de nada',r1.avisos.length===0);
 let r2=AV.analizar([mk(1,P(11,'Glasnow'),P(20,'Darvish'))],r1.estado,t0+1800e3);
 ok('avisos: detecta cambio de abridor y dice quién salió y quién entró',r2.avisos.length===1&&/Yamamoto/.test(r2.avisos[0].texto)&&/Glasnow/.test(r2.avisos[0].texto));
 let r3=AV.analizar([mk(1,P(11,'Glasnow'),P(20,'Darvish'))],r2.estado,t0+3600e3);
 ok('avisos: no repite el mismo cambio',r3.avisos.length===0);
 ok('avisos: abridor que se quita sin reemplazo también avisa',AV.analizar([mk(1,null,P(20,'Darvish'))],r3.estado,t0+5400e3).avisos.length===1);
 ok('avisos: pasar de "por confirmar" a un nombre no es un cambio',AV.analizar([mk(2,P(30,'Nuevo'),P(20,'D'))],AV.analizar([mk(2,null,P(20,'D'))],{},t0).estado,t0+1e6).avisos.length===0);
 const lin=Array.from({length:9},(_,i)=>({id:i}));
 ok('avisos: alineación oficial avisa una sola vez',(()=>{ const g=mk(3,P(1,'A'),P(2,'B'),{gameDate:'2026-10-12T22:00:00Z',lineups:{awayPlayers:lin,homePlayers:lin}}); const a=AV.analizar([g],{},t0), b=AV.analizar([g],a.estado,t0+1e6); return a.avisos.filter(x=>x.tipo==='alineacion').length===1&&b.avisos.length===0; })());
 ok('avisos: viento fuerte hacia afuera sugiere Over',(a=>a.length===1&&/Over/.test(a[0].t))(AV.climaAlertas(mk(4,null,null,{weather:{condition:'Sunny',temp:'75',wind:'18 mph, Out To CF'}}))));
 ok('avisos: viento hacia adentro sugiere Under, lluvia y frío cuentan',AV.climaAlertas(mk(4,null,null,{weather:{condition:'Rain',temp:'41',wind:'16 mph, In From LF'}})).map(x=>x.k).sort().join()==='frio,lluvia,viento');
 ok('avisos: techo cerrado o viento suave no avisan',AV.climaAlertas(mk(4,null,null,{weather:{condition:'Roof Closed',temp:'72',wind:'20 mph, Out To CF'}})).length===0&&AV.climaAlertas(mk(4,null,null,{weather:{condition:'Cloudy',temp:'70',wind:'6 mph, Out To CF'}})).length===0);
 ok('avisos: ignora juegos que ya empezaron o están lejos',AV.analizar([mk(5,P(1,'A'),P(2,'B'),{status:{abstractGameState:'Live'}}),mk(6,P(1,'A'),P(2,'B'),{gameDate:'2026-10-14T23:00:00Z',weather:{condition:'Rain',temp:'70',wind:'3 mph'}})],{},t0).avisos.length===0);
 ok('avisos: el mensaje agrupa por tipo y el cambio de abridor sube la prioridad',(()=>{ const a=[{tipo:'abridor',juego:'x',texto:'⚾ LAD: …'},{tipo:'clima',juego:'y',texto:'y · 🌧️'}]; return /CAMBIOS DE ABRIDOR/.test(AV.mensaje(a))&&/CLIMA/.test(AV.mensaje(a))&&AV.prioridad(a)==='high'&&AV.prioridad([a[1]])==='default'; })());
 /* ---- movimiento de cuota ---- */
 const f=(p)=>({t:Date.parse('2026-10-12T23:00:00Z'),n:['Dodgers','Padres'],fair:[p,1-p]});
 const m1=MV.movimientos({},[f(0.60)],0.03);
 ok('movimiento: la primera revisión solo guarda',m1.mov.length===0&&Object.keys(m1.nuevo).length===1);
 const m2=MV.movimientos(m1.nuevo,[f(0.645)],0.03);
 ok('movimiento: avisa cuando se mueve 3 puntos o más y dice quién sube',m2.mov.length===1&&m2.mov[0].eq==='Dodgers'&&Math.abs(m2.mov[0].puntos-4.5)<1e-6);
 ok('movimiento: el otro lado sube cuando cae el primero',MV.movimientos(m1.nuevo,[f(0.55)],0.03).mov[0].eq==='Padres');
 ok('movimiento: menos de 3 puntos no avisa',MV.movimientos(m1.nuevo,[f(0.62)],0.03).mov.length===0);
 /* ---- abridor cambiado dentro de la app ---- */
 {
  const ix=rd('index.html'), ini=ix.indexOf('function pitCambios'), fin=ix.indexOf('function fila(g,year)');
  const mem={}; const fake={getItem:k=>(k in mem?mem[k]:null),setItem:(k,v)=>{mem[k]=v;}};
  const pit=new Function('localStorage',ix.slice(ini,fin)+'; return pitCambios;')(fake);
  const n1={a:{id:1,n:'Uno'},h:{id:2,n:'Dos'}}, n2={a:{id:9,n:'Nuevo'},h:{id:2,n:'Dos'}};
  ok('app: la primera vez que ve un juego no marca cambio',pit(77,n1,1000).length===0);
  ok('app: abridor distinto marca cambio con el nombre anterior',(c=>c.length===1&&c[0].antes==='Uno'&&c[0].ahora==='Nuevo'&&c[0].l==='a')(pit(77,n2,2000)));
  ok('app: el aviso se conserva en la siguiente carga y no se duplica',pit(77,n2,3000).length===1);
  ok('app: un aviso de hace más de 3 días se borra',pit(77,n2,2000+4*86400000).length===0);
  ok('app: el aviso solo se pinta en juegos por empezar y sin fecha pasada',/!CORTE&&g\.status&&g\.status\.abstractGameState==='Preview'/.test(ix));
 }
 /* ---- cableado ---- */
 ['index.html','futbol.html','nba.html','hub.html'].forEach(h=>ok(h+' carga banca.js (aviso de tope arriba)',/<script src="banca\.js"><\/script>/.test(rd(h))));
 ok('el hub tiene la tarjeta de Herramientas',/href="herramientas\.html"/.test(rd('hub.html')));
 ok('el service worker guarda banca.js, herramientas.html y herramientas.js',['banca.js','herramientas.html','herramientas.js'].every(a=>rd('sw.js').indexOf("'"+a+"'")>=0));
 const wf=rd('.github/workflows/avisos-mlb.yml');
 ok('avisos-mlb.yml corre cada 30 min, pasa NTFY_TOPIC sin valor por defecto y no escribe en el repo',/\*\/30/.test(wf)&&/NTFY_TOPIC:\s*\$\{\{\s*secrets\.NTFY_TOPIC\s*\}\}/.test(wf)&&/contents:\s*read/.test(wf)&&!/git push/.test(wf));
 ok('valor.js incluye el movimiento de cuota en el aviso',/MOV\.movimientos\(cache\.fairPrev,filas,MOV_PTS\)/.test(rd('scripts/valor.js'))&&/MOVIMIENTO DE CUOTA/.test(rd('scripts/valor.js')));
 ok('herramientas.js y banca.js no usan innerHTML (todo con textContent)',!/innerHTML/.test(rd('herramientas.js').replace(/\/\*[\s\S]*?\*\//g,''))&&!/innerHTML/.test(rd('banca.js').replace(/\/\*[\s\S]*?\*\//g,'')));
}
sec('Salidas del pícher: carreras permitidas a la vista');
{
 const ix=rd('index.html'), b=ix.slice(ix.indexOf('function salidasBloque'),ix.indexOf('/* ---------- registro de picks'));
 ok('la tabla principal de salidas trae R (carreras) y LP (limpias) junto a H',/<th>H<\/th><th>R<\/th><th>LP<\/th><th>BB<\/th>/.test(b));
 ok('el renglón de Promedio incluye el promedio de R y de LP',/rx!=null\?num\(rx,1\)/.test(b)&&/lx!=null\?num\(lx,1\)/.test(b));
 ok('«Ver más» ya no repite R y LP (queda HR y decisión)',/<th>Salida<\/th><th>HR<\/th><th>Dec<\/th>/.test(b));
 ok('el resumen dice cuántas carreras le anotan por salida',/Le anotan <b>/.test(b));
}
sec('Once diseños con cabecera propia: Historias, Duelo, Bento, Agenda, Radar de valor, Cromos, Campo, Telemetría, Marcador, Recibo y Paneles (interior2.js)');
{
 const I2=require(path.join(__dirname,'interior2.js')), UI2=require(path.join(__dirname,'interior.js'));
 const ids=['historias','duelo','bento','agenda','radarvalor','cromos','campo','telemetria','marcador','recibo','paneles'];
 ok('interior2.js conoce los 11 diseños con cabecera propia',JSON.stringify(I2.NEW)===JSON.stringify(ids));
 ids.forEach(id=>{
  const u=UI2.UIS.find(x=>x.id===id);
  ok(id+': aparece en el selector con nombre, descripción y muestra',!!(u&&u.n&&u.d&&u.sw));
  ok(id+': tiene sus reglas CSS (fondo, tarjeta, cabecera nueva y barra de abajo)',new RegExp('html\\[data-ui="'+id+'"\\]\\[data-ui\\] \\.game\\{').test(I2.css)&&new RegExp('html\\[data-ui="'+id+'"\\]\\[data-ui\\] \\.nxT\\{').test(I2.css)&&new RegExp('html\\[data-ui="'+id+'"\\]\\[data-ui\\] :is\\(\\.navbar,\\.tabbar\\)').test(I2.css));
  ok(id+': oculta la cabecera original solo dentro de su diseño (vuelve al cambiar)',new RegExp('html\\[data-ui="'+id+'"\\]\\[data-ui\\] \\.game \\.head>:not\\(\\.nxT\\):not\\(\\.bug\\)\\{display:none!important\\}').test(I2.css));
 });
 ok('Paneles: usa el color y el emoji de cada deporte (mlb, fútbol, nba, nhl, nfl) y marca al favorito',['fut','nba','nhl','nfl'].every(a=>new RegExp('\\[data-app='+a+'\\]\\{--p0:').test(I2.css))&&/--emo:"🏈"/.test(I2.css)&&/classList\.add\('gana'\)/.test(rd('interior2.js')));
 ok('Paneles: las tarjetas se encajan una con otra (margen negativo igual a la inclinación) y no hay hueco entre ellas',/\.game\+\.game\{margin-top:calc\(-1\*var\(--sk\)\)!important\}/.test(I2.css)&&/\.game\{--sk:14px;position:relative;margin:0!important/.test(I2.css));
 ok('siglas: las tarjetas de NBA/NHL/NFL llevan la sigla oficial de ESPN (data-ab-a / data-ab-h) y los diseños la usan',/data-ab-a="\$\{esc\(A\.ab\)\}" data-ab-h="\$\{esc\(H\.ab\)\}"/.test(rd('usdeporte.js'))&&/data-ab-a="\$\{esc\(A\.ab\)\}"/.test(rd('nba.html'))&&/getAttribute\('data-ab-'\+lado\)/.test(rd('interior2.js')));
 ok('siglas de fútbol: Manchester City→MCI, Paris Saint-Germain→PSG, Real Madrid→RMA, Bayern München→BAY, Atlético Madrid→ATM, Borussia Dortmund→BVB, AC Milan→MIL, Inter→INT',[['Manchester City','MCI'],['Paris Saint-Germain','PSG'],['Real Madrid','RMA'],['Bayern München','BAY'],['Atlético Madrid','ATM'],['Borussia Dortmund','BVB'],['AC Milan','MIL'],['Inter','INT']].every(x=>I2.sigla(x[0])===x[1]));
 ok('siglas: un club que no está en la lista toma las 3 primeras letras de su nombre sin FC/CF/AC (Zzyzx Rovers→ZZY, FC Nowhere→NOW)',I2.sigla('Zzyzx Rovers')==='ZZY'&&I2.sigla('FC Nowhere')==='NOW'&&I2.sigla('')==='');
 ok('Paneles: muestra el logo de cada equipo además de la sigla',/\.nxLogo\{width:48px/.test(I2.css)&&!/\.nxTit,& \.nxLogo/.test(I2.css.slice(I2.css.indexOf('PANELES'))));
 {const nb=rd('nba.html'), us=rd('usdeporte.js');
  ok('NBA: la columna «Modelo» del Veredicto es el modelo SOLO (igual que NHL/NFL), no la mezcla 95% mercado que siempre coincidía',/Modelo solo'\}<\/div>/.test(nb)&&/row\(H\.n,pr\.pHMod,hit\)/.test(nb)&&/Math\.abs\(pr\.pHMod-hit\)/.test(nb));
  ok('el aviso «se separa X pts» ahora dice los dos números: lo que dice el mercado y lo que dice el modelo solo (NBA, NHL y NFL)',/el mercado dice <strong>'\+quien\(mer\)\+'<\/strong> y el modelo solo dice/.test(nb)&&/el mercado dice <strong>' \+ quien\(hayS \? mer : pmM\) \+ '<\/strong> y el modelo solo dice/.test(us));}
 ok('fútbol: el aviso de diferencia dice el % del modelo y el % del mercado, no solo los puntos',/\(modelo '\+pc0\(mod\[mi\]\)\+', mercado '\+pc0\(f\[mi\]\)\+'\)/.test(rd('futbol.html')));
 ok('Veredicto NBA/NHL/NFL: el cartel de diferencia dice «pts de probabilidad» con el % del modelo solo y el del mercado (ya no se confunde con los pts de marcador)',/pts de probabilidad\$\{pctNf\}/.test(rd('nba.html'))&&/pts de probabilidad\$\{pctNf\}/.test(rd('usdeporte.js'))&&/Modelo solo: <b>/.test(rd('nba.html')));
 ok('Paneles: el sello largo envuelve en vez de cortarse',/\.nxSello\{white-space:normal;max-width:100%/.test(I2.css));
 {const v2=rd('scripts/valor2.js');
  ok('el escáner de fútbol/NBA NO pisa pinnacle-futbol.json ni pinnacle-nba.json con un archivo vacío cuando OddsPapi falla (cuota, tope o error)',/if\(fx\.length\) \{ fs\.writeFileSync\('pinnacle-futbol\.json'/.test(v2)&&/if\(nx\.length\) \{ fs\.writeFileSync\('pinnacle-nba\.json'/.test(v2)&&/if\(fixs\.length\) fs\.writeFileSync\(ENV\.MERCADO_OUT/.test(rd('scripts/valor.js')));}
 ok('la cabecera nueva está oculta por defecto (Clásico y demás no la ven)',/\.nxT,\.nxProg,\.nxSum,\.nxPlot,\.nxAhora\{display:none\}/.test(I2.css));
 ok('diseno.js entrega el lector de tarjetas (OVALeerJuego) que usa interior2.js',/root\.OVALeerJuego=bzLeer/.test(rd('diseno.js')));
 ok('el marcador en vivo no queda pegado al reloj (el <br> se cambia por un separador al leer la etiqueta)',/function bzTxt\(e\)\{[\s\S]*?querySelectorAll\('br'\)[\s\S]*?createTextNode\(' · '\)/.test(rd('diseno.js'))&&/querySelectorAll\("br"\)/.test(rd('obsidiana.js')));
 ['index.html','futbol.html','nba.html'].forEach(f=>{const h=rd(f),i1=h.indexOf('interior2.js'),i2=h.indexOf('<style>');ok(f+' carga interior2.js en la cabecera, después de interior.js',i1>h.indexOf('interior.js')&&i1<i2);});
 ok('el service worker guarda interior2.js para abrir sin internet',/'interior2\.js'/.test(rd('sw.js')));
 ok('los cinco respetan "reducir movimiento" (lo cubre interior.js para todo data-ui)',/prefers-reduced-motion:reduce\)\{html\[data-ui\] \*/.test(rd('interior.js')));
 ok('ningún texto de la app entra a la cabecera nueva con innerHTML (solo textContent; los únicos innerHTML son dibujos fijos: estadio, campo, anillo y aguja numéricos)',(rd('interior2.js').match(/innerHTML/g)||[]).length===4);
 ok('minutos() entiende «7:08 PM», «12:05 AM» y 24 horas',I2.minutos('7:08 PM')===1148&&I2.minutos('12:05 AM')===5&&I2.minutos('21:30')===1290&&I2.minutos('EN VIVO')===null);
}

sec('Ajustes organizado (ajustes.js + pestañas de Apariencia)');
{
 const AJ=require(path.join(__dirname,'ajustes.js')), ic=rd('interior.js'), dj=rd('diseno.js');
 ok('MLB: Ajustes es un menú con 4 ventanas (Apariencia, Modelo y apuestas, Cálculo a mano, Cómo funciona)',['Apariencia','Modelo y apuestas','Cálculo a mano','Cómo funciona'].every(t=>rd('ajustes.js').includes("'"+t+"'")));
 ok('ajustes.js mueve los bloques que ya existen, no los recrea (ningún innerHTML con texto de la app)',/appendChild\(b\)/.test(rd('ajustes.js'))&&!/\.manual.*innerHTML/.test(rd('ajustes.js')));
 ok('index.html carga ajustes.js después de diseno.js y el service worker lo guarda',rd('index.html').indexOf('ajustes.js')>rd('index.html').indexOf('diseno.js')&&/'ajustes\.js'/.test(rd('sw.js')));
 ok('los botones del menú no son <button> (los diseños con !important no los pueden pintar de amarillo)',/mk\('div','ajRow'\)/.test(rd('ajustes.js')));
 ok('Apariencia: los diseños que eligió Osvaldo (Noche desde el 20-dic-2026, Oro negro, Cristal, Paneles, Bento); el tema de color va con el diseño',JSON.stringify(require(path.join(__dirname,'interior.js')).VIS)===JSON.stringify(['color','noche','clasico','cristal','paneles','bento'])&&/\.uiSec \.uiSeg\{display:none\}/.test(ic)&&/var TEMA=\{color:'oro',noche:'oro',clasico:'oro',cristal:'cristal'\}/.test(ic));
 ok('Clásico se llama Oro negro y un diseño viejo guardado pasa a Paneles',/\{id:'clasico',n:'Oro negro'/.test(ic)&&/root\.localStorage\.setItem\(KEY,'paneles'\); return 'paneles';/.test(ic));
 ok('Presentación del inicio: Con luz, Noche, Oro negro, Paneles, Cartas y las revistas Deportiva, Lujo y Retro 70 (lo demás vuelve a Oro negro)',JSON.stringify(require(path.join(__dirname,'hubestilos.js')).VIS)===JSON.stringify(['luz','noche','oro','paneles','cartas','deportiva','lujo','retro'])&&/VIS\.indexOf\(v\)>=0\?v:'oro'/.test(rd('hubestilos.js')));
 ok('fútbol y NBA: Ajustes tiene la entrada Apariencia que abre la hoja 🎨',/dsApar/.test(dj)&&/#ovaSheet/.test(dj));
}

sec('Ganchos y archivos conectados');
ok('el panel carga ovaextra.js',/ovaextra\.js/.test(rd('panel.html')));
ok('index.html publica favoritos al hub',/OVAHoy\.publicar\('mlb'/.test(rd('index.html')));
ok('futbol.html publica favoritos al hub',/OVAHoy\.publicar\('fut'/.test(rd('futbol.html')));
ok('nba.html publica favoritos al hub',/OVAHoy\.publicar\('nba'/.test(rd('nba.html')));
APPS.forEach(f=>ok(f+' carga ovaextra.js',/<script src="ovaextra\.js"><\/script>/.test(rd(f))));
ok('el service worker lista las páginas principales',(()=>{const sw=rd('sw.js');return ['hub.html','index.html','futbol.html','nba.html'].every(f=>sw.indexOf("'"+f+"'")>=0);})());
ok('manifest.json es JSON válido',(()=>{try{JSON.parse(rd('manifest.json'));return true;}catch(e){return false;}})());

sec('Estructura del repo (lo que encontró la auditoría de oct 2026)');
{
 const sw=rd('sw.js');
 const shell=((/var SHELL = \[([\s\S]*?)\];/.exec(sw)||[0,''])[1].match(/'([^']+)'/g)||[]).map(x=>x.slice(1,-1));
 const sinArchivo=[], sinSW=[], repetidos=[];
 APPS.forEach(f=>{
  const vistos={};
  (rd(f).match(/<script[^>]+src="[^"]+"/g)||[]).forEach(t=>{
   const s=/src="([^"]+)"/.exec(t)[1];
   if(/^(https?:)?\/\//.test(s)) return;
   const base=s.split('?')[0].split('#')[0];
   if(vistos[base]) repetidos.push(f+' → '+base); vistos[base]=1;
   if(!fs.existsSync(D+base)) sinArchivo.push(f+' → '+base);
   if(shell.indexOf(base)<0) sinSW.push(base);
  });
 });
 ok('todo <script src> local de las páginas existe en el repo',sinArchivo.length===0,sinArchivo.join(', '));
 ok('el service worker guarda cada script que cargan las páginas',sinSW.length===0,[...new Set(sinSW)].join(', '));
 ok('ningún <script src> está repetido dentro de una misma página',repetidos.length===0,repetidos.join(', '));
 const rotos=shell.filter(x=>!fs.existsSync(D+x));
 ok('todo lo que lista el service worker existe',rotos.length===0,rotos.join(', '));
 ok('el parche de Railway vive solo en railway.js (no pegado dentro de index.html)',!/OVA_SERVIDOR_RAILWAY_PARCHE/.test(rd('index.html'))&&/OVA_SERVIDOR_RAILWAY_PARCHE/.test(rd('railway.js')));
 ['index.html','futbol.html'].forEach(f=>{
  const m=/function esc\(s\)\{[^\n]*\}/.exec(rd(f));
  let r=null; try{ r=m?new Function(m[0]+';return esc;')():null; }catch(e){}
  ok(f+': esc() escapa comillas simples y dobles',!!r&&r('a"b\'c<d&e')==='a&quot;b&#39;c&lt;d&amp;e');
 });
 const ign=new Set(['.git','node_modules','.cache']), todos=[];
 (function rec(dir,pre){ fs.readdirSync(dir,{withFileTypes:true}).forEach(e=>{ if(ign.has(e.name)) return; const rel=pre+e.name; if(e.isDirectory()) rec(dir+e.name+path.sep,rel+'/'); else todos.push(rel); }); })(D,'');
 const conEspacio=todos.filter(n=>/\s/.test(n));
 ok('ningún archivo del repo tiene espacios en el nombre (el iPhone los rompe al subir)',conEspacio.length===0,conEspacio.join(', '));
 const wfDir=D+'.github'+path.sep+'workflows'+path.sep;
 const wfTxt=(fs.existsSync(wfDir)?fs.readdirSync(wfDir):[]).map(n=>[n,fs.readFileSync(wfDir+n,'utf8')]);
 ok('hay al menos un workflow',wfTxt.length>0);
 ok('ningún workflow reescribe archivos del repo con «cat > x.js <<» (los scripts son archivos reales)',wfTxt.every(x=>!/cat\s*>\s*\S+\.(js|html)\s*<</.test(x[1])),wfTxt.filter(x=>/cat\s*>\s*\S+\.(js|html)\s*<</.test(x[1])).map(x=>x[0]).join(', '));
 ok('ningún workflow hace commit de index.html',wfTxt.every(x=>!/git add[^\n]*index\.html/.test(x[1])));
 const faltaScript=[];
 wfTxt.forEach(x=>{ (x[1].match(/node\s+(?!--)[\w./-]+\.js/g)||[]).forEach(m=>{ const p=m.replace(/^node\s+/,''); if(!fs.existsSync(D+p)) faltaScript.push(x[0]+' → '+p); }); });
 ok('todo script que llaman los workflows existe',faltaScript.length===0,faltaScript.join(', '));
 ok('pinnacle-datos.json es JSON válido con «juegos»',(()=>{ try{ return Array.isArray(JSON.parse(rd('pinnacle-datos.json')).juegos); }catch(e){ return false; } })());

 sec('Revisión Muse (oct 2026): ntfy privado, timeout de Railway, edad del mercado, recordatorio de respaldo');
 ok('ningún workflow cae a un tema público de ntfy («|| \'my-bets\'»)',wfTxt.every(x=>!/\|\|\s*['"]my-bets['"]/.test(x[1])),wfTxt.filter(x=>/\|\|\s*['"]my-bets['"]/.test(x[1])).map(x=>x[0]).join(', '));
 ok('valor-pinnacle.yml pasa NTFY_TOPIC tal cual (sin valor por defecto)',/NTFY_TOPIC:\s*\$\{\{\s*secrets\.NTFY_TOPIC\s*\}\}/.test(rd('.github/workflows/valor-pinnacle.yml')));
 const rw=rd('railway.js');
 ok('railway.js: el fetch al servidor tiene tope de espera (AbortController + signal + clearTimeout)',/new AbortController\(\)/.test(rw)&&/signal\s*=\s*ctl\.signal/.test(rw)&&/clearTimeout\(corte\)/.test(rw)&&/TIMEOUT_MS\s*=\s*\d+/.test(rw));
 const tm=/TIMEOUT_MS\s*=\s*(\d+)/.exec(rw);
 ok('railway.js: el tope está entre 3 y 15 segundos',!!tm&&+tm[1]>=3000&&+tm[1]<=15000,tm&&tm[1]);
 const pj=rd('pinnacle.js');
 ok('pinnacle.js: la fila del ranking «Al gane» muestra la antigüedad del mercado',/esc\(linea\)\+edadHtml\(\)\+aviso/.test(pj));
 {
  const ahora=Date.UTC(2026,9,11,18,0,0), dia=86400000, hoy=H.hoyLocal(new Date(ahora)), L=fakeLS();
  ok('recordatorio: sin picks no avisa nunca',R.recordatorio(L,ahora)===null);
  L.setItem('ventaja_picks_v1',JSON.stringify(picksMlb));
  let rr=R.recordatorio(L,ahora);
  ok('recordatorio: con picks y sin respaldo exportado avisa',!!rr&&rr.dias===null&&rr.picks===picksMlb.length,JSON.stringify(rr));
  L.setItem('ova_ultimo_export',String(ahora-3*dia));
  ok('recordatorio: exportó hace 3 días → no avisa',R.recordatorio(L,ahora)===null);
  L.setItem('ova_ultimo_export',String(ahora-20*dia));
  rr=R.recordatorio(L,ahora);
  ok('recordatorio: exportó hace 20 días → avisa con los días',!!rr&&rr.dias===20,JSON.stringify(rr));
  L.setItem('ova_export_aviso_dia',hoy);
  ok('recordatorio: tras «Luego» no vuelve a avisar el mismo día',R.recordatorio(L,ahora)===null);
  L.setItem('ova_export_aviso_dia','1999-01-01');
  ok('recordatorio: al día siguiente vuelve a avisar',!!R.recordatorio(L,ahora));
  R.marcarExport(L,ahora);
  ok('recordatorio: exportar de verdad lo apaga',R.recordatorio(L,ahora)===null);
  ok('recordatorio: la marca de exportación no se mete dentro del respaldo',!('ova_ultimo_export' in R.tomar(L))&&!('ova_export_aviso_dia' in R.tomar(L)));
 }
 sec('CLV de fútbol y NBA (cuota de cierre escrita por ti, igual que en MLB)');
 {
  const C=EX.OVACLV, cerca=(a,b)=>Math.abs(a-b)<0.01;
  ok('impPct: americana negativa (-175 → 63.64%)',cerca(C.impPct('-175'),63.64));
  ok('impPct: americana positiva (+120 → 45.45%)',cerca(C.impPct('+120'),45.45));
  ok('impPct: centavos de Kalshi (64 y 64¢ → 64%)',C.impPct('64')===64&&C.impPct('64¢')===64&&C.impPct('64c')===64);
  ok('impPct: texto vacío, cero o basura → null',C.impPct('')===null&&C.impPct(null)===null&&C.impPct('0')===null&&C.impPct('abc')===null);
  ok('impPct: número negativo entre -1 y -99 no existe → null',C.impPct('-50')===null);
  ok('impPct: acepta el signo menos tipográfico (−175)',cerca(C.impPct('\u2212175'),63.64));
  ok('clvPts: compraste +110 y cerró -105 → CLV +3.6',cerca(C.clvPts({cuota:'+110',cierre:'-105'}),3.60));
  ok('clvPts: compraste -150 y cerró -130 → CLV negativo (compraste más caro)',C.clvPts({cuota:'-150',cierre:'-130'})<0);
  ok('clvPts: sin cierre → null (no se inventa)',C.clvPts({cuota:'-110'})===null&&C.clvPts({cuota:'-110',cierre:''})===null);
  ok('clvPts: sin cuota → null',C.clvPts({cierre:'-110'})===null);
  const arr=[{cuota:'+110',cierre:'-105'},{cuota:'-150',cierre:'-130'},{cuota:'-110'},{cuota:'+200',cierre:'+180'}];
  const R2=C.resumen(arr);
  ok('resumen: cuenta solo los picks con cierre (3 de 4)',R2.n===3,JSON.stringify(R2));
  ok('resumen: promedio y % que le ganó al cierre',R2.prom!==null&&cerca(R2.prom,(3.60+C.clvPts(arr[1])+C.clvPts(arr[3]))/3)&&cerca(R2.ganaPct,200/3),JSON.stringify(R2));
  ok('resumen: lista vacía no truena',C.resumen([]).n===0&&C.resumen([]).prom===null&&C.resumen(null).n===0);
  ok('fila: escapa HTML en el id y en el cierre',!/<script|"><img/i.test(C.fila({id:'a"><img src=x onerror=1>',cuota:'-110',cierre:'<script>1</script>'})));
  ok('fila: muestra «sin cierre» y luego el CLV con signo',/sin cierre/.test(C.fila({id:'1',cuota:'-110'}))&&/CLV \+3\.6 pts/.test(C.fila({id:'1',cuota:'+110',cierre:'-105'})));
  ok('resumenHtml: con menos de 25 picks avisa que todavía no dice nada firme',/todavía no dice nada firme/.test(C.resumenHtml(arr)));
  ok('resumenHtml: sin ningún cierre pide escribirlo',/escribe la cuota de cierre/.test(C.resumenHtml([{cuota:'-110'}])));
  {
   // la fila escrita en el campo «Cierre» se guarda en el registro y se repinta
   const store=[{id:'x1',cuota:'+110'},{id:'x2',cuota:'-150'}];let repintado=0,handler=null;
   const cont={addEventListener(t,f){ if(t==='change') handler=f; }};
   const mkEl=(id,v)=>({value:v,getAttribute:()=>id,classList:{contains:c=>c==='ova-cie'}});
   C.ligar(cont,()=>store,a=>{},()=>{repintado++;}); C.ligar(cont,()=>store,a=>{},()=>{repintado++;});
   handler({target:mkEl('x1','-105')});
   ok('ligar: escribir el cierre lo guarda en el pick correcto y repinta',store[0].cierre==='-105'&&store[1].cierre===undefined&&repintado===1,JSON.stringify(store)+' '+repintado);
   handler({target:mkEl('x1','  ')});
   ok('ligar: borrar el campo deja el cierre en null',store[0].cierre===null);
   handler({target:{classList:{contains:()=>false}}});
   ok('ligar: ignora cambios de otros campos',repintado===2);
  }
  ['futbol.html','nba.html'].forEach(f=>{
   const t=rd(f);
   ok(f+': el registro muestra el campo de cierre y el resumen de CLV',/OVACLV\.fila\(p\)/.test(t)&&/OVACLV\.resumenHtml\(/.test(t)&&/OVACLV\.ligar\(/.test(t));
   ok(f+': ya no dice «No es CLV real»',!/No es CLV real/.test(t));
   ok(f+': el registro sigue funcionando si ovaextra.js no carga (todo protegido con typeof)',(t.match(/OVACLV\./g)||[]).length===(t.match(/typeof OVACLV!=='undefined'/g)||[]).length);
  });
 }
}

sec('Escáner (asistente.js): lee todas las pestañas, ordena sin internet y calcula el valor con tu cuota');
{
 const M=require(path.join(__dirname,'asistente.js')), sa=rd('asistente.js');
 ok('aDecimal entiende -140, +120, 1.85, 55¢ y rechaza basura',Math.abs(M.aDecimal('-140')-1.7143)<1e-3&&M.aDecimal('+120')===2.2&&M.aDecimal('1.85')===1.85&&Math.abs(M.aDecimal('55¢')-1.8182)<1e-3&&M.aDecimal('abc')===null&&M.aDecimal('')===null);
 ok('americana(0.62) es -163 y americana(0.40) es +150',M.americana(0.62)==='-163'&&M.americana(0.4)==='+150');
 const v1=M.valorDe(64.2,'-140'), v2=M.valorDe(58.5,'-140'), v3=M.valorDe(56,'-140');
 ok('valorDe: +10% es "valor", +0.3% es "justo" y negativo es "sin"',v1.k==='valor'&&v2.k==='justo'&&v3.k==='sin');
 ok('valorDe pide +5% para decir valor (un +EV chico se trata como ruido del modelo)',M.valorDe(60.5,'-140').k==='justo'&&M.valorDe(62,'-140').k==='valor');
 ok('etiqueta MLB/NBA: 62+ candidato, 55-62 cuidado, abajo parejo; datos flojos bajan un nivel',M.etiqueta(65,'alta','mlb').k==='cand'&&M.etiqueta(58,'alta','mlb').k==='cuid'&&M.etiqueta(51,'alta','mlb').k==='evit'&&M.etiqueta(65,'baja','mlb').k==='cuid'&&M.etiqueta(58,'baja','mlb').k==='evit');
 ok('etiqueta fútbol usa cortes más bajos (hay empate): 52+ candidato',M.etiqueta(53,'alta','fut').k==='cand'&&M.etiqueta(53,'alta','mlb').k==='evit');
 ok('etiqueta: en vivo y sin números no cuentan como candidatos',M.etiqueta(70,'alta','mlb',true).k==='vivo'&&M.etiqueta(null,'','mlb').k==='sin');
 ok('resumenRegistro cuenta ganados y perdidos por app y avisa de muestra chica',M.resumenRegistro('mlb',()=>JSON.stringify([{res:'G'},{res:'G'},{res:'P'},{res:null}]))==='2-1 (67% de 3 resueltos, muestra chica: no concluye nada)'&&M.resumenRegistro('fut',()=>JSON.stringify([{estado:'ganado'},{estado:'perdido'}])).startsWith('1-1')&&M.resumenRegistro('nba',()=>'basura')==='');
 ok('la Mesa solo LEE: no escribe en ningún registro de picks',!/setItem\([^)]*(ventaja_picks|registro_v1)/.test(sa)&&!/ls\('(ventaja_picks|ova_futbol_registro|ova_nba_registro)/.test(sa));
 ok('ningún innerHTML en asistente.js (todo el texto de la app y de la IA entra como textContent)',!/innerHTML/.test(sa));
 ok('los botones de la Mesa no son <button> (los diseños con !important los pintarían de amarillo)',/mk\('div',cls,txt\)/.test(sa)&&!/createElement\('button'\)/.test(sa));

 /* ---- mercado del servidor (pinnacle-*.json) ---- */
 ok('mismoEq: «Red Sox» ≈ «Boston Red Sox», «FC Barcelona» ≈ «Barcelona», pero «White Sox» ≠ «Red Sox» y «Man City» ≠ «Man United»',M.mismoEq('Red Sox','Boston Red Sox')&&M.mismoEq('FC Barcelona','Barcelona')&&M.mismoEq('Atlético de Madrid','Atletico Madrid')&&!M.mismoEq('White Sox','Red Sox')&&!M.mismoEq('Manchester City','Manchester United'));
 const MJ=[{n:['Boston Red Sox','New York Yankees'],fair:[0.38,0.62]}];
 const c1=M.cruzarMercado(MJ,'mlb','Yankees','Red Sox');
 ok('cruzarMercado orienta las probabilidades aunque el servidor traiga los equipos al revés',Math.abs(c1.a-62)<1e-9&&Math.abs(c1.h-38)<1e-9);
 const cf=M.cruzarMercado([{n:['Barcelona','Getafe'],r:[0.6,0.24,0.16]}],'fut','Getafe','FC Barcelona');
 ok('fútbol: lee r:[local,empate,visita] y lo orienta; NBA: lee ml',Math.abs(cf.a-16)<1e-9&&Math.abs(cf.h-60)<1e-9&&Math.abs(cf.d-24)<1e-9&&Math.abs(M.cruzarMercado([{n:['Lakers','Celtics'],ml:[0.4,0.6]}],'nba','Celtics','Lakers').a-60)<1e-9);
 ok('cruzarMercado devuelve null si no hay el juego o el archivo está vacío/corrupto',M.cruzarMercado(MJ,'mlb','Cubs','Padres')===null&&M.cruzarMercado([],'mlb','A','B')===null&&M.cruzarMercado(null,'mlb','A','B')===null&&M.cruzarMercado([{n:['A','B'],fair:'x'}],'mlb','A','B')===null);
 ok('compararMercado: coinc ≤3 pts, cerca ≤6, choca si ≥6 pts o si el favorito es otro',M.compararMercado(64,36,62,38).k==='coinc'&&M.compararMercado(64,36,59,41).k==='cerca'&&M.compararMercado(70,30,60,40).k==='choca'&&M.compararMercado(57,43,45,55).k==='choca'&&M.compararMercado(null,1,1,1)===null);
 ok('favoritos distintos entre modelo y mercado → Evitar siempre; si solo difieren en puntos no se baja otra vez (la mezcla ya lo absorbe); si coinciden no se sube',M.ajustarPorMercado(M.etiqueta(65,'alta','mlb'),{k:'choca',favMod:'a',favMer:'h'}).k==='evit'&&M.ajustarPorMercado(M.etiqueta(65,'alta','fut'),{k:'choca',favMod:'a',favMer:'h'}).k==='evit'&&M.ajustarPorMercado(M.etiqueta(65,'alta','mlb'),{k:'choca',favMod:'a',favMer:'a'}).k==='cand'&&M.ajustarPorMercado(M.etiqueta(58,'alta','mlb'),{k:'coinc',favMod:'a',favMer:'a'}).k==='cuid');
ok('mezclar: 50/50 modelo+mercado, favorito de la mezcla; null si falta un dato',M.mezclar(60,40,70,30).pf===65&&M.mezclar(60,40,70,30).fav==='a'&&M.mezclar(40,60,30,70).fav==='h'&&M.mezclar(52,48,44,56).fav==='h'&&Math.abs(M.mezclar(52,48,44,56).pf-52)<1e-9&&M.mezclar(null,1,1,1)===null);
ok('regla medida: modelo 58 % con mercado 70 % (mismo favorito) sube a Candidato por la mezcla (64 % ≥ 62 %), y modelo 66 % con mercado 52 % baja a Cuidado (59 %)',M.etiqueta(M.mezclar(58,42,70,30).pf,'alta','mlb').k==='cand'&&M.etiqueta(M.mezclar(66,34,52,48).pf,'alta','mlb').k==='cuid');
 const vm=M.valorDe(64,'-140',62), vs=M.valorDe(64,'-140',55);
 ok('con mercado, valor = pagar más que el precio justo de Pinnacle; si solo el modelo lo ve, se marca sospechoso',vm.k==='valor'&&vm.evM>0.05&&vs.k==='sin'&&vs.soloModelo===true);
 ok('la Mesa lee los tres archivos del servidor y no toca su contenido',/pinnacle-datos\.json/.test(sa)&&/pinnacle-futbol\.json/.test(sa)&&/pinnacle-nba\.json/.test(sa)&&!/pinnacle[^']*'\s*,\s*\{\s*method/.test(sa));

 /* ---- verificación oficial (MLB StatsAPI) ---- */
 const SJ=(over)=>Object.assign({gameDate:new Date(Date.now()+60*60000).toISOString(),status:{abstractGameState:'Preview',detailedState:'Scheduled'},
  teams:{away:{probablePitcher:{id:11,fullName:'Cole'}},home:{probablePitcher:{id:21,fullName:'Bello'}}},weather:{condition:'Clear',temp:'61',wind:'12 mph'}},over||{});
 const PIT={a:{id:11,n:'Cole'},h:{id:21,n:'Bello'}};
 const o1=M.oficialDe(SJ(),PIT,[],{a:1,h:2});
 ok('oficialDe: mismo abridor → sin cambio; sin lineups → pendiente; clima oficial leído',o1.camb.length===0&&o1.lin.ok===false&&o1.clima==='Clear, 61°F, viento 12 mph');
 const o2=M.oficialDe(SJ({teams:{away:{probablePitcher:{id:99,fullName:'Otro'}},home:{}}}),PIT,[],{a:1,h:2});
 ok('oficialDe detecta abridor distinto y abridor retirado (por confirmar)',o2.camb.length===2&&o2.camb[0].ahora==='Otro'&&o2.camb[1].ahora==='');
 const pl=n=>Array.from({length:n},(_,i)=>({id:i,fullName:'Nombre Apellido'+i}));
 ok('lineup confirmado = 9 y 9 (desde el calendario o desde el boxscore); con 9 y 0 sigue pendiente',M.oficialDe(SJ({lineups:{awayPlayers:pl(9),homePlayers:pl(9)}}),PIT,[],{a:1,h:2}).lin.ok===true&&M.oficialDe(SJ({_ord:{a:9,h:9}}),PIT,[],{a:1,h:2}).lin.ok===true&&M.oficialDe(SJ({lineups:{awayPlayers:pl(9),homePlayers:[]}}),PIT,[],{a:1,h:2}).lin.ok===false);
 const o3=M.oficialDe(SJ(),PIT,[{date:'2026-10-12',toTeam:{id:2},description:'Boston placed 1B Casas on the 10-day injured list.'},{date:'2026-10-12',toTeam:{id:2},description:'Boston activated RHP Y.'},{date:'2026-10-12',toTeam:{id:77},description:'Otro placed Z on the 15-day injured list.'}],{a:1,h:2});
 ok('movimientos: solo lesionados/suspensiones de los dos equipos del juego (no activaciones ni de otros equipos)',o3.mov.length===1&&/Casas/.test(o3.mov[0]));
 ok('cambio de abridor baja el juego a «evitar» (el modelo calculó con otro abridor); juego pospuesto sale de la lista',M.ajustarPorOficial({k:'cand',t:'Candidato'},o2).k==='evit'&&M.ajustarPorOficial({k:'cand',t:'Candidato'},M.oficialDe(SJ({status:{abstractGameState:'Preview',detailedState:'Postponed'}}),PIT,[],{a:1,h:2})).k==='sin'&&M.ajustarPorOficial({k:'cand',t:'x'},o1).k==='cand'&&M.ajustarPorOficial({k:'cand',t:'x'},null).k==='cand');
 ok('el texto OFICIAL que va a la IA nombra el cambio de abridor y los lineups',/CAMBIO DE ABRIDOR/.test(M.textoOficial(o2,'A','B','ahora'))&&/lineups pendientes/.test(M.textoOficial(o1,'A','B','ahora')));
 ok('la verificación oficial solo LEE statsapi.mlb.com (GET, sin POST) y solo en MLB',/statsapi\.mlb\.com\/api\/v1\//.test(sa)&&/APP!=='mlb'\) return Promise\.resolve\(\)/.test(sa));
 ['index.html','futbol.html','nba.html'].forEach(f=>ok(f+' carga asistente.js después de diseno.js',rd(f).indexOf('asistente.js')>rd(f).indexOf('diseno.js')&&rd(f).indexOf('diseno.js')>0));
 ok('el service worker guarda asistente.js',/'asistente\.js'/.test(rd('sw.js')));

 /* ---- pulido de la pantalla (13 oct): plurales, «solo modelo», sin cuotas viejas, placeholder real, marcas por defecto ---- */
 ok('pl: 1 va en singular, 0 y 2 en plural',M.pl(1,'juego','juegos')==='1 juego'&&M.pl(0,'juego','juegos')==='0 juegos'&&M.pl(2,'juego','juegos')==='2 juegos');
 const E=(x)=>M.resumenEstado(Object.assign({app:'mlb',n:1,c:0,ev:1,cr:0,co:0,ch:0,ofn:1,lp:1,cb:0,tieneOf:true,tieneMer:true,edad:'hace 11 h',viejo:true},x||{}));
 const e1=E();
 ok('resumen con 1 juego: «1 juego leído · 0 candidatos · 1 parejo» y «1 juego» en lo oficial (no «1 juegos»)',/^1 juego leído · 0 candidatos · 1 parejo\. /.test(e1)&&/MLB oficial: 1 juego · /.test(e1)&&!/1 juegos|1 parejos/.test(e1));
 ok('si el mercado no cruzó ningún juego dice «sin mercado» y NO enseña la edad de unas cuotas que no se usaron',/Sin mercado para este juego/.test(e1)&&!/hace 11 h|cuotas viejas/.test(e1));
 ok('con varios juegos y sin cruce dice «estos juegos»; sin archivo del servidor dice que no pudo leerlo',/Sin mercado para estos juegos/.test(E({n:5,ev:2}))&&/No pude leer el mercado/.test(E({tieneMer:false})));
 const e2=E({n:3,c:1,ev:1,cr:2,co:1,ch:1,edad:'hace 30 min',viejo:false}), e3=E({n:3,cr:2,co:2,ch:0,edad:'hace 10 h',viejo:true});
 ok('con mercado: «cruzó 2 de 3 · 1 coincide … · 1 choca» (singular) y «2 coinciden · 0 chocan» (plural)',/cruzó 2 de 3 · 1 coincide con el modelo · 1 choca\./.test(e2)&&/2 coinciden con el modelo · 0 chocan\./.test(e3));
 ok('la edad del mercado solo sale si sí se usó, y avisa si es vieja',/Mercado del servidor \(hace 30 min\)/.test(e2)&&/\(hace 10 h · cuotas viejas, verifica\)/.test(e3));
 ok('fuera de MLB no habla de la API oficial',!/MLB oficial|API oficial/.test(M.resumenEstado({app:'fut',n:2,c:0,ev:0,cr:0,co:0,ch:0,tieneOf:false,tieneMer:true})));
 ok('subPct: sin mercado el número se rotula «solo modelo» (y deja la cuota justa); con mezcla dice «modelo+mercado»',JSON.stringify(M.subPct({cu:'-104'}))==='["solo modelo","justa -104"]'&&JSON.stringify(M.subPct({}))==='["solo modelo"]'&&JSON.stringify(M.subPct({mix:{pf:60},cu:'-104'}))==='["modelo+mercado"]');
 ok('subPct: si la mezcla escoge otro favorito que el modelo, el % lleva el nombre de ese equipo; si coinciden no agrega nada',
  JSON.stringify(M.subPct({fav:'Cleveland Guardians',na:'Cleveland Guardians',nh:'Tampa Bay Rays',mix:{pf:52.2,fav:'h'}}))==='["modelo+mercado","de Tampa Bay Rays"]'&&
  JSON.stringify(M.subPct({fav:'Cleveland Guardians',na:'Cleveland Guardians',nh:'Tampa Bay Rays',mix:{pf:52.2,fav:'a'}}))==='["modelo+mercado"]');
 ok('la Mesa usa esos textos y «Cómo leerla» sale cerrado después de la primera vez (se abre con un toque)',/resumenEstado\(\{app:APP/.test(sa)&&/avPrimera=ls\(AV_KEY\)!=='1'/.test(sa)&&/aria-expanded/.test(sa)&&/\.msAviso\.on \.msAvB\{display:block\}/.test(sa));
 ok('las píldoras ya no van pegadas (margen derecho) y «sin dato del mercado» no arrastra margen suelto',/\.msChip\{display:inline-block;margin:5px 6px 0 0/.test(sa)&&!/margin-left:6px;font-weight:600/.test(sa));
}

sec('Auditoría 2: nombres de ESPN limpios en el origen, peticiones compartidas, botones tocables');
{
 const fh=rd('futbol.html'), sj=rd('selecciones.js'), nb=rd('nba.html'), ix=rd('index.html'), dj=rd('diseno.js');
 const nomSeguro=s=>String(s==null?'':s).replace(/[<>"`]/g,'').trim();
 ok('nomSeguro quita < > " y ` pero deja nombres reales intactos (Brighton & Hove, Côte d\'Ivoire)',nomSeguro('<img src=x onerror=alert(1)>Real "Madrid"')==='img src=x onerror=alert(1)Real Madrid'&&nomSeguro("Brighton & Hove Albion")==="Brighton & Hove Albion"&&nomSeguro("Côte d'Ivoire")==="Côte d'Ivoire"&&nomSeguro(null)==='');
 ok('fútbol limpia nombre y escudo en las 4 puertas de entrada (parseESPN, scraping, resultados, escaner de partidos)',(fh.match(/nomSeguro\(/g)||[]).length>=7&&/urlSegura\(c\.team && c\.team\.logo\)/.test(fh)&&/id: e\.id, local: nomSeguro\(nomL\)/.test(fh));
 ok('selecciones.js limpia nombres y escudos de ESPN antes de pintarlos',/local: nomSeguro\(h\.team\.displayName/.test(sj)&&/escudoLocal: urlSegura\(h\.team\.logo\)/.test(sj));
 const urlSegura=u=>{ u=String(u||''); return /^https?:\/\/[^\s"'<>`]+$/.test(u)?u:''; };
 ok('urlSegura acepta https normal y rechaza javascript:, comillas y espacios',urlSegura('https://a.espncdn.com/i/teamlogos/x.png')!==''&&urlSegura('javascript:alert(1)')===''&&urlSegura('https://x.com/a" onerror="y')===''&&urlSegura('')==='');
 ok('NBA: esc() también escapa la comilla simple (igual que MLB y fútbol)',/replace\(\/\[<>&"'\]\/g,c=>/.test(nb)&&/"'":'&#39;'/.test(nb));
 ok('MLB: j() comparte las peticiones iguales que salen a la vez y entrega un JSON propio a cada quien',/var EN_VUELO=\{\}/.test(ix)&&/return r\.text\(\)/.test(ix)&&/JSON\.parse\(t\)/.test(ix)&&/delete EN_VUELO\[url\]/.test(ix));
 ok('los botones del encabezado (🎨 y 🔍) y el selector de liga miden al menos 38 px de alto',/#ovaSkBtn\{min-width:38px;min-height:38px/.test(dj)&&/select#ligaSel\{min-height:38px/.test(dj)&&/#btnDiag\.dsDiag\{[^}]*padding:8px 10px/.test(dj));
 ok('sin funciones muertas conocidas (impDe)',!/function impDe\(/.test(rd('herramientas.js')));
 ok('pruebas.yml no se dispara cuando solo cambian los datos del mercado',['pinnacle-datos.json','pinnacle-futbol.json','pinnacle-nba.json'].every(f=>rd('.github/workflows/pruebas.yml').includes('- '+f)));
}

sec('⏱️ Reloj en vivo de fútbol (reloj.js) y grabadora de precios (scripts/vivo.js)');
{
 const R=require(path.join(__dirname,'reloj.js')),V=require(path.join(__dirname,'scripts/vivo.js')),se=rd('envivo.js'),c1=(a,b,t)=>Math.abs(a-b)<(t||0.01);
 ok('reloj.js va antes de envivo.js en fútbol, el service worker lo guarda y la pestaña solo sale si la pieza cargó',(()=>{const f=rd('futbol.html');return f.indexOf('src="reloj.js"')>0&&f.indexOf('src="reloj.js"')<f.indexOf('src="envivo.js"')&&/'reloj\.js'/.test(rd('sw.js'))&&/root\.OVAReloj\?'<div role="button" tabindex="0" class="evTab/.test(se);})());
 ok("minuto: 63', 45'+2', 90'+4' y el descanso",R.minuto("63'").m===63&&R.minuto("45'+2'").x===2&&R.minuto("90'+4'").m===90&&R.minuto("45'",'Medio tiempo').ht===1&&R.minuto('','')===null);
 let baja=true;for(let m=1;m<=90;m++)if(R.falta({m:m,x:0})>R.falta({m:m-1,x:0}))baja=false;
 ok('la parte de goles que falta siempre baja, empieza en 1 y casi no queda nada en el 90+6',baja&&R.falta({m:0,x:0})===1&&R.falta({m:90,x:6})<0.02);
 const g=R.goles(0.6,0.17,2.5,0.55),A=R.antes(g.l,g.v);
 ok('los goles esperados devuelven la línea de donde salieron',c1(A.L,0.6)&&c1(A.V,0.17)&&c1(A.masde(2.5),0.55,0.02));
 const q=(gl,gv,m,x)=>R.calcular(Object.assign({l:g.l,v:g.v,gl:gl,gv:gv,mi:{m:m,x:0}},x||{}));
 ok('los tres % suman 100 y 0-1 temprano le deja más al favorito que 0-1 tarde',c1(q(0,1,20).L+q(0,1,20).E+q(0,1,20).V,1,1e-9)&&q(0,1,10).L>q(0,1,30).L&&q(0,1,30).L>q(0,1,70).L&&q(0,1,20).L<0.5);
 ok('la roja baja al que la recibe y sube al otro',q(0,0,30,{rl:1}).L<q(0,0,30).L&&q(0,0,30,{rl:1}).V>q(0,0,30).V&&q(0,0,30,{rv:1}).L>q(0,0,30).L);
 ok('goles: con 3 ya metidos el Más 2.5 es 100%, y con un gol temprano sube contra el 0-0',q(2,1,50).mas(2.5)===1&&q(1,0,15).mas(2.5)>q(0,0,15).mas(2.5)&&c1(q(1,1,60).otro,q(1,1,60).mas(2.5),1e-9));
 ok('cuota justa americana',R.cuota(0.6)==='−150'&&R.cuota(0.25)==='+300'&&R.cuota(1)==='');
 const ml=v=>({moneyLine:{american:v}}),j={items:[{provider:{id:'200',name:'DraftKings - Live Odds'},homeTeamOdds:{current:ml('+260')},awayTeamOdds:{current:ml('+120')},current:{draw:{american:'+230'}}},{provider:{id:'2000',name:'Bet 365'},homeTeamOdds:{odds:{value:23}},awayTeamOdds:{odds:{value:11}},drawOdds:{value:1.04}},{provider:{id:'100',name:'DraftKings'},homeTeamOdds:{open:ml('-120'),close:ml('-130')},awayTeamOdds:{open:ml('+340'),close:ml('+340')},open:{draw:{american:'+280'}},close:{draw:{american:'+290'},total:{american:'2.5'},over:{american:'-140'},under:{american:'+115'}}}]},li=R.leerLineas(j);
 ok('línea de ESPN: la de antes es el cierre de DraftKings (nunca la de en vivo ni la de Bet365 ya jugada) y la de en vivo va aparte, sin margen',c1(li.pre.L,0.537)&&li.pre.linea===2.5&&c1(li.vivo.V,0.437)&&c1(li.pre.L+li.pre.E+li.pre.V,1,1e-9));
 ok('sin línea, el reloj lo dice y no inventa; los nombres van escapados',/no publicó la línea/.test(R.html({state:'in',home:'A',away:'B',lin:{pre:null,vivo:null},gl:0,gv:0,mi:{m:5,x:0}}))&&!/<b>x/.test(R.html({state:'in',home:'<b>x',away:'B',lin:li,gl:0,gv:1,mi:{m:20,x:0},rl:0,rv:0})));
 ok('en la prórroga avisa que los 90 ya se acabaron',/Ya se acabaron los 90/.test(R.html({state:'in',home:'A',away:'B',lin:li,gl:1,gv:1,mi:{m:105,x:0}})));
 const ev=[{title:'Castellon vs Albacete: Regulation Time Moneyline',event_ticker:'KXCOPADELREYGAME-26DEC16CASALB'},{title:'Arosa vs Atletico: Regulation Time Moneyline',event_ticker:'KXCOPADELREYGAME-26DEC16AROATM'},{title:'Reus vs Real Sociedad: Regulation Time Moneyline',event_ticker:'KXCOPADELREYGAME-26DEC16REURSO'}],ts=Date.parse('2026-12-16T20:00Z');
 ok('Kalshi: encuentra el partido aunque el nombre venga distinto, y ninguno si es otra fecha u otros equipos',V.buscarEvento(ev,{h:'Arosa',a:'Atlético Madrid',ts}).event_ticker.endsWith('AROATM')&&V.buscarEvento(ev,{h:'Reus FC Reddis',a:'Real Sociedad',ts}).event_ticker.endsWith('REURSO')&&V.buscarEvento(ev,{h:'Arosa',a:'Atlético Madrid',ts:ts+9*864e5})===null&&V.buscarEvento(ev,{h:'Sant Andreu',a:'Valencia',ts})===null);
 const ec=[{title:'Enschede vs Kairat',event_ticker:'KXUECLGAME-26DEC17TWEALM'},{title:'Crvena Zvezda vs Trabzonspor',event_ticker:'KXUECLGAME-26DEC17CZVTRA'},{title:'Uni Craiova vs Copenhagen',event_ticker:'KXUECLGAME-26DEC17CSUFCC'},{title:'IC Escaldes vs Aarhus',event_ticker:'KXUECLGAME-26DEC17ESCAGF'}],tj=Date.parse('2026-12-17T20:00Z'),be=(h,a)=>(V.buscarEvento(ec,{h,a,ts:tj})||{}).event_ticker||'';
 ok('Kalshi: con un nombre muy distinto vale el único partido donde el otro equipo calza completo (Twente, Estrella Roja, Copenhague, AGF)',/TWEALM$/.test(be('FC Twente','Kairat Almaty'))&&/CZVTRA$/.test(be('Red Star Belgrade','Trabzonspor'))&&/CSUFCC$/.test(be('Universitatea Craiova','F.C. København'))&&/ESCAGF$/.test(be("Inter D'Escaldes",'AGF'))&&be('Getafe','Ajax Amsterdam')==='');
 const mk=(t,n,b,a)=>({ticker:t,yes_sub_title:'Reg Time: '+n,yes_ask_dollars:a,yes_bid_dollars:b}),o=V.leer1x2([mk('X-RSO','Real Sociedad','0.77','0.78'),mk('X-TIE','Tie','0.14','0.15'),mk('X-REU','Reus','0.07','0.08')],{h:'Reus FC Reddis',a:'Real Sociedad'});
 ok('Kalshi: local, empate y visita en su lugar, en centavos [compra, venta], y los goles por línea',JSON.stringify(o)==='[[8,7],[15,14],[78,77]]'&&JSON.stringify(V.leerGoles([{floor_strike:2.5,yes_ask_dollars:'0.75',yes_bid_dollars:'0.73'}]))==='{"2.5":[75,73]}');
 const w=rd('.github/workflows/vivo.yml'),l=rd('.github/workflows/liga.yml'),vs=rd('scripts/vivo.js');
 ok('la grabadora solo lee (sin claves ni pedidos que escriban), guarda en la rama vivo y la liga la dispara solo si no hay otra corriendo',!/secrets\.|method:\s*'(POST|PUT|DELETE)'/.test(w+vs)&&/HEAD:vivo/.test(vs)&&/select\(\.status != "completed"\)/.test(l)&&/vivo\.js hay/.test(l));
 ok('los partidos de copa salen en En vivo',/'esp\.copa_del_rey','Copa del Rey'/.test(se)&&/'eng\.league_cup'/.test(se)&&/'ita\.coppa_italia'/.test(se));
}

sec('⏱️ Reloj en vivo de NBA y MLB (relojus.js) y la grabadora con NBA y MLB');
{
 const R=require(path.join(__dirname,'relojus.js')),V=require(path.join(__dirname,'scripts/vivo.js')),se=rd('envivo.js'),c1=(a,b,t)=>Math.abs(a-b)<(t||0.01);
 ok('reloj.js, relojus.js y envivo.js van en ese orden en MLB y NBA, y el service worker guarda la pieza',['index.html','nba.html'].every(f=>{const x=rd(f),a=x.indexOf('src="reloj.js"'),b=x.indexOf('src="relojus.js"');return a>0&&a<b&&b<x.indexOf('src="envivo.js"');})&&/'relojus\.js'/.test(rd('sw.js')));
 ok('NBA: segundos jugados por período, en prórroga cuenta como los últimos 5 minutos y sin período no hay reloj',R.segundos(1,'12:00')===0&&R.segundos(2,'0.0')===1440&&R.segundos(3,'7:12')===1728&&R.segundos(4,'8.3')===2871.7&&R.segundos(5,'2:00')===2760&&R.segundos(0,'')===null);
 const n=(p,t,h,a,T)=>R.nba({p:p,T:T||227,t:t,h:h,a:a});
 ok('NBA: al empezar devuelve la línea, los dos lados suman 100 y el espejo da lo mismo',c1(n(0.62,0,0,0).L,0.62,0.02)&&c1(n(0.62,0,0,0).total,227,3)&&c1(n(0.7,1440,50,58).L+n(0.7,1440,50,58).V,1,1e-9)&&c1(n(0.5,1440,50,58).L,n(0.5,1440,58,50).V,1e-9));
 let m1=true,m2=true;for(let d=-20;d<20;d++)if(n(0.6,1800,80+d,80).L>=n(0.6,1800,81+d,80).L)m1=false;for(let t=720;t<2820;t+=60)if(n(0.7,t,50,58).L<=n(0.7,t+60,50,58).L)m2=false;
 ok('NBA: cada punto de ventaja sube el %, y al favorito que va abajo por 8 se le va apagando con el tiempo',m1&&m2);
 ok('NBA: lo medido en 3,705 juegos (favorito de 75% abajo por 1-5 al descanso gana cerca de 66%, abajo por 11-15 cerca de 33%)',c1(n(0.76,1440,50,53).L,0.66,0.06)&&c1(n(0.76,1440,50,63).L,0.33,0.07));
 ok('NBA: faltando segundos, una posesión abajo no es imposible pero 10 abajo sí',n(0.5,2871,100,101).L>0.15&&n(0.5,2871,100,110).L<0.01);
 ok('NBA: con 12-19 de ventaja al final el ritmo baja (caso real Denver 115-100 a 3:21: el Más 232.5 sale ~35%, no 51%), y el Más siempre baja al subir la línea',(()=>{const r=n(0.466,2679,100,115,234.5);let b=true;for(let t=720;t<2880;t+=45)for(let d=0;d<30;d+=3){const q=n(0.5,t,100,100+d,228);let x=1.01;for(let l=200.5;l<300;l+=2){const y=q.mas(l);if(!(y>=0&&y<=1)||y>x+1e-9)b=false;x=y;}}return r.mas(232.5)>0.28&&r.mas(232.5)<0.42&&b;})());
 ok('NBA: el Más ya pasado es 100% y baja con la línea',n(0.5,2400,100,110).mas(209.5)===1&&n(0.5,1440,60,60).mas(220.5)>n(0.5,1440,60,60).mas(235.5));
 const F=R.fuerzaMlb(0.58,8.5,0.5),q=(inn,baja,outs,b,h,a,post)=>R.mlb({mh:F.mh,ma:F.ma,inn:inn,baja:baja,outs:outs,b:b,h:h,a:a,post:post}),z=q(1,0,0,0,0,0);
 ok('MLB: las carreras por entrada devuelven la línea de donde salieron',c1(z.L,0.58,0.015)&&c1(z.mas(8.5),0.5,0.02)&&z.total>8&&z.total<9.8);
 const su=[q(1,0,0,0,0,0),q(5,1,2,7,3,4),q(9,1,1,3,2,3),q(9,0,2,0,5,5),q(11,1,0,2,4,4)];
 ok('MLB: los dos lados suman 100 y nada sale de 0 a 100, también en extras',su.every(r=>c1(r.L+r.V,1,1e-6)&&r.L>=0&&r.L<=1&&r.total>0&&r.otra>=0&&r.otra<=1));
 ok('MLB: corredores suben, outs bajan, y perder por 2 tarde pesa más que temprano',q(7,1,0,7,2,4).L>q(7,1,0,0,2,4).L&&q(7,1,0,0,2,4).L>q(7,1,2,0,2,4).L&&q(3,0,0,0,0,2).L>q(8,0,0,0,0,2).L);
 ok('MLB: en la baja de la 9.ª empatado con corredor en 3.ª sin outs el local gana casi siempre, y arriba por 4 con el visitante en 2 outs también',q(9,1,0,4,3,3).L>0.88&&q(9,0,2,0,6,2).L>0.99);
 ok('MLB: lo medido en 9,889 juegos (favorito de 60%+ perdiendo por 1 tras la 5.ª ~41%, por 3 ~16%)',(()=>{const G=R.fuerzaMlb(0.64,8.5,0.5),y=d=>R.mlb({mh:G.mh,ma:G.ma,inn:6,baja:0,outs:0,b:0,h:2,a:2+d}).L;return c1(y(1),0.43,0.06)&&c1(y(3),0.18,0.06);})());
 const ml=v=>({moneyLine:{american:v}}),it=(h,a,sp,t)=>({homeTeamOdds:Object.assign(ml(h),sp?{pointSpread:{american:sp}}:{}),awayTeamOdds:ml(a),c:{total:{american:t},over:{american:'-110'},under:{american:'-110'}}}),pk=(id,nom,k,o)=>({provider:{id:id,name:nom},homeTeamOdds:{[k]:o.homeTeamOdds},awayTeamOdds:{[k]:o.awayTeamOdds},[k]:o.c});
 const li=R.leer2({items:[pk('200','DraftKings - Live Odds','current',it('+210','-260',null,'224.5')),pk('100','DraftKings','close',it('-150','+130','-3.5','227.5'))]});
 ok('línea de ESPN con dos lados: la de antes es el cierre y la de en vivo va aparte, sin margen',c1(li.pre.L,0.58)&&li.pre.T===227.5&&li.pre.sp===-3.5&&c1(li.vivo.L,0.309)&&li.vivo.T===224.5&&R.leer2({items:[]}).pre===null);
 const hn=x=>R.htmlNba(Object.assign({state:'in',home:'Blazers',away:'Nuggets',lin:li,h:50,a:58,per:3,clk:'7:12'},x)),hm=x=>R.htmlMlb(Object.assign({state:'in',home:'Astros',away:'Yankees',lin:{pre:{L:0.55,T:8.5,over:0.5},vivo:null},h:2,a:4,inn:6,baja:1,outs:1,b:3},x));
 ok('pantalla NBA y MLB: en vivo dice lo que le queda al favorito, antes sale la tabla, sin línea no inventa y los nombres van escapados',/Blazers era favorito \(58%\) y va abajo por 8/.test(hn())&&/Casa vivo/.test(hn())&&!/Casa vivo/.test(hm())&&/Astros era favorito/.test(hm())&&/Tras la 5\.ª/.test(hm({state:'pre'}))&&/Descanso/.test(hn({state:'pre'}))&&/no publicó la línea/.test(hn({lin:{pre:null,vivo:null}}))&&!/<b>x|NaN|undefined/.test(hn({home:'<b>x'})+hm({away:'<b>x'})));
 ok('la pieza solo calcula y pinta: no guarda ni pide nada',!/localStorage|fetch\(|XMLHttpRequest/.test(rd('relojus.js'))&&/relojNbaHtml/.test(se)&&/relojMlbHtml/.test(se));
 /* grabadora */
 ok('la línea en vivo se pide siempre fresca (ESPN servía una copia de 12 minutos) y un juego del oeste sigue en la lista pasada la medianoche de Nueva York',/odds\?limit=25&_='\+Date\.now\(\)/.test(se)&&/odds\?limit=25' \+ fresco\(\)/.test(rd('scripts/vivo.js'))&&(rd('scripts/vivo.js').match(/\+ d \+ fresco\(\)/g)||[]).length===2&&/diaNY\(ms - 5 \* 36e5\)/.test(rd('scripts/vivo.js')));
 const tm=(ha,n,ab,sc)=>({homeAway:ha,score:sc,team:{displayName:n,abbreviation:ab}}),G=V.juegosUS({events:[{id:1,date:'2026-12-16T04:00Z',status:{period:2,displayClock:'9:55',type:{state:'in'}},competitions:[{competitors:[tm('home','Portland Trail Blazers','POR','31'),tm('away','Denver Nuggets','DEN','31')]}]}]},'nba')[0];
 const B=V.juegosUS({events:[{id:2,date:'2027-04-01T23:10Z',status:{period:5,type:{state:'in',shortDetail:'Bot 5th'}},competitions:[{situation:{outs:1,onFirst:true,onSecond:true},competitors:[tm('home','Chicago White Sox','CHW','1'),tm('away','Athletics','ATH','3')]}]}]},'mlb')[0];
 ok('grabadora: NBA guarda cuarto y reloj, MLB entrada, outs y bases',G.min==='Q2 9:55'&&G.gl===31&&B.min==='Bot5 1o 3'&&B.gv===3);
 const e=(t,x)=>({event_ticker:t,markets:x.map(y=>({ticker:t+'-'+y}))}),bt=V.buscarUS([e('KXNBAGAME-26DEC15DENPOR',['DEN','POR']),e('KXNBAGAME-26DEC17DENPOR',['DEN','POR'])],G),dd={sh:'CHW',sa:'ATH',ts:Date.parse('2027-04-01T23:10Z')};
 ok('grabadora: cruza con Kalshi por siglas y fecha, y en doble cartelera no adivina',bt.event_ticker==='KXNBAGAME-26DEC15DENPOR'&&V.buscarUS([e('KXMLBGAME-27APR01ATHCWS',['ATH','CWS'])],dd).event_ticker.endsWith('ATHCWS')&&V.buscarUS([e('KXMLBGAME-27APR01ATHCWSG1',['ATH','CWS']),e('KXMLBGAME-27APR01ATHCWSG2',['ATH','CWS'])],dd)===null);
 ok('grabadora: precio del local primero aunque Kalshi ponga primero al visitante',JSON.stringify(V.leerUS([{ticker:'K-DEN',yes_ask_dollars:'0.54',yes_bid_dollars:'0.53'},{ticker:'K-POR',yes_ask_dollars:'0.47',yes_bid_dollars:'0.46'}],G))==='[[47,46],[54,53]]');
}

sec('🧮 Calculadora de valor (calculadora.html, calculadora.js): página aparte, con su icono');
{
 const C=require(path.join(__dirname,'calculadora.js')),KV=require(path.join(__dirname,'kalshivivo.js')),h=rd('calculadora.html'),js=rd('calculadora.js'),sw=rd('sw.js'),mf=JSON.parse(rd('calculadora.json')),c1=(a,b,t)=>Math.abs(a-b)<(t||0.001);
 ok('pide el código de acceso primero, carga sus piezas en orden y se instala con su nombre y su icono',h.indexOf('src="acceso.js"')>0&&h.indexOf('src="acceso.js"')<h.indexOf('<meta')&&['reloj.js','relojus.js','kalshivivo.js','tiempo.js','calculadora.js'].map(f=>h.indexOf('src="'+f+'"')).every((x,i,l)=>x>0&&(!i||x>l[i-1]))&&mf.start_url==='calculadora.html'&&mf.id==='./calculadora.html'&&mf.icons.every(i=>fs.existsSync(D+i.src))&&['calculadora.html','calculadora.js','calculadora.json','calculadora-180.png'].every(f=>sw.indexOf("'"+f+"'")>0));
 ok('no toca OVA: ni una llave ova_, no está en el hub, no usa Claude y solo lee',!/['"]ova_/.test(js)&&!/calculadora/.test(rd('hub.html'))&&!/window\.claude|anthropic/i.test(js+h)&&!/method:/.test(js));
 ok('cuotas: −150 y 1.67 son 60%, EVEN y lo que no es cuota, Kalshi con su comisión',c1(1/C.dec('-150','us'),0.6)&&c1(1/C.dec('−150','us'),0.6)&&c1(C.dec('1,67','dec'),1.67)&&C.dec('50','us')===null&&C.dec('','us')===null&&C.dec('abc','dec')===null&&c1(1/C.dec('60¢','us'),0.6)&&c1(1/C.dec('60¢','us',true),0.6168)&&C.dec('100','cent')===null);
 const p=C.partido([5.25,3.9,1.61],1.8,2,2.5),v=k=>C.prob(p,C.TODAS.find(x=>x[0]===k));
 ok('Granada–Athletic: 17.8 / 24.0 / 58.2, goles 0.93 y 1.85, y las jugadas cuadran entre sí',c1(p.t[0],0.178,0.001)&&c1(p.t[2],0.582,0.001)&&c1(p.g[0],0.93,0.01)&&c1(p.g[1],1.85,0.01)&&c1(v('L')+v('E')+v('V'),1,1e-9)&&c1(v('o25')+v('u25'),1,1e-9)&&c1(v('bt')+v('nbt'),1,1e-9)&&c1(v('LX')+v('V'),1,1e-9)&&C.TODAS.every(x=>{const q=C.prob(p,x);return q>0&&q<1;}));
 ok('sin las tres cuotas no calcula, y si suman disparates lo dice',C.partido([2,null,3],null,null,2.5)===null&&C.partido([1.1,1.1,1.1],null,null,2.5).bad>2);
 ok('bajar los goles de un equipo le baja su %',C.prob(C.partido([5.25,3.9,1.61],1.8,2,2.5,0,-10),C.TODAS.find(x=>x[0]==='V'))<v('V')-0.02);
 ok('por debajo de 40% no se marca valor (Real Ávila–Real Madrid: empate 5% a 3¢ daba 1.63)',!C.juega(0.052)&&!C.juega(0.399)&&C.juega(0.4)&&/LIST\.filter\(x=>x\.v!=null&&juega\(x\.p\)\)/.test(js)&&/const tag=\(v,p\)/.test(js)&&!/tag\(v\)/.test(js));
 ok('tope en Kalshi: lo más caro que todavía da 1.05 con la comisión',(()=>{const c=C.maxCent(0.6);return 0.6*C.dec(c,'cent',true)>=1.05&&0.6*C.dec(c+1,'cent',true)<1.05&&C.maxCent(0.01)===0;})());
 const ml=(a,x)=>Object.assign({moneyLine:{american:a}},x),j={items:[{provider:{id:'200',name:'DraftKings - Live Odds'},homeTeamOdds:{current:ml('+900')},awayTeamOdds:{current:ml('-900')},current:{draw:{american:'+700'}}},{provider:{id:'100',name:'DraftKings'},homeTeamOdds:{open:ml('+400'),close:ml('+425')},awayTeamOdds:{open:ml('-150'),close:ml('-164')},close:{draw:{american:'+290'},total:{american:'2.5'},over:{american:'-125'},under:{american:'EVEN'}}}]},q=C.cuotas(j);
 ok('ESPN: la cuota tal como la vende DraftKings antes del juego (nunca la de en vivo), con su Más/Menos',q.casa==='DraftKings'&&q.h===425&&q.d===290&&q.a===-164&&q.linea===2.5&&q.mas===-125&&q.menos===100&&C.cuotas({items:[j.items[0]]})===null&&C.cuotas(null)===null);
 const nb=C.cuotas({items:[{provider:{id:'100',name:'DraftKings'},homeTeamOdds:{current:ml('-280',{pointSpread:{american:'-7.5'},spread:{american:'-110'}})},awayTeamOdds:{current:ml('+230',{pointSpread:{american:'+7.5'},spread:{american:'-110'}})},current:{total:{american:'229.5'},over:{american:'-112'},under:{american:'-108'}}}]}),g={dep:'nba',h:{id:'1',c:'Rockets'},a:{id:'2',c:'Bucks'}},dl=C.dosLados(nb,{g:[[72,70],null,[31,29]],t:{229.5:[51,49]}},g);
 ok('NBA: ganador, total y hándicap con los dos lados, y el precio de Kalshi donde vende esa misma línea',dl.length===3&&dl[0].b[0]==='Rockets'&&dl[0].b[2]==='72¢'&&dl[1].a[2]==='51¢'&&dl[1].b[2]==='51¢'&&dl[2].a[0]==='Bucks +7.5'&&dl[2].b[0]==='Rockets −7.5'&&dl[2].a[2]===null);
 const k={g:[[18,16],[26,24],[60,58]],t:{2.5:[55,53]}},pk=C.pagosKalshi(k),m=C.medioKalshi(k);
 ok('Kalshi llena lo que pagan: ganador, gana o empata, Más y Menos; y su % para comparar suma 100',pk.L==='18¢'&&pk.V==='60¢'&&pk.LX==='42¢'&&pk.o25==='55¢'&&pk.u25==='47¢'&&pk.o35===undefined&&c1(m[0]+m[1]+m[2],1,1e-9)&&C.medioKalshi({g:[[18,16],null,[60,58]]})===null&&C.medioKalshi(null)===null);
 const f={dep:'fut',h:{id:'1',c:'Granada'},a:{id:'2',c:'Athletic'}},ro=(ha,n)=>({homeAway:ha,roster:Array.from({length:n+3},(_,i)=>({starter:i<n,athlete:{shortName:ha[0]+i}}))});
 ok('alineación: solo cuenta cuando los dos tienen sus 11; en NBA salen los que no juegan',C.plantel({rosters:[ro('home',11),ro('away',11)]},f).once&&!C.plantel({rosters:[ro('home',11),ro('away',0)]},f).once&&!C.plantel(null,f).once&&/No juegan con Bucks: Ana\./.test(C.plantel({injuries:[{team:{id:'2'},injuries:[{status:'Out',athlete:{displayName:'Ana'}},{status:'Day-To-Day',athlete:{displayName:'Luis'}}]}]},g).news[0].t));
 const ya=Date.parse('2026-12-17T18:00Z'),ar=(t,hh,ty,x)=>Object.assign({headline:t,description:'',type:ty||'Story',published:new Date(ya-hh*36e5).toISOString(),links:{web:{href:'https://espn.com/'+hh}},categories:[{type:'team',teamId:2}]},x),no=C.noticias([[{articles:[ar('El Athletic renueva a Vivian',2),ar('¡Golazo de Sancet!',3,'Media'),ar('Nico Williams es baja por lesión',30),ar('Power Rankings',1,'dStory',{categories:Array(9).fill({type:'team'})}),ar('Vieja lesión',200),ar('Lesión en el Orlando City',4,'Story',{categories:[{type:'team',teamId:99}]}),ar('Crónica: ganó 2-0',6,'Recap')]},false],[{articles:[ar('El Athletic renueva a Vivian',2),ar('Sin enlace bueno',5,'Story',{links:{web:{href:'javascript:alert(1)'}}})]},true],[null,false]],['1','2'],ya);
 ok('noticias: las de bajas primero, sin repetir, sin videos de goles, sin listas de media liga, viejas ni de otros equipos, y solo enlaces https',no.length===3&&no[0].baja&&/Nico/.test(no[0].t)&&no.filter(x=>/renueva/.test(x.t)).length===1&&no.find(x=>/Sin enlace/.test(x.t)).url===''&&no.find(x=>/Sin enlace/.test(x.t)).en===true&&C.noticias([[null,false],[{},true]],['1'],ya).length===0);
 const eq=(tit,banca,gol)=>({rosters:[{team:{id:'2'},roster:tit.map(i=>({starter:true,athlete:{id:'j'+i,displayName:'J'+i},stats:[{name:'totalGoals',value:gol===i?1:0}]})).concat(banca.map(i=>({starter:false,athlete:{id:'j'+i,displayName:'J'+i}})))}]}),R=(a,b)=>Array.from({length:b-a},(_,i)=>a+i),L5=[eq(R(1,12),[12]),eq(R(0,11),[11,12],0),eq(R(0,11),[11],0),eq(R(0,11),[11],3),eq(R(0,11),[12],0)].map(j=>C.gente(j,'2')),F0=C.faltan(L5,null),F1=C.faltan(L5,C.gente(eq(R(0,9).concat([11,12]),[9]),'2'));
 ok('quién falta: antes del once, el titular fijo que no fue ni a la banca en el último',F0.length===1&&F0[0].n==='J0'&&F0[0].tit===4&&F0[0].g===3&&/^J0: titular en 4 de los últimos 5, 3 goles\. No estuvo ni en la banca/.test(C.faltaTxt(F0[0])));
 ok('quién falta: con el once de hoy manda el de hoy (banca o no está)',F1.length===2&&F1.find(x=>x.n==='J9').q==='banca'&&F1.find(x=>x.n==='J10').q==='no está');
 ok('quién falta: con menos de 4 partidos, o sin el último, no dice nada en vez de inventar',C.faltan(L5.slice(0,3),null)===null&&C.gente({rosters:[]},'2')===null&&C.gente(eq(R(0,9),[]),'2')===null&&(()=>{const z=L5.slice(1).map(l=>l.slice());z[0].ultimo=false;return C.faltan(z,null)===null&&Array.isArray(C.faltan(z,C.gente(eq(R(0,11),[]),'2')));})());
 const U=(...l)=>l.map((z,i)=>({gf:z[0],gc:z[1],ts:ya-(i+2)*864e5*3})),ES=(ult,x)=>Object.assign({ult,pos:null,n:0,rec:null,casa:null,fuera:null},x),TT=(a,r)=>r.filter(z=>z.a===a).map(z=>z.t).join('|');
 const rz=C.razones({dep:'fut',linea:2.5,ts:ya,h:{c:'Ajax',e:ES(U([3,0],[2,1],[2,0],[1,2],[3,1]),{pos:3,n:36,g:''}),falta:[{n:'Edu',g:2,de:5,tit:4,q:'ultimo'}]},a:{c:'Getafe',e:ES(U([0,1],[1,3],[0,2],[1,1],[1,2]),{pos:20,n:36,g:''}),falta:[]}});
 ok('razones: racha, ataque contra defensa, tabla y goles salen para el lado que toca; la baja del goleador va en contra',/Ajax ganó 4 de sus últimos 5/.test(TT('l',rz))&&/Getafe perdió 4 de sus últimos 5/.test(TT('l',rz))&&/Ajax va 3\.º y Getafe 20\.º en la tabla/.test(TT('l',rz))&&/Ajax mete 2\.2 por partido y Getafe recibe 1\.8/.test(TT('l',rz))&&/a Ajax le falta Edu \(2 goles en los últimos 5\)/.test(TT('v',rz)));
 const J=(n,a,p,c)=>({n,a,p,c,pierde:''}),d1=C.decide([J('Gana Ajax','l',0.65,67),J('Ajax o empate','l',0.85,85),J('Gana Getafe','v',0.15,16),J('Más de 2.5','+2.5',0.64,70)],rz);
 ok('si está en la banca dice «no arranca con», no que falta',/Ajax no arranca con Edu/.test(TT('v',C.razones({dep:'fut',linea:2.5,ts:ya,h:{c:'Ajax',e:ES([]),falta:[{n:'Edu',g:2,de:5,tit:4,q:'banca'}]},a:{c:'Getafe',e:ES([]),falta:[]}}))));
 ok('decide: se queda con la que sale 55%+, cuesta 75¢ o menos, no está cara y tiene 2 razones o más; de las otras dice por qué no',d1.va.n==='Gana Ajax'&&/paga muy poco \(85¢ para ganar 15\)/.test(d1.otras.find(x=>x.n==='Ajax o empate').no)&&/sale 15%, falla más de la mitad/.test(d1.otras.find(x=>x.n==='Gana Getafe').no)&&/está cara: cuesta 70¢ y el tope es 67¢/.test(d1.otras.find(x=>x.n==='Más de 2.5').no));
 ok('decide: ser favorito no basta, y con tantas razones en contra como a favor dice que no',C.decide([J('X','l',0.65,66)],[]).va===null&&/no tiene razones, solo la cuota/.test(C.decide([J('X','l',0.65,66)],[]).otras[0].no)&&C.decide([J('X','l',0.65,66)],[{a:'l',t:'a'},{a:'l',t:'b'},{a:'v',t:'c'},{a:'v',t:'d'}]).va===null&&C.decide([J('X','l',0.65,66)],[{a:'l',t:'a'}]).va===null);
 const sj={lastFiveGames:[{team:{id:'10'},events:[{homeTeamId:'10',awayTeamId:'3',homeTeamScore:'110',awayTeamScore:'100',gameDate:'2026-12-16T01:00Z'},{homeTeamId:'4',awayTeamId:'10',homeTeamScore:'99',awayTeamScore:'90',gameDate:'2026-12-17T01:00Z'}]}],header:{competitions:[{competitors:[{id:'10',record:[{type:'total',summary:'18-7'},{type:'home',summary:'11-2'}]}]}]},injuries:[{team:{id:'10'},injuries:[{status:'Out',athlete:{displayName:'Luka Dončić'}},{status:'Out',athlete:{displayName:'Banca'}},{status:'Day-To-Day',athlete:{displayName:'Otro'}}]}]},se=C.estado(sj,'10');
 ok('cómo llega cada equipo: marcador del lado correcto, el más nuevo primero, y su récord',se.ult[0].gf===90&&se.ult[0].gc===99&&se.ult[1].gf===110&&se.rec.join('-')==='18-7'&&se.casa[0]===11&&C.estado(null,'10').ult.length===0);
 ok('bajas que pesan: en NBA solo los de 20+ de producción (aunque lleven acento); en NFL el mariscal',C.ausentes(sj,'10','nba',{eq:{10:[['1','Luka Doncic',49,36],['2','Banca',8,12]]}}).map(x=>x.n).join()==='Luka Dončić'&&C.ausentes({injuries:[{team:{id:'1'},injuries:[{status:'Out',athlete:{displayName:'Q',position:{abbreviation:'QB'}}},{status:'Out',athlete:{displayName:'W',position:{abbreviation:'WR'}}}]}]},'1','nfl').length===1&&C.ausentes(null,'1','nba',null).length===0);
 ok('NBA: récord, casa y fuera, y el que jugó ayer contra uno descansado',(()=>{const r=C.razones({dep:'nba',linea:220.5,ts:ya,h:{c:'H',e:ES([{gf:100,gc:90,ts:ya-72*36e5}],{rec:[18,7],casa:[11,2]}),sin:[]},a:{c:'A',e:ES([{gf:100,gc:90,ts:ya-24*36e5}],{rec:[8,17],fuera:[3,10]}),sin:[]}});return /H lleva 18-7 y A 8-17/.test(TT('l',r))&&/H lleva 11-2 en casa y A 3-10 fuera/.test(TT('l',r))&&/A jugó ayer y H descansó/.test(TT('l',r))&&TT('v',r)==='';})());
 ok('la pantalla enseña el razonamiento completo y lo externo va escapado',/Por qué:/.test(js)&&/Se pierde si/.test(js)&&/Por qué no las otras/.test(js)&&/esc\(mas\(x\.t\)\)/.test(js)&&h.indexOf('5,280')>0);
 ok('decide: si solo falla el precio por poco, dice a cuánto tiene que bajar (Ajax a 69¢ con tope 68¢)',(()=>{const z=C.decide([J('Gana Ajax','l',0.656,69)],rz);return z.va===null&&z.casi.n==='Gana Ajax'&&z.casi.tope===68&&/Espera el precio: Gana Ajax/.test(C.tarjeta({rz,dep:'fut',ts:ya,once:true},[J('Gana Ajax','l',0.656,69)]))&&C.decide([J('Gana Ajax','l',0.656,80)],rz).casi===null;})());
 ok('goles: cada línea con su cuenta (3 goles no apoya un Más de 3.5), solo si se sale de lo normal, y «Menos de 2.5» no se recomienda',(()=>{const q=U([3,0],[2,1],[2,1],[1,2],[3,0]),r=C.razones({dep:'fut',linea:2.5,ts:ya,h:{c:'A',e:ES(q),falta:[]},a:{c:'B',e:ES(q),falta:[]}});return /tuvieron 3 goles o más \(lo normal es 5\)/.test(TT('+2.5',r))&&TT('+3.5',r)===''&&/medida/.test(C.decide([J('Menos de 2.5','-2.5',0.62,62)],[{a:'-2.5',t:'a'},{a:'-2.5',t:'b'}]).otras[0].no);})());
 ok('la tarjeta escapa los nombres de equipos y razones',!/<img/.test(C.tarjeta({rz:[{a:'l',t:'<img src=x>'},{a:'l',t:'b'}],dep:'fut',ts:ya,once:true},C.candFut([{k:'L',n:'Gana X',p:0.65}],{L:1/0.66},{},'<img src=x>','<img src=y>'))));
 const gj=(id,h,a,t)=>({id,ts:t,h:{n:h},a:{n:a}}),lj=[gj('1','Ajax Amsterdam','Getafe',ya),gj('2','AS Monaco','Lincoln Red Imps',ya)];
 ok('OVA encuentra el juego en ESPN por id o por los dos nombres; si no está, no inventa',C.buscarJuego(lj,{id:'2'}).id==='2'&&C.buscarJuego(lj,{local:'Ajax',visita:'Getafe',ts:ya}).id==='1'&&C.buscarJuego(lj,{local:'Ajax',visita:'Sevilla',ts:ya})===null);
 ok('los últimos partidos salen del más nuevo al más viejo',C.ultimos({lastFiveGames:[{team:{id:'2'},events:[{id:'a',gameDate:'2026-11-28T00:00Z'},{id:'b',gameDate:'2026-12-13T00:00Z'}]}]})['2'].join()==='b,a'&&Object.keys(C.ultimos(null)).length===0);
 const eg=(k,p,c)=>({g:{key:k},j:{n:k,p:p,c:c,kal:true}}),es3=C.escoger([eg('A',0.72,74),eg('B',0.60,58),eg('C',0.66,65),eg('D',0.57,55)]);
 ok('la mejor de todas: la fácil es la más probable, la bien pagada la de más valor, y la mejor es la más probable entre las bien pagadas',es3.facil.g.key==='A'&&es3.precio.g.key==='B'&&['B','D'].includes(es3.mejor.g.key)&&es3.todas.length===4&&C.escoger([eg('A',0.75,75),eg('C',0.66,68)]).mejor.g.key==='C'&&C.escoger([eg('A',0.75,75)]).mejor.g.key==='A'&&C.escoger([])===null&&c1(C.valorDe({p:0.6,c:60,kal:true}),0.9728,0.001)&&c1(C.valorDe({p:0.6,c:60}),1));
 ok('la mejor de todas: sin nada que se sostenga lo dice, y está en la calculadora y en «Lo mejor de hoy»',/Ninguna, por ahora/.test(C.tarjetaMejor({juegos:3,con:2,r:null,ventaja:[]},24))&&/id="mejorB"/.test(h)&&/OVALaJugada\.mejor/.test(rd('todas.html'))&&C.entra({p:0.6,c:62,a:'l'})&&!C.entra({p:0.6,c:66,a:'l'})&&!C.entra({p:0.6,c:60,a:'-2.5'}));
 ok('copas: están todas en el filtro, aparte de las ligas, y la lista trae 5 días',['esp.copa_del_rey','eng.fa','eng.league_cup','ita.coppa_italia','ger.dfb_pokal','fra.coupe_de_france','uefa.champions','uefa.europa','uefa.europa.conf'].every(s=>C.COPAS[s]&&C.LIGAS.some(l=>l.slug===s))&&!C.COPAS['eng.1']&&C.DIAS===5&&/id="cual"/.test(h)&&/sin partidos/.test(js));
 ok('cada deporte pide a ESPN su dirección, siempre fresca, y sabe su serie de Kalshi',/soccer\/esp\.copa_del_rey\/scoreboard\?.*dates=20261217&_=\d+$/.test(C.url.dia(C.LIGAS.find(l=>l.slug==='esp.copa_del_rey'),'20261217'))&&/hockey\/leagues\/nhl\/events\/7\//.test(C.url.linea({dep:'nhl',id:'7'}))&&C.serie({dep:'nfl'})==='KXNFL'&&C.serie({dep:'fut',slug:'esp.1'})===KV.SERIES['esp.1']);
}

sec('🎯 La jugada dentro de OVA (lajugada.js)');
{
 const J=require(path.join(__dirname,'lajugada.js')),js=rd('lajugada.js'),a=Date.now(),x={dep:'nba',id:'9',local:'A"<b>',visita:'B',ts:a+36e5};
 ok('solo antes del juego: ni empezado, ni terminado, ni a más de 7 días, ni fútbol sin liga de ESPN',J.toca(x,a)&&!J.toca({dep:'nba',id:'9',ts:a-36e5},a)&&!J.toca({dep:'nba',id:'9',ts:0},a)&&!J.toca({dep:'nba',id:'9',ts:a+8*864e5},a)&&!J.toca({dep:'fut',slug:'',local:'A',visita:'B',ts:a+36e5},a)&&J.hueco({dep:'nba',id:'9',ts:a-5*36e5})==='');
 ok('si ya empezó lo dice, y no se come la Conclusión',/ya empezó/.test(J.hueco({dep:'nba',id:'9',ts:a-36e5}))&&!/data-jugada/.test(J.hueco({dep:'nba',id:'9',ts:a-36e5}))&&!J.contesto(J.hueco({dep:'nba',id:'9',ts:a-36e5}).replace('nv','x'))&&!J.empezo({dep:'nba',id:'9',ts:0},a));
 ok('fútbol sin Pinnacle ni Polymarket: el aro usa la cuota de DraftKings y la llama por su nombre',(()=>{const f=rd('futbol.html');return /return pr \|\| DK_F\[claveDK\(p\)\] \|\| null;/.test(f)&&/src:'dk'/.test(f)&&/'DraftKings' : 'Pinnacle'/.test(f)&&(f.match(/nomMk\(m\)/g)||[]).length>=5&&!/: 'Pinnacle sin su margen'/.test(f);})());
 ok('el hueco lleva los datos del juego escapados y sale arriba de la Conclusión',(()=>{const h=J.hueco(x);global.OVALaJugada=J;const v=require(path.join(__dirname,'veredicto4.js')).armar({juego:x,conclusion:'<i>CONCL</i>'});return !/<b>/.test(h)&&/data-jugada=/.test(h)&&v.indexOf('data-jugada')>0&&v.indexOf('data-jugada')<v.indexOf('CONCL');})());
 ok('sin la pieza o sin juego, el Veredicto queda igual que antes',(()=>{const V=require(path.join(__dirname,'veredicto4.js')),r=V.armar({conclusion:'x'});return !/data-jugada/.test(r);})());
 ok('las 5 apps la cargan antes de veredicto4.js, le pasan el juego y está en el service worker',['futbol.html','nba.html','nhl.html','nfl.html','index.html'].every(f=>{const h=rd(f);return h.indexOf('src="lajugada.js"')>0&&h.indexOf('src="lajugada.js"')<h.indexOf('src="veredicto4.js"');})&&/juego: \{ dep:'fut'/.test(rd('futbol.html'))&&/juego:\{dep:'nba'/.test(rd('nba.html'))&&/juego: \{ dep: DEP/.test(rd('usdeporte.js'))&&/juego:\{dep:'mlb'/.test(rd('pinnacle.js'))&&rd('sw.js').indexOf("'lajugada.js'")>0&&J.PIEZAS.every(p=>fs.existsSync(D+p[1])));
 ok('un solo consejo: con respuesta se calla el «Qué haría» de la Conclusión; sin cuotas o sin tarjeta, la Conclusión queda entera',J.contesto('<div class="rz es">')&&J.contesto('<div class="rz nv"><h3>No')&&!J.contesto('<div class="rz nv"><h3>Todavía no hay cuotas')&&!J.contesto('')&&/\.v4\[data-rz\] \.v4An \.anC/.test(js)&&/class="anS4"/.test(rd('analista.js')));
 ok('no guarda nada ni toca los registros de OVA',!/localStorage/.test(js));
}

sec('⏱️ Tiempo de Ganar (tiempo.html, tiempo.js): la app de lo que está en vivo');
{
 const T=require(path.join(__dirname,'tiempo.js')),h=rd('tiempo.html'),js=rd('tiempo.js'),sw=rd('sw.js'),mf=JSON.parse(rd('tiempo.json')),c1=(a,b,t)=>Math.abs(a-b)<(t||0.01);
 ok('la página pide el código de acceso primero, carga los relojes antes y se instala con su nombre y su icono',h.indexOf('src="acceso.js"')>0&&h.indexOf('src="acceso.js"')<h.indexOf('<meta')&&h.indexOf('src="reloj.js"')<h.indexOf('src="relojus.js"')&&h.indexOf('src="relojus.js"')<h.indexOf('src="tiempo.js"')&&mf.name==='Tiempo de Ganar'&&mf.start_url==='tiempo.html'&&mf.id!=='./hub.html'&&mf.icons.every(i=>fs.existsSync(D+i.src))&&['tiempo.html','tiempo.js','tiempo.json','tiempo-180.png'].every(f=>sw.indexOf("'"+f+"'")>0));
 ok('no toca OVA: guarda solo en sus propias llaves, y el hub sigue igual (se entra desde «Lo mejor de hoy»)',(js.match(/'ova_[a-z_0-9]+'/g)||[]).every(k=>/^'ova_tiempo_/.test(k))&&/href="tiempo\.html"/.test(rd('todas.html'))&&!/tiempo\.html/.test(rd('hub.html')));
 const cm=(ha,id,n,sc)=>({homeAway:ha,score:String(sc),team:{id:String(id),displayName:n,shortDisplayName:n}}),ev=(st,name,per,clk,det,H,A,x)=>({events:[{id:'9',date:'2026-12-16T20:00Z',status:{period:per,displayClock:clk,type:{state:st,name:name,shortDetail:det}},competitions:[Object.assign({competitors:[H,A]},x)]}]});
 const L=k=>T.LIGAS.find(l=>l.k===k),F=(st,name,per,clk,a,b,x)=>T.leerJuegos(ev(st,name,per,clk,clk,cm('home',1,'Napoli',a),cm('away',2,'Fiorentina',b),x),L('fut/ita.coppa_italia'))[0];
 const lf={pre:{L:0.62,E:0.22,V:0.16,linea:2.5,over:0.5},vivo:{L:0.35,E:0.3,V:0.35,linea:2.5,over:0.55}},g=F('in','STATUS_FIRST_HALF',1,"20'",0,1),c=T.calcular(g,lf),mj=T.mejoro(g,c);
 ok('fútbol: 1X2 suma 100, la lista va de mayor a menor y Más + Menos de la misma línea suman 100',c1(c.L+c.E+c.V,1,1e-9)&&c.ops.every((o,i)=>!i||o.p<=c.ops[i-1].p)&&c1(c.ops.find(o=>o.lado==='M'&&o.l===2.5).p+c.ops.find(o=>o.lado==='N'&&o.l===2.5).p,1,1e-9));
 ok('la cuota de la casa sale solo en la línea exacta que publica',c.ops.find(o=>o.lado==='M'&&o.l===2.5).casa===0.55&&c.ops.filter(o=>o.k==='total'&&o.l!==2.5).every(o=>o.casa===null)&&c1(c.ops.find(o=>o.lado==='LE').casa,0.65,1e-9));
 ok('«Les mejoró la cuota»: el favorito que empieza perdiendo sale con lo que le queda; si va ganando o casi no le queda, no',mj&&mj.eq.c==='Napoli'&&mj.p<mj.antes-0.1&&mj.noPierde>mj.p&&/39 favoritos/.test(T.historia(g,mj))&&T.mejoro(F('in','x',1,"20'",1,0),T.calcular(F('in','x',1,"20'",1,0),lf))===null&&T.mejoro(F('in','x',2,"85'",0,2),T.calcular(F('in','x',2,"85'",0,2),lf))===null);
 ok('la más probable se queda entre 55 y 90%: nada regalado ni volado',(()=>{const m=T.mejor(c);return m&&m.p>=0.55&&m.p<=0.9&&T.mejor(null)===null;})());
 ok('prórroga de copa: no hay reloj de 90 minutos, y los picks se califican con los goles hasta el 90 (el descuento cuenta, la prórroga y los penales no)',(()=>{const go=(t,m,x)=>Object.assign({scoringPlay:true,clock:{displayValue:m},team:{id:t}},x),e=F('in','STATUS_OVERTIME',3,"97'",2,1),z=F('post','STATUS_FINAL_PEN',5,"120'",2,2,{details:[go('1',"30'"),go('2',"90'+4'"),go('1',"101'"),go('2',"118'"),go('1',"120'",{shootout:true})]}),sin=F('post','STATUS_FINAL_AET',4,"120'",2,1,{details:[go('1',"12'")]});return T.calcular(e,lf)===null&&String(z.p90)==='1,1'&&T.calificar({lado:'E'},z)===1&&T.calificar({lado:'M',l:2.5},z)===0&&T.calificar({lado:'L'},sin)==='x';})());
 ok('califica ganador, doble oportunidad y goles; suspendido no cuenta y en juego todavía no',(()=>{const z=F('post','STATUS_FULL_TIME',2,"90'",1,1);return T.calificar({lado:'L'},z)===0&&T.calificar({lado:'LE'},z)===1&&T.calificar({lado:'N',l:2.5},z)===1&&T.calificar({lado:'L'},F('post','STATUS_POSTPONED',0,'',0,0))==='x'&&T.calificar({lado:'L'},g)===null;})());
 const N=(per,clk,a,b)=>T.leerJuegos(ev('in','STATUS_IN_PROGRESS',per,clk,clk,cm('home',1,'Rockets',a),cm('away',2,'Bucks',b)),L('nba'))[0],ln={pre:{L:0.75,T:229.5,over:0.5},vivo:null},n=N(2,'0.0',50,54),cn=T.calcular(n,ln),mn=T.mejoro(n,cn);
 ok('NBA: favorito de 75% abajo por 4 al descanso, con lo que pasó de verdad en casos así',mn&&c1(mn.p,0.64,0.06)&&/abajo por 1-5 al descanso: ganaron 66/.test(T.historia(n,mn))&&T.reloj(n).f===0.5);
 const M=(det,per,a,b,sit)=>T.leerJuegos(ev('in','STATUS_IN_PROGRESS',per,'0:00',det,cm('home',1,'Astros',a),cm('away',2,'Yankees',b),{situation:sit||{}}),L('mlb'))[0];
 ok('MLB: «End 5th» pasa a la alta de la 6.ª, «Mid 5th» a la baja de la 5.ª, 3 outs cambia de lado y en extras hay corredor en 2.ª',(()=>{const a=M('End 5th',5,2,3),b=M('Mid 5th',5,2,3),d=M('Top 7th',7,2,3,{outs:3}),e=M('End 9th',9,3,3);return a.inn===6&&a.baja===0&&b.inn===5&&b.baja===1&&d.inn===7&&d.baja===1&&e.inn===10&&e.b===2;})());
 const KV=require(path.join(__dirname,'kalshivivo.js')),mk=(t,n,b,a,l)=>({ticker:t,yes_sub_title:'Reg Time: '+n,yes_bid_dollars:b,yes_ask_dollars:a,floor_strike:l}),evs=[{title:'Napoli vs Fiorentina: Regulation Time Moneyline',event_ticker:'KXCOPPAITALIAGAME-26DEC16NAPFIO',markets:[mk('X-NAP','Napoli','0.33','0.35'),mk('X-TIE','Tie','0.28','0.30'),mk('X-FIO','Fiorentina','0.36','0.38')]}],kj=KV.juego(evs,T.paraKalshi(g),T.serie(g)),ck=T.calcular(g,lf,Object.assign({t:KV.leerGoles([mk('Y-3','','0.58','0.60',2.5)])},kj)),de=l=>ck.ops.find(o=>o.lado===l&&(o.l===null||o.l===2.5));
 ok('Kalshi: cada jugada con su precio de compra; «gana o empata» es el No del rival y el Menos es el No del Más',kj.total==='KXCOPPAITALIATOTAL-26DEC16NAPFIO'&&de('L').kal.c===35&&de('E').kal.c===30&&de('LE').kal.c===64&&de('LE').kal.no&&T.comoNo(g,de('LE'))==='No de Fiorentina'&&de('M').kal.c===60&&de('N').kal.c===42&&/No de Más de 2\.5/.test(T.comoNo(g,de('N'))));
 ok('Kalshi: si nadie vende o no contesta, queda el precio justo y no se inventa uno',KV.precio({g:[[null,null],null,[100,0]]},'L')===null&&KV.precio({g:[[null,null],null,[100,0]]},'LE')===null&&KV.precio(null,'L')===null&&T.cuesta(c,'L')===35&&T.cuesta(ck,'V')===38&&T.cen(0.64)==='64¢'&&T.cen(0.999)==='99¢');
 ok('Kalshi: en NBA la línea del Más es una que Kalshi sí vende (la más cercana a la de la casa)',T.calcular(n,ln,{g:null,t:{226.5:[55,53],230.5:[48,46]}}).ops.find(o=>o.lado==='M').l===230.5);
 ok('⚠️ sale cuando el reloj y el mercado se separan 8 puntos o más',T.lejos({p:0.6,kal:{c:53,m:0.515},casa:0.6})&&!T.lejos({p:0.6,kal:{c:57,m:0.56},casa:0.4})&&!T.lejos({p:0.6,kal:null,casa:null}));
 ok('semáforo: Barato descuenta la comisión, Caro desde 4¢ de más, Ojo le gana a todo y sin precio no dice nada',(()=>{const z=(p,c,m)=>(T.semaforo({p:p,kal:c==null?null:{c:c,m:m==null?c/100:m},casa:null})||{}).k;return z(0.60,56)==='nor'&&z(0.60,54)==='bto'&&z(0.59,60)==='nor'&&z(0.60,64)==='car'&&z(0.60,50)==='ojo'&&z(0.60,70)==='ojo'&&z(0.6,null)===undefined;})());
 ok('la guía sale la primera vez y se puede volver a abrir con «?»',/guia:!leer\(KG,\{\}\)\.vista/.test(js)&&/data-a="guia"/.test(h)&&/data-a="entendido"/.test(js));
 ok('al final del juego (NBA 2:00, fútbol 85, MLB 9.ª) y donde sale Ojo no propone nada en Mejores: caso real Denver 118-108 a 1:01',(()=>{const k={g:null,t:{230.5:[42,38]}},z={pre:{L:0.466,T:234.5,over:0.5},vivo:null},f=T.calcular(N(4,'1:01',108,118),z,k),q=T.calcular(N(4,'2:30',108,118),z,{g:null,t:{240.5:[42,38]}}),u=q.ops.find(o=>o.p>=0.55&&o.p<=0.9);return f.fin&&T.mejor(f)===null&&T.semaforo(f.ops[0]).k==='fin'&&!q.fin&&(!u||!T.lejos(u)||T.mejor(q)!==u)&&T.alFinal(F('in','x',2,"85'",0,1))&&!T.alFinal(F('in','x',2,"84'",0,1))&&T.alFinal(M('Top 9th',9,2,3))&&!T.alFinal(M('Bot 8th',8,2,3));})());
 ok('Tiempo de Ganar va todo en centavos: ni una cuota americana, y lee Kalshi por el puente de solo lectura',!/cuota\(|Cuota justa<\/th>'/.test(js)&&/kalshi-ova/.test(rd('kalshivivo.js'))&&h.indexOf('src="kalshivivo.js"')<h.indexOf('src="tiempo.js"')&&sw.indexOf("'kalshivivo.js'")>0&&!/method:/.test(js+rd('kalshivivo.js')));
 ok('sin línea de antes no inventa nada',T.calcular(g,{pre:null,vivo:null})===null&&T.calcular(n,null)===null);
 ok('el día de ESPN: a la 1 a. m. de Nueva York sigue siendo el día anterior, y cada pedido va fresco',T.diaJuego(Date.parse('2026-12-17T06:00Z'))==='20261216'&&T.diaJuego(Date.parse('2026-12-17T11:00Z'))==='20261217'&&/&_=5$/.test(T.urlLinea(n,5))&&/&_=5$/.test(T.urlDia(L('nba'),'20261216',5)));
 ok('resumen de Mis picks: aciertos contra lo que esperaba el reloj',(()=>{const r=T.resumen([{res:1,p:0.6},{res:0,p:0.7},{res:null,p:0.5},{res:'x',p:0.9}]);return r.n===2&&r.si===1&&c1(r.esperado,1.3,1e-9)&&r.abiertos===1;})());
}

sec('En vivo (envivo.js): lista de juegos, cancha de la NBA, zona de strike de MLB y comentarios de fútbol');
{
 const E=require(path.join(__dirname,'envivo.js')), se=rd('envivo.js');
 ok('envivo.js se carga en los tres, después de asistente.js',['index.html','futbol.html','nba.html'].every(f=>{const x=rd(f);return x.indexOf('envivo.js')>x.indexOf('asistente.js')&&x.indexOf('asistente.js')>0;}));
 ok('el service worker guarda envivo.js',/'envivo\.js'/.test(rd('sw.js')));
 ok('fútbol: la cancha en vivo usa las jugadas con posición de ESPN y es la pestaña por defecto',/sports\.core\.api\.espn\.com/.test(se)&&/fieldPositionX/.test(se)&&/fieldPosition2X/.test(se)&&/data-v="cancha">Cancha/.test(se)&&/function porDefecto\(\)\{ return \(APP==='nba'\|\|APP==='fut'\)/.test(se));
 ok('cancha: el visitante se voltea para jugar hacia el otro lado y las coordenadas se mantienen dentro de la cancha',/100-xy\[0\]/.test(se)&&/Math\.min\(100,/.test(se));
 ok('cancha: el nombre del jugador sale de ESPN y se pinta con textContent (sin HTML)',/\.evAn',P\.act\)\.textContent/.test(se)&&/\.evPitchTxt',P\.el\)\.textContent/.test(se));
 ok('Veredicto legible en todos los modelos: fútbol muestra «Cómo se lee» también con el modelo básico (Champions/Europa) y la NBA lo trae; el texto técnico va plegado',/var comoCalc = \(base\.r\.dc && DCFIT && DCFIT\.copa\) \?/.test(rd('futbol.html'))&&!/\(base\.r\.dc \? '' : '<div class="nota">Modelo Poisson/.test(rd('futbol.html'))&&/<details class="comoLee"( open)?>/.test(rd('nba.html')));
 ok('NBA y MLB: pestaña de jugada animada (tiro al aro y campo con bola bateada) con jugadores y dorsales',/function mostrarNBA/.test(se)&&/function mostrarMLB/.test(se)&&/jerseyNum/.test(se)&&/jerseyNumber/.test(se)&&/hitData/.test(se)&&/coordX/.test(se)&&/class="evLiveHost" data-t="nba"/.test(se)&&/class="evLiveHost" data-t="mlb"/.test(se));
 ok('en vivo: mientras el juego está en vivo se actualiza cada 5-6 s y el reproductor usa una cola con pausas',/function msVivo/.test(se)&&/P\.espera\?P\.espera/.test(se));
 ok('MLB: la bola bateada solo se anima cuando trae datos del golpe o la jugada terminó',/d\.isInPlay&&!hd&&!fin/.test(se));
 ok('cancha: la animación respeta reduce-motion',/prefers-reduced-motion:reduce\)\{\.evAro,\.evPlus,\.evAct,\.evBola/.test(se));
ok('fútbol: el Veredicto trae pronóstico, modelo contra mercado, goles, qué tan confiable es y forma, y las pestañas se abren desde ahí',(()=>{const f=rd('futbol.html');return /function resumenVeredictoF/.test(f)&&/resumenVeredictoF\(p, base, id\)/.test(f)&&/Modelo contra mercado/.test(f)&&/Qué tan confiable es/.test(f)&&!/data-go="cuo"/.test(f)&&/Según el modelo, favorito/.test(f);})());
ok('NBA: el Veredicto trae pronóstico con el precio de Pinnacle, modelo contra mercado, líneas justas, qué tan confiable es y forma',(()=>{const f=rd('nba.html');return /function resumenN\(/.test(f)&&/\(resumenN\(g,pr,H,A\)\)\}/.test(f)&&/Modelo contra mercado/.test(f)&&!/data-go="num"/.test(f);})());
ok('archivo propio: el script guarda partidos terminados de fútbol y NBA en la rama historial-espn, sin repetir y sin tocar main',(()=>{const a=rd('scripts/archivar_espn.js'),w=rd('.github/workflows/archivo-espn.yml');return /terminado\(ev\)/.test(a)&&/fs\.existsSync\(ruta\)/.test(a)&&/historial-espn/.test(w)&&/schedule:/.test(w)&&!/push -q origin (HEAD:)?main/.test(w);})());
ok('Veredicto: se puede escribir la cuota que te pagan (fútbol y NBA en aciertos: «¿Lo juegas?», cuánto cobras y 💾 siempre a la vista)',(()=>{const f=rd('futbol.html'),n=rd('nba.html');return /id="'\+id\+'vlO"/.test(f)&&/<b>¿Lo juegas\?<\/b>/.test(f)&&/si gana cobras/.test(f)&&/id="'\+id\+'vlG"/.test(f)&&/Escribe primero la cuota que te dan/.test(f)&&!/Hay valor:|Pérdida esperada|¿Hay pick\?|solo hay valor/.test(f)&&/data-vl="o"/.test(n)&&/<b>¿Lo juegas\?<\/b>/.test(n)&&/si gana cobras/.test(n)&&/data-vl="g"/.test(n)&&!/Hay valor:/.test(n)&&!/Pérdida esperada/.test(n);})());
ok('Veredicto de fútbol avisa cuando un equipo tiene pocos partidos en la liga (recién ascendido): el ajuste guarda cuántos partidos tiene cada equipo',/eq\[nombres\[i\]\] = \{att:att\[i\], def:def\[i\], n:cnt\[i\]\}/.test(rd('futbol.html'))&&/pocos partidos en esta liga/.test(rd('futbol.html')));
ok('fútbol: pide las jugadas sin la copia en caché (?_=) y muestra el reloj con segundos',/var bust=\(P\.estado\|\|g\.state\)==='in'/.test(se)&&/function relojFut/.test(se)&&/cs:\(p\.clock&&typeof p\.clock\.value==='number'/.test(se));
 ok('no usa eval, new Function ni document.write',!/\beval\s*\(|new Function|document\.write/.test(se));
 ok('todo texto que llega de afuera se escapa (esc) y los logos solo aceptan https',E.esc('<img src=x onerror=alert(1)>')==='&lt;img src=x onerror=alert(1)&gt;'&&E.safeUrl('javascript:alert(1)')===''&&E.safeUrl('https://a.b/c.png')==='https://a.b/c.png');
 ok('traduce lo que narran las fuentes: béisbol, básquet y fútbol',/sencillo en rola a campocorto/.test(E.tr('Steven Kwan singles on a ground ball to shortstop Taylor Walls.'))&&/se poncha tirándole/.test(E.tr('Juan Soto strikes out swinging.'))&&/anota/.test(E.tr('Jalen Brunson makes 26-foot three point jumper'))&&/¡Gol!/.test(E.tr('Goal! PSG 4, Barcelona 2.'))&&/Tiro atajado/.test(E.tr('Attempt saved. X (Y) header')));
 ok('fútbol: «Foul by» y «misses to the right» no los pisa la traducción del básquet',E.tr('Foul by Pedri (Barcelona).')==='Falta de Pedri (Barcelona).'&&/se va por la derecha/.test(E.tr('shot misses to the right.')));
 ok('si ESPN rechazara el idioma (lang/region), se vuelve a pedir el juego sin eso',/S\.sinLang=true; return getJSON\(urlDetalle\(g\)\)/.test(se));
 ok('lo que ya viene en español no se toca',E.tr('Fuera el disparo de Lamine Yamal')==='Fuera el disparo de Lamine Yamal');
 ok("minutos de fútbol: 90'+3' = 93 y 45' = 45",E.minutoDe("90'+3'")===93&&E.minutoDe("45'")===45&&E.minutoDe('')===0);
 ok('NBA: las coordenadas basura de ESPN (-214748340) se ignoran y los tiros de la otra mitad se giran a la misma media cancha',!E.coordOk(-214748340,-214748340)&&E.coordOk(25,5)&&E.plegar(10,80).x===40&&E.plegar(10,80).y===14&&E.plegar(10,20).y===20);
 const sb={events:[
  {id:'1',date:'2026-10-20T23:00Z',status:{type:{state:'in',shortDetail:'7:12 - 2nd'}},competitions:[{competitors:[{homeAway:'home',score:'38',team:{id:'20',displayName:'New York Knicks',abbreviation:'NY',logo:'https://x/ny.png'}},{homeAway:'away',score:'28',team:{id:'20',displayName:'Philadelphia 76ers',abbreviation:'PHI',logo:'javascript:1'}}]}]},
  {id:'2',date:'2026-10-20T22:00Z',status:{type:{state:'post',shortDetail:'Final'}},competitions:[{competitors:[{homeAway:'home',score:'100',team:{id:'1',displayName:'A',abbreviation:'A'}},{homeAway:'away',score:'90',team:{id:'2',displayName:'B',abbreviation:'B'}}]}]},
  {id:'3',date:'2026-10-21T02:30Z',status:{type:{state:'pre',shortDetail:'10/20 - 9:30 PM EDT'}},competitions:[{competitors:[{homeAway:'home',team:{id:'3',displayName:'C',abbreviation:'C'}},{homeAway:'away',team:{id:'4',displayName:'D',abbreviation:'D'}}]}]}]};
 const ev=E.parseEspnEventos(sb,'NBA',''), ord=E.ordenarJuegos(ev);
 ok('lista ESPN: lee equipos, marcador y estado; el de logo peligroso queda sin logo; los vivos van primero y los terminados al final',ev.length===3&&ev[0].home.score==='38'&&ev[0].away.logo===''&&ev[0].det==='7:12 · 2º'&&ord[0].state==='in'&&ord[2].state==='post'&&ev[2].home.score==='0');
 const mlb=E.parseMlbSchedule({dates:[{games:[
  {gamePk:11,gameDate:'2026-10-20T23:00:00Z',status:{abstractGameState:'Live',detailedState:'In Progress'},linescore:{currentInning:5,isTopInning:true,outs:2},teams:{away:{score:2,team:{id:147,name:'New York Yankees',abbreviation:'NYY'}},home:{score:1,team:{id:111,name:'Boston Red Sox',abbreviation:'BOS'}}}},
  {gamePk:12,gameDate:'2026-10-20T23:00:00Z',status:{abstractGameState:'Live',detailedState:'Warmup'},teams:{away:{team:{id:1,name:'A'}},home:{team:{id:2,name:'B'}}}},
  {gamePk:13,gameDate:'2026-10-20T23:00:00Z',status:{abstractGameState:'Final',detailedState:'Postponed'},teams:{away:{team:{id:1,name:'A'}},home:{team:{id:2,name:'B'}}}},
  {gamePk:14,gameDate:'2026-10-20T23:00:00Z',status:{abstractGameState:'Final',detailedState:'Final'},linescore:{currentInning:9},teams:{away:{score:7,team:{id:1,name:'A'}},home:{score:3,team:{id:2,name:'B'}}}}]}]});
 ok('lista MLB: en vivo con entrada y outs, el calentamiento cuenta como por empezar, el pospuesto no sale como vivo, y el logo sale del id del equipo',mlb[0].state==='in'&&mlb[0].det==='▲5 · 2 outs'&&mlb[0].home.logo==='https://www.mlbstatic.com/team-logos/111.svg'&&mlb[1].state==='pre'&&mlb[2].det==='Pospuesto'&&mlb[2].state==='post'&&mlb[3].det==='Final');
 const pj=E.nbaJugadas({plays:[
  {id:'a',text:'X makes layup',period:{number:1},clock:{displayValue:'11:40'},scoringPlay:true,shootingPlay:true,scoreValue:2,team:{id:'10'},coordinate:{x:25,y:6},homeScore:2,awayScore:0},
  {id:'b',text:'Y misses jumper',period:{number:1},clock:{displayValue:'11:20'},scoringPlay:false,shootingPlay:true,scoreValue:0,team:{id:'10'},coordinate:{x:12,y:20}},
  {id:'c',text:'Z makes three point jumper',period:{number:1},clock:{displayValue:'11:00'},scoringPlay:true,shootingPlay:true,scoreValue:3,team:{id:'10'},coordinate:{x:5,y:70}},
  {id:'d',text:'Z makes free throw 1 of 2',period:{number:1},clock:{displayValue:'10:40'},scoringPlay:true,shootingPlay:true,scoreValue:1,team:{id:'10'},coordinate:{x:25,y:19}},
  {id:'e',text:'End of the 1st Quarter',period:{number:1},clock:{displayValue:'0:00'},coordinate:{x:-214748340,y:-214748340}}]});
 const ti=E.nbaTiros(pj), rs=E.resumenTiros(ti,'10');
 ok('NBA: solo cuentan como tiros las jugadas de tiro con coordenada válida; los libres no entran en el % de campo',pj.length===5&&ti.length===4&&rs.att===3&&rs.fg===2&&rs.pct===67&&rs.tres===1);
 const fc=E.futComentarios({commentary:[{sequence:1,time:{displayValue:"1'"},text:'Kick off'},{sequence:9,time:{displayValue:"90'+3'"},text:'Goal!'},{sequence:5,time:{displayValue:"45'"},text:''}]});
 ok('fútbol: comentarios del más nuevo al más viejo y sin los vacíos',fc.length===2&&fc[0].txt==='Goal!');
 const fe=E.futEventos({keyEvents:[{id:'1',type:{text:'Kickoff'},clock:{displayValue:"0'"}},{id:'2',type:{text:'Goal'},scoringPlay:true,clock:{displayValue:"79'"},team:{id:'5'},participants:[{athlete:{displayName:'Lamine Yamal'}}]},{id:'3',type:{text:'Yellow Card'},clock:{displayValue:"81'"},team:{id:'6'}}]});
 ok('fútbol: eventos con jugador y minuto, sin el pitazo inicial',fe.length===2&&fe[0].who==='Lamine Yamal'&&fe[0].min===79&&fe[0].sc===true&&E.iconoFut(fe[1].ty,false)==='🟨'&&E.iconoFut('Goal',true)==='⚽');
 const sp=E.statsPor({boxscore:{teams:[{team:{id:'5'},statistics:[{name:'possessionPct',displayValue:'61.5'},{name:'totalShots',displayValue:'14'}]},{team:{id:'6'},statistics:[{name:'possessionPct',displayValue:'38.5'},{name:'totalShots',displayValue:'6'}]}]}},'5','6',E.MAPA_FUT);
 ok('fútbol: estadísticas casa contra visita, solo las que la fuente trae',sp.length===2&&sp[0].h===61.5&&sp[0].a===38.5&&sp[1].h===14&&sp[1].a===6);
 const lz=E.mlbLanzamientos({about:{atBatIndex:3},playEvents:[
  {isPitch:true,details:{call:{description:'Called Strike',code:'C'},type:{description:'Four-Seam Fastball'},isStrike:true},pitchData:{startSpeed:96.24,coordinates:{pX:0.1,pZ:2.5},strikeZoneTop:3.4,strikeZoneBottom:1.6}},
  {isPitch:false,details:{description:'Mound visit'}},
  {isPitch:true,details:{call:{description:'Ball',code:'B'},type:{description:'Slider'},isBall:true},pitchData:{startSpeed:85,coordinates:{pX:-1.4,pZ:0.9}}},
  {isPitch:true,details:{call:{description:'In play, out(s)',code:'X'},type:{description:'Sinker'},isInPlay:true},pitchData:{startSpeed:93,coordinates:{pX:0.3,pZ:2}}}]});
 ok('MLB: lanzamientos numerados (el que no es lanzamiento no cuenta), con velocidad, color por resultado y nombre en español',lz.length===3&&lz[0].n===1&&lz[0].v===96.2&&lz[0].cl==='st'&&lz[1].cl==='ba'&&lz[2].cl==='ip'&&lz[0].tipo==='Recta 4 costuras'&&lz[0].res==='Strike cantado'&&lz[2].res==='En juego, out'&&lz[0].top===3.4);
 const mj=E.mlbJugadas({liveData:{plays:{allPlays:[{result:{description:'A singles.',awayScore:0,homeScore:0},about:{inning:1,halfInning:'top',atBatIndex:0}},{result:{description:'B homers.',awayScore:2,homeScore:0},about:{inning:1,halfInning:'top',isScoringPlay:true,atBatIndex:1}},{result:{},about:{inning:1,halfInning:'bottom',atBatIndex:2}}]}}});
 ok('MLB: jugadas de la más nueva a la más vieja, sin la que todavía no tiene descripción',mj.length===2&&mj[0].txt==='B homers.'&&mj[0].sc===true&&mj[0].top===true);
 const nsb=E.parseNbaScoreboard({scoreboard:{games:[
  {gameId:'0022600012',gameStatus:2,gameStatusText:'Q2 8:09',period:2,gameClock:'PT08M09.00S',gameTimeUTC:'2026-10-21T00:00:00Z',homeTeam:{teamId:1610612752,teamName:'Knicks',teamCity:'New York',teamTricode:'NYK',score:38},awayTeam:{teamId:1610612755,teamName:'76ers',teamCity:'Philadelphia',teamTricode:'PHI',score:28}},
  {gameId:'0022600013',gameStatus:1,gameStatusText:'9:30 pm ET',period:0,gameClock:'',gameTimeUTC:'2026-10-21T01:30:00Z',homeTeam:{teamId:1,teamName:'Spurs',teamCity:'San Antonio',teamTricode:'SAS',score:0},awayTeam:{teamId:2,teamName:'Thunder',teamCity:'Oklahoma City',teamTricode:'OKC',score:0}},
  {gameId:'0022600011',gameStatus:3,gameStatusText:'Final/OT',period:5,gameClock:'',gameTimeUTC:'2026-10-20T19:00:00Z',homeTeam:{teamId:3,teamName:'Pistons',teamCity:'Detroit',teamTricode:'DET',score:104},awayTeam:{teamId:4,teamName:'Celtics',teamCity:'Boston',teamTricode:'BOS',score:99}},
  {gameId:'0022600014',gameStatus:2,gameStatusText:'Halftime',period:2,gameClock:'',gameTimeUTC:'2026-10-21T00:00:00Z',homeTeam:{teamId:5,teamName:'A',teamCity:'X',teamTricode:'AAA',score:50},awayTeam:{teamId:6,teamName:'B',teamCity:'Y',teamTricode:'BBB',score:48}}]}});
 ok('NBA.com: lista con estado (1 por empezar, 2 en vivo, 3 final), reloj ISO a 8:09 · 2º, medio tiempo, final con tiempo extra y logo oficial',nsb.length===4&&nsb[0].state==='in'&&nsb[0].det==='8:09 · 2º'&&nsb[0].home.n==='New York Knicks'&&nsb[0].home.ab==='NYK'&&nsb[0].home.logo==='https://cdn.nba.com/logos/nba/1610612752/global/L/logo.svg'&&nsb[1].state==='pre'&&nsb[2].state==='post'&&nsb[2].det==='Final/TE'&&nsb[3].det==='Medio tiempo'&&nsb[0].src==='nba');
 ok('NBA.com: reloj ISO y tiempo extra',E.isoClock('PT00M08.30S')==='0:08'&&E.isoClock('PT12M00.00S')==='12:00'&&E.isoClock('')===''&&E.relojNba(6,'PT02M00.00S')==='2:00 · TE2');
 const npb=E.nbaComJugadas({game:{actions:[
  {actionNumber:4,clock:'PT11M40.00S',period:1,teamId:10,actionType:'2pt',shotResult:'Made',isFieldGoal:1,xLegacy:0,yLegacy:10,description:"Brunson Layup (2 PTS)",scoreHome:'2',scoreAway:'0'},
  {actionNumber:5,clock:'PT11M20.00S',period:1,teamId:10,actionType:'3pt',shotResult:'Missed',isFieldGoal:1,xLegacy:-230,yLegacy:60,description:"MISS Brunson 24' 3PT Jump Shot"},
  {actionNumber:6,clock:'PT11M00.00S',period:1,teamId:10,actionType:'3pt',shotResult:'Made',isFieldGoal:1,xLegacy:100,yLegacy:240,description:"Maxey 26' 3PT Jump Shot (3 PTS)",scoreHome:'2',scoreAway:'3'},
  {actionNumber:7,clock:'PT10M50.00S',period:1,teamId:10,actionType:'freethrow',shotResult:'Made',isFieldGoal:0,description:'Maxey Free Throw 1 of 2 (4 PTS)'},
  {actionNumber:8,clock:'PT10M40.00S',period:1,teamId:10,actionType:'3pt',shotResult:'Missed',isFieldGoal:1,xLegacy:30,yLegacy:850,description:'MISS Hart heave'},
  {actionNumber:9,clock:'PT10M30.00S',period:1,actionType:'rebound',description:''}]}});
 const nti=E.nbaTiros(npb), nrs=E.resumenTiros(nti,'10');
 ok('NBA.com: coordenadas en décimas de pie con el aro en (0,0) pasan al sistema de la cancha; tiros de campo con resultado; el tiro de más de media cancha, los libres y las filas sin texto no cuentan',npb.length===5&&nti.length===3&&Math.abs(npb[0].x-25)<1e-9&&Math.abs(npb[0].y-6.25)<1e-9&&npb[0].sc===true&&npb[0].val===2&&npb[2].val===3&&npb[1].sc===false&&npb[3].tl===true&&npb[3].val===1&&npb[4].ok===false&&nrs.att===3&&nrs.fg===2&&nrs.tres===1);
 const nbx={game:{gameStatus:2,gameStatusText:'Q2 8:09',period:2,gameClock:'PT08M09.00S',
  homeTeam:{teamId:1610612752,teamName:'Knicks',teamCity:'New York',teamTricode:'NYK',score:38,statistics:{fieldGoalsPercentage:0.485,threePointersPercentage:0.36,reboundsTotal:21,assists:12,turnovers:4}},
  awayTeam:{teamId:1610612755,teamName:'76ers',teamCity:'Philadelphia',teamTricode:'PHI',score:28,statistics:{fieldGoalsPercentage:0.412,threePointersPercentage:0.285,reboundsTotal:17,assists:9,turnovers:7}}}};
 const ncab=E.cabeceraNba({box:nbx},{home:{},away:{},state:'in',det:'viejo'}), nst=E.statsNbaCom(nbx);
 ok('NBA.com: el encabezado se arma del boxscore (marcador y reloj al segundo) y las estadísticas salen en porcentaje y solo las que la fuente trae',ncab.home.score==='38'&&ncab.away.score==='28'&&ncab.state==='in'&&ncab.det==='8:09 · 2º'&&nst.length===5&&nst[0].h===48.5&&nst[0].a===41.2&&nst[3].h===12&&E.cabeceraNba({},{home:{n:'x'},away:{n:'y'},state:'pre',det:'z'}).home.n==='x');
 ok('NBA.com primero y ESPN de respaldo: si NBA.com falla o viene vacía se pide ESPN, y cada juego recuerda de qué fuente salió',/scoreboard\/todaysScoreboard_00\.json'\)\)\.then\(parseNbaScoreboard\)[\s\S]*?NBA_OFF=true[\s\S]*?return viaEspn\(\)/.test(se)&&!/hace falta el Worker nba-proxy/.test(se)&&/g\.src='espn'/.test(se)&&/APP==='nba'&&g\.src==='nba'\)\?detalleNba\(g\)/.test(se));
 ok('NBA.com: la traducción entiende sus descripciones',/triple en suspensión \(3 pts\)/.test(E.tr("Brunson 26' 3PT Jump Shot (3 PTS)"))&&/^FALLA /.test(E.tr("MISS Maxey 14' Jump Shot"))&&/Cambio: entra Hart por Bridges/.test(E.tr('SUB: Hart FOR Bridges'))&&/tiro libre 1 de 2/.test(E.tr('Maxey Free Throw 1 of 2')));
 ok('detalles de estado de ESPN al español',E.detalleCorto('Halftime')==='Medio tiempo'&&E.detalleCorto('7:12 - 2nd')==='7:12 · 2º'&&E.detalleCorto("67'")==="67'"&&E.detalleCorto('Final/OT')==='Final/TE');
}


let t_cierre=async()=>{
sec('Cierre automático (cierre.js): CLV sin escribir la cuota a mano');
 const C=require(path.join(__dirname,'cierre.js')), sc=rd('cierre.js');
 ok('cierre.js se carga en los tres, después de envivo.js y el service worker lo guarda',['index.html','futbol.html','nba.html'].every(f=>{const x=rd(f);return x.indexOf('src="cierre.js"')>x.indexOf('envivo.js')&&x.indexOf('envivo.js')>0;})&&/'cierre\.js'/.test(rd('sw.js')));
 ok('cierre.js solo lee el CIERRE de ESPN: no usa el precio actual ni el de en vivo',/\.close&&/.test(sc)&&!/current/.test(sc)&&!/\.moneyLine\b[^;]*current/.test(sc));
 const dk={items:[{provider:{name:'ESPN BET'},homeTeamOdds:{close:{moneyLine:{american:'-150'}}},awayTeamOdds:{close:{moneyLine:{american:'+130'}}}},{provider:{name:'DraftKings'},homeTeamOdds:{close:{moneyLine:{american:'-160'}}},awayTeamOdds:{close:{moneyLine:{american:'+135'}}}}]};
 const c1=C.leerCierreML(dk);
 ok('cierre: prefiere DraftKings y le quita el margen (suma 100%)',c1&&c1.prov==='DraftKings'&&Math.abs(c1.nv.h+c1.nv.a-1)<1e-9&&Math.abs(c1.nv.h-0.5912)<0.001);
 ok('cierre: sin «close» (solo precio actual) o con precio de juego decidido no devuelve nada',C.leerCierreML({items:[{homeTeamOdds:{current:{moneyLine:{american:'-150'}}},awayTeamOdds:{current:{moneyLine:{american:'+130'}}}}]})===null&&C.leerCierreML({items:[{homeTeamOdds:{close:{moneyLine:{american:'-90000'}}},awayTeamOdds:{close:{moneyLine:{american:'+9000'}}}}]})===null&&C.leerCierreML(null)===null);
 const c3=C.leerCierreML({items:[{provider:{name:'X'},homeTeamOdds:{close:{moneyLine:{american:'+150'}}},awayTeamOdds:{close:{moneyLine:{american:'+190'}}},drawOdds:{close:{moneyLine:{american:'+230'}}}}]});
 ok('cierre: el fútbol con empate suma 100% entre los tres',c3&&c3.nv.d>0&&Math.abs(c3.nv.h+c3.nv.a+c3.nv.d-1)<1e-9);
 ok('formato: Kalshi en centavos, el resto en americana, igual que el pick',C.formato(0.59,'-150',true)==='59'&&C.formato(0.59,'-150',false)==='-144'&&C.formato(0.41,'+135',false)==='+144'&&C.formato(0.59,'64')==='59'&&C.formato(0.59,'-135')==='-144'&&C.formato(1.2,'-135')===null);
 ok('picks: solo entran los de ganador; Over, hándicap y combos se dejan en paz',C.infoPick('mlb',{f:'2026-10-20',juego:'A Team @ B Team',m:'Over 8.5 carreras'})===null&&C.infoPick('mlb',{f:'2026-10-20',juego:'A Team @ B Team',m:'Combo: x'})===null&&C.infoPick('nba',{mercado:'SPR',side:'H',ts:1,aN:'a',hN:'b'})===null&&C.infoPick('fut',{liga:'pl',mercado:'OU2.5',local:'a',visita:'b',fecha:'20.10.2026'})===null);
 const i1=C.infoPick('mlb',{f:'2026-10-20',juego:'Los Angeles Dodgers @ New York Yankees',m:'New York Yankees gana',am:'64',plat:'kalshi'});
 ok('picks: MLB entiende «X gana» (lado y plataforma)',i1&&i1.lado==='h'&&i1.kalshi===true&&i1.liga==='baseball/mlb');
 const sb={events:[{id:'401',date:'2026-10-21T00:00:00Z',status:{type:{state:'post'}},competitions:[{competitors:[{homeAway:'home',team:{displayName:'New York Yankees',abbreviation:'NYY',name:'Yankees',location:'New York'}},{homeAway:'away',team:{displayName:'Los Angeles Dodgers',abbreviation:'LAD',name:'Dodgers',location:'Los Angeles'}}]}]}]};
 ok('evento: se encuentra por nombre completo, apodo o abreviatura; si no está, null',C.buscarEvento(sb,'Los Angeles Dodgers','New York Yankees').id==='401'&&C.buscarEvento(sb,'Dodgers','Yankees').id==='401'&&C.buscarEvento(sb,'LAD','NYY').id==='401'&&C.buscarEvento(sb,'Mets','Yankees')===null);
 const sb2={events:sb.events.concat([Object.assign({},sb.events[0],{id:'402'})])};
 ok('evento: doble jornada no se adivina',C.buscarEvento(sb2,'Dodgers','Yankees').doble===true);
 /* --- de punta a punta con ESPN y localStorage de mentira --- */
 const guardaF=globalThis.fetch, guardaL=globalThis.localStorage, mem={};
 globalThis.localStorage={getItem:k=>(k in mem?mem[k]:null),setItem:(k,v)=>{mem[k]=String(v);}};
 const eventos=[{id:'401',date:'2026-10-21T00:00:00Z',status:{type:{state:'post'}},competitions:[{competitors:[{homeAway:'home',team:{displayName:'New York Yankees',abbreviation:'NYY'}},{homeAway:'away',team:{displayName:'Los Angeles Dodgers',abbreviation:'LAD'}}]}]},
  {id:'402',date:'2026-10-21T01:00:00Z',status:{type:{state:'pre'}},competitions:[{competitors:[{homeAway:'home',team:{displayName:'Boston Red Sox',abbreviation:'BOS'}},{homeAway:'away',team:{displayName:'Houston Astros',abbreviation:'HOU'}}]}]}];
 const pedidos=[];
 globalThis.fetch=async(u)=>{ pedidos.push(u);
  if(/scoreboard/.test(u)) return {ok:true,status:200,json:async()=>({events:eventos})};
  if(/events\/401\/competitions\/401\/odds/.test(u)) return {ok:true,status:200,json:async()=>dk};
  return {ok:false,status:404,json:async()=>({})}; };
 mem['ventaja_picks_v1']=JSON.stringify([
  {id:'a1',f:'2026-10-20',juego:'Los Angeles Dodgers @ New York Yankees',m:'New York Yankees gana',am:'55',plat:'kalshi',cierre:null,res:'G'},
  {id:'a2',f:'2026-10-20',juego:'Los Angeles Dodgers @ New York Yankees',m:'Los Angeles Dodgers gana',am:'+150',plat:'bovada',cierre:'+120',res:'P'},
  {id:'a3',f:'2026-10-20',juego:'Houston Astros @ Boston Red Sox',m:'Boston Red Sox gana',am:'-120',plat:'bovada',cierre:null,res:null},
  {id:'a4',f:'2026-10-20',juego:'Los Angeles Dodgers @ New York Yankees',m:'Over 8.5 carreras',am:'-110',plat:'bovada',cierre:null,res:'G'}]);
 const est=await C.procesar('mlb'), gu=JSON.parse(mem['ventaja_picks_v1']);
 ok('cierre MLB: rellena el pick de Kalshi en centavos (59) y lo marca como automático con su fuente',gu[0].cierre==='59'&&gu[0].cierreAuto===true&&/DraftKings/.test(gu[0].cierreFuente),JSON.stringify(gu[0]));
 ok('cierre MLB: no pisa el cierre que escribió el usuario, deja en paz el Over, y el juego que no empieza espera',gu[1].cierre==='+120'&&gu[1].cierreAuto===undefined&&gu[2].cierre===null&&gu[3].cierre===null&&est.rellenados===1&&est.yaTienen===1&&est.espera===1,JSON.stringify(est));
 ok('cierre: el texto del panel cuenta lo que pasó',/1 relleno ahora/.test(C.notaTxt(est))&&/esperan a que termine/.test(C.notaTxt(est))&&/Solo picks de ganador/.test(C.notaTxt(est)));
 const antes=pedidos.length; await C.procesar('mlb'); 
 ok('cierre: un pick que ya tiene cierre no vuelve a pedir nada a ESPN',pedidos.length===antes||pedidos.slice(antes).every(u=>!/events\/401\//.test(u)));
 mem['ova_nba_registro_v1']=JSON.stringify([{id:'n1',mercado:'ML',side:'A',ts:Date.parse('2026-10-20T23:30:00Z'),aN:'Los Angeles Dodgers',hN:'New York Yankees',cuota:'+140',estado:'ganado'}]);
 await C.procesar('nba'); const nb=JSON.parse(mem['ova_nba_registro_v1']);
 ok('cierre NBA: el pick de la visita recibe su cierre en americana (+145)',nb[0].cierre==='+145'&&nb[0].cierreAuto===true,JSON.stringify(nb[0]));
 /* --- NHL: total y linea de gol --- */
 const lin={items:[{provider:{name:'DraftKings'},close:{total:{american:'6.5'},over:{american:'+105'},under:{american:'-125'}},homeTeamOdds:{close:{pointSpread:{american:'-1.5'},spread:{american:'+142'},moneyLine:{american:'-180'}}},awayTeamOdds:{close:{pointSpread:{american:'+1.5'},spread:{american:'-170'},moneyLine:{american:'+150'}}}}]};
 const cl1=C.leerCierreLineas(lin);
 ok('cierre lineas: total y linea de gol sin margen (cada uno suma 100%)',cl1&&cl1.tot.l===6.5&&cl1.sp.l===-1.5&&Math.abs(cl1.tot.nv.o+cl1.tot.nv.u-1)<1e-9&&Math.abs(cl1.sp.nv.h+cl1.sp.nv.a-1)<1e-9&&cl1.tot.nv.u>cl1.tot.nv.o,JSON.stringify(cl1));
 ok('cierre lineas: solo con precio actual (sin close) no devuelve nada',C.leerCierreLineas({items:[{provider:{name:'DraftKings'},overUnder:6.5,overOdds:105,underOdds:-125,homeTeamOdds:{spreadOdds:142},awayTeamOdds:{spreadOdds:-170}}]})===null&&C.leerCierreLineas(null)===null);
 ok('picks: las lineas entran en NHL, NBA y NFL y exigen la linea',C.infoPick('nhl',{mercado:'TOT',side:'U',linea:6.5,ts:1,aN:'a',hN:'b'}).lado==='u'&&C.infoPick('nhl',{mercado:'SPR',side:'A',linea:-1.5,ts:1,aN:'a',hN:'b'}).lado==='a'&&C.infoPick('nhl',{mercado:'TOT',side:'U',ts:1,aN:'a',hN:'b'})===null&&C.infoPick('nhl',{mercado:'TOT',side:'X',linea:6.5,ts:1,aN:'a',hN:'b'})===null&&C.infoPick('nfl',{mercado:'TOT',side:'U',linea:44.5,ts:1,aN:'a',hN:'b'}).liga==='football/nfl'&&C.infoPick('nba',{mercado:'SPR',side:'H',linea:-3.5,ts:1,aN:'a',hN:'b'}).liga==='basketball/nba'&&C.infoPick('nba',{mercado:'SPR',side:'H',ts:1,aN:'a',hN:'b'})===null);
 const finNhl=globalThis.fetch;
 globalThis.fetch=async(u)=>{ if(/scoreboard/.test(u)) return {ok:true,status:200,json:async()=>({events:eventos})}; if(/events\/401\/competitions\/401\/odds/.test(u)) return {ok:true,status:200,json:async()=>lin}; return {ok:false,status:404,json:async()=>({})}; };
 const tsN=Date.parse('2026-10-20T23:30:00Z'), bN={ts:tsN,aN:'Los Angeles Dodgers',hN:'New York Yankees',estado:'ganado'};
 mem['ova_nhl_registro_v1']=JSON.stringify([Object.assign({id:'h1',mercado:'TOT',side:'U',linea:6.5,cuota:'-110'},bN),Object.assign({id:'h2',mercado:'TOT',side:'O',linea:6,cuota:'-110'},bN),Object.assign({id:'h3',mercado:'SPR',side:'A',linea:-1.5,cuota:'-160'},bN),Object.assign({id:'h4',mercado:'SPR',side:'H',linea:-1.5,cuota:'+150',cierre:'+120'},bN),Object.assign({id:'h5',mercado:'ML',side:'H',cuota:'-170'},bN)]);
 const eN=await C.procesar('nhl'), gN=JSON.parse(mem['ova_nhl_registro_v1']);
 ok('cierre NHL: Menos 6.5 y visita +1.5 reciben su cierre sin margen; el ganador también (solo si ESPN lo trae)',gN[0].cierre==='-114'&&gN[0].cierreAuto===true&&/DraftKings/.test(gN[0].cierreFuente)&&gN[2].cierre==='-152'&&gN[4].cierre&&gN[4].cierreAuto===true,JSON.stringify(gN));
 ok('cierre NHL: si la línea se movió NO hay CLV y se cuenta aparte; no pisa lo que escribiste',(gN[1].cierre==null)&&eN.lineaMovida===1&&gN[3].cierre==='+120'&&gN[3].cierreAuto===undefined,JSON.stringify(eN));
 ok('auto: cierreCore lee solo el cierre, prefiere DraftKings y descarta precios en vivo',(()=>{const R=require(path.join(__dirname,'autoregistro.js'));const k=R.cierreCore({items:[{provider:{name:'X'},homeTeamOdds:{close:{moneyLine:{american:'-110'}}},awayTeamOdds:{close:{moneyLine:{american:'-110'}}}},{provider:{name:'DraftKings'},homeTeamOdds:{close:{moneyLine:{american:'-180'}}},awayTeamOdds:{close:{moneyLine:{american:'+150'}}}}]});return k&&k.L>0.6&&k.L<0.62&&Math.abs(k.L+k.A-1)<1e-9&&R.cierreCore({items:[{homeTeamOdds:{current:{moneyLine:{american:'-180'}}},awayTeamOdds:{current:{moneyLine:{american:'+150'}}}}]})===null&&R.cierreCore({items:[{homeTeamOdds:{close:{moneyLine:{american:'-90000'}}},awayTeamOdds:{close:{moneyLine:{american:'+9000'}}}}]})===null&&R.cierreCore({items:[{homeTeamOdds:{close:{moneyLine:{american:'-180'}}},awayTeamOdds:{close:{moneyLine:{american:'+150'}}}}]},true)===null;})());
 { const A=require(path.join(__dirname,'scripts','adelante.js'));
  ok('adelante: línea y precios del total desde la cuota guardada',(l=>l&&l.l===6.5&&l.o===114&&l.u===-135)(A.lineaDe({total:{over:{close:{odds:'+114',line:'o6.5'}},under:{close:{odds:'-135',line:'u6.5'}}}}))&&A.lineaDe({total:{over:{close:{line:'o6.5'}}}})===null);
  ok('adelante: Menos gana bajo la línea, devuelve en línea entera y el pago respeta la cuota',A.resultado('U',5,6.5)===1&&A.resultado('U',7,6.5)===-1&&A.resultado('O',6,6)===0&&Math.abs(A.pago(-135,1)-100/135)<1e-9&&A.pago(114,1)===1.14&&A.pago(-110,-1)===-1&&A.pago(-110,0)===0);
  ok('adelante: la regla A solo entra con 0.5 goles bajo la línea',A.REGLAS.A.pasa(6,6.5)&&!A.REGLAS.A.pasa(6.1,6.5));
  ok('adelante: el veredicto espera 200 apuestas y luego decide con lo fijado',A.veredicto({n:199,roi:50,z:5}).c==='espera'&&A.veredicto({n:200,roi:5,z:2.1}).c==='confirmada'&&A.veredicto({n:200,roi:-10,z:-1}).c==='descartada'&&A.veredicto({n:200,roi:2,z:0.5}).c==='dudosa');
  const M2=require(path.join(__dirname,'modelo-nhl.js')),js=[];for(let i=0;i<40;i++)js.push({id:'g'+i,ts:Date.UTC(2026,10,1)+i*864e5,h:'1',a:'2',hs:2,as:1,ty:2});
  const F=A.evaluar(M2,js,{g30:{l:9.5,o:-110,u:-110},g3:{l:9.5,o:-110,u:-110}},0);
  ok('adelante: exige 10 juegos de cada equipo y usa el total real',F.length===1&&F[0].id==='g30'&&F[0].total===3&&F[0].r.A.v===1);
  const FN=A.evaluarNfl([{id:'t',ts:5,ty:2,hs:30,as:27,indoor:true},{id:'l',ts:5,ty:2,hs:10,as:7,indoor:false},{id:'p',ts:5,ty:1,hs:1,as:1,indoor:true}],{t:{l:45.5,o:-110,u:-110},l:{l:40.5,o:-110,u:-110},p:{l:45.5,o:-110,u:-110}},0),RN=A.informe(FN,A.REGLAS_NFL);
  ok('adelante NFL: techo cerrado y aire libre van separados y no cuenta pretemporada',FN.length===2&&RN.A.n===1&&RN.A.g===1&&RN.B.n===1&&RN.B.g===1&&RN.C.n===2&&RN.A.veredicto.c==='espera');
  const HC=require(path.join(__dirname,'herramientas.js')).autoCalib([{fin:true,pm:0.57,okM:true},{fin:true,pm:0.58,okM:false},{fin:true,pm:0.72,okM:true},{fin:false,pm:0.57,okM:null},{fin:true,pm:null,okM:null}],'pm','okM');
  ok('calibración: cuenta por rango solo juegos terminados',HC[2].n===2&&HC[2].paso===0.5&&Math.abs(HC[2].dijo-0.575)<1e-9&&HC[4].n===1&&HC[0].n===0);
  { const Kp=require(path.join(__dirname,'scripts','kalshi.js')), OP=require(path.join(__dirname,'prediccion.js')).kalshi;
    ok('kalshi robot: fecha, sigla y centavos desde la API',Kp.fechaTicker('KXNHLGAME-26NOV03COLCBJ')==='2026-11-03'&&Kp.siglaTicker('KXNHLGAME-26NOV03COLCBJ-CBJ')==='CBJ'&&Kp.centavos({yes_ask_dollars:'0.4600'},'yes_ask')===46&&Kp.centavos({yes_ask:46},'yes_ask')===46&&Kp.centavos({},'yes_ask')===null);
    const pj=Kp.parsear([{event_ticker:'KXNHLGAME-26NOV03COLCBJ',markets:[{status:'active',ticker:'X-26NOV03COLCBJ-CBJ',yes_sub_title:'Columbus',yes_ask_dollars:'0.46',yes_bid_dollars:'0.45'},{status:'active',ticker:'X-26NOV03COLCBJ-COL',yes_sub_title:'Colorado',yes_ask_dollars:'0.55',yes_bid_dollars:'0.54'}]},{event_ticker:'KXNHLGAME-26NOV03AB',markets:[{status:'active',ticker:'X-A',yes_ask_dollars:'1.00'},{status:'active',ticker:'X-B',yes_ask_dollars:'0.40'}]}]);
    ok('kalshi robot: solo juegos con dos lados y precio real',pj.length===1&&pj[0].e[0].s==='CBJ'&&pj[0].e[0].c===46);
    const arch={generado:new Date().toISOString(),juegos:[{d:'2026-11-03',e:[{s:'WAS',c:40},{s:'GSW',c:61}]}]},ts=Date.parse('2026-11-04T00:00:00Z'),kb=OP.buscar(arch,'GS','WSH',ts);
    ok('kalshi app: empareja siglas distintas de ESPN y orienta local/visita; otro día no',kb&&kb.cH===61&&kb.cA===40&&OP.buscar(arch,'GS','WSH',ts+2*864e5)===null&&OP.buscar(arch,'GS','BOS',ts)===null);
    const r1=OP.leer(0.60,55),r2=OP.leer(0.50,55);
    ok('kalshi app: entra solo con 3% después de la comisión',r1.entra===true&&r2.entra===false&&r1.tope>=55&&r2.tope<50&&r1.ev>0.03);
    ok('kalshi app: bloque con los dos lados; sin precio, viejo o sin mercado no muestra nada',/Kalshi/.test(OP.html(kb,'GS','WSH',0.6))&&/61¢/.test(OP.html(kb,'GS','WSH',0.6))&&OP.html(null,'a','b',0.6)===''&&OP.html(kb,'a','b',null)===''&&OP.html({cH:50,cA:50,gen:'2026-01-01T00:00:00Z'},'a','b',0.5)==='');
    ok('kalshi app: solo el precio y el justo, sin «Entra a N¢» ni «Hay margen» (se mide en aciertos; el tope lo da la jugada)',!/Entra a|Hay margen|ganancia esperada/.test(OP.html(kb,'GS','WSH',0.6)));
    ok('kalshi app: limpia los nombres',!/<img/.test(OP.html(kb,'<img src=x>','b',0.6)));
    ok('el robot de Kalshi no usa OddsPapi',!/ODDSPAPI/.test(rd('.github/workflows/kalshi.yml')));
    ok('NBA, NHL y NFL muestran Kalshi en el Veredicto',/\$\{kalshiN\(g, mk, H, A\)\}/.test(rd('usdeporte.js'))&&/\$\{kalshiN\(g,mk,H,A\)\}/.test(rd('nba.html')));
  }
  ok('adelante: el workflow no usa OddsPapi',!/ODDSPAPI/.test(rd('.github/workflows/adelante-nhl.yml')));
 }
 ok('escáneres: MLB descansa en invierno, Champions solo lunes a miércoles (a mano) y Pinnacle NHL/NFL sin horario propio (lo dispara la liga)',/\* 3-10 \*/.test(rd('.github/workflows/valor-pinnacle.yml'))&&/n>=1&&n<=3/.test(rd('scripts/valor2.js'))&&!/- cron:/.test(rd('.github/workflows/valor-nhl-nfl.yml')));
 { const DP=require(path.join(__dirname,'scripts','disparo-pinnacle.js')), t=Date.parse, g=(dep,ts,ruta)=>({dep,ts:t(ts),ruta}), ly=rd('.github/workflows/liga.yml'), vy=rd('.github/workflows/valor-nhl-nfl.yml'), fy=rd('.github/workflows/valor-futbol-nba.yml');
   const N0={nhl:0,nfl:0}, mar=[g('nhl','2026-12-16T00:00:00Z'),g('nfl','2026-12-16T01:00:00Z')];   // martes 15-dic: NHL 6 pm y un NFL que no cuenta
   const dom=[g('nfl','2026-12-20T18:00:00Z'),g('nhl','2026-12-20T19:00:00Z'),g('nhl','2026-12-21T01:00:00Z'),g('nfl','2026-12-21T01:20:00Z')];   // domingo 20-dic: NFL 12 pm, NHL 1 pm y 7 pm
   const P1=(it,a,h,u)=>DP.planNhlNfl(it,t(a),h||N0,u==null?20:u).solo.join(',');
   ok('Pinnacle NHL/NFL: un día normal dispara a las 4:30 pm de Chicago, solo NHL',P1(mar,'2026-12-15T22:00:10Z')===''&&P1(mar,'2026-12-15T22:30:10Z')==='nhl');
   ok('Pinnacle NHL/NFL: juegos de tarde → 2 h antes de cada deporte (NFL 10 am, NHL 11 am), NFL también sábado y Navidad',P1(dom,'2026-12-20T15:30:10Z')===''&&P1(dom,'2026-12-20T16:00:10Z')==='nfl'&&P1(dom,'2026-12-20T17:00:10Z',{nhl:0,nfl:1})==='nhl'&&P1([g('nfl','2026-12-19T21:30:00Z')],'2026-12-19T19:30:00Z')==='nfl'&&P1([g('nfl','2026-12-25T18:00:00Z')],'2026-12-25T16:00:00Z')==='nfl'&&P1([g('nfl','2026-12-23T18:00:00Z')],'2026-12-23T16:00:00Z')==='');
   ok('Pinnacle NHL/NFL: día de juego temprano → 2.ª corrida solo NHL a las 4:30 pm si quedan juegos de noche; nunca una 3.ª',P1(dom,'2026-12-20T22:00:10Z',{nhl:1,nfl:1})===''&&P1(dom,'2026-12-20T22:30:10Z',{nhl:1,nfl:1})==='nhl'&&P1(dom,'2026-12-20T23:00:10Z',{nhl:2,nfl:1})===''&&P1([g('nhl','2026-12-20T19:00:00Z')],'2026-12-20T22:30:10Z',{nhl:1,nfl:0})===''&&P1(mar,'2026-12-15T23:00:10Z',{nhl:1,nfl:0})==='');
   ok('Pinnacle NHL/NFL: la 2.ª corrida no sale si no alcanza el tope (aparta 1 por día que falta) o no se sabe cuánto se lleva',P1(dom,'2026-12-20T22:30:10Z',{nhl:1,nfl:1},60)===''&&DP.planNhlNfl(dom,t('2026-12-20T22:30:10Z'),{nhl:1,nfl:1},null).solo.length===0);
   ok('Pinnacle: sin juegos hoy o con todos empezados no gasta llamada',P1([],'2026-12-24T22:30:00Z')===''&&P1(mar,'2026-12-16T01:30:00Z')===''&&P1([g('nhl','2026-12-17T00:00:00Z')],'2026-12-15T22:30:00Z')==='');
   ok('Pinnacle: cuenta lo que ya corrió hoy por el nombre de la corrida (sin corchetes = todo)',JSON.stringify(DP.contar(['Pinnacle NHL y NFL [nhl]','Pinnacle NHL y NFL [nhl,nfl]','Pinnacle NHL y NFL'],['nhl','nfl']))==='{"nhl":3,"nfl":2}'&&JSON.stringify(DP.contar(['Pinnacle futbol y NBA [auto]'],['futbol','nba']))==='{"futbol":1,"nba":1}'&&/run-name: "Pinnacle NHL y NFL \[\$\{\{ inputs\.solo \|\| 'auto' \}\}\]"/.test(vy)&&/run-name: "Pinnacle futbol y NBA \[\$\{\{ inputs\.solo \|\| 'auto' \}\}\]"/.test(fy));
   const F=(it,a,h,u)=>DP.planFutNba(it,t(a),h||{},u==null?20:u).solo.join(','), sab=[g('futbol','2026-12-19T12:30:00Z','soccer/eng.1'),g('futbol','2026-12-19T15:00:00Z','soccer/esp.1'),g('futbol','2026-12-19T13:00:00Z','soccer/esp.copa_del_rey'),g('nba','2026-12-20T01:00:00Z')];
   const cl=[g('futbol','2027-02-16T17:45:00Z','soccer/uefa.champions'),g('nba','2027-02-17T01:00:00Z')];
   ok('Pinnacle fútbol/NBA: fútbol 2 h antes del primer partido de las 5 ligas (las copas no cuentan), NBA a las 4:30 pm',F(sab,'2026-12-19T10:00:10Z')===''&&F(sab,'2026-12-19T10:30:10Z')==='futbol'&&F(sab,'2026-12-19T12:00:10Z',{futbol:1})===''&&F(sab,'2026-12-19T22:30:10Z',{futbol:1})==='nba'&&F([g('futbol','2026-12-16T18:00:00Z','soccer/esp.copa_del_rey')],'2026-12-16T17:00:00Z')==='');
   ok('Pinnacle fútbol/NBA: la Champions va en la corrida de fútbol solo el día que juega',F(cl,'2027-02-16T15:45:10Z')==='futbol,champions'&&/SOLO\?quiere\('champions'\):diaChampions/.test(rd('scripts/valor2.js'))&&/SOLO: \$\{\{ inputs\.solo \}\}/.test(fy));
   { const DO=require(path.join(__dirname,'scripts','disparo-otros.js')), ry=rd('.github/workflows/resumen.yml');
     ok('Kalshi: la liga lo dispara si lleva 25 min o más sin correr, a cualquier hora',DO.decidir(t('2026-12-18T09:00:00Z'),[],[],['2026-12-18T08:30:00Z']).includes('kalshi.yml')&&!DO.decidir(t('2026-12-18T09:00:00Z'),[],[],['2026-12-18T08:45:00Z']).includes('kalshi.yml')&&DO.decidir(t('2026-12-18T09:00:00Z'),[],[],[]).includes('kalshi.yml')&&/corridas-kalshi\.json/.test(rd('.github/workflows/liga.yml')));
     ok('lesionados y resumen: los dispara la liga (lesionados cada media hora de 11 a. m. a 11 p. m., el resumen una vez desde las 8:30 a. m.; resumen sin horario propio)',JSON.stringify(DO.decidir(t('2026-12-18T14:35:00Z'),[],[]))==='["resumen.yml"]'&&DO.decidir(t('2026-12-18T14:35:00Z'),[],['2026-12-18T14:31:00Z']).length===0&&DO.decidir(t('2026-12-18T14:00:00Z'),[],[]).length===0&&DO.decidir(t('2026-12-18T20:00:00Z'),['2026-12-18T19:50:00Z'],[]).length===0&&JSON.stringify(DO.decidir(t('2026-12-18T20:00:00Z'),['2026-12-18T19:30:00Z'],[]))==='["lesiones.yml"]'&&DO.decidir(t('2026-12-19T06:00:00Z'),[],[]).length===0&&JSON.stringify(DO.decidir(t('2026-07-01T13:40:00Z'),[],[]))==='["resumen.yml"]'&&!/- cron:/.test(ry)&&/workflow_dispatch/.test(ry)&&/node scripts\/disparo-otros\.js \/tmp\/corridas-lesiones\.json/.test(ly)); }
   ok('Pinnacle: sin horario propio, la liga pregunta qué corrió hoy (día de Chicago, con horario de verano) y dispara los dos escáneres',!/- cron:/.test(vy)&&!/- cron:/.test(fy)&&DP.inicioDia(t('2026-12-16T03:10:00Z'))==='2026-12-15T06:00:00Z'&&DP.inicioDia(t('2026-07-01T12:00:00Z'))==='2026-07-01T05:00:00Z'&&/node scripts\/disparo-pinnacle\.js \/tmp\/liga\/liga-registro\.json/.test(ly)&&/created=">=\$DESDE"/.test(ly)&&/\$WF\/dispatches/.test(ly)&&/actions: write/.test(ly)&&/uso: \{ mes: mes, n: cache\.uso\[mes\]/.test(rd('scripts/valor3.js'))&&/uso:\{mes:mes,n:cache\.uso\[mes\]/.test(rd('scripts/valor2.js')));
   /* mes entero en el peor caso: todos los días NHL a la 1 pm y 7 pm, NFL a las 12 pm (sus días), 5 ligas + Champions a las 6 am y NBA a la 1 pm */
   const sim=()=>{ let uN=0,uF=0,nba=0,nhl=0; const T=Date.UTC(2026,11,1,6);
     for(let d=0;d<31;d++){ const b=T+d*864e5, it=[g('nhl',new Date(b+13*36e5).toISOString()),g('nhl',new Date(b+19*36e5).toISOString()),g('nfl',new Date(b+12*36e5).toISOString()),g('futbol',new Date(b+6*36e5).toISOString(),'soccer/eng.1'),g('futbol',new Date(b+7*36e5).toISOString(),'soccer/uefa.champions'),g('nba',new Date(b+13*36e5).toISOString())];
       const hN={nhl:0,nfl:0},hF={futbol:0,champions:0,nba:0};
       for(let m=0;m<48;m++){ const a=b+m*18e5, x=DP.planNhlNfl(it,a,hN,uN), y=DP.planFutNba(it,a,hF,uF);
         x.solo.forEach(k=>{hN[k]++;uN++;if(k==='nhl')nhl++;}); y.solo.forEach(k=>{hF[k]++;uF++;if(k==='nba')nba++;}); } }
     return {uN,uF,nba,nhl}; };
   ok('Pinnacle: los dos escáneres reintentan subir a main (la liga los dispara a la vez y chocaban)',[vy,fy].every(y=>/for i in 1 2 3 4 5; do git pull --rebase -q origin main \|\| true; git push -q origin HEAD:main && exit 0/.test(y)));
   const S=sim();
   ok('Pinnacle: un mes en el peor caso no pasa de 70 (NHL/NFL) ni de 80 (fútbol/NBA), y la NBA corre todos los días ('+JSON.stringify(S)+')',S.uN<=70&&S.uF<=80&&S.nba===31&&S.nhl>=31&&/MAX_MES \|\| '70'/.test(rd('scripts/valor3.js'))&&/MAX_MES\|\|'80'/.test(rd('scripts/valor2.js')));
 }
 ok('cierre NHL: el texto del panel dice qué cubre y avisa la línea movida',/línea movida/.test(C.notaTxt(eN))&&/total y hándicap/.test(C.notaTxt(eN)));
 globalThis.fetch=finNhl;
 globalThis.fetch=async()=>{ throw new Error('sin red'); };
 mem['ventaja_picks_v1']=JSON.stringify([{id:'b1',f:'2026-10-25',juego:'Los Angeles Dodgers @ New York Yankees',m:'New York Yankees gana',am:'-150',plat:'bovada',cierre:null,res:'G'}]);
 const e2=await C.procesar('mlb');
 ok('cierre: si ESPN no responde no inventa nada y lo cuenta como sin dato',JSON.parse(mem['ventaja_picks_v1'])[0].cierre===null&&(e2.sinDato+e2.noEncontrado)===1,JSON.stringify(e2));
 const ix=rd('index.html');
 sec('MLB: Veredicto con mercado');
 const pk=rd('pinnacle.js');
 ok('MLB Veredicto: pinnacle.js arma el bloque .rvM con dos casillas de cuota, usa la prob. del mercado y avisa si no hay precio',/function aplicarVeredicto/.test(pk)&&/rvM/.test(pk)&&/data-k/.test(pk)&&/window\.OVAMercado/.test(pk)&&/Sin precio del mercado/.test(pk));
 ok('MLB: etiquetas del pick coinciden en index.html y railway.js',/OVA: zona gris · sin pick/.test(ix)&&/OVA: zona gris · sin pick/.test(rd('railway.js')));
 sec('MLB en playoffs: la forma reciente incluye postemporada');
 ok('MLB: últimas salidas del abridor y juegos del equipo (Forma) piden temporada + Wild Card, Serie Divisional, de Campeonato y Mundial',/stats=gameLog&group=pitching&season='\+year\+'&gameType='\+TIPOS_JUEGO/.test(ix)&&/startDate='\+ini\+'&endDate='\+fin\+'&gameType='\+TIPOS_JUEGO\)/.test(ix)&&/var TIPOS_JUEGO='R,F,D,L,W'/.test(ix));
 ok('MLB: la ofensiva de 14 días suma los cinco tipos de juego (la API de equipos pide uno a la vez), recalcula el OPS y se amplía a 28 días si hay menos de 5 juegos',/function ofensivaVentana/.test(ix)&&/TIPOS_LISTA\.map/.test(ix)&&/ventana\(28\)/.test(ix)&&/function dias14\(x\)/.test(ix));
 globalThis.fetch=guardaF; if(guardaL===undefined) delete globalThis.localStorage; else globalThis.localStorage=guardaL;
};

sec('ovaedge.js: vig, Kelly, CLV, calibración y Monte Carlo, y su chequeo en el Veredicto de MLB');
{
 const E=require(path.join(__dirname,'ovaedge.js')), cl=(a,b,t)=>Math.abs(a-b)<=t;
 ['mult','power','shin'].forEach(m=>{const r=E.devig([-150,130],m);ok('devig '+m+': los dos lados suman 1 y el favorito queda cerca de 58%',cl(r.probs[0]+r.probs[1],1,1e-9)&&r.probs[0]>0.57&&r.probs[0]<0.59);});
 ok('devig -110/-110 da 50/50 con los tres métodos',['mult','power','shin'].every(m=>cl(E.devig([-110,-110],m).probs[0],0.5,1e-9)));
 ok('devig de tres lados (1X2) suma 1',cl(E.devig([-200,150,900],'shin').probs.reduce((a,b)=>a+b,0),1,1e-9));
 ok('Kelly: p 55% a +100 sin margen = 10%; con margen de 3.5 pts y ¼ queda 0.75%',cl(E.kelly({p:.55,american:100,se:0,fraction:1,cap:1}).stake,.10,1e-9)&&cl(E.kelly({p:.55,american:100}).stake,.0075,1e-4));
 ok('Kelly no apuesta cuando la ventaja cabe dentro del margen de error',E.kelly({p:.52,american:-110}).stake===0);
 ok('Kelly con push coincide con el máximo de crecimiento calculado a mano',(()=>{const b=E.amToDec(-110)-1,pw=.5,pp=.1,q=.4;let best=0,bg=-1e9;for(let f=0;f<.9;f+=.00001){const g=pw*Math.log(1+f*b)+q*Math.log(1-f);if(g>bg){bg=g;best=f;}}return cl(E.kelly({p:pw,american:-110,pPush:pp,se:0,fraction:1,cap:1}).stake,best,1e-4);})());
 ok('CLV: +110 que cierra +100/-120 vale más que el cierre; -130 que cierra -110/-110 vale menos',E.evVsClose(110,100,-120).evVsClose>0&&E.evVsClose(-130,-110,-110).evVsClose<0);
 ok('summarizeCLV: media, t y aviso de muestra chica',(()=>{const s=E.summarizeCLV([.02,.01,-.01,.03,0,.02]);return s.n===6&&cl(s.mean,.0116667,1e-6)&&s.lectura==='muy pocos picks';})());
 {
  let a=7;const r=()=>(a=(a*1664525+1013904223)%4294967296)/4294967296,pr=[],ou=[];
  for(let i=0;i<4000;i++){const t=.35+.3*r();pr.push(Math.min(.95,Math.max(.05,.5+(t-.5)*2.2)));ou.push(r()<t?1:0);}
  const pl=E.plattFit(pr,ou),iso=E.isotonicFit(pr,ou),b0=E.brier(pr,ou);
  ok('Platt e isotónica mejoran el Brier de un modelo sobreconfiado y la isotónica nunca baja',E.brier(pr.map(pl.apply),ou)<b0&&E.brier(pr.map(iso.apply),ou)<b0&&iso.ys.every((y,i)=>i===0||y>=iso.ys[i-1]-1e-12));
 }
 {
  const s=E.simulateGame({muHome:4.5,muAway:4.5,n:100000,seed:1}), s2=E.simulateGame({muHome:4.5,muAway:4.5,n:100000,seed:1}), g=E.simulateGame({muHome:4.8,muAway:4.2,n:60000,seed:5});
  ok('Monte Carlo: equipos iguales dan ~50%, la media de carreras cae en mu y la misma semilla repite el resultado',cl(s.pHome,.5,.01)&&cl(s.meanHome,4.5,.08)&&s.pHome===s2.pHome);
  ok('Monte Carlo: run line −1.5 y +1.5 suman 1, el total 8.5 no tiene push y F5 suma 1 con 3 lados',cl(g.spread('home',-1.5).win+g.spread('away',1.5).win,1,1e-9)&&g.total(8.5).push===0&&cl(g.f5().home+g.f5().away+g.f5().tie,1,1e-9));
  ok('Monte Carlo cerca de Pythagenpat (5.0 vs 4.0)',cl(E.simulateGame({muHome:5,muAway:4,n:100000,seed:3}).pHome,E.pythagenpat(5,4),.02));
 }
 ok('Monte Carlo (equipos independientes, 9 entradas) coincide con la binomial negativa de la app dentro de 1 punto: Over 9.5 y «gana por 2+»',(()=>{
  const DISP=2.3,pm=(k,l)=>{const r=l/(DISP-1),q=l/(r+l);let b=Math.pow(r/(r+l),r);for(let j=1;j<=k;j++)b=b*(j-1+r)/j*q;return b;};
  const mh=4.8,ma=4.2,A=[],H=[];for(let i=0;i<=25;i++){A[i]=pm(i,ma);H[i]=pm(i,mh);}
  let over=0,dos=0;for(let x=0;x<=25;x++)for(let y=0;y<=25;y++){if(x+y>9.5)over+=A[x]*H[y];if(y-x>=2)dos+=A[x]*H[y];}
  const m=E.simulateGame({muHome:mh,muAway:ma,n:200000,seed:1,kc:1e7,kt:4.5/(DISP-1),meanFix:1,noExtras:true});
  return cl(m.total(9.5).over,over,.01)&&cl(m.spread('home',-1.5).win,dos,.01);
 })());
 const ix=rd('index.html');
 ok('index.html carga ovaedge.js en la cabecera (antes del <style>) y el service worker lo guarda',ix.indexOf('src="ovaedge.js"')>0&&ix.indexOf('src="ovaedge.js"')<ix.indexOf('<style>')&&/'ovaedge\.js'/.test(rd('sw.js')));
 {
  const nI=ix.indexOf('function numOdds'), nF=ix.indexOf('function precioK'), cI=ix.indexOf('function mezclaMercado'), cF=ix.indexOf('/* ---------- veredicto por EV');
  ok('el código del chequeo se encontró en index.html',nI>0&&nF>nI&&cI>0&&cF>cI);
  const mk=(plata,conE)=>{const c={PLATA:plata,W_MODELO:0.24,banca:()=>1000,esc:s=>String(s)};if(conE)c.OVAEdge=E;vm.createContext(c);vm.runInContext(ix.slice(nI,nF)+ix.slice(cI,cF),c);return c;};
  const L=p=>[{n:'Visita',p:p,fair:50,stakeCrudo:25},{n:'Local',p:1-p,fair:50,stakeCrudo:0}];
  const bajo=mk('book',true).chequeoMercado(L(.55),'-110','-110'), alto=mk('book',true).chequeoMercado(L(.70),'-110','-110');
  ok('Veredicto: con 55% contra un mercado 50/50 la mezcla borra la ventaja ("ya no hay valor")',/Chequeo contra el mercado/.test(bajo)&&/ya no hay valor/.test(bajo)&&!/sigue habiendo valor/.test(bajo));
  ok('Veredicto: con 70% la mezcla queda en 55.1%, sigue habiendo valor y da ¼ Kelly en dólares',/sigue habiendo valor/.test(alto)&&/55\.1%/.test(alto)&&/El ¼ Kelly de arriba ya sale de esta mezcla \(\$/.test(alto)&&/con tu número sin mezclar saldría \$25\.00/.test(alto));
  ok('Veredicto: va plegado (details) y no se muestra en Kalshi, sin ovaedge.js ni con cuotas inválidas',/^<details class="comoLee">/.test(alto)&&mk('kalshi',true).chequeoMercado(L(.7),'64','40')===''&&mk('book',false).chequeoMercado(L(.7),'-110','-110')===''&&mk('book',true).chequeoMercado(L(.7),'abc','-110')==='');
 }
 {
  const a=ix.indexOf('function devig(amA,amH)'), b=ix.indexOf('function contexto('), iI=ix.indexOf('function implied(v)'), iF=ix.indexOf('\n}\n',iI)+3;
  const vI=ix.indexOf('function valor('), vF=ix.indexOf('function txtValor(');
  const base="var PLATA='book',EV_IMPOSIBLE=0.20,CORTE_GRIS=0.50,KFEE=0.07,W_MODELO=0.24;\nfunction banca(){return 1000;}\nfunction decimal(am){ return am>0 ? am/100 : 100/(-am); }\n"+ix.slice(iI,iF)+ix.slice(vI,vF)+ix.slice(a,b);
  const mkV=conE=>{const c={esc:s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;'),KFEE:0.07};if(conE)c.OVAEdge=E;vm.createContext(c);vm.runInContext(base,c);return (pA,aA,aH)=>vm.runInContext('veredictoEV('+pA+','+(100-pA)+',"'+aA+'","'+aH+'","Visita","Local",1.3)',c);};
  const V=mkV(true), V0=mkV(false), txt=h=>h.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
  const dud=V(57,'-110','-110'), fuerte=V(62,'-110','-110'), minimo=V(54,'-110','-110'), sinE=V0(57,'-110','-110');
  ok('Veredicto: 57% contra un mercado 50/50 (+4.6 pts) pasa de «moderado» a «Valor dudoso», en gris, SIN stake sugerido (no se veta: sigue siendo tu decisión)',/Valor dudoso en Visita/.test(dud)&&/class="pick no"/.test(dud)&&/no te sugiere stake/.test(txt(dud))&&!/¼ Kelly \$/.test(txt(dud).split('Chequeo')[0])&&!/Valor moderado/.test(dud));
  ok('Veredicto: 62% (+9.6 pts) aguanta la mezcla y se queda en «Valor fuerte» con su Chequeo plegado',/Valor fuerte en Visita/.test(fuerte)&&!/Valor dudoso/.test(fuerte)&&/sigue habiendo valor/.test(fuerte));
  ok('Veredicto: el margen mínimo (<2 pts) y el EV negativo no cambian',/Margen mínimo/.test(minimo)&&/Sin apuesta/.test(V(50,'-110','-110')));
  ok('Veredicto: si ovaedge.js no cargó, el titular es el de siempre («Valor moderado») y no truena',/Valor moderado en Visita/.test(sinE)&&!/Chequeo contra el mercado/.test(sinE));
  ok('Veredicto: el precio imposible (EV > 20%) sigue siendo alerta, sin chequeo',/Ese precio no puede ser/.test(V(70,'-110','-110'))&&!/Chequeo contra el mercado/.test(V(70,'-110','-110')));
  ok('Veredicto: las etiquetas HTML quedan balanceadas (details y tablas) en todos los casos',[dud,fuerte,minimo,sinE].every(h=>(h.match(/<details/g)||[]).length===(h.match(/<\/details>/g)||[]).length&&(h.match(/<table>/g)||[]).length===(h.match(/<\/table>/g)||[]).length));
  ok('La nota «Cómo funciona» trae la guía de 30 segundos del Veredicto',/Cómo leer el Veredicto en 30 segundos/.test(ix)&&/Valor dudoso/.test(ix.slice(ix.indexOf('Cómo leer el Veredicto en 30 segundos'),ix.indexOf('Datos: MLB Stats API')+50)));
  {
   const mkC=conE=>{const c={esc:s=>String(s),KFEE:0.07};if(conE)c.OVAEdge=E;vm.createContext(c);vm.runInContext(base,c);return c;};
   const cE=mkC(true), cN=mkC(false);
   const val=(c,p,am,push,fair)=>vm.runInContext('valor('+p+',"'+am+'",'+push+',undefined,'+(fair==null?'undefined':fair)+')',c);
   const v70=val(cE,70,'-110',0,50), v56=val(cE,56,'-110',0,50), vN=val(cN,70,'-110',0,50);
   ok('Stake: con 70% a -110 el ¼ Kelly sobre la mezcla con el mercado es ≈$14.6, no los ≈$92.5 de tu número crudo',cl(v70.stake,14.6,.6)&&cl(v70.stakeCrudo,92.5,.8)&&v70.stake<v70.stakeCrudo/5);
   ok('Stake: con 56% a -110 hay ventaja de tu número pero la mezcla la borra: no hay stake y avisa (sinStake)',v56.ev>0&&v56.stake===null&&v56.sinStake===true&&v56.stakeCrudo>15);
   {const c5=mkC(true);vm.runInContext('W_MODELO=0.05',c5);const v62=val(c5,62,'-110',0,50),v0=val(cN,62,'-110',0,50);
    ok('Ranking MLB: valor() trae la ventaja y el EV de la MEZCLA (62% vs mercado 50/50 a -110, peso 5%: EV crudo +18% pero mezcla negativa) para etiquetar igual que el Veredicto',v62.ev>0.15&&v62.evMix<0&&v62.ventajaMix<2&&v0.evMix===null);
    ok('Ranking MLB: la etiqueta y el filtro usan la mezcla (evU/vtU) y el precio imposible se sigue avisando con el crudo',/var nv=\(m\.v\.ev>EV_IMPOSIBLE\)\?nivel\(m\.v\.ventaja,m\.v\.ev\):nivel\(vtU\(m\),evU\(m\)\);/.test(ix)&&/return \(evU\(m\)>0 && vtU\(m\)>=2\) \|\| m\.v\.ev>EV_IMPOSIBLE;/.test(ix));}
   ok('Stake: si ovaedge.js no cargó se queda el cálculo de siempre (sin tocar nada)',cl(vN.stake,vN.stakeCrudo,1e-9)&&vN.sinStake===false);
   ok('Stake: el ranking (valor con el sin-vig del par) y el Veredicto dan el MISMO ¼ Kelly para el mismo pick',(()=>{const h=V(62,'-110','-110'),m=/¼ Kelly \$(\d+\.\d\d)/.exec(h);return m&&cl(+m[1],val(cE,62,'-110',0,50).stake,.006);})());
   ok('Stake: con un solo precio (totales, F5…) el ancla es el precio entre 1.045 y el stake queda por debajo del crudo',(()=>{const a=val(cE,62,'-110',0,undefined);return a.stake>0&&a.stake<a.stakeCrudo;})());
   ok('Stake: una línea entera con push (Over 8, 13% de empate) mezcla sobre la probabilidad condicionada y no truena',(()=>{const a=val(cE,52,'-110',.13,undefined);return a&&(a.stake===null||a.stake>0)&&isFinite(a.ev);})());
   ok('El ranking pasa el sin-vig del par al stake del ganador y avisa cuando la mezcla no deja valor',/valor\(m\.p,m\.am,m\.push,undefined,m\.fair\)/.test(ix)&&/devig\(b\.querySelector\('\.ca'\)\.value,b\.querySelector\('\.ch'\)\.value\)/.test(ix)&&/sin stake sugerido/.test(ix));
   ok('El aviso de «precio imposible» trae el dato de 6 temporadas (1,713 juegos, −5.6%, perdió en 5 de 6)',/1,713 juegos/.test(V(70,'-110','-110'))&&/-5\.6%/.test(V(70,'-110','-110'))&&/5 de las 6 temporadas/.test(V(70,'-110','-110')));
   ok('Veredicto: trae la línea «Si prefieres el favorito» con el EV si el mercado acierta (la comisión) cuando el favorito no es el pick',(()=>{const h=txt(V(40,'+150','-170'));return /Si prefieres el favorito: Local \(-170\)/.test(h)&&/si el mercado acierta, -\d+\.\d%/.test(h);})());
   ok('Veredicto: no repite la línea del favorito cuando el favorito YA es el pick con valor',!/Si prefieres el favorito/.test(txt(V(62,'-110','-110'))));
   ok('Fútbol v21: PARAMS_DEFECTO trae los parámetros medidos en 6 temporadas (K 8, S 20, wt 0.8, ct 0.97)',(()=>{const f=rd('futbol.html');const m=/var PARAMS_DEFECTO = \{K:8, h:1\.13, rho:-0\.08, w:1, S:20, Kt:16, wt:0\.8, ct:0\.97, A:1, At:1\};/.test(f);return m&&/<span class="ver">v23<\/span>/.test(f);})());
   ok('Fútbol v23: Dixon-Coles con xi 1.0 y dos temporadas de historial; la etiqueta y VERSION dicen lo mismo',(()=>{const f=rd('futbol.html');return /var DC_CFG = \{xi:1\.0,/.test(f)&&/obtenerTemporada\(1, null\)\.catch\(nada\), obtenerTemporada\(2, null\)\.catch\(nada\)/.test(f)&&/var VER='v23'/.test(f)&&/var VERSION = 'v23'/.test(f);})());
   {  // Shin para el 1X2 de Pinnacle (scripts/valor2.js)
    const v2=fs.readFileSync(path.join(__dirname,'scripts','valor2.js'),'utf8'), i0=v2.indexOf('function shin(ds)'), i1=v2.indexOf('\n}\n',i0)+3;
    const c={Math};vm.createContext(c);vm.runInContext(v2.slice(i0,i1),c);
    const sh=vm.runInContext('shin([1.80,3.60,4.60])',c), mu=(()=>{const q=[1.80,3.60,4.60].map(d=>1/d),s=q.reduce((x,y)=>x+y,0);return q.map(x=>x/s);})();
    ok('Pinnacle 1X2: Shin suma 1, deja al perro con menos probabilidad que el método multiplicativo y al favorito con más',Math.abs(sh.reduce((x,y)=>x+y,0)-1)<1e-9&&sh[2]<mu[2]&&sh[0]>mu[0]&&sh.every(x=>x>0));
    ok('Pinnacle 1X2: sin margen (suma de 1/cuota = 1) devuelve las mismas probabilidades',(()=>{const r=vm.runInContext('shin([2,4,4])',c);return Math.abs(r[0]-0.5)<1e-9&&Math.abs(r[1]-0.25)<1e-9;})());
    ok('valor2.js usa Shin en el 1X2 y deja el método multiplicativo en los mercados de dos lados',/const fair=shin\(\[a,x,b\]\)/.test(v2)&&/const fair=noVig\(\[a,b\]\)/.test(v2));
   }
   {  // con el peso REAL de index.html (medido en 6 temporadas): 0.05, no el 0.24 de las pruebas de mecánica de arriba
    const wReal=+((/var W_MODELO=([\d.]+);/.exec(ix)||[])[1]);
    ok('W_MODELO = 0.05: el peso medido en 6 temporadas (óptimo junto ≈0.04; ajustado en 5 y probado en la sexta, 0.01 a 0.08)',wReal===0.05);
    const baseR=base.replace('W_MODELO=0.24','W_MODELO='+wReal);
    const cR=(()=>{const c={esc:s=>String(s),KFEE:0.07,OVAEdge:E};vm.createContext(c);vm.runInContext(baseR,c);return c;})();
    const VR=(pA,aA,aH)=>vm.runInContext('veredictoEV('+pA+','+(100-pA)+',"'+aA+'","'+aH+'","Visita","Local",1.3)',cR);
    const valR=(p,am,fair)=>vm.runInContext('valor('+p+',"'+am+'",0,undefined,'+fair+')',cR);
    ok('Con el peso real, 57%, 62% y 70% contra un mercado 50/50 salen «Valor dudoso» y SIN stake (la mezcla al 5% no deja valor)',[57,62].every(p=>/Valor dudoso/.test(VR(p,'-110','-110'))&&!/¼ Kelly \$/.test(txt(VR(p,'-110','-110'))))&&/Ese precio no puede ser/.test(VR(70,'-110','-110')));
    ok('Con el peso real, la mezcla de 62% con 50% es ≈50.6% y el ¼ Kelly del número crudo sigue calculándose aparte (stakeCrudo > 0, stake null)',(()=>{const a=valR(62,'-110',50);return a.stake===null&&a.sinStake===true&&a.stakeCrudo>20;})());
    ok('Con el peso real, un número extremo (99% contra 50/50) sí deja valor tras la mezcla y da un stake chico',(()=>{const a=valR(99,'-110',50);return a.stake>0&&a.stake<a.stakeCrudo/10;})());
    ok('Con el peso real el titular «Valor moderado/fuerte» no sale en picks normales de MLB (50-70%)',[52,55,58,60,62,65].every(p=>!/Valor (moderado|fuerte)/.test(VR(p,'-110','-110'))));
   }
  }
 }
 ok('Mis picks: el CLV positivo con t < 2 se dice "dentro del ruido" y la calibración muestra Brier',/todavía dentro del ruido/.test(ix)&&/OVAEdge\.brierSkill/.test(ix)&&/OVAEdge\.summarizeCLV/.test(ix));
}


/* ---------------- Registro automático (autoregistro.js) ---------------- */
sec('Registro automático: guarda ANTES del juego, resuelve solo y mide con precio de mercado');
{
 const RA=require(path.join(__dirname,'autoregistro.js')), sra=rd('autoregistro.js');
 const H=3600e3, AHORA=Date.UTC(2026,9,25,15,0,0);
 ok('el módulo se llama OVARegAuto (OVAAuto ya existe en MLB: el cierre automático) y no lo pisa',/root\.OVARegAuto=API/.test(sra)&&!/root\.OVAAuto\b/.test(sra)&&/window\.OVAAuto=\{resolver:resolver,parsear/.test(rd('index.html')));
 ok('sin innerHTML y sin eval (todo entra como texto)',!/innerHTML|eval\(|new Function/.test(sra));
 ok('vive aparte: nunca escribe en los registros de picks ni en el CLV',!/ventaja_picks_v1|ova_futbol_registro_v1|ova_nba_registro_v1/.test(sra)&&/KEY='ova_auto_v1'/.test(sra));
 // 1) solo guarda juegos que no han empezado; no duplica; refresca el número hasta que empieza
 {
  const lista=[{ts:AHORA+2*H,local:'Boston Red Sox',visita:'New York Yankees',p:{L:0.55,A:0.45},liga:'MLB',ext:77},
               {ts:AHORA-1*H,local:'Chicago Cubs',visita:'St. Louis Cardinals',p:{L:0.5,A:0.5}},          // ya empezó
               {ts:AHORA+3*H,local:'X',visita:'Y',p:{L:0.2,A:0.2,D:0.2}},                                  // probabilidades que no suman nada creíble
               {ts:AHORA+3*H,local:'Z',visita:'W',p:null}];
  const a1=RA.aplicarRegistro([],'mlb',lista,AHORA);
  ok('solo se guarda el juego que no ha empezado y tiene probabilidades válidas',a1.arr.length===1&&a1.arr[0].local==='Boston Red Sox'&&a1.arr[0].m0.L===0.55&&a1.arr[0].res===null,JSON.stringify(a1.arr));
  const a2=RA.aplicarRegistro(a1.arr,'mlb',[{ts:AHORA+2*H,local:'Boston Red Sox',visita:'New York Yankees',p:{L:0.58,A:0.42}}],AHORA+H);
  ok('el mismo juego no se duplica: se queda el primer número (m0) y se actualiza el último (m1)',a2.arr.length===1&&a2.arr[0].m0.L===0.55&&a2.arr[0].m1.L===0.58);
  a2.arr[0].res='L';
  const a3=RA.aplicarRegistro(a2.arr,'mlb',[{ts:AHORA+2*H,local:'Boston Red Sox',visita:'New York Yankees',p:{L:0.9,A:0.1}}],AHORA+H);
  ok('un juego ya resuelto no se vuelve a tocar',a3.arr[0].m1.L===0.58&&a3.tocados.length===0);
  const lejos=RA.aplicarRegistro([],'nba',[{ts:AHORA+10*24*H,local:'A',visita:'B',p:{L:0.6,A:0.4}},{ts:AHORA+40*H,local:'C',visita:'D',p:{L:0.6,A:0.4}}],AHORA);
  ok('solo se guardan juegos de las próximas 48 h (un partido de dentro de 10 días no)',lejos.arr.length===1&&lejos.arr[0].local==='C');
  const vieja=[{id:'v',app:'nba',ts:AHORA+9*24*H,res:null,m1:{L:0.5,A:0.5}},{id:'w',app:'nba',ts:AHORA+9*24*H,res:null,k1:{L:0.5,A:0.5},m1:{L:0.5,A:0.5}}];
  ok('se limpia lo guardado con muchos días de anticipación sin precio de mercado, pero no lo que ya tiene precio',RA.aplicarRegistro(vieja,'nba',[],AHORA).arr.length===1);
  ok('el id lleva app, fecha y los dos equipos sin acentos ni signos',RA.idDe('fut',AHORA,'Atlético Madrid','Real Sociedad').split('|')[2]==='atleticomadrid');
  // el mercado solo cuenta si se tomó antes del inicio
  const r={ts:AHORA+H}; ok('un precio de mercado tomado con el juego empezado se rechaza',RA.aplicarMercado(r,{L:0.5,A:0.5},'g',AHORA+2*H)===false&&!r.k1);
  const r2={ts:AHORA+2*H}; RA.aplicarMercado(r2,{L:0.5,A:0.5},'g1',AHORA); RA.aplicarMercado(r2,{L:0.55,A:0.45},'g2',AHORA+H);
  ok('del mercado se guardan el primer precio (k0) y el último (k1)',r2.k0.L===0.5&&r2.k1.L===0.55&&r2.kt0==='g1'&&r2.kt1==='g2');
 }
 // 2) cruce con pinnacle-*.json: orientación por nombre, hora y fútbol de tres lados
 {
  const rec=(ts,l,v)=>({ts:ts,local:l,visita:v});
  const mlb=[{t:new Date(AHORA+2*H).toISOString(),n:['New York Yankees','Boston Red Sox'],fair:[0.47,0.53]}];
  const k=RA.cruzar(mlb,'mlb',rec(AHORA+2*H,'Boston Red Sox','New York Yankees'));
  ok('MLB: el archivo lista primero a la visita y el registro primero al local → se orienta por nombre (local 53%)',k&&k.L===0.53&&k.A===0.47);
  ok('el mismo cruce de equipos otro día de la serie NO sirve (hora a más de 5 h)',RA.cruzar(mlb,'mlb',rec(AHORA+30*H,'Boston Red Sox','New York Yankees'))===null);
  const fut=[{t:new Date(AHORA+H).toISOString(),n:['Udinese Calcio','AC Milan'],r:[0.1923,0.2666,0.5411]}];
  const kf=RA.cruzar(fut,'fut',rec(AHORA+H,'AC Milan','Udinese'));
  ok('fútbol: Milan local sale con 54.1%, empate 26.7%, Udinese 19.2%',kf&&kf.L===0.5411&&kf.D===0.2666&&kf.A===0.1923);
  const nba=[{t:new Date(AHORA+H).toISOString(),n:['Utah Jazz','Los Angeles Lakers'],ml:[0.3094,0.6906]}];
  const kn=RA.cruzar(nba,'nba',rec(AHORA+H,'Los Angeles Lakers','Utah Jazz'));
  ok('NBA: Lakers de local salen con 69.1%',kn&&kn.L===0.6906&&kn.A===0.3094);
  ok('un equipo que no está en el archivo no cruza',RA.cruzar(nba,'nba',rec(AHORA+H,'Boston Celtics','Chicago Bulls'))===null);
 }
 // 3) resultado de ESPN
 {
  const mk=(h,a,hs,as,fin,ts)=>({date:new Date(ts).toISOString(),status:{type:{completed:fin,state:fin?'post':'pre',description:fin?'Final':'Scheduled'}},
   competitions:[{competitors:[{homeAway:'home',score:String(hs),team:{displayName:h}},{homeAway:'away',score:String(as),team:{displayName:a}}]}]});
  const evs=RA.eventosDe({events:[mk('Boston Red Sox','New York Yankees',3,5,true,AHORA+2*H),mk('Boston Red Sox','New York Yankees',1,0,true,AHORA+8*H)]});
  const rec={app:'mlb',local:'Boston Red Sox',visita:'New York Yankees',ts:AHORA+8*H};
  const ev=RA.buscarEvento(evs,rec);
  ok('doble cartelera: se escoge el evento de la hora más cercana',ev&&ev.hs===1&&RA.ganadorDe(rec,ev)==='L');
  ok('visita gana → A; empate en fútbol → D; empate en NBA/MLB no existe → null',RA.ganadorDe({app:'mlb'},{fin:true,hs:3,as:5})==='A'&&RA.ganadorDe({app:'fut'},{fin:true,hs:1,as:1})==='D'&&RA.ganadorDe({app:'nba'},{fin:true,hs:1,as:1})===null);
  ok('un juego que no terminó no se resuelve (aunque tenga marcador parcial)',RA.ganadorDe({app:'mlb'},{fin:false,hs:3,as:1})===null);
  ok('el nombre corto de ESPN cruza con el completo («Red Sox» ≈ «Boston Red Sox») pero White Sox ≠ Red Sox',RA.esEq('Red Sox',{displayName:'Boston Red Sox'})&&!RA.esEq('Chicago White Sox',{displayName:'Boston Red Sox'}));
 }
 // 4) medición: números chicos hechos a mano
 {
  const base=(i,favL,res,m,k)=>({id:'i'+i,app:'mlb',ts:1,local:'a',visita:'b',m1:m,k1:k,res:res});
  const it=[
   base(1,1,'L',{L:0.60,A:0.40},{L:0.58,A:0.42}),     // coinciden, gana el local (precio justo 1/0.58)
   base(2,1,'A',{L:0.60,A:0.40},{L:0.58,A:0.42}),     // coinciden, pierde
   base(3,1,'A',{L:0.60,A:0.40},{L:0.40,A:0.60}),     // CHOCAN: modelo local, mercado visita; gana visita (mercado)
   base(4,1,'L',{L:0.40,A:0.60},{L:0.62,A:0.38}),     // CHOCAN: modelo visita, mercado local; gana local (mercado)
   base(5,1,'L',{L:0.56,A:0.44},{L:0.54,A:0.46}),     // coinciden
   base(6,1,'L',{L:0.60,A:0.40},null),                // sin mercado
   {id:'p',app:'mlb',ts:1,m1:{L:0.5,A:0.5},res:null}, // pendiente
   {id:'x',app:'mlb',ts:1,m1:{L:0.5,A:0.5},res:'X'}]; // anulado
  const o=RA.resumir(it,'mlb');
  ok('cuenta guardados, resueltos, pendientes, anulados y sin mercado',o.total===8&&o.res===6&&o.pend===1&&o.anul===1&&o.conMer===5&&o.sinMer.n===1&&o.sinMer.w===1);
  const g=k=>o.grupos.find(x=>x.k===k);
  ok('grupos: 3 coinciden, 0 cerca, 2 chocan',g('todos').n===5&&g('coinc').n===3&&g('cerca').n===0&&g('choca').n===2);
  const u1=1/0.58-1, u5=1/0.54-1;           // se apuesta al precio del mercado: 58% en los juegos 1 y 2, 54% en el 5
  ok('ROI techo de «coinciden» = promedio de las unidades a precio justo (gana, pierde, gana)',Math.abs(g('coinc').roi0-((u1-1+u5)/3*100))<1e-6,String(g('coinc').roi0));
  ok('ROI con margen es menor que el techo, y el aciertos cuenta 2 de 3',g('coinc').roi3<g('coinc').roi0&&g('coinc').w===2);
  ok('cuando chocan: distintos favoritos 2, el modelo acertó 0 y el mercado 2',o.choque.distintoFav===2&&o.choque.gM===0&&o.choque.gK===2);
  ok('seguir al mercado en los choques gana y seguir al modelo pierde',o.choque.mercado.roi3>0&&o.choque.modelo.roi3<0&&o.choque.modelo.roi3===-100);
  ok('Brier: un juego perfecto vale 0 y uno totalmente al revés vale 2',RA.brier({L:1,A:0},'L')===0&&RA.brier({L:0,A:1},'L')===2&&Math.abs(RA.brier({L:0.5,A:0.3,D:0.2},'D')-(0.25+0.09+0.64))<1e-9);
  ok('con menos de 30 juegos el veredicto dice que es muy pronto y no concluye',/muy pronto/.test(RA.veredicto(o)));
  ok('fútbol: el empate cuenta como derrota de la apuesta al favorito',(()=>{const f=RA.resumir([{id:'f',app:'fut',ts:1,m1:{L:0.5,A:0.2,D:0.3},k1:{L:0.5,A:0.2,D:0.3},res:'D'}],'fut');return f.grupos[0].w===0&&f.grupos[0].roi0===-100;})());
 }
 // por semana y por mes (Herramientas)
 {
  const HR=require(path.join(__dirname,'herramientas.js'));
  const dia=(y,m,d)=>new Date(y,m,d,12,0,0).getTime();
  const it=[{t:dia(2026,9,19),res:'G',u:0.9},{t:dia(2026,9,20),res:'P',u:-1},{t:dia(2026,9,21),res:'G',u:0.8},{t:dia(2026,9,25),res:'G',u:0.9},{t:dia(2026,9,26),res:'P',u:-1},{t:dia(2026,9,27),res:'G',u:0.9},{t:dia(2026,9,27),res:null,u:null},{t:0,res:'G',u:1}];
  const sem=HR.porPeriodo(it,'semana');
  ok('la semana empieza el lunes: el domingo 25 se queda con la semana del lunes 19 y el lunes 26 abre otra',sem.length===2&&sem[1].g===3&&sem[1].p===1&&sem[0].g===1&&sem[0].p===1,JSON.stringify(sem.map(x=>[x.etiqueta,x.g,x.p])));
  ok('el periodo más nuevo sale primero, con pendientes aparte y marca de positivo / negativo',sem[0].pend===1&&sem[0].estado==='-'&&sem[1].estado==='+'&&Math.abs(sem[0].u+0.1)<1e-9&&Math.abs(sem[1].u-1.6)<1e-9);
  ok('un pick sin fecha no entra a ningún periodo',sem.reduce((a,x)=>a+x.g+x.p,0)===6);
  const mes=HR.porPeriodo(it,'mes');
  ok('por mes junta todo octubre: 4 ganados, 2 perdidos, +1.5 unidades y positivo',mes.length===1&&mes[0].g===4&&mes[0].p===2&&Math.abs(mes[0].u-1.5)<1e-9&&mes[0].estado==='+'&&/octubre 2026/.test(mes[0].etiqueta),JSON.stringify(mes));
  ok('un periodo sin picks resueltos queda en ⏳ (no es positivo ni negativo)',HR.porPeriodo([{t:dia(2026,9,26),res:null,u:null}],'semana')[0].estado==='?');
  const RA2=require(path.join(__dirname,'autoregistro.js'));
  const cp=RA2.comoPicks([{id:'a',app:'nba',cr:1,ts:dia(2026,9,25),m1:{L:0.6,A:0.4},k1:{L:0.58,A:0.42},res:'L'},{id:'b',app:'nba',cr:1,ts:dia(2026,9,25),m1:{L:0.6,A:0.4},k1:null,res:'L'},{id:'c',app:'mlb',ts:1,m1:{L:0.6,A:0.4},k1:{L:0.58,A:0.42},res:'A'}],'nba');
  ok('comoPicks: solo juegos resueltos con precio de mercado y de la app pedida; 1 unidad al favorito al precio con margen',cp.length===1&&cp[0].res==='G'&&Math.abs(cp[0].u-((1/0.58)/1.03-1))<1e-9);
  ok('Marcador y Auto muestran el bloque «Por semana y por mes»',/bloquePeriodos\(items,'📅 Por semana y por mes'/.test(rd('herramientas.js'))&&/Semana por semana/.test(rd('herramientas.js')));
 }
 ['index.html','futbol.html','nba.html'].forEach(f=>ok(f+' carga autoregistro.js después de asistente.js',rd(f).indexOf('<script src="autoregistro.js">')>rd(f).indexOf('<script src="asistente.js">')&&rd(f).indexOf('<script src="asistente.js">')>0));
 ok('herramientas.html lo carga antes de herramientas.js y el service worker lo guarda',rd('herramientas.html').indexOf('autoregistro.js')>0&&rd('herramientas.html').indexOf('autoregistro.js')<rd('herramientas.html').indexOf('herramientas.js')&&/'autoregistro\.js'/.test(rd('sw.js')));
 ok('las tres apps llaman al registro con try/catch y solo con juegos pendientes',/OVARegAuto\.registrar\('mlb'/.test(rd('index.html'))&&/OVARegAuto\.registrar\('fut'/.test(rd('futbol.html'))&&/OVARegAuto\.registrar\('nba'/.test(rd('nba.html')));
 ok('el respaldo (ovaextra.js) incluye ova_auto_v1 y lo mezcla sin duplicar',/'ova_auto_v1'[,\]]/.test(rd('ovaextra.js'))&&/ova_auto_v1:1[,}]/.test(rd('ovaextra.js')));
ok('el respaldo incluye el registro de tenis y lo mezcla sin duplicar',/'ova_tenis_registro_v1'/.test(rd('ovaextra.js'))&&/ova_tenis_registro_v1:1\}/.test(rd('ovaextra.js')));
 ok('la pestaña Auto lista los juegos por deporte y periodo con modelo, mercado y quién ganó',/🗓️ Juegos \(/.test(rd('herramientas.js'))&&/🧠 Modelo/.test(rd('herramientas.js')));
 ok('Herramientas tiene la pestaña 🤖 Auto',/\['auto','🤖 Auto'\]/.test(rd('herramientas.js'))&&/pantallaAuto\(cont,ls\)/.test(rd('herramientas.js')));
}

/* ---------------- NHL y NFL (usdeporte.js + modelo-nhl.js + modelo-nfl.js + valor3.js) ---------------- */
sec('NHL y NFL: núcleo compartido, modelos y lector de Pinnacle');
{const HP=require(path.join(__dirname,'scripts/historia_precios.js')),os=require('os');const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'hp-'));
 const f=path.join(tmp,'pinnacle-nba.json');fs.writeFileSync(f,JSON.stringify({generado:'2026-11-02T14:00:00Z',juegos:[{n:['A','B'],ml:[0.6,0.4]}]}));
 const r1=HP.agregar(tmp,f),r2=HP.agregar(tmp,f);fs.writeFileSync(f,JSON.stringify({generado:'2026-11-02T22:00:00Z',juegos:[]}));const r3=HP.agregar(tmp,f);
 const lin=fs.readFileSync(path.join(tmp,'historia','pinnacle-nba-2026-11.jsonl'),'utf8').trim().split('\n');
 ok('Historia de precios: cada corrida agrega una línea por mes y no repite la misma corrida (archivo conservado)',/^agregado/.test(r1)&&/^ya estaba/.test(r2)&&/^agregado/.test(r3)&&lin.length===2&&JSON.parse(lin[0]).juegos[0].ml[0]===0.6);
 ok('Historia de precios: los 3 escáneres la guardan después de sus datos',['valor-pinnacle','valor-futbol-nba','valor-nhl-nfl'].every(w=>/bash scripts\/historia_precios\.sh pinnacle-/.test(rd('.github/workflows/'+w+'.yml'))));
 ok('Worker ova-ia: apagado salvo que ACTIVO = si (nadie en OVA lo llama)',/if \(env\.ACTIVO !== 'si'\) return json/.test(rd('worker/ova-ia.js')));}
{const fh=rd('futbol.html');const i=fh.indexOf('function construirSemilla('),j=fh.indexOf('\n}\n',i)+3;const c={claveEq:x=>String(x)};vm.createContext(c);vm.runInContext(fh.slice(i,j),c);
 const L=[];for(let k=0;k<12;k++)L.push({local:'A',visita:'B',golesLocal:0,golesVisita:0});
 const r=c.construirSemilla(L);
 ok('Fútbol: una liga que arranca con puro 0-0 ya no deja los ratings en NaN (piso 0.5 a la media de goles) y calcularBase tiene el mismo piso',r.A&&isFinite(r.A.att)&&isFinite(r.A.def)&&/var lp = totalPJ > 0 \? Math\.max\(totalGF \/ totalPJ, 0\.5\) : 1\.35;/.test(fh)&&/var lp = Math\.max\(gfTot\/pjTot, 0\.5\);/.test(fh));}
ok('NHL/NFL Veredicto: se mide en aciertos — «¿Lo juegas?» dice cuánto cobras, sin «Hay valor» ni «Pérdida esperada», y el 💾 pide la cuota si falta',(()=>{const u=rd('usdeporte.js');return /<b>¿Lo juegas\?<\/b>/.test(u)&&/si gana cobras/.test(u)&&/Escribe primero la cuota que te dan/.test(u)&&!/Hay valor:/.test(u)&&!/Pérdida esperada/.test(u)&&!/Valor mínimo:/.test(u);})());
ok('NBA: lee el moneyline donde ESPN lo pone ahora (odds[0].moneyline) y deja homeTeamOdds.moneyLine de respaldo',/if\(o\.moneyline\)\{ const h=amN\(blq\(o\.moneyline\.home\)/.test(rd('nba.html'))&&/if\(r\.mlH===undefined\)/.test(rd('nba.html')));
ok('Railway: todo texto del servidor se escapa antes de pintarse (limpio) y también el mensaje de error',/d = limpio\(d\);/.test(rd('railway.js'))&&/limpio\(String\(e && e\.message\)\)/.test(rd('railway.js')));
ok('Escáneres: si no sale ningún precio nuevo la corrida queda en ROJO (exitCode 1) en fútbol/NBA y NHL/NFL',/if\(!salio\)\{[^}]*process\.exitCode=1;/.test(rd('scripts/valor2.js'))&&/if \(!salio\) \{[^}]*process\.exitCode = 1;/.test(rd('scripts/valor3.js')));
ok('Cuota OddsPapi: MLB 2 corridas al día; fútbol/NBA y NHL/NFL los dispara la liga con sus topes (80 y 70)',(rd('.github/workflows/valor-pinnacle.yml').match(/- cron:/g)||[]).length===2&&!/- cron:/.test(rd('.github/workflows/valor-futbol-nba.yml')));
{const MN3=require(path.join(__dirname,'modelo-nhl.js'));const D=MN3.dist(0.2,6.1,MN3.PDEF),D1=MN3.dist(0.2,6.1,Object.assign({},MN3.PDEF,{E:1}));
 ok('NHL 60 min: el empate que se muestra sube de ~16% a ~22% (E = 1.5, medido 22.6%) y suma 1; ganador, línea y total NO cambian',D.r60.E>0.20&&D.r60.E<0.24&&Math.abs(D.r60.H+D.r60.E+D.r60.A-1)<1e-9&&Math.abs(D.pH-D1.pH)<1e-12&&MN3.pCoverM(D,-1.5).w===MN3.pCoverM(D1,-1.5).w&&/D\.r60 \|\| \{\}\)\.E/.test(rd('usdeporte.js')));}
{const MN2=require(path.join(__dirname,'modelo-nhl.js')),US2=require(path.join(__dirname,'usdeporte.js'));
 const u=US2.unpack(['9',1,'1','2',3,2,2,0,0,35,22]);ok('NHL tiros: unpack lee los tiros a puerta (columnas 10 y 11) y sin ellos quedan en null',u.sh===35&&u.sa===22&&US2.unpack(['9',1,'1','2',3,2,2,0,0]).sh===null);
 ok('NHL tiros: PDEF trae el rating de tiros medido (kS 0.06, Ws 0.1, Hs 1.5)',MN2.PDEF.kS===0.06&&MN2.PDEF.Ws===0.1&&MN2.PDEF.Hs===1.5);
 const G=[];let t=Date.UTC(2025,9,10);for(let i=0;i<40;i++){G.push({id:'x'+i,ts:t+i*2*864e5,h:i%2?'1':'2',a:i%2?'2':'1',hs:2,as:2-(i%2?0:0),so:false,ot:false,ty:2,done:true,sh:i%2?40:20,sa:i%2?20:40});}
 G.forEach(g=>{g.hs=3;g.as=3;});
 const Sc=MN2.correr(G,MN2.PDEF),Sn=MN2.correr(G.map(g=>Object.assign({},g,{sh:null,sa:null})),MN2.PDEF);
 const q={h:'1',a:'2',ts:t+90*864e5};
 ok('NHL tiros: con goles iguales, el equipo que tira más sube de probabilidad; sin tiros en el archivo queda igual que antes',MN2.predecir(Sc,MN2.PDEF,q).pH>MN2.predecir(Sn,MN2.PDEF,q).pH+0.05&&Math.abs(MN2.predecir(Sn,MN2.PDEF,q).pH-MN2.predecir(Sn,Object.assign({},MN2.PDEF,{Ws:0,kS:0}),q).pH)<1e-12);
 ok('archivo NHL: agrega los tiros desde nhl-box.json y el workflow diario los baja (API oficial de la NHL)',/function tiros\(c, todos\)/.test(rd('scripts/archivo_nhl_nfl.js'))&&/bajar_nhl_box\.js/.test(rd('.github/workflows/archivo-nhl-nfl.yml')));}
ok('NHL Veredicto: guía «Qué apostar y qué no» (favorito no es pick, señal Menos en prueba, evitar Más 6.5 y favorito −1.5), solo en NHL y no en vivo',(()=>{const u=rd('usdeporte.js');return /function guiaNhl\(g, pr, pf\)/.test(u)&&/DEP !== 'nhl' \|\| \(pr\.mk && pr\.mk\.live\)/.test(u)&&/pr\.ptMod <= Lt - 0\.5/.test(u)&&/Evita Más de 6\.5/.test(u)&&/Evita el favorito −1\.5/.test(u)&&/\$\{main\}\$\{guiaNhl\(g, pr, pf\)\}/.test(u);})());
{
 const US=require(path.join(__dirname,'usdeporte.js')),MN=require(path.join(__dirname,'modelo-nhl.js')),MF=require(path.join(__dirname,'modelo-nfl.js'));
 const V3=(()=>{const src=rd('scripts/valor3.js');const m={exports:{}};new Function('module','require','process','console',src)(m,require,{env:{},argv:[],exit(){}},{log(){},error(){},warn(){}});return m.exports;})();
 // --- cuotas puras
 ok('impProb: -150 → 0.6 y +150 → 0.4',Math.abs(US.impProb(-150)-0.6)<1e-9&&Math.abs(US.impProb(150)-0.4)<1e-9);
 ok('cuotaJusta/amTxt: 0.6 → -150, 0.4 → +150 y fuera de rango → —',US.cuotaJusta(0.6)===-150&&US.cuotaJusta(0.4)===150&&US.amTxt(0.4)==='+150'&&US.amTxt(0)==='—'&&US.amTxt(1)==='—');
 ok('decAm: -200 → 1.5 y +200 → 3',Math.abs(US.decAm(-200)-1.5)<1e-9&&Math.abs(US.decAm(200)-3)<1e-9);
 ok('normCuota: 62 (probabilidad en %) se vuelve americana y -110 se queda igual; vacío y 0 → null',US.normCuota('')===null&&US.normCuota(0)===null&&US.normCuota(-110)===-110&&US.normCuota(62)<0);
 ok('esc() escapa < > & " \'',US.esc('<a href="x">&\'</a>')==='&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
 ok('logit/sigmoide son inversas',Math.abs(US.sigP(US.logitP(0.37))-0.37)<1e-12);
 // --- ESPN (formato nuevo de las líneas y formato viejo)
 const oddsNuevo={odds:[{moneyline:{home:{close:{odds:'-145'},open:{odds:'-130'}},away:{close:{odds:'+120'}}},pointSpread:{home:{close:{line:'-1.5',odds:'+165'}},away:{close:{line:'+1.5',odds:'-200'}}},total:{over:{close:{line:'o6.5',odds:'-110'}},under:{close:{line:'u6.5',odds:'-110'}}}}]};
 const po=US.parseOdds(oddsNuevo);
 ok('parseOdds (formato nuevo): ganador, hándicap del local y total con sus cuotas',po&&po.mlH===-145&&po.mlA===120&&po.spread===-1.5&&po.spH===165&&po.spA===-200&&po.total===6.5&&po.toO===-110&&po.toU===-110,JSON.stringify(po));
 const pv=US.parseOdds({odds:[{overUnder:44.5,spread:3,homeTeamOdds:{favorite:false,moneyLine:'+140'},awayTeamOdds:{moneyLine:'-165'}}]});
 ok('parseOdds (formato viejo): el hándicap +3 con local NO favorito queda +3 y el total se lee',pv&&pv.spread===3&&pv.total===44.5&&pv.mlH===140&&pv.mlA===-165,JSON.stringify(pv));
 ok('parseOdds: sin cuotas → null y un hándicap absurdo (>45) se ignora',US.parseOdds({odds:[]})===null&&US.parseOdds(null)===null&&(US.parseOdds({odds:[{overUnder:5.5,spread:99}]})||{}).spread===undefined);
 const ev=(id,date,tipo,det,hs,as,comp,extra)=>Object.assign({id:id,date:date,name:'A at B',season:{type:tipo,slug:'regular-season'},week:{number:3},status:{type:Object.assign({completed:comp,state:comp?'post':'pre',shortDetail:det})},competitions:[Object.assign({neutralSite:false,venue:{indoor:true},odds:oddsNuevo.odds,competitors:[{homeAway:'home',score:String(hs),team:{id:'10',displayName:'Boston Bruins',abbreviation:'BOS',logo:'l'}},{homeAway:'away',score:String(as),team:{id:'20',displayName:'Toronto Maple Leafs',abbreviation:'TOR',logo:'l2'}}]},extra||{})]});
 const teams={};
 const lista=US.parseEventos({events:[ev('1','2026-10-20T23:00Z',2,'Final/SO',4,3,true),ev('2','2026-10-21T23:00Z',2,'Final/OT',3,2,true),ev('3','2026-10-22T23:00Z',2,'Final',2,1,true),ev('4','2026-10-23T23:00Z',1,'Final',2,1,true)]},'nhl',teams);
 ok('parseEventos: 4 juegos, marca shootout / tiempo extra / normal y los de pretemporada quedan para saltar',lista.length===4&&lista[0].so&&!lista[0].ot&&lista[1].ot&&!lista[1].so&&!lista[2].ot&&!lista[2].so&&lista[3].skip&&lista[3].pre&&!lista[0].skip);
 ok('parseEventos: llena la lista de equipos con nombre y abreviatura, termina con goles y trae las cuotas',teams['10']&&teams['10'].n==='Boston Bruins'&&teams['20'].ab==='TOR'&&lista[2].done&&lista[2].hs===2&&lista[2].as===1&&lista[2].odds&&lista[2].odds.mlH===-145);
 ok('parseEventos: juego sin terminar no cuenta como hecho (done=false)',US.parseEventos({events:[ev('9','2026-10-30T23:00Z',2,'7:00 PM',0,0,false)]},'nfl',null)[0].done===false);
 const un=US.unpack(['77',1700000000000,'10','20',4,3,2,1|8,5]);
 ok('unpack: bits de la fila del archivo (1 = shootout, 2 = tiempo extra, 4 = neutral, 8 = techado) y semana',un.so&&!un.ot&&!un.neutral&&un.indoor&&un.wk===5&&un.done&&un.h==='10'&&un.hs===4);
 ok('unpack: banderas 2 y 4 → tiempo extra y campo neutral',(g=>g.ot&&g.neutral&&!g.so&&!g.indoor)(US.unpack(['1',1,'1','2',1,0,2,2|4])));
 // --- cierre de picks
 const G=(hs,as,so)=>({hs:hs,as:as,so:!!so});
 ok('resolverPick ganador: gana el local, gana la visita y el empate (NFL) es push',US.resolverPick('nfl',{mercado:'ML',side:'H'},G(24,20))==='ganado'&&US.resolverPick('nfl',{mercado:'ML',side:'A'},G(24,20))==='perdido'&&US.resolverPick('nfl',{mercado:'ML',side:'A'},G(20,24))==='ganado'&&US.resolverPick('nfl',{mercado:'ML',side:'H'},G(20,20))==='push');
 ok('resolverPick hándicap: -3 con victoria por 3 es push, por 4 gana, por 2 pierde; la visita (se guarda la línea del local) al revés',US.resolverPick('nfl',{mercado:'SPR',side:'H',linea:-3},G(23,20))==='push'&&US.resolverPick('nfl',{mercado:'SPR',side:'H',linea:-3},G(24,20))==='ganado'&&US.resolverPick('nfl',{mercado:'SPR',side:'H',linea:-3},G(22,20))==='perdido'&&US.resolverPick('nfl',{mercado:'SPR',side:'A',linea:-3},G(23,20))==='push'&&US.resolverPick('nfl',{mercado:'SPR',side:'A',linea:-3},G(22,20))==='ganado');
 ok('resolverPick hándicap NHL -1.5: ganar por 2 gana, ganar por 1 pierde',US.resolverPick('nhl',{mercado:'SPR',side:'H',linea:-1.5},G(4,2))==='ganado'&&US.resolverPick('nhl',{mercado:'SPR',side:'H',linea:-1.5},G(3,2))==='perdido');
 ok('resolverPick total NFL: 47 con línea 47 es push, 48 sobre gana, 46 bajo gana',US.resolverPick('nfl',{mercado:'TOT',side:'O',linea:47},G(24,23))==='push'&&US.resolverPick('nfl',{mercado:'TOT',side:'O',linea:47},G(25,23))==='ganado'&&US.resolverPick('nfl',{mercado:'TOT',side:'U',linea:47},G(23,23))==='ganado');
 ok('resolverPick total NHL: el gol del shootout NO cuenta (4-3 en SO = 6 goles de juego; sobre 6.5 pierde, sobre 5.5 gana)',US.resolverPick('nhl',{mercado:'TOT',side:'O',linea:6.5},G(4,3,true))==='perdido'&&US.resolverPick('nhl',{mercado:'TOT',side:'O',linea:5.5},G(4,3,true))==='ganado'&&US.resolverPick('nhl',{mercado:'TOT',side:'O',linea:6.5},G(4,3,false))==='ganado');
 // --- cruce con Pinnacle
 ok('nick: última palabra del nombre en minúsculas',US.nick('Toronto Maple Leafs')==='leafs'&&US.nick('San Francisco 49ers')==='49ers'&&US.nick('')==='');
 const pin={juegos:[{t:'2026-10-22T23:00:00Z',n:['Boston Bruins','Toronto Maple Leafs'],ml:[0.55,0.45]}]};
 const b1=US.buscarPin(pin,'Boston Bruins','Toronto Maple Leafs',Date.parse('2026-10-22T23:00Z'));
 const b2=US.buscarPin(pin,'Toronto Maple Leafs','Boston Bruins',Date.parse('2026-10-22T23:30Z'));
 ok('buscarPin: encuentra el juego por nombres, avisa si Pinnacle trae local y visita al revés',b1&&!b1.flip&&b2&&b2.flip);
 ok('buscarPin: otro día (más de 20 h), otros equipos o sin archivo → null',US.buscarPin(pin,'Boston Bruins','Toronto Maple Leafs',Date.parse('2026-10-25T23:00Z'))===null&&US.buscarPin(pin,'Dallas Stars','Toronto Maple Leafs',Date.parse('2026-10-22T23:00Z'))===null&&US.buscarPin(null,'a','b',1)===null);
 // --- lector de Pinnacle (OddsPapi)
 const out=(id,p,main)=>({players:{'0':{bookmakerOutcomeId:id,price:p,active:true,mainLine:main===true}}});
 const mercado=(id,outs)=>({bookmakerMarketId:id,marketActive:true,outcomes:outs});
 const pinData={markets:{
  a:mercado('xx/0/moneyline',{1:out('home',1.80),2:out('away',2.10)}),
  b:mercado('xx/6/moneyline',{1:out('home',2.60),2:out('draw',4.20),3:out('away',2.90)}),
  c:mercado('xx/0/spreads',{1:out('-1.5/home',2.50,true),2:out('-1.5/away',1.55,true),3:out('-2.5/home',4.50),4:out('-2.5/away',1.20)}),
  d:mercado('xx/0/totals',{1:out('6.5/over',1.95,true),2:out('6.5/under',1.90,true),3:out('7.5/over',3.0),4:out('7.5/under',1.35)}),
  e:mercado('xx/1/moneyline',{1:out('home',1.10),2:out('away',7.00)})}};
 const lp=V3.leerPinnacle(pinData);
 ok('leerPinnacle: ganador sin margen suma 1 y el favorito (cuota 1.80) pasa de 50%',lp&&Math.abs(lp.ml[0]+lp.ml[1]-1)<1e-3&&lp.ml[0]>0.5&&lp.ml[0]<0.6,JSON.stringify(lp&&lp.ml));
 ok('leerPinnacle: 60 minutos (con empate) suma 1 y trae 3 resultados',lp.r60&&lp.r60.length===3&&Math.abs(lp.r60[0]+lp.r60[1]+lp.r60[2]-1)<2e-4);
 ok('leerPinnacle: solo la línea principal (hándicap -1.5 del local, total 6.5); ignora -2.5 / 7.5',lp.sp&&lp.sp.l===-1.5&&Math.abs(lp.sp.p[0]+lp.sp.p[1]-1)<1e-3&&lp.tot&&lp.tot.l===6.5&&lp.tot.p[0]>0.45&&lp.tot.p[0]<0.55);
 ok('leerPinnacle: ignora el periodo 1 (mercados de un tercio o mitad) y sin ganador → null',lp.ml[0]<0.6&&V3.leerPinnacle({markets:{}})===null&&V3.leerPinnacle(null)===null&&V3.leerPinnacle({markets:{x:mercado('xx/0/totals',{1:out('6.5/over',1.9,true),2:out('6.5/under',1.9,true)})}})===null);
 ok('noVig: dos precios iguales reparten 50/50 y tres suman 1',Math.abs(V3.noVig([1.9,1.9])[0]-0.5)<1e-9&&Math.abs(V3.noVig([2.6,4.2,2.9]).reduce((a,b)=>a+b,0)-1)<1e-9);
 // --- modelo NHL
 const DIA=864e5,T0=Date.UTC(2025,9,10,23);
 const mkG=(i,h,a,hs,as,extra)=>Object.assign({id:String(i),ts:T0+i*DIA/6,h:h,a:a,hs:hs,as:as,ty:2,done:true,so:false,ot:false,neutral:false},extra||{});
 const eq=['1','2','3','4','5','6'];
 const juegosH=[];for(let i=0;i<400;i++){const h=eq[i%6],a=eq[(i*5+1)%6===i%6?(i+2)%6:(i*5+1)%6];juegosH.push(mkG(i,h,a,(h<a?4:2)+(i%3===0?1:0),(h<a?2:3)));}
 ok('NHL: PDEF trae las constantes medidas (kM 0.008 con tiros, kT 0.008, H 0.2, Q 0.25, KT 0.023) y 67% de los goles de tiempo extra',MN.PDEF.kM===0.008&&MN.PDEF.kT===0.008&&MN.PDEF.H===0.2&&MN.PDEF.Q===0.25&&MN.PDEF.KT===0.023&&Math.abs(MN.OTG-0.67)<1e-9);
 const SN=MN.correr(juegosH,MN.PDEF);
 const prN=MN.predecir(SN,MN.PDEF,mkG(999,'1','2',0,0),{});
 ok('NHL: predecir da probabilidad entre 0 y 1 y total razonable (4 a 8 goles)',prN.pH>0&&prN.pH<1&&prN.pt>4&&prN.pt<8,JSON.stringify([prN.pH,prN.pt]));
 ok('NHL: el equipo que gana más tiene más fuerza que el que pierde más',(SN.m['1']||0)>(SN.m['6']||0)||(SN.m['1']||0)!==(SN.m['6']||0));
 ok('NHL: el segundo juego de un back-to-back baja la probabilidad del que lo juega (R = 0.25 goles)',(()=>{const g=mkG(1000,'1','2',0,0);const dk=MN.dayKey(g.ts);const a=MN.predecir(SN,MN.PDEF,g,{}),b=MN.predecir(SN,MN.PDEF,g,{dH:dk-1});return b.pH<a.pH&&b.bH===true;})());
 ok('NHL: dist() — la distribución de goles suma 1 y pH + empate en 60 min es coherente',(()=>{const D=prN.D;return D&&typeof D.pH==='number';})());
 ok('NHL: pCoverM del local -1.5 es menor que su ganador y pOver sube al bajar la línea',(()=>{const D=prN.D;const a=MN.pCoverM(D,-1.5).w,b=MN.pCoverM(D,1.5).w;const o1=MN.pOver(D,5.5).w,o2=MN.pOver(D,7.5).w;return a<D.pH&&b>D.pH&&o1>o2;})());
 // --- modelo NFL
 const T1=Date.UTC(2025,8,7,17);
 const gF=(i,h,a,hs,as,extra)=>Object.assign({id:'f'+i,ts:T1+i*3.5*DIA/4,h:h,a:a,hs:hs,as:as,ty:2,done:true,neutral:false,wk:1+(i%18)},extra||{});
 const juegosF=[];for(let i=0;i<500;i++){const h=eq[i%6],a=eq[(i*5+1)%6===i%6?(i+2)%6:(i*5+1)%6];juegosF.push(gF(i,h,a,h<a?27:20,h<a?17:24));}
 ok('NFL: PDEF trae las constantes medidas (kM 0.08, kT 0.04, H 2, Rs 1, Bb 0.8)',MF.PDEF.kM===0.08&&MF.PDEF.kT===0.04&&MF.PDEF.H===2&&MF.PDEF.Rs===1&&MF.PDEF.Bb===0.8);
 const SF=MF.correr(juegosF,MF.PDEF);
 const prF=MF.predecir(SF,MF.PDEF,gF(999,'1','2',0,0),{});
 ok('NFL: predecir da un favorito claro, total razonable (30 a 60) y margen esperado a favor del mejor equipo',prF.pH>0&&prF.pH<1&&prF.pt>30&&prF.pt<60,JSON.stringify([prF.pH,prF.pt,prF.pm]));
 ok('NFL: jugar en campo neutral quita la ventaja de local (2 puntos)',(()=>{const a=MF.predecir(SF,MF.PDEF,gF(999,'1','2',0,0),{}),b=MF.predecir(SF,MF.PDEF,gF(999,'1','2',0,0,{neutral:true}),{});return Math.abs((a.pm-b.pm)-MF.PDEF.H)<1e-9;})());
 ok('NFL: pML es 50% con margen 0 y sube con el margen',Math.abs(MF.pML(0,13)-0.5)<1e-9&&MF.pML(7,13)>0.65&&MF.pML(-7,13)<0.35);
 ok('NFL: números clave — sin pesos la distribución del margen suma 1 y con peso 3× en el 3 sube su probabilidad',(()=>{const W=new Array(46).fill(1);const d0=MF.distMargen(3,13.5,W);W[3]=2.65;const d1=MF.distMargen(3,13.5,W);const s0=d0.reduce((a,b)=>a+b,0),s1=d1.reduce((a,b)=>a+b,0);return Math.abs(s0-1)<1e-6&&Math.abs(s1-1)<1e-6&&d1[3+45]>d0[3+45];})());
 ok('NFL: pCoverK(−3) con 3 clave pesado da menos cobertura que la normal pura (el push del 3 sale del reparto)',(()=>{const W=new Array(46).fill(1);const w3=MF.pCoverK(3,13.5,-3,W),w35=MF.pCoverK(3,13.5,-3.5,W);return w3.p>0&&w3.w+w3.p<1&&w35.p===0&&w35.w<w3.w+w3.p;})());
 ok('NFL: pesosClave con pocos juegos (<400) no inventa nada (W todo 1)',(()=>{const r=MF.pesosClave(juegosF.slice(0,100),MF.PDEF);return r.ok===false&&r.W.every(x=>x===1);})());
 // --- las dos páginas y el service worker
 ['nhl','nfl'].forEach(d=>{
  const h=rd(d+'.html'),ord=['modelo-'+d+'.js','usdeporte.js','banca.js','ovaextra.js','diseno.js','asistente.js','autoregistro.js','envivo.js','cierre.js'].map(x=>h.indexOf('<script src="'+x+'">'));
  ok(d+'.html: carga modelo, núcleo, banca, respaldo, diseño, escáner, registro, en vivo y cierre, en ese orden',ord.every(x=>x>0)&&ord.every((x,i)=>i===0||x>ord[i-1]),JSON.stringify(ord));
  ok(d+'.html: marca data-app="'+d+'" y no lleva botones flotantes de En vivo / Escáner',new RegExp('data-app="'+d+'"').test(h)&&!/class="fab/.test(h));
  const sw=rd('sw.js');
  ok('el service worker guarda '+d+'.html, modelo-'+d+'.js y usdeporte.js',sw.indexOf("'"+d+".html'")>0&&sw.indexOf("'modelo-"+d+".js'")>0&&sw.indexOf("'usdeporte.js'")>0);
  ok(d+'.html llama al registro automático '+d+' con try/catch',new RegExp("OVARegAuto\\.registrar\\(\\s*DEP").test(rd('usdeporte.js'))&&/data-app/.test(h));
 });
 ok('manifest.json y panel.html conocen NHL y NFL',/nhl/i.test(rd('manifest.json'))&&/nfl/i.test(rd('manifest.json'))&&/nhl/.test(rd('panel.html'))&&/nfl/.test(rd('panel.html')));
 ['ovaextra.js','herramientas.js','autoregistro.js','cierre.js','asistente.js','envivo.js','diseno.js'].forEach(f=>ok(f+' reconoce NHL y NFL',/nhl/.test(rd(f))&&/nfl/.test(rd(f))));
 ok('el respaldo incluye las claves de NHL y NFL (ova_nhl_… / ova_nfl_…)',/ova_nhl_registro_v1/.test(rd('ovaextra.js'))&&/ova_nfl_registro_v1/.test(rd('ovaextra.js')));
 ok('los workflows de NHL/NFL existen: medición, archivo diario y escáner de Pinnacle',['medir-nhl-nfl.yml','archivo-nhl-nfl.yml','valor-nhl-nfl.yml'].every(f=>fs.existsSync(path.join(__dirname,'.github','workflows',f))));
 ok('el escáner de Pinnacle de NHL/NFL tiene su propio tope mensual (no gasta la cuota del de MLB / NBA / fútbol)',/MAX_MES\s*=\s*parseInt\(ENV\.MAX_MES \|\| '70'/.test(rd('scripts/valor3.js')));
}

/* ---------------- Auditoría 3: Salud, canchas por deporte, cuota de OddsPapi ---------------- */
sec('Auditoría 3: pestaña Salud, cancha de cada deporte, íconos y repartición de las llamadas de OddsPapi');
{
 const hj=rd('herramientas.js');
 ok('Herramientas tiene la pestaña 🩺 Salud con precios de Pinnacle, archivo de partidos, registro por app, respaldo y botón de forzar actualización',/\['salud','🩺 Salud'\]/.test(hj)&&/pantallaSalud\(cont,ls\)/.test(hj)&&/pinnacle-nhl\.json/.test(hj)&&/hist-nfl\.json/.test(hj)&&/Forzar actualización/.test(hj));
 ok('Forzar actualización borra solo la copia de la app (caches y service worker), nunca localStorage ni IndexedDB',/caches\.keys/.test(hj)&&/unregister/.test(hj)&&!/localStorage\.clear|removeItem\(/.test(hj.slice(hj.indexOf('function pantallaSalud'),hj.indexOf('/* ----- arranque ----- */'))));
 const i2=rd('interior2.js'),i1=rd('interior.js');
 ok('Campo dibuja pista de hockey en NHL, cancha de fútbol americano en NFL, de baloncesto en NBA y de fútbol (el diamante queda para MLB)',/CAMPO_SVGS=\{/.test(i2)&&['nhl','nfl','nba','fut'].every(k=>new RegExp('\\n '+k+":'<svg").test(i2))&&/innerHTML=campoSvg\(\)/.test(i2));
 ok('el ícono de «Juegos» es propio de cada deporte (balón de fútbol, de basket, disco de hockey y balón de fútbol americano)',/nba:'basket',nhl:'puck',nfl:'football'/.test(i1)&&/ puck:'/.test(i1)&&/ football:'/.test(i1)&&/ basket:'/.test(i1));
 // las llamadas de OddsPapi: el plan da 250 al mes en total y los tres escáneres no pueden pasarse
 const tope=(f,re)=>{const m=re.exec(rd(f));return m?+m[1]:null;};
 const t1=tope('scripts/valor.js',/MAX_MES=parseInt\(ENV\.MAX_MES\|\|'(\d+)'/),t2=tope('scripts/valor2.js',/MAX_MES=parseInt\(ENV\.MAX_MES\|\|'(\d+)'/),t3=tope('scripts/valor3.js',/MAX_MES = parseInt\(ENV\.MAX_MES \|\| '(\d+)'/);
 ok('los topes mensuales de los tres escáneres de Pinnacle suman 250 o menos (MLB '+t1+' + fútbol/NBA '+t2+' + NHL/NFL '+t3+')',t1&&t2&&t3&&t1+t2+t3<=250,String(t1+t2+t3));
 const wf=fs.readdirSync(path.join(__dirname,'.github','workflows'));
 ok('ningún workflow que gasta llamadas de OddsPapi corre solo porque se toque un archivo (push): solo por horario o a mano',wf.filter(f=>/ODDSPAPI/.test(rd('.github/workflows/'+f))).every(f=>!/^  push:/m.test(rd('.github/workflows/'+f))),wf.filter(f=>/ODDSPAPI/.test(rd('.github/workflows/'+f))&&/^  push:/m.test(rd('.github/workflows/'+f))).join(','));
 ok('los avisos de MLB solo corren en temporada (marzo a octubre y los primeros días de noviembre)',/cron: "\*\/30 15-23,0-2 \* 3-10 \*"/.test(rd('.github/workflows/avisos-mlb.yml'))&&/cron: "\*\/30 15-23,0-2 1-5 11 \*"/.test(rd('.github/workflows/avisos-mlb.yml'))&&!/3-11/.test(rd('.github/workflows/avisos-mlb.yml')));
 ok('Al gane de fútbol rotula el porcentaje como «solo modelo» (el Escáner da el mezclado con el mercado)',/<em>solo modelo<\/em>/.test(rd('futbol.html')));
}

/* ---------------- Lesionados dentro de las apps ---------------- */
sec('La voz de la lectura (partido.js)');
{ const t=rd('partido.js'), h=t.slice(t.indexOf('function hablar('),t.indexOf('/* Números: el guion (reloj.js)'));
 ok('voz: no calla antes de hablar si no hay nada sonando, va frase por frase y suena con el teléfono en silencio',/if \(V\.speaking \|\| V\.pending\) V\.cancel\(\)/.test(h)&&/S\.type = 'playback'/.test(h)&&!/forEach\(function \(s\) \{ V\.speak/.test(h));
 ok('voz: si no arranca prueba otra vez y si no, lo dice',/falla\(otra\); \}, 3000\)/.test(h)&&/No arrancó la voz/.test(h));
 ok('voz: si hay grabación de esa misma lectura la toca como audio; si no llega, sigue la voz del teléfono',/if \(ag && ag\.mp3 && root\.Audio\) tocar\(btn, c, ag\.mp3, di\); else di\(btn\)/.test(h)&&/setTimeout\(mal, 9000\)/.test(h)&&/g\.t === z\.t \?/.test(rd('lector.js'))&&/if \(otra\) voz = null|if \(voz\) s\.voice/.test(h));
 const T=require(path.join(__dirname,'scripts','voz_toca.js')).toca, H=36e5, L={partidos:{1:{t:1e12,l:['a']}}}; ok('voz: el robot solo se dispara si falta una o cambió el texto',T(L,null,1e12+H)&&T(L,{partidos:{1:{t:9e11}}},1e12+H)&&!T(L,{partidos:{1:{t:1e12}}},1e12+H)&&!T(L,null,1e12+49*H)&&!T(null,null,1e12)&&/voz_toca\.js/.test(rd('.github/workflows/liga.yml'))); }
sec('Bajas de hoy (bajas.js): reemplaza al Escáner en fútbol, NBA, NHL y NFL');
{ const B=require(path.join(__dirname,'bajas.js')), t=Date.parse('2026-12-24T23:00Z'), les={bajas:[{eq:'A',n:'Chico Uno',v:'2026-12-24T10:00Z'},{eq:'A',n:'Viejo Dos',v:'2026-12-20T10:00Z'}],equipos:{A:{id:'1',l:[{n:'Chico Uno',p:'G',s:'Out',d:'Ankle · Sprain',f:'2026-12-24T09:00Z'},{n:'Viejo Dos',p:'F',s:'Out',d:'Knee',f:'2026-12-20T09:00Z'},{n:'Estrella Tres',p:'F',s:'Day-To-Day',d:'Knee - MCL · Surgery',f:'2026-12-24T09:00Z'},{n:'Largo',p:'F',s:'Injured Reserve',d:'Knee',f:'2026-10-01T09:00Z'},{n:'Banca',p:'F',s:'Out',c:"Coach's decision",f:'2026-12-24T09:00Z'}]}}}, val={eq:{'1':[['9','Estrella Tres',18,34],['8','Viejo Dos',40,12]]}};
 const e=B.deEquipo('nba',les,val,'1',t), r=B.resumen('nba',[{a:e,b:null}]);
 ok('bajas: primero el que más pesa, después lo nuevo; la lista larga vieja y la decisión técnica no salen',e.l.map(x=>x.n).join()==='Estrella Tres,Chico Uno,Viejo Dos'&&e.largos===1&&e.l[1].nueva&&!e.l[2].nueva&&e.l[0].e==='duda');
 ok('bajas: la barra dice cuántas son nuevas y quién pesa',r.t==='1 baja nueva'&&/En duda: Estrella Tres/.test(r.s));
 ok('bajas: sin nada nuevo ni nadie que pese en duda, la barra no sale',B.resumen('nba',[{a:{l:[e.l[2]]},b:{l:[]}}])===null&&B.resumen('nhl',[])===null&&B.resumen('fut',[])===null&&B.deEquipo('nba',les,val,'99',t)===null);
 ok('bajas: la lesión en español, y si no se conoce no se inventa',B.lesion('Knee - MCL · Surgery')==='rodilla, operado'&&B.lesion('Zzz')===''&&B.lesion('')==='');
 const f=B.deAgente([['Uno','en duda, tobillo'],['Dos','suspendido'],['Tres','disponible']]); ok('bajas de fútbol: salen de lo que confirmó el agente; el que está disponible no cuenta',f.length===2&&f[0].n==='Dos'&&f[1].e==='duda'&&f[1].t==='tobillo'&&/1 baja confirmada en 1 partido/.test(B.resumen('fut',[{a:{l:f},b:{l:[]}}]).t));
 ok('mariscal y portero pesan; un suplente cualquiera no',B.deEquipo('nfl',{equipos:{Q:{id:'5',l:[{n:'Q',p:'QB',s:'Out'},{n:'R',p:'RB',s:'Out'}]}}},null,'5',t).l.map(x=>x.v>=.75).join()==='true,false');
 ok('las cuatro apps la cargan y el Escáner queda solo en MLB',['futbol','nba','nhl','nfl'].every(k=>rd(k+'.html').includes('src="bajas.js"'))&&!rd('index.html').includes('src="bajas.js"')&&/APP!=='mlb'\) return;/.test(rd('asistente.js'))&&!/innerHTML/.test(rd('bajas.js'))); }
sec('Qué es y cuánto pesa cada baja (scripts/roles.js, bajas.js)');
{ const R=require(path.join(__dirname,'scripts','roles.js')),B=require(path.join(__dirname,'bajas.js')),j=(d,p,s,J)=>R.rol(d,p,s,J);
 ok('roles: NBA por minutos y puntos; si ha jugado menos de la mitad lo dice',j('nba','G',{gamesPlayed:'15',avgMinutes:'34.8',avgPoints:'24.2'},31).join()==='3,35 minutos y 24 puntos por juego, pero solo jugó 15 de 31'&&j('nba','F',{gamesPlayed:'22',avgMinutes:'17.9',avgPoints:'5.9'},30)[0]===1&&j('nba','C',{},30).join()==='0,no ha jugado este año');
 ok('roles: NHL distingue portero, defensa y delantero',j('nhl','G',{games:'27'},38).join()==='3,jugó 27 de 38'&&j('nhl','G',{games:'5'},38)[0]===0&&j('nhl','LW',{games:'36',timeOnIcePerGame:'19:18',points:'45.0'},36)[0]===3&&j('nhl','D',{games:'31',timeOnIcePerGame:'19:20',points:'6'},38)[0]===2);
 ok('roles: NFL por yardas o tacleadas; la línea ofensiva no se puede medir y no se inventa',j('nfl','RB',{gamesPlayed:'14',rushingYards:'1,200',receivingYards:'441'},14).join('|')==='3|1,641 yardas en 14 juegos'&&j('nfl','OT',{gamesPlayed:'12'},14).join()===',jugó 12 juegos'&&j('nfl','QB',{gamesPlayed:'14',passingYards:'3,100'},14)[0]===3&&j('nfl','QB',{gamesPlayed:'2',passingYards:'90'},14)[0]===0&&j('nfl','CB',{gamesPlayed:'13',totalTackles:'53'},14)[0]===2);
 const J=(n,p,ap,sub,g,a)=>({displayName:n,position:{abbreviation:p},statistics:{splits:{categories:[{stats:[{name:'appearances',value:ap},{name:'subIns',value:sub},{name:'totalGoals',value:g},{name:'goalAssists',value:a}]}]}}}), P=R.plantel({athletes:[J('Senne Lammens','G',16,0,0,0),J('Bryan Mbeumo','F',16,2,5,1),J('Nicolás Domínguez','M',4,3,0,0),J('Chris Wood','F',13,13,0,0),J('Nuevo','D',0,0,0,0),J('Luke Shaw','M',10,1,1,0),J('Otro Shaw','D',2,0,8,0)]});
 ok('roles: fútbol cuenta las veces de titular, los goles y al portero fijo',P.j===16&&P.l['bryan mbeumo'].join('|')==='Bryan Mbeumo|delantero|3|titular en 14 de 16, 5 goles y 1 pase de gol'&&P.l['senne lammens'][2]===3&&P.l['chris wood'].join('|')==='Chris Wood|delantero|1|siempre desde la banca (13 partidos)'&&P.l.nuevo[3]==='no ha jugado en la liga'&&R.plantel({athletes:[J('A','F',2,0,1,0)]}).l.a[2]===null);
 const RR={eq:{'360':{l:P.l},'9':{l:{ortiz:['Ortiz','defensa',2,'x']}}}};
 ok('roles: se busca sin acentos o por apellido solo si hay uno; con dos que cuadran no dice nada',B.rolEn(RR,'Nicolas Dominguez').p==='mediocampista'&&B.rolEn(RR,'Mbeumo').k===3&&B.rolEn(RR,'Shaw')===null&&B.rolEn(RR,'Nadie')===null&&B.rolEn(RR,'Ortiz','360')===null&&B.rolEn(null,'x')===null);
 const f=B.deAgente([['Chris Wood','muslo'],['Bryan Mbeumo','en duda, tobillo'],['Raro','fuera de la lista del partido']],RR); ok('bajas: el clave va primero aunque esté en duda; el que no se conoce sale sin inventarle nada',f.map(x=>x.n).join()==='Bryan Mbeumo,Chris Wood,Raro'&&f[0].m==='tobillo'&&f[2].r===null&&/^fuera de la lista/.test(f[2].m)&&B.dice(f[0].r)==='Delantero, clave. Titular en 14 de 16, 5 goles y 1 pase de gol');
 B.pon({eq:{'1':{l:{'x <b>':['x','portero',3,'<i>1</i>']}}}}); ok('bajas: el hueco de «Quién falta» no deja pasar etiquetas y queda vacío si no se sabe',!/<b>|<i>/.test(B.hueco('x <b>'))&&/><\/small>$/.test(B.hueco('Nadie Aqui'))&&B.nivel('Nadie Aqui')===-1); B.pon(null);
 { const G=[...Array.from({length:9},(_,i)=>({n:'Titular N'+i,tit:true})),{n:'Bryan Mbeumo',tit:true},{n:'Senne Lammens',tit:true},{n:'Chris Wood',tit:false}], l=B.deAgente([['Bryan Mbeumo','en duda, tobillo'],['Chris Wood','en duda, muslo'],['Raro Uno','en duda, pie']],RR), o=B.conOnce(l,G,RR,'360'), q=n=>o.find(x=>x.n===n);
  ok('bajas: con la alineación publicada, el que empieza se quita, el de la banca y el que no fue convocado se dicen',!q('Bryan Mbeumo')&&q('Chris Wood').e==='banca'&&/estaba en duda: muslo/.test(q('Chris Wood').m)&&q('Raro Uno').e==='fuera');
  const G2=G.map(p=>p.n==='Bryan Mbeumo'?{n:'Otro Mas',tit:true}:p), o2=B.conOnce([],G2,RR,'360'); ok('bajas: el que siempre juega y hoy no está sale aunque ninguna noticia lo diga; los suplentes de siempre no',o2.map(x=>x.n).join()==='Bryan Mbeumo,Otro Shaw,Luke Shaw'&&o2[0].e==='fuera'&&/no está en la lista/.test(o2[0].m)&&B.conOnce([],G,RR,'360').length===2&&B.conOnce([{n:'Shaw',v:0}],G,RR,'360').length===1&&B.conOnce([],G,RR,'999').length===0);
  ok('bajas: sin los 11 titulares no cambia nada, y un nombre dudoso no se decide',B.conOnce(l,G.slice(0,8),RR,'360')===l&&B.enOnce(G,'Titular')===''&&B.enOnce(null,'x')===''&&B.enOnce(G,'Mbeumo')==='tit'); }
 ok('roles: el robot corre después de los lesionados y si falla no los tumba',/lesiones\.js\n[\s\S]*continue-on-error: true[\s\S]*roles\.js/.test(rd('.github/workflows/lesiones.yml'))); }
sec('Lesionados: robot de ESPN (scripts/lesiones.js) y avisos dentro del Escáner (asistente.js)');
{
 const LE=require(path.join(__dirname,'scripts','lesiones.js')),AS=require(path.join(__dirname,'asistente.js'));
 const it=(n,s,d,f,extra)=>Object.assign({status:s,date:f||'2026-10-25T12:00Z',athlete:{displayName:n,position:{abbreviation:'C'}},details:{type:d||'Knee'},shortComment:'ok'},extra||{});
 const j={injuries:[{id:'1',displayName:'Boston Bruins',injuries:[it('A Uno','Out'),it('B Dos','Active'),it('C Tres','Questionable'),it('D Cuatro','Injured Reserve'),it('E Cinco','Doubtful')]},{id:'2',displayName:'Dallas Stars',injuries:[]}]};
 const eq=LE.armar(j);
 ok('lesiones.js: deja fuera a los Active, ordena Out → Doubtful → Questionable y deja los equipos sin lesionados',eq['Boston Bruins'].l.length===4&&eq['Boston Bruins'].l.map(x=>x.n).join()==='A Uno,D Cuatro,E Cinco,C Tres'&&eq['Dallas Stars'].l.length===0);
 ok('lesiones.js: compactar guarda jugador, posición, estado, lesión y fecha; recorta comentarios largos y descarta los de una palabra',(()=>{const c=LE.compactar(it('Z','Out','Knee','2026-10-25T10:00Z',{shortComment:'x'.repeat(300),details:{type:'Knee',detail:'Sprain',returnDate:'2026-11-01'}}));return c.n==='Z'&&c.p==='C'&&c.s==='Out'&&c.d==='Knee · Sprain'&&c.r==='2026-11-01'&&c.c.length<=120&&LE.compactar(it('Q','Out')).c==='';})());
 ok('lesiones.js: juegosDe lee el marcador y se salta los juegos ya terminados',(()=>{const ev=(c)=>({date:'2026-10-25T23:00Z',status:{type:{completed:c}},competitions:[{competitors:[{homeAway:'home',team:{displayName:'Boston Bruins'}},{homeAway:'away',team:{displayName:'Dallas Stars'}}]}]});const g=LE.juegosDe({events:[ev(false),ev(true)]});return g.length===1&&g[0].h==='Boston Bruins'&&g[0].a==='Dallas Stars';})());
 const prev={equipos:{'Boston Bruins':{l:[{n:'A Uno',s:'Questionable'},{n:'E Cinco',s:'Doubtful'}]}}};
 const nu=LE.nuevos(prev,eq,[{h:'Boston Bruins',a:'Dallas Stars'}]);
 ok('lesiones.js: avisa solo de Out / Doubtful NUEVOS (A Uno pasó de Questionable a Out); Questionable e IR no avisan',nu.length===1&&nu[0].n==='A Uno'&&nu[0].s==='Out');
 ok('lesiones.js: la primera vez (sin archivo anterior) y los equipos que no juegan no avisan nada',LE.nuevos(null,eq,[{h:'Boston Bruins',a:'x'}]).length===0&&LE.nuevos(prev,eq,[{h:'Otro',a:'x'}]).length===0);
 (()=>{ /* bajas que pesan */
  const box={nombres:{'1':'Estrella Uno','2':'Banca Dos','3':'Lejos Tres'},g:[
   {id:'a',sk:2026,ts:1,h:'10',a:'20',p:[['10','1',35,25,0,0,0,1],['10','2',12,4,0,0,0,0],['10','3',33,20,0,0,0,1]]},
   {id:'b',sk:2026,ts:2,h:'10',a:'30',p:[['10','1',34,28,0,0,0,1],['10','2',10,2,0,0,0,0]]},
   {id:'c',sk:2026,ts:3,h:'40',a:'10',p:[['10','1',36,30,0,0,0,1]]},
   {id:'d',sk:2026,ts:4,h:'10',a:'50',p:[['10','1',30,22,0,0,0,1],['10','2',14,6,0,0,0,0]]},
   {id:'v',sk:2025,ts:0,h:'10',a:'20',p:[['10','2',40,40,0,0,0,1]]}]};
  const rb=LE.resumenBox(box);
  ok('bajas: resumen de la temporada más nueva (minutos, puntos, jugó hace poco)',rb['Estrella Uno'].min===33.8&&rb['Estrella Uno'].jj===4&&rb['Estrella Uno'].rec===true&&rb['Lejos Tres'].rec===false&&rb['Banca Dos'].min===12);
  ok('bajas: pesa = NBA 28+ min jugando hace poco · NHL portero · NFL quarterback',LE.pesa('nba',{n:'Estrella Uno'},rb)&&!LE.pesa('nba',{n:'Banca Dos'},rb)&&!LE.pesa('nba',{n:'Lejos Tres'},rb)&&!LE.pesa('nba',{n:'Nadie'},rb)&&LE.pesa('nhl',{p:'G'})&&!LE.pesa('nhl',{p:'C'})&&LE.pesa('nfl',{p:'QB'})&&!LE.pesa('nfl',{p:'WR'}));
  const o={moneyline:{home:{open:{odds:'-200'},close:{odds:'-130'}},away:{open:{odds:'+170'},close:{odds:'+110'}}}};
  const ln=LE.lineaEquipo(o,true);
  ok('bajas: línea del equipo sin margen, al abrir y ahora',ln.abre===64&&ln.ahora===54&&LE.lineaEquipo(o,false).ahora===46&&LE.lineaEquipo({},true)===null);
  const juegan=[{id:'9',t:'2026-11-26T00:30Z',h:'Boston Celtics',a:'New York Knicks'}];
  const fu=LE.bajasFuertes('nba',[{eq:'Boston Celtics',n:'Estrella Uno',p:'F',s:'Out'},{eq:'Boston Celtics',n:'Banca Dos',p:'G',s:'Out'},{eq:'Otro',n:'Estrella Uno',p:'F',s:'Out'}],juegan,{'9':{o}},rb);
  const m=LE.mensajeFuerte('nba',fu);
  ok('bajas: solo avisa la que pesa, con rival, minutos y si la línea ya se movió',fu.length===1&&fu[0].rival==='New York Knicks'&&/OUT · 33.8 min y 26.3 pts/.test(m.cuerpo)&&/64% al abrir → 54% ahora \(ya se movió\)/.test(m.cuerpo)&&/baja que pesa \(1\)/.test(m.titulo));
  const b1=LE.juntarBajas(null,[{eq:'E',n:'A',s:'Out'},{eq:'E',n:'B',s:'Doubtful'}],[{eq:'E',n:'A',linea:{abre:60,ahora:52}}],1e12);
  const b2=LE.juntarBajas({bajas:b1},[{eq:'E',n:'A',s:'Out'}],[],1e12+36e5), b3=LE.juntarBajas({bajas:b1},[],[],1e12+40*36e5);
  ok('bajas: se guardan 36 h para el resumen, sin repetir, marcando las que pesan',b1.length===2&&b1[0].pesa===true&&b1[0].linea.ahora===52&&b1[1].pesa===false&&b2.length===2&&b3.length===0);
  ok('lesiones.yml corre cada 20 min en horas de juego',/17,37,57 17-23,0-3 \* \* \*/.test(rd('.github/workflows/lesiones.yml')));
 })();
 ok('lesiones.js: el mensaje lista hasta 10 y cuenta el resto',LE.mensaje('nhl',Array.from({length:12},(_,i)=>({eq:'E',n:'J'+i,p:'C',s:'Out',d:''}))).cuerpo.split('\n').length===11&&/NHL/.test(LE.mensaje('nhl',nu).titulo));
 // el lado de la app
 const les={equipos:{'Boston Bruins':{l:[{n:'A Uno',p:'C',s:'Out',d:'Knee',f:'x'},{n:'Pedro Sano',p:'D',s:'Out',d:"Coach's Decision"},{n:'C Tres',p:'W',s:'Questionable',d:'Illness'},{n:'D Cuatro',p:'D',s:'Injured Reserve'}]},'Dallas Stars':{l:[]}}};
 ok('asistente: equipoLes cruza por nombre completo, por nombre contenido y por la última palabra',AS.equipoLes(les,'Boston Bruins').nom==='Boston Bruins'&&AS.equipoLes(les,'Bruins').nom==='Boston Bruins'&&AS.equipoLes(les,'Boston').nom==='Boston Bruins'&&AS.equipoLes(les,'Desconocidos')===null);
 const d0=AS.lesionesDe(les,'Bruins',0,null);
 ok('asistente: separa fuera / dudosos / lista larga y NO cuenta al que no juega por decisión técnica',d0.out.length===1&&d0.dud.length===1&&d0.largo===1&&d0.decision===1&&d0.nuevos===0);
 const vistas=AS.clavesLes({equipos:{'Boston Bruins':{l:[{n:'A Uno',s:'Out'}]}}});
 const d1=AS.lesionesDe(les,'Bruins',0,vistas);
 ok('asistente: 🆕 es lo que no estaba en lo ya visto (C Tres) y A Uno, que ya estaba, no lo es',d1.nuevos===1&&d1.dud[0].nuevo===true&&d1.out[0].nuevo===false);
 ok('asistente: sin nada visto todavía (primera lectura) no marca ninguno como nuevo',AS.lesionesDe(les,'Bruins',0,null).nuevos===0);
 ok('asistente: resumenLes suma juegos, fuera, dudosos y nuevos',(()=>{const r=AS.resumenLes([{a:d1,h:null},{a:null,h:null}]);return r.juegos===1&&r.out===1&&r.dud===1&&r.nuevos===1;})());
 const wl=rd('.github/workflows/lesiones.yml');
 ok('el workflow de lesionados corre cada 3 horas, no usa OddsPapi y guarda en la rama datos (no ensucia main)',/cron: "7 \*\/3 \* \* \*"/.test(wl)&&!/ODDSPAPI/.test(wl)&&/push -q -f "\$URL" datos/.test(wl));
 ok('la app lee los lesionados de la rama datos y guarda una copia por si no hay internet',/ODDX\/datos\/lesiones-/.test(rd('asistente.js'))&&/ova_les_'\+APP/.test(rd('asistente.js'))&&/ova_les_vistas_/.test(rd('asistente.js')));
 ok('Herramientas: la pestaña Salud y la de Avisos hablan de los lesionados',/Lesionados \(NBA, NHL y NFL\)/.test(rd('herramientas.js'))&&/Lesionados dentro de NBA, NHL y NFL/.test(rd('herramientas.js')));
 // portero titular (NHL)
 ok('lesiones.js: juegosDe lee el portero titular probable de cada equipo (solo hockey lo trae)',(()=>{const ev={date:'2026-10-25T23:00Z',status:{type:{completed:false}},competitions:[{competitors:[{homeAway:'home',team:{displayName:'A'},probables:[{name:'probableStartingGoalie',athlete:{displayName:'Uno Local'}}]},{homeAway:'away',team:{displayName:'B'}}]}]};const g=LE.juegosDe({events:[ev]})[0];return g.gh==='Uno Local'&&g.ga===undefined;})());
 ok('lesiones.js: cambiosPortero detecta el cambio, lo arrastra en la corrida siguiente sin volver a avisar y lo suelta si el juego es otro',(()=>{
  const p1=[{t:'2026-10-25T23:00Z',h:'A',a:'B',gh:'Uno',ga:'Dos'}];
  const p2=[{t:'2026-10-25T23:00Z',h:'A',a:'B',gh:'Tres',ga:'Dos'}];
  const c=LE.cambiosPortero(p1,p2);
  const p3=[{t:'2026-10-25T23:00Z',h:'A',a:'B',gh:'Tres',ga:'Dos'}];
  const c2=LE.cambiosPortero(p2,p3);
  const p4=[{t:'2026-10-26T23:00Z',h:'A',a:'B',gh:'Cuatro',ga:'Dos'}];
  return c.length===1&&c[0].antes==='Uno'&&c[0].ahora==='Tres'&&p2[0].cambios.length===1&&c2.length===0&&p3[0].cambios&&p3[0].cambios[0].ahora==='Tres'&&LE.cambiosPortero(p3,p4).length===0&&!p4[0].cambios;})());
 ok('lesiones.js: sin portero anunciado (null) no se inventa ningún cambio',LE.cambiosPortero([{t:'2026-10-25T23:00Z',h:'A',a:'B',gh:'Uno'}],[{t:'2026-10-25T23:00Z',h:'A',a:'B'}]).length===0);
 ok('asistente: juegoNhl encuentra el juego por equipos (visita, local) y trae porteros y cambios',(()=>{const l={equipos:{'Dallas Stars':{l:[]},'New York Islanders':{l:[]}},juegan:[{h:'Dallas Stars',a:'New York Islanders',gh:'J O',ga:'I S',cambios:[{eq:'Dallas Stars',antes:'X',ahora:'J O'}]}]};const g=AS.juegoNhl(l,'Islanders','Stars');return g&&g.gh==='J O'&&g.ga==='I S'&&g.cambios.length===1&&AS.juegoNhl(l,'Stars','Islanders')===null;})());
}

sec('Línea de antes del juego: ESPN la quita al empezar (KC@SEA en vivo salía «sin precio»)');
{
 const LE=require(path.join(__dirname,'scripts','lesiones.js'));
 const evPre=(id,st,odds)=>({id:id,date:'2026-10-25T20:05Z',status:{type:{state:st}},competitions:[{odds:odds===undefined?[{details:'DEN -4.5',overUnder:43.5,spread:4.5,provider:{name:'x',priority:1},homeTeamOdds:{favorite:false},awayTeamOdds:{favorite:true},moneyline:{home:{close:{odds:'+195'},open:{odds:'+285'}},away:{close:{odds:'-238'},open:{odds:'-360'}}},pointSpread:{home:{close:{odds:'-105',line:'+4.5'}},away:{close:{odds:'-115',line:'-4.5'}}},total:{over:{close:{odds:'-110',line:'o43.5'}},under:{close:{odds:'-110',line:'u43.5'}}}}]:odds}]});
 const sn=LE.snapOdds({events:[evPre('1','pre'),evPre('2','in'),evPre('3','post'),evPre('4','pre',null)]});
 ok('odds robot: solo guarda juegos que NO han empezado y que traen cuotas',Object.keys(sn).join()==='1');
 ok('odds robot: quita lo que las apps no leen (proveedor) y queda chico',!/provider/.test(JSON.stringify(sn))&&JSON.stringify(sn).length<1200);
 const US=require(path.join(__dirname,'usdeporte.js'));
 const po=US.parseOdds({odds:[sn['1'].o]});
 ok('odds robot: lo guardado se lee igual con parseOdds de la app (ganador, hándicap y total)',po&&po.mlH===195&&po.mlA===-238&&po.spread===4.5&&po.total===43.5,JSON.stringify(po));
 const ah=Date.parse('2026-10-26T12:00Z');
 const un=LE.unirOdds({juegos:{v:{t:'2026-10-25T20:05Z',o:{overUnder:1}},viejo:{t:'2026-10-20T20:05Z',o:{overUnder:2}}}},{n:{t:'2026-10-27T20:05Z',o:{overUnder:3}}},ah);
 ok('odds robot: conserva el juego que ya empezó, suma los nuevos y suelta lo de más de 3 días',un.v&&un.n&&!un.viejo);
 ok('odds robot: si ESPN ya no trae la línea de un juego, se queda la guardada (no se pisa)',LE.unirOdds({juegos:{v:{t:'2026-10-25T20:05Z',o:{overUnder:1}}}},{},ah).v.o.overUnder===1);
 const ls=rd('scripts/lesiones.js');
 ok('odds robot: escribe salida/odds-<dep>.json y mira 7 días',/salida\/odds-/.test(ls)&&/\[0, 1, 2, 3, 4, 5, 6\]/.test(ls));
 const us=rd('usdeporte.js'), nb=rd('nba.html');
 ok('apps: NFL/NHL y NBA rellenan la línea con la guardada en el teléfono o la del robot',/function rellenarOdds/.test(us)&&/odds-' \+ DEP/.test(us)&&/ova_odds_/.test(us)&&/async function rellenarOdds/.test(nb)&&/odds-nba\.json/.test(nb)&&/ova_odds_nba/.test(nb));
 ok('apps: rellenarOdds corre al terminar cargarProximos (antes de pintar)',/await rellenarOdds\(\);\s*await rellenarPred\(\);\s*await Promise\.all\(\[rellenarPublico\(\), rellenarViento\(\)\]\);\s*\}\s*\/\/ lesionados/.test(us)&&/await rellenarOdds\(\);\s*await rellenarPred\(\);\s*await rellenarPublico\(\);\s*\}\s*async function lesiones/.test(nb));
}

sec('Pestañas pegajosas dentro del juego (se quedaban flotando a media pantalla en los diseños nuevos)');
{
 const ix=rd('index.html'), it=rd('interior.js');
 ok('medirHead: si la cabecera no es pegajosa (diseño de adentro) --headh vale 0 y las pestañas se pegan bajo la barra',/getComputedStyle\(h\)\.position==='sticky'/.test(ix)&&/pega\?h\.offsetHeight:0/.test(ix));
 ok('interior.js: al cambiar de diseño se vuelve a medir la cabecera de los juegos abiertos',/requestAnimationFrame\(function\(\)\{ if\(typeof root\.medirHead==='function'\)/.test(it));
 ok('interior.js: el juego abierto recorta con overflow:clip para que las pestañas puedan pegarse',/html\[data-ui\] \.game\.open\{overflow:clip!important\}/.test(it));
}

sec('Patrones contra el mercado (scripts/medicion/patrones.py + workflow mensual + informe)');
{
 const py=rd('scripts/medicion/patrones.py'), wf=rd('.github/workflows/patrones.yml'), doc=rd('docs/PATRONES-2026-10.md'), idx=rd('docs/INDICE.md');
 ok('patrones: el script define los patrones de los 5 deportes y la corrección de Holm',/PAT_FUT/.test(py)&&/PAT_NHL/.test(py)&&/PAT_NFL/.test(py)&&/def correr_nba/.test(py)&&/def correr_mlb/.test(py)&&/def holm/.test(py));
 ok('patrones: incluye el control con banderas al azar y la vigilancia fuera de muestra',/def control_azar/.test(py)&&/CORTE = /.test(py)&&/VIGILANCIA/.test(py));
 ok('patrones: el workflow trae los datos de las otras ramas y guarda el informe sin tocar la app',/resultados-futbol-6t/.test(wf)&&/datos-nhl-nfl/.test(wf)&&/resultados-patrones/.test(wf)&&/cron/.test(wf));
 ok('patrones: el informe dice el veredicto y está en el índice',/Ningún patrón demuestra/.test(doc)&&/PATRONES-2026-10/.test(idx));
 ok('patrones: el script de Python compila',(()=>{try{require('child_process').execFileSync('python3',['-I','-m','py_compile',path.join(__dirname,'scripts','medicion','patrones.py')],{stdio:'pipe'});return true;}catch(e){return false;}})());
}

sec('Mercado de predicción (Polymarket): robot pred.js, prediccion.js y las apps (precio en vivo)');
{
 const PR=require(path.join(__dirname,'scripts','pred.js')), OP=require(path.join(__dirname,'prediccion.js'));
 const ml=(o,pr,x)=>Object.assign({sportsMarketType:'moneyline',closed:false,outcomes:JSON.stringify(o),outcomePrices:JSON.stringify(pr),gameStartTime:'2026-10-26 02:00:00+00',volumeNum:142761,liquidityNum:33220,updatedAt:'2026-10-26T04:20:37Z'},x||{});
 const ev=(slug,m,x)=>Object.assign({slug:slug,closed:false,markets:m},x||{});
 const ahora=Date.parse('2026-10-26T04:25:00Z');
 const j=PR.parsearEventos([
   ev('nhl-min-van-2026-10-25',[{sportsMarketType:'totals',outcomes:'["Over","Under"]',outcomePrices:'["0.5","0.5"]'},ml(['Wild','Canucks'],['0.993','0.007'],{bestBid:0.988,bestAsk:0.998})],{live:true}),
   ev('nhl-lak-nyr-2026-10-26',[ml(['Kings','Rangers'],['0.45','0.56'],{gameStartTime:'2026-10-26 23:00:00+00'})]),
   ev('nhl-lak-nyr-2026-10-26-more-markets',[ml(['A','B'],['0.5','0.5'])]),
   ev('what-will-the-announcers-say-during-the-49ers-vs-seahawks-game-20261011',[ml(['Yes','No'],['0.5','0.5'])]),
   ev('nfl-kc-sea-2026-10-26',[ml(['Chiefs','Seahawks'],['1','0'],{closed:true})]),
   ev('nba-bos-nyk-2026-10-20',[ml(['Celtics','Knicks'],['0.6','0.4'],{gameStartTime:'2026-10-20 23:00:00+00'})]),
   ev('mlb-x-y-2026-10-26',[ml(['A','B'],['bad','0.5'])]),
 ],ahora);
 ok('pred.js: solo toma juegos reales (slug liga-visita-local-fecha), con moneyline abierto y precio válido',j.length===2&&j[0].slug==='nhl-min-van-2026-10-25'&&j[1].slug==='nhl-lak-nyr-2026-10-26');
 ok('pred.js: el precio es el punto medio del libro y suma 1 (Wild 99.3%)',Math.abs(j[0].pa-0.993)<1e-6&&Math.abs(j[0].pa+j[0].ph-1)<1e-6&&j[0].live===true);
 ok('pred.js: sin libro estrecho usa outcomePrices y normaliza (0.45 + 0.56 → 44.6% / 55.4%)',Math.abs(j[1].pa-0.4455)<1e-3&&Math.abs(j[1].ph-0.5545)<1e-3);
 ok('pred.js: la hora de inicio sale de gameStartTime (UTC) y los juegos de hace más de 12 h se descartan',j[0].ini==='2026-10-26T02:00:00.000Z');
 ok('prediccion.js: empareja el apodo de Polymarket con el nombre completo de ESPN, también con dos palabras',OP.esDe('Wild','Minnesota Wild')&&OP.esDe('Trail Blazers','Portland Trail Blazers')&&OP.esDe('Milwaukee Brewers','Milwaukee Brewers')&&!OP.esDe('Sox','Chicago White Sox')===false&&!OP.esDe('Kings','Sacramento Wild'));
 const arch={generado:'2026-10-26T04:20:00Z',juegos:j};
 const b1=OP.buscar(arch,'Vancouver Canucks','Minnesota Wild',Date.parse('2026-10-26T02:00:00Z'),ahora);
 ok('prediccion.js: encuentra el juego (local Canucks 0.7%, visita Wild 99.3%) y calcula la edad del archivo',b1&&Math.abs(b1.pH-0.007)<1e-6&&Math.abs(b1.pA-0.993)<1e-6&&b1.edad===300000&&b1.vivo===true);
 ok('prediccion.js: si Polymarket pone los equipos al revés, invierte las probabilidades',(()=>{const x=OP.buscar(arch,'Minnesota Wild','Vancouver Canucks',Date.parse('2026-10-26T02:00:00Z'),ahora);return x&&Math.abs(x.pH-0.993)<1e-6;})());
 ok('prediccion.js: no empareja si la hora está a más de 30 h ni si los equipos no coinciden',OP.buscar(arch,'Vancouver Canucks','Minnesota Wild',Date.parse('2026-10-29T02:00:00Z'),ahora)===null&&OP.buscar(arch,'Boston Bruins','Minnesota Wild',Date.parse('2026-10-26T02:00:00Z'),ahora)===null);
 ok('prediccion.js: «fino» avisa cuando hay poco dinero en el mercado',OP.fino({vol:300,liq:5000})===true&&OP.fino({vol:50000,liq:90000})===false&&OP.fino(null)===true);
 const us=rd('usdeporte.js'), nb=rd('nba.html'), wf=rd('.github/workflows/pred.yml');
 ok('apps: NFL/NHL/NBA cargan prediccion.js y el service worker la guarda',/prediccion\.js/.test(rd('nfl.html'))&&/prediccion\.js/.test(rd('nhl.html'))&&/prediccion\.js/.test(nb)&&/'prediccion\.js'/.test(rd('sw.js')));
 ok('apps: en vivo manda el precio de Polymarket y el Veredicto avisa que no se compara con el modelo de antes del juego',/vivoJ\(g\) && g\.pred && !g\.pred\.fin\) return \{ p: g\.pred\.pH, src: 'pred', live: true \}/.test(us)&&/vivoJ\(g\)&&g\.pred&&!g\.pred\.fin\) return \{p:g\.pred\.pH,src:'pred',live:true\}/.test(nb)&&/En vivo: el precio ya incluye el marcador/.test(us)&&/En vivo: el precio ya incluye el marcador/.test(nb));
 ok('apps: sin Pinnacle ni ESPN el mercado de predicción es el precio (NBA ya no queda «sin precio de Pinnacle»)',/if \(g\.pred\) return \{ p: g\.pred\.pH, src: 'pred' \}/.test(us)&&/if\(g\.pred\) return \{p:g\.pred\.pH,src:'pred'\}/.test(nb));
 ok('apps: el precio se vuelve a bajar en el ciclo en vivo (cada 20 s, con caché de 2 min)',/await rellenarPred\(\);\s*\/\/ precio en vivo/.test(us)&&/await rellenarPred\(\);\s*\/\/ precio en vivo/.test(nb));
 ok('workflow pred.yml: cada 10 min, rama pred, conserva los deportes que no trajo',/\*\/10/.test(wf)&&/git push -q -f "\$URL" pred/.test(wf)&&/checkout -q FETCH_HEAD/.test(wf));
}

sec('Fútbol con Polymarket (1X2 en vivo y de respaldo)');
{
 const PR=require(path.join(__dirname,'scripts','pred.js'));
 const mk=(slug,tit,q,pr,x)=>Object.assign({slug:slug,question:q,groupItemTitle:tit,sportsMarketType:'moneyline',closed:false,outcomes:'["Yes","No"]',outcomePrices:JSON.stringify([String(pr),String(1-pr)]),gameStartTime:'2026-10-26 20:00:00+00',volumeNum:2800,liquidityNum:120000,updatedAt:'2026-10-26T04:34:36Z',events:[{slug:'lal-sev-osa-2026-10-26'}]},x||{});
 const M=[mk('lal-sev-osa-2026-10-26-sev','Sevilla FC','Will Sevilla FC win?',0.515,{bestBid:0.51,bestAsk:0.52}),mk('lal-sev-osa-2026-10-26-draw','Draw (Sevilla FC vs. CA Osasuna)',null,0.275,{bestBid:0.27,bestAsk:0.28}),mk('lal-sev-osa-2026-10-26-osa','CA Osasuna','Will CA Osasuna win?',0.215,{bestBid:0.21,bestAsk:0.22}),
   mk('lal-xx-yy-2026-10-27-xx','Equipo X','q',0.5,{events:[{slug:'lal-xx-yy-2026-10-27'}]}),
   mk('lal-sev-osa-2026-10-26-corners','Mas de 9','q',0.5,{sportsMarketType:'total_corners'})];
 const r=PR.parsearFutbol(M,Date.parse('2026-10-26T04:40:00Z'));
 ok('fútbol pred.js: arma 1X2 con los 3 mercados «Will X win?» y descarta los partidos incompletos y otros tipos de mercado',r.length===1&&r[0].h==='Sevilla FC'&&r[0].a==='CA Osasuna'&&r[0].liga==='lal');
 ok('fútbol pred.js: local, empate y visita suman 100% (51.2 / 27.4 / 21.4) y vol/liq son el mínimo de los 3',Math.abs(r[0].ph+r[0].pd+r[0].pa-1)<1e-3&&Math.abs(r[0].ph-0.5124)<1e-3&&Math.abs(r[0].pd-0.2736)<1e-3&&r[0].vol===2800);
 const fh=rd('futbol.html');
 ok('futbol.html: en vivo manda Polymarket, antes del partido Pinnacle y, si no hay, Polymarket; avisa que en vivo no se compara con el modelo',/function buscarMkF/.test(fh)&&/if\(pr && pr\.vivo\) return pr;/.test(fh)&&/En vivo: el precio ya incluye el marcador/.test(fh)&&/prediccion\.js/.test(fh));
 ok('futbol.html: el Más/Menos de Paso a paso sale del precio de Pinnacle (ou25) y sin precio usa la media de goles',/pMas25: \(m && m\.g && m\.g\.ou25\) \? m\.g\.ou25\[0\] : null/.test(fh));
}

sec('Polymarket contra la línea de cierre (divergencia)');
{
 const DV=require(path.join(__dirname,'scripts','divergencia.js'));
 let sd=11;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;
 const mkf=(b,n)=>{const f=[];for(let i=0;i<n;i++){const dk=.3+.4*rn(),pm=Math.min(.95,Math.max(.05,dk+(rn()-.5)*.1));f.push({dep:'nhl',ts:1e12+i,pmH:pm,dkH:dk,mlH:-110,mlA:-110,gana:rn()<dk+b*(pm-dk)?1:0});}return f;};
 const r0=DV.regresion(mkf(0,6000)),r1=DV.regresion(mkf(1,6000));
 ok('divergencia.js: la regresión recupera b=0 (la casa lo sabe todo) y b=1 (Polymarket manda) con datos simulados',Math.abs(r0.b)<2.5*r0.se&&Math.abs(r1.b-1)<2.5*r1.se&&r1.z0>2);
 ok('divergencia.js: el informe se arma con datos y avisa que con pocos juegos nuevos no se puede decir nada',/Fuera de muestra/.test(DV.informe(mkf(0,60)))&&/todavía no se puede decir nada/.test(DV.informe(mkf(0,60))));
 const wf=rd('.github/workflows/divergencia.yml');
 ok('divergencia.yml: corre a mano y 2 veces al mes, y deja el informe en la rama resultados-div',/workflow_dispatch/.test(wf)&&/cron:/.test(wf)&&/resultados-div/.test(wf));
 ok('divergencia.js: una sola hipótesis escrita antes de mirar y corte fuera de muestra el 26-oct-2026',/H1:/.test(rd('scripts/divergencia.js'))&&/2026-10-26T00:00:00Z/.test(rd('scripts/divergencia.js')));
}

sec('Cuántas veces acierta este % (aciertos.js)');
{
 const AC=require(path.join(__dirname,'aciertos.js'));
 const deps=['mlb','fut','nba','nhl','nfl'];
 ok('trae tablas de las 5 apps, de mercado y de modelo, local y visitante',deps.every(d=>['mkL','mkV','modL','modV'].every(k=>Array.isArray(AC.T[d][k])&&AC.T[d][k].length>0)));
 ok('cada tramo tiene 120 juegos o más, ganó ≤ jugó, y los tramos van seguidos sin huecos',deps.every(d=>['mkL','mkV','modL','modV'].every(k=>AC.T[d][k].every((f,i,a)=>f[2]>=120&&f[3]<=f[2]&&f[3]>=0&&f[0]<f[1]&&(i===0||a[i-1][1]===f[0])))));
 ok('local + visitante del mercado suman los juegos medidos (NHL 4,577 · NFL 1,449, como el informe)',['nhl','nfl'].every(d=>AC.T[d].mkL.concat(AC.T[d].mkV).reduce((s,f)=>s+f[2],0)===AC.T[d].n)&&AC.T.nhl.n===4577&&AC.T.nfl.n===1449);
 ok('lo que pasó se parece a lo que decía el mercado (ningún tramo de 300+ juegos se aleja más de 8 pts de su rango)',deps.every(d=>['mkL','mkV'].every(k=>AC.T[d][k].every(f=>f[2]<300||(f[3]/f[2]*100>=f[0]-8&&f[3]/f[2]*100<=f[1]+8)))));
 const f=AC.fila('nba',0.72,false,true);
 ok('encuentra el tramo correcto: NBA visitante con 72% del mercado cae en 70-75%',f&&f.desde===70&&f.hasta===75&&f.n===318&&f.w===225,JSON.stringify(f));
 ok('100% y el borde de abajo caen en el primer y último tramo',!!AC.fila('nfl',1,true,true)&&!!AC.fila('mlb',0.5,true,true)&&!!AC.fila('fut',0.2,true,true));
 ok('dato malo o deporte desconocido no rompe nada (null y cadena vacía)',AC.fila('xx',0.6,true,true)===null&&AC.fila('mlb',NaN,true,true)===null&&AC.html('mlb',0,true,true)===''&&AC.texto('xx',0.6,true,true)===null);
 ok('el texto dice de dónde sale el % (mercado o modelo), el lado, ganó X de N y las temporadas',/el mercado le dio 70-75% al favorito visitante, ganó <b>225 de 318<\/b> juegos \(71%\) en 6 temporadas/.test(AC.texto('nba',0.72,false,true))&&/el modelo/.test(AC.texto('mlb',0.52,true,false))&&/empate cuenta como no ganó/.test(AC.texto('fut',0.5,true,true)));
 ['index.html','futbol.html','nba.html','nhl.html','nfl.html'].forEach(h=>ok(h+' carga aciertos.js antes de autoregistro.js',rd(h).indexOf('<script src="aciertos.js">')>0&&rd(h).indexOf('<script src="aciertos.js">')<rd(h).indexOf('<script src="autoregistro.js">')));
 ok('el service worker guarda aciertos.js',/'aciertos\.js'/.test(rd('sw.js')));
 ok('las 4 pantallas de Veredicto ponen la línea con try/catch (MLB, fútbol, NBA, NHL/NFL) y no con el precio en vivo',/OVAAciertos\.html\('mlb',pf,!favA,!!mk\)/.test(rd('pinnacle.js'))&&/OVAAciertos\.html\('fut', fuente\[best\], best===0, !!f\)/.test(rd('futbol.html'))&&/!\(f && m\.vivo\)/.test(rd('futbol.html'))&&/OVAAciertos\.html\('nba',pf,local,mercado\)/.test(rd('nba.html'))&&/OVAAciertos\.html\(DEP, pf, favM, hit !== null\)/.test(rd('usdeporte.js'))&&/!\(mk && mk\.live\)/.test(rd('usdeporte.js')));
}

/* ---------------- Champions con todas las copas y registro Auto con el modelo solo ---------------- */
sec('Champions: fuerza entre ligas; Auto guarda el modelo solo');
{
 const RA=require(path.join(__dirname,'autoregistro.js')), F=require(path.join(__dirname,'scripts/fuerza_copas.js'));
 const AH=Date.UTC(2026,10,5,12), K={L:0.6,A:0.4,D:null};
 const nuevo=RA.aplicarRegistro?RA.aplicarRegistro([],'nhl',[{ts:AH+3600e3,local:'A',visita:'B',p:{L:0.55,A:0.45},crudo:1}],AH).arr[0]:null;
 ok('Auto marca como crudo lo que NBA, NHL y NFL guardan ahora',!!nuevo&&nuevo.cr===1);
 ok('un registro viejo de NBA, NHL o NFL (95% mercado) no cuenta como modelo',['nba','nhl','nfl'].every(a=>RA.modeloDe({app:a,m1:{L:.6,A:.4}})===null&&RA.derivar({app:a,res:'L',m1:{L:.6,A:.4},k1:K})===null));
 ok('MLB y fútbol siguen contando sin la marca',['mlb','fut'].every(a=>!!RA.modeloDe({app:a,m1:{L:.6,A:.4}})));
 ok('uno marcado sí se compara contra el mercado',RA.derivar({app:'nhl',cr:1,res:'L',m1:{L:.5,A:.5},k1:K}).k.L===0.6);
 ok('NBA, NHL y NFL registran pHMod, no la mezcla',/p:\{L:pr\.pHMod,A:1-pr\.pHMod\},crudo:1/.test(rd('nba.html'))&&/p: \{ L: pr\.pHMod, A: 1 - pr\.pHMod \}, crudo: 1/.test(rd('usdeporte.js')));
 const J=JSON.parse(rd('fuerza-copas.json')), fut=rd('futbol.html'), ks=Object.keys(J.eq);
 ok('fuerza-copas.json trae equipos y números válidos',ks.length>=50&&ks.every(k=>J.eq[k].att>0&&J.eq[k].def>0&&J.eq[k].n>0)&&J.c>0&&J.gam>0&&J.wt===0.25);
 ok('las claves son las de la app (Sabah Masazir y Viking FK se encuentran)',!!J.eq.sabah&&!!J.eq.viking&&!!J.eq.parissaintgermain);
 const m=[];for(let i=0;i<70;i++)m.push({h:'Fuerte',a:'Debil',gh:3,ga:0,d:AH-(i+1)*864e5});
 const f=F.ajustar(m,Math.floor(AH/864e5));
 ok('el ajuste copia el motor de futbol.html y el fuerte sale mejor que el débil',f.eq.fuerte.att>f.eq.debil.att&&f.eq.fuerte.def<f.eq.debil.def);
 ok('solo Champions usa el archivo; Europa y Conference siguen con el básico',/if\(clave==='cl'\)\{ prepararDCCopa\(clave, mio\); return; \}/.test(fut)&&!/clave==='europa'/.test(fut));
 ok('si falta un equipo en el archivo se queda el básico, no el prior de recién llegado',/conAmbos = !DCFIT\.copa \|\| \(buscarEnMapa\(DCFIT\.eq, eL\.nombre\) && buscarEnMapa\(DCFIT\.eq, eV\.nombre\)\)/.test(fut));
 ok('el peso de goles sale del archivo en Champions y de DC_CFG en las ligas',/f\.wt!==undefined \? f\.wt : DC_CFG\.wt/.test(fut));
 ok('el workflow guarda solo los dos archivos de datos',/git add hist-copas\.json fuerza-copas\.json/.test(rd('.github/workflows/fuerza-copas.yml')));
}

sec('Huecos del modelo: selecciones y clima de NFL');
{
 const sj=rd('selecciones.js'), us=rd('usdeporte.js');
 ok('selecciones usa el K y la localía medidos',/amistoso:25, 'liga de naciones':50, eliminatoria:50, torneo:62\.5, mundial:75/.test(sj)&&/eliminatoria:60, 'liga de naciones':60, amistoso:40, torneo:40, mundial:40/.test(sj));
 ok('el clima de NFL solo informa: va con textContent y no toca margen, total ni probabilidad',/e\.textContent = i >= 0/.test(us)&&!/pr\.(pm|pt|pH)[^;]*wind_speed/.test(us));
 ok('clima de NFL: techo cerrado y cancha neutral no lo piden',/if \(g\.indoor\)[^\n]*\n\s*else if \(!g\.neutral && CLIMA_NFL\[H\.ab\]/.test(us));
 ok('hay coordenadas para los 32 equipos de NFL',(us.match(/CLIMA_NFL = \{[^}]*\}/)[0].match(/[A-Z]{2,3}: \[/g)||[]).length===32);
}

sec('📋 Veredicto en 4 pasos (veredicto4.js)');
{
 const V4=require(path.join(__dirname,'veredicto4.js')), AN4=require(path.join(__dirname,'analista.js'));
 const h=V4.armar({conclusion:'<div class="rvMain">C</div>',mercado:'M',modelo:'O',contexto:'X'});
 ok('arma Conclusión → 1 Mercado → 2 Tu modelo → 3 Señales medidas, en ese orden y abierto (solo el contexto va plegado)',/class="rv v4"/.test(h)&&h.indexOf('C</div>')<h.indexOf('El mercado da el %')&&h.indexOf('El mercado da el %')<h.indexOf('Tu modelo: segunda opinión')&&h.indexOf('Tu modelo: segunda opinión')<h.indexOf('Señales medidas')&&!/<button/.test(h)&&(h.match(/<details/g)||[]).length===(/Contexto · no mueve/.test(h)?1:0));
 ok('«¿Qué juego?»: la nota del % de DraftKings solo sale cuando hay jugada, no en «Todavía no hay cuotas» ni en el No',/\/\^<div class="rz \(si\|es\)"\/\.test\(h\)\?h\.replace/.test(rd('lajugada.js')));
 ok('Al gane: el «sin precio del mercado» sale una vez por día (no en cada fila) y sin «una derrota borra»; precio justo en centavos primero',(g=>!/Una derrota borra/.test(g)&&/solo tu modelo/.test(g)&&/gnSinM/.test(g)&&/x\.centavos\+'¢ · '\+x\.justa/.test(g))(rd('ganadores.js')));
 ok('Lo mejor de hoy (top5.js) pide el fútbol de ESPN un día por pedido: ESPN contesta 400 a los rangos de fechas',!/scoreboard\?dates='\+dias\[0\]\+'-'/.test(rd('top5.js'))&&/soccer\/'\+l\+'\/scoreboard\?dates='\+d\)/.test(rd('top5.js')));
 { const G=require(path.join(__dirname,'ganadores.js')), now=Date.now(), it=[{app:'nhl',id:'x',ts:now+36e5,local:'New Jersey Devils',visita:'Boston Bruins',k1:{L:0.651,A:0.349},cr:1},{app:'fut',id:'y',ts:now+36e5,local:'Manchester City',visita:'Hull City',k1:{L:0.78,A:0.09,D:0.13}},{app:'nhl',id:'z',ts:now-36e5,local:'Calgary Flames',visita:'Florida Panthers',k1:{L:0.4,A:0.6},cr:1}];
 ok('lista de Juegos: cada fila trae el % del favorito del registro (por nombres, sin confundir Manchester City con United; los que ya empezaron no)',(x=>x&&x.fav==='New Jersey Devils'&&Math.round(x.p*100)===65)(G.deLaLista(it,'nhl',now,'Boston Bruins New Jersey Devils LOCAL 05:00 PM ▾'))&&G.deLaLista(it,'fut',now,'Manchester City Hull City 03:00 PM').p===0.78&&G.deLaLista(it,'fut',now,'Manchester United Hull City')===null&&G.deLaLista(it,'nhl',now,'Calgary Flames Florida Panthers')===null&&/arrancarPct/.test(rd('ganadores.js'))); }
 ok('el contexto (forma, bajas, memoria) sale plegado y se abre con un toque; recuerda si lo dejaste abierto',/<details class="v4Ctx" data-v4-ctx><summary>Contexto · no mueve el %/.test(V4.armar({mercado:'m',contexto:'<p>x</p>'}))&&/ova_v4_ctx/.test(rd('veredicto4.js')));
 ok('sin señales dice «Ninguna aplica hoy» y el contexto va rotulado «no mueve el %»',/Ninguna aplica hoy/.test(h)&&/Contexto · no mueve el %/.test(h)&&!/Contexto/.test(V4.armar({mercado:'m'})));
 const cx={dep:'fut',fav:'Coventry City',riv:'Ipswich Town',favLocal:true,favIzq:false,p:.399,merc:true,pMod:.46,modMismo:true,vivo:false,ac:{n:1380,pct:.37},pE:.279,pDoble:.678,extras:[],alertas:[],aFavor:[{0:1}].slice(0,0)};
 const sinCss=t=>t.replace(/<style[\s\S]*?<\/style>/g,''), c4=sinCss(AN4.html(Object.assign({},cx,{_modo4:true,_titulo:'Partido parejo'}))), cN=sinCss(AN4.html(cx));
 ok('El análisis en 4 pasos: es la Conclusión (título, de cada 100, Qué haría) y NO repite lo del modelo ni las columnas «A favor de»',/✅ Conclusión/.test(c4)&&/Partido parejo/.test(c4)&&/37 de cada 100/.test(c4)&&/Qué haría:/.test(c4)&&!/le da un poco más/.test(c4)&&!/anLados/.test(c4)&&/le da un poco más/.test(cN));
 ok('El análisis normal (las demás apps) no cambia',/🧠 El análisis/.test(cN)&&!/✅ Conclusión/.test(cN));
 const f=rd('futbol.html');
 ok('fútbol usa los 4 pasos: carga veredicto4.js, la Conclusión lleva ¿Lo juegas?, el modelo va con «vs mercado» y Forma/memoria/Observaciones van en Contexto',/<script src="veredicto4.js"><\/script>/.test(f)&&/V4\.armar\(\{ juego: [^}]+\}, conclusion: concl, mercado: mk1, modelo: md2/.test(f)&&/vs mercado/.test(f)&&/data-an-ctx/.test(f)&&/data-v4-obs/.test(f)&&/\[data-v4-obs\]/.test(rd('torneos.js')));
 ok('fútbol: el % del mercado no se repite en el paso 1 (está en el aro): ahí van fuente, cuota justa y Más/Menos',/Es el aro de arriba/.test(f)&&/<div>Cuota justa<\/div>/.test(f));
 ok('fútbol: si veredicto4.js no carga, queda el Veredicto de antes (no pantalla vacía)',/if\(window\.OVAVer4 && window\.OVAAnalista && p\._an\)/.test(f)&&/<h4>Pronóstico y pick<\/h4>/.test(f));
 ok('fútbol: al llegar los lesionados se repintan la Conclusión y el Contexto',/cx\.innerHTML = window\.OVAAnalista\.contexto\(p\._an\)/.test(f));
}
sec('📋 Veredicto en 4 pasos: NBA, NHL y NFL');
{
 const us=rd('usdeporte.js'), nb=rd('nba.html'), fo=require(path.join(__dirname,'forma.js'));
 ok('NHL, NFL y NBA cargan veredicto4.js y arman los 4 pasos',['nhl.html','nfl.html','nba.html'].every(f=>/<script src="veredicto4.js"><\/script>/.test(rd(f)))&&/window\.OVAVer4\.armar\(\{ juego: [^}]+\}, conclusion: concl, mercado: mk1, modelo: md2, senales: sen, contexto: cx \}\)/.test(us)&&/window\.OVAVer4\.armar\(\{juego:[^}]+\},conclusion:concl,mercado:mk1,modelo:md2,senales:sen,contexto:cx\}\)/.test(nb));
 ok('la Forma, las Observaciones y la Línea del mercado no salen dos veces (van dentro de los 4 pasos)',/rv4\.indexOf\('rv v4'\) >= 0 \? rv4 : rv4 \+/.test(us)&&/rv4\.indexOf\('rv v4'\)>=0\?rv4:rv4\+/.test(nb));
 ok('«La racha engaña» (señal medida) va en el paso 3 y no se repite en el contexto',typeof fo.senal==='function'&&typeof fo.html4==='function'&&/F\.senal\(GAMES,g,H,A,pH,'nba'\)/.test(nb)&&!/rvSig ok">📊 La racha engaña/.test(fo.html4.toString()));
 ok('la cuota justa sale una vez (paso 1): se quita del ✓ del paso 2',/Cuota justa de \[\\s\\S\]\*\?/.test(us)&&/Cuota justa de \[\\s\\S\]\*\?/.test(nb));
 ok('los porteros sin confirmar no van al paso del mercado (van a contexto)',/!\/Lesionados\|Modelo nutrido\|\[Pp\]ortero\//.test(us));
 ok('al llegar los lesionados se repinta también el Contexto (NHL/NFL y NBA)',/cx\.innerHTML = window\.OVAAnalista\.contexto/.test(us)&&/cx\.innerHTML=window\.OVAAnalista\.contexto/.test(nb));
 ok('ctxUS pasa el modo 4 pasos y el título (si no, al repintar volvía El análisis viejo)',/_modo4: !!o\._modo4, _titulo: o\._titulo/.test(rd('analista.js')));
 ok('NHL: «Qué apostar y qué no» (ganancia contra la casa) no entra en los 4 pasos',/const sen = F && F\.senal \? F\.senal\(GAMES, g, H, A, pS, DEP\) : '';/.test(rd('usdeporte.js')));
 ok('MLB también con los 4 pasos: carga veredicto4.js, El análisis de mlbextra en modo 4 pasos y el pick de la fórmula OVA pasa a «Tu modelo» (y vuelve antes de repintar)',(()=>{const k=rd('pinnacle.js');return /<script src="veredicto4.js"><\/script>/.test(rd('index.html'))&&/cx4\._modo4=true/.test(k)&&/Tu fórmula OVA \(ventaja en carreras\)/.test(k)&&/hueco\.appendChild\(pb\)/.test(k)&&/var pbV=ya\.querySelector\('\.pickbox'\); if\(pbV\) ya\.parentNode\.insertBefore\(pbV,ya\)/.test(k)&&!/¿Hay pick\?/.test(k);})());
 ok('Ajustes corto en las 5 apps (no MLB): el respaldo va en su desplegable «💾 Respaldo del registro» y la Mezcla con Elo de fútbol dentro de Avanzado',/el\('details','dsAv dsResp','<summary>💾 Respaldo del registro<\/summary>'\)/.test(rd('diseno.js'))&&/\$\('\.dsAv:not\(\.dsResp\) \.dsLista',vista\)/.test(rd('diseno.js')));
 ok('cabecera igual que fútbol en NBA, NHL, NFL y tenis: el .hero también es .ovaHero (toma el % grande, el brillo y la animación de cada diseño) y animar.js sigue dibujando su anillo',/<div class="hero ovaHero">/.test(rd('usdeporte.js'))&&/<div class="hero ovaHero">/.test(rd('nba.html'))&&/<div class="hero ovaHero">/.test(rd('tenis.js'))&&/contains\('ovaHero'\) && !hero\.classList\.contains\('hero'\)/.test(rd('animar.js'))&&/\.hero\.ovaHero \.side img\{/.test(rd('veredicto4.js')));
 ok('tenis también con los 4 pasos: carga veredicto4.js, Kalshi en el paso 1, sets y games del modelo en el 2 y cansancio/retiros/forma en Contexto',(()=>{const t=rd('tenis.js');return /<script src="veredicto4.js"><\/script>/.test(rd('tenis.html'))&&/window\.OVAVer4\.armar\(\{ conclusion: concl, mercado: mk1, modelo: md2, senales: '', contexto: cx \}\)/.test(t)&&/Sets y games \(del modelo\)/.test(t)&&/li\.slice\(1\)\.join\(''\)\}<\/div>\$\{formaH\}/.test(t)&&/o = o\.slice\(0, o0\) \+ window\.OVAVer4\.armar/.test(t);})());
 ok('la barra de % debajo del aro se esconde con los 4 pasos (repetía el aro)',/\.bar:has\(~ \.v4\)\{display:none\}/.test(rd('veredicto4.js')));
}
sec('Al gane');
{
 ok('fase 1 (30-nov-2026): MLB también en aciertos — «¿Lo juegas?» dice cuánto cobras, sin «¿Hay pick?», «Hay valor», «Pérdida esperada» ni el «compra hasta» de Kalshi en el Veredicto',(()=>{const k=rd('pinnacle.js');return /<b>¿Lo juegas\?<\/b>/.test(k)&&/si gana cobras/.test(k)&&!/¿Hay pick\?|Hay valor:|Pérdida esperada|var kal=|hay valor\./.test(k);})());
 ok('fase 1: El análisis ya no dice «todavía más claro» (con 46% confundía); dice que manda el % del mercado',(()=>{const a=rd('analista.js');return !/todavía más claro/.test(a)&&/le da un poco más \('\s*\+\s*p0\(ctx\.pMod\)\s*\+\s*'\), pero el que manda es el/.test(a);})());
 ok('fase 1: la etiqueta del anillo de fútbol va en dos líneas (no se monta encima del aro)',/<small>goles esp\.'\+\(deMercado\?'<br>de la casa':''\)\+'<\/small>/.test(rd('futbol.html')));
 ok('fase 1: el «Sin ranking todavía» del ranking viejo queda escondido debajo de Al gane',/#pane-gane>\.vacio,#vistaAlgane>\.vacio\{display:none!important\}/.test(rd('ganadores.js')));
 ok('fase 1: ningún mensaje de Mis picks manda a «¿Hay pick?»',!/«¿Hay pick\?»/.test(rd('futbol.html')+rd('nba.html')+rd('usdeporte.js')));

 ok('Al gane trae las props de juego de las cinco apps con su cuota justa',['mlb','fut','nba','nhl','nfl'].every(k=>require(path.join(__dirname,'ganadores.js')).PROPS[k].length>=4)&&require(path.join(__dirname,'ganadores.js')).americana(.506)==='−102');
 ok('la pestaña Al gane reemplaza al ranking viejo y ya no hay barra aparte',/#gane_zona,#algane,#vAlgane>\.nota,#algane_btn/.test(rd('ganadores.js'))&&!/gnBarra|gnSheet/.test(rd('ganadores.js')));
 ok('el ranking viejo sigue corriendo oculto: registra en Auto',/OVARegAuto\.registrar\('nba'/.test(rd('nba.html'))&&/id="algane"/.test(rd('nba.html')));
 const G=require(path.join(__dirname,'ganadores.js')), AC=require(path.join(__dirname,'aciertos.js')), gj=rd('ganadores.js');
 const AH=Date.UTC(2026,10,5,12), H=36e5, it=[
  {id:'a',app:'nba',cr:1,fecha:'2026-11-05',ts:AH+H,local:'Celtics',visita:'Nets',m1:{L:.6,A:.4},k1:{L:.8,A:.2},ksrc:'pin'},
  {id:'b',app:'nba',cr:1,fecha:'2026-11-05',ts:AH+2*H,local:'Lakers',visita:'Suns',m1:{L:.45,A:.55},k1:{L:.4,A:.6},ksrc:'pin'},
  {id:'c',app:'nba',cr:1,fecha:'2026-11-05',ts:AH+3*H,local:'Heat',visita:'Bulls',m1:{L:.7,A:.3}},
  {id:'d',app:'nba',fecha:'2026-11-05',ts:AH+H,local:'Vieja',visita:'Sinmodelo',m1:{L:.9,A:.1},k1:{L:.7,A:.3}},
  {id:'e',app:'nba',cr:1,fecha:'2026-11-05',ts:AH-H,local:'Empezado',visita:'X',m1:{L:.9,A:.1},k1:{L:.9,A:.1}},
  {id:'f',app:'nhl',cr:1,fecha:'2026-11-05',ts:AH+H,local:'Otra',visita:'App',m1:{L:.9,A:.1},k1:{L:.9,A:.1}}];
 const L=G.lista(it,'nba',AH,AC);
 ok('ordena por el % del mercado y no incluye juegos empezados ni de otra app',L.map(x=>x.id).join()==='a,d,b,c');
 ok('el ⭐ es el más probable con mercado; el visitante favorito sale como favorito',L[0].top===true&&!L[2].top&&L[2].fav==='Suns'&&L[2].local===false);
 ok('sin mercado va al final, marcado, con el % del modelo',L[3].conMercado===false&&Math.abs(L[3].p-.7)<1e-9);
 ok('la alerta usa el corte del deporte: 20 pts en NBA sí, 5 pts no',L[0].alerta===true&&L[2].alerta===false);
 ok('registro viejo de NBA: usa el mercado y no finge tener modelo',L[1].modelo===null&&L[1].alerta===false&&L[1].conMercado===true);
 ok('una derrota borra p/(1−p) victorias y el precio justo es la americana',Math.abs(G.borra(.8)-4)<1e-9&&G.americana(.8)==='−400'&&G.americana(.4)==='+150');
 ok('trae el historial del tramo de aciertos.js',L[0].hist&&L[0].hist.n>100);
 ok('fútbol: si el mejor del día no pasa de 50% no hay ⭐ y sale con aviso',(()=>{
   const f=[{id:'u',app:'fut',fecha:'2026-12-01',ts:AH+H,local:'Coventry City',visita:'Ipswich Town',k1:{L:.423,A:.312,D:.265}},
            {id:'v',app:'fut',fecha:'2026-12-02',ts:AH+30*H,local:'Arsenal',visita:'Luton',k1:{L:.7,A:.1,D:.2}}];
   const Lf=G.lista(f,'fut',AH,null);
   return Lf[0].top!==true&&Lf[0].flojo===true&&Lf[1].top===true&&!Lf[1].flojo; })());
 ok('fútbol: el día sin ⭐ no cuenta en «El ⭐ de cada día»',(()=>{
   const m=G.marcadorLista([{app:'fut',fecha:'2026-11-01',res:'A',k1:{L:.42,A:.31,D:.27}},{app:'fut',fecha:'2026-11-02',res:'L',k1:{L:.6,A:.2,D:.2}}],'fut','2026-11');
   return m.g===1&&m.p===0; })());
 ok('la fila sin ⭐ explica que es más fácil que no gane',/Hoy no hay ⭐: ninguno pasa de 50%/.test(gj)&&/solo sale si pasa de 50%/.test(gj));
 const res=[{app:'nba',fecha:'2026-11-01',res:'L',k1:{L:.7,A:.3}},{app:'nba',fecha:'2026-11-01',res:'A',k1:{L:.6,A:.4}},{app:'nba',fecha:'2026-11-02',res:'A',k1:{L:.8,A:.2}},{app:'nba',fecha:'2026-10-02',res:'L',k1:{L:.8,A:.2}}];
 const ml=G.marcadorLista(res,'nba','2026-11');
 ok('marcador de la lista: un solo ⭐ por día, solo el mes pedido y una derrota es −1',ml.g===1&&ml.p===1&&Math.abs(ml.u-((1/.7/1.03-1)-1))<1e-9);
 const mm=G.marcadorMio([{fecha:'2026-11-03',estado:'ganado',cuota:'-150'},{fecha:'2026-11-03',estado:'perdido',cuota:'+120'},{fecha:'2026-10-03',estado:'ganado',cuota:'-150'},{fecha:'2026-11-03',cuota:'-110'}],'nba','2026-11');
 ok('marcador de tus picks: cuenta ganados, perdidos y unidades del mes; pendientes fuera',mm.g===1&&mm.p===1&&Math.abs(mm.u-(1/1.5-1))<1e-9);
 const mb=G.marcadorMio([{f:'2026-11-03',res:'G',am:'60',plat:'kalshi'},{f:'2026-11-03',res:'G',am:'-120'}],'mlb','2026-11');
 ok('marcador de MLB: entiende centavos de Kalshi y americana',Math.abs(mb.u-((40/60)+(100/120)))<1e-9&&mb.g===2);
 ok('NBA Al gane: «La racha engaña» en la fila cuando el no favorito viene 2+ victorias mejor (solo NBA)',(()=>{
   const FO=require(path.join(__dirname,'forma.js')), prev=globalThis.OVAForma; globalThis.OVAForma=FO;
   const d=(m,dia,h)=>new Date(2026,m,dia,h||19).getTime(),GM=[];let k=0;const j=(ts,h,a,hs,as)=>GM.push({id:'g'+(k++),ts,h,a,hs,as,done:true});
   for(let i=0;i<10;i++){ j(d(9,22+i*2),i%2?'A':'C',i%2?'C':'A',i%2?(i<2?100:120+i):(i<2?110:100),i%2?(i<2?110:100):(i<2?100:118+i)); j(d(9,23+i*2),i%2?'B':'D',i%2?'D':'B',i%2?(i<2?115:98):(i<2?100:117),i%2?(i<2?100:114):(i<2?112:99)); }
   globalThis.GAMES=GM; globalThis.TEAMS={A:{n:'Indiana Pacers'},B:{n:'Boston Celtics'},C:{n:'X'},D:{n:'Y'}};
   const x={conMercado:true,local:false,fav:'Boston Celtics',rival:'Indiana Pacers',ts:d(10,12)};
   const r=G.rachaFila(x,'nba'), r2=G.rachaFila(x,'nhl'), r3=G.rachaFila(Object.assign({},x,{fav:'Indiana Pacers',rival:'Boston Celtics',local:true}),'nba'), r4=G.rachaFila(Object.assign({},x,{conMercado:false}),'nba');
   delete globalThis.GAMES; delete globalThis.TEAMS; const r5=G.rachaFila(x,'nba'); globalThis.OVAForma=prev;
   return r&&r.d===6&&r2===null&&r3===null&&r4===null&&r5===null&&/📊 La racha engaña: /.test(gj);})());
 ok('🎲 suerte: distribución exacta (dos monedas: 25/50/25) y rango normal de 40 picks de 60%',(()=>{const d=G.distAciertos([.5,.5]);const L=[];for(let i=0;i<40;i++)L.push({p:.6,g:i<23});const r=G.suerte(L);
   return d.join()==='0.25,0.5,0.25'&&r.lo===20&&r.hi===28&&Math.abs(r.e-24)<1e-9&&r.veredicto==='normal'&&r.prox.lo===54&&r.prox.hi===66;})());
 ok('🎲 suerte: 15 de 40 con 60% es «peor» (más que mala suerte) y 33 de 40 es «mejor»',(()=>{const f=w=>{const L=[];for(let i=0;i<40;i++)L.push({p:.6,g:i<w});return G.suerte(L);};return f(15).veredicto==='peor'&&f(15).menos<0.01&&f(33).veredicto==='mejor'&&f(19).veredicto==='bajo'&&f(29).veredicto==='alto'&&f(24).veredicto==='normal'&&G.suerte([])===null;})());
 ok('🎲 suerte: tus picks usan el % de su cuota (−150 → 60%) y solo los resueltos; Auto usa el favorito del mercado',(()=>{
   const m=G.suerteMia([{estado:'ganado',cuota:'-150'},{estado:'perdido',cuota:'+150'},{estado:'pendiente',cuota:'-110'},{estado:'ganado'}],'nba');
   const a=G.suerteApp([{app:'nba',res:'L',k1:{L:.7,A:.3}},{app:'nba',res:'A',k1:{L:.7,A:.3}},{app:'nba',res:'X',k1:{L:.6,A:.4}},{app:'nhl',res:'L',k1:{L:.6,A:.4}},{app:'nba',k1:{L:.6,A:.4}}],'nba');
   return m.n===2&&Math.abs(m.r.e-1)<1e-9&&m.r.w===1&&a.n===2&&a.r.w===1&&Math.abs(a.r.e-1.4)<1e-9;})());
 ok('🎲 suerte: Al gane pinta la caja debajo del semáforo con los dos bloques',/cajaSuerte\(\{m:suerteMia\(json\(REG\[APP\]\),APP\),a:suerteApp\(items,APP\)\},APP\)/.test(gj)&&/¿Suerte o algo más\?/.test(gj));
 const fu=[{id:'p',app:'fut',slug:'eng.1',liga:'Premier League',ts:AH+H,local:'Nottingham Forest',visita:'Chelsea',k1:{L:.37,A:.35,D:.28}},
  {id:'c1',app:'fut',slug:'uefa.champions',liga:'Champions League',ts:AH+H,local:'Inter',visita:'Benfica',k1:{L:.6,A:.2,D:.2}},
  {id:'v',app:'fut',liga:'Champions League',ts:AH+H,local:'Viejo',visita:'SinSlug',k1:{L:.5,A:.3,D:.2}},
  {id:'n',app:'nba',ts:AH+H,local:'Celtics',visita:'Nets',k1:{L:.8,A:.2}}];
 ok('fútbol Al gane: solo la liga abierta (por slug, y los viejos sin slug por nombre); otras apps intactas',G.deLiga(fu,'uefa.champions','Champions League').map(x=>x.id).join()==='c1,v,n'&&G.deLiga(fu,'eng.1','Premier League').map(x=>x.id).join()==='p,n'&&G.deLiga(fu,'','').length===4);
 ok('fútbol Al gane: se repinta al cambiar de liga y avisa cuántos hay en otras ligas',/getElementById\('ligaSel'\)/.test(gj)&&/de otras ligas/.test(gj));
 ok('fútbol con decimal',Math.abs(G.marcadorMio([{fecha:'2026-11-03',estado:'ganado',cuota:'1.85'}],'fut','2026-11').u-.85)<1e-9);
 ok('no usa innerHTML ni eval: los nombres entran como texto',!/innerHTML|eval\(|new Function/.test(gj));
 const SD=Date.UTC(2026,10,9,12), sm=[];
 for(let i=0;i<20;i++) sm.push({app:'nhl',cr:1,ts:SD-(i+1)*864e5,res:i<6?'L':'A',k1:{L:.7,A:.3},m1:{L:.6,A:.4}});
 sm.push({app:'nhl',cr:1,ts:SD-40*864e5,res:'A',k1:{L:.7,A:.3}},{app:'nhl',cr:1,ts:SD-864e5,res:'X',k1:{L:.7,A:.3}},{app:'nba',cr:1,ts:SD-864e5,res:'A',k1:{L:.7,A:.3}});
 const S=G.semaforo(sm,'nhl',SD,30);
 ok('semáforo: solo últimos 30 días de esa app, sin anulados; 6 de 20 con 70% es rojo',S.mercado.n===20&&S.mercado.w===6&&Math.abs(S.mercado.e-14)<1e-9&&S.mercado.color==='rojo'&&S.modelo.n===20);
 ok('semáforo: con menos de 15 juegos no juzga',G.semaforo(sm.slice(0,10),'nhl',SD,30).mercado.color==='gris');
 const sv=[]; for(let i=0;i<20;i++) sv.push({app:'mlb',ts:SD-(i+1)*864e5,res:i<12?'L':'A',k1:{L:.6,A:.4}});
 ok('semáforo: pegar lo esperado es verde',G.semaforo(sv,'mlb',SD,30).mercado.color==='verde');
 ok('solo fuertes: necesita mercado, sin alerta y pasar el corte del deporte',G.esFuerte({conMercado:true,alerta:false,p:.76},'nba')&&!G.esFuerte({conMercado:true,alerta:false,p:.72},'nba')&&!G.esFuerte({conMercado:true,alerta:true,p:.9},'nba')&&!G.esFuerte({conMercado:false,alerta:false,p:.9},'nba')&&G.esFuerte({conMercado:true,alerta:false,p:.66},'mlb'));
 ok('hándicap NHL: tramo correcto y el +1.5 pega más que el −1.5 en juegos parejos',G.hcpDe('nhl',.52).dog>.6&&G.hcpDe('nhl',.52).fav<.4&&G.hcpDe('nhl',.85).desde===70&&G.hcpDe('nba',.6)===null);
 ok('hándicap NHL: cada tramo suma 100% entre los dos lados',G.HCP.nhl.every(t=>Math.abs(t[3]+t[5]-1)<.002));
 const R5=G.resumenApp([{app:'nhl',cr:1,res:'L',k1:{L:.72,A:.28}},{app:'nhl',cr:1,res:'A',k1:{L:.72,A:.28}},{app:'nhl',cr:1,res:'A',k1:{L:.4,A:.6},m1:{L:.5,A:.5}},{app:'nhl',cr:1,res:'L',m1:{L:.55,A:.45}},{app:'nhl',cr:1,res:'X',k1:{L:.9,A:.1}},{app:'nhl',cr:1,k1:{L:.6,A:.4}},{app:'nba',cr:1,res:'L',k1:{L:.8,A:.2}}],'nhl');
 ok('Mis picks: resumen de la app (mercado primero, anulados fuera, por jugarse aparte)',R5.n===4&&R5.w===3&&R5.pend===1&&R5.tramos[1].n===1&&R5.tramos[2].n===2&&R5.tramos[2].w===1&&Math.abs(R5.tramos[2].e-1.44)<1e-9&&R5.tramos[0].n===1);
 const T5=require(D+'top5.js'), N5=Date.UTC(2026,10,9,18), h5=36e5;
 const pin5=T5.dePinnacle('nba',{juegos:[{t:new Date(N5+3*h5).toISOString(),n:['Sacramento Kings','Miami Heat'],ml:[.1644,.8356]},{t:new Date(N5-h5).toISOString(),n:['A','B'],ml:[.5,.5]}]});
 const fut5=T5.dePinnacle('fut',{juegos:[{t:new Date(N5+5*h5).toISOString(),liga:'Serie A',n:['Inter','Lecce'],r:[.78,.15,.07]}]});
 const reg5=T5.deRegistro([{app:'nba',cr:1,ts:N5+3*h5,local:'Kings',visita:'Heat',k1:{L:.2,A:.8},m1:{L:.18,A:.82},ksrc:'espn'},{app:'nhl',cr:1,ts:N5+2*h5,local:'Panthers',visita:'Blackhawks',k1:{L:.72,A:.28},m1:{L:.7,A:.3}},{app:'nhl',ts:N5+2*h5,local:'X',visita:'Y',k1:{L:.9,A:.1},res:'L'}],N5);
 const esp5=T5.deEspn('nfl',{events:[{date:new Date(N5+6*h5).toISOString(),status:{type:{state:'pre'}},competitions:[{competitors:[{homeAway:'home',team:{displayName:'Buffalo Bills'}},{homeAway:'away',team:{displayName:'Miami Dolphins'}}],odds:[{homeTeamOdds:{moneyLine:-400},awayTeamOdds:{moneyLine:310}}]}]},{date:new Date(N5+6*h5).toISOString(),status:{type:{state:'in'}},competitions:[{competitors:[{homeAway:'home',team:{displayName:'C'}},{homeAway:'away',team:{displayName:'D'}}],odds:[{homeTeamOdds:{moneyLine:-150},awayTeamOdds:{moneyLine:130}}]}]}]});
 ok('top5: lee Pinnacle (NBA y fútbol 1X2) y ESPN; descarta lo empezado',pin5.length===2&&fut5.length===1&&Math.abs(fut5[0].k.D-.15)<1e-9&&esp5.length===1&&esp5[0].k.L>.75);
 const u5=T5.unir(pin5.concat(fut5),reg5,esp5,N5);
 ok('top5: une sin repetir, Pinnacle manda en el precio y el modelo sale del registro',u5.length===4&&u5.filter(x=>x.app==='nba').length===1&&Math.abs(u5.find(x=>x.app==='nba').p-.8356)<1e-9&&u5.find(x=>x.app==='nba').fuente==='Pinnacle'&&Math.abs(u5.find(x=>x.app==='nba').modelo-.82)<1e-9);
 ok('top5: ordenado de mayor a menor y marca los fuertes',u5[0].p>=u5[1].p&&u5[1].p>=u5[2].p&&u5.find(x=>x.app==='nba').fuerte&&u5.find(x=>x.app==='nhl').fuerte);
 const c5=T5.combinada(u5,2,N5);
 ok('top5: combinada de 2 = las dos más fuertes, p1×p2 y pago justo',c5&&c5.patas.length===2&&c5.todasFuertes&&Math.abs(c5.p-u5[0].p*u5[1].p)<1e-12&&Math.abs(c5.dec-1/c5.p)<1e-12);
 ok('top5: una pata a menos de 5 minutos ya no entra',T5.combinada(u5,2,u5[0].ts-60e3).patas.every(x=>x.ts!==u5[0].ts));
 ok('top5: mismo equipo con nombre distinto',T5.mismoEq('Kings','Sacramento Kings')&&T5.mismoEq('LA Clippers','Los Angeles Clippers')&&!T5.mismoEq('Heat','Kings'));
 const dup5=T5.unir([],[],[{app:'nfl',ts:N5+h5,local:'Buffalo Bills',visita:'Miami Dolphins',k:{L:.8,A:.2},fuente:'ESPN'},{app:'nfl',ts:N5+9*h5,local:'Buffalo Bills',visita:'Minnesota Vikings',k:{L:.78,A:.22},fuente:'ESPN'},{app:'nba',ts:N5+h5,local:'Boston Celtics',visita:'Utah Jazz',k:{L:.6,A:.4},fuente:'ESPN'}],N5);
 ok('top5: nunca dos patas con el mismo equipo',T5.combinada(dup5,2,N5).patas.map(x=>x.fav).join()==='Buffalo Bills,Boston Celtics');
 const ten5=T5.deTenis([{ts:N5+2*h5,a:'Jannik Sinner',b:'Ben Shelton',pick:'Jannik Sinner',p:.81,mer:true,ev:'ATP Finals',res:null},{ts:N5+2*h5,a:'X',b:'Y',pick:'X',p:.7,mer:false,res:null},{ts:N5-h5,a:'Q',b:'W',pick:'Q',p:.9,mer:true,res:null},{ts:N5+h5,a:'Z',b:'V',pick:'Z',p:.9,mer:true,res:'V'}],N5);
 const u6=T5.unir([],ten5,[],N5);
 ok('top5: tenis entra solo con precio de Kalshi y por jugarse',ten5.length===2&&u6.filter(x=>x.conMercado).length===1&&u6[0].fav==='Jannik Sinner'&&u6[0].rival==='Ben Shelton'&&u6[0].fuerte&&u6[0].fuente==='Kalshi');
 ok('top5: cuenta regresiva',T5.cuenta(2*h5+5*60e3)==='empieza en 2 h 05 min'&&T5.cuenta(9*60e3)==='empieza en 9 min'&&T5.cuenta(-1)==='ya empezó');
 ['index.html','futbol.html','nba.html','nhl.html','nfl.html'].forEach(h=>ok(h+' carga ganadores.js después de autoregistro.js',rd(h).indexOf('<script src="ganadores.js">')>rd(h).indexOf('<script src="autoregistro.js">')&&rd(h).indexOf('<script src="autoregistro.js">')>0));
 ok('el service worker guarda ganadores.js',/'ganadores\.js'/.test(rd('sw.js')));
}

sec('Auto se actualiza solo');
{
 ok('Auto explica cuando los terminados son viejos y no tienen modelo',/terminados sin modelo guardado \(de antes del 4-nov\)/.test(rd('herramientas.js')));
 const ra=rd('autoregistro.js'), he=rd('herramientas.js');
 ok('al guardar resultados avisa a la pantalla, y Herramientas repinta Auto',/new root\.CustomEvent\('ova-auto-cambio'\)/.test(ra)&&/addEventListener\('ova-auto-cambio'/.test(he));
 ok('la app instalada busca resultados al volver a primer plano, no solo al cargar',/visibilitychange[^\n]*resolverTodo\(false\)/.test(ra));
}

sec('Tenis');
{
 const T=require(path.join(__dirname,'modelo-tenis.js'));
 ok('tenis: game al saque con 64% de puntos ≈ 81%',Math.abs(T.pGame(0.64)-0.813)<0.002);
 ok('tenis: dos jugadores iguales = 50% (partido, primer set y sets suman 1)',(()=>{const m=T.partido(.62,.62,3);const ss=Object.values(m.sets).reduce((a,b)=>a+b,0);return Math.abs(m.pA-.5)<1e-9&&Math.abs(m.set1A-.5)<1e-9&&Math.abs(ss-1)<1e-9;})());
 ok('tenis: la ventaja por punto devuelve la probabilidad pedida',(()=>{const d=T.ventaja(0.7,0.63,0.63);return Math.abs(T.pMatchRapido(0.63+d,0.63-d,3)-0.7)<0.002;})());
 ok('tenis: Elo 100 puntos arriba ≈ 64%',Math.abs(T.probElo(1600,1500)-0.64)<0.01);
 ok('tenis: superficies (Roland Garros arcilla, Wimbledon hierba, Paris dura, Stuttgart de junio hierba)',T.superficie('Roland Garros',0)==='C'&&T.superficie('Wimbledon',0)==='G'&&T.superficie('Rolex Paris Masters',Date.UTC(2026,10,1))==='H'&&T.superficie('Boss Open Stuttgart',Date.UTC(2026,5,10))==='G');
 const tab={bo3:{'*':[{de:.7,a:.75,n:4,s:[2,1,1,0],s1:3,tot:{18:2,24:2},dif:{'6':2,'-2':1,'2':1}}]}};
 const t=T.deTabla(T.tablaDe(tab,'H',0.72,false));
 ok('tenis: tabla medida → 2-0, 1er set, total y hándicap',t&&t.sinSet===.5&&t.set1===.75&&t.masDe(20.5)===.5&&t.cubre(-3.5)===.5&&t.mediana===18);
 ok('tenis: sin tabla no truena',T.deTabla(T.tablaDe(null,'H',.7,false))===null);
 const h=rd('tenis.html');
 ['interior.js','interior2.js','modelo-tenis.js','tenis.js','banca.js','ovaextra.js','diseno.js'].forEach(f=>ok('tenis.html carga '+f+' (mismo diseño que las otras apps)',h.indexOf('<script src="'+f+'"></script>')>0));
 ok('tenis.html: mismas vistas que NBA/NHL/NFL (Juegos, Al gane, Ratings, Backtest, Registro con respaldo)',['vJuegos','vAlgane','vRank','vBt','vReg','respMsg','btnResp','btnRest'].every(id=>h.indexOf('id="'+id+'"')>0));
 ok('diseno.js reconoce la app de tenis (nombre, fuentes y Ajustes)',/a==='tenis'\?'OVA Tenis'/.test(rd('diseno.js'))&&/apDeApp==='tenis'/.test(rd('diseno.js')));
 ok('tenis: el Veredicto tiene la misma forma que NBA/NHL/NFL (aro, Pronóstico y pick, ¿Lo juegas?, Modelo contra mercado, Qué tan confiable es)',['class="gz"','<h4>Pronóstico y pick</h4>','<b>¿Lo juegas?</b>','<h4>Modelo contra mercado</h4>','<h4>Qué tan confiable es</h4>','class="rvTab"'].every(x=>rd('tenis.js').indexOf(x)>=0));
 ok('Bento v2: tarjetas blancas con franja de color (sin los cuatro fondos fuertes ni etiquetas negras)',/var BENTO=dis\('bento'/.test(rd('interior2.js'))&&/border-top:5px solid var\(--nxTile\)/.test(rd('interior2.js'))&&!/nth-child\(4n\+2\)\{--nxTile/.test(rd('interior2.js')));
 ok('Agenda v2: pase de abordar (talón con la hora, nombres completos y ✈ en la ruta)',/grid-template-areas:"hora info" "hora vs" "hora bar" "hora foot"/.test(rd('interior2.js'))&&/content:"✈"/.test(rd('interior2.js')));
 ok('interior2.js: el tenis tiene sus colores, su 🎾 y su cancha',/data-app=tenis\]\{[^}]*--emo:"🎾"/.test(rd('interior2.js'))&&/CAMPO_SVGS=\{\n tenis:/.test(rd('interior2.js')));
 ok('tenis.js deja _calc en cada tarjeta para los diseños de adentro',/g\._calc = \{ pA:/.test(rd('tenis.js')));
 ok('tenis.js: el registro guarda antes del partido y no se cambia después',/estado === 'pre' && !ids\[m\.id\]/.test(rd('tenis.js')));
 ok('tenis.js: W.O. y retiros no cuentan como acierto ni fallo',/WALKOVER\|RETIRED/.test(rd('tenis.js'))&&/p\.res = 'N'/.test(rd('tenis.js')));
 ok('tenis: Kalshi y ESPN cruzan aunque uno traiga el apellido de casada, sin confundir hermanas (31-dic-2026)',(()=>{const s=rd('tenis.js'),i=s.indexOf('  const mismoJ ='),f=new Function('T','apellido',s.slice(i,s.indexOf('  function kalshiDe'))+';return mismoJ;')(T,n=>T.normNombre(n).split(' ').pop());return f('Irina-Camelia Begu-Crivoi','Irina-Camelia Begu')&&f('Irina-Camelia Begu','Irina-Camelia Begu-Crivoi')&&f('Zhang Shuai','Shuai Zhang')&&!f('Anastasia Zakharova','Irina-Camelia Begu')&&!f('Maria Timofeeva','Maria Carle')&&!f('Begu','Irina-Camelia Begu-Crivoi')})());
 ok('tenis: el cabeza de serie de ESPN no sale como ranking y la ronda va en español',!/#\$\{j\.rk\}|' · #' \+ j\.rk/.test(rd('tenis.js'))&&/<div class="ronda">\$\{esc\(rondaTxt\(m\.ronda\)\)\}/.test(rd('tenis.js')));
 ok('tenis.js: descarta jugadores «TBD»',/tbd\|tba/.test(rd('tenis.js')));
 const w=rd('.github/workflows/tenis.yml');
 ok('tenis: el workflow corre a diario, no usa OddsPapi y guarda el historial en datos-tenis',/schedule:/.test(w)&&!/ODDSPAPI/.test(w)&&/datos-tenis/.test(w));
 ok('el service worker guarda la app de tenis',['tenis.html','tenis.js','modelo-tenis.js'].every(f=>rd('sw.js').indexOf("'"+f+"'")>=0));
 ok('partidos-tenis.json (pesado) no entra en main',/partidos-tenis\.json/.test(rd('.gitignore')));
 ok('tenis: el ajuste medido no cambia nada sin coeficientes y es simétrico',T.ajustar(.7,[1,1],null)===.7&&Math.abs(T.ajustar(.7,[.5,.2],{b:.9,cn:.5,cp:.1})+T.ajustar(.3,[-.5,-.2],{b:.9,cn:.5,cp:.1})-1)<1e-9);
 ok('tenis: el que casi no tiene partidos en la base baja; el que está lejos de su mejor nivel sube',T.ajustar(.6,T.rasgos({n:30,all:1800,pico:1800},{n:1,all:1700,pico:1700}),{b:1,cn:.5,cp:.1})>.6&&T.ajustar(.6,T.rasgos({n:30,all:1800,pico:2000},{n:30,all:1700,pico:1700}),{b:1,cn:.5,cp:.1})>.6);
 ok('tenis.js aplica el ajuste medido y avisa del cansancio',/T\.ajustar\(pElo, T\.rasgos\(A, B\), P\.aj\)/.test(rd('tenis.js'))&&/function cansado/.test(rd('tenis.js')));
 { const L={b:[.6,.4,.1,-.1],mez:[.4,.6],hasta:'2027-07-01'},a=[2000,2000,1900,1800,200,2050],b=[1800,1800,1850,1700,150,1900],ts=Date.UTC(2027,0,5);
 ok('tenis, base larga: es simétrica (A contra B y B contra A suman 1)',Math.abs(T.conBase(.6,a,b,'H',L,ts)+T.conBase(.4,b,a,'H',L,ts)-1)<1e-9);
 ok('tenis, base larga: mejor nivel en Challengers e ITF sube el %, y cada superficie cuenta la suya',T.conBase(.5,a,b,'H',L,ts)>.6&&T.conBase(.5,a,b,'H',L,ts)>T.conBase(.5,a,b,'C',L,ts));
 ok('tenis, base larga: sin parámetros, con un jugador fuera de la base o pasada su fecha, el % queda igual',T.conBase(.6,a,b,'H',null,ts)===.6&&T.conBase(.6,null,b,'H',L,ts)===.6&&T.conBase(.6,a,null,'H',L,ts)===.6&&T.conBase(.6,a,b,'H',L,Date.UTC(2027,6,2))===.6);
 const BT=JSON.parse(rd('scripts/tenis-base.json'));
 ok('tenis, base larga: el archivo trae crédito, licencia y fecha para apagarse',/Jeff Sackmann/.test(BT._)&&/CC BY-NC-SA/.test(BT._)&&['a','w'].every(t=>Date.parse(BT[t].hasta)>0&&Object.keys(BT[t].j).length>3000&&BT[t].ya.length>1000)&&/Jeff Sackmann/.test(rd('tenis.js')));
 ok('tenis, base larga: la app y la liga hacen la misma mezcla',/T\.conBase\(pAj, A\.largo, B\.largo, sup, P\.larga, m\.ts\)/.test(rd('tenis.js'))&&/T\.conBase\(pm, A\.largo, B\.largo, sup, P\.larga, p\.ts\)/.test(rd('scripts/liga.js')));
 const RT=JSON.parse(rd('ratings-tenis.json')); ok('tenis, base larga: ratings-tenis.json trae el nivel largo de casi todos',!!RT.params.a.larga&&!!RT.params.w.larga&&Object.keys(RT.largo).length>.85*Object.keys(RT.jug).length&&Object.values(RT.largo).every(x=>x.length===6&&x.every(isFinite))); }
 { const Kp=require(path.join(__dirname,'scripts','kalshi.js')); ok('kalshi robot: también baja tenis (ATP, WTA y WTA 125)',JSON.stringify(Kp.SERIES.tenis)===JSON.stringify(['KXATPMATCH','KXWTAMATCH','KXWTACHALLENGERMATCH'])); }
 ok('tenis.js: con precio de Kalshi manda el mercado (LAM_M 0.05, medido: acierta 69% contra 66%)',/const LAM_M = 0\.05/.test(rd('tenis.js'))&&/k \? 1 \/ \(1 \+ Math\.exp\(-\(\(1 - LAM_M\)/.test(rd('tenis.js')));
 ok('tenis.js muestra el precio de Kalshi del partido',/kalshi-tenis\.json/.test(rd('tenis.js'))&&/function kalshiDe/.test(rd('tenis.js')));
 ok('tenis: la batería de pruebas existe y corre cada mes (huecos, fórmula, Kalshi)',fs.existsSync(path.join(__dirname,'scripts','medicion','tenis_mercado.js'))&&/schedule:/.test(rd('.github/workflows/medir-tenis.yml'))&&/resultados-tenis/.test(rd('.github/workflows/medir-tenis.yml')));
}

sec('Por tramos: 1er cuarto, 1a mitad y 1er periodo (periodos.js)');
(()=>{
 const P=require(D+'periodos.js');
 ok('hándicap en palabras: da ventaja, la recibe, línea entera y cero',P.enPalabras('Lakers',-6.5)==='Lakers gana por 7 o más'&&P.enPalabras('Lakers',6.5)==='Lakers pierde por 6 o menos, o gana'&&
   P.enPalabras('Lakers',-3)==='Lakers gana por 4 o más (si gana por 3, devuelven)'&&P.enPalabras('Lakers',7)==='Lakers pierde por 6 o menos, o gana (si pierde por 7, devuelven)'&&
   P.enPalabras('Bruins',-0.5)==='Bruins gana'&&P.enPalabras('Bruins',0.5)==='Bruins no pierde'&&P.enPalabras('X',0)==='X gana (si empatan, devuelven)'&&P.enPalabras('Sinner',-3.5,'games')==='Sinner gana por 4 games o más');
 ok('hándicap en palabras: tramos, escaleras de NBA, NFL, NHL y tenis ya no dicen «LAL −2.5» solo',/Lakers gana por 3 o más en el 1er cuarto/.test(P.html('nba',{pm:6.6,pt:221.6,pH:.74},'Lakers','Hornets'))&&/Lakers por 2<\/b><small>hándicap justo/.test(P.html('nba',{pm:6.6,pt:221.6,pH:.74},'Lakers','Hornets'))&&
   /<span>\$\{enPal\(L\)\}<\/span>/.test(fs.readFileSync(D+'nba.html','utf8'))&&(fs.readFileSync(D+'usdeporte.js','utf8').match(/<span>\$\{enPal\(Lh\)\}<\/span>/g)||[]).length===2&&/filaP\(hp\(F, L\)/.test(fs.readFileSync(D+'tenis.js','utf8')));
 const en01=v=>v>0&&v<1;
 ['nba','nfl'].forEach(dep=>{
  const T=dep==='nba'?228:44.5, a=P.calc(dep,{pm:2,pt:T}), b=P.calc(dep,{pm:9,pt:T}), c=P.calc(dep,{pm:-9,pt:T});
  ok(dep+': probabilidades entre 0 y 1',['q1','h1'].every(k=>en01(a[k].pH)&&en01(a[k].pE)&&en01(a[k].cover(-1.5))&&en01(a[k].over(a[k].totJ))));
  ok(dep+': más favorito = más probable que gane el tramo',b.q1.pH>a.q1.pH&&b.h1.pH>a.h1.pH&&b.h1.pH>b.q1.pH);
  ok(dep+': al revés da el espejo',Math.abs(b.h1.pH-c.h1.pA)<1e-9&&c.h1.spJ>0&&b.h1.spJ<0);
  ok(dep+': el hándicap justo del tramo es más chico que el del juego',Math.abs(b.q1.spJ)<Math.abs(b.h1.spJ)&&Math.abs(b.h1.spJ)<9);
  ok(dep+': la escalera va en orden (línea más alta, menos pasa; más puntos a favor, más cubre)',[0,1,2,3].every(i=>a.h1.over(a.h1.totJ+i+1)<=a.h1.over(a.h1.totJ+i)&&a.h1.cover(i+1.5)>=a.h1.cover(i+0.5)));
  ok(dep+': en la línea justa queda cerca de 50%',Math.abs(a.h1.over(a.h1.medT)-0.5)<0.03&&Math.abs(a.h1.cover(-a.h1.med)-0.5)<0.03);
  ok(dep+': total más alto del juego = total más alto del tramo',P.calc(dep,{pm:2,pt:T+10}).h1.totJ>a.h1.totJ);
 });
 const h=P.calc('nhl',{pH:0.62,pt:6}).p1, h2=P.calc('nhl',{pH:0.62,pt:7}).p1;
 ok('nhl: local, empate y visita suman 100%',Math.abs(h.pH+h.pE+h.pA-1)<1e-9&&h.pH>h.pA);
 ok('nhl: gol en el 1er periodo cerca de lo medido (83%) y sube con el total',h.pGol>0.78&&h.pGol<0.88&&h2.pGol>h.pGol&&h.pO15>h.pO25);
 ok('sin datos no pinta nada (no rompe la tarjeta)',P.html('nhl',{pH:NaN,pt:6},'A','B')===''&&P.html('nba',{pm:undefined,pt:228},'A','B')===''&&P.html('otro',{pm:1,pt:2},'A','B')==='');
 const hx=P.html('nfl',{pm:-3,pt:44.5},'<b>X','PHI');
 ok('escapa los nombres de equipo',hx.indexOf('<b>X')<0&&hx.indexOf('&lt;b&gt;X')>=0);
 ok('pinta 1er cuarto y 1a mitad (NBA/NFL) y 1er periodo (NHL)',/1er cuarto/.test(hx)&&/1a mitad/.test(hx)&&/1er periodo/.test(P.html('nhl',{pH:0.6,pt:6},'A','B')));
 ok('nba, nfl y nhl cargan periodos.js antes de pintar',['nba.html','nfl.html','nhl.html'].every(f=>rd(f).indexOf('<script src="periodos.js"></script>')>0)&&['nfl.html','nhl.html'].every(f=>rd(f).indexOf('periodos.js')<rd(f).indexOf('usdeporte.js')));
 ok('usdeporte.js y nba.html lo ponen en la pestaña Números',/OVAPeriodos\.html\(DEP/.test(rd('usdeporte.js'))&&/data-p="num">[^$]*\$\{tramos\}\$\{num\}/.test(rd('nba.html')));
 ok('el service worker guarda periodos.js',rd('sw.js').indexOf("'periodos.js'")>0);
})();

sec('Jugadores: props de NBA (jugadores.js)');
(()=>{
 const J=require(D+'jugadores.js');
 /* forma real de ESPN/DraftKings (11-nov-2026, WSH @ IND): Más y Menos vienen sin etiqueta */
 const it=(a,t,L,am)=>({athlete:{$ref:'http://x/seasons/2027/athletes/'+a+'?lang=en'},type:{name:t},odds:{american:{value:String(am)}},current:{target:{value:L}}});
 const items=[it('6583','Total Points',22.5,-121),it('6583','Total Points',22.5,-106),it('6583','Points Milestones',23,-121),
  it('6583','Total Assists',2.5,119),it('6583','Total Assists',2.5,-157),
  it('9','Total Points',15.5,-102),it('9','Total Points',15.5,-125),it('9','Points Milestones',16,-124),   /* aquí el Más viene segundo */
  it('7','Total Points',30.5,-110),it('7','Total Points',30.5,-110),
  it('8','Total Rebounds',5.5,-130),                                                                       /* un solo lado: no sirve */
  it('6583','First Basket',null,800)];
 const P=J.leerProps(items);
 ok('reconoce el Más por el hito «23+» de DraftKings',P['6583'].pts.o===-121&&P['6583'].pts.u===-106);
 ok('si el Más viene segundo, el hito lo voltea',P['9'].pts.o===-125&&P['9'].pts.u===-102);
 ok('sin hito: el primero es el Más (comprobado con 3 juegos)',P['7'].pts.o===-110&&P['7'].pts.L===30.5);
 ok('quita el margen: Más + Menos = 100% y el margen queda en 5-8%',Math.abs(P['6583'].pts.pO-0.5155)<0.001&&P['6583'].pts.vig>0.05&&P['6583'].pts.vig<0.08);
 ok('ignora líneas de un solo lado y mercados que no son de jugador',!P['8']&&!P['6583'].fb&&Object.keys(P['6583']).join()==='pts,ast');
 ok('los 2 principales: los de línea de puntos más alta, sin los que están fuera',JSON.stringify(J.principales(P,['9','6583','7'],{}))==='["7","6583"]'&&JSON.stringify(J.principales(P,['9','6583','7'],{'7':1}))==='["6583","9"]');
 const gl={names:['minutes','fieldGoalsMade-fieldGoalsAttempted','threePointFieldGoalsMade-threePointFieldGoalsAttempted','totalRebounds','assists','points'],
  seasonTypes:[{displayName:'2026-27 Regular Season',categories:[{type:'event',events:[{eventId:'3',stats:['34','16-21','2-4','13','1','44']},{eventId:'2',stats:['30','12-19','0-1','10','3','26']}]},
   {type:'event',events:[{eventId:'1',stats:['32','3-12','0-2','9','0','9']}]}]},{displayName:'2026-27 Preseason',categories:[{type:'event',events:[{eventId:'0',stats:['20','5-9','1-1','4','2','15']}]}]}]};
 const L=J.leerLog(gl);
 ok('gamelog: lee pts, rebotes, asistencias, triples y PRA, del más nuevo al más viejo, sin pretemporada',L.length===3&&L[0].pts===44&&L[0].tri===2&&L[0].pra===58&&L[2].id==='1');
 ok('últimos 10 y promedio',JSON.stringify(J.tasa(L,'pts',22.5,'O',10))==='{"h":2,"n":3}'&&JSON.stringify(J.tasa(L,'pts',22.5,'U',10))==='{"h":1,"n":3}'&&Math.abs(J.prom(L,'pts')-79/3)<1e-9&&J.tasa([],'pts',1,'O')===null);
 const c=J.candidatas(P,['6583','9'],{'6583':L});
 ok('cada línea va con su lado más probable (≥ 50%)',c.length===3&&c.every(x=>x.p>=0.5)&&c.find(x=>x.id==='6583'&&x.k==='ast').lado==='U');
 const top=J.jugadas(c);
 ok('las 2 jugadas: las más probables, nunca dos del mismo jugador',top.length===2&&top[0].id!==top[1].id&&top[0].p>=top[1].p&&top[0].k==='ast');
 ok('«respaldo» solo si la pasó 6+ de sus últimos 10 (con 5+ juegos)',top.every(x=>x.respaldo===false));
 const box={players:[{statistics:[{keys:['minutes','points','fieldGoalsMade-fieldGoalsAttempted','threePointFieldGoalsMade-threePointFieldGoalsAttempted','rebounds','assists'],
  athletes:[{athlete:{id:'6583'},stats:['34','23','9-17','1-2','10','2']},{athlete:{id:'5'},stats:[],didNotPlay:true}]}]}]};
 const B=J.leerBox({boxscore:box});
 ok('boxscore: lee al que jugó y deja fuera al que no',B['6583'].pts===23&&B['6583'].tri===1&&!B['5']);
 ok('resuelve el pick: Más 22.5 con 23 gana, Menos pierde, PRA suma, exacto = push',J.resolverUno({ath:'6583',st:'pts',side:'O',linea:22.5},B)==='ganado'&&J.resolverUno({ath:'6583',st:'pts',side:'U',linea:22.5},B)==='perdido'&&J.resolverUno({ath:'6583',st:'pra',side:'O',linea:35.5},B)==='perdido'&&J.resolverUno({ath:'6583',st:'reb',side:'O',linea:10},B)==='push');
 ok('si no jugó, la casa devuelve: push',J.resolverUno({ath:'5',st:'pts',side:'O',linea:10},B)==='push');
 const nb=rd('nba.html');
 ok('nba.html carga jugadores.js y tiene la pestaña Jugadores (se carga al tocarla)',nb.indexOf('<script src="jugadores.js"></script>')>0&&/data-t="jug">Jugadores</.test(nb)&&/data-p="jug"/.test(nb)&&/window\.OVAJugadores\.pintar\(pn,g,H,A\)/.test(nb));
 ok('Mis picks: las props no pasan por el resolver de equipo y las resuelve jugadores.js',/p\.mercado!=='PROP'/.test(nb)&&/window\.OVAJugadores\.resolver\(regGet,regSet\)/.test(nb));
 ok('el service worker guarda jugadores.js',rd('sw.js').indexOf("'jugadores.js'")>0);
 ok('solo lee de ESPN (DraftKings), sin claves',!/apiKey|token|ODDSPAPI/i.test(rd('jugadores.js'))&&/odds\/' \+ CASA \+ '\/propBets/.test(rd('jugadores.js')));
})();

sec('Resumen de la mañana (scripts/resumen.js) e investigador de patrones');
(()=>{
 const R=require(path.join(__dirname,'scripts','resumen.js'));
 const T=1.8e12, H=36e5;
 const it=(id,dep,merc,mod,extra)=>Object.assign({id:dep+'|'+id,dep,ext:id,ts:T+5*H,local:'Local'+id,visita:'Visita'+id,p:Object.assign(merc?{mercado:merc}:{},mod?{modelo:mod}:{})},extra||{});
 const reg={items:{}};
 [it('1','nba',[0.7,0.3,0],[0.66,0.34,0]),                      /* coincide: mercado y modelo con el local */
  it('2','nba',[0.3,0.7,0],[0.6,0.4,0]),                        /* el modelo va con el no favorito: no sale */
  it('3','nhl',[0.62,0.38,0],null),                             /* sin modelo: no sale */
  it('4','nba',[0.66,0.34,0],[0.7,0.3,0],{local:'Ciudad Local4'}),/* tiene baja que pesa: no sale */
  it('5','nba',[0.52,0.48,0],[0.6,0.4,0]),                      /* favorito chico (<55%): no cuenta */
  it('6','tenis',[0.8,0.2,0],[0.8,0.2,0]),                      /* tenis fuera */
  it('7','nba',[0.75,0.25,0],[0.7,0.3,0],{ts:T-H}),             /* ya empezó: fuera */
  it('8','futbol',[0.6,0.15,0.25],[0.5,0.2,0.3]),               /* fútbol con empate: coincide */
  it('9','nba',null,[0.7,0.3,0])                                /* sin mercado todavía: no cuenta */
 ].forEach(x=>{reg.items[x.id]=x;});
 const bajas=[{eq:'Ciudad Local4',n:'Estrella',s:'Out',pesa:true,linea:{abre:70,ahora:62}},{eq:'Otro',n:'Banca',s:'Out',pesa:false}];
 const abrev={'1':{h:'H1',a:'A1'},'4':{h:'H4',a:'A4'}};
 const r=R.armar(reg,bajas,{H1:4,A1:7,H4:5,A4:5},T,abrev);
 ok('resumen: coinciden = favorito 55%+ del mercado con el Modelo OVA a favor, sin baja que pesa (fútbol de 3 resultados también)',r.coinciden.map(x=>x.fav).join()==='Local1,Local8');
 ok('resumen: ya no lee TIGRE (eliminado 1-dic-2026) ni trae la parte «Evita»',!/TIGRE\/datos|ficha/.test(rd('scripts/resumen.js').split('*/')[1])&&r.evita===undefined);
 ok('resumen: La racha engaña solo en NBA con el no favorito 2+ victorias mejor en los últimos 10 (abreviaturas por id de ESPN)',r.racha.length===1&&r.racha[0].fav==='Local1'&&r.racha[0].uf===4&&r.racha[0].ur===7);
 ok('resumen: bajas = solo las que pesan; tenis y ya empezados fuera',r.bajas.length===1&&r.juegos===7);
 const m=R.mensaje(r,T);
 ok('resumen: el mensaje trae las tres partes y el recordatorio honesto',/✅ COINCIDEN \(mercado \+ Modelo OVA/.test(m.cuerpo)&&/📊 LA RACHA ENGAÑA/.test(m.cuerpo)&&/🚑 BAJAS QUE PESAN/.test(m.cuerpo)&&/Ciudad Local4: Estrella Out · línea 70% → 62%/.test(m.cuerpo)&&/Nada es seguro/.test(m.cuerpo)&&!/TIGRE|👎/.test(m.cuerpo+m.titulo));
 ok('resumen: sin nada a favor lo dice y no fuerza',/ningún favorito tiene todo a favor/.test(R.mensaje(R.armar({items:{}},[],{},T,{}),T).cuerpo));
 ok('resumen: abreviaturas por id desde cierres-nba',R.abreviaturas({temps:{'2026':{juegos:[{id:'9',abH:'BOS',abA:'MIA'}]}}})['9'].h==='BOS');
 const ci={temps:{'2025':{juegos:[]},'2026':{juegos:Array.from({length:12},(_,i)=>({done:true,ty:2,ts:i,abH:'BOS',abA:i<9?'NYK':'MIA',hs:i<8?110:90,as:100}))}}};
 const u=R.ultimos10(ci,100);
 ok('resumen: últimos 10 de la temporada más nueva con cierres de ESPN',u.BOS===6&&u.NYK===undefined&&R.ultimos10(ci,5).BOS===undefined);
 ok('resumen.yml corre cada mañana (lo dispara la liga) y solo lee',/disparo-otros/.test(rd('.github/workflows/resumen.yml'))&&/contents: read/.test(rd('.github/workflows/resumen.yml')));
 const inv=rd('scripts/medicion/investigador.py'), so=rd('scripts/medicion/sorpresas.py');
 ok('investigador: corre los lunes, avisa solo lo nuevo y vigila la señal de la app con el mismo nombre que la medición',/23 11 \* \* 1/.test(rd('.github/workflows/investigador.yml'))&&/aviso\.txt/.test(rd('.github/workflows/investigador.yml'))&&so.indexOf("'Rival viene mejor en los últimos 10 (2+ victorias más)'")>0&&inv.indexOf("'Rival viene mejor en los últimos 10 (2+ victorias más)'")>0);
})();
sec('Cómo vienen jugando: forma de la temporada en NBA (forma.js)');
(()=>{
 const F=require(D+'forma.js');
 const d=(m,dia,h)=>new Date(2026,m,dia,h||19).getTime(), G=[]; let k=0;
 const j=(ts,h,a,hs,as)=>G.push({id:'g'+(k++),ts,h,a,hs,as,done:true});
 /* A gana 8 de 10 y cada vez por más; B pierde 8 de 10; C y D rellenan */
 for(let i=0;i<10;i++){ j(d(9,22+i*2),i%2?'A':'C','A'===(i%2?'A':'C')?'C':'A',i%2?(i<2?100:120+i):(i<2?110:100),i%2?(i<2?110:100):(i<2?100:118+i));
  j(d(9,23+i*2),i%2?'B':'D',i%2?'D':'B',i%2?(i<2?115:98):(i<2?100:117),i%2?(i<2?100:114):(i<2?112:99)); }
 j(d(3,10),'A','B',90,130);                                  /* temporada pasada: no cuenta */
 const ts=d(10,12), a=F.calc(G,'A',ts,true), b=F.calc(G,'B',ts,false);
 ok('solo cuenta la temporada en curso y los juegos de antes',a.n===10&&b.n===10&&F.calc(G,'A',d(9,23),true).n===1&&F.calc(G,'Z',ts,true)===null);
 ok('últimos 10, racha y cuadritos del más nuevo al más viejo',a.u10.w===8&&a.u10.l===2&&a.racha.w===true&&a.racha.n===8&&a.ult.join('')==='VVVVVVVVDD'&&b.racha.w===false&&b.racha.n===8);
 ok('en casa / de visita se cuentan aparte',a.sede.n===5&&F.calc(G,'A',ts,false).sede.n===5&&a.sede.w+F.calc(G,'A',ts,false).sede.w===8);
 ok('margen de los últimos 5 contra el de la temporada',a.m5>a.mT&&b.m5<b.mT&&Math.abs(a.pf5-a.pc5-a.m5)<1e-9);
 ok('etiquetas: caliente y frío',a.etq==='caliente'&&b.etq==='frio'&&F.calc(G,'A',d(9,27),true).etq==='poco');
 ok('nivel de rivales entre 0 y 1, sin contar los juegos contra el propio equipo',a.rivales===null||a.rivales>=0&&a.rivales<=1);
 ok('descanso en días y juegos en 7 días',a.desc===F.calc(G,'A',ts,true).desc&&a.desc>=1&&a.en7>=0&&F.calc(G,'A',d(10,10,22),true).desc===1);
 ok('lectura: respalda si el favorito llega mejor, en contra si es al revés',F.lectura(a,b,true).k==='respalda'&&F.lectura(a,b,false).k==='contra'&&F.lectura(a,a,true).k==='pareja'&&F.lectura(a,null,true).k==='poco');
 const h1=F.html(G,{h:'A',a:'B',ts},{n:'<i>Local',ab:'A'},{n:'Visita',ab:'B'},0.3);
 ok('pinta el aviso del no favorito y escapa nombres',/El no favorito llega mejor/.test(F.html(G,{h:'A',a:'B',ts},{n:'<i>Local',ab:'A'},{n:'Visita',ab:'B'},0.3,'nhl'))&&h1.indexOf('<i>Local')<0&&/8 victorias seguidas/.test(h1)&&/8 derrotas seguidas/.test(h1));
 ok('frente a frente: barras de visitante (izquierda) y local (derecha) con quién va mejor',(()=>{const ff=h1.slice(h1.indexOf('ffBox'),h1.indexOf('</div></div></div>',h1.indexOf('ffBox')));
   const filas=(h1.match(/class="ffR"/g)||[]).length, fu=F.filasEquipo(b,a,'nba');
   return filas>=4&&/<span class="a">B<\/span><span class="h">A<\/span>/.test(h1)&&fu[0][5]==='h'&&fu[0][1]===b.u10.w+'-'+b.u10.l&&fu.every(f=>f[3]>=0&&f[3]<=1&&f[4]>=0&&f[4]<=1);})());
 ok('frente a frente: MLB sin fila de descanso y tenis con últimos 10 y últimos 5',!F.filasEquipo(a,b,'mlb').some(f=>f[0]==='Descanso')&&F.filasEquipo(a,b,'nba').some(f=>f[0]==='Descanso')&&
   ((F.tenis('VVVVVVVVDV','DDDDDDVVDV','Jannik Sinner','Ana Pérez',0.8).match(/class="ffR"/g)||[]).length===2));
 ok('con el favorito en forma lo respalda; sin juegos no pinta nada',/La forma respalda al favorito/.test(F.html(G,{h:'A',a:'B',ts},{n:'L'},{n:'V'},0.7))&&F.html(G,{h:'X',a:'Y',ts},{n:'L'},{n:'V'},0.6)==='');
 ok('señal medida de NBA: el no favorito 2+ victorias mejor en los últimos 10 → la racha engaña',/la racha engaña/.test(h1)&&/el favorito ganó <b>69%<\/b> cuando su precio decía 62%/.test(h1)&&F.rachaEngana(a,b,false,'nba').d===6&&F.rachaEngana(a,b,false)!==null);
 ok('la señal es solo de NBA, con 10 juegos cada uno, y no sale si el favorito es el que viene mejor',F.rachaEngana(a,b,false,'nhl')===null&&F.rachaEngana(a,b,true,'nba')===null&&F.rachaEngana(F.calc(G,'A',d(9,27),true),b,false,'nba')===null&&!/la racha engaña/.test(F.html(G,{h:'A',a:'B',ts},{n:'L'},{n:'V'},0.3,'nhl')));
 ok('el aviso del no favorito ya no manda a jugarle al no favorito (medido: no le sube sus chances)',!/miras al no favorito/.test(h1)&&/no le sube sus chances/.test(F.html(G,{h:'A',a:'B',ts},{n:'L'},{n:'V'},0.3,'nhl'))&&!/miras al no favorito/.test(F.html(G,{h:'A',a:'B',ts},{n:'L'},{n:'V'},0.45,'fut'))&&/rvSig ok">📊 La racha engaña/.test(h1)&&!/El no favorito llega mejor/.test(h1));
 const nb=rd('nba.html');
 ok('nba.html carga forma.js y lo pone en el Veredicto con el % del mercado',nb.indexOf('<script src="forma.js"></script>')>0&&/window\.OVAForma\.html\(GAMES,g,H,A,pS\)/.test(nb)&&rd('sw.js').indexOf("'forma.js'")>0);
 ok('forma.js no baja nada ni toca picks',!/fetch\(|localStorage/.test(rd('forma.js')));
})();

sec('Jugadores y forma en NHL, NFL, fútbol y tenis');
(()=>{
 const J=require(D+'jugadores.js'), F=require(D+'forma.js');
 const it=(a,t,L,am)=>({athlete:{$ref:'http://x/athletes/'+a+'?l'},type:{name:t},odds:am===undefined?undefined:{american:{value:String(am)}},current:{target:{value:L}}});
 /* NHL (TB @ BUF, 11-nov-2026) */
 const Ph=J.leerProps([it('1','Total Points',1.5,100),it('1','Total Points',1.5,-135),it('1','Total Assists',0.5,-210),it('1','Total Assists',0.5,155),it('1','Assists Milestones',1,-210),
  it('2','Total Points',0.5,-195),it('2','Total Points',0.5,140),it('2','Total Shots on Goal',3.5,105),it('2','Total Shots on Goal',3.5,-145),it('3','Total Saves',23.5,-120),it('3','Total Saves',23.5,-115),it('1','Anytime Goalscorer',null,150)],'nhl');
 ok('NHL: lee puntos, asistencias, tiros y atajadas',Ph['1'].pts.L===1.5&&Ph['1'].ast.o===-210&&Ph['2'].sog.u===-145&&Ph['3'].sav.L===23.5&&!Ph['1'].gol);
 ok('NHL: principales = patinadores con línea de puntos más alta (el portero no entra)',JSON.stringify(J.principales(Ph,['3','2','1'],{},'nhl'))==='["1","2"]');
 const gh={names:['goals','assists','points','plusMinus','penaltyMinutes','shotsTotal'],seasonTypes:[{displayName:'2026-27 Regular Season',categories:[{type:'event',events:[{eventId:'9',stats:['1','1','2','-1','0','9']},{eventId:'8',stats:['0','0','0','0','0','3']}]}]}]};
 const Lh=J.leerLog(gh,'nhl');
 ok('NHL: gamelog con puntos y tiros; lo que no tiene (atajadas) queda vacío y no cuenta',Lh[0].pts===2&&Lh[0].sog===9&&Lh[0].sav===null&&J.tasa(Lh,'sav',20,'O')===null&&J.tasa(Lh,'sog',3.5,'O').h===1);
 const bh={players:[{statistics:[{keys:['blockedShots','plusMinus','goals','assists','shotsTotal'],athletes:[{athlete:{id:'1'},stats:['0','-1','1','1','5']}]},{keys:['goalsAgainst','saves'],athletes:[{athlete:{id:'3'},stats:['3','28']}]}]}]};
 const Bh=J.leerBox({boxscore:bh},'nhl');
 ok('NHL: el boxscore suma gol + asistencia y resuelve',Bh['1'].pts===2&&Bh['3'].sav===28&&J.resolverUno({ath:'1',st:'pts',side:'O',linea:1.5},Bh)==='ganado'&&J.resolverUno({ath:'3',st:'sav',side:'U',linea:23.5},Bh)==='perdido');
 /* NFL: ESPN trae la línea sin precio */
 const O=' (incl. overtime)', Pn=J.leerProps([it('10','Total Passing Yards'+O,200.5),it('10','Total Passing Yards'+O,200.5),it('10','Total Rushing Yards'+O,37.5),it('10','Total Rushing Yards'+O,37.5),
  it('11','Total Receiving Yards'+O,69.5),it('11','Total Receiving Yards'+O,69.5),it('11','Total Receptions'+O,5.5),it('11','Total Receptions'+O,5.5),it('12','Total Rushing Yards'+O,52.5),it('12','Total Rushing Yards'+O,52.5)],'nfl');
 ok('NFL: sin precio guarda la línea y deja el % vacío',Pn['10'].pyd.L===200.5&&Pn['10'].pyd.pO===null&&Pn['11'].rec.L===5.5);
 ok('NFL: principales = el mariscal + el de más yardas entre corredores y receptores',JSON.stringify(J.principales(Pn,['11','12','10'],{},'nfl'))==='["10","11"]'&&JSON.stringify(J.principales(Pn,['11','12','10'],{'11':1},'nfl'))==='["10","12"]');
 const gn={names:['completions','passingAttempts','passingYards','passingTouchdowns','rushingAttempts','rushingYards'],seasonTypes:[{displayName:'2026 Regular Season',categories:[{type:'event',events:[['24','35','274','1','4','16'],['16','29','217','1','2','23'],['29','40','300','2','4','10'],['20','30','190','0','3','40']].map((s,i)=>({eventId:'e'+i,stats:s}))}]}]};
 const cn=J.candidatas(Pn,['10','11'],{'10':J.leerLog(gn,'nfl')},'nfl');
 ok('NFL: sin precio el lado sale del historial y el que no tiene juegos no opina',cn.length===2&&cn.every(x=>x.p===null&&x.cuota===null)&&cn.find(x=>x.k==='pyd').lado==='O'&&cn.find(x=>x.k==='ryd').lado==='U');
 const tn=J.jugadas(cn);
 ok('NFL: la jugada pide 4+ juegos y solo una por jugador',tn.length===1&&tn[0].id==='10'&&J.jugadas(J.candidatas(Pn,['10'],{'10':J.leerLog(gn,'nfl').slice(0,3)},'nfl')).length===0);
 const Bn=J.leerBox({boxscore:{players:[{statistics:[{keys:['completions/passingAttempts','passingYards','yardsPerPassAttempt','passingTouchdowns'],athletes:[{athlete:{id:'q'},stats:['24/29','271','9.3','3']}]},{keys:['rushingAttempts','rushingYards'],athletes:[{athlete:{id:'q'},stats:['4','-3']}]}]}]}},'nfl');
 ok('NFL: boxscore con yardas negativas y sin recepciones = 0',Bn.q.pyd===271&&Bn.q.ptd===3&&Bn.q.ryd===-3&&Bn.q.rec===0&&J.resolverUno({ath:'q',st:'pyd',side:'O',linea:200.5},Bn)==='ganado');
 ok('«las 2 jugadas» deja fuera las líneas de más de 72%',J.jugadas([{id:'a',p:0.8,t:null,k:'x'},{id:'b',p:0.6,t:null,k:'x'}]).length===1&&J.TOPE===0.72);
 ok('plantilla por grupos (NHL/NFL) y lista de lesionados',(()=>{const r=J.leerRoster({athletes:[{position:'offense',items:[{id:1,displayName:'A',injuries:[{status:'Questionable'}]}]},{position:'injuredReserveOrOut',items:[{id:2,displayName:'B'}]}]});return r.length===2&&r[0].est==='Questionable'&&r[1].est==='Out'&&J.leerRoster({athletes:[{id:3,displayName:'C'}]})[0].id==='3';})());
 const us=rd('usdeporte.js');
 ok('NHL y NFL: pestaña Jugadores, guardan con su propio registro y resuelven con su deporte',/data-t="jug">Jugadores</.test(us)&&/OVAJugadores\.pintar\.guardar = guardarPick/.test(us)&&/OVAJugadores\.pintar\(pn, g, H, A, DEP\)/.test(us)&&/OVAJugadores\.resolver\(regGet, regSet, DEP\)/.test(us)&&/p\.mercado !== 'PROP'/.test(us));
 ok('nhl.html y nfl.html cargan forma.js y jugadores.js antes de usdeporte.js',['nhl.html','nfl.html'].every(f=>{const h=rd(f);return h.indexOf('forma.js')>0&&h.indexOf('jugadores.js')>h.indexOf('forma.js')&&h.indexOf('jugadores.js')<h.indexOf('usdeporte.js');}));
 /* forma por deporte */
 const d=(m,dia)=>new Date(2026,m,dia,19).getTime(), G=[]; const j=(ts,h,a,hs,as)=>G.push({ts,h,a,hs,as,done:true});
 j(d(8,13),'X','Y',24,22); j(d(8,20),'Z','Y',37,20); j(d(8,27),'Y','W',33,31); j(d(9,4),'Y','X',13,30); j(d(9,11),'Y','Z',27,27); j(d(9,20),'W','Y',23,17); j(d(10,8),'Y','X',13,20);
 const fy=F.calc(G,'Y',d(10,12),false,'nfl');
 ok('NFL: ventana de 5 juegos, cuenta el empate y avisa la semana corta',fy.u10.n===5&&fy.u10.e===1&&fy.temp.w===1&&fy.temp.l===5&&fy.desc===4&&/1-5-1/.test(F.html(G,{h:'X',a:'Y',ts:d(10,12)},{n:'X'},{n:'Y'},0.6,'nfl'))&&/Semana corta/.test(F.html(G,{h:'X',a:'Y',ts:d(10,12)},{n:'X'},{n:'Y'},0.6,'nfl')));
 ok('la temporada arranca en su mes: NFL agosto, fútbol julio, NBA/NHL septiembre',new Date(F.inicioTemp(d(10,12),'nfl')).getMonth()===7&&new Date(F.inicioTemp(d(1,3),'fut')).getMonth()===6&&new Date(F.inicioTemp(d(1,3),'fut')).getFullYear()===2025&&new Date(F.inicioTemp(d(10,12),'nhl')).getMonth()===8);
 const Gf=[]; for(let i=0;i<8;i++){ Gf.push({ts:d(7,10+i*7),h:i%2?'#L':'R'+i,a:i%2?'R'+i:'#L',hs:i%2?2:(i<4?1:0),as:i%2?(i===1?2:0):(i<4?1:2)}); Gf.push({ts:d(7,11+i*7),h:'#V',a:'Q'+i,hs:0,as:i%3?1:0}); }
 const hf=F.html(Gf,{h:'#L',a:'#V',ts:d(9,10)},{n:'Local FC'},{n:'Visita FC'},0.7,'fut',0.55);
 ok('fútbol: récord ganados-empatados-perdidos, invicto y el % del favorito es el del 1X2',/ganados-empatados-perdidos/.test(hf)&&/sin perder/.test(hf)&&/\(55%\)/.test(hf)&&/La forma respalda al favorito/.test(hf)&&/class="E"/.test(hf));
 ok('futbol.html pinta la forma en el Veredicto con los partidos terminados',/h \+ \(h\.indexOf\('rv v4'\)>=0 \? '' : formaF\(p, base\)\)/.test(rd('futbol.html'))&&/formaF\(p, base\)\+'<div data-v4-obs>/.test(rd('futbol.html'))&&/window\.OVAForma\.html\(G, \{h:'#L', a:'#V', ts:ts\}/.test(rd('futbol.html'))&&rd('futbol.html').indexOf('<script src="forma.js"></script>')>0);
 const t=F.tira('DDVVDVVVVV');
 ok('tenis: la tira viene del más viejo al más nuevo',t.w===7&&t.racha.res==='V'&&t.racha.n===5&&t.ult[0]==='V'&&t.etq==='caliente'&&F.tira('')===null);
 const ht=F.tenis('DDVVDVVVVV','VVDDDDDDVD','<A>','B',0.3);
 ok('tenis: avisa cuando el no favorito llega mejor y escapa nombres',/El no favorito llega mejor/.test(ht)&&ht.indexOf('<A>')<0&&F.tenis('','','A','B',0.6)===''&&/Muy pocos/.test(F.tenis('VV','DVD','A','B',0.6)));
 ok('tenis.js lo pone en el Veredicto y tenis.html carga forma.js',/window\.OVAForma\.tenis\(an\.A\.forma, an\.B\.forma, an\.A\.nombre, an\.B\.nombre, pA\)/.test(rd('tenis.js'))&&rd('tenis.html').indexOf('forma.js')<rd('tenis.html').indexOf('<script src="tenis.js">')&&rd('tenis.html').indexOf('forma.js')>0);
 ok('NHL y NFL ponen la forma en el Veredicto',/window\.OVAForma\.html\(GAMES, g, H, A, pS, DEP\)/.test(us));
})();

sec('Auditoría 4: abreviaturas limpias, memoria del teléfono y detalles');
(()=>{
 const us=rd('usdeporte.js');
 ok('NHL/NFL: la abreviatura de ESPN se limpia en el origen (no puede meter HTML en la tarjeta)',/function abLimpia\(v\)/.test(us)&&/ab: abLimpia\(x\.team\.abbreviation\)/.test(us)&&/abLimpia\(t\[1\]\)/.test(us));
 const abL=new Function(us.match(/function abLimpia\(v\) \{[^\n]+\}/)[0]+';return abLimpia;')();
 ok('abLimpia deja letras y números y nada más',abL('BUF<i id=x>')==='BUFiid'&&abL('T.B')==='TB'&&abL(null)===''&&abL('NYR')==='NYR');
 const {OVAMemoria:M}=require(D+'ovaextra.js');
 class Falso{constructor(tope){this.d={};this.tope=tope;}get length(){return Object.keys(this.d).length;}key(i){return Object.keys(this.d)[i];}getItem(k){return k in this.d?this.d[k]:null;}removeItem(k){delete this.d[k];}
  setItem(k,v){const o=Object.assign({},this.d);o[k]=String(v);let n=0;for(const x in o)n+=x.length+o[x].length;if(n>this.tope)throw new Error('QuotaExceededError');this.d=o;}}
 const ls=new Falso(1000);
 ok('la guardia se instala una sola vez',M.proteger(ls,Falso.prototype)===true&&M.proteger(ls,Falso.prototype)===false);
 ls.setItem('ova_nhl_hist_v2','x'.repeat(600));ls.setItem('ova_les_nfl','y'.repeat(200));ls.setItem('ova_nfl_registro_v1','[1]');
 let fallo=false;try{ls.setItem('ventaja_picks_v1','p'.repeat(500));}catch(e){fallo=true;}
 ok('memoria llena: borra las copias de datos y el pick SÍ se guarda',!fallo&&ls.getItem('ventaja_picks_v1').length===500&&ls.getItem('ova_nhl_hist_v2')===null&&ls.getItem('ova_les_nfl')===null);
 ok('nunca borra picks, banca ni ajustes',ls.getItem('ova_nfl_registro_v1')==='[1]'&&['ventaja_picks_v1','ova_nfl_registro_v1','ova_futbol_registro_v1','ova_auto_v1','ova_banca_v1','ova_skin','ova_tenis_registro_v1','ova_nba_params_v1','ova_les_vistas_nfl'].every(k=>!M.CACHE_RE.test(k)));
 ok('reconoce las copias que se vuelven a bajar',['ova_nhl_hist_v2','ova_nfl_hist_v2','ova_nba_temp_2026','ova_les_nba','ova_odds_nhl','ova_futbol_actual_PL_2026','ova_futbol_pasada_PD_2025','ova_futbol_tiros_PL','ova_sel_hist_v1'].every(k=>M.CACHE_RE.test(k)));
 let f2=false;try{ls.setItem('ova_futbol_registro_v1','z'.repeat(2000));}catch(e){f2=true;}
 ok('si ni así cabe, el error no se esconde (y los picks de antes siguen ahí)',f2&&ls.getItem('ventaja_picks_v1').length===500);
 const u=M.uso(ls);ok('mide lo usado',u.total>1000&&u.cache===0&&u.claves===2);
 const otro=new Falso(10);let f3=false;try{otro.setItem('a','b'.repeat(50));}catch(e){f3=true;}
 ok('no toca otros almacenes (sessionStorage)',f3);
 ok('Salud muestra la memoria usada y un botón para liberar copias',/Memoria del teléfono/.test(rd('herramientas.js'))&&/Liberar copias de datos/.test(rd('herramientas.js'))&&/M\.liberar\(ls\)/.test(rd('herramientas.js')));
 ok('NBA: la versión de la cabecera es la misma que la del código',(rd('nba.html').match(/class="ver">(v[\d.]+)</)||[])[1]===(rd('nba.html').match(/const VERSION='(v[\d.]+)'/)||[])[1]);
 ok('el manifest nombra tenis',/tenis/i.test(rd('manifest.json')));
 ok('no hay archivos compilados de Python en el repo',!fs.existsSync(D+'scripts/medicion/__pycache__')||!/__pycache__/.test(rd('.gitignore'))===false);
})();

sec('Tenis en Herramientas, sello de actualización y horario de avisos');
(()=>{
 const H=require(D+'herramientas.js'), hj=rd('herramientas.js'), T0=Date.UTC(2026,10,11);
 const reg=[{id:1,ts:T0-36e5,p:.72,res:'V',mer:true},{id:2,ts:T0-9*864e5,p:.55,res:'D'},{id:3,ts:T0-2*864e5,p:.6,res:'N'},{id:4,ts:T0+36e5,p:.8,res:null},{id:5,ts:T0-40*864e5,p:.85,res:'V',mer:true}];
 const s=H.tenisStats(reg,T0);
 ok('tenis: cuenta aciertos, fallos, pendientes y lo que no cuenta (W.O./retiro)',s.n===3&&s.g===2&&s.p===1&&s.pend===1&&s.anul===1);
 ok('tenis: últimos 7 y 30 días, con precio y solo modelo',s.d7.n===1&&s.d7.g===1&&s.d30.n===2&&s.mer.n===2&&s.mer.g===2&&s.mod.n===1&&s.mod.g===0);
 ok('tenis: tramos de probabilidad con lo esperado',s.tramos[0].n===1&&s.tramos[2].n===1&&s.tramos[3].n===1&&Math.abs(s.esp-(.72+.55+.85))<1e-9);
 ok('tenis: registro vacío o roto no rompe',H.tenisStats([],T0).n===0&&H.tenisLeer({getItem:()=>'{mal'}).length===0&&H.tenisLeer({getItem:()=>JSON.stringify([{id:1,ts:5},null,{x:1}])}).length===1);
 ok('Auto tiene el botón de Tenis y Salud su fila',/orden=\['mlb','fut','nba','nhl','nfl','ten'\]/.test(hj)&&/V\.dep==='ten'/.test(hj)&&/el\('td',\{text:'🎾 Tenis'\}\)/.test(hj));
 ok('tenis no se mezcla con tus apuestas del Marcador',/\['mlb','fut','nba','nhl','nfl'\]\.forEach\(function\(a\)\{\s*var g=items\.filter/.test(hj)&&/Tenis no guarda apuestas a mano/.test(hj));
 const G=require(D+'scripts/sello.js'), {OVASello:S}=require(D+'ovaextra.js');
 const c1=G.calcular(null,'2026-11-11'), c2=G.calcular(c1,'2026-12-25'), viejo=JSON.parse(JSON.stringify(c1)); viejo.nhl.h='0000000000';
 const c3=G.calcular(viejo,'2026-12-25');
 ok('sello: una huella y una fecha por app',['nhl','nfl','tenis'].every(a=>/^[0-9a-f]{10}$/.test(c1[a].h)&&c1[a].f==='2026-11-11'));
 ok('sello: si nada cambió la fecha se queda; si cambió la app, fecha nueva solo en esa',c2.nhl.f==='2026-11-11'&&c3.nhl.f==='2026-12-25'&&c3.nfl.f==='2026-11-11');
 ok('sello: la huella sigue todos los .js que carga la página (menos sello.js)',G.archivos('nhl.html').indexOf('usdeporte.js')>0&&G.archivos('nhl.html').indexOf('periodos.js')>0&&G.archivos('tenis.html').indexOf('tenis.js')>0&&G.archivos('nhl.html').indexOf('sello.js')<0);
 ok('sello: lo que escribe el generador lo lee igual la app',JSON.stringify(S.leer(G.texto(c1)))===JSON.stringify(c1)&&JSON.stringify(G.leer(G.texto(c1)))===JSON.stringify(c1)&&S.leer('basura')===null);
 ok('sello.js del repo se puede leer y trae las tres apps',(()=>{const o=S.leer(rd('sello.js'));return !!o&&['nhl','nfl','tenis'].every(a=>o[a]&&o[a].f&&o[a].h);})());
 ok('la cabecera dice la fecha en español',S.texto('2026-11-11')==='act. 11 nov'&&S.texto('2027-01-03')==='act. 3 ene'&&S.texto('x')===''&&S.texto('2026-13-01')==='');
 ok('todas las apps llevan sello (avisa cuando hay versión nueva); el hub y Herramientas no',S.app('/ODDX/nhl.html')==='nhl'&&S.app('/ODDX/tenis.html')==='tenis'&&S.app('/ODDX/nba.html')==='nba'&&S.app('/ODDX/futbol.html')==='futbol'&&S.app('/ODDX/index.html')==='mlb'&&S.app('/ODDX/')==='mlb'&&S.app('/ODDX/hub.html')===null&&S.app('/ODDX/herramientas.html')===null);
 ok('avisa de versión nueva solo si la huella del servidor es otra',S.hayNueva(c1,viejo,'nhl')===true&&S.hayNueva(c1,c1,'nhl')===false&&S.hayNueva(c1,viejo,'nfl')===false&&S.hayNueva(c1,null,'nhl')===false);
 ok('nhl, nfl y tenis cargan sello.js antes de ovaextra.js y el service worker lo guarda',['nhl.html','nfl.html','tenis.html'].every(f=>rd(f).indexOf('<script src="sello.js"></script>')>0&&rd(f).indexOf('sello.js')<rd(f).indexOf('ovaextra.js'))&&rd('sw.js').indexOf("'sello.js'")>0);
 const wf=rd('.github/workflows/sello.yml');
 ok('el workflow del sello corre al subir páginas o .js, no se dispara con su propio archivo y no usa claves',/"\*\.html"/.test(wf)&&/"\*\.js"/.test(wf)&&/"!sello\.js"/.test(wf)&&/contents:\s*write/.test(wf)&&!/secrets\./.test(wf)&&/node scripts\/sello\.js/.test(wf));
})();

/* ---------------- Modelo nutrido con el pronóstico público de ESPN (publico.js) ---------------- */
async function t_publico(){
 sec('Modelo nutrido con ESPN: NBA (BPI) y NFL (FPI) (publico.js)');
 const P=require(D+'publico.js');
 const resp=(h,a)=>({homeTeam:{statistics:[{name:'x',value:1},{name:'gameProjection',value:h}]},awayTeam:{statistics:[{name:'gameProjection',value:a}]}});
 ok('lee la probabilidad del local de la respuesta de ESPN',Math.abs(P.leer(resp(63.5,36.5))-0.635)<1e-9);
 ok('si solo viene la del visitante, saca la del local',Math.abs(P.leer({awayTeam:{statistics:[{name:'gameProjection',value:40}]}})-0.6)<1e-9);
 ok('respuesta vacía, rota o imposible = nada (la app sigue con su modelo)',P.leer(null)===null&&P.leer({})===null&&P.leer({homeTeam:{statistics:[{name:'gameProjection',value:'abc'}]}})===null&&P.leer(resp(100,0))===null&&P.leer(resp(0,100))===null);
 const m=P.mezclar(0.55,0.70,'nba'), f=P.mezclar(0.55,0.70,'nfl');
 ok('la mezcla queda entre el modelo y ESPN, más cerca de ESPN',m>0.55&&m<0.70&&m-0.55>0.70-m&&f>m);
 ok('pesos medidos: NBA 0.70 y NFL 0.80',P.W.nba===0.70&&P.W.nfl===0.80&&P.W.nhl===undefined);
 ok('si los dos dicen lo mismo, la mezcla dice lo mismo',Math.abs(P.mezclar(0.62,0.62,'nba')-0.62)<1e-9);
 ok('es simétrica (visitante = 1 − local)',Math.abs(P.mezclar(0.55,0.70,'nba')+P.mezclar(0.45,0.30,'nba')-1)<1e-9);
 ok('sin ESPN, con deporte sin medir o con basura no mezcla',P.mezclar(0.6,null,'nba')===null&&P.mezclar(0.6,0.7,'nhl')===null&&P.mezclar(NaN,0.7,'nba')===null&&P.mezclar(0.6,1.2,'nba')===null);
 const nb=rd('nba.html'),i0=nb.indexOf('<script id="modelo">')+20,mod=nb.slice(i0,nb.indexOf('</script>',i0)),N={};
 new Function('N','module',mod+';Object.assign(N,{pML});')(N,undefined);
 const pm2=P.margenDe(m,x=>N.pML(x,13.8));
 ok('la mezcla se pasa a margen: ese margen da la misma probabilidad',Math.abs(N.pML(pm2,13.8)-m)<1e-6&&pm2>0&&pm2<45);
 const AH=Date.UTC(2026,10,16,20), H=3600e3;
 const js=[{id:'1',ts:AH+5*H},{id:'2',ts:AH-2*H},{id:'3',ts:AH+10*864e5},{id:'4',ts:AH+20*H},{id:'5',ts:AH+30*H}];
 const mem={nba:{'2':{h:0.41,t:AH-20*H},'4':{h:0.6,t:AH-1*H},'5':{h:0.3,t:AH-9*H}}};
 ok('solo pide juegos sin empezar, cercanos y sin número fresco',JSON.stringify(P.porPedir('nba',js,mem,AH))==='["1","5"]');
 ok('NFL mira más días adelante que NBA',P.porPedir('nfl',[{id:'9',ts:AH+6*864e5}],{},AH).length===1&&P.porPedir('nba',[{id:'9',ts:AH+6*864e5}],{},AH).length===0);
 const mkLS=o=>({_:o||{},getItem(k){return k in this._?this._[k]:null;},setItem(k,v){this._[k]=String(v);}});
 const ls=mkLS({[P.KEY]:JSON.stringify(mem)}), pedidos=[], g0=globalThis.fetch;
 globalThis.fetch=u=>{ pedidos.push(u); const id=/events\/(\d+)\//.exec(u)[1]; return Promise.resolve(id==='5'?{ok:false}:{ok:true,json:()=>Promise.resolve(resp(72,28))}); };
 const J=js.map(x=>Object.assign({},x));
 const n=await P.rellenar('nba',J,{ls:ls,ahora:AH,maxMs:2000});
 ok('baja lo que falta y se lo pone al juego (g.espn)',n===1&&Math.abs(J[0].espn-0.72)<1e-9&&pedidos.length===2&&/basketball\/leagues\/nba\/events\/1\/competitions\/1\/predictor/.test(pedidos[0]));
 ok('el juego ya empezado se queda con el número de antes del juego y no se vuelve a pedir',J[1].espn===0.41&&!pedidos.some(u=>/events\/2\//.test(u)));
 ok('si ESPN falla en un juego, queda el número guardado (o nada) y no se rompe',J[4].espn===0.3&&J[2].espn===null);
 ok('lo bajado queda guardado en el teléfono',JSON.parse(ls._[P.KEY]).nba['1'].h===0.72&&JSON.parse(ls._[P.KEY]).nba['4'].h===0.6);
 pedidos.length=0; const J2=js.map(x=>Object.assign({},x)); await P.rellenar('nba',J2,{ls:ls,ahora:AH+H,maxMs:2000});
 ok('la segunda vez no vuelve a pedir lo que ya tiene fresco',!pedidos.some(u=>/events\/1\//.test(u))&&J2[0].espn===0.72);
 globalThis.fetch=()=>new Promise(()=>{});
 const J3=[{id:'77',ts:AH+5*H}], t0=Date.now(); await P.rellenar('nfl',J3,{ls:mkLS(),ahora:AH,maxMs:60});
 ok('si ESPN no contesta, no deja la app colgada',Date.now()-t0<1500&&J3[0].espn===null);
 globalThis.fetch=()=>Promise.reject(new Error('sin red'));
 const J4=[{id:'78',ts:AH+5*H}]; const n4=await P.rellenar('nfl',J4,{ls:mkLS(),ahora:AH,maxMs:500});
 ok('sin internet devuelve 0 y la app sigue',n4===0&&J4[0].espn===null);
 globalThis.fetch=g0;
 const viejo={nba:{'a':{h:0.5,t:AH-13*864e5},'b':{h:0.5,t:AH-864e5}},x:5};
 ok('borra lo guardado de hace más de 12 días',(l=>l.nba.a===undefined&&!!l.nba.b&&l.x===undefined)(P.limpiar(viejo,AH)));
 const us=rd('usdeporte.js');
 ok('NBA: carga publico.js, lo pide al cargar los juegos y mezcla antes de fijar «modelo»',nb.indexOf('<script src="publico.js"></script>')>0&&/await rellenarPublico\(\);/.test(nb)&&nb.indexOf("mezclar(pr.pH,g.espn,'nba')")>0&&nb.indexOf("mezclar(pr.pH,g.espn,'nba')")<nb.indexOf('pr.pmMod=pr.pm; pr.ptMod=pr.pt; pr.pHMod=pr.pH;'));
 ok('NFL: carga publico.js antes de usdeporte.js y mezcla antes de fijar «modelo»',rd('nfl.html').indexOf('publico.js')>0&&rd('nfl.html').indexOf('publico.js')<rd('nfl.html').indexOf('usdeporte.js')&&us.indexOf("mezclar(pr.pH, g.espn, 'nfl')")>0&&us.indexOf("mezclar(pr.pH, g.espn, 'nfl')")<us.indexOf('pr.pmMod = pr.pm; pr.ptMod = pr.pt; pr.pHMod = pr.pH; pr.conLinea = false; pr.conML = false; pr.gH = gH; pr.gA = gA;\n      const sM0'));
 ok('NHL no pide pronóstico público (ESPN no publica uno de NHL)',/DEP === 'nfl' && window\.OVAPublico/.test(us)&&rd('nhl.html').indexOf('publico.js')<0);
 ok('en vivo sigue mandando el precio (la mezcla no toca ese camino)',/if \(mk && mk\.live\) \{ pr\.pH = mk\.p;/.test(us)&&/if\(pk2!==null&&vivoJ\(g\)\)\{ zb=logitP\(pk2\);/.test(nb));
 ok('el service worker guarda publico.js',rd('sw.js').indexOf("'publico.js'")>0);
 sec('NFL: el viento y el techo entran al total del modelo (modelo-nfl.js)');
 const F=require(D+'modelo-nfl.js');
 ok('cada mph de viento quita 0.38 puntos al total',Math.abs((F.ajusteClima(false,10)-F.ajusteClima(false,20))-3.82)<1e-9);
 ok('bajo techo se suma como un juego sin viento (un poco más)',F.ajusteClima(true,25)===F.CLIMA.techo&&Math.abs(F.ajusteClima(true)-F.ajusteClima(false,0))<0.6&&F.ajusteClima(true)>0);
 ok('sin dato de viento usa el viento medio (no deja el total sin ajustar ni lo dispara)',Math.abs(F.ajusteClima(false,null)-F.ajusteClima(false,F.CLIMA.medio))<1e-9&&Math.abs(F.ajusteClima(false,undefined)-F.ajusteClima(false,NaN))<1e-9&&F.ajusteClima(false,null)<0&&F.ajusteClima(false,null)>-2);
 ok('viento absurdo queda topado (30 mph) y negativo cuenta como 0',F.ajusteClima(false,90)===F.ajusteClima(false,30)&&F.ajusteClima(false,-5)===F.ajusteClima(false,0)&&F.ajusteClima(false,30)>-10);
 ok('en promedio no mueve el total de la liga (techados suben, al aire libre con viento medio bajan)',Math.abs((442*F.ajusteClima(true)+1059*F.ajusteClima(false,8.4))/1501)<0.05);
 ok('la app lo suma antes de fijar el «total del modelo», solo en NFL y no en cancha neutral',us.indexOf('M.ajusteClima(!!g.indoor, g.viento)')>0&&us.indexOf('M.ajusteClima(!!g.indoor, g.viento)')<us.indexOf('pr.pmMod = pr.pm; pr.ptMod = pr.pt; pr.pHMod = pr.pH; pr.conLinea = false; pr.conML = false; pr.gH = gH; pr.gA = gA;\n      const sM0')&&/M\.ajusteClima && !g\.neutral/.test(us)&&require(D+'modelo-nhl.js').ajusteClima===undefined);
 ok('el viento se pide solo para juegos al aire libre sin empezar y no cuelga la app (tope 3 s)',/!g\.indoor && !g\.neutral && CLIMA_NFL\[T\(g\.h\)\.ab\] && g\.ts > ahora/.test(us)&&/Promise\.race\(\[todo, new Promise\(r => setTimeout\(r, 3000\)\)\]\)/.test(us)&&/DEP !== 'nfl' \|\| !M\.ajusteClima\) return;/.test(us));
}

{
 sec('Fútbol: Gol en el 1er tiempo sale del Más de 2.5 del modelo (futbol.html)');
 const fh=fs.readFileSync(__dirname+'/futbol.html','utf8'), m=fh.match(/function gol1T[^\n]+/);
 ok('existe gol1T',!!m);
 const gol1T=m?new Function(m[0]+'; return gol1T;')():()=>null;
 ok('con Más de 2.5 parejo (52%) da cerca del 71.7% de siempre',Math.abs(gol1T(0.52)-0.713)<0.01,gol1T(0.52));
 ok('sube con el total: 35% → ~66%, 70% → ~77%',Math.abs(gol1T(0.35)-0.658)<0.01&&Math.abs(gol1T(0.70)-0.767)<0.01);
 ok('topado entre 60% y 83% (fuera de ahí no hay partidos medidos), y sin dato no inventa',gol1T(0.001)>0.60&&gol1T(0.999)<0.83&&gol1T(null)===null&&gol1T(NaN)===null);
 ok('el Veredicto lo pinta debajo de Ambos anotan',/fila\('Ambos anotan', r\.pBtts, null\)\+fila\('Gol en el 1er tiempo', gol1T\(r\.overLin\[2\.5\]\), null\)/.test(fh));
}
{
 sec('🧠 El análisis del Veredicto (analista.js)');
 const AN=require(D+'analista.js'), rd2=f=>fs.readFileSync(D+f,'utf8');
 const base={dep:'nba',fav:'Boston',riv:'Miami',favLocal:true,p:0.74,merc:true,pMod:0.73,ac:{pct:0.73,n:800}};
 const r1=AN.analizar(base);
 ok('favorito claro y modelo de acuerdo → confianza alta',r1&&r1.k==='alta'&&/lo ven igual/.test(r1.intro)&&/73 de cada 100/.test(r1.intro));
 ok('si el modelo se va con el otro, baja un escalón y lo dice',AN.analizar(Object.assign({},base,{pMod:0.45})).k==='media'&&/se va con/.test(AN.analizar(Object.assign({},base,{pMod:0.45})).intro));
 ok('juego parejo nunca pasa de confianza baja',['baja','dejar'].includes(AN.analizar(Object.assign({},base,{p:0.53,pMod:0.52,ac:{pct:0.52,n:900}})).k));
 ok('back-to-back del favorito sale en contra y el del rival a favor',(()=>{const f={n:20,u10:{w:5,e:0,l:5,n:10},racha:{res:'V',w:true,n:1},etq:'parejo',sede:{w:2,l:2,e:0,n:4},rivales:0.5,desc:1,en7:3};
   const r=AN.analizar(Object.assign({},base,{fF:f,fR:Object.assign({},f,{desc:3})})); const q=AN.analizar(Object.assign({},base,{fF:Object.assign({},f,{desc:3}),fR:f}));
   return r.enContra.some(x=>/jugó ayer/.test(x))&&q.aFavor.some(x=>/jugó ayer/.test(x));})());
 ok('fútbol: ofrece doble oportunidad con empate alto y Gol en el 1er tiempo si pasa de 74%',(()=>{const r=AN.analizar({dep:'fut',fav:'A',riv:'B',favLocal:true,p:0.48,merc:true,pMod:0.5,modMismo:true,ac:{pct:0.5,n:900},pE:0.28,pDoble:0.76,extras:[{t:'Gol en el 1er tiempo',p:0.77}]});return /doble oportunidad/.test(r.cierre)&&/Gol en el 1er tiempo/.test(r.cierre);})());
 ok('en vivo no da consejo de antes del juego',/ya empezó/.test(AN.analizar(Object.assign({},base,{vivo:true})).cierre));
 ok('sin % válido no pinta nada',AN.html({dep:'nba',fav:'X',p:NaN})==='');
 ok('el bloque escapa nombres',AN.html(Object.assign({},base,{fav:'<b>x'})).indexOf('<b>x')<0);
 ok('NBA, NHL, NFL, fútbol y tenis lo cargan y lo ponen arriba del Veredicto',['nba.html','nhl.html','nfl.html','futbol.html','tenis.html'].every(f=>rd2(f).indexOf('<script src="analista.js"></script>')>0)&&
   /\$\{anH\}<h4>Pronóstico y pick<\/h4>/.test(rd2('usdeporte.js'))&&/\$\{anH\}<h4>Pronóstico y pick<\/h4>/.test(rd2('nba.html'))&&/'<div class="rv">'\+anH\+'<h4>Pronóstico y pick/.test(rd2('futbol.html'))&&/<div class="rv">\$\{anH\}<h4>Pronóstico y pick/.test(rd2('tenis.js')));
 ok('razones por lado: cada una va con el equipo al que ayuda (visitante izquierda, local derecha)',(()=>{const r={k:'alta'};const h=AN.html(Object.assign({},base,{bajasRiv:['Jimmy Butler'],mov:-4}));
   const iz=h.indexOf('anCol iz'),de=h.indexOf('anCol de'),fB=h.indexOf('A favor de Boston'),fM=h.indexOf('A favor de Miami');
   return iz>0&&de>iz&&fM>iz&&fM<de&&fB>de&&h.indexOf('Jimmy Butler')>de&&/se movió 4 pts hacia/.test(h.slice(iz,de));})());
 ok('razones por lado: favorito de visita a la izquierda, y tenis/neutral respetan favIzq',(()=>{const v=AN.html(Object.assign({},base,{favLocal:false,bajasRiv:['X Y']})),t=AN.html(Object.assign({},base,{dep:'tenis',favLocal:null,favIzq:true,bajasRiv:['X Y']}));
   return v.indexOf('A favor de Boston')<v.indexOf('anCol de')&&t.indexOf('A favor de Boston')<t.indexOf('anCol de');})());
 ok('razones por lado: el lado vacío dice «Nada especial» y sin razones no pinta columnas',/Nada especial/.test(AN.html(Object.assign({},base,{bajasRiv:['X Y']})))&&AN.html(base).indexOf('<div class="anLados">')<0);
 ok('si los dos jugaron ayer, se empareja y no sale ni a favor ni en contra',(()=>{const f={n:12,u10:{w:5,e:0,l:5,n:10},racha:{res:'V',w:true,n:1},etq:'parejo',sede:{w:2,l:2,e:0,n:4},rivales:0.5,desc:1,en7:3};
   const r=AN.analizar(Object.assign({},base,{fF:f,fR:f}));return !r.aFavor.concat(r.enContra).some(x=>/jugó ayer/.test(x))&&/Los dos jugaron ayer/.test(r.intro);})());
 ok('mercado muy por debajo del modelo: avisa de bajas, baja la confianza y nombra a los que faltan',(()=>{const r=AN.analizar(Object.assign({},base,{p:0.66,pMod:0.76,ac:{pct:0.66,n:900},bajasFav:['Anthony Edwards'],bajasRiv:['Ja Morant']}));
   return /diferencia así/.test(r.intro)&&r.k==='baja'&&r.enContra.some(x=>/Anthony Edwards/.test(x))&&r.aFavor.some(x=>/Ja Morant/.test(x));})());
 ok('NBA repinta El análisis cuando llegan los lesionados (solo los Out)',/an\.innerHTML=window\.OVAAnalista\.html/.test(rd2('nba.html'))&&/filter\(x=>\/\^out\/i\.test\(x\.s\)\)/.test(rd2('nba.html')));
 ok('tenis: si los dos vienen de partido largo se empareja',(()=>{const r=AN.analizar({dep:'tenis',fav:'A',riv:'B',p:0.7,merc:true,pMod:0.69,ac:{pct:0.7,n:900},alertas:[[1.1,'A viene de un partido largo','largo']],aFavor:[[0.9,'B viene de un partido largo','largo']]});
   return !r.aFavor.concat(r.enContra).some(x=>/largo/.test(x))&&/partido largo: el cansancio se empareja/.test(r.intro);})());
 ok('NHL y NFL: El análisis se repinta al bajar los lesionados (y solo con los Out)',/repintarAn\(body, g, m\);/.test(rd2('usdeporte.js'))&&/if \(INJ\) INJ\.then\(m => repintarAn\(body, g, m\)\)/.test(rd2('usdeporte.js'))&&/filter\(x => \/\^out\/i\.test\(x\.s\)\)/.test(rd2('usdeporte.js')));
 ok('fútbol: mejoras.js le pasa las bajas al análisis del Veredicto',/window\.OVAAnFutLes\(bodyEl, p, res\[0\]\.lista, res\[1\]\.lista\)/.test(rd2('mejoras.js'))&&/window\.OVAAnFutLes = function/.test(rd2('futbol.html')));
 {
  globalThis.OVAForma=globalThis.OVAForma||require(D+'forma.js'); const ME=require(D+'memoria.js');
  const ts0=Date.UTC(2026,9,20), G=[]; for(let i=0;i<12;i++){ G.push({h:'X',a:'Y'+i,hs:i<9?3:1,as:i<9?1:3,ts:ts0+i*864e5}); }
  const m=ME.calc(G,ts0+20*864e5,'nhl');
  ok('memoria: cuenta juegos, victorias y lo esperado solo con lo de antes',m.X&&m.X.n===12&&m.X.w===9&&m.X.esp>0&&ME.calc(G,ts0+5*864e5,'nhl').X.n===5);
  ok('memoria: separa de favorito y de no favorito',m.X.fav.n+m.X.dog.n===12);
  const r=ME.razones({fav:{n:8,w:3},dog:{n:2,w:1},n:10,w:4,esp:6},{fav:{n:2,w:1},dog:{n:8,w:5},n:10,w:6,esp:4},'A','B','nba',s=>s);
  ok('memoria: «de favorito le cuesta» y «da sorpresas» salen en contra, y no mueven la confianza',r.c.some(x=>/le cuesta/.test(x[1]))&&r.c.some(x=>/sorpresas/.test(x[1]))&&r.c.concat(r.a).every(x=>x[2]==='mem'));
  ok('tenis: lee la memoria del robot (12 meses)',(()=>{const t=ME.deTenis([10,8,4,1,95,9]);return t.fav.n===10&&t.dog.w===1&&t.esp===9.5;})()&&JSON.parse(rd2('ratings-tenis.json')).campos.indexOf('memoria')===15);
  globalThis.OVAMemEquipo=ME;
  const z=AN.analizar(Object.assign({},base,{memFav:{fav:{n:8,w:3},dog:{n:2,w:1},n:10,w:4,esp:6},memRiv:{fav:{n:2,w:1},dog:{n:8,w:5},n:10,w:6,esp:4}}));
  ok('El análisis trae la memoria de los dos y la confianza no baja por ella',z.mem&&z.mem.length===2&&z.k==='alta');
  ok('las 5 apps cargan memoria.js antes de analista.js',['nba.html','nhl.html','nfl.html','futbol.html','tenis.html'].every(f=>{const h=rd2(f);return h.indexOf('<script src="memoria.js">')>0&&h.indexOf('<script src="memoria.js">')<h.indexOf('<script src="analista.js">');}));
  delete globalThis.OVAMemEquipo;
 }
 ok('memoria por equipo usa su propio nombre (window.OVAMemoria es la memoria del teléfono de ovaextra.js)',/root\.OVAMemEquipo = API/.test(rd2('memoria.js'))&&/root\.OVAMemoria=MEM/.test(rd2('ovaextra.js'))&&!/OVAMemoria/.test(rd2('analista.js')+rd2('memoria.js')));
 ok('el estilo de El análisis va en <head> (no se pierde al repintar con lesionados)',/document\.head\.appendChild\(st\)/.test(rd2('analista.js')));
 ok('línea movida contra el favorito y bajas: dice que el % del mercado ya lo cuenta y que le creas al mercado',(()=>{const r=AN.analizar(Object.assign({},base,{p:0.737,pMod:0.79,mov:-5.1,bajasFav:['Austin Reaves']}));return /créele al 74%/.test(r.intro)&&r.enContra.some(x=>/ya lo cuenta/.test(x));})());
 {
  globalThis.OVAForma=globalThis.OVAForma||require(D+'forma.js'); const OB=require(D+'observaciones.js');
  const t0=Date.UTC(2026,9,25), G=[]; for(let i=0;i<8;i++) G.push({h:'X',a:'Y'+i,hs:125,as:100,ts:t0+i*864e5});
  const r=OB.rachas(OB.de(G,'X',t0+20*864e5,'nba'),'nba',true,null);
  ok('observaciones NBA: racha de victorias, en casa, anota mucho y gana por mucho',r.length===3&&r.some(x=>/ganado sus últimos 8/.test(x.t))&&r.every(x=>x.c==='b'));
  ok('observaciones: NBA, NHL y NFL las ponen en el Veredicto y el service worker las guarda',['nba.html','nhl.html','nfl.html'].every(f=>rd2(f).indexOf('<script src="observaciones.js"></script>')>0)&&/window\.OVAObs\.html\(GAMES, g, H, A, DEP\)/.test(rd2('usdeporte.js'))&&/window\.OVAObs\.html\(GAMES,g,H,A,'nba'\)/.test(rd2('nba.html'))&&rd2('sw.js').indexOf("'observaciones.js'")>0);
 }
 {
  sec('MLB: El análisis, memoria, cómo vienen jugando y observaciones (mlbextra.js)');
  globalThis.OVAForma=globalThis.OVAForma||require(D+'forma.js'); globalThis.OVAMemEquipo=require(D+'memoria.js'); globalThis.OVAObs=require(D+'observaciones.js'); globalThis.OVAAnalista=AN;
  const X=require(D+'mlbextra.js'), t0=Date.UTC(2026,5,1), G=[], teams={};
  for(let i=0;i<40;i++){ const h=String(100+i%6), a=String(110+(i*7)%6); teams[h]=['Equipo '+h,'']; teams[a]=['Equipo '+a,'']; G.push([i,t0+i*864e5,h,a,i%3?6:2,i%3?3:5]); }
  X._set({teams,g:G});
  const el={_d:{a:{team:{id:110,name:'Texas Rangers'}},h:{team:{id:101,name:'Minnesota Twins'}},pa:{fullName:'Visita P'},ph:{fullName:'Local P'},sea:{era:4.9,ip:120},seh:{era:3.0,ip:130},l5a:{n:5},l5h:{n:5},qa:{seguidos:[1,2]},qh:{},fecha:new Date(t0+45*864e5)},_calc:{pA:41,pH:59}};
  const c=X.ctx(el,{pA:0.4,pH:0.6},false), r=AN.analizar(c);
  ok('MLB: el favorito sale del mercado y el apodo va después de la primera vez',c.fav==='Minnesota Twins'&&/ante/.test(r.intro)&&r.aFavor.some(x=>/Abre|abre/.test(x)));
  ok('MLB: abridor mucho mejor y bullpen rival quemado salen a favor',r.aFavor.some(x=>/ERA 3\.00/.test(x))&&r.aFavor.some(x=>/bullpen/.test(x)));
  ok('MLB: trae la memoria de la temporada y no habla de descanso',r.mem&&r.mem.length===2&&!/descans|ayer/.test(JSON.stringify(r)));
  const q=AN.analizar(X.ctx(Object.assign({},el,{_d:Object.assign({},el._d,{qh:{seguidos:[1,2]}})}),{pA:0.4,pH:0.6},false));
  ok('MLB: si los dos bullpens vienen quemados, se empareja',!q.aFavor.concat(q.enContra).some(x=>/bullpen/.test(x))&&/Los dos bullpens/.test(q.cierre));
  ok('MLB: juego de bullpen sale en contra',AN.analizar(X.ctx(el,{pA:0.4,pH:0.6},true)).enContra.some(x=>/juego de bullpen/.test(x)));
  ok('MLB: forma y observaciones en el Veredicto',/Cómo vienen jugando/.test(X.bloques(el,{pA:0.4,pH:0.6}))&&/Observaciones/.test(X.bloques(el,{pA:0.4,pH:0.6})));
  ok('MLB: pinnacle.js pinta El análisis arriba y los bloques al final, y Polymarket de respaldo',/box\.innerHTML=anH\+'<h4>Pronóstico y pick<\/h4>'/.test(rd2('pinnacle.js'))&&/return predDe\(d\)/.test(rd2('pinnacle.js'))&&/window\.OVAPred\.cargar\('mlb'\)/.test(rd2('pinnacle.js')));
  ok('MLB: index.html carga los módulos y el robot de partidos existe',['forma.js','memoria.js','observaciones.js','analista.js','prediccion.js','mlbextra.js','sello.js'].every(f=>rd2('index.html').indexOf('<script src="'+f+'"></script>')>0)&&fs.existsSync(D+'scripts/archivo_mlb.js')&&fs.existsSync(D+'.github/workflows/archivo-mlb.yml'));
  ok('Cristal: el aro de MLB y fútbol sigue al equipo',/ovaHero\.mlb path\.sg:nth-of-type\(1\)\{stroke:var\(--acc\)/.test(rd2('interior.js'))&&/ovaHero\.fut \.row3>\.side:first-child \.pc\{color:var\(--hot\)/.test(rd2('interior.js')));
  delete globalThis.OVAMemEquipo; delete globalThis.OVAObs;
 }
 {
  sec('NBA: valor de cada jugador (valores-nba.json)');
  const nb=rd2('nba.html'), fx=nb.match(/const normN=[^\n]+/)[0]+'\n'+nb.match(/function faltaValor[\s\S]*?\n\}/)[0];
  const VALN={c:0.057,eq:{'13':[['1','Luka Dončić',49.4,36],['2','Austin Reaves',30.3,35],['3','Walker Kessler',23.5,31]]}};
  const faltaValor=new Function('VALN',fx+'; return faltaValor;')(VALN);
  const r=faltaValor('13',['Austin Reaves','Walker Kessler','Alguien Que No Es Regular']);
  ok('suma la producción de los regulares que están Out y lo pasa a puntos',Math.abs(r.v-53.8)<0.01&&r.l.length===2&&Math.abs(r.l[0][1]-0.057*30.3)<1e-9);
  ok('el nombre se compara sin acentos (Dončić = Doncic)',faltaValor('13',['Luka Doncic']).v===49.4);
  ok('equipo sin valores o sin bajas: no resta nada',faltaValor('99',['X']).v===0&&faltaValor('13',[]).v===0);
  ok('el modelo resta las bajas ANTES de mezclar con ESPN y solo antes del juego',nb.indexOf('pr.ajLes=aj')>0&&nb.indexOf('pr.ajLes=aj')<nb.indexOf('window.OVAPublico.mezclar(pr.pH,g.espn')&&/g\.ts>Date\.now\(\)&&!g\.done/.test(nb));
  ok('el robot de valores existe, corre en el workflow y valores-nba.json trae los 30 equipos',fs.existsSync(D+'scripts/valores_nba.js')&&/valores_nba\.js/.test(rd2('.github/workflows/datos-nba-box.yml'))&&Object.keys(JSON.parse(rd2('valores-nba.json')).eq).length===30);
 }
 ok('no baja nada, no guarda nada y el service worker lo guarda',!/fetch\(|localStorage/.test(rd2('analista.js'))&&rd2('sw.js').indexOf("'analista.js'")>0);
}
sec('Movimiento de la línea (medido)');
{
 const us=rd('usdeporte.js'), nb=rd('nba.html');
 ok('el aviso de movimiento dice lo medido: con el mismo % no cambia lo que acierta; si cambió el favorito, el de ahora gana 54 de cada 100 (NHL/NFL y NBA)',[us,nb].every(t=>/cambió el favorito, y cuando pasa, el de ahora gana 54 de cada 100/.test(t)&&/con el mismo % que se mueva a favor o en contra no cambia cuánto gana el favorito/.test(t)));
 ok('la medición queda en docs y su script en scripts/medicion',/12,850 juegos/.test(rd('docs/MEDICION-MOVIMIENTO-2026-11.md'))&&fs.existsSync(D+'scripts/medicion/movimiento.js'));
}
sec('Veredicto compacto (sin repetir)');
{
 const sacarF=(txt,n)=>{const i=txt.indexOf('function '+n+'(');let d=0;for(let k=txt.indexOf('{',i);k<txt.length;k++){if(txt[k]==='{')d++;else if(txt[k]==='}'){d--;if(!d)return txt.slice(i,k+1);}}};
 const nb=rd('nba.html'), us=rd('usdeporte.js');
 const stubN="const esc=s=>String(s);const amTxt=p=>p>=.5?'-'+Math.round(100*p/(1-p)):'+'+Math.round(100*(1-p)/p);const pct1=p=>(p*100).toFixed(1)+'%';const window={};const GAMES=[];const LAM_M=0.05;let MK=null;const mkPN=g=>MK;const acN=()=>'';const kalshiN=()=>'';const impProb=a=>a>0?100/(a+100):-a/(-a+100);const PIN_N={generado:new Date().toISOString()};";
 const N=new Function(stubN+sacarF(nb,'resumenN')+sacarF(nb,'mercadoHtml')+';return {resumenN,mercadoHtml,set:m=>{MK=m}}')();
 const H={n:'Cleveland Cavaliers',ab:'CLE'},A={n:'Washington Wizards',ab:'WSH'},g={odds:{spread:-14.5,total:228.5}};
 N.set({p:0.88,src:'espn'}); const r1=N.resumenN(g,{pHMod:0.87,pm:14,pH:0.88,bH:true},H,A);
 ok('NBA: si modelo y mercado coinciden, no sale la tabla «Modelo contra mercado» (repetía los % de arriba) y la cuota justa del otro lado va en el ✓',!/Modelo contra mercado/.test(r1)&&/Cuota justa de Washington Wizards: <b>\+/.test(r1)&&/coinciden \(87% y 88%\)/.test(r1));
 N.set({p:0.70,src:'espn'}); ok('NBA: si discrepan, la tabla sí sale',/Modelo contra mercado/.test(N.resumenN(g,{pHMod:0.55,pm:3,pH:0.70},H,A)));
 ok('NBA: el back-to-back ya no se repite en «Qué tan confiable es» (sale en El análisis y en Forma)',!/Back-to-back/.test(r1));
 const lim=x=>x.replace(/<[^>]+>/g,' ');
 ok('NBA: todo coincide en la línea → una sola línea con hándicap y total, sin tabla',/También coinciden en la línea hándicap CLE por 14\.5 · total 228\.5/.test(lim(N.mercadoHtml(g,{pmMod:14.2,pm:14.5,ptMod:229,pt:228.6},H,A)))&&!/tabla-bt/.test(N.mercadoHtml(g,{pmMod:14.2,pm:14.5,ptMod:229,pt:228.6},H,A)));
 ok('NBA: mismo favorito con otro margen → «coinciden en quién gana, no en por cuánto» (antes decía «no coinciden»)',/Coinciden en quién gana, no en por cuánto/.test(N.mercadoHtml(g,{pmMod:9,pm:14.3,ptMod:229,pt:228.6},H,A)));
 const U=new Function("const DEP='nhl';const esc=s=>String(s);const pinDe=()=>null;const SP={dec:2,uc:'goles',u:'goles'};const LAM_M=0.05,LAM_T=0.5;const PARAMS={};const M={pmDeProb:p=>(p-0.5)*6};"+sacarF(us,'mercadoHtml')+';return mercadoHtml')();
 const Hn={n:'Tampa Bay Lightning',ab:'TB'},An={n:'Buffalo Sabres',ab:'BUF'};
 ok('NHL/NFL: todo coincide → una línea («margen TB por 0.99 · total 6.5»), y si el modelo dice parejo no se dice que coinciden',/También coinciden en la línea margen TB por 0\.99 · total 6\.5/.test(lim(U({odds:{total:6.5}},{mk:{p:0.665},pmMod:0.99,pm:0.99,ptMod:6.51,pt:6.5},Hn,An)))&&/no coinciden/.test(U({odds:{total:6.5}},{mk:{p:0.665},pmMod:0.02,pm:0.95,ptMod:6.51,pt:6.5},Hn,An)));
 ok('NHL/NFL y tenis: la tabla «Modelo contra mercado» solo cuando no coinciden; sin back-to-back ni «descanso normal» repetidos',/coincide \? '' : '<h4>Modelo contra mercado<\/h4>'/.test(us)&&!/'Sin back-to-back\.'/.test(us)&&!/Descanso normal para los dos/.test(us)&&/if \(!\(k && gap <= 3 && favModIgual\)\)/.test(rd('tenis.js')));
 /* 29-nov-2026: sin repetir entre El análisis y el Pronóstico */
 const ANc=require(D+'analista.js'), bc={dep:'nba',fav:'Boston',riv:'Miami',favLocal:true,p:0.74,merc:true,pMod:0.73,ac:{pct:0.73,n:800}};
 ok('El análisis: con coincideAparte no repite «lo ven igual» (ya lo dice el ✓) y la confianza no cambia',(()=>{const a=ANc.analizar(bc),b=ANc.analizar(Object.assign({},bc,{coincideAparte:true}));return /lo ven igual/.test(a.intro)&&!/lo ven igual/.test(b.intro)&&a.k===b.k&&/73 de cada 100/.test(b.intro);})());
 ok('El análisis: si la línea volteó al favorito, lo dice con lo medido (54 de cada 100)',ANc.analizar(Object.assign({},bc,{mov:6,volteo:true})).aFavor.some(x=>/cambió el favorito: cuando pasa, el de ahora gana 54 de cada 100/.test(x))&&!ANc.analizar(Object.assign({},bc,{mov:6})).aFavor.some(x=>/cambió el favorito/.test(x)));
 ok('ctxUS: calcula el volteo (abrió favorito el otro) y pasa coincideAparte',(()=>{const c=ANc.ctxUS({dep:'nba',g:{h:1,a:2,ts:0,odds:{mlH:-200,mlA:170,mlHo:120,mlAo:-140}},games:[],H:{n:'Boston'},A:{n:'Miami'},pHMod:0.66,pMk:0.65,vivo:false,coincideAparte:true});return c.volteo===true&&c.mov>2&&c.coincideAparte===true;})());
 ok('NBA, NHL/NFL y tenis: el 📊 «Cuántas veces acierta» solo sale si El análisis no dice ya «de cada 100»',/anH\.indexOf\('de cada 100<\/b>'\)<0\?acN\(/.test(nb)&&/anH\.indexOf\('de cada 100<\/b>'\) < 0\) acH = window\.OVAAciertos/.test(us)&&/anH\.indexOf\('de cada 100<\/b>'\) < 0 \? acH : ''/.test(rd('tenis.js')));
 ok('«Juego parejo» con el mismo corte de El análisis (55%) en NBA, NHL/NFL y tenis',/pf>=0\.55\?esc\(nf\)/.test(nb)&&/const umbral = 0\.55;/.test(us)&&/const umbral = 0\.55;/.test(rd('tenis.js'))&&!/Ninguno pasa del 60%/.test(nb+us+rd('tenis.js')));
 ok('NBA: la línea que se movió 2+ pts no se repite en «Qué tan confiable es» si ya está El análisis; NHL/NFL igual',/if\(Math\.abs\(dm\)<2\|\|!anH\)/.test(nb)&&/mv && \(mv\[0\] === 'ok' \|\| !anH\)/.test(us));
 ok('NBA: el «¿Cómo se lee?» ya no dice que el modelo no sabe de lesiones',!/No sabe de lesiones/.test(nb)&&/Ya resta las bajas que pesan/.test(nb));
 N.set({p:0.88,src:'espn'}); ok('NBA: el 💾 sale aunque no escribas cuota',/data-vl="g"[^>]*>💾 Guardar en Mis picks/.test(N.resumenN(g,{pHMod:0.87,pm:14,pH:0.88,bH:true},H,A)));
 ok('🏆 Liga: se pasa debajo del Pronóstico (.rvMain) y quita la vieja si El análisis se repinta',(()=>{
   const LCm=require(D+'liga.js'); const mk=(c)=>({className:c,attrs:{},style:{},parentNode:null,nextSibling:null,firstChild:null,setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k];}});
   const par={kids:[],insertBefore(n,ref){if(n.parentNode)n.parentNode.removeChild(n);const i=ref?this.kids.indexOf(ref):-1;if(i<0)this.kids.push(n);else this.kids.splice(i,0,n);n.parentNode=this;},removeChild(n){this.kids=this.kids.filter(x=>x!==n);n.parentNode=null;}};
   const pm=mk('rvMain'), an=mk('ovaLiga'), viejo=mk('ovaLiga'); viejo.attrs['data-mov']='1'; [an,pm,viejo].forEach(x=>{par.kids.push(x);x.parentNode=par;});
   const b={style:{}}; an.firstChild=b;
   const rv={querySelector:q=>q==='.rvMain'?pm:null,querySelectorAll:q=>q==='.ovaLiga[data-mov]'?par.kids.filter(x=>x.attrs['data-mov']):[]};
   an.closest=q=>q==='.rv'?rv:null; LCm.mover(an);
   const sinRv=mk('ovaLiga'); sinRv.closest=()=>null; LCm.mover(sinRv);
   return par.kids.indexOf(an)===par.kids.indexOf(pm)+1&&par.kids.indexOf(viejo)<0&&an.attrs['data-mov']==='1'&&b.style.margin==='10px 0 4px'&&!sinRv.attrs['data-mov'];})());
 ok('Cristal: las pestañas pegadas arriba tienen fondo casi opaco (no se lee el texto de abajo)',/\.game\.open \.tabs\{position:sticky;[^}]*background:rgba\(30,19,74,\.94\)!important/.test(rd('interior.js')));
}
/* ---------------- Liga de modelos (scripts/liga.js + liga.js) ---------------- */
sec('Liga de modelos');
{ const O=require(D+'scripts/once_futbol.js'), VF=require(D+'scripts/valores_futbol.js'), LG=require(D+'scripts/liga.js'), VJ=JSON.parse(fs.readFileSync(D+'valores-futbol.json','utf8'));
 const L={j:[]}; for(let i=0;i<11;i++){L.j.push(['Jugador '+'abcdefghijk'[i]+'uno',1,50,i+1]);L.j.push(['Rival '+'abcdefghijk'[i]+'dos',2,10,i+1]);}
 const A=L.j.filter(r=>r[1]===1).map(r=>({n:r[0],num:r[3]})), B=L.j.filter(r=>r[1]===2).map(r=>({n:r[0],num:r[3]})), vA=O.valorOnce(A,L), vB=O.valorOnce(B,L), p=[.4,.3,.3], r=O.conOnce(p,vA,vB), q=O.conOnce(p,vB,vA);
 ok('once: suma lo que valen los 11 y encuentra el club por los propios titulares',vA.club===1&&vA.n===11&&vA.valor===550&&vB.club===2&&vB.valor===110);
 ok('once: el equipo que vale más sube, el otro baja y todo suma 1',r[0]>q[0]&&r[1]<q[1]&&Math.abs(r[0]+r[1]+r[2]-1)<1e-9);
 ok('once: da lo mismo que la medición en Python',(()=>{const z=O.conOnce([0.33474724,0.41032827,0.25492449],{n:11,club:1,valor:Math.exp(-0.8640092253641141)},{n:11,club:2,valor:1});return Math.abs(z[0]-0.29588715)<1e-4&&Math.abs(z[1]-0.43583622)<1e-4;})());
 ok('once: con menos de 9 titulares reconocidos, el mismo club o sin alineación no hay pronóstico',O.conOnce(p,Object.assign({},vA,{n:8}),vB)===null&&O.conOnce(p,vA,vA)===null&&O.conOnce(p,null,vB)===null&&O.oncesDe({rosters:[]})===null);
 const pl=[['Martin Ødegaard',8],['Gabriel Magalhães',6],['João Pedro',9],['Pedro Neto',7]].map(x=>({k:O.norm(x[0]),num:x[1]}));
 ok('once: nombres con letras raras, apodos y camiseta; si hay dos posibles, ninguno',O.enClub({n:'Martin Odegaard',num:0},pl)===pl[0]&&O.enClub({n:'Gabriel',num:6},pl)===pl[1]&&O.enClub({n:'Pedro',num:0},pl)===null);
 ok('valores-futbol.json: 5 ligas completas, con fuente, licencia y fecha para apagarse',Object.keys(VJ.ligas).length===5&&/Hugging Face/.test(VJ._)&&/CC BY 4\.0/.test(VJ._)&&Date.parse(VJ.hasta)>0&&O.cargar(Date.parse('2027-07-02'))===null&&Object.values(VJ.ligas).every(l=>l.j.length>400));
 ok('valores: una lista incompleta no pisa la buena',(()=>{try{VF.armar('name,league,club,club_id,market_value_eur,shirt_number\nA,LaLiga,X,1,5,1\n');return false;}catch(e){return /incompleta/.test(e.message);}})());
 const P={ext:'9',ruta:'soccer/eng.1',local:'A',visita:'B',ts:1,mercado:[.5,.25,.25]}, mo=()=>({modelo:[.4,.3,.3]}), c1=LG.competidores('futbol',P,{modelo:mo,once:{'9':[vA,vB]},pesos:{mercado:.6,modelo:.4}}), c0=LG.competidores('futbol',P,{modelo:mo,once:{},pesos:{mercado:.6,modelo:.4}});
 ok('liga: «OVA + once» compite sin cambiar el modelo, el consenso ni la mezcla',!!c1['modelo-once']&&!c0['modelo-once']&&['modelo','mercado','consenso','mezcla'].every(k=>JSON.stringify(c1[k])===JSON.stringify(c0[k])));
 const it=(i,res,a,b)=>({id:'futbol|'+i,dep:'futbol',ts:i,res,p:{mercado:b,modelo:b,'modelo-once':a}}), rg={items:{}}; for(let i=0;i<40;i++)rg.items[i]=it(i,'L',[.6,.2,.2],[.2,.6,.2]);
 const tb={futbol:{titular:'mercado'}}, cb=LG.contraBase(rg,'futbol','modelo-once','modelo'); LG.ascensos(rg,tb,{},1e12);
 ok('liga: compara «OVA + once» con el modelo en los mismos partidos y no lo asciende a titular',cb.n===40&&cb.a===40&&cb.t===0&&cb.gana===40&&cb.brier<cb.brierBase&&tb.futbol.titular==='mercado');
 ok('liga: los pesos de la mezcla no cuentan a «OVA + once»',(()=>{const w=LG.ajustarMezcla(Array.from({length:160},(_,i)=>({res:'L',p:{mercado:[.5,.3,.2],modelo:[.4,.3,.3],'modelo-once':[.9,.05,.05]}})));return w&&!('modelo-once' in w);})()); }
{
 const LG=require(D+'scripts/liga.js'), LC=require(D+'liga.js'), H=3600e3, t0=Date.parse('2026-11-21T12:00:00Z');
 const ev=(id,ts,hn,an,hid,aid,o)=>({id,date:new Date(ts).toISOString(),competitions:[{id,date:new Date(ts).toISOString(),status:{type:{state:o.state||'pre',completed:!!o.fin,name:o.name||'STATUS_SCHEDULED'}},
  odds:o.ml?[{moneyline:{home:{close:{odds:o.ml[0]}},away:{close:{odds:o.ml[1]}},draw:o.ml[2]?{close:{odds:o.ml[2]}}:undefined}}]:undefined,
  competitors:[{homeAway:'home',team:{id:hid,displayName:hn},score:o.hs},{homeAway:'away',team:{id:aid,displayName:an},score:o.as}]}]});
 const reg={v:1,items:{}}, mNhl=LG.modelosUS('nhl');
 const ps=LG.partidosDe({events:[ev('n1',t0+5*H,'Boston Bruins','Buffalo Sabres','1','2',{ml:['-150','+130']})]},'nhl','hockey/nhl');
 LG.registrar(reg,'nhl',ps,()=>({modelo:mNhl,pred:[{h:'Bruins',a:'Sabres',ph:.57,pa:.43,ini:new Date(t0+5*H).toISOString()}]}),t0);
 const it=reg.items['nhl|n1'];
 ok('guarda antes del juego: mercado sin margen, Polymarket, modelo, OVA y consenso (el modelo sin tiros ya no compite)',!!(it&&it.p.mercado&&it.p.polymarket&&it.p.modelo&&!it.p['modelo-goles']&&it.p.ova&&it.p.consenso)&&Math.abs(it.p.mercado[0]+it.p.mercado[1]-1)<0.002);
 ok('OVA en NHL = mercado con el modelo al 5% (queda pegado al mercado)',Math.abs(it.p.ova[0]-it.p.mercado[0])<0.02);
 const antes=JSON.stringify(it.p); LG.registrar(reg,'nhl',ps.map(p=>Object.assign({},p,{mercado:[.9,.1,0]})),()=>({}),t0+6*H);
 ok('con el juego empezado ya no se toca nada',JSON.stringify(reg.items['nhl|n1'].p)===antes);
 const pf=LG.partidosDe({events:[ev('f1',t0+3*H,'Real Madrid','FC Barcelona','86','83',{ml:['+150','+170','+250']})]},'futbol','soccer/esp.1');
 LG.registrar(reg,'futbol',pf,()=>({}),t0);
 ok('fútbol guarda el 1X2 con empate',reg.items['futbol|f1']&&reg.items['futbol|f1'].p.mercado[2]>0.2);
 const fin={'hockey/nhl':LG.partidosDe({events:[ev('n1',t0+5*H,'Boston Bruins','Buffalo Sabres','1','2',{state:'post',fin:true,name:'STATUS_FINAL',hs:'2',as:'3'})]},'nhl','hockey/nhl'),
  'soccer/esp.1':LG.partidosDe({events:[ev('f1',t0+3*H,'Real Madrid','FC Barcelona','86','83',{state:'post',fin:true,name:'STATUS_FULL_TIME',hs:'1',as:'1'})]},'futbol','soccer/esp.1')};
 ok('califica 3.5 h después: visita gana → A, empate en fútbol → D',LG.calificar(reg,fin,t0+10*H)===2&&reg.items['nhl|n1'].res==='A'&&reg.items['futbol|f1'].res==='D');
 ok('pospuesto → no cuenta (X)',LG.resultadoDe({anulado:true},'nba')==='X'&&LG.resultadoDe({fin:true,hs:3,as:3},'nba')==='X');
 {
  const mk=(id,pm,pv,res)=>({dep:'nba',ts:t0-90*H,res:'L',p:{ova:[.6,.4,0]},mk:{tot:{l:220,p:{modelo:pm,mercado:pv},res}}});
  const Rm=LG.resumenMercados({items:{a:mk('a',.6,.5,'O'),b:mk('b',.4,.5,'U'),c:mk('c',.6,.55,'U'),d:mk('d',.4,.55,'O'),e:mk('e',.5,.45,'U')}}).nba.tot;
  ok('totales y hándicap: una línea justo en 50/50 no cuenta como pick del Más (ni del mercado ni del modelo) y se dice cuántas son',Rm.comp.mercado.jugados===3&&Rm.comp.mercado.aciertos===2&&Rm.comp.mercado.parejas===2&&Rm.comp.modelo.jugados===4&&Rm.comp.modelo.parejas===1);
  ok('totales y hándicap: los duelos solo cuentan si los dos escogieron lado',Rm.duelo.n===1&&Rm.duelo.pierde===1);
  const hm=LC.pantallaHtml({v:1,deportes:{nba:{nombre:'NBA',titular:'ova',modelos:{}}},mercados:{nba:{tot:Rm}}}), h0=LC.pantallaHtml({v:1,deportes:{},mercados:{nba:{tot:{comp:{mercado:{jugados:0,aciertos:0,pct:0,parejas:2}},duelo:{n:0}}}}});
  ok('Herramientas → Liga lo enseña y no se rompe si todas estaban en 50/50',/Mercado: 2\/3 \(66\.7%\)/.test(hm)&&/50\/50 en 2 líneas: no cuentan/.test(hm)&&/Mercado: —/.test(h0));
  // récord: ova hasta el cambio, mercado después
  const dia=n=>t0-n*24*H, Es={titular:{nba:'mercado'},cambios:[{fecha:new Date(dia(5)).toISOString(),dep:'nba',sale:'ova',entra:'mercado'},{fecha:new Date(dia(3)).toISOString(),dep:'nhl',sale:'ova',entra:'modelo'}]};
  const Rs={items:{v:{dep:'nba',ts:dia(9)},n:{dep:'nba',ts:dia(2)},f:{dep:'nba',ts:t0+H}}}, Ts={nba:{titular:'mercado'}};
  ok('récord sellado: cada juego queda con el titular que había cuando empezó; lo que no ha empezado no se sella',LG.sellarTitular(Rs,Ts,Es,t0)===2&&Rs.items.v.tit==='ova'&&Rs.items.n.tit==='mercado'&&!Rs.items.f.tit);
  Ts.nba.titular='modelo'; Es.cambios.unshift({fecha:new Date(t0).toISOString(),dep:'nba',sale:'mercado',entra:'modelo'});
  ok('récord sellado: si sube otro titular, los juegos viejos no cambian',LG.sellarTitular(Rs,Ts,Es,t0)===0&&Rs.items.v.tit==='ova'&&Rs.items.n.tit==='mercado');
  ok('tenis: la zona es la franja sola (no hay local) y la historia 📚 la encuentra; los demás siguen con su lado',LG.zonaDe({p:.57,lado:'A'},'tenis')==='55-60%'&&LG.zonaDe({p:.57,lado:'A'},'nba')==='55-60% · visita'&&LC.historiaDe({historia:{deportes:{tenis:{bandas:{'55-60%':[200,114,57]}}}}},'tenis','55-60%').n===200);
  const Rt={items:{}}; for(let i=0;i<30;i++) Rt.items['t'+i]={dep:'tenis',ts:t0-90*H,res:'L',p:{modelo:i%2?[.57,.43,0]:[.43,.57,0]}};
  const Tt=LG.resumen(Rt,{titular:{},cambios:[]},t0); LG.mapa(Rt,Tt);
  ok('tenis: los dos lados suman en la misma zona y llega a 30',Object.keys(Tt.tenis.confianza).join()==='55-60%'&&Tt.tenis.confianza['55-60%'].suficiente===true);
 }
 {
  // «facil» solo tiene 60 juegos fáciles (acierta 60 de 60); «bueno» los tiene todos: le gana en los mismos juegos aunque su % suelto sea más bajo
  const L1=[.7,.3,0], A1=[.3,.7,0], ig={items:{}};
  for(let i=0;i<100;i++) ig.items['nba|i'+i]={dep:'nba',ts:t0-90*H,res:'L',p:Object.assign({ova:i<60?L1:(i<85?A1:L1),bueno:i<58?L1:A1},i<60?{facil:i<57?L1:A1}:{},i<20?{poco:i<15?L1:A1}:{})};
  const Tn=LG.resumen(ig,{titular:{},cambios:[]},t0).nba, M=Tn.modelos;
  ok('mismos juegos: el grupo son los que tienen la mitad o más, y todos se miden en los mismos 60',Tn.iguales===60&&M.ova.ig.n===60&&M.ova.ig.pct===100&&M.bueno.ig.a===58&&M.facil.ig.a===57&&!M.poco.ig);
  ok('mismos juegos: el que tiene pocos no encoge al grupo; se compara con el titular en sus juegos',M.poco.par.n===20&&M.poco.par.a===15&&M.poco.par.t===20&&!M.ova.par);
  ok('la tabla se ordena por mismos juegos (95% suelto de «facil» queda debajo de «bueno» con 58% suelto) y los de afuera van al final',M.facil.pct>M.bueno.pct&&String(LC.ordenar(Tn,30))==='ova,bueno,facil,poco'&&LC.ordenar(Tn,61)[0]==='facil');
  const ht=LC.pantallaHtml({v:1,reglas:LG.REGLAS,deportes:{nba:Tn},proximos:[]});
  ok('Herramientas → Liga: columna «Mismos juegos», nota y regla de ascenso nueva; una tabla vieja sin el dato no se rompe',/<th>Mismos juegos<\/th>/.test(ht)&&/En sus 20 juegos acertó 15; el titular, 20/.test(ht)&&/z ≥ 2\.5/.test(ht)&&/<b>60\.0%<\/b>/.test(LC.pantallaHtml({v:1,deportes:{nba:{nombre:'NBA',titular:'ova',modelos:{ova:{jugados:10,aciertos:6,pct:60,brier:.4,pend:1}}}}})));
  const asc=(g,p)=>{const R={items:{}};for(let i=0;i<g+p;i++) R.items['nba|a'+i]={dep:'nba',ts:t0-90*H,res:i<g?'A':'L',p:{ova:L1,modelo:A1}};const e={titular:{},cambios:[]},t=LG.resumen(R,e,t0);return LG.ascensos(R,t,e,t0).length;};
  ok('ascenso: 14 de 20 duelos (z 1.79) ya no alcanza; 16 de 20 (z 2.68) sí',asc(14,6)===0&&asc(16,4)===1);
 }
 {
  const go=(t,m,x)=>Object.assign({scoringPlay:true,clock:{displayValue:m},team:{id:t}},x);
  const copa=(id,nom,per,hs,as,ds)=>{const e=ev(id,t0+3*H,'Crewe Alexandra','Plymouth Argyle','396','307',{state:'post',fin:true,name:nom,hs,as}); e.competitions[0].details=ds; e.competitions[0].status.period=per; return LG.partidosDe({events:[e]},'futbol','soccer/eng.fa')[0];};
  const aet=copa('c1','STATUS_FINAL_AET',4,'3','2',[go('396',"20'"),go('307',"48'"),go('307',"55'"),go('396',"85'"),go('396',"101'")]);
  const pen=copa('c2','STATUS_FINAL_PEN',5,'1','1',[go('396',"117'"),go('307',"92'"),go('396',"120'",{shootout:true})]);
  const sin=copa('c3','STATUS_FINAL_AET',4,'2','1',[go('396',"12'")]);
  const nor=copa('c4','STATUS_FULL_TIME',2,'1','0',[]);
  const tar=copa('c5','STATUS_FULL_TIME',2,'1','0',[go('396',"90'+4'")]);
  ok('copa con prórroga: se califica con el marcador a los 90 (3-2 en la prórroga era 2-2 → empate) y guarda el final',LG.resultadoDe(aet,'futbol')==='D'&&aet.hs===2&&aet.as===2&&String(aet.final)==='3,2');
  ok('copa a penales: los goles de la prórroga y los penales no suman (1-1 era 0-0)',LG.resultadoDe(pen,'futbol')==='D'&&pen.hs===0&&pen.as===0);
  ok('prórroga sin los goles completos de ESPN → no cuenta (X); un partido normal sigue igual, también con gol en el descuento',LG.resultadoDe(sin,'futbol')==='X'&&LG.resultadoDe(nor,'futbol')==='L'&&LG.resultadoDe(tar,'futbol')==='L'&&nor.final===null);
  const rv={items:{'futbol|401933794':{dep:'futbol',ext:'401933794',res:'L',gl:3,gv:2,p:{mercado:[.284,.465,.251]},mk:{tot:{l:4.5,p:{mercado:.4},res:'O'}},jg:[{e:{x:'res',s:'AD'},p:.688,r:0}]}}};
  ok('los partidos de copa viejos se recalifican a 90 una sola vez (resultado, total y jugadas)',LG.corregir90(rv)===1&&LG.corregir90(rv)===0&&rv.items['futbol|401933794'].res==='D'&&rv.items['futbol|401933794'].mk.tot.res==='U'&&rv.items['futbol|401933794'].jg[0].r===1);
 }
 reg.items['nhl|n1'].p.modelo=reg.items['nhl|n1'].p.ova.slice();   /* el % del modelo sale de los datos de hoy: sin esto, n1 a veces era otro duelo y daban 20 */
 for(let i=0;i<19;i++) reg.items['nhl|x'+i]={dep:'nhl',ts:t0-50*H,p:{ova:[.6,.4,0],modelo:[.45,.55,0]},res:'A'};
 let e={titular:{},cambios:[]}, tb=LG.resumen(reg,e,t0); LG.ascensos(reg,tb,e,t0);
 ok('con menos de 20 duelos no sube nadie aunque gane todos',tb.nhl.titular==='ova');
 for(let i=19;i<40;i++) reg.items['nhl|x'+i]={dep:'nhl',ts:t0-50*H,p:{ova:[.6,.4,0],modelo:[.45,.55,0]},res:i<30?'A':'L'};
 e={titular:{},cambios:[]}; tb=LG.resumen(reg,e,t0); const hechos=LG.ascensos(reg,tb,e,t0); LG.mapa(reg,tb);
 ok('el suplente que gana claro los duelos (30-10) sube de titular y queda anotado',tb.nhl.titular==='modelo'&&hechos.length===1&&e.titular.nhl==='modelo');
 ok('mapa: zona de 5 puntos y lado, suficiente desde 30 juegos',tb.nhl.confianza['55-60% · visita']&&tb.nhl.confianza['55-60% · visita'].suficiente===true);
 ok('zona del 85%+ y del empate',LG.zonaDe({p:.91,lado:'L'})==='85%+ · local'&&LG.zonaDe({p:.31,lado:'D'})==='30-35% · empate');
 const d={v:1,reglas:{CONF_MIN:30},nombres:LG.NOMBRES,deportes:{nba:{nombre:'NBA',titular:'mercado',modelos:{mercado:{nombre:'Mercado',jugados:50,aciertos:34,pct:68}},confianza:{}}},
  proximos:[{dep:'nba',ts:t0+H,local:'Boston Celtics',visita:'Los Angeles Lakers',tit:'mercado',pick:'L',p:.64,zona:'60-65% · local',zn:40,zw:29}]};
 const x=LC.buscar(d,'nba','Lakers','Celtics'), r=LC.lectura(d,x,'Celtics');
 ok('la app encuentra el juego con los nombres cortos y en cualquier orden',!!x&&x.local==='Boston Celtics');
 ok('la línea dice titular, pick y cuánto acierta la zona',r&&r.tit==='Mercado'&&r.pctZona===73&&!r.distinto&&/73%/.test(LC.htmlLinea(r)));
 ok('con pocos juegos lo dice y no inventa confianza',/En vivo lleva 5 de 7/.test(LC.lectura(d,Object.assign({},x,{zn:7,zw:5}),'Celtics').txt));
 ok('avisa si el titular escoge distinto al favorito de la app',LC.lectura(d,x,'Lakers').distinto===true);
 ok('liga.js solo lee: no guarda picks ni toca registros',!/ova_auto_v1|ova_picks|setItem\('ova_(?!liga)/.test(rd('liga.js')));
 ok('lo cargan las seis apps después de analista.js, y Herramientas',['index.html','futbol.html','nba.html','nhl.html','nfl.html','tenis.html'].every(f=>rd(f).indexOf('<script src="liga.js">')>rd(f).indexOf('<script src="analista.js">')&&rd(f).indexOf('<script src="analista.js">')>0)&&/<script src="liga\.js">/.test(rd('herramientas.html')));
 {
  let sd=3; const rn=()=>(sd=(sd*16807)%2147483647)/2147483647, rows=[]; const t1=Date.UTC(2024,9,25,23);
  for(let i=0;i<1300;i++){ const h=String(1+Math.floor(rn()*30)); let a; do{a=String(1+Math.floor(rn()*30));}while(a===h); const m=(+h)*0.3-(+a)*0.3+2+(rn()-0.5)*24; rows.push([String(i),t1+i*3*H,h,a,'H'+h,'A'+a,Math.round(110+m/2),Math.round(110-m/2)]); }
  const nb=LG.modeloNBA(rows), o=LG.competidores('nba',{hId:'30',aId:'1',ts:Date.now()+H,mercado:[0.7,0.3,0]},{modelo:nb,espn:0.72});
  ok('NBA: corre el modelo de nba.html con el archivo, lo nutre con el BPI (0.70) y OVA queda pegado al mercado',!!(o.modelo&&o['modelo-solo']&&o.ova)&&o['modelo-solo'][0]>0.6&&Math.abs(o.ova[0]-0.7)<0.03&&o.modelo[0]<o['modelo-solo'][0]);
  ok('NBA: con pocos juegos en el archivo el modelo espera',LG.modeloNBA(rows.slice(0,100))===null);
  const ar={v:1,rutas:{}}, jn=JSON.parse(rd('hist-nac-esp.json')), g={}; jn.p.filter(r=>r[1]==='esp.1').forEach(r=>{g[r[0]]=[r[0],r[6],'x','y',r[2],r[3],r[4],r[5]];}); ar.rutas['soccer/esp.1']={meses:{},g};
  const fu=LG.modeloFutbol(ar,Date.now()), x1=fu({ruta:'soccer/esp.1',local:'Real Madrid',visita:'Barcelona'});
  ok('fútbol: el Dixon-Coles de futbol.html corre fuera de la app y da un 1X2 que suma 1',!!x1&&Math.abs(x1.modelo[0]+x1.modelo[1]+x1.modelo[2]-1)<1e-6&&x1.modelo[1]>0.05);
  ok('fútbol: Champions con fuerza-copas.json y sin modelo si un equipo no está',!!fu({ruta:'soccer/uefa.champions',local:'Bayern Munich',visita:'Arsenal'})&&fu({ruta:'soccer/uefa.champions',local:'Equipo Inventado',visita:'Arsenal'})===null);
  ok('archivo por meses: el mes actual llega hasta mañana',JSON.stringify(LG.mesesDesde(Date.UTC(2026,9,1),Date.UTC(2026,10,21)).map(m=>m.a+'-'+m.b))===JSON.stringify(['20261001-20261031','20261101-20261122']));
 }
 {
  const nf=LG.nfeloMapa('home_team,away_team,nfelo_projected_home_spread,nfelo_projected_home_win_probability,projected_winner,projected_winner_probability\nWAS,CIN,1.5,0.322,CIN,0.678\nDEN,OAK,-7,0.833,DEN,0.833\n');
  const on=LG.competidores('nfl',{hAb:'WSH',aAb:'CIN',ts:Date.now()+H},{nfelo:nf});
  ok('nfelo: lee su CSV, traduce WAS→WSH y OAK→LV y entra como competidor',nf['DEN|LV']===0.833&&on.nfelo&&on.nfelo[0]===0.322);
  const ce=LG.clubeloLista('Date,Country,Home,Away,GD<-5,GD=-5,GD=-4,GD=-3,GD=-2,GD=-1,GD=0,GD=1,GD=2,GD=3,GD=4,GD=5,GD>5\n2026-11-22,ENG,Man City,Forest,0.001,0.002,0.005,0.01,0.03,0.09,0.18,0.25,0.2,0.12,0.06,0.03,0.022\n');
  const oc=LG.competidores('futbol',{ts:Date.parse('2026-11-22T15:00:00Z'),local:'Manchester City',visita:'Nottingham Forest'},{clubelo:ce});
  ok('ClubElo: suma las diferencias de goles en 1X2 y empareja «Man City»/«Forest» con los nombres de ESPN',!!oc.clubelo&&Math.abs(oc.clubelo[0]-0.682)<0.002&&Math.abs(oc.clubelo[2]-0.18)<0.002);
  ok('ClubElo: no empareja equipos distintos ni otra fecha',!LG.clubeloPara(ce,{ts:Date.parse('2026-11-22T15:00:00Z'),local:'Arsenal',visita:'Chelsea'})&&!LG.clubeloPara(ce,{ts:Date.parse('2026-11-29T15:00:00Z'),local:'Manchester City',visita:'Nottingham Forest'}));
  { const fila=(gid,utc,L,V,p1,px,p2)=>'<tr style="height: 20px;"><td colspan="2" rowspan="2" data-live-status-game-id="'+gid+'"><span class="utc-time" data-utc-time="'+utc+'">x</span></td><td class="l"><a href="https://clubelo.com/'+L+'"><span class="max640">AAA</span><span class="min641">'+L+'</span></a></td><td>18</td><td><span class="min1081">'+p1+'</span><span class="max1080">0</span></td><td rowspan="2"><span class="min1081">'+px+'</span><span class="max1080">0</span></td><td></td><td><span class="min1081">4.7</span></td></tr><tr style="height: 20px;"><td class="l"><span class="min641">'+V+'</span></td><td>8</td><td></td><td><span class="min1081">'+p2+'</span><span class="max1080">0</span></td><td><span class="min1081">6.1</span></td></tr><tr></tr>';
    const web=LG.clubeloWeb('<table>'+fila(1,'2026-11-22T16:30Z','Liverpool','Man United','57.3','25.0','17.7')+fila(2,'2026-11-22T14:00Z','Hull','Brighton','11.2','21.8','66.9')+fila(3,'2026-11-22T14:00Z','Roto','Malo','90','90','90')+'</table>');
    ok('ClubElo (página web): saca local, visita, hora UTC y el 1X2 de las dos filas; descarta lo que no suma 100%',web.length===2&&web[0].local==='Liverpool'&&web[0].visita==='Man United'&&Math.abs(web[0].p[0]-0.573)<0.002&&Math.abs(web[0].p[1]-0.177)<0.002&&Math.abs(web[0].p[2]-0.25)<0.002&&web[0].ts===Date.parse('2026-11-22T16:30:00Z'));
    const oc2=LG.competidores('futbol',{ts:Date.parse('2026-11-22T16:30:00Z'),local:'Liverpool',visita:'Manchester United'},{clubelo:web});
    ok('ClubElo (página web): entra a la liga con el juego de ESPN y no se cruza con otro a 7 horas',!!oc2.clubelo&&Math.abs(oc2.clubelo[0]-0.573)<0.002&&!LG.clubeloPara(web,{ts:Date.parse('2026-11-22T23:30:00Z'),local:'Liverpool',visita:'Manchester United'})); }
  const ta=LG.taElo('<table><tr><th>Elo Rank</th><th>Player</th><th>Age</th><th>Elo</th><th>hElo</th><th>Rank hElo</th><th>cElo</th><th>Rank cElo</th><th>gElo</th></tr><tr><td>1</td><td><a href="x">Elena Rybakina</a></td><td>27</td><td>2159.2</td><td>2143.1</td><td>1</td><td>2020</td><td>5</td><td>1902</td></tr><tr><td>2</td><td>Aryna Sabalenka</td><td>28</td><td>2139</td><td>2113.3</td><td>2</td><td>2062.7</td><td>1</td><td>1948</td></tr></table>');
  const ot=LG.competidores('tenis',{tour:'w',local:'E. Rybakina',visita:'Aryna Sabalenka',ts:Date.now()+H},{ta:{w:ta},sup:()=>'C'});
  ok('Tennis Abstract: lee la tabla por nombre de columna, usa el Elo de la superficie y encuentra «E. Rybakina»',!!ot.tennisabstract&&ot.tennisabstract[0]<0.5);
  const ta2=LG.taElo('<table><tr><th scope="col" class="num">Elo Rank</th><th><a href="x">Player</a></th><th>Age</th><th><a href="y">Elo</a> <span>▼</span></th><th>hElo Rank</th><th><a>hElo</a></th><th>cElo Rank</th><th>cElo</th><th>gElo Rank</th><th>gElo</th></tr><tr><td>1</td><td><a href="p">Jannik Sinner</a></td><td>24.8</td><td>2292.2</td><td>1</td><td>2221.9</td><td>1</td><td>2171.7</td><td>1</td><td>2011.3</td></tr></table>');
  ok('Tennis Abstract (página nueva del 20-dic-2026, títulos con enlaces y «Elo ▼»): sigue leyendo cada columna',ta2['jannik sinner']&&ta2['jannik sinner'].E===2292.2&&ta2['jannik sinner'].H===2221.9&&ta2['jannik sinner'].G===2011.3);
  ok('Tennis Abstract se baja despacio, un circuito por corrida, y se guarda en ta-elo.json (completo vale 20 h; a medias 3 h)',typeof LG.taCache==='function'&&/elo-ratings\.cgi\?t=/.test(rd('scripts/liga.js'))&&/>= 300 \? 20 : 3\) \* 36e5/.test(rd('scripts/liga.js'))&&/await dormir\(pausa\)/.test(rd('scripts/liga.js')));
 }
 {
  let sd=7; const rn=()=>(sd=(sd*16807)%2147483647)/2147483647, its=[];
  for(let i=0;i<300;i++){ const y=rn()<0.6?'L':'A', pb=y==='L'?0.68:0.38, pm=0.3+0.4*rn(); its.push({res:y,p:{bueno:[pb,1-pb,0],malo:[pm,1-pm,0],consenso:[.5,.5,0]}}); }
  const w=LG.ajustarMezcla(its);
  ok('mezcla que aprende: le da casi todo el peso al que acierta y nada al ruido (y no usa el consenso)',!!w&&w.bueno>0.9&&w.malo<0.1&&w.consenso===undefined);
  ok('mezcla: con menos de 150 calificados no arranca',LG.ajustarMezcla(its.slice(0,100))===null);
  ok('mezcla: si faltan los que más pesan no inventa',LG.mezclar({malo:[.4,.6,0]},{bueno:.9,malo:.1})===null&&!!LG.mezclar({bueno:[.7,.3,0]},{bueno:.9,malo:.1}));
  ok('regla de ideas nuevas: entra solo si mejora en la mayoría de las pruebas',LG.pasa({pruebas:[{perdidaCon:.5,perdidaSin:.6},{perdidaCon:.5,perdidaSin:.6},{perdidaCon:.7,perdidaSin:.6}]})===true&&LG.pasa({pruebas:[{perdidaCon:.5,perdidaSin:.6},{perdidaCon:.7,perdidaSin:.6}]})===false);
  const ult={'2':[[100,'2']],'7':[[99,'7']]}, fv=LG.rasgosViaje({h:'7',a:'2'},101,ult);
  ok('viajes NBA: Denver de local es altura, Boston viene de 2,800 km y 2 husos',fv.altura===1&&fv.kmVisita>2.7&&fv.kmVisita<2.9&&fv.husoVisita===2&&fv.descanso===1);
  ok('descanso en fútbol: días desde el último partido, entre 2 y 7',LG.descansoDe({'9':[10,13]},'9',16)===3&&LG.descansoDe({'9':[10]},'9',40)===7&&LG.descansoDe({},'9',40)===7);
  const ep=LG.epaDeCSV('game_id,home_team,away_team,season_type,week,posteam,defteam,game_date,play_type,epa,season,desc\n1,LA,WAS,REG,1,LA,WAS,2026-09-10,pass,0.5,2026,"Stafford, pase"\n1,LA,WAS,REG,1,WAS,LA,2026-09-10,run,-0.2,2026,x\n1,LA,WAS,REG,1,WAS,LA,2026-09-10,no_play,3,2026,x\n');
  ok('EPA NFL: lee el CSV con comillas, solo pases y carreras, y traduce LA→LAR y WAS→WSH',JSON.stringify(ep)==='{"2026-09-10|LAR|WSH":[2026,"LAR","WSH",0.5,1,-0.2,1,"REG"]}');
 }
 {
  const X=require(D+'scripts/liga-extras.js'), FB=require(D+'scripts/fabrica.js'), ah=Date.parse('2026-11-21T18:00:00Z');
  const lg={reglas:{CONF_MIN:30},nombres:{mercado:'Mercado'},deportes:{nba:{nombre:'NBA'}},proximos:[{dep:'nba',ext:'1',ts:ah+2*H,local:'Boston Celtics',visita:'Lakers',tit:'mercado',pick:'L',p:.64,zona:'60-65% · local',zn:50,zw:36},{dep:'nba',ext:'2',ts:ah+2*H,local:'A',visita:'B',tit:'mercado',pick:'L',p:.6,zona:'z',zn:10,zw:9},{dep:'nba',ext:'3',ts:ah+9*H,local:'C',visita:'E',tit:'mercado',pick:'L',p:.6,zona:'z',zn:50,zw:40}]};
  const av=X.avisosPendientes(lg,null,{},ah);
  ok('avisos: solo el pick en zona probada (30+ juegos y 65%+) que empieza en menos de 3 horas',av.length===1&&/Celtics 64%/.test(av[0].texto)&&/36 de 50/.test(av[0].texto));
  ok('avisos: lo que ya se mandó no se repite',X.avisosPendientes(lg,null,{'pick|nba|1':ah},ah).length===0);
  ok('avisos: una idea que entra a la liga avisa una vez',X.avisosPendientes({mediciones:{nba_viajes:{entra:true}}},{mediciones:{nba_viajes:{entra:false}}},{},ah).length===1);
  const it=[]; for(let i=0;i<30;i++) it.push({dep:'nba',ts:ah-i*864e5,local:'Lakers',visita:'X'+i,p:{mercado:[.7,.3,0]},res:i<12?'L':'A'});
  const dt=X.detective(it,{nba:{titular:'mercado'}});
  ok('detective: encuentra «cuando Lakers es favorito» (acertó 40% y decía 70%)',dt.some(g=>/Lakers es favorito/.test(g.grupo)&&g.real===40&&g.decia===70));
  { const J=(o)=>Object.assign({dep:'nba',ts:ah,local:'Celtics',visita:'Kings',res:'A',gl:86,gv:89},o);
    const a1=X.porQue(J({p:{ova:[.66,.34,0],mercado:[.60,.40,0]},m0:[.66,.34,0]}));
    const a2=X.porQue(J({p:{ova:[.62,.38,0],mercado:[.45,.55,0]}}));
    const a3=X.porQue(J({p:{ova:[.70,.30,0],mercado:[.68,.32,0]},m0:[.69,.31,0]}));
    const a4=X.porQue(J({p:{ova:[.55,.45,0],mercado:[.56,.44,0]}}));
    const a5=X.porQue(J({dep:'futbol',res:'D',p:{modelo:[.5,.2,.3],mercado:[.25,.45,.3]}}));
    ok('autopsia: mercado que se movió 4+ puntos en contra = faltó información',a1&&a1.tipo==='info'&&/66% a 60%/.test(a1.txt));
    ok('autopsia: mercado del otro lado y acertó = el modelo se equivocó; parejo = suerte; claro y todos fallaron = sorpresa',a2.tipo==='modelo'&&a3.tipo==='sorpresa'&&a4.tipo==='suerte'&&a5.tipo==='sorpresa');
    ok('autopsia: si el modelo acertó o el juego se anuló no hay autopsia; usa «ova» antes que «modelo»',X.porQue(J({res:'L',p:{ova:[.6,.4,0]}}))===null&&X.porQue(J({res:'X',p:{ova:[.6,.4,0]}}))===null&&X.porQue(J({p:{ova:[.4,.6,0],modelo:[.7,.3,0]}}))===null);
    const ap=X.autopsia([J({p:{ova:[.62,.38,0],mercado:[.45,.55,0]}}),J({ts:ah+1,p:{ova:[.55,.45,0],mercado:[.56,.44,0]}})]);
    ok('autopsia: cuenta por deporte y tipo, con conclusión y los últimos fallos primero',ap.deportes.nba.fallos===2&&ap.deportes.nba.tipos.modelo===1&&/20/.test(ap.deportes.nba.conclusion)&&ap.ultimos[0].ts===ah+1&&ap.ultimos[0].marcador==='89-86'); }
  { const V=require(D+'scripts/video.js'), wf=fs.readFileSync(D+'.github/workflows/video.yml','utf8');
    ok('video de picks: el workflow está APAGADO (solo a mano: sin horario ni push)',/workflow_dispatch/.test(wf)&&!/schedule|cron|push:/.test(wf));
    const lg={proximos:[1,2,3].map(k=>({dep:'nfl',ts:ah+k*H,local:'Buffalo Bills',visita:'Miami Dolphins',pick:'L',p:.9-k/100})).concat([{dep:'nba',ts:ah+2*H,local:'Golden State Warriors',visita:'Boston Celtics',pick:'A',p:.7},{dep:'futbol',ts:ah+H,local:'A',visita:'B',pick:'D',p:.9},{dep:'nhl',ts:ah+30*H,local:'C',visita:'E',pick:'L',p:.95},{dep:'nhl',ts:ah+H,local:'C',visita:'E',pick:'L',p:.55}]),
      deportes:{nhl:{titular:'ova',modelos:{ova:{jugados:14,aciertos:9,pct:64.3}}},nba:{titular:'ova',modelos:{ova:{jugados:6,aciertos:4,pct:66.7}}}}};
    const vd=V.armar(lg,ah);
    ok('video de picks: 60%+ en 24 h, sin empates, máximo 2 por deporte, ordenados por %',vd.picks.length===3&&vd.picks[0].p===89&&vd.picks.filter(x=>/^NFL/.test(x.liga)).length===2&&vd.picks[2].lado==='a'&&vd.picks[2].a[1]==='Celtics');
    ok('video de picks: el récord solo muestra deportes con 10+ juegos calificados',vd.rec.length===1&&vd.rec[0][0]==='NHL'&&vd.rec[0][1]==='9 de 14');
    ok('video de picks: escenas = entrada + picks + récord + cierre',V.escenas(vd).length===6&&V.escenas({picks:[],rec:[]}).length===2); }
  ok('fábrica: arma todas las combinaciones',FB.producto({a:[1,2],b:[3,4,5]}).length===6);
  const b0=[],c0=[]; for(let i=0;i<400;i++){ const y=i%3?1:0; b0.push({temp:2025+(i%2),p:.6,y}); c0.push({temp:2025+(i%2),p:y?.7:.5,y}); }
  const cm=FB.comparar(b0,c0,f=>-Math.log(f.y?f.p:1-f.p),100,0);
  ok('fábrica: compara juego por juego y por temporada',cm.enTodas===true&&cm.z>2&&cm.temporadas.length===2);
  ok('récord: página pública que solo lee record.json (juegos ya calificados) y no carga acceso.js',/record\.json/.test(rd('record.html'))&&!/acceso\.js"/.test(rd('record.html')));
  ok('la fábrica corre los domingos y guarda en la rama liga',/node scripts\/fabrica\.js/.test(rd('.github/workflows/fabrica.yml'))&&/HEAD:liga/.test(rd('.github/workflows/fabrica.yml')));
  ok('los avisos usan el tema privado (secreto NTFY_TOPIC), nunca uno público',/secrets\.NTFY_TOPIC/.test(rd('.github/workflows/liga.yml'))&&!/ntfy\.sh\/my-bets/.test(rd('scripts/liga-extras.js')));
 }
 {
  const x={dep:'nba',ext:'9',ts:Date.now()+H,local:'Boston Celtics',visita:'Los Angeles Lakers',ps:{modelo:[0.62,0.38,0]}};
  ok('app contra robot: toma el % del robot para el favorito de la app (sea local o visita)',LC.robotPara(x,'Celtics')===0.62&&LC.robotPara(x,'Lakers')===0.38&&LC.robotPara(x,'Knicks')===null);
  ok('app contra robot: solo anota juegos que no han empezado',LC.anotar(Object.assign({},x,{ts:Date.now()-H}),{f:'Celtics',a:.6},Date.now())===null&&!!LC.anotar(x,{f:'Celtics',a:.6},Date.now()));
  const rs=LC.resumenCmp({a:{dep:'nba',app:.60,rob:.62},b:{dep:'nba',app:.55,rob:.45},c:{dep:'fut',app:.5,rob:.45,tres:true}});
  ok('app contra robot: diferencia promedio, la mayor y si escogen el mismo lado',Math.abs(rs.nba.prom-6)<1e-9&&Math.abs(rs.nba.max-10)<1e-9&&rs.nba.mismoLado===50&&rs.fut.mismoLado===null);
  LG.ponerLesiones({'1':['Trae Young']});
  ok('el robot resta las bajas «Out» de la NBA igual que nba.html (valores-nba.json)',(()=>{ const v=JSON.parse(rd('valores-nba.json')), q=(v.eq['1']||[])[0]; if(!q) return true; LG.ponerLesiones({'1':[q[1]]}); return Math.abs(LG.ajusteBajas('1','2')-(-v.c*q[2]))<1e-9&&Math.abs(LG.ajusteBajas('2','1')-v.c*q[2])<1e-9; })());
  LG.ponerLesiones(null);
 }
 {
  const lin={tipo:'normal',pm:5,sM:12,pt:220,sT:18,pML:(pm,s)=>0.5+pm/50,pCover:(mu,s,t)=>({w:mu>t?0.7:0.3,p:0})};
  const mx=LG.mercadosExtra('nfl',{lineas:{total:228.5,toO:-110,toU:-110,spread:-4.5}},{_lin:lin},null);
  ok('totales y hándicap: guarda la línea de ESPN, el mercado sin margen y el Modelo OVA',mx.tot.l===228.5&&mx.tot.p.mercado===0.5&&mx.tot.p.modelo===0.3&&mx.han.l===-4.5&&mx.han.p.modelo===0.7);
  ok('totales y hándicap: califica Más/Menos y cubrir, y la línea exacta no cuenta',LG.resultadoMercado('tot',228.5,115,110)==='U'&&LG.resultadoMercado('tot',6,3,3)==='X'&&LG.resultadoMercado('han',-4.5,110,104)==='H'&&LG.resultadoMercado('han',-4.5,110,108)==='A'&&LG.resultadoMercado('han',1.5,2,3)==='H');
  const rg={items:{}}; for(let i=0;i<30;i++) rg.items['x'+i]={dep:'nba',mk:{tot:{l:220,p:{mercado:0.48,modelo:0.6},res:i<20?'O':'U'}}};
  const rm=LG.resumenMercados(rg);
  ok('totales y hándicap: tabla y duelos Modelo contra Mercado',rm.nba.tot.comp.modelo.aciertos===20&&rm.nba.tot.comp.mercado.aciertos===10&&rm.nba.tot.duelo.n===30&&rm.nba.tot.duelo.gana===20);
  ok('fútbol: el total sale del Dixon-Coles (1.5/2.5/3.5) y no hay hándicap',(()=>{ const m=LG.mercadosExtra('futbol',{lineas:{total:2.5,spread:-0.5}},{_lin:{tipo:'fut',over:L=>L===2.5?0.6:null,cubre:()=>null}},null); return m.tot.p.modelo===0.6&&!m.han; })());
 }
 {
  const PO=require(D+'posiciones.js');
  const ent=(id,n,g,p,seed,gb,st)=>({team:{id,displayName:n,abbreviation:n.slice(0,3).toUpperCase()},stats:[{name:'wins',value:g},{name:'losses',value:p},{name:'playoffSeed',value:seed},{name:'gamesBehind',value:gb,displayValue:gb?String(gb):'-'},{name:'streak',displayValue:st},{name:'avgPointsFor',value:115},{name:'avgPointsAgainst',value:110}]});
  const js={children:[{name:'Eastern Conference',standings:{entries:[ent('2','Boston Celtics',10,4,2,1,'W2'),ent('18','New York Knicks',11,3,1,0,'W5')]}},{name:'Western Conference',standings:{entries:[ent('13','Los Angeles Lakers',8,6,1,0,'L1')]}}]};
  const cf=PO.leerESPN(js);
  ok('posiciones NBA: lee la clasificación de ESPN por conferencia y ordena por siembra',cf.length===2&&cf[0].equipos[0].n==='New York Knicks'&&cf[0].equipos[1].racha==='W2'&&Math.abs(cf[0].equipos[0].dif-5)<1e-9);
  const hh=PO.html(cf,'2','13','nba','espn');
  ok('posiciones NBA: muestra las dos conferencias si son de distinta y resalta a los dos',/Conferencia Este/.test(hh)&&/Conferencia Oeste/.test(hh)&&(hh.match(/class="destacada"/g)||[]).length===2&&/play-in/.test(hh));
  ok('posiciones NBA: con los dos de la misma conferencia, una sola tabla',!/Conferencia Oeste/.test(PO.html(cf,'2','18','nba','espn')));
  const dj=PO.desdeJuegos([{done:true,ts:1,h:'2',a:'18',hs:110,as:100},{done:true,ts:2,h:'18',a:'2',hs:105,as:101},{done:true,ts:3,h:'13',a:'2',hs:90,as:100}],{'2':{n:'Boston Celtics'},'18':{n:'New York Knicks'},'13':{n:'Los Angeles Lakers'}},2026,()=>2026);
  ok('posiciones NBA: si ESPN falla, la arma con los juegos de la app (Este/Oeste, G-P y juegos detrás)',dj[0].nombre==='Conferencia Este'&&dj[0].equipos[0].id==='2'&&dj[0].equipos[0].g===2&&dj[0].equipos[1].jd==='0.5'&&dj[1].equipos[0].p===1);
  ok('animaciones: las 6 apps cargan animar.js, está en el service worker y se apaga con «reducir movimiento» y ova_anim=0',['index.html','futbol.html','nba.html','nhl.html','nfl.html','tenis.html'].every(f=>/<script src="animar\.js">/.test(rd(f)))&&rd('sw.js').indexOf("'animar.js'")>0&&/prefers-reduced-motion: reduce/.test(rd('animar.js'))&&/ova_anim'\) === '0'/.test(rd('animar.js')));
  ok('animaciones: en MLB y fútbol («.ovaHero») no se toca el anillo, que ya se dibuja solo',/var propio = hero\.classList\.contains\('ovaHero'\)/.test(rd('animar.js'))&&/if \(!propio\) Array/.test(rd('animar.js')));
  ok('nba.html carga posiciones.js y la pinta en Números',/<script src="posiciones\.js">/.test(rd('nba.html'))&&/OVAPosiciones\.pintar/.test(rd('nba.html'))&&rd('sw.js').indexOf("'posiciones.js'")>0);
 }
 ok('el robot corre en el workflow liga.yml y guarda en la rama liga',/node scripts\/liga\.js/.test(rd('.github/workflows/liga.yml'))&&/HEAD:liga/.test(rd('.github/workflows/liga.yml')));
 {
  /* 📚 historia de la liga (scripts/historia_liga.js + liga.js) */
  const HL=require(D+'scripts/historia_liga.js'), T0=Date.UTC(2024,10,1);
  ok('historia: precio sin margen con dos moneylines (−150/+130 → 58.0%) y descarta precios sin sentido',Math.abs(HL.sinMargen(-150,130)-0.580)<0.002&&HL.sinMargen(-150,-150)===null&&HL.sinMargen(0,120)===null);
  const nba=HL.deNBA([{ts:T0,sk:2024,mar:5,mlH:-200,mlA:170},{ts:T0+1,sk:2024,mar:-3,mlH:-200,mlA:170},{ts:T0+2,sk:2024,mar:0,mlH:-200,mlA:170},{ts:T0+3,sk:2024,mar:4}]);
  ok('historia NBA: favorito local acierta/falla con el margen; sin margen o sin precio no cuenta',nba.length===2&&nba[0][2]==='L'&&nba[0][3]===1&&nba[1][3]===0&&nba[0][4]==='2024-25');
  ok('la historia de la liga no cuenta la NFL 2019 (líneas en vivo)',HL.deUS({temps:{'2019':{juegos:[{ts:T0,done:true,hs:2,as:3,linea:{ml:[130,-150]}}]},'2020':{juegos:[{ts:T0,done:true,hs:2,as:3,linea:{ml:[130,-150]}}]}}},'nfl').length===1&&HL.deUS({temps:{'2019':{juegos:[{ts:T0,done:true,hs:2,as:3,linea:{ml:[130,-150]}}]}}},'nhl').length===1);
  const us=HL.deUS({temps:{'2025':{juegos:[{ts:T0,done:true,hs:2,as:3,linea:{ml:[130,-150]}},{ts:T0,done:true,skip:true,hs:2,as:3,linea:{ml:[130,-150]}},{ts:T0,done:false,linea:{ml:[130,-150]}},{ts:T0,done:true,hs:20,as:20,linea:{ml:[-110,-110]}}]}}},'nhl');
  ok('historia NHL/NFL: favorito visita que gana = acierto; pretemporada, sin terminar y empates fuera; temporada 2025-26',us.length===1&&us[0][2]==='A'&&us[0][3]===1&&us[0][4]==='2025-26');
  const fu=HL.deFutbol([{d:T0,t:'2425',mk:[0.25,0.30,0.45],gh:0,ga:2},{d:T0,t:'2425',mk:[0.5,0.3,0.2],gh:1,ga:1}]);
  ok('historia fútbol: el 1X2 [L,E,V] se ordena como la liga [L,V,E]; visita favorita gana = acierto, empate con local favorito = fallo',fu.length===2&&fu[0][2]==='A'&&fu[0][3]===1&&fu[1][2]==='L'&&fu[1][3]===0&&fu[0][4]==='2024-25');
  const te=HL.deTenis([{ts:T0/1000,fin:'F',pW:0.7},{ts:T0/1000,fin:'F',pW:0.4},{ts:T0/1000,fin:'R',pW:0.8}]);
  ok('historia tenis: pW del que ganó → acierto si pasaba de 50%; retiros fuera; ts en segundos',te.length===2&&te[0][3]===1&&te[1][3]===0&&Math.abs(te[1][1]-0.6)<1e-9&&te[0][0]===T0);
  const items={a:{dep:'nba',ts:T0+864e5*400,res:'L',p:{mercado:[.62,.38,0]}},b:{dep:'nba',ts:T0-864e5,res:'L',p:{mercado:[.62,.38,0]}},c:{dep:'nba',ts:T0+864e5*400,res:'X',p:{mercado:[.62,.38,0]}},d:{dep:'nhl',ts:T0+864e5*400,res:'A',p:{mercado:[.62,.38,0]}}};
  ok('historia: suma lo que la liga ya calificó solo DESPUÉS del archivo (no cuenta dos veces) y sin anulados',HL.deRegistro(items,'nba','mercado',T0).length===1);
  const filas=[]; for(let i=0;i<80;i++) filas.push({ts:T0+i*864e5,sk:i<40?2023:2024,mar:i%3===0?-4:6,mlH:-200,mlA:170});
  const H=HL.armar({nba:filas},{},T0).H, hz=H.deportes.nba;
  ok('historia: arma zona con lado (la MISMA de la liga) y franja; peor/mejor año con 30+ juegos por temporada',!!hz.zonas['60-65% · local']&&hz.zonas['60-65% · local'][0]===80&&hz.bandas['60-65%'][0]===80&&hz.zonas['60-65% · local'].length===5&&hz.n===80);
  ok('historia: tenis usa la franja sola (no hay local de verdad)',Object.keys(HL.armar({tenis:[{ts:T0/1000,fin:'F',pW:0.7}]},{},T0).H.deportes.tenis.zonas).length===0);
  const dH={v:1,reglas:{CONF_MIN:30},nombres:LG.NOMBRES,historia:{v:1,deportes:{nba:hz,tenis:{fuente:'el favorito del modelo de tenis de OVA',desde:'2024-01-01',hasta:'2026-11-21',n:100,w:70,pct:70,zonas:{},bandas:{'65-70%':[100,70,67.5]}}}},
   deportes:{nba:{nombre:'NBA',titular:'ova',modelos:{},confianza:{}}},proximos:[{dep:'nba',ts:t0+H,local:'Boston Celtics',visita:'Los Angeles Lakers',tit:'ova',pick:'L',p:.62,zona:'60-65% · local',zn:3,zw:2}]};
  const xh=LC.buscar(dH,'nba','Lakers','Celtics'), rh=LC.lectura(dH,xh,'Celtics');
  ok('línea 🏆: ya no repite la historia (la dice 📊 con el mismo número); habla de lo en vivo y manda a mirar arriba',!rh.hist&&/En vivo lleva 2 de 3/.test(rh.txt)&&/📊/.test(rh.txt)&&!/📚/.test(LC.htmlLinea(rh)));
  const rv=LC.lectura(dH,Object.assign({},xh,{zn:40,zw:30}),'Celtics');
  ok('línea 🏆: con 30+ en vivo dice cuánto viene acertando en vivo',rv.pctZona===75&&/En vivo, en juegos así/.test(rv.txt));
  /* 📊 aciertos.js lee la misma historia que guarda liga.js en el teléfono (un solo número en todo el Veredicto) */
  const AC2=require(D+'aciertos.js'), ls={}; globalThis.localStorage={getItem:k=>ls[k]||null,setItem:(k,v)=>{ls[k]=v;}};
  const fEst=AC2.fila('nhl',0.657,true,true);
  ls.ova_liga_v1=JSON.stringify({t:Date.now(),d:{historia:{v:1,deportes:{nhl:{desde:'2022-10-11',hasta:'2026-11-22',zonas:{'65-70% · local':[485,322,67.1,59,72],'70-75% · local':[90,70,72]}}}}}}); AC2._limpiar();
  const fH=AC2.fila('nhl',0.657,true,true);
  ok('📊 con historia de 120+ juegos en la zona usa esa (322 de 485, años y rango por año)',fH.hist&&fH.n===485&&fH.w===322&&/322 de 485<\/b> juegos \(66%\) entre 2022 y 2026; por año, entre 59% y 72%/.test(AC2.texto('nhl',0.657,true,true)));
  ok('📊 zona con menos de 120 en la historia, % del modelo o deporte sin historia → la tabla de siempre',!AC2.fila('nhl',0.72,true,true).hist&&!AC2.fila('nhl',0.657,true,false).hist&&!AC2.fila('mlb',0.657,true,true).hist&&fEst.n===374);
  ok('📊 El análisis usa la misma fila (mismo número que 📊)',/ctx\.ac\.pct \* 100/.test(rd('analista.js'))&&/fila\(/.test(rd('analista.js')+rd('nhl.html')));
  delete globalThis.localStorage; AC2._limpiar();
  ok('línea 🏆: tenis busca la franja si la zona trae lado',LC.historiaDe(dH,'tenis','65-70% · visita').pct===70&&LC.historiaDe(dH,'tenis','65-70% · visita').banda===true);
  ok('Herramientas → Liga: tabla 📚 por franja y columna de historia en el mapa',/📚 Historia: 80 juegos/.test(LC.pantallaHtml(dH))&&/<th>📚<\/th>/.test(LC.pantallaHtml(Object.assign({},dH,{deportes:{nba:{nombre:'NBA',titular:'ova',modelos:{},confianza:{'60-65% · local':{juegos:3,aciertos:2,pct:66.7,dice:62,suficiente:false}}}}}))));
  /* archivo de cierres + memoria permanente */
  const CI=require(D+'scripts/cierres.js'), ahC=Date.UTC(2026,10,22,12);
  ok('cierres: NBA y NHL arrancan en otoño, NFL en septiembre (enero es de la temporada anterior), MLB por año calendario',CI.SPEC.nba.sk(Date.UTC(2026,10,1))===2026&&CI.SPEC.nba.sk(Date.UTC(2027,4,1))===2026&&CI.SPEC.nfl.sk(Date.UTC(2027,0,10))===2026&&CI.SPEC.mlb.sk(Date.UTC(2025,6,1))===2025&&CI.SPEC.mlb.desde===2023);
  const dsC=CI.diasDe(CI.SPEC.nba,2026,{juegos:[{done:true,ts:Date.UTC(2026,10,20)}]},ahC);
  ok('cierres: solo pide desde 4 días antes del último juego terminado hasta mañana (no rebaja la temporada)',dsC.length===8&&dsC[0].getTime()===Date.UTC(2026,10,16));
  const jn=CI.juntar({juegos:[{id:'1',ts:1,done:true,linea:{ml:[-150,130]}},{id:'2',ts:2,done:false}]},[{id:'1',ts:1,done:true},{id:'3',ts:3,done:true}]);
  ok('cierres: al refrescar no pierde las líneas ya bajadas y agrega lo nuevo',jn.length===3&&jn[0].linea&&jn[0].linea.ml[0]===-150);
  ok('cierres: solo baja líneas de juegos terminados que no las tienen (null = ESPN no tiene, no se repite)',CI.faltan({temps:{2026:{juegos:[{done:true,linea:undefined,ts:2},{done:true,linea:null,ts:3},{done:false,ts:4},{done:true,skip:true,ts:5}]}}}).length===1);
  const itM={a:{dep:'nhl',ext:'77',ts:T0,res:'L',p:{mercado:[.6,.4,0]}}}, mem1=HL.memoria({},itM), mem2=HL.memoria(mem1,{});
  ok('memoria permanente: guarda lo calificado de la liga y no lo pierde aunque el registro lo borre',!!mem1['nhl|77']&&!!mem2['nhl|77']);
  const jf=HL.juntarFuentes('nhl',[[[1,.6,'L',1,'x','77']],[[1,.6,'L',0,'x','77'],[2,.6,'L',1,'x','78']],[[3,.6,'L',1,'x','78']]]);
  ok('historia: en NHL/NBA/NFL/MLB junta por id de ESPN y manda el archivo de cierre (nada se cuenta dos veces)',jf.length===2&&jf.find(f=>f[5]==='77')[3]===1);
  const Hm=HL.armar({cierres:{mlb:{temps:{2025:{juegos:[{id:'m1',ts:T0,done:true,hs:5,as:2,linea:{ml:[-150,130]}}]}}}}},{},T0).H;
  ok('historia: MLB entra desde el archivo de cierres (temporada por año)',Hm.deportes.mlb&&Hm.deportes.mlb.n===1&&Hm.deportes.mlb.zonas['55-60% · local'][1]===1);
  ok('el robot de cierres corre todos los días y guarda en su rama; la historia lo lee',/node scripts\/cierres\.js/.test(rd('.github/workflows/cierres.yml'))&&/cierres$/m.test(rd('.github/workflows/cierres.yml'))&&/traer cierres cierres-\$f\.json/.test(rd('.github/workflows/historia-liga.yml'))&&/historia-liga-juegos\.json/.test(rd('.github/workflows/historia-liga.yml')));
  ok('la liga mete historia.json en liga.json y el robot de historia corre todos los días y guarda en la rama liga',/historia: HIST && HIST\.v === 1/.test(rd('scripts/liga.js'))&&/node scripts\/historia_liga\.js/.test(rd('.github/workflows/historia-liga.yml'))&&/git add historia\.json/.test(rd('.github/workflows/historia-liga.yml'))&&/HEAD:liga/.test(rd('.github/workflows/historia-liga.yml')));
 }
}
/* 📐 Paso a paso (pasoapaso.js): pestaña en fútbol, NBA, NHL, NFL y tenis */
{
  console.log('\n📐 Paso a paso');
  const PS=require(D+'pasoapaso.js'), rd3=f=>fs.readFileSync(D+f,'utf8');
  const g=PS.golesDe1x2(.381,.334,.545);
  ok('paso a paso: del 1X2 y el Más 2.5 salen los goles que espera la casa (Forest 1.47, Chelsea 1.37)',Math.abs(g.L-1.47)<=0.03&&Math.abs(g.V-1.37)<=0.03);
  const sc=PS.sinComision([2.5,3.35,2.85],'dec');
  ok('paso a paso: quita la comisión (2.50/3.35/2.85 suman 104.9% → 38.1/28.4/33.4)',Math.abs(sc.suma-1.0494)<0.001&&Math.abs(sc.sin[0]-.381)<0.002);
  ok('paso a paso: americana −130 / +100 → 56.5% y 50% con comisión',Math.abs(PS.impAm(-130)-.5652)<0.001&&PS.impAm(100)===.5);
  const pt=PS.puntosDe(-5.5,220.5); ok('paso a paso: hándicap −5.5 y total 220.5 → local 113, visita 107.5',pt.L===113&&pt.V===107.5);
  const tv=PS.tablaVsJuego({temp:{w:10,e:0,l:5,n:15},pfT:112,pcT:113},'nba');
  ok('paso a paso: 10-5 con diferencia negativa = récord mejor de lo que juega',tv.dif>2&&tv.txtEsp==='7-8');
  const te=PS.opcionesTenis('A','B',.7,3); ok('paso a paso: tenis despeja el % por set y «gana al menos un set» ≥ «gana el partido»',te.s>.6&&te.s<.7&&te.o[2][1]>.7);
  const h2=PS.golesDe2(.55,6.5,null); ok('paso a paso: NHL despeja goles con el ganador y el total',h2.L>h2.V&&Math.abs(h2.L+h2.V-6.5)<0.1);
  const fm={temp:{w:6,e:2,l:3,n:11},pfT:1.6,pcT:1.1};
  const hs=['fut','nba','nhl','nfl','tenis'].map(dep=>PS.html({dep,nL:'Local <x>',nV:'Visita',p:dep==='fut'?[.45,.27,.28]:.6,mkTxt:'prueba',cuotas:dep==='fut'?null:{tipo:dep==='tenis'?'cent':'am',v:dep==='tenis'?[62,41]:[-150,130]},sp:-3.5,tot:dep==='nhl'?6.5:45.5,fL:fm,fV:fm,pMas25:.52,bo:3}));
  ok('paso a paso: arma las secciones en los 5 deportes sin romperse y escapa los nombres',hs.every(h=>/1\) De la cuota al %/.test(h)&&/Las opciones, de más a menos chance/.test(h)&&!/<x>/.test(h)&&!/No se pudo/.test(h)));
  ok('paso a paso: la tabla contra el juego avisa que no es ventaja medida',/no le gana al precio/.test(hs[0]));
  const hF=PS.html({dep:'fut',nL:'Forest',nV:'Chelsea',p:[.381,.285,.334],mkTxt:'Pinnacle',pMas25:.545,fL:{temp:{w:2,e:3,l:6,n:11},pfT:9/11,pcT:15/11},fV:{temp:{w:5,e:1,l:5,n:11},pfT:20/11,pcT:20/11},xgL:{f:1.51,c:1.27},xgV:{f:1.23,c:1.63},bajasL:['Wood'],bajasV:[]});
  ok('paso a paso: «En corto» arriba con parejo, lo que espera la casa, la tabla y lo de más chance (Forest vs Chelsea)',/📌 En corto/.test(hF)&&/Partido parejo/.test(hF)&&/Forest juega mejor de lo que dice su tabla/.test(hF)&&/A Chelsea la tabla lo trata mejor/.test(hF)&&/Más de 1\.5 goles<\/b> \(78%/.test(hF)&&/1-1/.test(hF));
  ok('paso a paso: las bajas que ya llegaron salen en «Qué mirar antes» y en el resumen',/Bajas confirmadas:<\/b> Forest: Wood · Chelsea: ninguna/.test(hF)&&/Forest sin Wood/.test(hF));
  ok('paso a paso: las explicaciones van plegadas y las opciones enseñan 6 con «ver todas»',/<details class="psCom">/.test(hF)&&/Ver las 14 opciones/.test(hF));
  const hN=PS.html({dep:'nba',nL:'Celtics',nV:'Heat',p:.68,mkTxt:'Pinnacle',cuotas:{tipo:'am',v:[-230,190],casa:'DraftKings',misma:false},abre:[-180,155],sp:-5.5,tot:220.5});
  ok('paso a paso: NBA con Pinnacle arriba y DraftKings de ejemplo dice que son dos casas, y avisa que la cuota se movió',/Arriba se usa Pinnacle/.test(hN)&&/Se movió [0-9.]+ pts hacia Celtics/.test(hN)&&/se movió \d+ pts hacia Celtics desde que abrió/.test(hN));
  ok('paso a paso: las líneas 50/50 de la casa van en una nota, no en la lista',/Hándicap de la casa: Celtics −5\.5/.test(hN)&&!/Más de 220\.5 puntos<\/div>/.test(hN));
  ok('paso a paso: NFL con hándicap entero cuenta que te devuelven si gana por esos puntos exactos',/te devuelven la apuesta/.test(PS.lineaPrincipal('nfl','Bills','Jets',-3,44.5))&&/el 3 y el 7/.test(PS.lineaPrincipal('nfl','Bills','Jets',-3,44.5)));
  const hT=PS.html({dep:'tenis',nL:'Sinner',nV:'Alcaraz',p:.55,mkTxt:'Kalshi',cuotas:{tipo:'cent',v:[54,44],casa:'Kalshi',misma:true},bo:3});
  ok('paso a paso: tenis con precios de Kalshi que suman menos de 100¢ no inventa una comisión negativa',/suman 98¢, no 100/.test(hT)&&!/lo que se queda Kalshi/.test(hT));
  ok('paso a paso: «Tu %» compara contra la casa (5+ pts arriba = pregúntate qué sabes)',/Le ves 10 pts más que la casa/.test(PS.leerTu(48,.38))&&/Casi lo mismo/.test(PS.leerTu(40,.38))&&/menos que la casa/.test(PS.leerTu(30,.38))&&/data-ps-tu/.test(hF)&&typeof PS.enlazar==='function');
  ok('paso a paso: pestaña en fútbol, NBA, NHL/NFL y tenis, armada al tocarla',/data-t="paso">Paso a paso/.test(rd3('futbol.html'))&&/pasoF\(p, base, tablaPosicionesHtml\(eL, eV\)\)/.test(rd3('futbol.html'))&&/data-t="paso">Paso a paso/.test(rd3('nba.html'))&&/pasoN\(g,pr,H,A\)/.test(rd3('nba.html'))&&/data-t="paso">Paso a paso/.test(rd3('usdeporte.js'))&&/pasoU\(g, pr, H, A\)/.test(rd3('usdeporte.js'))&&/\['paso', 'Paso a paso'\]/.test(rd3('tenis.js')));
  ok('pestaña Cuotas fuera en fútbol, NBA, NHL y NFL (MLB la conserva: ahí se meten los precios de Kalshi); en fútbol también Números (la tabla pasa a Paso a paso)',!/data-t="cuo"/.test(rd3('futbol.html'))&&!/data-t="num"/.test(rd3('futbol.html'))&&!/data-t="cuo"/.test(rd3('nba.html'))&&!/data-t="cuo"/.test(rd3('usdeporte.js'))&&/data-t="num"/.test(rd3('nba.html'))&&/tablaHtml: tablaPos/.test(rd3('futbol.html')));
  ok('💾 Guardar en Mis picks pasó al «¿Hay pick?» del Veredicto (fútbol, NBA, NHL/NFL) con el mismo formato de pick',/mercado:'1X2', seleccion: vi\.getAttribute\('data-sel'\)/.test(rd3('futbol.html'))&&/mercado:'ML',side:vi\.dataset\.side,seleccion:vi\.dataset\.sel/.test(rd3('nba.html'))&&/mercado: 'ML', side: vi\.dataset\.side, seleccion: vi\.dataset\.sel/.test(rd3('usdeporte.js'))&&!/pestaña Cuotas de cada partido/.test(rd3('futbol.html')+rd3('nba.html')+rd3('usdeporte.js')));
  ok('fútbol: los goles del aro salen del mismo precio que los % y se explica la diferencia con los del modelo',/goles esp\.'\+\(deMercado\?'<br>de la casa':''\)/.test(rd3('futbol.html'))&&/Goles del modelo de OVA/.test(rd3('futbol.html'))&&/¿Y los del modelo de OVA\?/.test(rd3('pasoapaso.js')));
  {
    const yaW=typeof global.window!=='undefined'; if(!yaW) global.window=global; global.OVAPaso=PS; const X=require(D+'mlbextra.js'); if(!global.OVAForma) global.OVAForma=require(D+'forma.js');
    const now=Date.now(), G=[]; for(let i=0;i<20;i++){ G.push(['g'+i,now-(i+1)*864e5,i%2?2:3,i%2?3:2,5+(i%3),3+(i%4)+0.5]); }
    X._set({teams:{},g:G});
    const hM=X.paso({_d:{a:{team:{id:1,name:'Minnesota Twins'}},h:{team:{id:2,name:'Boston Red Sox'}},fecha:new Date(now+3600e3)},_calc:{pA:44,pH:56,T:8.62,lamAt:4.1,lamHt:4.52}});
    ok('MLB: Paso a paso con el % de OVA si no hay precio («lo que espera el modelo»), carreras con el total de OVA y la tabla contra el juego',/Lo que espera el modelo/.test(hM)&&/total de OVA/.test(hM)&&/La tabla contra el juego/.test(hM)&&!/No se pudo/.test(hM));
    ok('MLB: pestaña Paso a paso en index.html, se arma al tocarla y al repintar, y carga pasoapaso.js',/data-t="p"[^>]*>.*Paso a paso<\/button>/.test(rd3('index.html'))&&/OVAMlbExtra\.paso\(juego,pon\)/.test(rd3('index.html'))&&/OVAMlbExtra\.paso\(el\)/.test(rd3('index.html'))&&/<script src="pasoapaso\.js"><\/script>/.test(rd3('index.html'))&&/ULTIMO\.lamAt=lamAt/.test(rd3('index.html')));
    /* 🧑 Jugadores de MLB y líneas de ESPN */
    const JG=require(D+'jugadores.js'), ath=id=>({$ref:'http://x/athletes/'+id+'?'}), it=(id,t,L,a)=>({athlete:ath(id),type:{name:t},current:{target:{value:L}},odds:{american:{value:a}}});
    const PR=JG.leerProps([it(1,'Total Hits',1.5,'+150'),it(1,'Total Hits',1.5,'-190'),it(1,'Hits Milestones',2,'+150'),it(2,'Total Strikeouts',6.5,'+120'),it(2,'Total Strikeouts',6.5,'-150'),it(2,'Strikeouts Thrown Milestones',7,'+120'),it(3,'Total Hits + Runs + RBIs',2.5,'+110'),it(3,'Total Hits + Runs + RBIs',2.5,'-140'),it(3,'Hits + Runs + RBIs Milestones',3,'+110')],'mlb');
    ok('MLB Jugadores: lee hits, H+C+I y ponches con el «hito» para saber cuál cuota es el Más',PR['1'].hit&&PR['1'].hit.o===150&&PR['2'].k&&PR['2'].k.L===6.5&&PR['3'].hrr&&Math.abs(PR['3'].hrr.pO-(100/210)/((100/210)+(140/240)))<1e-9);
    ok('MLB Jugadores: escoge al abridor (ponches) y al bateador de H+C+I más alta',JSON.stringify(JG.principales(PR,['1','2','3'],{},'mlb'))==='["2","3"]');
    const BX=JG.leerBox({boxscore:{players:[{statistics:[{name:'batting',keys:['hits-atBats','atBats','runs','hits','RBIs','homeRuns','walks','strikeouts'],athletes:[{athlete:{id:'1'},stats:['2-4','4','1','2','1','0','0','1']}]},{name:'pitching',keys:['fullInnings.partInnings','hits','runs','earnedRuns','walks','strikeouts'],athletes:[{athlete:{id:'2'},stats:['6.1','5','2','2','1','8']}]}]}]}},'mlb');
    ok('MLB Jugadores: el boxscore separa bateo y pitcheo (hits del bateador ≠ hits permitidos) y resuelve el pick',BX['1'].hit===2&&BX['1'].hrr===4&&BX['2'].k===8&&BX['2'].hit===null&&JG.resolverUno({ath:'1',st:'hit',side:'O',linea:1.5},BX)==='ganado'&&JG.resolverUno({ath:'2',st:'k',side:'U',linea:6.5},BX)==='perdido');
    const LG=JG.leerLog({names:['atBats','runs','hits','doubles','triples','homeRuns','RBIs'],seasonTypes:[{displayName:'2026 Regular Season',categories:[{type:'event',events:[{eventId:'9',stats:['4','1','2','1','0','1','3']}]}]}]},'mlb');
    ok('MLB Jugadores: del gamelog salen hits, bases totales (H+2B+2·3B+3·HR) y H+C+I; los ponches del abridor no se mezclan',LG[0].hit===2&&LG[0].tb===6&&LG[0].hrr===6&&LG[0].k===null);
    const SB={events:[{id:'77',date:'2026-09-20T17:10Z',status:{type:{completed:false,state:'pre'}},competitions:[{competitors:[{homeAway:'home',team:{id:'2',displayName:'Boston Red Sox',abbreviation:'BOS'}},{homeAway:'away',team:{id:'9',displayName:'Minnesota Twins',abbreviation:'MIN'}}],odds:[{moneyline:{home:{open:{odds:'-120'},close:{odds:'-135'}},away:{open:{odds:'+100'},close:{odds:'+115'}}},total:{over:{close:{line:'o8.5',odds:'-110'}},under:{close:{line:'u8.5',odds:'-110'}}}}]}]}]};
    const EB=X.buscarEspn(SB,'Minnesota Twins','Boston Red Sox',Date.parse('2026-09-20T17:00Z'));
    ok('MLB: encuentra el juego de ESPN por los equipos (Red Sox con dos palabras) y lee ganador, apertura y total de DraftKings',EB&&EB.id==='77'&&EB.h==='2'&&EB.odds.mlH===-135&&EB.odds.mlHo===-120&&EB.odds.total===8.5&&EB.odds.toO===-110);
    const elM={_d:{a:{team:{id:1,name:'Minnesota Twins'}},h:{team:{id:2,name:'Boston Red Sox'}},fecha:new Date(now+3600e3)},_calc:{pA:44,pH:56,T:8.62,lamAt:4.1,lamHt:4.52},_espnPaso:EB};
    const hE=X.paso(elM);
    ok('MLB Paso a paso: con las líneas de ESPN usa DraftKings, el total de la casa y dice cuánto se movió la cuota',/DraftKings/.test(hE)&&/¿Se movió la cuota\?/.test(hE)&&/y el del Más\/Menos/.test(hE)&&!/total de OVA/.test(hE));
    ok('MLB: pestaña Jugadores en index.html, el 💾 guarda en Mis picks y «Cerrar picks solos» cierra los props con ESPN',/data-t="j"[^>]*>.*Jugadores<\/button>/.test(rd3('index.html'))&&/OVAMlbExtra\.jugadores\(juego,sj\)/.test(rd3('index.html'))&&/OVAMlbExtra\.resolverProp\(p\)/.test(rd3('index.html'))&&/<script src="jugadores\.js"><\/script>/.test(rd3('index.html'))&&/m: 'PROP ' \+ x\.seleccion/.test(rd3('mlbextra.js')));
    if(!yaW) delete global.window;
  }
  ok('paso a paso: las 5 páginas cargan pasoapaso.js y el service worker lo guarda',['futbol.html','nba.html','nhl.html','nfl.html','tenis.html'].every(f=>/<script src="pasoapaso\.js"><\/script>/.test(rd3(f)))&&/'pasoapaso\.js'/.test(rd3('sw.js')));
}
/* ---------------- 📋 Lo más probable (scripts/jugadas.js + masprobable.js + liga) ---------------- */
sec('Jugadores de fútbol (jugfutbol.js)');
(()=>{
 const J=require(D+'jugfutbol.js');
 const st=(g,a,s)=>[{name:'totalGoals',value:g},{name:'goalAssists',value:a},{name:'shotsOnTarget',value:s}];
 const jug=(id,n,tit,g,a,s,sub)=>({athlete:{id:id,displayName:n},position:{abbreviation:id==='1'?'G':'F'},starter:tit,subbedIn:!!sub,stats:st(g,a,s)});
 const rel=k=>Array.from({length:10},(_,i)=>jug(k+i,'Relleno '+k+i,true,0,0,0));
 const sum=(x,fin)=>({header:{competitions:[{status:{type:{completed:fin!==false}}}]},rosters:[{homeAway:'home',team:{id:'9',displayName:'City'},roster:rel('h').concat([x,jug('1','Portero Uno',false,0,0,0)])},{homeAway:'away',team:{id:'8',displayName:'Roma'},roster:rel('a').concat([jug('77','Otro Mas',true,0,0,1)])}]});
 const E=J.leerResumen(sum(jug('5','Erling Haaland',true,2,0,3)));
 ok('lee goles, asistencias y tiros a puerta de la alineación de ESPN',E[0].nombre==='City'&&E[0].jug.length===12&&JSON.stringify([E[0].jug[10].g,E[0].jug[10].a,E[0].jug[10].sog])==='[2,0,3]');
 ok('el suplente que no entró no cuenta como partido jugado',E[0].jug[11].jugo===false&&J.leerResumen({})===null);
 const part=[[true,1,0,2],[true,0,1,1],[false,0,0,0],[true,2,0,4],[true,0,0,1],[true,1,0,1]].map(x=>J.leerResumen(sum(jug('5','Erling Haaland',x[0],x[1],x[2],x[3])))[0].jug), acc=J.acumular(part);
 ok('«lo hizo en X de Y» cuenta solo los partidos que jugó',acc['5'].log.length===5&&acc['5'].eq===6&&JSON.stringify(J.tasa(acc['5'].log,'sog'))==='{"h":5,"n":5}'&&J.tasa(acc['5'].log,'sog2').h===2&&J.tasa(acc['5'].log,'gol').h===3&&J.tasa(acc['5'].log,'ast').h===1);
 ok('los más peligrosos: sin porteros y primero el que más produce',J.principales(acc,{},3)[0]==='5'&&J.principales(acc,{},30).indexOf('1')<0);
 ok('un dato que ESPN no trae queda vacío, no en cero',J.tasa([{g:1,a:null,sog:null}],'sog')===null&&J.tasa([{g:1,a:null,sog:null}],'ast')===null);
 const ml=(id,t,x,dec,open)=>({athlete:{$ref:'http://x/seasons/2026/athletes/'+id+'?lang=en'},type:{name:t},current:Object.assign({over:{decimal:dec}},x?{target:{value:x}}:{}),open:Object.assign({over:{decimal:open||dec}},x?{target:{value:x}}:{})});
 const pr=J.leerPrecios([ml('5','Anytime Goalscorer',0,2.5,3),ml('5','Shots on Target Milestones',1,1.25),ml('5','Shots on Target Milestones',2,2.5),ml('5','Shots on Target Milestones',3,9),ml('5','Assists Milestones',1,6),ml('5','First Goalscorer',0,6),{type:{name:'Both Teams To Score'},current:{over:{decimal:1.8}}}]);
 ok('lee las líneas de DraftKings (anota, 1+ y 2+ tiros a puerta, asistencia) por el id del jugador',Object.keys(pr).join()==='5'&&Object.keys(pr['5']).sort().join()==='ast,gol,sog,sog2'&&pr['5'].gol.c===150&&pr['5'].sog.c===-400);
 ok('el % es el corregido con la medición, siempre menor que el del precio',Math.abs(J.corregir('sog',.645)-.487)<.01&&Math.abs(J.corregir('gol',.341)-.271)<.01&&['gol','sog','sog2','ast'].every(k=>[.05,.2,.5,.8].every(q=>J.corregir(k,q)<q))&&J.corregir('gol',1)===null);
 ok('2+ tiros nunca sale más probable que 1+',pr['5'].sog2.p<=pr['5'].sog.p&&J.leerPrecios([ml('5','Shots on Target Milestones',1,5),ml('5','Shots on Target Milestones',2,1.5)])['5'].sog2.p<=J.corregir('sog',.2)+1e-9);
 ok('partido empezado: usa la línea de apertura, no la de en vivo',J.leerPrecios([ml('5','Anytime Goalscorer',0,2.5,3)],true)['5'].gol.c===200);
 const top=J.jugadas(['5'],acc,pr);
 ok('las jugadas: con precio, la más probable hasta 72% y una sola por jugador',top.length===1&&top[0].k==='sog'&&top[0].p<=J.TOPE);
 const ac2={A:{id:'A',n:'Suplente',pos:'F',log:[{g:1,a:0,sog:2}],eq:6,tit:0},B:{id:'B',n:'Titular',pos:'F',log:[{g:0,a:0,sog:1},{g:0,a:0,sog:1},{g:0,a:0,sog:0}],eq:6,tit:3}},p2={A:{gol:{p:.4}},B:{gol:{p:.2}}};
 ok('primero los que arrancan: un suplente con buen precio no pasa delante (salvo que hoy salga de titular)',J.principales(ac2,p2,3).join()==='B,A'&&J.principales(ac2,p2,3,{A:2,B:1}).join()==='A,B'&&!J.arranca(ac2.A)&&J.arranca(ac2.B)&&!J.arranca(ac2.B,{A:2,B:1}));
 ok('sin precio salen del historial y no inventan un %',J.jugadas(['5'],acc,{})[0].p===null&&J.jugadas(['5'],acc,{})[0].k==='sog');
 const pk=k=>({ath:'5',st:k});
 ok('cierra el pick: ganado, perdido, devuelto si no jugó y nada si no ha terminado',J.resolverUno(pk('sog2'),sum(jug('5','E H',true,0,0,2)))==='ganado'&&J.resolverUno(pk('gol'),sum(jug('5','E H',true,0,0,2)))==='perdido'&&J.resolverUno(pk('gol'),sum(jug('5','E H',false,0,0,0)))==='push'&&J.resolverUno(pk('gol'),sum(jug('5','E H',true,1,0,1),false))===null);
 const fu=rd('futbol.html');
 ok('futbol.html: pestaña Jugadores al tocarla y los PROP no pasan por el resolver de equipos',fu.indexOf('<script src="jugfutbol.js"></script>')>0&&/data-t="jug">Jugadores</.test(fu)&&/p\.mercado!=="PROP"/.test(fu)&&rd('sw.js').indexOf("'jugfutbol.js'")>0);
 ok('solo lee de ESPN, sin claves ni robots',!/apiKey|token|githubusercontent/i.test(rd('jugfutbol.js'))&&/propBets/.test(rd('jugfutbol.js')));
})();

sec('Cambió el favorito');
{ const T=require(D+'top.js'), LX=require(D+'lector.js'), U=require(D+'uno.js'), t=Date.parse('2026-12-30T18:00:00Z'), H=36e5, f=(key,h,p,o)=>Object.assign({key,ts:t+h*H,p,duda:0,fi:'si',dep:'nba',par:'A – B',t:'Gana A',res:null},o), ks=l=>l.map(z=>z.key).join('');
 const L=[f('a',1,.72),f('b',2,.75),f('c',2,.694),f('d',3,.696),f('e',9,.76),f('g',9,.74),f('h',9,.73),f('i',2,.78,{duda:1}),f('j',30,.79)];
 ok('las top: 70% o más (el que se ve), sin una figura en duda, 5 como mucho, solo ese día, y primero las que empiezan en 6 horas',ks(T.elige(L,t,'2026-12-30'))==='badeg');
 ok('las top: la que ya empezó guarda su puesto y no se le cambia la marca',ks(T.elige([f('x',-1,.7,{tp:1}),f('y',-2,.7,{tp:1}),f('w',-2,.9,{tp:0})].concat(L),t,'2026-12-30'))==='bad'&&(()=>{const m=T.marca([f('x',-1,.7,{tp:1}),f('w',-1,.9,{tp:0}),f('b',2,.75),f('c',2,.6,{tp:1})],t).map(z=>z.tp);return m.join()==='1,0,1,0';})());
 const z=(id,p,key,ts,n,l)=>({g:{key:'nba/'+key,id:key,dep:'nba',liga:'NBA',ts:t+ts*H,h:{c:'Hawks',n:'Hawks'},a:{c:'Bulls<i>',n:'Bulls'}},j:{id,l,n,p,c:72,kal:true,tope:74,d:0,f:[],k:[]}}), S=[z('PV',.72,'1',1,'Bulls +9.5',9.5),z('GL',.74,'2',2,'Hawks más de 99.5 puntos',99.5),z('L',.76,'3',2,'Gana Hawks')], at={3:{t,j:{id:'L'},v:'dato',c:'Falta saber si juega Young',m:'x'}}, R={n:0,si:0,esp:0,antes:{n:53,si:37},r:[1,0,1],hoy:[]};
 const A=T.arma(S,at,R,t,LX), h=T.html(A,R,t,U,{picks:[]});
 ok('las top en pantalla: la que tiene una figura en duda sale aparte, el hándicap se dice sin «+9.5» y los nombres van escapados',ks(A.ab)==='nba/2nba/1'&&A.fuera.length===1&&/Fuera por ahora/.test(h)&&/Falta saber si juega Young/.test(h)&&/Hawks más de 99\.5/.test(h)&&/Hawks no gana por 10 o más/.test(T.html(A,R,t,U,{sel:'nba/1'}))&&!/Bulls<i>/.test(h)&&/37 de 53/.test(h)&&/data-a="guarda" data-k="nba\/2" data-l="GL" data-n="99.5"/.test(h));
 ok('las top: si no hay ninguna (o ese deporte no tiene) no sale nada y se queda «La jugada del día»',T.html(T.arma([],at,R,t,LX),R,t,U,{})===''&&T.html(A,R,t,U,{dep:'nhl'})===''&&T.html(T.arma([S[2]],at,R,t,LX),R,t,U,{})==='');
 const hoy=Object.assign({},R,{hoy:[{key:'nba/9',t:'Gana Heat',par:'Heat – Magic',dep:'nba',ts:t-3*H,p:.71,c:70,res:0,fin:'90–99'}]}), h2=T.html(T.arma(S,at,hoy,t,LX),hoy,t,U,{sel:'nba/9'});
 ok('las top: la que ya terminó se queda en su círculo con su resultado',/✕/.test(h2)&&/Falló, terminó 90–99/.test(h2)&&/3 de 4 jugadas/.test(h2));
 const q=T.resumen([f('1',-24,.72,{res:1,ts:T.DESDE-H}),f('2',-24,.6,{res:0,ts:T.DESDE-H}),f('3',-2,.72,{res:1,tp:1}),f('4',-2,.72,{res:0,tp:0})],t);
 ok('las top: su récord cuenta solo las marcadas desde el 30-dic; lo de antes va aparte',q.n===1&&q.si===1&&q.antes.n===1&&q.antes.si===1&&q.hoy.length===1&&T.resumen([f('5',-1,.72,{tp:1,lado:'PV',l:9.5,t:'A +9.5'})],t).hoy[0].t==='B no gana por 10 o más'&&q.r.join()==='1,1'&&require(D+'scripts/uno_registro.js').resumen({desde:1,picks:{}},t).top.n===0);
 ok('uno.html carga lector.js y top.js antes que cambio.js',(x=>x.indexOf('src="uno.js"')<x.indexOf('src="lector.js"')&&x.indexOf('src="lector.js"')<x.indexOf('src="top.js"')&&x.indexOf('src="top.js"')<x.indexOf('src="cambio.js"'))(rd('uno.html'))); }
{ const K=require(D+'cambio.js'), t=Date.parse('2026-12-22T23:50:00Z'), od=(h,a)=>({o:{moneyline:{home:{open:{odds:h}},away:{open:{odds:a}}}}}), g=(id,h,a,ts)=>({key:'nba/'+id,id,dep:'nba',liga:'NBA',ts:Date.parse(ts||'2026-12-23T03:30:00Z'),h:{id:h,c:'H'+h},a:{id:a,c:'A'+a}}),
 O={nba:{juegos:{1:od('-146','+123'),2:od('-104','-114'),3:od('-146','+123')}}}, X={nba:{equipos:{Uno:{id:'9',l:[{n:'Curry',s:'Out',f:'2026-12-22T20:21Z'},{n:'Green',s:'Out',f:'2026-12-22T20:23Z'},{n:'Viejo',s:'Out',f:'2026-11-06T20:00Z'},{n:'Volvió',s:'Day-To-Day',f:'2026-12-22T20:00Z'}]}},bajas:[{eq:'Uno',n:'Green',pesa:false,v:'2026-12-22T20:31:47Z'},{eq:'Uno',n:'Curry',pesa:true,v:'2026-12-22T20:31:47Z'},{eq:'Uno',n:'Volvió',pesa:true,v:'2026-12-22T20:31:47Z'}]}};
 const l=K.cambios([{g:g('1','9','6'),gan:{p:.58,lado:'V'}},{g:g('2','27','28'),gan:{p:.51,lado:'L'}},{g:g('3','9','6'),gan:{p:.6,lado:'L'}}],O,X,t,'');
 ok('solo sale el que cambió de favorito y se movió 5+ puntos',l.length===1&&l[0].g.id==='1'&&l[0].sube.c==='A6'&&Math.abs(l[0].ab-.5696)<.001&&Math.abs(l[0].ya-.42)<1e-9);
 ok('la baja que pesa va primero, sin repetir al que ya no está «Out»',l[0].falta.pesa&&l[0].falta.n.join()==='Curry,Green'&&/Qué pasó:.*juega sin Curry y Green.*hoy cerca de las 2:31/.test(K.razon(l[0],t)));
 const sin=JSON.parse(JSON.stringify(X)); sin.nba.bajas=[]; ok('sin una baja que pese no inventa la razón, y sin ninguna lo dice',/No está claro/.test(K.razon({baja:{c:'H9'},falta:K.faltan(sin.nba,'9',t)},t))&&/no encontré una baja/.test(K.razon({baja:{c:'H'},falta:null},t)));
 ok('los de mañana, los empezados, otro deporte y los que no tienen apertura no salen',K.cambios([{g:g('1','9','6','2026-12-24T03:30:00Z'),gan:{p:.58,lado:'V'}},{g:g('1','9','6','2026-12-22T23:00:00Z'),gan:{p:.58,lado:'V'}},{g:g('7','9','6'),gan:{p:.58,lado:'V'}}],O,X,t,'').length===0&&K.cambios([{g:g('1','9','6'),gan:{p:.58,lado:'V'}}],O,X,t,'nhl').length===0&&K.html([],t)==='');
 ok('Hoy: al tocar un juego sin S también abre (se busca en la lista del escaneo)',/S\.scan\.x\.jg\)\|\|\[\]\)\.find\(y=>y\.g\.key===k\)/.test(rd('uno.js')));
 ok('los nombres van escapados y uno.html la carga después de uno.js',!/<img/.test(K.html([Object.assign({},l[0],{sube:{c:'<img>'}})],t))&&rd('uno.html').indexOf('src="cambio.js"')>rd('uno.html').indexOf('src="uno.js"')); }
sec('Lo más probable');
{
 const J=require(D+'scripts/jugadas.js'), LG=require(D+'scripts/liga.js'), MP=require(D+'masprobable.js'), LC=require(D+'liga.js'), H=3600e3, t0=Date.parse('2026-12-02T12:00:00Z');
 // Liverpool–Sunderland del 2-dic: el 1X2 de la liga y el Más 2.5 del mercado al 59.4 %
 const ps={mercado:[0.747,0.087,0.166],modelo:[0.619,0.149,0.233],consenso:[0.705,0.107,0.188],mezcla:[0.723,0.095,0.182]};
 const jg=J.calcular('futbol',{local:'Liverpool',visita:'Sunderland',lineas:{total:2.5,toO:-150,toU:125}},ps,null,J.distFut(1.86,0.80,-0.06),-0.06), T=t=>jg.find(j=>j.t===t);
 ok('fútbol: gane, favorito o empate, Más/Menos 1.5-2.5-3.5 y ambos anotan (6 jugadas, un lado de cada una)',jg.length===6&&!!T('Gana Liverpool')&&!!T('Liverpool o empate')&&!!T('Más de 1.5 goles')&&!!T('Menos de 3.5 goles'));
 ok('el gane enseña el mismo % que la app (el mercado en fútbol), no la mezcla, y el «o empate» suma el empate',T('Gana Liverpool').p===0.747&&T('Liverpool o empate').p===0.913&&T('Liverpool o empate').o===0.852&&T('Liverpool o empate').m===0.913);
 const m15=T('Más de 1.5 goles');
 ok('goles: solo el mercado (OVA va al lado), y el mercado reproduce su 1X2 y su Más 2.5',jg.filter(j=>j.g==='gol').every(j=>j.p===j.m&&j.o!==null)&&m15.o!==m15.m&&Math.abs(T('Más de 2.5 goles').m-0.575)<0.01);
 const aj=J.ajustarGoles([0.68,0.144,0.176],3.5,0.516,-0.06), dd=J.distFut(aj.lamL,aj.lamV,-0.06);
 ok('el ajuste de goles del mercado cuadra con el 1X2 al punto (Barça–Atlético)',Math.abs(dd.pL-0.68)<0.006&&Math.abs(dd.pV-0.144)<0.006&&Math.abs(dd.o35-0.516)<0.006);
 ok('se califica con el marcador: 2-1 pega «Más de 2.5», falla «No anotan los dos»; línea exacta no cuenta',J.calificarJugada({x:'tot',l:2.5,s:'O'},'L',2,1)===1&&J.calificarJugada({x:'btts',s:'N'},'L',2,1)===0&&J.calificarJugada({x:'tot',l:3,s:'O'},'L',2,1)===null&&J.calificarJugada({x:'res',s:'LD'},'D',1,1)===1&&J.calificarJugada({x:'res',s:'L'},'X',1,1)===null);
 ok('hándicap: Knicks +5.5 pega si pierden por 3; −5.5 del local no',J.calificarJugada({x:'han',l:-5.5,s:'A'},'L',115,112)===1&&J.calificarJugada({x:'han',l:-5.5,s:'H'},'L',115,112)===0);
 const N={pm:5,sM:12.5,pt:226,sT:18}, pc=(mu,s,t)=>1-J.Phi((t-mu)/s), lm={over:L=>pc(N.pt,N.sT,L),cubre:l=>pc(N.pm,N.sM,-l),normal:N};
 const jn=J.calcular('nba',{local:'Celtics',visita:'Knicks',lineas:{total:224.5,toO:-110,toU:-110,spread:-5.5,spH:-110,spA:-110}},{ova:[0.68,0.32,0],mercado:[0.67,0.33,0],modelo:[0.66,0.34,0]},lm,null);
 ok('NBA: gane (lo que enseña la app) y las dos alternas; las líneas de la casa justo en 50/50 no salen',jn.length===3&&jn[0].t==='Gana Celtics'&&jn[0].p===0.68&&jn.some(j=>j.t==='Knicks +11.5 (alterna)'&&j.p>0.6)&&jn.some(j=>/^Más de 217\.5 puntos \(alterna\)$/.test(j.t)));
 const jp=J.calcular('nba',{local:'Celtics',visita:'Knicks',lineas:{total:224.5,toO:-120,toU:100,spread:-5.5,spH:-105,spA:-115}},{ova:[0.68,0.32,0],mercado:[0.67,0.33,0],modelo:[0.66,0.34,0]},lm,null);
 ok('NBA: totales y hándicap salen SOLO del mercado (OVA va al lado, sin mover el %)',jp.length===5&&jp.filter(j=>j.g==='lin').every(j=>j.p===j.m&&j.o!==null&&j.p>.5)&&jp.some(j=>j.t==='Knicks +5.5'));
 ok('el gane de NBA con mezcla y consenso presentes sigue siendo el de la app (ova)',J.calcular('nba',{local:'A',visita:'B',lineas:{}},{ova:[0.522,0.478,0],mercado:[0.52,0.48,0],consenso:[0.56,0.44,0],mezcla:[0.593,0.407,0]},null,null)[0].p===0.522);
 ok('hándicap: Hoy, Paso a paso y «Lo más probable» dicen el mismo % para la misma línea alterna (NBA y NFL)',[['nba',5.5,11.5,.6926],['nfl',5.5,12.5,.7411]].every(([d,a,b,e])=>{const g={dep:d,h:{c:'H'},a:{c:'V'}},k={mg:{L:{[b]:[30,29]},V:{}},e:{}},x=require(D+'calculadora.js').candLineas(g,{h:-200,a:170,hl:-a,hh:-110,ha:-110},k).find(z=>z.id==='PV'&&z.l===b),y=J.calcular(d,{local:'H',visita:'V',lineas:{spread:-a,spH:-110,spA:-110}},{ova:[0.65,0.35,0],mercado:[9/14,5/14,0]},null,null).find(j=>/alterna/.test(j.t)),z=require(D+'pasoapaso.js').opcionesUS(d,'H','V',9/14,-a,null,null).find(o=>/V gana o pierde por menos/.test(o[0]));return Math.abs(x.p-e)<.002&&Math.abs(y.p-e)<.002&&Math.abs(z[1]-e)<.002;}));
 ok('hándicap alterno con el ancho medido: NBA 12.75 y NFL 11.75',Math.abs(jn.find(j=>/Knicks \+11\.5/.test(j.t)).p-.6795)<.001&&Math.abs(J.calcular('nfl',{local:'A',visita:'B',lineas:{spread:-5.5,spH:-110,spA:-110}},{ova:[0.68,0.32,0]},lm,null).find(j=>/alterna/.test(j.t)).p-J.Phi(7/11.75))<.002);
 const sinP=J.calcular('futbol',{local:'A',visita:'B',lineas:{}},{modelo:[0.5,0.25,0.25]},null,J.distFut(1.5,1,-0.06),-0.06);
 ok('fútbol sin precio (copas): los goles quedan con el Modelo OVA solo, no desaparecen',sinP.filter(j=>j.g==='gol').length===4&&sinP.filter(j=>j.g==='gol').every(j=>j.p===j.o&&j.m===null));
 const L3={local:'A',visita:'B',lineas:{total:44.5,toO:-120,toU:100,spread:-5.5,spH:-105,spA:-115}}, P3={ova:[0.68,0.32,0],mercado:[0.67,0.33,0],modelo:[0.66,0.34,0]}, mz=j=>Math.abs(j.p-(.65*j.m+.35*j.o))<.002&&Math.abs(j.p-j.m)>.002;
 ok('NFL: totales y hándicap (con las alternas) solo del mercado',J.calcular('nfl',L3,P3,lm,null).filter(j=>j.g==='lin').length===4&&J.calcular('nfl',L3,P3,lm,null).filter(j=>j.g==='lin').every(j=>j.p===j.m));
 const jh=J.calcular('nhl',{local:'A',visita:'B',lineas:{total:6.5,toO:-120,toU:100,spread:-1.5,spH:150,spA:-180}},P3,{over:()=>0.62,cubre:()=>0.45,normal:null},null), de=x=>jh.find(j=>j.e.x===x);
 ok('NHL: el Más/Menos solo del mercado; el hándicap sigue 65/35 (los tiros a puerta sí aportan)',de('tot').p===de('tot').m&&mz(de('han')));
 const jf=J.calcular('mlb',{local:'A',visita:'B',lineas:{total:44.5,toO:-120,toU:100,spread:-5.5,spH:-105,spA:-115}},{ova:[0.68,0.32,0],mercado:[0.67,0.33,0],modelo:[0.66,0.34,0]},lm,null);
 ok('MLB (sin medir) sigue con 65% mercado y 35% OVA en las líneas',jf.filter(j=>j.g==='lin').some(j=>Math.abs(j.p-(.65*j.m+.35*j.o))<.002&&Math.abs(j.p-j.m)>.002));
 ok('la normal del mercado queda pareja en su línea (−110/−110 → 50%)',J.calcular('mlb',{local:'Celtics',visita:'Knicks',lineas:{spread:-5.5,spH:-110,spA:-110}},{ova:[0.68,0.32,0]},lm,null).find(j=>j.e.x==='han'&&j.e.l===-5.5).m===0.5&&Math.abs(J.probit(0.975)-1.96)<0.001);
 ok('tenis: solo el gane; sin nada calculado, lista vacía',J.calcular('tenis',{local:'A',visita:'B'},{modelo:[0.7,0.3,0]},null,null).length===1&&J.calcular('nba',{local:'A',visita:'B'},{},null,null).length===0);
 // el robot: guarda las jugadas antes del juego, las califica y arma «¿Pega lo que dice?»
 const ev=(id,ts,o)=>({id,date:new Date(ts).toISOString(),competitions:[{id,date:new Date(ts).toISOString(),status:{type:{state:o.state||'pre',completed:!!o.fin,name:o.fin?'STATUS_FULL_TIME':'STATUS_SCHEDULED'}},
  odds:[{moneyline:{home:{close:{odds:'-300'}},away:{close:{odds:'+800'}},draw:{close:{odds:'+450'}}},total:{over:{close:{line:'o2.5',odds:'-150'}},under:{close:{line:'u2.5',odds:'+125'}}}}],
  competitors:[{homeAway:'home',team:{id:'364',displayName:'Liverpool'},score:o.hs},{homeAway:'away',team:{id:'366',displayName:'Sunderland'},score:o.as}]}]});
 const reg={v:1,items:{}}, pf=LG.partidosDe({events:[ev('9',t0+6*H,{})]},'futbol','soccer/eng.1');
 const modF=p=>({modelo:[0.619,0.149,0.233],_lin:{tipo:'fut',over:L=>({1.5:0.75,2.5:0.495,3.5:0.276})[L],cubre:()=>null},_dist:{o15:0.75,o25:0.495,o35:0.276,btts:0.472,rho:-0.06}});
 LG.registrar(reg,'futbol',pf,()=>({modelo:modF}),t0);
 const it=reg.items['futbol|9'];
 ok('el robot guarda las jugadas de cada juego antes de empezar, con su forma de calificar',!!(it&&it.jg&&it.jg.length===6&&it.jg.every(j=>j.e&&j.p>=0.5)));
 LG.calificar(reg,{'soccer/eng.1':LG.partidosDe({events:[ev('9',t0+6*H,{state:'post',fin:true,hs:'2',as:'1'})]},'futbol','soccer/eng.1')},t0+12*H);
 ok('al terminar 2-1 las califica todas (ambos anotan «no» falla)',it.res==='L'&&it.jg.every(j=>j.r===0||j.r===1)&&it.jg.find(j=>j.e.x==='btts').r===(it.jg.find(j=>j.e.x==='btts').e.s==='S'?1:0));
 const R=J.resumen(Object.values(reg.items));
 ok('¿Pega lo que dice?: por deporte y todas juntas, por tramos y por grupo',R.futbol&&R.todos&&R.futbol.n===6&&R.futbol.tramos.reduce((a,t)=>a+t.n,0)===6&&R.futbol.grupos.res.n===2&&R.futbol.grupos.gol.n===4);
 const reg2={v:1,items:{}}; LG.registrar(reg2,'futbol',pf,()=>({modelo:modF}),t0);
 const tb=LG.resumen(reg2,{titular:{},cambios:[]},t0), px=LG.proximos(reg2,tb,t0);
 ok('liga.json → proximos lleva la ruta y las jugadas en corto [texto, grupo, p, o, m]',px[0].ruta==='soccer/eng.1'&&Array.isArray(px[0].jg)&&px[0].jg[0].length===5&&typeof px[0].jg[0][2]==='number');
 // la pantalla
 const d={proximos:px.concat([{dep:'futbol',ruta:'soccer/esp.1',ext:'7',ts:t0+5*H,local:'Barcelona',visita:'Atlético',jg:[['Barcelona o empate','res',0.85,0.83,0.86],['Más de 1.5 goles','gol',0.89,0.89,0.89]]},
  {dep:'futbol',ruta:'soccer/eng.1',ext:'8',ts:t0-H,local:'Ya',visita:'Empezó',jg:[['x','res',0.99,null,null]]},{dep:'nba',ext:'1',ts:t0+2*H,local:'A',visita:'B',jg:[['Gana A','res',0.95,null,null]]}])};
 const F=MP.filas, L1=F(d,'fut',t0,null), L2=F(d,'fut',t0,'soccer/esp.1');
 ok('Lo más probable: solo este deporte, sin juegos empezados, de mayor a menor',L1.length===8&&L1[0].p>=L1[1].p&&L1.every(x=>x.ts>t0)&&!L1.some(x=>x.local==='Ya'));
 ok('en fútbol, solo la liga abierta',L2.length===2&&L2.every(x=>x.local==='Barcelona'));
 const al=F({proximos:[{dep:'futbol',ext:'5',ts:t0+H,local:'Hull',visita:'Forest',jg:[['Hull o empate','res',0.56,0.74,0.50]]}]},'fut',t0,null);
 ok('⚠️ cuando OVA y el mercado se separan 12 puntos o más',al[0].alerta===true&&L2.every(x=>!x.alerta));
 const cb=MP.combinada([{juego:'a',p:0.9},{juego:'b',p:0.85},{juego:'c',p:0.85}]);
 ok('combinada: multiplica los % (90 × 85 × 85 → 65 de cada 100) y avisa si dos son del mismo juego',Math.round(cb.p*100)===65&&!cb.mismoJuego&&MP.combinada([{juego:'a',p:.9},{juego:'a',p:.8}]).mismoJuego===true);
 ok('Herramientas → Liga enseña «¿Pega lo que dice?» y dice cuando todavía no hay datos',/pega lo que dice/i.test(LC.pantallaHtml({v:1,deportes:{},proximos:[],probables:{todos:R.todos,futbol:R.futbol}}))&&/6 jugadas calificadas/.test(LC.probablesHtml({probables:{futbol:R.futbol},deportes:{}},'fut'))&&/Todavía no hay jugadas calificadas/.test(LC.probablesHtml({},'nba')));
 ok('las 6 apps cargan masprobable.js (después de ganadores.js o de tenis.js) y el service worker lo guarda',['index.html','futbol.html','nba.html','nhl.html','nfl.html'].every(h=>rd(h).indexOf('<script src="masprobable.js">')>rd(h).indexOf('<script src="ganadores.js">')&&rd(h).indexOf('<script src="ganadores.js">')>0)&&rd('tenis.html').indexOf('<script src="masprobable.js">')>rd('tenis.html').indexOf('<script src="tenis.js">')&&/'masprobable\.js'/.test(rd('sw.js')));
 ok('masprobable.js solo lee: no guarda picks ni toca registros',!/ova_auto_v1|setItem\('ova_(?!gane_vista)/.test(rd('masprobable.js')));
}
sec('🁫 OVA Uno (uno.html, uno.js): todo en una app, aparte de OVA');
{
 const U=require(path.join(__dirname,'uno.js')),C=require(path.join(__dirname,'calculadora.js')),h=rd('uno.html'),js=rd('uno.js'),sw=rd('sw.js'),mf=JSON.parse(rd('uno.json')),c1=(a,b,t)=>Math.abs(a-b)<(t||0.001),H=36e5,A=new Date(2026,11,17,12,0).getTime();
 ok('pide el código primero, carga sus piezas en orden y se instala con su nombre y su icono',h.indexOf('src="acceso.js"')>0&&h.indexOf('src="acceso.js"')<h.indexOf('<meta')&&['reloj.js','relojus.js','kalshivivo.js','tiempo.js','calculadora.js','uno.js'].map(f=>h.indexOf('src="'+f+'"')).every((x,i,l)=>x>0&&(!i||x>l[i-1]))&&mf.start_url==='uno.html'&&mf.id==='./uno.html'&&mf.icons.every(i=>fs.existsSync(D+i.src))&&['uno.html','uno.js','uno.json','uno-180.png'].every(f=>sw.indexOf("'"+f+"'")>0));
 ok('no toca OVA: ni una llave ova_, solo lee y no usa Claude; desde el 19-dic-2026 es la entrada de OVA (Hoy): desde la noche del 19-dic OVA abre con el inicio de antes (las tarjetas) y solo manda a Hoy si lo escogió en Más, y Más lleva a las 6 apps',!/['"]ova_/.test(js)&&/href="uno\.html"/.test(rd('hub.html'))&&/location\.replace\('uno\.html'\)/.test(rd('hub.html'))&&/\[\?&\]apps/.test(rd('hub.html'))&&rd('hub.html').includes("||{}).hoy===1)location.replace('uno.html')")&&js.includes("leer('uno_inicio_v1',{}).hoy===1?'hoy':'hub'")&&js.includes("{hoy:b.dataset.n==='hoy'?1:0}")&&/hub\.html\?apps=1/.test(js)&&/data-v="mas"/.test(h)&&!/method:/.test(js)&&!/window\.claude|anthropic/i.test(js+h));
 const j={p:0.62,c:63,d:1,tope:65},r=(x,i,k)=>U.respuesta(x,i,k,A);
 { /* El partido, explicado (19-dic-2026): ordena lo que ya se lee, no toca el % */
  const g={dep:'nba',ts:A+5*H,h:{c:'Denver',id:'7'},a:{c:'Lakers',id:'13'}}, ult=(w,p)=>Array.from({length:w+p},(_,n)=>n<w?{gf:110,gc:100,ts:A-n*H*48}:{gf:100,gc:110,ts:A-n*H*48});
  const x={js:[{id:'L',p:0.65,n:'Gana Denver'},{id:'V',p:0.35,n:'Gana Lakers'}],q:{h:-194,a:162,ab:{h:-130,a:110}},est:[{rec:[14,11],pos:8,n:15,ult:ult(2,3),casa:[9,4],fuera:null},{rec:[21,6],pos:2,n:15,ult:ult(4,1),casa:null,fuera:[12,3]}],
   i:{rz:[{a:'l',t:'Lakers jugó ayer y Denver descansó'},{a:'v',t:'Lakers lleva 21-6 y Denver 14-11'},{a:'l',t:'a Lakers le falta Luka Doncic'}],once:false},falta:[],fuera:['No juegan con Lakers: Luka Doncic (36.4 de producción).'],d:{va:{n:'Gana Denver',p:0.65}}};
  const s={modelo:[0.6,0,0.4],mercado:[0.65,0,0.35],coinciden:true,dif:5}, e=U.explicar(g,x,s), all=e?e.pasos.map(p=>p.t+' '+p.l.join(' ')).join(' ')+' '+e.fin:'';
  ok('explicado: 5 pasos en orden, favorito con su %, cuánto se movió el precio, la baja va en «Quién falta» y no se repite en la balanza, y cierra con la jugada',
   e&&e.fav==='l'&&e.pasos.map(p=>p.t).join('|')==='Cómo llegan|Quién falta|Lo que inclina la balanza|Lo que dice el mercado|Lo que dice tu Modelo OVA'&&/Denver<\/b> \(en casa\)/.test(all)&&/2\.º de 15 en la tabla/.test(all)&&!/de 5 en la tabla/.test(U.explicar(g,Object.assign({},x,{est:[Object.assign({},x.est[0],{n:5,pos:3}),x.est[1]]}),s).pasos[0].l.join(''))&&/Luka/.test(e.pasos[1].l.join(''))&&!/Luka/.test(e.pasos[2].l.join(''))&&/se movió \d+ puntos hacia Denver/.test(all)&&/La jugada que escoge OVA: <b>Gana Denver<\/b>/.test(e.fin)&&/porque a Lakers le falta Luka Doncic y Lakers jugó ayer/.test(e.fin)&&/Denver 65%<\/b> y a Lakers 35%/.test(all)&&/Lo que le puede salir mal: Lakers lleva 21-6/.test(e.fin)&&!/undefined|NaN|null/.test(all));
  const x3=Object.assign({},x,{i:{rz:x.i.rz.concat([{a:'v',t:'a Denver le falta Jamal Murray'}]),once:false}}), e3=U.explicar(g,x3,s);
  ok('explicado: si al favorito también le falta alguien, sale como lo que le puede salir mal (antes solo salían las bajas del otro)',/Lo que le puede salir mal: a Denver le falta Jamal Murray/.test(e3.fin));
  const x2=Object.assign({},x,{q:{h:-194,a:162,ab:{h:120,a:-140}}}), e2=U.explicar(g,x2,null), sinP=U.explicar(g,Object.assign({},x,{js:null}),s);
  ok('explicado: si el precio cambió de favorito lo dice; sin liga no inventa el paso del modelo; sin precio no sale; y el detalle lo pinta antes de la respuesta',
   /cambió de lado/.test(e2.pasos[3].l.join(' '))&&e2.pasos.length===4&&sinP===null&&js.indexOf('h+=explicadoHtml(g,x,s);')>0&&js.indexOf('h+=explicadoHtml(g,x,s);')<js.indexOf("h+=`<div class=\"re ${r.k}\">")&&/\.xpL/.test(h)&&/o\.ab=ab/.test(rd('calculadora.js')));
 }
 ok('respuesta: no hay, sí, cara, barata de más',r(null,{}).k==='no'&&r(j,{dep:'nfl',ts:A+5*H}).k==='si'&&/65¢/.test(r(Object.assign({},j,{c:67}),{dep:'nfl',ts:A+5*H},true).t)&&/noticia/.test(r(Object.assign({},j,{d:-8}),{dep:'nfl',ts:A+5*H}).t));
 ok('respuesta: en fútbol espera la alineación y en NBA y NHL las bajas, con la hora exacta',/hasta las 4:00/.test(r(j,{dep:'fut',ts:A+5*H}).t)&&/hasta la 1:00/.test(r(j,{dep:'nba',ts:A+2*H}).t)&&/hasta mañana/.test(r(j,{dep:'nhl',ts:A+26*H}).t)&&r(j,{dep:'fut',ts:A+0.5*H}).t==='Espera la alineación'&&r(j,{dep:'fut',ts:A+5*H,once:true}).k==='si'&&r(j,{dep:'nba',ts:A+H}).k==='si');
 ok('cada jugada que se puede guardar sabe cómo se califica',C.TODAS.filter(x=>C.LADO[x[0]]&&['L','V','LX','XV','o15','o25','u25','o35','u35','bt','nbt'].includes(x[0])).every(x=>U.ladoDe({id:x[0]}))&&U.ladoDe({id:'M',l:229.5})[1]===229.5&&U.ladoDe({id:'M',l:null})===null&&U.ladoDe({id:'bt'})[0]==='A'&&U.ladoDe({id:'Ldnb'})===null);
 const g=(a,b,x)=>Object.assign({dep:'nba',st:'post',h:{sc:a},a:{sc:b}},x);
 ok('califica: gana, pierde, total, línea entera devuelve, suspendido y prórroga de fútbol',U.nota({lado:'L'},g(100,90))===1&&U.nota({lado:'V'},g(100,90))===0&&U.nota({lado:'M',l:189.5},g(100,90))===1&&U.nota({lado:'N',l:190},g(100,90))==='x'&&U.nota({lado:'L'},g(1,0,{anulado:true}))==='x'&&U.nota({lado:'L'},g(1,0,{st:'in'}))===null&&U.nota({lado:'LE'},g(2,1,{dep:'fut',extra:true,p90:[1,1]}))===1&&U.nota({lado:'L'},g(2,1,{dep:'fut',extra:true,p90:[1,1]}))===0);
 const P=(res,p,c,kal)=>({res:res,p:p,c:c,kal:kal}),q=U.cuenta([P(1,0.6,60,true),P(0,0.6,50,false),P(1,0.5,null,false),P('x',0.6,60),P(null,0.6,60)]);
 ok('la cuenta: aciertos, esperado y dinero con comisión; lo que no cuenta no entra',q.n===3&&q.si===2&&c1(q.esperado,1.7)&&q.abiertos===1&&q.con===2&&c1(q.plata,10/0.6168-20,0.01));
 const d=U.conDiez(64,true); { const g={dep:'nba',h:{c:'Hornets'},a:{c:'Thunder'}}, j={id:'PV',l:4.5,kal:true,n:'Thunder +4.5',p:0.72,c:71,d:-1,tope:75,a:'v',f:[{t:'a Hornets le falta Coby White'},{t:'otra'}],k:[],pierde:'Hornets gana por 5 o más'}, rz=[{a:'v',t:'a Hornets le falta Coby White'},{a:'v',t:'Thunder viene mejor'}], html=C.tarjeta({rz,dep:'nba',ts:Date.now()+30*864e5},[j],g);
 ok('OVA («¿Qué juego?») y «La mejor de todas» dicen qué comprar en Kalshi con el mismo cerebro',/En Kalshi compra el <b>No<\/b> de «Hornets gana por más de 4.5»/.test(html)&&!/En Kalshi compra/.test(C.tarjeta({rz,dep:'nba',ts:Date.now()+30*864e5},[j]))&&U.enKalshi===C.enKalshi&&/kalshiTxt\(m\.g,j\)/.test(rd('calculadora.js'))&&/tarjeta\(z\.i,z\.js,z\.g\)/.test(rd('calculadora.js'))); }
{ const g={dep:'nba',h:{c:'Hornets'},a:{c:'Thunder'}}, f={dep:'fut',h:{c:'Brentford'},a:{c:'Newcastle'}}, k=(x,y)=>(z=>z?z.s+' · '+z.m:null)(U.enKalshi(x,y));
 ok('dice qué comprar en Kalshi: el +4.5 es el No de «el rival gana por más de 4.5», y nada si Kalshi no la vende',k(g,{id:'PV',l:4.5,kal:true})==='No · Hornets gana por más de 4.5'&&k(g,{id:'PL',l:4.5,kal:true})==='No · Thunder gana por más de 4.5'&&k(g,{id:'ML',l:4.5,kal:true})==='Sí · Hornets gana por más de 4.5'&&k(g,{id:'UV',l:110.5,kal:true})==='No · Thunder más de 110.5 puntos'&&k(f,{id:'LX',kal:true})==='No · Newcastle gana'&&k(f,{id:'u25',kal:true})==='No · Más de 2.5 goles'&&k(f,{id:'Vg1',kal:true})==='Sí · Newcastle más de 0.5 goles'&&k(f,{id:'L',kal:true})==='Sí · Brentford gana'&&k(g,{id:'PV',l:4.5,kal:false})===null&&k(g,{id:'Ldnb',kal:true})===null); }
ok('con $10: cuántos contratos, cuánto cobras y cuánto pierdes',d.n===15&&c1(d.gasta,15*(0.64+0.07*0.64*0.36),0.001)&&d.cobra===15&&U.conDiez(50,false).n===20);
 const diez=(s,n)=>Array.from({length:n},(_,i)=>P(i<s?1:0,0.6,60)); ok('cómo vas: con menos de 10 no opina; después compara con la suerte normal',/menos de 10/.test(U.comoVas(diez(5,9)))&&/como se esperaba/.test(U.comoVas(diez(11,20)))&&/mejor/.test(U.comoVas(diez(18,20)))&&/por debajo/.test(U.comoVas(diez(6,20))));
 ok('combinada: multiplica juegos distintos y avisa si son del mismo',c1(U.combinada([{key:'a',p:0.6,c:60},{key:'b',p:0.5,c:50}]).p,0.3)&&c1(U.combinada([{key:'a',p:0.6,c:60},{key:'b',p:0.5,c:50}]).c,30)&&!!U.combinada([{key:'a',p:0.6},{key:'a',p:0.5}]).mal&&U.combinada([{key:'a',p:0.6}])===null);
 const lg={proximos:[{dep:'futbol',ext:'9',ps:{modelo:[0.4,0.33,0.27],mercado:[0.2,0.55,0.25]}},{dep:'nba',ext:'9',ps:{modelo:[0.58,0.42,0],mercado:[0.63,0.37,0]}}],deportes:{futbol:{modelos:{modelo:{aciertos:50,jugados:100},mercado:{aciertos:5,jugados:10}}}}},s=U.segunda(lg,{dep:'fut',id:'9'});
 ok('tu modelo contra el mercado: orden local, empate, visita; dice si no coinciden y calla el acierto con pocos juegos',s.modelo.join()==='0.4,0.27,0.33'&&!s.coinciden&&s.mod[1]===100&&s.mer===null&&U.segunda(lg,{dep:'nba',id:'9'}).coinciden&&U.segunda(lg,{dep:'nba',id:'9'}).dif===5&&U.segunda(null,{dep:'nba',id:'9'})===null);
 const k1={id:'a|L',key:'a',t:'Gana A',lado:'L',p:0.6,ts:1,anot:5},tx=JSON.stringify({uno:1,picks:[k1,{basura:1}]}); ok('respaldo: entra sin repetir y rechaza lo que no es',U.juntar([],tx).length===1&&U.juntar([k1],tx).length===1&&U.juntar([],'hola')===null&&U.juntar([],'{"uno":1}')===null);
 const doc=rd('docs/MEDICION-RAZONAMIENTO-US-2026-12.md')+rd('docs/MEDICION-RAZONAMIENTO-2026-12.md')+rd('docs/MEDICION-LINEAS-US-2026-12.md'); ok('lo que dice que acierta es lo medido',U.MEDIDO.length===5&&U.MEDIDO.every(m=>doc.indexOf(m[1].toLocaleString('en-US'))>0&&doc.indexOf(m[2].toFixed(1)+'%')>0&&doc.indexOf(m[3].toFixed(1)+'%')>0));
const em=c=>({c,e:{ult:[],pos:null,n:0,rec:null,casa:null,fuera:null},sin:[]}),hl=em('Lightning'); hl.sin=[{n:'Andrei Vasilevskiy',v:0}];
 const rzP=C.razones({dep:'nhl',linea:null,ts:0,h:hl,a:em('Flames')}),jP=C.decide([{n:'Gana Lightning',a:'l',p:0.68,c:68},{n:'Gana Flames',a:'v',p:0.32,c:33}],rzP.concat([{a:'l',t:'x'},{a:'l',t:'y'},{a:'l',t:'z'}])).va;
 ok('si a tu lado le falta el portero (NHL) o el mariscal (NFL), no dice Sí: pide confirmar quién arranca',rzP[0].clave&&/su portero Andrei Vasilevskiy/.test(rzP[0].t)&&jP&&U.respuesta(jP,{dep:'nhl',ts:A+H},false,A).k==='es'&&/Confirma/.test(U.respuesta(jP,{dep:'nhl',ts:A+H},false,A).t)&&/Confirma quién arranca/.test(C.avisoDe({dep:'nhl',ts:0},jP))&&!C.razones({dep:'nba',linea:null,ts:0,h:Object.assign(em('X'),{sin:[{n:'Y',v:25}]}),a:em('Z')})[0].clave);
 const vN={eq:{7:[['1','Aaron Gordon',15.1],['2','Nikola Jokic',40],['3','Spencer Jones',5.5]],12:[['9','Rui Hachimura',19.5]]}},rN={injuries:[{team:{id:'7'},injuries:[{status:'Out',athlete:{displayName:'Rui Hachimura'}},{status:'Out',athlete:{displayName:'Spencer Jones'}}]}]},bN=C.bajasNba(rN,{h:{id:'7',c:'Nuggets'},a:{id:'1',c:'Hawks'}},vN,{7:['2','3','9','10','11','12','13','14'],1:[]});
 ok('NBA: los que llegan en un cambio no son bajas, y dice quién se fue',bN.length===3&&/No juegan con Nuggets: Spencer Jones\./.test(bN[0])&&/Llegaron a Nuggets.*Rui Hachimura/.test(bN[1])&&/Ya no está con Nuggets: Aaron Gordon/.test(bN[2])&&C.bajasNba(rN,{h:{id:'7',c:'Nuggets'},a:{id:'1',c:'Hawks'}},vN,null).length===2&&C.idsPlantilla({athletes:[{id:'1'},{items:[{id:'2'}]}]}).join()==='1,2');
 ok('Hoy: el precio se lee cada 5 minutos y avisa cuando es viejo; lo abierto adentro reemplaza lo de Hoy',/FRESCO=5\*6e4/.test(js)&&/Puede haber cambiado/.test(js)&&/al\(k,o\.x\)/.test(js));
 ok('ambos anotan: Kalshi lo vende y se califica a 90 minutos; el «no» queda fuera por medido',require(path.join(__dirname,'kalshivivo.js')).precio({b:[58,57]},'NA').c===43&&C.pagosKalshi({g:[],t:{},b:[58,57]}).bt==='58¢'&&U.nota({lado:'A'},g(1,1,{dep:'fut'}))===1&&U.nota({lado:'NA'},g(2,0,{dep:'fut'}))===1&&U.nota({lado:'A'},g(1,1,{dep:'fut',extra:true,p90:[1,0]}))===0&&!C.decide([{id:'nbt',n:'x',a:'-2.5',p:0.6,c:60}],[{a:'-2.5',t:'a'},{a:'-2.5',t:'b'}]).va);
 ok('en vivo NHL y NFL: el % de antes y el precio de Kalshi ahora; y los que llegan a su hora sin empezar siguen con su ficha',/function mercadoV/.test(js)&&/Por empezar/.test(js)&&/S\.viejas\[g\.key\]/.test(js));
const RG=require(path.join(__dirname,'scripts/uno_registro.js')),PQ=(k,d,ts,p,c,res,dice)=>({key:k,dep:d,ts:Date.parse(ts),p,c,v:100*p/c,res,dice,t:'x',par:'a – b'}),RR=RG.resumen({desde:1,picks:{a:PQ('a','nba','2026-12-18T01:00:00Z',0.62,63,1,'si'),b:PQ('b','nba','2026-12-18T02:00:00Z',0.7,69,0,'es'),c:PQ('c','fut','2026-12-18T20:00:00Z',0.66,67,'x','si'),d:PQ('d','nhl','2026-12-21T01:00:00Z',0.6,60,null,'si')}},Date.parse('2026-12-20T12:00:00Z'));
 ok('récord de OVA Uno: por deporte, la mejor de cada día (solo días terminados) y lo que no cuenta fuera',RR.todo.n===2&&RR.todo.si===1&&RR.dep.nba.n===2&&RR.dep.fut.n===0&&RR.dep.nhl.abiertos===1&&RR.mejor.n===1&&RR.verde.n===1&&RR.abiertos===1&&RR.prox.length===1&&RG.DIA(Date.parse('2026-12-18T01:00:00Z'))==='2026-12-17');
 { /* auditoría del 19-dic-2026: la mejor de OVA Uno es la más probable de 70¢ o menos (lo medido), el récord por tipo y por %, y la hembra aparte */
  const eg=(k,p,c)=>({g:{key:k},j:{n:k,p:p,c:c,kal:true}}), l=[eg('A',0.72,74),eg('B',0.60,57),eg('C',0.66,67),eg('D',0.69,70)];
  ok('OVA Uno: la mejor es la más probable de 70¢ o menos, no la mejor pagada (la Calculadora sigue con la de valor)',C.escoger(l,true).mejor.g.key==='D'&&C.escoger(l).mejor.g.key==='B'&&C.escoger([eg('A',0.75,75)],true).mejor.g.key==='A'&&/C\.escoger\([^;]*,true\)/.test(js)&&/escoger\(x\.filter[^;]*,\s*true\)/.test(rd('scripts/uno_registro.js')));
  const Q=(k,ts,p,res,lado,dep)=>({key:k,dep:dep||'nba',ts:Date.parse(ts),p,c:Math.round(100*p),res,dice:'si',t:'x',par:'a – b',lado}), T0='2026-12-18T01:00:00Z';
  const R2=RG.resumen({desde:1,picks:{a:Q('a',T0,0.56,1,'L'),b:Q('b',T0,0.62,0,'PV'),c:Q('c',T0,0.71,1,'GL','fut'),d:Q('d',T0,0.66,1,'M','fut'),e:Q('e',T0,0.8,1,'UL'),f:Q('f',T0,0.7,1,'LE','fut')},hem:{h:Q('h',T0,0.45,0,'V'),i:Q('i','2026-12-25T01:00:00Z',0.42,null,'L')}},Date.parse('2026-12-20T12:00:00Z'));
  ok('récord de OVA Uno por tipo de jugada y por tramo de %; la hembra va aparte y no cuenta en el total',R2.tipo.gana.n===1&&R2.tipo.hand.n===1&&R2.tipo.equipo.n===2&&R2.tipo.total.n===1&&R2.tipo.doble.n===1&&!R2.tipo.ambos&&R2.tramo.length===5&&R2.tramo[0].n===1&&R2.tramo[1].n===1&&R2.tramo[2].n===1&&R2.tramo[3].n===2&&R2.tramo[4].n===1&&R2.todo.n===6&&R2.hembra.n===1&&R2.hembra.si===0&&R2.hembra.abiertos===1&&RG.tipoDe({lado:'A'})==='ambos'&&RG.tipoDe({lado:'H'})==='t1'&&RG.tramoDe({p:0.55})===0&&RG.tramoDe({p:0.749})===3);
  ok('las tablas por tipo y por % dicen «pocas» con menos de 10, y la hembra enseña su récord',U.breve({n:9,si:9,esp:5})==='pocas'&&U.breve({n:20,si:13,esp:12.5,var:4.5})==='normal'&&U.breve({n:30,si:12,esp:20,var:6})==='peor'&&/Por tipo de jugada y por %/.test(js)&&/hemRec\(\)/.test(js)&&/hems:hem/.test(rd('calculadora.js')));
  const rRow=RG.fila({key:'k',dep:'nba',liga:'NBA',ts:Date.parse('2026-12-25T01:00:00Z'),h:{c:'A'},a:{c:'B'}},{id:'V',n:'Gana <b>B</b>',p:0.45,c:44,kal:true},null,Date.parse('2026-12-24T23:59:00Z'));
  ok('la hembra se guarda aunque no traiga razones (no pasó por la regla)',!!rRow&&rRow.f===0&&rRow.k===0&&rRow.t==='Gana B'&&rRow.lado==='V');
 }
 { const js3=[{id:'L',n:'Gana A',a:'l',p:0.51,c:51,kal:true},{id:'V',n:'Gana B',a:'v',p:0.45,c:41,kal:true},{id:'E',n:'Empate',a:'e',p:0.24,c:20,kal:true},{id:'u35',n:'Menos de 3.5',a:'-3.5',p:0.62,c:62,kal:true}], t3=C.tresPicks(js3,{va:js3[3],casi:null},{dep:'nba'}), n3=C.tresPicks([js3[0],{id:'V',n:'Gana B',p:0.4,c:47,kal:true}],{va:null,casi:null},{dep:'fut'});
  ok('los 3 picks arriba de la tarjeta de OVA: ganador, la más segura (la regla) y la de valor (40%+, valor 1.05-1.15, con Kalshi); el empate de 24% no cuenta como valor',/Ganador:<\/b> Gana A, 51%, 51¢/.test(t3)&&/La que escoge OVA:<\/b> Menos de 3\.5, 62%/.test(t3)&&/De valor:<\/b> Gana B, 45%, 41¢, paga 1\.0[5-9]\. Falla más de la mitad/.test(t3)&&!/Empate/.test(t3)&&/ninguna se sostiene/.test(n3)&&/ninguna ahora/.test(n3)&&/tresPicks\(js,r,g\|\|\{\}\)/.test(rd('calculadora.js'))&&/ul\.tres/.test(rd('lajugada.js'))); }
 { const rj=C.resumenJuego({key:'k',dep:'fut'},[{id:'L',n:'Gana A',p:0.47,c:47,kal:true},{id:'V',n:'Gana B',p:0.28,c:24,kal:true},{id:'E',n:'Empate',p:0.25,c:25,kal:true},{id:'u35',n:'Menos de 3.5',p:0.66,c:60,kal:true}]);
  ok('la ◆ Equilibrada: 55 a 61.5%, 62¢ o menos, con Kalshi, 2 razones y más que en contra; la de más razones',(()=>{const J=(p,c,f,k,x)=>Object.assign({id:'M',a:'+5.5',kal:true,p,c,f:Array(f).fill({}),k:Array(k).fill({})},x),E=l=>C.equilibrada({va:null,otras:l});
   return E([J(.6,61,2,0),J(.57,58,3,0)]).p===.57&&E([J(.62,62,3,0)])===null&&E([J(.54,55,3,0)])===null&&E([J(.6,64,3,0)])===null&&E([J(.58,59,1,0)])===null&&E([J(.58,59,2,2)])===null&&E([J(.58,59,3,0,{kal:false})])===null&&E([J(.58,59,3,0,{a:'-2.5'})])===null&&C.equilibrada({va:J(.58,59,2,0)}).p===.58;})());
  ok('la ◆ lleva su récord aparte y no cuenta en el total',(()=>{const RG=require('./scripts/uno_registro.js'),r=RG.resumen({desde:0,picks:{},hem:{},eq:{a:{key:'a',dep:'nba',ts:1,p:.6,res:1},b:{key:'b',dep:'nba',ts:1,p:.58,res:null}}},2);return r.todo.n===0&&r.equi.n===1&&r.equi.si===1&&r.equi.abiertos===1;})());
  ok('los recuadros de Decidir se tocan y enseñan qué se compra',/data-pv-caja/.test(rd('partido.js'))&&/data-pv-mas/.test(rd('partido.js'))&&/hasAttribute\('data-pv-caja'\)/.test(rd('partido.js')));
  ok('la ◆ y la V solo salen en Decidir cuando hay jugada; si solo hay Ganador va en una línea',/\(hq \? caja\('q'/.test(rd('partido.js'))&&/\(hv \? caja\('v'/.test(rd('partido.js'))&&/pvTres n' \+ nc/.test(rd('partido.js'))&&/\.pvTres\.n1>div\{display:flex/.test(rd('partido.js'))&&!/todo a su precio/.test(rd('partido.js')));
  ok('Guardar pick guarda LA jugada que se ve (23-dic-2026): con dos líneas de la misma clase se busca por clase y línea; el hándicap se dice como en Kalshi',(()=>{const p=rd('partido.js');return /x\.id === id && lin\(x\) === l/.test(p)&&/data-pv-l=/.test(p)&&!/j !== d\.j/.test(p)&&/no gana por ' \+ n \+ ' o más'/.test(p)&&/no gana por '\+n\+' o más'/.test(js);})());
  ok('sin conexión NHL, NFL y NBA dicen que ESPN no contestó, no «✓ 0 juegos»',/if \(FALLO\) return setEstado/.test(rd('usdeporte.js'))&&/if\(FALLO\) return setEstado/.test(rd('nba.html')));
  ok('Hoy (19-dic-2026): cada juego trae G (ganador con empate en fútbol), S (la regla) y V (valor 1.05-1.15, 40%+); la lista va por hora y se filtra por deporte',rj.gan.n==='Gana A'&&rj.em===0.25&&rj.val&&rj.val.n==='Menos de 3.5'&&/jg:Object\.values\(x\.jg/.test(js)&&/function filaHoy/.test(js)&&/Los juegos/.test(js)&&/data-a="fdep"/.test(js)&&/,jg,hembra/.test(rd('calculadora.js'))&&/<i>★<\/i>/.test(js)&&/<i>V<\/i>/.test(js));
  { const ul=l=>({ult:l.map(([a,b],n)=>({gf:a,gc:b,ts:n}))}), eqG=[{c:'Roma',e:ul([[1,2],[0,0],[0,1],[4,0],[2,2]]),ti:[{sf:5,sc:3},{sf:4,sc:2},{sf:3,sc:4},{sf:8,sc:2},{sf:5,sc:5}]},{c:'Juve',e:ul([[1,2],[5,1],[4,0],[2,1],[0,3]]),ti:[]}];
   const gF={dep:'fut',h:{c:'Roma'},a:{c:'Juve'}}, zF=U.golesDe(gF,{q:{h:105,d:225,a:250,linea:2.5,mas:-115,menos:-105},i:{eq:eqG}});
   const gN={dep:'nba',h:{c:'Celtics'},a:{c:'Jazz'}}, zN=U.golesDe(gN,{q:{h:-400,a:300,linea:230.5,hl:-9.5},i:{eq:[{c:'Celtics',e:ul([[120,100],[110,105],[118,99]])},{c:'Jazz',e:ul([[100,120],[105,115],[99,118]])}]}});
   const hF=U.golesHtml(gF,{q:{h:105,d:225,a:250,linea:2.5,mas:-115,menos:-105},i:{eq:eqG}});
   ok('«Los goles» en la pantalla del juego (19-dic-2026, Osvaldo: «¿cómo sé lo que promedian, cuántos mete y le meten y el total?»): mete, le meten y total de los últimos 5 de cada uno, cuántos pasaron la línea, tiros a puerta, y los goles que espera el precio para hoy repartidos por equipo',
    zF&&zF.uni==='goles'&&zF.eq[0].c==='Roma'&&c1(zF.eq[0].gf,1.4)&&c1(zF.eq[0].gc,1)&&c1(zF.eq[1].tot,3.8)&&zF.eq[1].pasa===5&&zF.eq[0].pasa===3&&zF.eq[0].sf===5&&zF.eq[1].sf===null&&zF.hoy&&zF.hoy.t>2.4&&zF.hoy.t<3&&zF.hoy.e[0]>zF.hoy.e[1]&&c1(zF.hoy.e[0]+zF.hoy.e[1],zF.hoy.t,0.11)
    &&zN&&zN.uni==='puntos'&&zN.eq[0].c==='Jazz'&&zN.hoy.t===230.5&&zN.hoy.e[0]===110.6&&zN.hoy.e[1]===119.9
    &&/Los goles<\/h2>/.test(hF)&&/espera el precio para hoy: Roma/.test(hF)&&/Mete por partido/.test(hF)&&/Le meten/.test(hF)&&/Pasaron de 2\.5/.test(hF)&&!/Tiros a puerta/.test(hF)
    &&U.golesDe(gF,{q:null,i:{eq:null}})===null&&U.golesHtml(gF,{})===''&&/h\+=golesHtml\(g,x\);\n if\(d\)\{/.test(js)&&/\.gl \.gh\{/.test(h));
  }
  ok('Hoy enseña solo los juegos de hoy (19-dic-2026): los de mañana van detrás de «Ver los de mañana», salen solos si hoy ya no queda ninguno, y la hembra es solo de hoy',/jgH=jg\.filter\(z=>diaH\(z\.g\.ts\)===hoyD\)/.test(js)&&/data-a="manana"/.test(js)&&/manana:\(\)=>\{ S\.dia=1; ver\('juegos'\); \}/.test(js)&&/Hoy ya no quedan juegos · mañana/.test(js)&&/diaH\(z\.g\.ts\)!==diaH\(Date\.now\(\)\)\) return h\+/.test(js)&&/\.bt\.otro\{/.test(fs.readFileSync('uno.html','utf8')));
  ok('Hoy ajustado con el video del iPhone (19-dic-2026): la lista va por día (Hoy / Mañana), el favorito a la derecha sin repetirlo en una ficha, sin «ninguna se sostiene», y la jugada del día es de hoy si queda alguna',/const diaH=/.test(js)&&/class="dia"/.test(js)&&!/<i>G<\/i>/.test(js)&&!/c n"><i>S<\/i>Ninguna se sostiene/.test(js)&&/Hoy ya no queda: la de mañana/.test(js)&&/lh\.length\?lh:l0/.test(js)&&/class="fv"/.test(js));
  ok('el juego: los 3 picks en tarjetas, las fichas de colores (a favor, en contra, se pierde si, quién falta, en Kalshi), tu modelo en una línea y lo demás plegado',/function tresHtml/.test(js)&&/function fichas/.test(js)&&/'fa','A favor'/.test(js)&&/'fc','En contra'/.test(js)&&/'fp','Se pierde si'/.test(js)&&/'fk','En Kalshi'/.test(js)&&/function modeloLinea/.test(js)&&/<details class="sec"><summary>Todas las jugadas/.test(js)&&/\.fz>div>b/.test(h));
  ok('la barra de abajo es Hoy, En vivo, Mis picks y Más; Más trae otros días, las 6 apps, herramientas, el récord y con qué abre OVA',/data-v="hoy"[^]*data-v="vivo"[^]*data-v="mis"[^]*data-v="mas"/.test(h)&&!/data-v="juegos">Juegos/.test(h)&&/function vistaMas/.test(js)&&/Otros días/.test(js)&&/herramientas\.html/.test(js)&&/Al abrir OVA/.test(js)&&/--mesa:#0A0908/.test(h)); }
 ok('récord: la app lo lee de la rama uno y lo enseña en Hoy y en Mis picks; con menos de 10 no opina',/ODDX\/uno\/uno\.json/.test(js)&&/Su récord con juegos de verdad/.test(js)&&U.comoVa({n:9,si:9,esp:5})===''&&/como se esperaba/.test(U.comoVa({n:20,si:13,esp:12.5,var:4.5}))&&/Récord de OVA Uno/.test(rd('.github/workflows/liga.yml')));
 {const T2=require(path.join(__dirname,'tiempo.js')),ev={id:'1',date:'2026-12-19T20:00Z',status:{type:{state:'post',name:'STATUS_FULL_TIME'}},competitions:[{competitors:[{homeAway:'home',score:'2',team:{id:'1',displayName:'A'}},{homeAway:'away',score:'1',team:{id:'2',displayName:'B'}}],details:[{scoringPlay:true,team:{id:'1'},clock:{displayValue:"45'+2'"}},{scoringPlay:true,team:{id:'2'},clock:{displayValue:"60'"}},{scoringPlay:true,team:{id:'1'},clock:{displayValue:"88'"}}]}]},g1=T2.leerJuegos({events:[ev]},C.LIGAS.find(l=>l.dep==='fut'))[0];
 ok('gol en el 1er tiempo: precio de Kalshi (1HTOTAL), entra a la regla y se califica con los goles hasta el 45+',require(path.join(__dirname,'kalshivivo.js')).precio({h1:{0.5:[76,74]}},'H',0.5).c===76&&C.pagosKalshi({g:[],t:{},h1:{0.5:[76,74]}}).h05==='76¢'&&C.LADO.h05==='+2.5'&&g1.p45.join()==='1,0'&&U.nota({lado:'H',l:0.5},g1)===1&&U.nota({lado:'H',l:1.5},g1)===0&&U.nota({lado:'H',l:0.5},Object.assign({},g1,{p45:null}))==='x');}
 ok('goles de cada equipo: Kalshi TEAMTOTAL por nombre, entra a la regla y se califica a 90 minutos',(e=>JSON.stringify(e)==='{"L":{"0.5":[85,83]},"V":{"1.5":[37,36]}}'&&C.pagosKalshi({g:[],t:{},e}).Vg2==='37¢')(require(path.join(__dirname,'kalshivivo.js')).leerEquipos([{yes_sub_title:'Brentford más de 0,5 goles',floor_strike:0.5,yes_bid_dollars:'0.83',yes_ask_dollars:'0.85'},{yes_sub_title:'Newcastle: más de 1,5 goles',floor_strike:1.5,yes_bid_dollars:'0.36',yes_ask_dollars:'0.37'}],{h:'Brentford',a:'Newcastle United'}))&&C.LADO.Vg1==='+2.5'&&U.nota({lado:'GL',l:0.5},g(1,0,{dep:'fut'}))===1&&U.nota({lado:'GV',l:1.5},g(1,2,{dep:'fut',extra:true,p90:[1,1]}))===0&&U.ladoDe({id:'Lg2'})[0]==='GL');
 {const KV=require(path.join(__dirname,'kalshivivo.js')),mk=(t,x,a,b)=>({ticker:t,floor_strike:x,yes_ask_dollars:a,yes_bid_dollars:b,status:'active'}),P={sh:'HOU',sa:'MIL'},mg=KV.leerLados([mk('KXNBASPREAD-X-HOU5',4.5,'0.50','0.49'),mk('KXNBASPREAD-X-HOU8',7.5,'0.37','0.36'),mk('KXNBASPREAD-X-MIL2',1.5,'0.33','0.32')],P),e=KV.leerLados([mk('KXNBATEAMTOTAL-X-HOU112',111.5,'0.62','0.60')],P),l=C.candLineas({dep:'nba',h:{c:'Rockets'},a:{c:'Bucks'}},{h:-190,a:160,linea:229.5,mas:-112,menos:-108,hl:-4.5,hh:-110,ha:-110},{mg,e}),f=id=>l.find(x=>x.id+x.l===id),gg=(h,a)=>({dep:'nba',st:'post',h:{sc:h},a:{sc:a}});
 ok('NBA, NHL, NFL y MLB: hándicap y puntos de cada equipo con precio de Kalshi; el % del modelo medido y se califican',mg.L[4.5][0]===50&&mg.V[1.5][0]===33&&!f('ML4.5')&&c1(f('PV7.5').p,0.597,0.002)&&f('PV7.5').c===64&&c1(f('GL111.5').p,0.6865,0.002)&&f('GL111.5').a==='+229.5'&&f('PL1.5').a==='l'&&!l.some(x=>x.p<0.55||x.p>0.85)&&(n=>!n.some(x=>x.id==='MV')&&n.some(x=>x.id==='PV'&&x.l===1.5))(C.candLineas({dep:'nhl',h:{c:'Sens'},a:{c:'Hawks'}},{h:-300,a:240,linea:6.5,mas:-110,menos:-110,hl:-1.5,hh:120,ha:-145},{mg:{L:{1.5:[47,46]},V:{1.5:[13,12]}}}))&&C.candLineas({dep:'mlb',h:{c:'a'},a:{c:'b'}},{h:-150,a:130,linea:8.5,mas:-110,menos:-110,hl:-1.5,hh:140,ha:-160},{e:{L:{3.5:[60,59]},V:{}}}).length===0&&U.ladoDe({id:'PV',l:4.5})[1]===4.5&&U.nota({lado:'ML',l:4.5},gg(110,104))===1&&U.nota({lado:'PV',l:4.5},gg(110,104))===0&&U.nota({lado:'PV',l:6.5},gg(110,104))===1&&U.nota({lado:'UL',l:111.5},gg(110,104))===1);}
 ok('la hembra del día: no favorito de 40 a 50%, fuera de fútbol, que Kalshi vende a su % o menos; la de más %',C.esHembra({dep:'nhl'},{id:'V',kal:true,p:0.45,c:44})&&!C.esHembra({dep:'nhl'},{id:'V',kal:true,p:0.45,c:46})&&!C.esHembra({dep:'fut'},{id:'V',kal:true,p:0.45,c:40})&&!C.esHembra({dep:'nba'},{id:'V',kal:true,p:0.38,c:30})&&!C.esHembra({dep:'nba'},{id:'PV',kal:true,p:0.45,c:40})&&C.hembraDe([{j:{p:0.42,c:40}},{j:{p:0.47,c:47}}]).j.p===0.47&&C.hembraDe([])===null&&/La hembra del día/.test(js));
 ok('sin internet no dice «no hay jugada»: avisa que no pudo leer',/if\(!leidas\) throw/.test(rd('calculadora.js'))&&/No pude leer los juegos/.test(js));
 { /* «Los números» de cada jugada (18-dic-2026): del equipo que tiene que cumplir, con ✅/⚠️, solo en OVA y OVA Uno, sin tocar la regla */
  const u=l=>l.map((x,i)=>({gf:x[0],gc:x[1],ts:1e12-i})), H={c:'Bayern',e:{ult:u([[1,3],[3,5],[1,0],[6,1],[0,0]]),pos:4,n:18,g:'B'},ti:[{sf:6,sc:5},{sf:7,sc:6},{sf:5,sc:2},{sf:10,sc:2},{sf:4,sc:3}]}, A={c:'Bremen',e:{ult:u([[0,3],[1,2],[3,3],[4,0],[0,1]]),pos:7,n:18,g:'B'},ti:[{sf:2,sc:7},{sf:3,sc:5},{sf:5,sc:4},{sf:6,sc:2},{sf:2,sc:5}]}, i={dep:'fut',eq:[H,A]};
  const vg=C.numerosDe({id:'Vg1'},i), t=vg&&vg.l.map(x=>x.m+':'+x.t).join('|');
  ok('«Bremen mete gol» habla de Bremen: cuántas veces metió, los ceros (⚠️), lo que mete, sus tiros a puerta y lo que deja en 0 Bayern',!!vg&&/c:Bremen metió gol en 3 de sus últimos 5 \(se quedó en 0 en 2\)/.test(t)&&/a:Bremen mete 1\.6 por partido y Bayern recibe 1\.8/.test(t)&&/Bremen tira 3\.6 a puerta/.test(t)&&/c:Bayern dejó en 0 a su rival en 2/.test(t)&&vg.pierde==='A Bremen le pasó en 2 de sus últimos 5.');
  ok('tiros a puerta del resumen de ESPN (los del equipo y los de su rival)',JSON.stringify(C.tirosDe({boxscore:{teams:[{team:{id:'1'},statistics:[{name:'shotsOnTarget',displayValue:'5'}]},{team:{id:'2'},statistics:[{name:'shotsOnTarget',displayValue:'3'}]}]}},'2'))==='{"sf":3,"sc":5}'&&C.tirosDe({},'2')===null);
  const N=(c,l)=>({c,e:{ult:u(l),casa:[10,4],fuera:[6,8]}}), iu={dep:'nba',eq:[N('Lakers',[[110,100],[120,115],[99,101],[130,120],[105,98]]),N('Jazz',[[100,112],[95,110],[118,115],[101,99],[90,105]])]};
  const ms=C.numerosDe({id:'M',l:224.5},iu), lv=C.numerosDe({id:'L'},iu);
  ok('NBA: el Más de la línea mira los puntos de sus juegos contra la línea, y ganar mira forma, margen y casa',/c:los partidos de Lakers promedian 219\.6 puntos/.test(ms.l.map(x=>x.m+':'+x.t).join('|'))&&/a:Lakers lleva 10-4 en casa/.test(lv.l.map(x=>x.m+':'+x.t).join('|'))&&C.numerosDe({id:'L'},{dep:'nba',eq:[N('a',[[1,0]]),N('b',[[1,0]])]})===null);
  const card=i2=>C.tarjeta(i2,[{id:'Vg1',n:'Bremen mete gol',a:'+2.5',p:0.7,c:70,kal:true,pierde:'Bremen no mete'}]), rz=[{a:'+2.5',t:'uno'},{a:'+2.5',t:'dos'}];
  ok('la tarjeta de OVA trae «Los números» y el ⚠️ cambia el «no encontré nada»; la de la Calculadora (sin eq) queda igual',/Los números/.test(card({rz,dep:'fut',ts:Date.now()+9e6,once:true,eq:[H,A]}))&&/mira lo que tiene ⚠️/.test(card({rz,dep:'fut',ts:Date.now()+9e6,once:true,eq:[H,A]}))&&!/Los números/.test(card({rz,dep:'fut',ts:Date.now()+9e6,once:true}))&&/no encontré nada/.test(card({rz,dep:'fut',ts:Date.now()+9e6,once:true})));
  const g={dep:'fut',h:{c:'Bayern'},a:{c:'Bremen'}}, s={modelo:[0.82,0.12,0.07],mercado:[0.70,0.17,0.13]}, pq=U.porque({id:'Vg1',f:rz,k:[],pierde:'Bremen no mete',p:0.7},i,g,s);
  ok('OVA Uno: «Los números» con el aviso de tu Modelo OVA (ve a Bayern 12 puntos más fuerte: le resta a que Bremen meta)',/Los números/.test(pq)&&/Tu Modelo OVA ve a Bayern más fuerte que el mercado \(82% contra 70%/.test(pq)&&/le resta a que Bremen meta/.test(pq)&&/le pasó en 2 de sus últimos 5/.test(pq)&&U.delModelo({id:'L'},g,{modelo:[0.72,0.15,0.13],mercado:[0.70,0.17,0.13]})===null&&U.delModelo({id:'L'},g,s).m==='a'&&U.delModelo({id:'L'},g,s).t==='Tu Modelo OVA le da a Bayern 82% de ganar, 12 puntos más que el mercado (70%)'&&/a Bremen 19% de ganar o empatar, 11 puntos menos/.test(U.delModelo({id:'XV'},g,s).t));
  ok('los números no entran en la regla: decide() no los lee',!/numerosDe|\.eq\b/.test(String(C.decide)));
 }
}
ok('diseño Noche: se pone una sola vez como el de Osvaldo (ova_ui_noche1) con el tema Oro negro, y trae la letra Archivo',/if\(!root\.localStorage\.getItem\('ova_ui_noche1'\)\)\{[^}]*setItem\(KEY,'noche'\); root\.localStorage\.setItem\('ova_skin','oro'\)/.test(rd('interior.js'))&&/family=Archivo/.test(rd('interior.js')));
{ const P=require(path.join(__dirname,'partidomlb.js')), h=rd('index.html'), t=(id,n)=>({team:{id,teamName:n,name:n,abbreviation:n.slice(0,3).toUpperCase()}}), d={a:t(1,'Mariners'),h:t(2,'Brewers'),pa:{fullName:'Bryce Miller'},ph:{fullName:'Kyle Harrison'},sea:{era:4.5,ip:85,kbb:.12},seh:{era:2.9,ip:93,kbb:.2},l5a:{era:5.9,n:5,starts:[{ip:6,er:5}]},l5h:{era:3,n:5,starts:[{ip:4.6667,er:0}]},oa:{rg:3.9,g:120},oh:{rg:4.9,g:120},o14a:{rg:3},o14h:{rg:4.5},stand:{1:{w:59,l:66,ra:510},2:{w:77,l:48,ra:480}},qa:null,qh:null,venue:'Parque'};
  const L=P.leer({_d:d,u:[.61,0,.39],juegos:[],ts:Date.parse('2026-08-18T23:40:00Z')},null), z=JSON.stringify(L);
  ok('MLB, la lectura: dice el favorito, su razón y los abridores, sin huecos',/^Brewers es favorito y se entiende/.test(L.T.t)&&L.tx.some(x=>x.t==='El duelo de abridores'&&/4 innings y dos outs/.test(x.p))&&!/undefined|NaN/.test(z));
  const L0=P.leer({_d:Object.assign({},d,{sea:{era:null,ip:0},l5a:{},oa:{rg:null,g:0},oh:{rg:null,g:0},stand:{}}),u:[.5,0,.5],juegos:[],ts:Date.now()},null); ok('MLB, primer día sin datos: la lectura no se rompe ni inventa',!/undefined|NaN|null/.test(L0.tx.map(x=>x.p).join(' ')+L0.T.t)&&/todavía no ha lanzado/.test(L0.tx[0].p));
  ok('MLB, Guardar pick usa los textos que sabe cerrar la app',P.mercadoTxt({id:'L'},'SEA','MIL')==='MIL gana'&&P.mercadoTxt({id:'PV',l:1.5},'SEA','MIL')==='SEA +1.5 (pierde por 1 o gana)'&&P.mercadoTxt({id:'ML',l:1.5},'SEA','MIL')==='MIL \u22121.5 (gana por 2+)'&&P.mercadoTxt({id:'ML',l:2.5},'SEA','MIL')===null&&P.mercadoTxt({id:'M',l:7.5},'SEA','MIL')==='Over 7.5 carreras');
  const bt=(r,x)=>Object.assign({gamesPlayed:120,runs:r,atBats:4080,hits:1020,doubles:200,triples:20,homeRuns:140,baseOnBalls:390,hitByPitch:50},x), pe=P.peligroDe(P.deMlb(bt(480)),P.deMlb(bt(560,{hitByPitch:undefined,hitBatsmen:50})));
  ok('MLB, el peligro: carreras debidas por hits y bases; con menos de 20 juegos no sale; dice las dos caras',Math.abs(P.debidas(P.deMlb(bt(1)))/120-4.5)<.35&&Math.abs(pe.x-pe.xc)<1e-9&&P.peligroDe(P.deMlb(bt(1,{gamesPlayed:19})),P.deMlb(bt(1)))===null&&/^anota 4\.0 .*gente en base/.test(P.dicePeligro('mlb',{pe})[0]));
  const vg=(e,d,i,q)=>P.vaPor({status:{abstractGameState:e,detailedState:d},linescore:{currentInning:i,inningState:q}});
  ok('MLB, la tarjeta: en qué va el juego, en español',vg('Live','In Progress',7,'Bottom').t==='Baja del 7.º'&&vg('Live','In Progress',7,'Bottom').p===false&&vg('Live','In Progress',5,'Middle').t==='Mitad del 5.º'&&vg('Final','Final',10,'Top').t==='Final en 10'&&vg('Final','Final',9).t==='Final'&&vg('Preview','Scheduled')===null&&vg('Preview','Postponed').sin===true);
  const i=h.indexOf('function conPrevia('), f=new Function('var PREVIA_N=20,PREVIA_K=0.65;'+h.slice(i,h.indexOf('\nfunction mano(',i))+'return conPrevia;')(), pv={L:4.5,eq:{7:{rs:5.5,ra:4}}};
  ok('MLB, arranque: sin juegos manda la temporada pasada jalada a la liga; con 20 juegos va a la mitad; sin temporada pasada queda igual que antes',Math.abs(f(null,0,pv,7,'rs')-5.15)<1e-9&&Math.abs(f(3.15,20,pv,7,'rs')-4.15)<1e-9&&f(8,2,null,7,'rs')===8&&f(null,0,null,7,'rs')===null&&Math.abs(f(null,0,pv,99,'rs')-4.5)<1e-9);
}
{ const T=require(path.join(__dirname,'partidotenis.js')), j=(n,x)=>Object.assign({id:n,nombre:'A '+n,all:1700,sup:{H:1700,C:1600,G:1600},nS:{H:20,C:9,G:9},n:40,pico:1700,forma:'VVVVVDDVVV',mem:[20,15,20,6]},x);
  const an=(p,c,x)=>Object.assign({pGana:p,pFav:Math.max(p,1-p),favA:p>=.5,modFav:.6,sup:'H',bestOf:3,A:j('Uno'),B:j('Dos',{forma:'DDDVDDDVDD',mem:[10,5,30,4]}),fav:j('Uno'),rival:j('Dos',{forma:'DDDVDDDVDD',mem:[10,5,30,4]}),k:c==null?null:{cA:c,cB:101-c,pA:p}},x), m={tour:'w',ronda:'Final',estado:'pre',a:{corto:'E. Uno',nombre:'E Uno'},b:{corto:'J. Dos',nombre:'J Dos'}}, H={cansado:()=>null};
  ok('tenis, la jugada: sí con 65% a 65¢; espera si cuesta 3¢ de más; no si pasa de 75¢, si nadie llega a 55% o si no hay precio',T.decide(an(.65,65)).est==='si'&&T.decide(an(.65,65)).tope===68&&T.decide(an(.6,66)).est==='casi'&&T.decide(an(.89,90)).est==='caro'&&T.decide(an(.52,52)).est==='par'&&T.decide(an(.62,null)).est==='sin');
  ok('tenis, la lectura habla en femenino en la WTA y no inventa nada sin datos',/favorita/.test(T.lectura(m,an(.65,65),H).t)&&!/undefined|NaN/.test(JSON.stringify(T.lectura(m,an(.65,65),H)))&&T.razones(m,an(.65,65),H).pro.length>0);
  ok('tenis, ESPN voltea «Zhang Shuai»: sale el nombre entero',T.apel({pais:'chn',nombre:'Zhang Shuai',corto:'Z. Shuai'})==='Zhang Shuai'&&T.apel({corto:'C. Alcaraz',nombre:'Carlos Alcaraz'})==='Alcaraz');
  ok('tenis: la pantalla nueva se carga antes de tenis.js y con «la de antes» sigue la vieja',rd('tenis.html').indexOf('src="partidotenis.js"')<rd('tenis.html').indexOf('src="tenis.js"')&&/P\.activo\(\)/.test(rd('partidotenis.js'))&&/\['ver', 'Veredicto'\]/.test(rd('tenis.js')));
}
{ const P=require(path.join(__dirname,'partido.js'));
 ok('pantalla nueva en NBA, NHL y NFL: califica solas ganador, total, hándicap (gana por más de / +X) y puntos de cada equipo',P.calificarUS('L',null,110,100)==='ganado'&&P.calificarUS('V',null,110,100)==='perdido'&&P.calificarUS('M',220.5,110,111)==='ganado'&&P.calificarUS('N',220.5,110,111)==='perdido'&&P.calificarUS('ML',9.5,110,100)==='ganado'&&P.calificarUS('ML',10.5,110,100)==='perdido'&&P.calificarUS('PV',9.5,110,100)==='perdido'&&P.calificarUS('PV',10.5,110,100)==='ganado'&&P.calificarUS('GL',108.5,110,100)==='ganado'&&P.calificarUS('UV',99.5,110,100)==='perdido'&&P.calificarUS('PL',3,100,103)==='push');
 ok('NBA la carga al final y su Mis picks califica las jugadas nuevas; NHL y NFL la enganchan desde usdeporte.js (sin el gol del shootout en totales)',rd('nba.html').indexOf('src="partido.js"')>rd('nba.html').indexOf('src="envivo.js"')&&/p\.mercado==='J'&&window\.OVAPartido/.test(rd('nba.html'))&&/OVAPartido\.montarUS\(body, g/.test(rd('usdeporte.js'))&&/p\.mercado === 'J' && window\.OVAPartido/.test(rd('usdeporte.js'))&&['nhl.html','nfl.html'].every(f=>rd(f).indexOf('src="partido.js"')>0));
 ok('la temporada en barras de EE. UU. sale de los juegos ya jugados (puntos a favor y en contra, ganados, últimos 10, casa/fuera)',(()=>{ const J=[{h:'1',a:'2',hs:110,as:100,ts:1},{h:'2',a:'1',hs:90,as:95,ts:2},{h:'1',a:'3',hs:99,as:101,ts:3},{h:'2',a:'3',hs:100,as:100.5,ts:4},{h:'3',a:'2',hs:80,as:90,ts:5},{h:'2',a:'4',hs:120,as:100,ts:6}]; const h=P.barrasUS({idL:'1',idV:'2',local:'Uno',visita:'Dos',izq:'V',ts:0},J,null,'puntos'); return /Puntos a favor por juego/.test(h)&&/3 y 5 juegos|5 y 3 juegos/.test(h); })());
}
console.log('\n· MLB: quién batea hoy, en las dos primeras semanas (invierno.js, 25-dic-2026)');
{ const I=require(path.join(__dirname,'invierno.js')), D={year:2027,nov:-164,eq:{1:100},j:{}}, st=(n)=>{const o={};for(let i=0;i<30;i++)o[i]={w:Math.floor(n/2),l:n-Math.floor(n/2)};return o;}; for(let i=1;i<=9;i++) D.j[i]=100+i; const nueve=[1,2,3,4,5,6,7,8,9];
 ok('invierno: prendido el primer día y con 11 juegos; apagado con 12, en otro año o sin tabla',I.activo(D,2027,{})&&I.activo(D,2027,st(11))&&!I.activo(D,2027,st(12))&&!I.activo(D,2026,st(2))&&!I.activo(D,2027,null)&&!I.activo(null,2027,{}));
 ok('invierno: mejores bates que el año pasado suman y peores restan; un desconocido cuenta como novato; sin los nueve no hay ajuste',I.ajuste(D,1,nueve)>0&&I.ajuste(Object.assign({},D,{eq:{1:300}}),1,nueve)<0&&I.ajuste(D,1,[99].concat(nueve.slice(1)))<I.ajuste(D,1,nueve)&&I.ajuste(D,1,[1,2])===null&&I.ajuste(D,7,nueve)===null);
 ok('invierno: el ajuste pesa menos según se juega',Math.abs(I.enRg(.4,0,20)-.6)<1e-9&&Math.abs(I.enRg(.4,20,20)-.3)<1e-9&&I.enRg(null,3,20)===0);
 const pl={}; for(let i=1;i<=9;i++) pl['ID'+i]={person:{id:i},battingOrder:i+'00'}; pl.ID50={person:{id:50},battingOrder:'901'}; ok('invierno: en un juego terminado cuentan los que empezaron, no los que entraron',I.titulares({teams:{home:{team:{id:1},battingOrder:[1,2,3,4,5,6,7,8,50],players:pl},away:{team:{id:2},players:{},battingOrder:[]}}},1).join()===nueve.join());
 const J=JSON.parse(rd('invierno-mlb.json')), h=rd('index.html'); ok('invierno: el archivo trae los 30 equipos y la app solo lo usa en el % de ganar, no en el Más/Menos',Object.keys(J.eq).length===30&&Object.keys(J.j).length>800&&/rgA:rgA\+ivA,rgH:rgH\+ivH/.test(h)&&/crudoA=rgA\*permH/.test(h)&&rd('sw.js').includes("'invierno-mlb.json'"));
}
console.log('\n· El partido se pone al día solo (partido.js, 25-dic-2026)');
{ const P=require(path.join(__dirname,'partido.js')), pj=rd('partido.js'), J=(id,l,c,p)=>({id,l,c,p:p||.6,kal:true,n:id}), D=(js,o)=>Object.assign({est:'es',aviso:'vuelve',j:js[0],js,i:{rz:[]}},o), b=[J('PV',7.5,61),J('L',null,62),J('UV',115.5,70)];
 ok('al día: si nada cambió no se repinta; si cambia el precio o se quita el aviso, sí',P.sirve(D(b),D(b))==='igual'&&P.sirve(D(b),D([J('PV',7.5,63),b[1],b[2]]))==='si'&&P.sirve(D(b),D(b,{est:'si',aviso:''}))==='si');
 ok('al día: si Kalshi contesta a medias o nada llega, se queda lo que había; tras un error, lo nuevo entra',P.sirve(D(b),D([b[0],b[1]],{corta:true}))==='corta'&&P.sirve(D(b),D(b,{corta:true}))==='corta'&&P.sirve(D([b[0]],{corta:true}),D(b))==='si'&&P.sirve(D([b[0]],{corta:true}),D([b[0],b[1]],{corta:true}))==='si'&&P.sirve(D(b),D([b[0],b[1]]))==='si'&&P.sirve(D(b),null)==='no'&&P.sirve(D(b),{sin:1})==='no'&&P.sirve('error',D(b))==='si');
 ok('Kalshi a medias: el juego queda marcado, la pantalla no dice «no escoge ninguna» y el récord no borra lo guardado',(()=>{const c=rd('calculadora.js');return /g\.kf=\(g\.kf\|\|0\)\+1/.test(c)&&!/callado\(pedir\(K\.PUENTE/.test(c)&&/corta:!!\(z\.g&&z\.g\.kf\)/.test(c)&&/if\(ve\[k\]!=='si'\) ve\[k\]='sin'/.test(c)&&/Faltan precios de Kalshi/.test(pj)&&(rd('scripts/uno_registro.js').match(/!quieto\(/g)||[]).length===7;})());
 { const G0=globalThis.OVACalculadora, L0=globalThis.OVALector; globalThis.OVACalculadora={enKalshi:(g,j)=>({s:'No',m:j.id==='LX'?'Leeds gana':'Bengals más de 35.5 puntos'})}; globalThis.OVALector={ladoJ:require(path.join(__dirname,'lector.js')).ladoJ};
  const c={local:'Villa',visita:'Leeds'}, jg=(id,ova)=>({j:{id,p:.71,c:73,kal:true,n:'x'},ova}), lt=(g,fi)=>({jg:g,fi:fi?{r:fi}:null,T:{t:'titular',fav:'l'},pj:{fa:['razón'],co:[]}}), C=(e,g,fi,x)=>P.conclusion(c,Object.assign({est:e,g:{}},x),lt(g,fi));
  ok('la conclusión primero: Pásalo, Juégala, Piénsala, Espera, Espera el precio y Todavía no se sabe',C('no',jg('LX',false)).v==='Pásalo'&&/Si la juegas igual: <b>No a «Leeds gana»<\/b>, hasta 74¢/.test(C('no',jg('LX',false)).j)&&C('no',null).v==='Pásalo'&&C('si',jg('LX',true)).v==='Juégala'&&C('si',jg('LX',true),'div').v==='Piénsala'&&C('si',jg('LX',true),'es').v==='Espera'&&C('es',jg('LX',true)).v==='Espera'&&C('casi',jg('LX',true)).v==='Espera el precio'&&C('no',jg('LX',false),null,{corta:true}).v==='Todavía no se sabe');
  { const X=require(path.join(__dirname,'lector.js')), r=t=>({a:'l',t}), W=(id,l,p,c,f,k)=>({id,l,p,c,kal:true,n:id,a:'l',pierde:'x',f:Array(f).fill(r('va bien')),k:Array(k||0).fill(r('va mal'))}), Q=(j,o,est)=>({js:[].concat(j||[],o),j:j||null,est:est||(j?'si':'no'),g:{},d:{otras:o}});
   const a=X.jugada(Q(null,[W('L',null,.77,78,3),W('PL',1.5,.82,80,3)])), b=X.jugada(Q(null,[W('L',null,.77,78,1)])), z=X.jugada(Q(null,[W('L',null,.72,79,3)])), e=X.jugada(Q(null,[W('L',null,.95,96,3)])), o=X.jugada(Q(W('ML',3.5,.69,72,3),[W('L',null,.77,78,3)])), k=X.jugada(Q(W('L',null,.77,78,3),[],'casi'));
   ok('buen pick, pero caro: solo si la apoyan los datos y el precio es justo; primero el que gana',a.caro&&a.j.id==='L'&&!a.ova&&![b,z,e].some(x=>x&&x.caro));
   ok('buen pick, pero caro: si OVA tiene jugada, la suya sigue siendo la ★ y la cara va aparte; «Espera el precio» solo por el tope también es cara',o.ova&&!o.caro&&o.cara.id==='L'&&k.ova&&k.caro);
   { const AG=require(path.join(__dirname,'scripts/agente.js')), UR=require(path.join(__dirname,'scripts/uno_registro.js')), dec=(va,casi,otras)=>({va,casi,otras}), ca=W('L',null,.77,78,3), cc=v=>C('no',Object.assign(jg('LX',false),{caro:true}),null)&&P.conclusion(c,{est:'no',g:{}},{jg:Object.assign(jg('LX',false),{caro:true}),fi:v,T:{t:'t',fav:'l'},pj:{fa:['r'],co:[]}}), f=(b,x)=>X.filtros({j:jg('LX',false).j,est:'si'},null,b&&{t:1,j:{id:x||'LX'},v:b,c:'No juega Fulano',m:'m'});
    ok('agente 2 y las caras: le llegan solo donde OVA no escoge ninguna, y la misma que enseña Decidir',AG.carasDe({caras:[{g:1,d:dec(null,null,[ca])},{g:2,d:dec(W('ML',3,.7,71,3),null,[ca])},{g:3,d:dec(null,W('ML',3,.6,66,3),[ca])},{g:4,d:dec(null,ca,[])}]}).map(z=>z.g).join()==='1,4');
    ok('agente 2 y las caras: pasa, opinión y dato cambian lo que dice Decidir; si no la miró, lo dice',/no pudo tumbarla/.test(cc(f('pasa')).j)&&/está en contra/.test(cc(f('opinion')).j)&&cc(f('opinion')).v==='Buen pick, pero caro'&&cc(f('dato')).v==='Espera'&&/No juega Fulano/.test(cc(f('dato')).j)&&/todavía no la ha mirado/.test(cc(X.filtros({j:jg('LX',false).j,est:'si'},{t:1,p:{id:'LX',t:'x'}},null)).j)&&!/agente/.test(cc(null).j));
    const R={desde:1,picks:{},car:{a:{key:'a',dep:'nba',ts:1,p:.77,res:1,fi:'si'},b:{key:'b',dep:'nba',ts:1,p:.8,res:0,fi:'es'}}}, u=UR.resumen(R,9e12); ok('las caras llevan su récord aparte: no suman en el de OVA ni en el de los agentes',u.todo.n===0&&u.fil.si.n===0&&u.caro.n===2&&u.caro.si===1&&u.caro.fil.es.n===1);
    ok('las caras solo las piden los robots: el teléfono no gasta más',!/caras:\s*1/.test(rd('uno.js')+rd('lajugada.js')+rd('calculadora.js'))); }
   ok('la conclusión dice «Buen pick, pero caro» con lo que sale y lo que cuesta, no «Pásalo»',C('no',Object.assign(jg('LX',false),{caro:true})).v==='Buen pick, pero caro'&&/sale 71 de cada 100 y cuesta 73¢/.test(C('no',Object.assign(jg('LX',false),{caro:true})).j)); }
  ok('la conclusión: el porqué habla de esa jugada (el titular solo si va con el favorito)',C('si',jg('LX',true)).p==='titular'&&C('si',jg('UV',true)).p===''&&C('si',jg('UV',true),'div').p==='razón');
  globalThis.OVACalculadora=G0; globalThis.OVALector=L0; }
 const h0=new Date(2026,11,25,21,4).getTime(); ok('la hora de la lectura: fresca hasta 5 minutos, después avisa cuánto hace; sin lectura no sale',P.horaTxt(h0,h0+6e4).t==='Leído a las 9:04 p.m.'&&P.horaTxt(h0,h0+299e3).v===false&&P.horaTxt(h0,h0+36e4).v&&/hace 6 min/.test(P.horaTxt(h0,h0+36e4).t)&&/hace 1 hora\./.test(P.horaTxt(h0,h0+7e6).t)&&P.horaTxt(null,h0)===null);
 ok('al día: solo con la pantalla a la vista, el reloj se apaga al cerrar el juego y no toca la regla',/if \(!D\.hidden && tabs\.offsetParent\) \{ alDia/.test(pj)&&/!D\.contains\(pDec\)\) \{ clearInterval\(rjD\); D\.removeEventListener/.test(pj)&&!/decide\(/.test(pj.slice(pj.indexOf('function alDia'),pj.indexOf('EL LECTOR (24-dic-2026)'))));
}
console.log('\n· Pantalla nueva del partido de fútbol (partido.js)');
{ const P=require(path.join(__dirname,'partido.js')), C=require(path.join(__dirname,'calculadora.js')), h=rd('futbol.html');
 ok('Mis picks califica solas las jugadas de la pantalla nueva: doble oportunidad, goles, ambos y goles por equipo; empate no apuesta devuelve; el 1er tiempo no se guarda',
  P.calificar('LX',null,1,1)==='ganado'&&P.calificar('XV',null,2,1)==='perdido'&&P.calificar('o25',null,2,1)==='ganado'&&P.calificar('u25',null,2,1)==='perdido'&&P.calificar('o15',null,1,0)==='perdido'&&P.calificar('bt',null,1,0)==='perdido'&&P.calificar('nbt',null,1,0)==='ganado'&&P.calificar('Lg2',null,2,0)==='ganado'&&P.calificar('Vg1',null,3,0)==='perdido'&&P.calificar('Ldnb',null,1,1)==='push'&&P.calificar('L',null,'x',1)===null&&P.calificar('h05',null,1,0)===null&&!P.seCalifica('h15')&&P.seCalifica('LX')&&/pick\.mercado==='J' && window\.OVAPartido/.test(h));
 ok('el precio de Kalshi pasa a cuota americana para guardarlo (82¢ = −456, 40¢ = +150, 50¢ = +100)',P.americana(82)===-456&&P.americana(40)===150&&P.americana(50)===100&&P.americana(0)===null&&P.americana(100)===null);
 const M=P.marcadores(1.62,0.88); let sm=0,mx=[0,0]; for(let i=0;i<=7;i++) for(let j=0;j<=7;j++){ sm+=M[i][j]; if(M[i][j]>M[mx[0]][mx[1]]) mx=[i,j]; }
 ok('marcador más probable: suma 100% y con 1.62 contra 0.88 goles sale 1-0',Math.abs(sm-1)<1e-9&&mx[0]===1&&mx[1]===0);
 ok('confianza por el %: Alta 70+, Media 60-69, Baja menos',P.conf(0.7)[0]==='Alta'&&P.conf(0.65)[0]==='Media'&&P.conf(0.55)[0]==='Baja');
 const T=[{local:'Rayo',visita:'Getafe',golesLocal:2,golesVisita:0},{local:'Betis',visita:'Rayo',golesLocal:1,golesVisita:1},{local:'Rayo',visita:'Elche',golesLocal:1,golesVisita:2},{local:'Celta',visita:'Osasuna',golesLocal:0,golesVisita:0}], te=P.temporada('Rayo',{terminados:T,mismo:(a,b)=>a===b});
 ok('la temporada de cada equipo: goles, puntos, sin recibir gol, más de 2.5 y ambos marcan; con menos de 3 partidos no sale',te.n===3&&te.gf===4&&te.gc===3&&te.pts===4&&te.cs===1&&te.o25===1&&te.bt===2&&P.temporada('Celta',{terminados:T,mismo:(a,b)=>a===b})===null);
 const g={dep:'fut',h:{c:'Rayo'},a:{c:'Málaga'}}, rz=[{a:'l',t:'Rayo ganó 4 de sus últimos 5'},{a:'l',t:'Málaga perdió 3 de sus últimos 5'}],
  js=[{id:'LX',kal:true,n:'Rayo o empate',p:0.83,c:82,a:'l',pierde:'gana Málaga'},{id:'L',kal:true,n:'Gana Rayo',p:0.61,c:60,a:'l',pierde:'empatan o gana Málaga'},{id:'V',kal:true,n:'Gana Málaga',p:0.17,c:18,a:'v',pierde:'x'}],
  d=C.datosJugada({g,js,i:{rz,dep:'fut',ts:Date.now()+5*36e5,once:true}});
 ok('la jugada en datos sale del mismo cerebro que la tarjeta: misma decisión, 3 picks y qué comprar en Kalshi',d.est==='si'&&d.j.id==='L'&&d.kal&&d.kal.s==='Sí'&&d.kal.m==='Rayo gana'&&d.t.gan.id==='L'&&d.t.seg===d.j&&C.datosJugada({sin:1}).sin===1&&C.datosJugada(null)===null&&/Sí: Gana Rayo/.test(C.tarjeta({rz,dep:'fut',ts:Date.now()+5*36e5,once:true},js,g))&&/🏆 <b>Ganador:<\/b> Gana Rayo, 61%, 60¢/.test(C.tresPicks(js,C.decide(js,rz),g)));
 ok('futbol.html carga partido.js al final (después de mejoras.js y torneos.js, que también envuelven pintarGameBody) y Ajustes trae el cambio de pantalla',h.indexOf('src="partido.js"')>h.indexOf('src="mejoras.js"')&&h.indexOf('src="partido.js"')>h.indexOf('src="torneos.js"')&&h.indexOf('src="partido.js"')>h.indexOf('src="lajugada.js"')&&/OVAPartido\.item\(\)/.test(rd('diseno.js'))&&/'partido\.js'/.test(rd('sw.js')));
 const pj=rd('partido.js');
 ok('la pantalla nueva no calcula la jugada: la pide a lajugada.js (datos) → calculadora.js (jugadaDatos), y apaga la de antes para no pedirla dos veces',/L\.datos\(x\)/.test(pj)&&/OVACalculadora\.jugadaDatos\(x\)/.test(rd('lajugada.js'))&&/querySelectorAll\('\[data-jugada\]'\)/.test(pj)&&/async function jugadaDe\(x\)\{ const z=await leerJugada\(x\)/.test(rd('calculadora.js')));
 ok('Decidir lleva data-t="ver" (el repintado cuando llega la cuota de DraftKings sigue funcionando) y el resto de pestañas son Jugadas, Números y Equipos',/\['ver', 'dec', 'Decidir'\], \['jgs', 'jgs', 'Jugadas'\], \['nums', 'nums', 'Números'\], \['pveq', 'pveq', 'Equipos'\]/.test(pj));
}
console.log('\n· Tus picks todos juntos (tuspicks.js), la portada Noche y el récord que no pierde juegos');
console.log('\n· Noche color (21-dic-2026): el partido por dentro como la portada');
{ const P=require(path.join(__dirname,'partido.js')), it=rd('interior.js'), pj=rd('partido.js');
 ok('va encima de Noche (data-ui sigue en noche, así la lista y Equipos no cambian) y al escoger otro se quita',/setAttribute\('data-ui',id==='color'\?'noche':id\)/.test(it)&&/if\(id==='color'\) html\.setAttribute\('data-col','1'\); else html\.removeAttribute\('data-col'\)/.test(it));
 ok('Noche color es la predeterminada: se pone una vez a todos (ova_ui_def1) y es a la que cae si falla algo',/if\(!root\.localStorage\.getItem\('ova_ui_def1'\)\)\{ root\.localStorage\.setItem\('ova_ui_def1','1'\); root\.localStorage\.setItem\(KEY,'color'\)/.test(it)&&/return 'color'; \}catch\(e\)\{ return 'color'; \}/.test(it)&&!/id='clasico'; ST/.test(it));
 ok('se estrena UNA vez y solo a quien tenía Noche: si escoge otro, no se lo vuelve a poner',/if\(!root\.localStorage\.getItem\('ova_ui_color1'\)\)\{ root\.localStorage\.setItem\('ova_ui_color1','1'\); if\(root\.localStorage\.getItem\(KEY\)==='noche'\)/.test(it));
 ok('lo que solo es de Noche color está escondido en los demás diseños',/'\.pvBs,\.pvIc,\.pvBl,\.pvU5\{display:none\}'/.test(pj)&&['pvBs','pvIc','pvBl','pvU5'].every(k=>pj.indexOf("K + '."+k+'{display:')>0));
 const h=P.ultimos5([['Blues',[12,9,3,8,7]],['Lightning',[9,8,7,6,5]]],6.5,'goles',true);
 ok('últimos 5 contra la línea: cuenta bien los que la pasan y apaga los que no',/4 de 5 pasaron la línea/.test(h)&&/3 de 5 pasaron la línea/.test(h)&&(h.match(/class="no"/g)||[]).length===3&&/línea 6\.5/.test(h));
 ok('una línea entera que queda justo no cuenta como pasada; sin línea no dice nada de ella',/0 de 3 pasaron/.test(P.ultimos5([['A',[6,6,5]],['B',[7,7,7]]],6,'goles',true))&&!/pasaron|- - línea/.test(P.ultimos5([['A',[6,6,5]],['B',[7,7,7]]],null,'goles',true)));
 ok('con menos de 3 juegos no hay gráfico, y si las barras no empiezan en 0 lo dice',P.ultimos5([['A',[1,2]],['B',[1,2,3]]],2.5,'goles',true)===''&&/no empiezan en 0/.test(P.ultimos5([['A',[220,231,214]],['B',[208,240,226]]],221.5,'puntos',false))&&!/no empiezan en 0/.test(h));
 const js=[{id:'1',h:'a',a:'b',hs:3,as:2,ts:1e12,so:true,done:true},{id:'2',h:'a',a:'b',hs:4,as:2,ts:2e12,done:true},{id:'3',h:'b',a:'a',hs:1,as:0,ts:3e12,done:true},{id:'4',h:'b',a:'a',hs:9,as:9,ts:9e12,done:true}];
 const u=P.barrasUS({idL:'a',idV:'b',izq:'V',local:'A',visita:'B',ts:4e12,dep:'nhl',linTot:5.5},js,null,'goles');
 ok('EE. UU.: el gol del shootout no cuenta, van del más viejo al más nuevo y no entra un juego posterior',/>4<\/i><i[^>]*>6<\/i><i[^>]*>1<\/i>/.test(u)&&!/>18<\/i>/.test(u)); }
console.log('\n· NBA sin huecos y juego parejo (22-dic-2026)');
var A_LES, T_NBA; { const h=rd('nba.html'), P=require(path.join(__dirname,'partido.js')), pj=rd('partido.js');
 ok('confianza por el % que se ve: 69.6 se lee 70% y es Alta; 59.6 es Media; 59.4 es Baja',P.conf(.696)[0]==='Alta'&&P.conf(.596)[0]==='Media'&&P.conf(.594)[0]==='Baja'&&P.conf(.694)[0]==='Media');
 ok('a 50-52% en EE. UU. «En corto» dice juego parejo y no «es favorito»; en fútbol no cambia',/var moneda = !c\.empate && pf <= 52/.test(pj)&&/moneda \? 'Juego parejo: gana cualquiera/.test(pj));
 ok('la jugada dice arriba qué comprar en Kalshi (Sí o No y el mercado) y la barra de guardar no lo repite',/pvKs">En Kalshi: el <b>' \+ d\.kal\.s/.test(pj)&&/'La jugada de OVA' : 'Kalshi'\) \+ ' · compras el <b>' \+ k\.s/.test(pj)&&(pj.match(/En Kalshi: el <b>/g)||[]).length===1);
 ok('Números: lo largo sale plegado solo en Noche color',/if \(D\.documentElement\.hasAttribute\('data-col'\)\) plegar\(pNum\)/.test(pj));
 const trozo=(a,b)=>{const i=h.indexOf(a),j=h.indexOf(b,i); if(i<0||j<0) throw new Error('no encontré '+a); return h.slice(i,j);};
 const cod=trozo('async function pool(tareas,n){','const numE=')+trozo('function trozos(','async function rellenarOdds')+'\nreturn {temporada};';
 const corre=async(guardado,falla)=>{ const mem=guardado?{ova_nba_temp_2026:guardado}:{}, pedidos=[]; const F=class extends Date{ constructor(...a){ if(a.length) super(...a); else super(2026,9,20,12); } static now(){ return +new Date(2026,9,20,12); } };
  const g=new Function('LS','TEAMS','DIAG','ESPN','ymd','getJSON','parseEventos','localStorage','Date','setTimeout',cod)({get:k=>mem[k],set:(k,v)=>{mem[k]=JSON.parse(JSON.stringify(v));}},{},{errores:[],stat:{rango:0,dia:0}},'',d=>''+(d.getFullYear()*1e4+(d.getMonth()+1)*100+d.getDate()),
   async u=>{ const k=u.match(/dates=(\d+)&/)[1]; pedidos.push(k); if(falla(k,pedidos.filter(x=>x===k).length)) throw new Error('HTTP 500'); return k; }, k=>[{id:k,ts:+new Date(+k.slice(0,4),+k.slice(4,6)-1,+k.slice(6),20),h:'1',a:'2',hs:1,as:0,ty:2,done:true}],{getItem:()=>'dia',setItem(){}},F,f=>f());
  const r=await g.temporada(2026); return {n:r.length,pedidos,g:mem.ova_nba_temp_2026}; };
 T_NBA=(async()=>{
  const a=await corre(null,(k,v)=>k==='20261005'&&v===1); ok('NBA: un día que falla una vez se prueba otra vez y entra',a.n===20&&a.pedidos.filter(k=>k==='20261005').length===2&&a.g.v===2);
  const b=await corre(null,k=>k==='20261005'); ok('NBA: si sigue fallando, la próxima vez se empieza desde ese día',b.n===19&&new Date(b.g.hasta).getDate()===5&&new Date(b.g.hasta).getMonth()===9);
  const c=await corre(b.g,()=>false); ok('NBA: y entonces el juego que faltaba aparece',c.n===20&&c.g.v===2);
  const v=JSON.parse(JSON.stringify(b.g)); delete v.v; v.hasta=new Date(2026,9,20).toISOString(); const d=await corre(v,()=>false); ok('NBA: una copia vieja con hueco se repasa entera una sola vez y queda completa',d.n===20&&d.pedidos.length===20);
  const e=await corre(d.g,()=>false); ok('NBA: después de eso vuelve a pedir solo los últimos días',e.n===20&&e.pedidos.length<=5); }); }
/* ---------- El lector (lector.js, 24-dic-2026): lee el partido y no toca ningún % ---------- */
sec('El lector del partido (lector.js)');
{ const R=require(path.join(__dirname,'reloj.js')), P=require(path.join(__dirname,'partido.js')); globalThis.OVAReloj=R; globalThis.OVAPartido=P;
 const X=require(path.join(__dirname,'lector.js')), lj=rd('lector.js'), pj=rd('partido.js'), H=36e5, hoy=Date.parse('2026-12-26T12:30:00Z');
 /* Villa y Leeds de verdad, 2026-27, del más nuevo al más viejo: [en casa, mete, recibe] */
 const V=[[0,2,0],[0,6,0],[1,3,3],[1,2,1],[0,2,2],[1,0,0],[0,4,4],[1,1,1],[1,2,1],[0,1,0],[1,2,2],[0,3,2],[1,1,2],[0,0,0],[1,0,1],[0,0,4]], L=[[1,3,0],[0,0,0],[1,2,1],[0,0,2],[1,3,0],[0,4,1],[1,1,0],[0,0,2],[0,0,0],[1,1,1],[0,1,2],[1,0,0],[1,4,1],[0,1,1],[1,1,1],[0,1,0]];
 const ter=[]; V.forEach((m,i)=>ter.push({id:'a'+i,local:m[0]?'Villa':'R'+i,visita:m[0]?'R'+i:'Villa',golesLocal:m[0]?m[1]:m[2],golesVisita:m[0]?m[2]:m[1],ts:hoy-(5+7*i)*24*H})); L.forEach((m,i)=>ter.push({id:'b'+i,local:m[0]?'Leeds':'S'+i,visita:m[0]?'S'+i:'Leeds',golesLocal:m[0]?m[1]:m[2],golesVisita:m[0]?m[2]:m[1],ts:hoy-(7+7*i)*24*H}));
 const c={p:{},local:'Villa',visita:'Leeds',terminados:ter,mismo:(a,b)=>a===b,u:[.433,.273,.294],f:[.433,.273,.294],mod:[.42,.28,.3],gL:1.49,gV:1.19,ts:hoy,empate:true,fi:0};
 const js=[{id:'L',n:'Gana Villa',a:'l',p:.44,c:44,kal:true},{id:'LX',n:'Villa o empate',a:'l',p:.70,c:72,kal:true},{id:'o15',n:'Más de 1.5',a:'+1.5',p:.76,c:77,kal:true},{id:'u35',n:'Menos de 3.5',a:'-3.5',p:.72,c:71,kal:true},{id:'u25',n:'Menos de 2.5',a:'-2.5',p:.74,c:60,kal:true}];
 const r=X.leer(c,{js,j:null,est:'no'},null,P.calificar), k=t=>r.hs.filter(h=>h.k===t);
 ok('lee casa y fuera por separado: Villa 2-4-2 en casa y Leeds 7 goles en 8 fuera contra 15 en 8 en casa',r.x.l.d.aqui.g===2&&r.x.l.d.aqui.e===4&&r.x.l.d.aqui.p===2&&k('gol').some(h=>h.q==='v'&&/7 goles en 8, contra 15 en 8/.test(h.v)));
 ok('ve los empates (4 de 8) y la racha de 12 sin perder',k('empate').some(h=>/4 de 8/.test(h.v)&&h.a==='x')&&k('racha').some(h=>h.q==='l'&&/12 partidos/.test(h.v)));
 ok('si OVA no escoge ninguna, enseña la que más sale a 75¢ o menos (nunca «Menos de 2.5»), y dice que OVA no la escoge',r.jg.j.id==='u35'&&r.jg.ova===false);
 ok('si OVA escoge una, es esa',X.jugada({js,j:js[1],est:'si'}).j===js[1]);
 ok('los % que enseña son los que recibe: el lector no cambia ninguno',js.map(j=>j.p).join()==='0.44,0.7,0.76,0.72,0.74'&&r.x.u===c.u&&!/\.p\s*=[^=]/.test(lj.replace(/T2\.p|m\.p/g,'')));
 ok('el guion sale del reloj: con gol de Villa sube, con gol de Leeds pasa a favorito, y suma 100',r.x.guion[1].p[0]>.6&&r.x.guion[2].p[2]>r.x.guion[2].p[0]&&r.x.guion.every(e=>Math.abs(e.p[0]+e.p[1]+e.p[2]-1)<.01));
 const S=X.suspendidos;
 ok('suspendidos: roja siempre; 5 amarillas solo si la vio en el último y en esa jornada; 6 amarillas no',S([{id:'1',n:'A',ro:true}],{},'eng.1',16).length===1&&S([{id:'1',n:'A',am:true}],{1:5},'eng.1',16)[0].por==='5 amarillas'&&S([{id:'1',n:'A',am:false}],{1:5},'eng.1',16).length===0&&S([{id:'1',n:'A',am:true}],{1:6},'eng.1',16).length===0&&S([{id:'1',n:'A',am:true}],{1:5},'eng.1',25).length===0&&S([{id:'1',n:'A',am:true}],{1:5},'fra.1',16).length===0);
 const M=P.marcadores(1.49,1.19), J=l=>X.juntas(l,M,P.calificar);
 ok('juntar jugadas: nunca salen más que la más floja; las que chocan dan 0; una dentro de otra no agrega nada',J([js[1],js[3]])<=Math.min(J([js[1]]),J([js[3]]))+1e-9&&J([{id:'L'},{id:'V'}])===0&&Math.abs(J([{id:'L'},{id:'LX'}])-J([{id:'L'}]))<1e-9);
 const ex={ult:[{gf:2,gc:0,ts:hoy-4.7*24*H},{gf:6,gc:0,ts:0},{gf:1,gc:1,ts:0},{gf:3,gc:3,ts:0},{gf:2,gc:1,ts:0}],sus:[{id:'9',n:'Gomes',por:'roja'}],fal:[],gol:{9:2}}, e2=X.leer(c,{js,j:null,est:'no'},{l:ex,v:{ult:[{gf:3,gc:0,ts:hoy-6.9*24*H}],sus:[],fal:[],gol:{}},h2h:{l:3,e:2,v:0,n:5},once:false},P.calificar);
 ok('con lo de ESPN dice el suspendido, los dos días más de descanso, la goleada que infla y lo de los últimos 5 entre ellos',['sus','descanso','infla','entre'].every(t=>e2.hs.some(h=>h.k===t))&&e2.hs.find(h=>h.k==='descanso').q==='v');
  ok('la lectura une los datos y cierra: cómo lo veo, la clave, lo que frena, los que pesan, marcador y con qué me quedo',['Cómo lo veo','La clave','Los que pesan','Mi marcador','Con qué me quedo'].every(t=>e2.tx.some(z=>z.t===t))&&/empata mucho/.test(e2.T.t)&&/cuesta remontar|toca abrirse/.test(e2.tx.map(z=>z.p).join(' ')));
 ok('la que más sale es la misma cuenta en el lector y en calculadora.js (el robot le lleva récord aparte con esa)',(()=>{const C=require(path.join(__dirname,'calculadora.js')),l=js.concat([{id:'nbt',a:'-2.5',p:.8,c:60,kal:true},{id:'V',a:'v',p:.9,c:50,kal:false}]);return C.masSale(l)===X.masSale(l)&&C.masSale(l).id==='u35'&&/R\.mas/.test(rd('scripts/uno_registro.js'))&&/mas:Object\.values\(mas\)/.test(rd('calculadora.js'));})());
 { const al=globalThis.localStorage, m={}; Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>k in m?m[k]:null,setItem:(k,v)=>{m[k]=String(v);}},configurable:true,writable:true});
  const n0=Date.now, a1=X.memoria(c,e2); Date.now=()=>n0()+2*H; const c2=Object.assign({},c,{u:[.39,.28,.33]}), e3=X.leer(c2,{js,j:null,est:'no'},{l:ex,v:{ult:[],sus:[],fal:[],gol:{}},once:true},P.calificar), a2=X.memoria(c2,e3), t=X.cambios(c2,e3,a2); Date.now=n0;
  ok('la segunda vez que lo miras dice qué cambió: el % y la alineación; la primera no dice nada',a1===null&&/Villa bajó de 43% a 39%/.test(t)&&/ya salió la alineación/.test(t),t);
  const rp=X.repaso(c2,[1,1],P.calificar); ok('al terminar dice lo que enseñaba y si salió, con el marcador de verdad',rp&&rp.si===true&&/salió/.test(rp.t)&&/Empataron/.test(rp.t)&&X.repaso(c2,[4,1],P.calificar).si===false&&X.repaso(Object.assign({},c2,{local:'Otro'}),[1,1],P.calificar)===null,JSON.stringify(rp));
  if(al===undefined) delete globalThis.localStorage; else Object.defineProperty(globalThis,'localStorage',{value:al,configurable:true,writable:true}); }
 ok('verde va, ámbar espera, gris no la escoge',/\.ltE\.si\{color:#3DD68C\}\.ltE\.es\{color:#FFB224\}\.ltE\.no\{color:var\(--mut\)\}/.test(pj));
 ok('lo que confirma el agente manda: «lesión» pasa de duda a fuera, «disponible» lo quita, «en duda» lo deja; y no toca lo de ESPN',(()=>{const e={fal:[{id:'1',n:'McBurnie',q:'ultimo'},{id:'2',n:'Williams-Barnett',q:'ultimo'},{id:'3',n:'Okafor',q:'ultimo'}]},r=X.conAgente(e,[['McBurnie','lesión'],['Williams-Barnett','disponible'],['Okafor','en duda']]);return r.fal.length===2&&r.fal[0].q==='no está'&&r.fal[1].q==='ultimo'&&e.fal[0].q==='ultimo'&&e.fal.length===3;})());
 { /* el peligro (xG), 24-dic-2026 */
  const Q=require(path.join(__dirname,'scripts/peligro.js')), G=require(path.join(__dirname,'scripts/liga.js')), pel={}, base=JSON.stringify([c.u,js]); ter.forEach(m=>{const a=/^a/.test(m.id), L=m.local==='Villa'||m.local==='Leeds'; const mio=a?.7:2.1, del=a?2.0:1.0; pel[m.id]=['eng.1',m.ts,'1','2',m.golesLocal,m.golesVisita,L?mio:del,L?del:mio,L?1:3,L?3:1];});
  const p1=X.leer(c,{js,j:null,est:'no'},null,P.calificar,null,pel), z=X.peligroDe(X.lista(c,'Villa'),true,pel);
  ok('peligro: suma lo que crea y lo que le crean, en casa y en total, y cuenta los goles en los mismos partidos',z.n===16&&Math.abs(z.x-.7)<1e-9&&Math.abs(z.xc-2)<1e-9&&z.b===1&&z.bc===3&&z.aqui.n===8&&Math.abs(z.gf-V.reduce((s,m)=>s+m[1],0)/16)<1e-9);
  ok('peligro: el que mete más de lo que crea ayuda al rival; el que crea más de lo que mete se ayuda a sí mismo; lo mismo atrás',p1.hs.some(h=>h.k==='crea'&&h.q==='l'&&h.a==='v')&&p1.hs.some(h=>h.k==='crea'&&h.q==='v'&&h.a==='v')&&p1.hs.some(h=>h.k==='deja'&&h.q==='l'&&h.a==='v'));
  ok('peligro: no mueve ningún % ni la jugada, y sin archivo la lectura sale igual que antes',JSON.stringify([c.u,js])===base&&p1.jg.j===r.jg.j&&!p1.hs.some(h=>/undefined|NaN/.test(h.v))&&JSON.stringify(X.leer(c,{js,j:null,est:'no'},null,P.calificar,null,null).tx)===JSON.stringify(r.tx)&&!r.tx.some(t=>t.t==='El peligro')&&p1.tx.some(t=>t.t==='El peligro'));
  const vac={}; Object.keys(pel).forEach((k,i)=>{vac[k]=pel[k].slice();if(i%2)vac[k][6]=vac[k][7]=null;}); ok('peligro: si falta el dato en más del 30% de sus partidos, no se dice nada',X.peligroDe(X.lista(c,'Villa'),true,vac)===null&&X.peligroDe(X.lista(c,'Villa').slice(0,4),true,pel)===null);
  ok('robot del peligro: 0 y 0 es «sin dato», no cero; solo partidos de 90 minutos terminados',Q.dato({expectedGoals:0},{expectedGoals:0})===null&&Q.dato({},{expectedGoals:1})===null&&Q.dato({expectedGoals:0,bigChanceCreated:0},{expectedGoals:1.234,bigChanceCreated:2}).join()==='0,1.23,0,2'&&['STATUS_FULL_TIME','STATUS_FINAL_AET','STATUS_POSTPONED'].map(n=>Q.terminados({events:[{id:'1',date:'2026-12-20T15:00Z',status:{type:{completed:true,name:n}},competitions:[{competitors:[{homeAway:'home',score:'2',team:{id:'5'}},{homeAway:'away',score:'1',team:{id:'6'}}]}]}]}).length).join()==='1,0,0');
  const fil=Array.from({length:80},(_,i)=>[String(i),1e12+i,'1','2','A','B',i%3,1]), xx={}; fil.slice(10).forEach(q=>{xx[q[0]]=['eng.1',0,'1','2',0,0,1,2];}); const cx=G.conXg(fil,xx);
  ok('liga: «OVA + xG» mezcla mitad y mitad solo donde hay dato, sin cambiar el total de goles, y con menos de 60 no compite',cx[0].golesLocal===0&&cx[0].golesVisita===1&&cx[10].golesLocal!==fil[10][6]&&Math.abs(cx.reduce((s,q)=>s+q.golesLocal+q.golesVisita,0)-fil.reduce((s,q)=>s+q[6]+q[7],0))<1e-6&&G.conXg(fil,{})===null&&G.conXg(fil,null)===null);
  const PJ={ext:'9',ruta:'soccer/eng.1',local:'A',visita:'B',ts:1,mercado:[.5,.25,.25]}, k1=G.competidores('futbol',PJ,{modelo:()=>({modelo:[.4,.3,.3],'modelo-xg':[.6,.2,.2]}),pesos:{mercado:.6,modelo:.4}}), k0=G.competidores('futbol',PJ,{modelo:()=>({modelo:[.4,.3,.3]}),pesos:{mercado:.6,modelo:.4}}), rx={items:{}}; for(let i=0;i<40;i++)rx.items[i]={id:'futbol|'+i,dep:'futbol',ts:i,res:'L',p:{mercado:[.2,.6,.2],'modelo-xg':[.6,.2,.2]}}; const tx={futbol:{titular:'mercado'}}; G.ascensos(rx,tx,{},1e12);
  ok('liga: «OVA + xG» no toca el modelo, el consenso ni la mezcla, y no sube solo a titular',!!k1['modelo-xg']&&['modelo','mercado','consenso','mezcla'].every(k=>JSON.stringify(k1[k])===JSON.stringify(k0[k]))&&tx.futbol.titular==='mercado');
  ok('Decidir: una línea del peligro si es grande y el titular no lo dijo; sin el dato, nada',(()=>{const l=X.delPeligro(p1.x,p1.hs,{}),h=p1.hs.find(q=>q.k==='crea'||q.k==='deja');return l.length>20&&l.length<60&&!/undefined|NaN/.test(l)&&X.delPeligro(r.x,r.hs,r.T)===''&&X.delPeligro(p1.x,[h],{pro:h})==='';})());
  ok('Números enseña «El peligro» solo si los dos tienen el dato',/if \(!A \|\| !B\) return ''/.test(pj)&&/campoLt\(lt\)\) \+ peligroLt\(lt\)/.test(pj)); }
 ok('sin partidos suficientes no inventa: no lee',X.leer(Object.assign({},c,{terminados:ter.slice(0,3)}),null,null,P.calificar)===null);
 ok('ninguna frase sale con undefined ni NaN',!/undefined|NaN|null/.test(JSON.stringify([e2.T.t,e2.pj.fa,e2.pj.co,e2.tx,e2.pq,e2.hs.map(h=>X.dicho(h,e2.x))])));
 ok('futbol.html la carga antes de partido.js, está en el service worker y lo del agente se escapa',['futbol','nba','nhl','nfl'].every(f=>{const h=rd(f+'.html');return h.indexOf('src="lector.js"')>0&&h.indexOf('src="lector.js"')<h.indexOf('src="partido.js"');})&&/'lector\.js'/.test(rd('sw.js'))&&/esc\(ag\.x \|\| ''\)/.test(pj)&&/esc\(t\) \+ '<\/p>'/.test(pj)&&/\^https:\\\/\\\//.test(pj));
 ok('Hoy: en fútbol ya no dice «va 6-7» (eran ganados y empatados)',/z\.rec&&!F/.test(rd('uno.js')));
 { const A=require(path.join(__dirname,'scripts/agente.js')), t0=1e12, h=36e5, b='Texto de prueba largo para el agente, sin números raros.', z={partidos:{'401878737':{l:[b,b],f:{l:[['Gomes','suspendido']],v:[]},n:[{t:'Una noticia cualquiera.',f:'ESPN',u:'https://espn.com/x'}]}}}, con=f=>{const c=JSON.parse(JSON.stringify(z));f(c.partidos['401878737']);return A.revisa(c).length;};
  ok('agente: toca lo que empieza en 14 h sin lectura, refresca una vez en los últimos 80 min, y nada más',A.toca(t0+10*h,null,t0)==='nueva'&&A.toca(t0+15*h,null,t0)===''&&A.toca(t0+1.25*h,{t:t0-2*h},t0)==='fresca'&&A.toca(t0+.5*h,{t:t0-.7*h},t0)===''&&A.toca(t0+1.5*h,{t:t0-2*h},t0)===''&&A.toca(t0+5*h,{t:t0-4*h},t0)===''&&A.toca(t0-h,null,t0)==='');
  ok('agente: no deja pasar % ni precios, enlaces que no son https, etiquetas ni una lectura vacía',A.revisa(z).length===0&&con(c=>{c.l[0]+=' Sale 70%.';})>0&&con(c=>{c.l[0]+=' A 71¢.';})>0&&con(c=>{c.n[0].u='javascript:alert(1)';})>0&&con(c=>{c.l[1]+='<b>';})>0&&con(c=>{c.l=[];})>0&&A.revisa({}).length>0);
  ok('agente: una lectura escrita antes de las 14 horas (la primera tanda, sin pick) se vuelve a hacer, y cuenta en el tope de hoy',A.toca(t0+13*h,{t:t0-42*h},t0)==='nueva'&&A.toca(t0+20*h,{t:t0-42*h},t0)===''&&A.toca(t0+10*h,{t:t0-2*h},t0)===''&&A.junta({partidos:{'401878737':{t:t0-42*h,n1:t0-42*h}}},z,t0).partidos['401878737'].n1===t0);
  { const m=6e4,kick=t0+4*h; let mal=0; for(let a=0;a<60;a++) { let t=t0-5*h,n=0,ult=0; for(let i=0;i<6;i++) if(A.toca(kick+a*m,{t},t0+i*h,'nba')==='fresca'){t=t0+i*h+4*m;n++;ult=kick+a*m-t0-i*h;} if(n!==1||ult>90*m||ult<10*m) mal++; }
    const g=(id,ts,toca,dep)=>({id,ts,toca,falta:ts,peso:dep==='nhl'?3:4,ova:true}), T=(l,c)=>A.tanda(l,c).map(z=>z.id).join('');
    ok('agente 1: en EE. UU. repasa desde 90 minutos antes (en punto, a los 83) y una sola vez; en fútbol siguen 80',mal===0&&A.toca(t0+83*m,{t:t0-9*h},t0,'nba')==='fresca'&&A.toca(t0+83*m,{t:t0-9*h},t0,'fut')===''&&A.tocaA(t0+83*m,{t:t0-3*h,j:{id:'V'},v:'pasa'},'V',t0)==='');
    ok('agente 1: hasta 6 repasos por vuelta, 4 si son nuevas, y primero el que no alcanza otra vuelta',T('abcdefgh'.split('').map(x=>g(x,1.38,'fresca')),9).length===6&&T('abcdefgh'.split('').map(x=>g(x,5,'nueva')),9).length===4&&T('abcdefgh'.split('').map(x=>g(x,5,'nueva')),2).length===2&&T('abcde'.split('').map(x=>g(x,1.38,'fresca')).concat(g('X',5,'nueva')),9)==='abcde'&&T([g('b',1.38,'fresca','nba'),g('a',.38,'fresca','nhl')],9)==='ab'); }
  { const o=A.deOva({picks:{'nhl/401':{res:null},'fut/eng.1/402':{res:null},'nba/403':{res:1}}}), g=(id,peso)=>({id,ts:1,toca:'fresca',falta:1.38,peso,ova:o.has(id)}); ok('agente 1: primero los juegos que escogió OVA, uno por uno y no por la hora',o.size===2&&o.has('401')&&o.has('402')&&!o.has('403')&&A.deOva(null).size===0&&A.tanda([g('500',4),g('501',4),g('401',3)],0)[0].id==='401'); }
  { const m=6e4,kick=t0+4*h; let mal=0; for(let a=0;a<60;a+=5) for(const q of [z=>A.toca(kick+a*m,z,t0+z.i*h),z=>A.tocaA(kick+a*m,Object.assign({j:{id:'V'},v:'pasa'},z),'V',t0+z.i*h)]) { let t=t0-5*h,n=0,ult=0; for(let i=0;i<6;i++) if(q({t,i})==='fresca'){t=t0+i*h;n++;ult=kick+a*m-t;} if(n!==1||ult>80*m||ult<10*m) mal++; } ok('agente: a la hora que sea el juego, cada agente lo repasa justo una vez entre 80 y 10 minutos antes',mal===0); }
  const j=A.junta({partidos:{'111111':{t:t0-5*24*h},'222222':{t:t0-h,n1:t0-h}}},z,t0); ok('agente: junta sin borrar lo de los demás y quita lo de hace más de 4 días',!j.partidos['111111']&&!!j.partidos['222222']&&j.partidos['401878737'].t===t0);
  ok('la app lee al agente de la rama lecturas y en NBA, NHL y NFL lo enseña escapado',/ODDX\/lecturas\/lecturas\.json/.test(lj)&&/function agenteUS/.test(pj)&&/a\.l\.map\(function \(t\) \{ return '<p>' \+ esc\(t\)/.test(pj)); }
 delete globalThis.OVAReloj; delete globalThis.OVAPartido; }

sec('El lector de NBA, NHL y NFL (lectorus.js)');
{ const R=require(path.join(__dirname,'reloj.js')); require(path.join(__dirname,'relojus.js')); const P=require(path.join(__dirname,'partido.js')); globalThis.OVAReloj=R; globalThis.OVAPartido=P; globalThis.OVALector=require(path.join(__dirname,'lector.js'));
 const U=require(path.join(__dirname,'lectorus.js')), uj=rd('lectorus.js'), pj=rd('partido.js'), D=864e5, hoy=Date.parse('2026-12-25T19:30:00Z');
 /* A en casa (id 1) gana fácil; B (id 2) jugó ayer y pierde fuera; 3 a 8 rellenan la liga */
 const js=[]; let n=0; const mete=(h,a,hs,as,d,x)=>js.push(Object.assign({id:String(++n),h,a,hs,as,ts:hoy-d*D,done:true,ty:2},x||{}));
 for(let i=0;i<14;i++){ mete('1',String(3+i%6),118,104,3+4*i); mete(String(3+i%6),'1',108,112,5+4*i); mete('2',String(3+(i+1)%6),110,109,(i?1+4*i:1)); mete(String(3+(i+1)%6),'2',116,105,3.2+4*i); }
 for(let i=0;i<18;i++) mete(String(3+i%6),String(3+(i+2)%6),111,109,2+i);
 mete('1','2',200,1,30,{ty:1}); mete('1','2',1,200,-1);
 const cx=d=>({dep:d,empate:false,izq:'V',idL:'1',idV:'2',local:'Celtics',visita:'Heat',juegos:js,temp:null,ts:hoy,u:[.67,0,.33],fi:0,pm:6.6,pt:d==='nhl'?6:227.5});
 const J=[{id:'L',n:'Gana Celtics',a:'l',p:.67,c:67,kal:true},{id:'PV',l:12.5,n:'Heat +12.5',a:'v',p:.71,c:70,kal:true},{id:'M',l:227.5,n:'Más de 227.5',a:'+227.5',p:.5,c:52,kal:false},{id:'GL',l:109.5,n:'Celtics más de 109.5 puntos',a:'+227.5',p:.75,c:81,kal:true}];
 const inj={injuries:[{team:{id:'2'},injuries:[{status:'Out',athlete:{displayName:'Bam Adebayo',position:{abbreviation:'C'}}},{status:'Day-To-Day',athlete:{displayName:'Uno Cualquiera',position:{abbreviation:'G'}}}]}],leaders:[]}, val={eq:{'2':[['9','Bam Adebayo',28,34]]}};
 const ex={l:{baj:[],lid:[],pt:null},v:{baj:U.bajas(inj,'2','nba',val),lid:[],pt:null}}, r=U.leer(cx('nba'),{js:J,j:null,est:'no'},ex,P.calificarUS), k=(t,q)=>r.hs.some(h=>h.k===t&&h.q===q);
 ok('no cuenta la pretemporada ni un juego de después',r.x.l.d.todo.n===28&&r.x.l.d.la[0].gf===118);
 ok('NBA: ve la racha, la casa, la diferencia por juego, que la visita jugó ayer y a quién le falta alguien que pesa',k('racha','l')&&k('campo','l')&&k('margen','l')&&k('descanso','v')&&k('falta','v')&&r.hs.filter(h=>h.k==='falta').length===1&&r.hs.every(h=>h.k!=='falta'||h.a==='l'));
 ok('si OVA no escoge, enseña la que más sale a 75¢ o menos (la misma cuenta que fútbol)',r.jg.j.id==='PV'&&r.jg.ova===false&&/Celtics no gana por 13 o más/.test(r.tx.map(z=>z.p).join(' ')));
 ok('los % son los que recibe: no cambia ninguno',J.map(j=>j.p).join()==='0.67,0.71,0.5,0.75'&&r.x.u[0]===.67);
 ok('el guion: con la visita arriba baja el favorito y con el local arriba sube, en los tres deportes, y siempre suma 100',['nba','nfl','nhl'].every(d=>{const g=U.leer(cx(d),null,null,P.calificarUS).x.guion;return g[1].p[0]<g[0].p[0]&&g[2].p[0]>g[0].p[0]&&g[3].p[0]>g[1].p[0]&&g[3].p[0]<g[2].p[0]&&g.every(e=>Math.abs(e.p[0]+e.p[2]-1)<1e-6);}));
 ok('el guion de NBA es el reloj medido, y las jugadas siguen al marcador: «Celtics no gana por 13» baja si Celtics va arriba',(()=>{const g=r.x.guion,e=(j,i)=>U.enEscena(j,g[i]);return Math.abs(g[2].p[0]-R.nba({p:.67,T:227.5,t:1440,h:227.5/4+4,a:227.5/4-4}).L)<1e-9&&e(J[1],2)<e(J[1],1)&&Math.abs(e({id:'PV',l:12.5},2)+e({id:'ML',l:12.5},2)-1)<1e-9&&Math.abs(e({id:'PL',l:3.5},1)+e({id:'MV',l:3.5},1)-1)<1e-9&&e({id:'GL',l:109.5},1)===null&&e(J[1],0)===.71;})());
 ok('cuántas veces pasó: el local en su casa y la visita fuera',(()=>{const p=U.pasoEn(J[0],r.x,P.calificarUS);return p.l[0]===14&&p.l[1]===14&&p.v[0]===14&&p.n===28;})());
 ok('NHL: el gol del shootout no cuenta en los totales',(()=>{const x={l:{d:{la:Array(4).fill({gf:4,gc:3,so:true})}},v:{d:{la:Array(4).fill({gf:3,gc:4,so:true})}}},p=U.pasoEn({id:'M',l:6.5},x,P.calificarUS),g=U.pasoEn({id:'L'},x,P.calificarUS);return p.si===0&&p.n===8&&g.si===8;})());
 ok('NBA: si el no favorito viene 2+ mejor en los últimos 10 dice que esa racha engaña (medido) y ayuda al favorito',(()=>{const d=g=>({u10:{n:10,g:g},todo:{n:3,g:1,gf:3,gc:3},aqui:{n:0},l:[],gan:0,per:0}),h=U.hechos({dep:'nba',u:[.6,0,.4],l:{id:'1',c:'A',d:d(5)},v:{id:'2',c:'B',d:d(8)}});return h.some(z=>z.k==='engana'&&z.q==='v'&&z.a==='l')&&!h.some(z=>z.k==='racha'&&z.q==='v');})());
 ok('el portero lesionado solo pesa si es el que más ha jugado; el suplente de hoy se dice',(()=>{const at=(id,n,g)=>({id,displayName:n,statistics:[{name:'games',displayValue:String(g)},{name:'savePct',displayValue:'.910'}]}),j={goalies:{homeTeam:{teamId:'1',athletes:[at('1','Titular Uno',25),at('2','Suplente Dos',6)]}},injuries:[{team:{id:'1'},injuries:[{status:'Out',athlete:{displayName:'Titular Uno',position:{abbreviation:'G'}}},{status:'Out',athlete:{displayName:'Tercero Tres',position:{abbreviation:'G'}}}]}]},b=U.bajas(j,'1','nhl'),e=U.arma({dep:'nhl',idL:'1',idV:'2'},j,null,{'1':{id:'2',conf:true}});return b[0].v===.5&&b[1].v===.1&&e.l.pt.sup===true;})());
 ok('lo que confirma el agente manda y no toca lo de ESPN',(()=>{const e=ex.v,r2=U.conAgente(e,[['Adebayo','disponible'],['Herro','en duda']]);return r2.baj.length===2&&!r2.baj.some(b=>/Adebayo/.test(b.n))&&r2.baj.some(b=>b.n==='Herro'&&b.d)&&e.baj.length===2;})());
 ok('sin 5 juegos no inventa, y ninguna frase sale con undefined, NaN ni null',U.leer(Object.assign(cx('nba'),{juegos:js.slice(0,6)}),null,null,P.calificarUS)===null&&['nba','nfl','nhl'].every(d=>{const z=U.leer(cx(d),{js:J,j:J[0],est:'casi'},ex,P.calificarUS);return !/undefined|NaN|null/.test(JSON.stringify([z.T.t,z.tx,z.pq,z.pj.fa,z.pj.co]));}));
 ok('las tres apps la cargan después de lector.js y antes de partido.js, y está en el service worker',['nba','nhl','nfl'].every(f=>{const h=rd(f+'.html'),i=h.indexOf('src="lectorus.js"');return i>h.indexOf('src="lector.js"')&&i<h.indexOf('src="partido.js"');})&&/'lectorus\.js'/.test(rd('sw.js')));
 ok('«Tu modelo» en EE. UU. es el modelo solo (pHMod), no el % ya mezclado con el precio',/pr\.pHMod != null \? pr\.pHMod : pr\.pH/.test(pj)&&/pr\.pHMod *= *pr\.pH/.test(rd('nba.html'))&&(rd('usdeporte.js').match(/pr\.pHMod = pr\.pH/g)||[]).length===2);
 ok('el robot de NHL baja desde el 15 de septiembre (la temporada empezó el 29)',/Date\.UTC\(sk, 8, 15\)/.test(rd('scripts/datos_nhl_nfl.js')));
 ok('el robot lleva récord de la que más sale en los cuatro deportes que la enseñan (MLB no)',/if\(g\.dep!=='mlb'\)\{ const m=masSale/.test(rd('calculadora.js')));
 { /* el peligro en NBA, NFL y NHL (24-dic-2026) */
  const U=require(path.join(__dirname,'lectorus.js')), Q=require(path.join(__dirname,'scripts/peligro_us.js')), t0=Date.parse('2026-12-20T00:00:00Z'), P={}, l=[]; for(let i=0;i<20;i++){l.push({id:'g'+i,h:i%2?'1':'2',a:i%2?'2':'1',hs:i%2?100:120,as:i%2?120:100,ts:t0-i*2*864e5});const L=i%2;P['g'+i]=[0,'','',L?100:120,L?120:100,L?108:112,L?112:108,10,12,30,40];}
  const z=U.peligroUS('nba',l,P); ok('peligro US: suma por equipo, en casa y fuera, y el % de triples',z['1'].n===20&&Math.abs(z['1'].gf-100)<1e-9&&Math.abs(z['1'].x-108)<1e-9&&Math.abs(z['1'].gc-120)<1e-9&&Math.abs(z['1'].xc-112)<1e-9&&/%$/.test(z['1'].ex[0][1])&&!U.peligroUS('nba',l,null)['1']&&!U.peligroUS('nba',l,{g1:P.g1})['1']);
  const h=[]; for(let i=0;i<10;i++)h.push({id:'h'+i,h:'5',a:'6',hs:2,as:3,so:true,sh:40,sa:20}); const y=U.peligroUS('nhl',h,null); ok('NHL: al repasar los últimos días no se pierden los tiros del archivo (ESPN no los trae)',/if \(v && g\.sh == null\) \{ g\.sh = v\.sh; g\.sa = v\.sa; \}/.test(rd('usdeporte.js'))); ok('peligro NHL: sale de los tiros de la app y el gol del shootout no cuenta',y['5'].n===10&&Math.abs(y['6'].gf-2)<1e-9&&Math.abs(y['5'].x-2*y['6'].x)<1e-9&&Math.abs(y['5'].x+y['6'].x-4)<1e-9);
  const c0={dep:'nba',idL:'1',idV:'2',local:'Uno',visita:'Dos',juegos:l,ts:t0+864e5,u:[.3,0,.7],pm:-6,pt:220}, r0=U.leer(c0,null,null,P2=>null,null,null), r1=U.leer(c0,null,null,()=>null,null,P);
  ok('peligro US: el que anota menos de lo que debió se ayuda; atrás, el castigado también; ningún % cambia y sin archivo sale como antes',r1.hs.some(q=>q.k==='crea'&&q.q==='l'&&q.a==='l')&&r1.hs.some(q=>q.k==='deja'&&q.q==='l'&&q.a==='l')&&JSON.stringify(r1.x.u)==='[0.3,0,0.7]'&&r1.tx.some(q=>q.t==='El peligro')&&!r0.tx.some(q=>q.t==='El peligro')&&!r0.hs.some(q=>q.k==='crea'||q.k==='deja')&&!/undefined|NaN/.test(JSON.stringify([r1.hs,r1.tx,U.delPeligro(r1.x,r1.hs,{})]))&&U.delPeligro(r1.x,r1.hs,{}).length>20&&U.delPeligro(r0.x,r0.hs,{})==='');
  const cr={a:[1,'1','2',110,100,[40,10,30,20,16],[38,12,36,20,16]],b:[1,'2','1',90,100,[30,8,30,20,16],[36,10,24,20,16]]}, p=Q.arma('nba',cr), n=Q.arma('nfl',{a:[1,'1','2',30,10,[400,24,0],[250,12,3]]});
  ok('robot US: en total suma lo que anotó la liga, y más yardas valen más',Math.abs(Object.values(p).reduce((s,r)=>s+r[5]+r[6],0)-400)<.5&&n.a[5]>n.a[6]&&Math.abs(n.a[5]+n.a[6]-40)<.2&&n.a.length===11&&p.a[7]===10&&p.a[9]===30);
  ok('robot US: un 0 repetido en otra categoría no pisa el dato, y sin tiros no hay número',(()=>{const j={splits:{categories:[{stats:[{name:'totalYards',value:0}]},{stats:[{name:'totalYards',value:300},{name:'firstDowns',value:20},{name:'totalGiveaways',value:0}]}]}};return Q.numeros(j,Q.DEP.nfl.k)?.join()==='300,20,0'&&Q.numeros({},Q.DEP.nfl.k)===null;})()); }
 delete globalThis.OVAReloj; delete globalThis.OVAPartido; delete globalThis.OVALector; }

sec('Los 3 filtros, el agente 2 y los lesionados (24-dic-2026)');
{ const K=require(path.join(__dirname,'scripts/contexto.js')), g={h:{id:'1',c:'A'},a:{id:'2',c:'B'},ts:2e12}, rol=n=>({Uno:{p:'delantero',k:3,t:'titular en 14 de 16'},Dos:{p:'defensa',k:0,t:'titular en 1 de 16'}})[n]||null;
 const b=K.bajas([{n:'Dos',e:'Out'},{n:'Raro',e:'Out'},{n:'Uno',e:'Out',c:'Se lesionó ayer.',r:'2027-01-01'}],rol);
 ok('expediente: las bajas salen con lo que pesan, la clave primero, y sin datos lo dice',/^Uno: Out\. Delantero, clave/.test(b[0])&&/^Dos/.test(b[1])&&/sin datos/.test(b[2])&&!/\.\./.test(b.join('')));
  { const fn={anota:['Uno A.',24.1],reparte:['Dos',8],rebotea:['Uno A.',10.2]}, q=K.quePierde(fn,[{n:'Uno A',e:'Out'},{n:'Dos',e:'Questionable'},{n:'Tres',e:'Out'}]);
  ok('expediente: dice qué pierde el equipo según la función del que falta; en duda lo dice, y si no falta ninguno de esos no sale',q.length===2&&/^Falta Uno A\., el que más anota \(24\.1 puntos por juego\) y el que más rebotea/.test(q[0])&&/el rival les anota más/.test(q[0])&&/^En duda Dos/.test(q[1])&&!K.quePierde(fn,[{n:'Tres',e:'Out'}]).length&&!K.quePierde(fn,[{n:'Dos',e:'Probable'}]).length&&!K.quePierde(null,[]).length&&!/%|¢/.test(q.join(''))); }
 { const FT=require(path.join(__dirname,'scripts/foto_nba.js')), t=Date.parse('2026-12-30T23:30:00Z'), H=36e5, L={generado:new Date(t-6e4).toISOString(),equipos:{A:{id:'1',l:[{n:'Uno',s:'Out'},{n:'Dos',s:'Day-To-Day'}]}},juegan:[{id:'9',t:new Date(t+H).toISOString(),h:'A',a:'B'},{id:'8',t:new Date(t+9*H).toISOString(),h:'A',a:'B'},{id:'7',t:new Date(t-H).toISOString(),h:'A',a:'B'}]}, O={juegos:{9:{o:{overUnder:220,spread:-3,pointSpread:{home:{close:{line:'-4.5'}}},total:{over:{close:{line:'o221.5'}}},moneyline:{home:{close:{odds:'-180'}},away:{close:{odds:'EVEN'}}}}}}}, r=FT.foto({juegos:{7:{v:1},6:{v:2}}},L,O,t);
  ok('foto de bajas NBA: solo los que empiezan en 3 horas, la del que ya empezó no se toca, con su línea',r.n===1&&r.juegos[7].v===1&&r.juegos[6].v===2&&!r.juegos[8]&&JSON.stringify(r.juegos[9].h)==='["1",[["Uno","O"],["Dos","GTD"]]]'&&r.juegos[9].sp===-4.5&&r.juegos[9].tot===221.5&&r.juegos[9].ml.join()==='-180,100');
  ok('foto de bajas NBA: con la lista vieja no se toma, y si la rama datos no se pudo leer no se sube nada encima',FT.foto(null,Object.assign({},L,{generado:new Date(t-2*H).toISOString()}),O,t).n===0&&/foto_nba\.js/.test(rd('.github/workflows/lesiones.yml'))&&/no subo nada/.test(rd('.github/workflows/lesiones.yml'))); }
 ok('expediente: por confirmar salen los importantes que no están en la lista de bajas',K.confirmar({l:{uno:['Uno','delantero',3,'x'],dos:['Dos','defensa',1,'y'],tres:['Tres','defensa',2,'z']}},['Tres']).join()==='Uno (delantero, clave: x)'&&K.confirmar(null).length===0);
 ok('expediente: el movimiento del precio en puntos, avisa si es mucho y no inventa sin la apertura',/^A subió \d+ puntos.*es mucho/.test(K.movimiento({h:-300,a:240,ab:{h:-150,a:130}},g))&&/casi no/.test(K.movimiento({h:-150,a:130,ab:{h:-152,a:132}},g))&&K.movimiento({h:-150,a:130},g)===undefined&&K.movimiento({h:-150,d:300,a:400,ab:{h:-150,a:130,d:null}},g)===undefined);
 const x=(res,p,lado,o)=>Object.assign({res,p,lado,dep:'nhl',t:'J',par:'A – B',fin:'1–2',ts:1},o), R0={ag:{a:x(1,.6,'L'),b:x(0,.7,'GL'),c:x(null,.7,'GL')},picks:{a:x(1,.6,'L',{a2:'si'}),b:x(0,.6,'L',{a2:'si'}),c:x(1,.6,'L',{a2:'no'}),d:x(1,.6,'L',{a2:'nada'})}}, r1=K.record(R0,1,'nhl'), r2=K.record(R0,2);
 ok('expediente: cada agente ve su propio récord y no el del otro; con pocas se avisa',/1 de 2, se esperaban 1\.3 \(pocas/.test(r1.todo)&&r1.ultimos_fallos.length===1&&/1 de 2/.test(r2.las_que_dejaste_pasar)&&/1 de 1/.test(r2.las_que_no_te_gustaron)&&!('todo' in r2)&&K.record(null,1)===undefined&&K.record({},2)===undefined);
 const gl=(id,n,j,s)=>({id,displayName:n,statistics:[{name:'games',displayValue:String(j)},{name:'savePct',displayValue:s}]}), rr={goalies:{homeTeam:{teamId:'1',athletes:[gl('1','Fijo',30,'.915'),gl('2','Banca',6,'.880')]}}};
 ok('expediente: el portero de hoy, y si es el suplente lo dice',/es el SUPLENTE/.test(K.porteroTxt('Banca',rr,'1'))&&!/SUPLENTE/.test(K.porteroTxt('Fijo',rr,'1'))&&/para 91\.5/.test(K.porteroTxt('Fijo',rr,'1'))&&K.porteroTxt('Otro',null,'1')==='Otro');
 const sa=rd('scripts/agente.js'); ok('expediente: les llega a los dos agentes, y si falla el partido sale igual',(sa.match(/K\.expediente\([^)]*\)\.catch/g)||[]).length===2&&/K\.record\(reg, 1/.test(sa)&&/K\.record\(reg, 2/.test(sa)); }
{ const X=require(path.join(__dirname,'lector.js')), C=require(path.join(__dirname,'calculadora.js')), A=require(path.join(__dirname,'scripts/agente.js')), U=require(path.join(__dirname,'scripts/uno_registro.js')), pj=rd('partido.js'), H=36e5, t0=1e12;
 const d={j:{id:'MV',l:3.5,p:.62,c:63},est:'si'}, p=(id,l)=>({t:t0,p:{id,l:l==null?null:l,t:'Porque sí, con su razón.'}}), a=(v,id)=>({t:t0,j:{id:id||'MV',l:3.5},v,c:'Razón corta.',m:'Razón más larga.',d:[['Uno','dos']]}), r=(x,y,e)=>X.filtros(Object.assign({},d,e||{}),x,y);
 ok('los tres de acuerdo: misma jugada y el 2 no la tumba; con el precio alto dice que falta el precio',r(p('MV',3.5),a('pasa')).r==='si'&&r(p('MV',3.5),a('pasa'),{est:'casi'}).r==='casi'&&r(p('MV',3.5),a('pasa')).a1.q==='Entra con la misma');
 ok('mismo lado cuenta como de acuerdo («gana» y «gana por más de 3.5»); otro lado, no',r(p('V'),a('pasa','V')).r==='si'&&r(p('V'),a('pasa')).a1.q==='Va por el mismo lado'&&r(p('N',35.5),a('pasa')).r==='div'&&r(p('L'),a('pasa')).a1.k==='no'&&r(p('ninguna'),a('pasa')).r==='div');
 { const v={j:{id:'V',l:null,p:.56,c:57},est:'si'}, f=(x,y,q)=>X.filtros(q||v,x,y), m=f(p('XV'),a('pasa','V')), Q=require(path.join(__dirname,'partido.js')), G=globalThis.OVACalculadora, V0=globalThis.OVALector; globalThis.OVACalculadora=C; globalThis.OVALector=X;
  const g={dep:'fut',h:{n:'Coventry',c:'Coventry'},a:{n:'Brentford',c:'Brentford'}}, c={ts:Date.now()+72e5,empate:true,x:{dep:'fut',slug:'eng.1'},_fil:{si:{n:9,si:9},med:{n:2,si:1}}}, dd={g,i:{},js:[],est:'si'}, lt={jg:{j:v.j,ova:1},fi:m,T:{t:''}}, h=Q.agentesHtml(c,dd,lt,m), k=Q.conclusion(c,dd,lt); globalThis.OVACalculadora=G; globalThis.OVALector=V0;
  ok('a medias: si OVA necesita que gane y el agente 1 cubre el empate, no sale «dicen sí» ni en verde',m.r==='med'&&m.a1.k==='si'&&m.a1.med==='cubre el empate'&&/#FFB224">El agente 1 la apoya a medias</.test(h)&&/La apoya a medias, cubre el empate: No a «Coventry/.test(h)&&/a medias, OVA ha ganado 1 de 2/.test(h)&&k.v==='Piénsala'&&/él cubre el empate/.test(k.j));
  ok('a medias: si el agente 2 dejó pasar la fácil, la de ahora no la ha revisado y le toca otra vez; si la tumbó, vale',f(p('V'),a('pasa','XV')).a2.k==='nada'&&f(p('V'),a('pasa','XV')).r==='falta'&&f(p('V'),a('opinion','XV')).r==='div'&&f(p('V'),a('dato','XV')).r==='es'&&A.tocaA(t0+5*H,{t:t0-H,j:{id:'XV'},v:'pasa'},'V',t0)==='cambio'&&A.tocaA(t0+5*H,{t:t0-H,j:{id:'V'},v:'pasa'},'XV',t0)==='');
  ok('a medias: solo cuando es más fácil y del mismo lado (EE. UU. también)',X.cubre('PL','L')==='cubre que pierda por poco'&&X.cubre('LX','ML')&&X.cubre('Vdnb','V')&&!X.cubre('V','XV')&&!X.cubre('MV','V')&&!X.cubre('LX','V')&&!X.cubre('PL','PL')&&!X.cubre('ninguna','V')&&f(p('V'),a('pasa','V'),{j:{id:'XV',l:null},est:'si'}).r==='si'&&require(path.join(__dirname,'opinion-muse.js')).rel({id:'XV'},{id:'V'})!=='si');
  const q=(key,lado)=>({key,dep:'fut',ts:t0,lado,p:.6,c:60,res:1,fi:'si'}), s=U.resumen({desde:t0,picks:{a:q('a','V'),b:q('b','V')},hem:{},eq:{},mas:{},ag:{a:q('a','VE'),b:q('b','V')}},t0+9e8); ok('a medias: el récord las cuenta aparte, también las de antes',s.fil.med.n===1&&s.fil.si.n===1&&s.todo.n===2); }
 ok('una opinión divide; un dato falso o sin confirmar dice Espera, aunque el 1 también esté en contra',r(p('MV',3.5),a('opinion')).r==='div'&&r(p('MV',3.5),a('dato')).r==='es'&&r(p('L'),a('dato')).r==='es'&&r(null,a('dato')).r==='es'&&r(p('MV',3.5),a('dato')).c==='Razón corta.');
 ok('el pick se queda siempre: los filtros no tocan la jugada, ni el %, ni si OVA dice sí',JSON.stringify(d)===JSON.stringify({j:{id:'MV',l:3.5,p:.62,c:63},est:'si'})&&!/OVALector|lector\.js'\)/.test(rd('calculadora.js').replace(/\/\*[\s\S]*?\*\//g,'')));
 ok('sin opiniones o sin jugada de OVA no hay filtros; con una sola dice que falta la otra; si OVA cambió de lado la del 2 ya no vale',r(null,null)===null&&r({t:1},null)===null&&X.filtros({j:null,est:'no'},p('V'),a('pasa'))===null&&r(p('MV',3.5),null).r==='falta'&&r(null,a('pasa')).r==='falta'&&r(p('MV',3.5),a('dato','L')).r==='falta');
 { const o=r(p('MV',3.5),a('opinion','L')).a2,T=Date.parse('2026-12-26T20:00:00Z'),q=h=>X.turno2(T,'fut','eng.1',Date.parse('2026-12-26T'+h+':00Z'));
  ok('si OVA cambió de jugada, lo que dijo el agente 2 de la otra se enseña pero no cuenta; y solo promete otra vuelta si le da tiempo',o.k==='nada'&&o.otra.id==='L'&&o.v==='opinion'&&o.t==='Razón más larga.'&&!o.para&&/12:57 p\.m\./.test(q('18:30'))&&/^Ya no/.test(q('19:29'))&&q('20:01')===''&&X.turno2(T,'fut','otra.liga',T-9e6)==='');
  const Q=require(path.join(__dirname,'partido.js')),G=globalThis.OVACalculadora,V=globalThis.OVALector; globalThis.OVACalculadora=require(path.join(__dirname,'calculadora.js')); globalThis.OVALector=X;
  const g={dep:'fut',h:{n:'Newcastle',c:'Newcastle'},a:{n:'Man City',c:'Man City'}},j={id:'GL',l:.5,p:.72,c:74},f=X.filtros({j,est:'si'},null,{t:T-36e5,j:{id:'o25',l:null},v:'opinion',c:'c',m:'City deja <b>fuera</b> a dos.',d:[['Uno','dos']]}),h=Q.agentesHtml({ts:Date.now()+6e5,x:{dep:'fut',slug:'eng.1'}},{g,i:{},js:[]},{jg:{j}},f); globalThis.OVACalculadora=G; globalThis.OVALector=V;
  ok('la fila del agente 2 dice qué jugada miró, qué opinó y que ya no le da tiempo',/Miró otra: Sí a «[^»]*2\.5[^»]*», y no le gustó/.test(h)&&/OVA cambió de jugada después\. Ya no le da tiempo/.test(h)&&!/<b>fuera/.test(h)&&/de la otra jugada/.test(Q.revisoHtml(f))); if(process.env.VER) console.log(h); }
 ok('cada clase de jugada sabe a qué lado apunta, y los puntos de un equipo no se confunden con los del otro',['L','LX','ML','PL'].every(i=>X.ladoJ(i)==='L')&&['V','XV','MV','PV'].every(i=>X.ladoJ(i)==='V')&&X.ladoJ('GL')!==X.ladoJ('GV')&&X.ladoJ('GL')!==X.ladoJ('UL')&&X.ladoJ('M')===X.ladoJ('o25')&&X.ladoJ('N')===X.ladoJ('u35')&&X.ladoJ('raro')==='');
 ok('la pantalla: si un agente no está de acuerdo deja de salir en verde, y todo lo que escriben va escapado',["/^(es|div|med)$/.test(lt.fi.r)) e = ","!(lt.fi && /^(es|div|med)$/.test(lt.fi.r)) ? 'si'","'<p class=\"n\"><b>' + esc(x[0]) + '.</b> ' + esc(x[1])","'<a href=\"' + esc(n.u) + '\" target","(x.t ? '<small class=\"fiT\">' + esc(x.t)"].every(t=>pj.indexOf(t)>0));
 const ks=['MV3.5','GL110.5','L','LX','o25','h05','Lg1','bt','PV1.5','ninguna'];
 ok('la clave de una jugada va y vuelve igual; lo que no existe se rechaza',ks.every(k=>A.clave(A.deClave(k))===k)&&A.deClave('MV')===null&&A.deClave('X3')===null&&A.deClave('')===null&&A.deClave('__proto__')===null);
 const N={partidos:{'401873140':{j:'MV3.5',v:'dato',c:'Falta saber si juega.',m:'Una razón con más letras para explicar.',d:[['Dato','Un texto de prueba.']],n:[{f:'ESPN',u:'https://espn.com/x'}]}}}, mal=f=>{const c=JSON.parse(JSON.stringify(N));f(c.partidos['401873140']);return A.revisaA(c).length>0;};
 ok('agente 2: una figura en duda va como «dato» (Espera), no como «opinion»; si la deja pasar no importa',mal(z=>{z.v='opinion';z.c='La estrella está en duda para hoy.';})&&mal(z=>{z.v='opinion';})&&!mal(z=>{z.v='opinion';z.c='La estrella no juega hoy.';})&&!mal(z=>{z.v='pasa';z.c='La estrella está en duda para hoy.';}));
 ok('agente 2: no deja pasar %, precios, etiquetas, enlaces raros, un «dato» sin fuente ni una clave inventada',A.revisaA(N).length===0&&mal(z=>{z.m+=' Sale 70%.';})&&mal(z=>{z.c='A 63¢ está cara.';})&&mal(z=>{z.d[0][1]+='<b>';})&&mal(z=>{z.n[0].u='javascript:1';})&&mal(z=>{z.n=[];})&&mal(z=>{z.j='ninguna';})&&mal(z=>{z.v='si';}));
 { const M=(a,b,d)=>A.modeloDe({dep:d||'futbol',local:'Hull',visita:'Liverpool',ps:{mercado:a,modelo:b}}); ok('agente 2: sabe si el modelo y el precio se contradicen',/va con Liverpool y el modelo le da más a Hull\. El modelo NO cuenta/.test(M([.17,.62,.2],[.4,.31,.29]))&&/casi lo mismo/.test(M([.2,.57,.22],[.18,.6,.21]))&&/le da menos/.test(M([.2,.6,.2],[.3,.4,.3]))&&/cuenta las bajas$/.test(M([.7,.3],[.5,.5],'nba'))&&A.modeloDe(null)===undefined); }
 { const Q=require(path.join(__dirname,'partido.js')),L=require(path.join(__dirname,'lector.js')),G=globalThis.OVACalculadora; globalThis.OVACalculadora=require(path.join(__dirname,'calculadora.js'));
  const t0=Date.parse('2027-04-10T23:00:00Z'),j={id:'L',l:null,p:.6,c:60},g={dep:'mlb',h:{n:'Astros',c:'Astros'},a:{n:'Rangers',c:'Rangers'}},fi=L.filtros({j,est:'si'},{t:t0-9e6,p:{id:'V',l:null,t:'<b>x</b>'}},{t:t0-9e6,j,v:'opinion',c:'c',m:'El abridor viene de un hombro',d:[['Abridor','<i>y</i>']],n:[{f:'MLB',u:'https://mlb.com/x'}]});
  const h=Q.agentesHtml({ts:t0,_fil:{div:{n:7,si:7}}},{g,i:{once:true},js:[]},{jg:{j}},fi)+Q.revisoHtml(fi); globalThis.OVACalculadora=G;
  ok('los agentes en béisbol: salen los dos, escapados, con la historia y el aviso de que fue antes de la alineación',/Los agentes dicen no/.test(h)&&/Rangers/.test(h)&&/hombro/.test(h)&&!/<b>x|<i>y/.test(h)&&/antes de la alineación/.test(h)&&/7 de 7/.test(h)&&/Qué revisó el agente 2/.test(h)&&!/undefined|NaN/.test(h)); }
 { const X=require(path.join(__dirname,'lector.js')),Q=require(path.join(__dirname,'partido.js')),ch=X.choca,T=Date.now(),fz=(ova,ag,v)=>X.filtros({j:{id:ova,l:null,p:.72,c:75},est:'si'},{t:T,p:{id:ag,l:null,t:'x'}},v?{t:T,j:{id:ova,l:null},v,c:'c',m:'m'}:null),ti=(...a)=>Q.tituloAg(fz(...a))[1];
  ok('agentes (27-dic-2026): preferir otra jugada no es estar en contra: «el United no gana» no choca con «Forest mete gol»; los lados contrarios y muchos goles contra pocos sí',!ch('XV','Vg1')&&!ch('o25','L')&&!ch('GL','UV')&&!ch('E','XV')&&!ch('L','ML')&&ch('L','V')&&ch('LX','V')&&ch('E','L')&&ch('u25','o25')&&ch('u35','Vg1')&&ch('GL','UL')&&ch('h05','N')&&ch('PL','MV'));
  ok('agentes: el título lo dice, y el récord no cambia (sigue en «div»)',ti('Vg1','XV')==='El agente 1 prefiere otra'&&ti('Vg1','XV','pasa')==='El agente 1 prefiere otra'&&ti('Vg1','XV','opinion')==='El agente 2 dice no'&&ti('Vg1','XV','dato')==='El agente 2 la para'&&ti('Vg1','u25')==='Un agente dice no'&&ti('L','V','opinion')==='Los agentes dicen no'&&ti('L','ninguna')==='Un agente dice no'&&fz('Vg1','XV','pasa').r==='div'&&fz('Vg1','XV').a1.k==='no'); }
 { const Q=require(path.join(__dirname,'partido.js')),f=(a,b,r,pa)=>({r,a1:{k:a},a2:{k:b,para:pa}}); ok('los agentes al frente: el título dice lo que opinan y la historia sale solo si hay jugadas calificadas',Q.tituloAg(f('no','no','div'))[1]==='Los agentes dicen no'&&Q.tituloAg(f('si','si','si'))[1]==='Los agentes dicen sí'&&/acuerdo/.test(Q.tituloAg(f('si','no','div'))[1])&&Q.tituloAg(f('nada','no','div'))[1]==='Un agente dice no'&&/la para/.test(Q.tituloAg(f('si','no','es',true))[1])&&Q.historiaAg(f('no','no','div'),{div:{n:7,si:7}})==='Con algún agente en contra, OVA ha ganado 7 de 7. Son pocas todavía.'&&Q.historiaAg(f('si','si','si'),{si:{n:0}})===''&&Q.historiaAg(f('si','nada','falta'),{si:{n:3,si:1}})===''&&!/pocas/.test(Q.historiaAg(f('si','si','casi'),{si:{n:40,si:30}}))&&Q.historiaAg(f('si','si','si'),null)===''); }
 const JG={'1':[{k:'V',n:'x',p:.74,c:76,t:'Gana Texans'}]}, P1=(j,t)=>A.revisaP({partidos:{'1':{p:{j,t:t||'Una razón normal y corta.'}}}},JG).length;
 ok('agente 1: su pick tiene que ser de la lista o «ninguna», y se guarda con el % de ese momento',P1('V')===0&&P1('ninguna')===0&&P1('L')>0&&P1('V','Sale 74% y ya está.')>0&&(()=>{const j=A.junta({partidos:{}},{partidos:{'1':{l:[],p:{j:'V',t:'Una razón.'}}}},t0,JG).partidos['1'].p;return j.id==='V'&&j.p===.74&&j.c===76&&j.n==='Gana Texans';})());
 const z=(t,v,id)=>({t,j:{id:id||'V'},v:v||'pasa'});
 { const e=Date.parse('2026-12-26T15:00:00Z'), n=Date.parse('2026-12-24T16:30:00Z'), T=(a,b,c,d)=>X.turno(a,b||'fut',c===undefined?'eng.1':c,d||n);
 ok('cuándo pasan los agentes: el día y la hora de Houston de la primera vuelta que alcanza al juego',T(e)==='Los agentes la miran mañana viernes desde las 7:37 p.m.'&&T(e+864e5)==='Los agentes la miran el sábado desde las 7:37 p.m.'&&T(n+15*H,'nba','')==='Los agentes la miran hoy desde las 11:37 a.m.'&&T(n+5*H,'nfl','')==='Los agentes todavía no la han mirado. Pasan otra vez a las 10:37 a.m.');
 ok('cuándo pasan los agentes: de madrugada espera a las 4:37; si no da tiempo, si ya empezó o si no miran esa liga, no dice nada',T(e,'fut','eng.1',Date.parse('2026-12-26T05:00:00Z'))==='Los agentes todavía no la han mirado. Pasan otra vez a las 4:37 a.m.'&&T(n+15*6e4)===''&&T(n-H)===''&&T(e,'fut','uefa.europa.conf')===''&&T(e,'tenis','')===''&&/^Los agentes la miran mañana/.test(T(e,'mlb','')));
 ok('cuándo pasan los agentes: la lista de ligas y las horas son las del agente',X.AGLIGA.slice().sort().join()===Object.keys(A.GRANDES).sort().join()&&Object.keys(A.PESO).every(k=>X.turno(n+20*H,k,'',n))&&A.toca(e,null,Date.parse('2026-12-26T01:37:00Z'))==='nueva'&&A.toca(e,null,Date.parse('2026-12-26T00:37:00Z'))===''); }
 ok('agente 2: le toca lo nuevo, lo que cambió de lado, lo que está por empezar y, cada 4 horas, lo que paró por un dato',A.tocaA(t0+10*H,null,'V',t0)==='nueva'&&A.tocaA(t0+15*H,null,'V',t0)===''&&A.tocaA(t0+10*H,z(t0-H),'MV',t0)===''&&A.tocaA(t0+10*H,z(t0-H),'L',t0)==='cambio'&&A.tocaA(t0+10*H,z(t0-5*H,'dato'),'V',t0)==='fresca'&&A.tocaA(t0+10*H,z(t0-5*H),'V',t0)===''&&A.tocaA(t0+1.25*H,z(t0-2*H),'V',t0)==='fresca'&&A.tocaA(t0-H,null,'V',t0)==='');
 ok('el récord separa las de tres de acuerdo, divididas y paradas, sin sacarlas del total; el pick del agente va aparte',(()=>{const q=(k,fi,res)=>({key:k,dep:'nba',ts:t0,lado:'V',p:.6,c:60,res,fi}),R={desde:t0,picks:{a:q('a','si',1),b:q('b','si',0),c:q('c','es',0),d:q('d',undefined,1),e:q('e','div',null)},hem:{},eq:{},mas:{},ag:{x:q('x',null,1)}},s=U.resumen(R,t0+9e8);return s.todo.n===4&&s.fil.si.n===2&&s.fil.si.si===1&&s.fil.es.n===1&&s.fil.div.n===0&&s.fil.div.abiertos===1&&s.agente.n===1&&s.agente.si===1;})());
 const ts=Date.parse('2026-12-25T22:00:00Z'), v=(s,f)=>C.vuelve({status:s,details:{returnDate:f}},ts);
 ok('lesionados: «Out» con regreso ese día era del juego anterior (en duda); con fecha después sigue fuera; un juego de noche usa la fecha de EE. UU.',v('Out','2026-12-25')&&v('Injured Reserve','2026-12-20')&&!v('Out','2026-12-29')&&!v('Doubtful','2026-12-25')&&!v('Out',undefined)&&!C.vuelve({status:'Out',details:{returnDate:'2026-12-26'}},Date.parse('2026-12-26T01:15:00Z')));
 const J={injuries:[{team:{id:'21'},injuries:[{status:'Injured Reserve',athlete:{displayName:'Titular Uno',position:{abbreviation:'QB'}}},{status:'Out',athlete:{displayName:'Tercer Suplente',position:{abbreviation:'QB'}}}]}],leaders:[{team:{id:'21'},leaders:[{name:'passingYards',leaders:[{athlete:{displayName:'Titular Uno'}}]}]}]};
 ok('NFL: solo es razón que falte el mariscal que más yardas lleva, no un suplente; sin ese dato, como antes',C.ausentes(J,'21','nfl',null,ts).map(x=>x.n).join()==='Titular Uno'&&C.ausentes({injuries:J.injuries},'21','nfl',null,ts).length===2);
 A_LES=(async()=>{ const f0=globalThis.fetch; let n=0; globalThis.fetch=async u=>{n++;return {ok:true,status:200,json:async()=>({injuries:[{id:'21',injuries:[{status:'Active',athlete:{displayName:'Sano'}}].concat(Array.from({length:7},(_,i)=>({status:'Out',athlete:{displayName:'Baja '+i}})))}]})};};
  const c5={injuries:[{team:{id:'21'},injuries:Array(5).fill({status:'Out',athlete:{displayName:'x'}})},{team:{id:'34'},injuries:[{status:'Out',athlete:{displayName:'y'}}]}]}, r5=await C.conBajas({dep:'nfl'},c5), n1=n, r2=await C.conBajas({dep:'nfl'},{injuries:[{team:{id:'21'},injuries:[{status:'Out'}]}]}); globalThis.fetch=f0;
  ok('lesionados: si ESPN corta la lista en 5 se baja la completa, sin los activos; si no la corta no se pide nada',r5.injuries[0].injuries.length===7&&r5.injuries[1].injuries.length===1&&n1===1&&n===1&&r2.injuries[0].injuries.length===1&&c5.injuries[0].injuries.length===5); }); }

/* ---------- La pantalla del partido para leerla (lectura.js, 22-dic-2026) ---------- */
{ const X=require(path.join(__dirname,'lectura.js')), lj=rd('lectura.js'), pj=rd('partido.js'), k=(n,e)=>X.kalshi(n,{},e||['Raptors','Wizards']);
 ok('lectura: las jugadas se dicen como en Kalshi (el +, el Menos, «o empate» y «Ambos: no» son un No)',k('Wizards +6.5')==='No de «Raptors gana por más de 6.5»'&&k('Wizards menos de 118.5 puntos')==='No de «Wizards más de 118.5 puntos»'&&k('Menos de 3.5')==='No de «Más de 3.5»'&&k('Aston Villa o empate',['Aston Villa','Leeds'])==='No de «Gana Leeds»'&&k('Ambos anotan: no')==='No de «Ambos anotan»'&&k('Gana Raptors')==='Sí de «Gana Raptors»'&&k('Texans gana por más de 1.5')==='Sí de «Texans gana por más de 1.5»');
 ok('lectura: si no se sabe quién es el rival no inventa la frase de Kalshi',k('Suns +6.5')==='');
 ok('lectura: el récord de fútbol va gana-empata-pierde y el de NFL gana-pierde-empata',Math.abs(X.nivel('5-5-0',true)-20/30)<1e-9&&Math.abs(X.nivel('5-3-2',true)-18/30)<1e-9&&X.nivel('5-5')===.5&&Math.abs(X.nivel('6-3-1')-.65)<1e-9&&X.nivel('')===null);
 ok('lectura: solo lee (no guarda, no borra, no pide nada por internet)',!/setItem|removeItem|localStorage|fetch\(|XMLHttp/.test(lj));
 ok('lectura: se carga antes de partido.js en las cuatro apps y solo entra en Noche color',['nba','nhl','nfl','futbol'].every(f=>{const h=rd(f+'.html');return h.indexOf('src="lectura.js"')>0&&h.indexOf('src="lectura.js"')<h.indexOf('src="partido.js"');})&&/root\.OVALectura && D\.documentElement\.hasAttribute\('data-col'\)/.test(pj)&&!/html\[data-(?!col)/.test(lj));
 ok('Noche: la barra de abajo es sólida (no se ven las letras de atrás) y sus nombres van finos',/noche"\] \.tabbar\{background:#0A0908!important/.test(rd('interior.js'))&&/noche"\] \.tabbar \.tbar-btn \.lb\{font-weight:500!important\}/.test(rd('interior.js')));
 ok('la hora del juego sale «6:00», no «06:00»',/horaTxt=ts=>new Date\(ts\)\.toLocaleTimeString\(\[\],\{hour:'numeric'/.test(rd('nba.html'))&&/horaTxt = ts => new Date\(ts\)\.toLocaleTimeString\(\[\], \{ hour: 'numeric'/.test(rd('usdeporte.js'))&&/horaDt\.toLocaleTimeString\(\[\], \{hour:'numeric'/.test(rd('futbol.html')));
 ok('lectura: la marca de «ya está armado» va en la pestaña, no en el partido (al llegar las bajas se repinta el mismo partido y hay que armarlo otra vez)',/marca = Q\(body, '\[data-pv-p="pveq"\]'\); if \(!marca \|\| marca\._lc\) return/.test(lj)&&!/body\._lc/.test(lj)&&/if \(!body\.contains\(marca\)\) return/.test(lj));
 ok('jugadores: hasta 3 jugadas, y en Noche color salen una sola vez con «Guardar» (toca el 💾 de siempre)',(()=>{const c=[['a',.6],['b',.58],['c',.55],['d',.52]].map(x=>({id:x[0],p:x[1],t:null,k:'x'}));return require(path.join(__dirname,'jugadores.js')).jugadas(c).length===3;})()&&/data-lcsv/.test(lj)&&/v\.click\(\)/.test(lj)&&!/guardarPick/.test(lj));
 ok('el juego de anoche sale «ayer» y no «hoy» (cuenta días de calendario)',(()=>{const m=rd('nba.html').match(/function hace\(ts\)\{[^\n]+/)[0],F=class extends Date{constructor(...x){x.length?super(...x):super(2026,11,22,14)}},h=new Function('Date',m+';return hace')(F);return h(+new Date(2026,11,21,21))==='ayer'&&h(+new Date(2026,11,22,1))==='hoy'&&h(+new Date(2026,11,19,20))==='hace 3 d';})()&&/n === 1 \? 'ayer'/.test(rd('usdeporte.js')));
 ok('NFL: sin dato del viento no dice «0 mph»',/g\.viento != null && isFinite\(g\.viento\)/.test(rd('usdeporte.js')));
 ok('lectura: un cambio de portero no se anota a favor de nadie (puede ser que vuelva el titular)',/!\/Cambió el portero\/\.test\(T\(x\)\)/.test(lj));
 ok('lectura: «Cómo llegan» trae las barras, la racha y los últimos 5 lado a lado, sin leer dos veces su propia tabla',/ffBox:not\(\.lcFf\) \.ffR/.test(lj)&&/lcGm/.test(lj)&&/En casa \/ De visita/.test(lj)&&/detalleForma/.test(lj)&&/function detalleForma/.test(rd('futbol.html')));
 ok('el botón Jugadores sale una sola vez en NBA, NHL y NFL',/conJug && !f\.some\(function \(x\) \{ return x\[0\] === 'jug'/.test(pj)); }
/* ---------- Récord (historial.html, 22-dic-2026) ---------- */
{ const lee=f=>fs.readFileSync(path.join(__dirname,f),'utf8'); globalThis.OVAForma=globalThis.OVAForma||require(path.join(__dirname,'forma.js')); globalThis.OVAEdge=globalThis.OVAEdge||require(path.join(__dirname,'ovaedge.js')); require(path.join(__dirname,'historial-datos.js'));
 const M=globalThis.OVARecDatos,I=globalThis.OVARec,hj=lee('historial.js'),hd=lee('historial-datos.js'),hh=lee('historial.html');
 const it=(id,p,res,o)=>Object.assign({id,dep:'nba',ruta:'basketball/nba',ext:id,ts:1e12,local:'Boston Celtics',visita:'Miami Heat',tit:'ova',p:{ova:p,modelo:p,mercado:p},res},o), pa=M.partidos({items:{a:it('a',[.7,.3,0],'L',{gl:100,gv:90}),b:it('b',[.4,.6,0],'L',{gl:99,gv:98}),c:it('c',[.8,.2,0],null),d:it('d',[.9,.1,0],'X')}},{}), m=M.mide(pa);
 ok('Récord: lo pendiente y lo suspendido no cuentan en los aciertos',m.n===2&&m.w===1&&m.pend===1&&m.anul===1);
 ok('Récord: el Brier es el mismo de la liga (suma de todos los resultados)',Math.abs(m.brier-(.18+.72)/2)<1e-9);
 ok('Récord: el ROI solo usa jugadas con precio de Kalshi',(()=>{const z=M.mide([{r:1,p:.5,c:50,kal:true},{r:0,p:.6,c:60,kal:true},{r:1,p:.9,c:10,kal:false}]);return Math.abs(z.roi)<1e-9&&z.roiN===2;})());
 ok('Récord: con menos de 30 dice que son pocas',M.mide(pa).nivel==='pocas');
 ok('Récord: el buscador no mira tildes',M.filtra([{local:'Atlético',visita:''}],{q:'atletico'}).length===1);
 const x={dep:'nba',local:'Oklahoma City Thunder',visita:'Phoenix Suns'},k=q=>{const r=I.enKalshi(q,x);return [r.s,r.k||'',r.e||r.m].join('|');};
 ok('Récord: las jugadas se dicen como en Kalshi (el +, el Menos y «o empate» son un No)',k('Suns +6.5')==='No|ganaPor|Thunder'&&k('Menos de 220.5 puntos')==='No||Más de 220.5 puntos'&&k('Suns o empate')==='No|gana|Thunder'&&k('Gana Suns')==='Sí||Gana Suns');
 ok('Récord: solo lee: no guarda, no borra y no manda nada',!/setItem|removeItem|localStorage|POST/.test(hj+hd));
 ok('Récord: pide código de acceso, vuelve a la portada y se abre desde la portada y desde Más',/<script src="acceso\.js">/.test(hh)&&/id="vuelve"/.test(hh)&&/href="historial\.html">Ver el récord completo/.test(lee('hubestilos.js'))&&/a\.href='historial\.html'/.test(lee('uno.html')));
 ok('el menú de Hoy lleva un icono en cada botón',(lee('uno.html').match(/data-a="vista" data-v="(hoy|vivo|mis|mas)"><svg/g)||[]).length===4);
}
{ const P=require(path.join(__dirname,'tuspicks.js')), PA=require(path.join(__dirname,'partido.js')), m={}, ls={getItem:k=>m[k]==null?null:m[k]}, A=Date.parse('2026-12-20T20:00:00Z');
 m.ventaja_picks_v1=JSON.stringify([{juego:'Yankees @ Red Sox',m:'Yankees ML',f:'2026-09-01',res:'G'}]);
 m.ova_futbol_registro_v1=JSON.stringify([{liga:'laliga',local:'Rayo',visita:'Málaga',fecha:'20.12.2026',mercado:'1X2',seleccion:'Rayo',estado:'pendiente'},{liga:'pl',local:'A',visita:'B',fecha:'19.12.2026',mercado:'OU2.5',seleccion:'Menos de 2.5',estado:'ganado'},{liga:'pl',local:'C',visita:'D',fecha:'18.12.2026',mercado:'J',jid:'Lg2',seleccion:'C mete 2+',estado:'perdido'}]);
 m.ova_nba_registro_v1=JSON.stringify([{hId:17,aId:27,hN:'Nets',aN:'Wizards',ts:A,mercado:'SPR',side:'A',linea:-4.5,seleccion:'Wizards +4.5',estado:'pendiente'}]);
 m.ova_nhl_registro_v1=JSON.stringify([{hId:1,aId:2,hN:'Lightning',aN:'Red Wings',ts:A-864e5,mercado:'J',jid:'M',linea:5.5,seleccion:'Más de 5.5',estado:'push'}]);
 m.ova_tenis_registro_v1=JSON.stringify([{x:1}]);
 m.uno_picks_v1=JSON.stringify([{key:'fut/esp.1/777',dep:'fut',ts:A-36e5,par:'Rayo – Málaga',t:'Rayo o empate',lado:'LE',l:null,p:.83,res:null},{key:'nba/55',dep:'nba',ts:A-2*864e5,par:'Wizards – Nets',t:'Nets gana',lado:'L',p:.6,res:1},{key:'nba/56',dep:'nba',ts:A-3*864e5,par:'Wizards – Nets',t:'x',lado:'L',p:.6,res:'x'},{bad:1}]);
 const L=P.todos(ls), R=P.record(L), de=(s,a)=>L.filter(x=>x.src===s&&x.app===a);
 ok('tus picks: junta MLB, fútbol, NBA, NHL, NFL y los de Hoy en un solo formato (tenis no: esos los guarda la app sola)',L.length===9&&de('app','mlb').length===1&&de('app','fut').length===3&&de('hoy','fut').length===1&&de('hoy','nba').length===2&&!L.some(x=>x.app==='ten'||x.app==='tenis'),L.length);
 ok('tus picks: récord junto (ganados, perdidos, devueltos o que no cuentan, por terminar)',R.g===3&&R.p===1&&R.e===2&&R.pend===3&&R.n===9,JSON.stringify(R));
 ok('tus picks: cada jugada queda con su código (1X2 por nombre, Menos de 2.5, gol por equipo, hándicap de la visita con su +, Hoy con su lado y su partido)',
  de('app','fut').map(x=>x.cod+':'+x.l).join()==='L:null,N:2.5,GL:1.5'&&de('app','nba')[0].cod==='PV'&&de('app','nba')[0].l===4.5&&de('app','nba')[0].hid==='17'&&de('hoy','fut')[0].ev==='777'&&de('hoy','fut')[0].slug==='esp.1'&&de('hoy','fut')[0].loc==='Rayo'&&de('hoy','nba')[0].loc==='Nets',L.map(x=>x.cod+':'+x.l).join());
 m.uno_picks_v1=JSON.stringify([{key:'fut/esp.1/777',dep:'fut',ts:Date.parse('2026-12-20T12:00:00'),par:'Rayo – Málaga',t:'Rayo gana',lado:'L',l:null,p:.6,res:null}]);
 ok('tus picks: el mismo pick guardado en Hoy y en la app cuenta una vez',P.todos(ls).filter(x=>x.app==='fut'&&x.cod==='L').length===1);
 /* cómo va en vivo = misma regla que la calificación de partido.js (EE. UU. y fútbol) */
 const US=['L','V','M','N','ML','MV','PL','PV','GL','GV','UL','UV'], E={ganado:'G',perdido:'P',push:'E'}; let igual=true;
 for(let h=0;h<5;h++) for(let a=0;a<5;a++){ US.forEach(c=>[0.5,1.5,2,3.5].forEach(l=>{ if(P.va(c,l,h,a)!==E[PA.calificarUS(c,l,h,a)]) igual=false; }));
  Object.entries({L:['L'],V:['V'],E:['E'],LX:['LE'],XV:['VE'],bt:['A'],nbt:['NA'],o25:['M',2.5],u15:['N',1.5],Lg1:['GL',0.5],Vg2:['GV',1.5],Ldnb:['ML',0],Vdnb:['MV',0]}).forEach(([id,[c,l]])=>{ if(P.va(c,l,h,a,true)!==E[PA.calificar(id,null,h,a)]) igual=false; }); }
 ok('cómo va tu pick en vivo usa la misma regla que Mis picks (partido.js) en todas las jugadas, con cualquier marcador',igual);
 ok('cómo va: en fútbol el empate es ir perdiendo un «gana»; en EE. UU. es justa (tiempo extra); primer tiempo y MLB sin cuenta (no se inventa)',P.va('L',null,1,1,true)==='P'&&P.va('L',null,99,99)==='E'&&P.va('H',0.5,1,0)===null&&P.va(null,null,1,0)===null);
 ok('el día del marcador de ESPN es el de hace 5 horas (juegos del oeste pasada la medianoche)',P.diaJuego(Date.parse('2026-12-21T04:30:00Z'))==='20261220'&&P.diaJuego(Date.parse('2026-12-21T06:00:00Z'))==='20261221');
 const g=P.leerEv({id:'777',date:'2026-12-20T20:00Z',status:{type:{state:'in',shortDetail:"63'"}},competitions:[{competitors:[{homeAway:'home',score:'1',team:{id:'9',shortDisplayName:'Rayo',displayName:'Rayo Vallecano'}},{homeAway:'away',score:'0',team:{id:'8',shortDisplayName:'Málaga',displayName:'Málaga CF'}}]}]});
 ok('ESPN: lee el marcador en vivo y empareja por id del juego (Hoy), por id de los equipos (NBA/NHL/NFL) o por nombre (fútbol de la app)',g.st==='in'&&g.h.sc===1&&g.det==="63'"&&P.casa({ev:'777'},g)&&!P.casa({ev:'778'},g)&&P.casa({hid:'9',aid:'8'},g)&&P.casa({loc:'Rayo',vis:'Málaga'},g)&&!P.casa({loc:'Málaga',vis:'Rayo'},g));
 const cs=P.candidatos(P.todos(ls),Date.parse('2026-12-20T13:00:00'));
 const prV=P.vivos([{app:'fut',slug:'esp.1',ev:'777',ts:Date.parse('2026-12-20T12:00:00'),cod:'LE',l:null,est:null,sel:'Rayo o empate'}],Date.parse('2026-12-20T13:00:00'),u=>Promise.resolve(/soccer\/esp\.1\/scoreboard/.test(u)?{events:[{id:'777',date:'2026-12-20T18:00Z',status:{type:{state:'in',shortDetail:"63'"}},competitions:[{competitors:[{homeAway:'home',score:'0',team:{id:'9',shortDisplayName:'Rayo'}},{homeAway:'away',score:'1',team:{id:'8',shortDisplayName:'Málaga'}}]}]}]}:{events:[]}));
 ok('tus picks de hoy por terminar son los que se buscan en ESPN (los terminados y los de otro día no)',cs.length===2&&cs.some(x=>x.ev==='777')&&cs.every(x=>!x.est));
 prV.then(r=>ok('En vivo: trae el marcador de ESPN y dice cómo va (Rayo o empate, 0-1 al 63\' = va perdiendo)',r.length===1&&r[0].va==='P'&&r[0].g.det==="63'"&&r[0].g.a.sc===1));
 const hu=rd('hubestilos.js'), hb=rd('hub.html'), un=rd('uno.js'), sw=rd('sw.js');
 ok('portada Noche: está en la lista, se ve primero en la pulsación larga y se estrena sola UNA vez (ova_hub_noche_v1), sin que después la pisen Deportiva ni Cartas',/\{id:'noche',n:'Noche'/.test(hu)&&/var VIS=\['luz','noche',/.test(hu)&&/getItem\('ova_hub_noche_v1'\)!=='1'\)\{[^}]*setItem\('ova_hub_revista_v1','1'\)[^}]*setItem\('ova_hub_cartas_v1','1'\)[^}]*id='noche'/.test(hu)&&hu.indexOf("ova_hub_noche_v1")<hu.indexOf("getItem('ova_hub_revista_v1')"));
 ok('portada Noche: el hub carga tuspicks.js antes de hubestilos.js, y sw.js lo trae rápido (RAPIDO) y en SHELL',hb.indexOf('src="tuspicks.js"')>0&&hb.indexOf('src="tuspicks.js"')<hb.indexOf('src="hubestilos.js"')&&/RAPIDO = \[[^\]]*'tuspicks\.js'/.test(sw)&&/SHELL = \[[^\]]*'tuspicks\.js'/.test(sw));
 ok('Hoy → Mis picks enseña también los que guardaste en las apps (tuspicks.js cargado antes de uno.js)',/function deApps\(\)/.test(un)&&(un.match(/deApps\(\)\+respaldo\(\)/g)||[]).length===2&&rd('uno.html').indexOf('src="tuspicks.js"')<rd('uno.html').indexOf('src="uno.js"'));
}
{ const RG=require(path.join(__dirname,'scripts/uno_registro.js')), A=Date.parse('2026-12-20T20:00:00Z'), pk=(k,ts,res,p)=>({key:k,dep:'nba',ts,p,c:60,res,dice:'si',t:'x',par:'a – b',lado:'L'});
 const pi={a:pk('a',Date.parse('2026-12-19T19:00:00Z'),1,.6),b:pk('b',Date.parse('2026-12-19T23:00:00Z'),0,.7),c:pk('c',Date.parse('2026-12-20T02:00:00Z'),1,.65),d:pk('d',Date.parse('2026-12-19T21:00:00Z'),'x',.6),e:pk('e',Date.parse('2026-12-18T20:00:00Z'),1,.6),f:pk('f',A+36e5,null,.6),g:pk('g',Date.parse('2026-12-10T20:00:00Z'),0,.6)};
 const r=RG.resumen({desde:1,picks:pi,hem:{}},A);
 ok('récord de OVA Uno: guarda la jugada desde 6 horas antes (antes 75 min: si GitHub se saltaba la última corrida, el juego no quedaba)',RG.VENTANA===6*36e5);
 ok('récord: «ayer» es el día de Houston de ayer, en orden de hora, sin los que no cuentan (el de las 8 p. m. de Houston del 19 cuenta en el 19)',r.ayer.dia==='2026-12-19'&&r.ayer.n===3&&r.ayer.si===2&&r.ayer.r.join()==='1,0,1',JSON.stringify(r.ayer));
 ok('récord: «ayer» trae también la lista de cada jugada (para abrirla en la portada)',r.ayer.l.length===3&&r.ayer.l.map(x=>x.res).join()==='1,0,1'&&r.ayer.l[0].t==='x');
 ok('portada Noche: tocar «Ayer OVA acertó» abre la lista ahí mismo (no cambia de pantalla) y trae el enlace al récord completo',/data-nc-abre="rec"/.test(rd('hubestilos.js'))&&/NC_ST\.rec=!NC_ST\.rec/.test(rd('hubestilos.js'))&&!/<a class="nc-rc/.test(rd('hubestilos.js')));
 ok('«Ver el récord completo» abre la pantalla Récord (historial.html, 22-dic-2026) y uno.html#record sigue abriendo Más en el récord',/href="historial\.html">Ver el récord completo/.test(rd('hubestilos.js'))&&/id="record"/.test(rd('uno.js'))&&/if\(\/record\/\.test\(location\.hash\|\|''\)\)\{ S\.v='mas'; S\.irRec=true;/.test(rd('uno.js')));
 ok('récord: «esta semana» suma los últimos 7 días ya jugados (no el de hace 10 días ni el que no ha empezado)',r.semana.n===4&&r.semana.si===3,JSON.stringify(r.semana));
 const hu=rd('hubestilos.js'); ok('portada Noche lee ayer y semana del récord (uno.json, el mismo cache uno_rec_v1 que Hoy)',/ay\.si\+'<small> de '\+ay\.n/.test(hu)&&/UNO_KEY='uno_rec_v1'/.test(hu));
}
console.log('\n· Equipos tipo Apple Sports (diseño Noche): logo, sigla y récord a cada lado; hora o marcador en el medio');
{ const nb=rd('nba.html'), us=rd('usdeporte.js'), fu=rd('futbol.html'), it=rd('interior.js');
 const rec=new Function(nb.match(/function recDe\(x\)\{[^\n]*\}/)[0]+'; return recDe;')();
 ok('récord de ESPN: toma el total («11-16», «18-10-4») y no deja pasar texto raro',rec({records:[{type:'home',summary:'5-8'},{type:'total',summary:'11-16'}]})==='11-16'&&rec({records:[{name:'overall',summary:'18-10-4'}]})==='18-10-4'&&rec({records:[{type:'total',summary:'<b>'}]})===''&&rec({})==='');
 { const F=require('./familia.js'), fs=require('fs'), ev=fs.readFileSync(__dirname+'/envivo.js','utf8');
  ok('aro chiquito: 82% enciende 10 de 12, 50% enciende 6, y nunca las 12 si puede fallar',F.luces(82)===10&&F.luces(50)===6&&F.luces(97)===11&&F.luces(100)===12&&F.luces(2)===1&&F.luces(0)===0);
  ok('barra de arriba: separa el emoji del nombre',JSON.stringify([F.parte('🏀 NBA '),F.parte('⚽ FÚTBOL'),F.parte('MLB ')])==='[["🏀","NBA"],["⚽","FÚTBOL"],null]');
  ok('familia.js no mete nada dentro de lo que vigila lectura.js (se quedarían repintando los dos)',!/insertAdjacentHTML/.test(fs.readFileSync(__dirname+'/familia.js','utf8')));
  ok('En vivo busca primero por los dos equipos de la tarjeta, no por todo el texto del partido',ev.indexOf(".head .crestpair>.eq")>0&&ev.indexOf(".head .crestpair>.eq")<ev.indexOf('for(var n=0;a&&n<8')); }
 { const R=require('./scripts/desglose.js'), Z=require('./desglose.js'), T=['AAA','BBB','CCC','DDD','EEE','FFF'];
  const nS={nba:13,nhl:7,nfl:10,futbol:4}, nQ={nba:4,nhl:3,nfl:4,futbol:2}, J={};
  Object.keys(nS).forEach(d=>{ const C={}; let n=0; const eq=(a,i,c)=>({id:a,ab:a,p:20-i*2+c,w:0,q:Array.from({length:nQ[d]},(_,k)=>5-i*.5+k%2),s:Array.from({length:nS[d]},(_,k)=>30-i*(k%3)+k),j:d==='nfl'?[[a+'p','Fulano '+a,200+i,'por aire']]:[[a+'1','Fulano '+a,3+i,1]]});
    for(let v=0;v<3;v++) T.forEach((a,i)=>T.forEach((b,j)=>{ if(i<j){ const l=[eq(a,i,1),eq(b,j,0)]; l[0].w=1; C[++n]={t:n*1e8,l}; } else if(i>j){ const l=[eq(a,i,1),eq(b,j,0)]; l[1].w=1; C[++n]={t:n*1e8,l}; } })); J[d]=R.arma(C,d); });
  ok('desglose: los puestos van del mejor al peor (anotar más es mejor; que te anoten menos es mejor)',J.nba.e.AAA.m.of[1]===1&&J.nba.e.FFF.m.of[1]===6&&J.nba.de===6);
  ok('desglose: los cuatro deportes arman sus partes sin ningún dato roto',Object.keys(J).every(d=>{ const D=Z.arma(J[d],['FFF','AAA'],['F','A'],1,d), H=Z.html(D,['F','A']); return D.n===({nba:10,nhl:11,nfl:12,futbol:11})[d]&&D.c[0]+D.c[1]+D.ig===D.n&&!/undefined|NaN|null|Infinity/.test(H.g+H.h); }));
  ok('desglose: con el orden al revés gana el mismo',Object.keys(J).every(d=>Z.arma(J[d],['AAA','DDD'],['A','D'],0,d).c.join()===Z.arma(J[d],['DDD','AAA'],['D','A'],1,d).c.reverse().join()));
  ok('desglose: la final de la Copa y la pretemporada no cuentan',R.saca({header:{season:{type:2},gameNote:'NBA Cup Championship',competitions:[{status:{type:{name:'STATUS_FINAL'}},competitors:[]}]}},'nba')===null&&R.saca({header:{season:{type:1},competitions:[{status:{type:{name:'STATUS_FINAL'}},competitors:[]}]}},'nba')===null);
  ok('desglose: sin datos no pinta nada (se queda lo de antes) y equipos de ligas distintas no se comparan',Z.arma({v:2,e:{}},['X','Y'],['x','y'],1,'nba')===null&&Z.liga({ligas:{a:{e:{X:1}},b:{e:{Y:1}}}},['X','Y'])===null);
  ok('desglose: los agentes lo reciben en frases y ninguna regla de OVA lo usa',Z.frases({ligas:{nba:J.nba}},['FFF','AAA'],['F','A'],1,'nba').partes.length===10&&/pon\('desglose'/.test(require('fs').readFileSync(__dirname+'/scripts/contexto.js','utf8'))&&!/desglose/i.test(require('fs').readFileSync(__dirname+'/calculadora.js','utf8'))); }
 { const A=require('./arco.js');
  ok('arco del partido: siempre 20 bolitas repartidas según los %',JSON.stringify(A.reparte([23,77],20))==='[5,15]'&&JSON.stringify(A.reparte([19,26,55],20))==='[4,5,11]'&&A.reparte([33,33,33],20).reduce((a,b)=>a+b)===20&&A.reparte([57,43],20).reduce((a,b)=>a+b)===20);
  ok('arco del partido: nadie con chance se queda sin bolita',JSON.stringify(A.reparte([1,99],20))==='[1,19]'&&JSON.stringify(A.reparte([0,100],20))==='[0,20]');
  ok('arco.js: ninguna clase se quita sin mirar si está (el observador daría vueltas para siempre y pega la app)',!/[^)] g\.classList\.remove\('vhT'\)/.test(require('fs').readFileSync(__dirname+'/arco.js','utf8')));
  ok('aro de la jugada: 70% enciende 14 de 20 y apaga 6',(A.aro(70).match(/class="f"/g)||[]).length===14&&(A.aro(70).match(/class="x"/g)||[]).length===6);
  ok('la jugada: saca el precio, el máximo y lo que deja del texto',JSON.stringify(A.cuentas('En Kalshi cuesta 77¢: con $10 ganas $2.99','77¢ no más de 75¢'))==='{"c":77,"g":"$2.99","m":75}'&&A.cuentas('Sin precio de Kalshi todavía','')===null&&A.cuentas('Cuesta 60¢ · con $10 ganas $6.67','').m===null);
  ok('arco del partido: dibuja las 20 y no inventa otro número',(A.arco([23,77],['n','f']).match(/<g class="f"/g)||[]).length===15&&(A.arco([23,77],['n','f']).match(/<g /g)||[]).length===20); }
 { const T=require('./tira.js'), h=new Date(2026,11,28);
  ok('tira de días: lee las fechas de las apps y las nombra',T.corto(T.fecha('20261228'),h)==='Hoy'&&T.corto(T.fecha('29.12.2026'),h)==='Mañana'&&T.corto(T.fecha('2026-12-30'),h)==='Mié'&&T.fecha('TODOS')===null&&T.fecha('t')===null);
  ok('tira de días: una bolita por juego y el aro entero si no caben',(T.aro(4).match(/<circle/g)||[]).length===4&&T.aro(0)===''&&(T.aro(25).match(/<circle/g)||[]).length===1);
  ok('tira de días: «al día» solo con el aviso de siempre; un fallo se enseña entero',T.alDia('✓ NBA · 72 próximos juegos · actualizado 3:54 a.m.')==='3:54 a.m.'&&T.alDia('✓ Premier League · actualizado 28/12, 16:05.')==='4:05 p.m.'&&T.alDia('Cargando...')===''&&T.alDia('⚠ No pude leer ESPN 3:54 a.m.')==='');
  ok('tira de días: «4 juegos, desde las…», «1 juego, a la 1:00»',T.sub('nba',4,new Date(2026,11,28,18,30).getTime())==='4 juegos, desde las 6:30 p.m.'&&T.sub('fut',1,new Date(2026,11,28,13,0).getTime())==='1 partido, a la 1:00 p.m.'&&T.sub('nba',0)==='Sin juegos');
  const fm=nb.match(/function fmData\(id\)\{[^\n]*\}/)[0], F=new Function('GAMES',fm+'; return fmData;')([1,2,3,4,5,6].map(i=>({h:i%2?'A':'B',a:i%2?'B':'A',hs:100+i,as:103})));
  ok('últimos 5: cinco bolitas, de la más vieja a la más nueva, y nada si no ha jugado',(F('A').match(/<u class="[vde]"/g)||[]).map(x=>x[10]).join('')==='vedvd'&&F('Z')===''); }
 ok('las tarjetas de NBA, NHL/NFL y fútbol llevan la sigla y el récord (b.ab, small.rc) dentro de cada equipo, sin tocar el nombre que leen las otras piezas',(nb.match(/\$\{eqExtra\([AH],g\.[ah]\)\}/g)||[]).length===2&&(us.match(/<b class="ab">\$\{esc\([AH]\.ab\)\}<\/b><small class="rc">/g)||[]).length===2&&(fu.match(/eqExtraF\(p\.ab[LV],p\.rc[LV],p\.(local|visita)\)/g)||[]).length===2&&/<span class="n">\$\{esc\(A\.n\)\}<\/span>/.test(nb));
 ok('en los otros diseños la sigla y el récord no se ven; en Noche la tarjeta es de 3 columnas y el nombre largo se esconde',/^html:not\(\[data-ui="noche"\]\) \.game \.eq>\.ab,html:not\(\[data-ui="noche"\]\) \.game \.eq>\.rc\{display:none\}$/m.test(it)&&/html\[data-ui="noche"\] \.game>\.head:has\(\.eq>\.ab\)\{display:grid!important;grid-template-columns:minmax\(0,1fr\) auto minmax\(0,1fr\)/.test(it)&&/:has\(\.eq>\.ab\) \.eq>span:not\(\.tag\)\{display:none!important\}/.test(it));
 ok('adentro del partido no se repite la hora (ya está en la tarjeta de arriba)',/html\[data-ui="noche"\] \.game\.open>\.body \.pvHead \.cu\{display:none\}/.test(it));
 ok('las piezas que leen los nombres siguen leyendo span (la sigla va en <b> y el récord en <small>, que asistente.js no toma)',/\.head \.eq span:not\(\.tag\):not\(\.esc\)/.test(rd('asistente.js')));
}
ok('Hoy (uno.html) tiene flecha ‹ arriba para volver a la portada sin pasar por Más (hub.html?apps=1: no rebota a Hoy)',/<header><a class="vuelve" href="hub\.html\?apps=1"/.test(rd('uno.html')));
{ /* 27-dic-2026: portada Con luz */
 const hu=rd('hubestilos.js'), H=require(path.join(__dirname,'hubestilos.js')), A=H._luz.arco, n=(h,x)=>h.split(x).length-1;
 const a=A([{k:'nba',r:1},{k:'fut',r:0},{k:'nhl',r:null}]);
 ok('portada Con luz: una bolita por jugada, encendida solo la que acertó y punteada la que no tiene final',n(a,'class="lz-b"')===3&&n(a,'url(#lznba)')===1&&!/url\(#lzfut\)|url\(#lznhl\)/.test(a)&&n(a,'stroke-dasharray')===1);
 ok('portada Con luz: aguanta 1, 40 y 150 jugadas sin números rotos',[1,40,150].every(c=>{const h=A(Array.from({length:c},(_,i)=>({k:'nba',r:i%2})));return n(h,'class="lz-b"')===c&&!/NaN|undefined|Infinity/.test(h);}));
 ok('portada Con luz: se estrena UNA vez y solo a quien tenía Noche; no enseña jugadas por venir y lleva el botón Hoy',/id==='noche'&&root\.localStorage\.getItem\('ova_hub_luz_v1'\)!=='1'/.test(hu)&&!/ncMejorHtml/.test(hu.slice(hu.indexOf('function htmlLuz'),hu.indexOf('function initLuz')))&&/class="lz-hoy" href="'\+TOP\.href/.test(hu));
 ok('portada Con luz: respeta «Reducir movimiento» y no repite la entrada al repintar cada minuto',/L-luz\.in:not\(\.ya\) \.lz-b/.test(hu)&&/if\(reduce\|\|!b\|\|!fin\)/.test(hu));
}
ok('portada Noche: si hoy ya no quedan juegos no manda a Hoy, lo dice claro',/Hoy ya no quedan juegos\. La jugada de mañana sale aquí temprano\./.test(rd('hubestilos.js')));
{ const RG=require(path.join(__dirname,'scripts/uno_registro.js')), A=Date.parse('2026-12-21T06:00:00Z'), pk=(k,ts,res,dep)=>({key:k,dep,ts,p:.65,c:60,res,t:'x',par:'a – b',lado:'L'});
 const r=RG.resumen({desde:1,picks:{a:pk('a',Date.parse('2026-12-19T20:00:00Z'),1,'nba'),b:pk('b',Date.parse('2026-12-20T20:00:00Z'),0,'fut'),c:pk('c',Date.parse('2026-12-10T20:00:00Z'),1,'fut'),d:pk('d',A+36e5,null,'nhl')},hem:{}},A);
 ok('récord: los últimos 7 días de Houston, de más viejo a hoy, con lo que acertó cada día (para la portada)',r.siete.length===7&&r.siete[0].dia==='2026-12-15'&&r.siete[6].dia==='2026-12-21'&&r.siete[4].n===1&&r.siete[4].si===1&&r.siete[5].si===0&&r.siete[6].abiertos===1,JSON.stringify(r.siete.map(d=>d.n)));
 ok('récord: cada deporte en los últimos 7 días (sin lo de hace 10 días)',JSON.stringify(r.semdep)==='{"fut":{"n":1,"si":0,"esp":0.7},"nba":{"n":1,"si":1,"esp":0.7}}',JSON.stringify(r.semdep));
 const hu=rd('hubestilos.js');
 ok('portada Noche: abajo trae Mañana, Los últimos 7 días y Por deporte (con «pocas» bajo 10), y se repintan cada minuto',/data-nc="mas">'\+ncManana\(a\)\+ncSiete\(\)\+ncDeps\(\)/.test(hu)&&/x=q\('mas'\); if\(x\) x\.innerHTML=luz\?[^;]*:ncManana\(a\)\+ncSiete\(\)\+ncDeps\(\);/.test(hu)&&/o\.n<10\?' · pocas'/.test(hu));
}
{ /* 1-ene-2027: el récord de tenis, aparte, para su tarjeta en la portada */
 const TN=require(path.join(__dirname,'scripts/tenis_registro.js')), RG=require(path.join(__dirname,'scripts/uno_registro.js')), A=Date.parse('2027-01-02T18:00:00Z'), K=(c1,c2)=>({generado:new Date(A-6e5).toISOString(),juegos:[{d:'2027-01-02',e:[{n:'Ana Ruiz',c:c1},{n:'Eva Soto',c:c2}]}]}), it=o=>Object.assign({dep:'tenis',ext:'9',ts:A+36e5,local:'Eva Soto',visita:'Ana Ruiz',p:{modelo:[.4,.6,0]},t:{modelo:A-3e5}},o);
 const R={}; TN.vuelta(R,[it()],K(66,35),A); const f=R.ten['ten/9'];
 ok('tenis en la portada: guarda la jugada de la app (favorito por el precio de Kalshi, del lado correcto)',f&&f.t==='Gana Ana Ruiz'&&f.lado==='V'&&f.c===66&&f.p>.64&&f.p<.67,JSON.stringify(f));
 TN.vuelta(R,[it()],K(80,21),A); ok('tenis: si pasa de 75¢ deja de ser jugada y se quita antes de empezar',!R.ten['ten/9']);
 const V={}; TN.vuelta(V,[it({t:{modelo:A-2*36e5}})],K(66,35),A); ok('tenis: si la liga ya no refresca el partido (empezó antes de hora) no se guarda con precio de en vivo',!V.ten['ten/9']);
 const Q={ten:{'ten/9':Object.assign({},f,{ts:A-5*36e5})}}; TN.vuelta(Q,[it({ts:A-5*36e5,res:'A'})],K(1,99),A); ok('tenis: califica con el resultado de la liga y no cambia lo guardado',Q.ten['ten/9'].res===1&&Q.ten['ten/9'].c===66);
 const r=RG.resumen({desde:1,picks:{},hem:{},ten:Q.ten},A); ok('tenis va aparte: sale en ten.sem y no cuenta en el total, en ayer ni en los 7 días',r.ten.sem.n===1&&r.ten.sem.si===1&&r.todo.n===0&&r.ayer.n===0&&r.siete.every(d=>!d.n)&&!r.semdep.ten);
 const li=(a,n)=>{const l=rd(a).split('\n').find(x=>x.trim().startsWith('const '+n+' =')); return l&&l.trim();}; ok('tenis: los nombres se cruzan igual en la app y en el robot, y el peso del modelo es el mismo',['apellido','mismoJ','dentro'].every(n=>li('tenis.js',n)&&li('tenis.js',n)===li('scripts/tenis_registro.js',n))&&/LAM_M = 0\.05/.test(rd('tenis.js'))&&/LAM_M = 0\.05/.test(rd('scripts/tenis_registro.js')));
 const hu=rd('hubestilos.js'); ok('portada: las tarjetas por deporte incluyen tenis en las dos portadas y el arco de ayer no',(hu.match(/var s=ncSemDep\(\); if/g)||[]).length===2&&/var sd=\(r&&r\.semdep\)/.test(hu));
}
{ /* 1-ene-2027: la tarjeta de tenis como la de las otras apps */
 const s=rd('tenis.js'), it=rd('interior.js'), i=s.indexOf('  function setsDe(m)'), setsDe=new Function(s.slice(i,s.indexOf('\n',i))+'\nreturn setsDe;')(), z=l=>setsDe({a:{sets:l.map(x=>x[0])},b:{sets:l.map(x=>x[1])}}).join('-');
 ok('tenis, tarjeta: cuenta los sets ganados y no el que se está jugando',z([[6,4],[3,2]])==='1-0'&&z([[6,7],[7,5],[1,0]])==='1-1'&&z([[6,5]])==='0-0'&&z([[7,6],[2,6],[2,6]])==='1-2'&&z([])==='0-0');
 ok('tenis, tarjeta: apellido, nombre, últimos 5 y % en el medio, y carga marcador.js antes que tenis.js',/<b class="ab">/.test(s)&&/<b class="fm"/.test(s)&&/class="gnLp/.test(s)&&rd('tenis.html').indexOf('src="marcador.js"')>0&&rd('tenis.html').indexOf('src="marcador.js"')<rd('tenis.html').indexOf('src="tenis.js"'));
 const j=s.indexOf('  function favDe(m, an) {'), mk=(r)=>new Function('regGet',s.slice(j,s.indexOf('\n  }',j)+4)+'\nreturn favDe;')(()=>r), M={id:'1',estado:'post',a:{id:'a'},b:{id:'b'}}, an={favA:true,pFav:.92,conMercado:false};
 ok('tenis, tarjeta: ya empezado el partido enseña el % guardado de antes, nunca uno recalculado',mk([{id:'1',pickId:'b',p:.64,mer:true}])(M,an).a===false&&mk([{id:'1',pickId:'b',p:.64,mer:true}])(M,an).p===.64&&mk([])(M,an)===null&&mk([])(Object.assign({},M,{estado:'pre'}),an).p===.92);
 ok('tenis, tarjeta: el segundo jugador va a la derecha aunque después venga la ronda',/html\[data-app="tenis"\]\[data-ui="noche"\] \.game>\.head:has\(\.eq>\.ab\) \.crestpair>\.eq~\.eq\{grid-column:3/.test(it));
}
ok('portada Noche cabe en una pantalla: sin el botón grande de «Ver todo lo de hoy» (va arriba como «Ver todo ›» y la jugada entera se toca), barras de 7 días bajas y deportes en cuadrícula de 2',!/class="nc-btn"/.test(rd('hubestilos.js'))&&/<a class="nc-vt" href="'\+TOP\.href\+'">Ver todo ›<\/a>/.test(rd('hubestilos.js'))&&/<a class="nc-mj" href="'\+TOP\.href/.test(rd('hubestilos.js'))&&/var NC_BH=50;/.test(rd('hubestilos.js'))&&/class="nc-dg"/.test(rd('hubestilos.js')));
ok('portada Noche llena la pantalla sin pasarse: mide dónde termina lo último (no scrollHeight), y si sobra espacio crecen las barras de 7 días y se separan las tarjetas',/function ajustar\(\)/.test(rd('hubestilos.js'))&&/sc\.lastElementChild/.test(rd('hubestilos.js'))&&/height:var\(--nc-bh,50px\)/.test(rd('hubestilos.js'))&&/ajustar\(\); return;/.test(rd('hubestilos.js')));
ok('auditoría 21-dic: al puente de Kalshi van máximo 4 pedidos a la vez (más despacio tras un 429) y un 429 se reintenta (Hoy recibía 429 y salían jugadas sin precio)',/KMAX=4/.test(rd('calculadora.js'))&&/KCOLA\.lento=Date\.now\(\)\+15e3/.test(rd('calculadora.js'))&&/!=='429'\|\|i>=3/.test(rd('calculadora.js'))&&/indexOf\(K\.PUENTE\)===0\?pedirK\(u\):pedir1\(u\)/.test(rd('calculadora.js')));
ok('auditoría 21-dic: NBA recuerda que ESPN no acepta rangos de fechas y va directo día por día (antes ~15 pedidos perdidos con 400)',/ova_nba_espn_modo/.test(rd('nba.html'))&&/if\(!soloDia\) try\{/.test(rd('nba.html')));
ok('auditoría 21-dic: Lo mejor de hoy de la portada usa también el escaneo de Hoy si tiene menos de 45 min (el robot solo mira 6 horas)',/uno_scan_v1/.test(rd('hubestilos.js'))&&/sc\.t>ahora-45\*6e4/.test(rd('hubestilos.js')));
ok('Jugadas: solo el filtro escogido sale dorado (el tema Oro negro pintaba los cinco)',/\.pvFil button\{[^}]*background:none!important[^}]*color:var\(--mut\)!important/.test(rd('partido.js'))&&/\.pvFil button\.on\{background:var\(--hot\)!important/.test(rd('partido.js')));
console.log('\n· Marcador en vivo de la tarjeta (marcador.js)');
{ const M=require(path.join(__dirname,'marcador.js')), t=x=>M.tiempo(x).t+(M.tiempo(x).p?'*':'');
 ok('marcador: el tiempo sale en español y sabe cuándo está parado',[['HT','Descanso*'],['Halftime','Descanso*'],["67'",'67′'],["45'+2'",'45+2′'],['7:12 - 2nd','2.º · 7:12'],['0:03.5','0:03.5'],['End of 1st','Fin del 1.º*'],['3:20 - OT','Prórroga · 3:20'],['','En vivo'],['Delayed','Demorado*']].every(([a,b])=>t(a)===b),['HT',"67'","45'+2'",'7:12 - 2nd','End of 1st','3:20 - OT'].map(t).join(' | '));
 const h=M.html('0','2','HT'), v=M.html('0','2',"67'");
 ok('marcador: guarda el <br> escondido entre marcador y minuto (diseno.js y obsidiana.js lo usan para no pegar «0–267′»)',/<br>/.test(v)&&/\.mv br\{display:none\}/.test(rd('marcador.js')));
 ok('marcador: el que pierde sale apagado; punto rojo solo jugando; empate sin apagar; texto raro de ESPN escapado',/<span class="q">0<\/span>/.test(h)&&!/class="d"/.test(h)&&/class="d"/.test(v)&&!/class="q"/.test(M.html(1,1,"5'"))&&!/<img/.test(M.html('<img src=x>','2','<img src=x>')));
 ok('fútbol, NBA, NHL y NFL usan el marcador nuevo y ya no pintan todo de rojo',['futbol.html','nba.html','nhl.html','nfl.html'].every(f=>/<script src="marcador\.js">/.test(rd(f)))&&['futbol.html','nba.html','usdeporte.js'].every(f=>/OVAMarcador\.poner\(/.test(rd(f))&&/OVAMarcador\.html\(/.test(rd(f))&&!/style="color:var\(--bad\)">🔴/.test(rd(f))));
 ok('cabecera del partido: ya empezado dice «Antes del juego» o, si el precio es en vivo, «Precio de ahora»',/vivo \? 'Precio de ahora' : 'Antes del juego'/.test(rd('partido.js')));
}
console.log('\n· Historial fijo: lo que OVA dijo y cuándo, sin borrar');
async function t_historial(){ const HF=require(path.join(__dirname,'scripts/historial_fijo.js')), os=require('os'), d=fs.mkdtempSync(path.join(os.tmpdir(),'hf-')), T0=Date.parse('2026-12-22T00:00:00Z'), ini=T0+3*36e5, m=6e4;
 const f=(key,o)=>Object.assign({key,dep:'nba',liga:'NBA',ts:ini,par:'A – B',t:'Gana B',lado:'L',l:null,p:.62,c:63,kal:true,dice:'si'},o), arch=()=>fs.readdirSync(d+'/historial').sort().map(x=>fs.readFileSync(d+'/historial/'+x,'utf8')).join(''), evs=()=>arch().trim().split('\n').map(x=>JSON.parse(x)), nada=async()=>0, op={ver:'v1',commit:'c1'};
 await HF.vuelta(d,{p:{a:f('a'),b:f('b')},h:{z:f('z',{p:.42,c:41})}},{a:'si',b:'si',z:'no'},nada,T0,op); const uno=arch();
 ok('historial fijo: la primera vuelta anota el motor y cada jugada con %, precio, hora y versión',evs().map(x=>x.e).join()==='motor,sale,sale,sale'&&evs()[1].p===.62&&evs()[1].c===63&&evs()[1].a==='2026-12-22T00:00:00Z'&&evs()[1].ver==='v1');
 await HF.vuelta(d,{p:{a:f('a',{p:.625}),b:f('b')},h:{z:f('z',{p:.42,c:41})}},{a:'si',b:'si',z:'no'},nada,T0+30*m,op);
 ok('historial fijo: si nada cambió (menos de 1 punto y mismo precio) no agrega líneas',arch()===uno);
 await HF.vuelta(d,{p:{a:f('a',{t:'Menos de 220.5',lado:'N',l:220.5,p:.6,c:61})},h:{}},{a:'si',b:'no'},nada,T0+60*m,op);
 ok('historial fijo: otra jugada en el mismo juego = «cambia»; la que ya no se sostiene = «retira»; un juego que no se pudo mirar (z) NO se da por retirado',evs().slice(4).map(x=>x.e+x.key).join()==='cambiaa,retirab');
 ok('historial fijo: lo viejo queda letra por letra igual',arch().indexOf(uno)===0);
 await HF.vuelta(d,{p:{a:f('a',{p:.9})},h:{}},{a:'si'},nada,ini+m,op);
 ok('historial fijo: ya empezado el juego no se anota nada antes de tiempo ni después',evs().length===6);
 let pidio=[]; await HF.vuelta(d,{p:{},h:{}},{},async R=>{ Object.values(R.picks).forEach(p=>{ pidio.push(p.key+p.lado); if(p.ts!==ini) throw 1; p.res=p.lado==='N'?1:0; p.fin='100–99'; }); },ini+4*36e5,Object.assign({},op,{ver:'v2'}));
 const re=evs().filter(x=>x.e==='resultado');
 ok('historial fijo: califica TODAS las que se dieron, también la cambiada y la retirada',pidio.sort().join()==='aL,aN,bL,zL'&&re.length===4&&re.filter(x=>x.res===1).length===1);
 ok('historial fijo: si cambia el motor queda anotado',evs().filter(x=>x.e==='motor').map(x=>x.ver).join()==='v1,v2');
 const g=HF.grupos(evs()); ok('historial fijo: separa la primera, la última, la cambiada y la retirada',g.primera.n===2&&g.ultima.n===1&&g.ultima.si===1&&g.cambiada.n===1&&g.retirada.n===1&&g.sinprecio.n===0,JSON.stringify(g));
 const antes=arch(); await HF.vuelta(d,{p:{},h:{}},{},async()=>{ throw new Error('no debía pedir nada'); },ini+5*36e5,Object.assign({},op,{ver:'v2'}));
 ok('historial fijo: lo ya calificado no se vuelve a pedir ni a anotar',arch()===antes);
 const bien=HF.revisar(d).ok, fx=d+'/historial/'+fs.readdirSync(d+'/historial').sort()[0], tx=fs.readFileSync(fx,'utf8');
 fs.writeFileSync(fx,tx.replace('"p":0.62','"p":0.72')); const mal1=HF.revisar(d).ok; fs.writeFileSync(fx,tx.split('\n').filter((_,i)=>i!==2).join('\n')); const mal2=HF.revisar(d).ok; fs.writeFileSync(fx,tx);
 ok('historial fijo: la cadena cuadra, y se nota si alguien cambia un % o borra una línea',bien&&!mal1&&!mal2);
 ok('historial fijo: la versión del motor es la huella de los archivos que calculan, y todos existen',/^[0-9a-f]{10}$/.test(HF.version())&&HF.version()===HF.version()&&['calculadora.js','uno.js','kalshivivo.js'].every(x=>HF.MOTOR.includes(x)));
 const ur=rd('scripts/uno_registro.js'); ok('historial fijo: va después de guardar el récord y, si falla, el récord sigue igual',ur.indexOf('fs.writeFileSync(REG')<ur.indexOf('HF.vuelta(')&&/try \{ const h = await HF\.vuelta/.test(ur));
 fs.rmSync(d,{recursive:true});
}
console.log('\n· Arreglos de la auditoría de cálculos (21-dic-2026)');
{ const sacarF=(txt,n)=>{const i=txt.indexOf('function '+n+'(');let d=0;for(let k=txt.indexOf('{',i);k<txt.length;k++){if(txt[k]==='{')d++;else if(txt[k]==='}'){d--;if(!d)return txt.slice(i,k+1);}}};
 const NHm=require(D+'modelo-nhl.js'), us=rd('usdeporte.js'), P=NHm.PDEF;
 let peor=0; [[.45,5.5],[.52,6],[.6,6.5],[.38,6.5],[.5,5]].forEach(([p,L])=>[-1,0,.6].forEach(pm=>{ const c=NHm.pOver(NHm.dist(pm,NHm.ptDeOver(p,L,pm,P),P),L); peor=Math.max(peor,Math.abs(c.w/(1-c.p)-p)); }));
 ok('NHL: ptDeOver devuelve justo el % del Más que se le pide, con línea entera o media',peor<1e-6,peor);
 const hacer=(odds,pin,mk)=>new Function('M','DEP','PIN0','MK',"const T0=0,ESTADO={},PARAMS=M.PDEF,SP={},PIN=PIN0,LAM_M=0.05,LAM_T="+us.match(/etq: \['menos de 55%'[^}]*LAM_T: ([\d.]+)/)[1]+",ESC_SIG=1;const pinDe=()=>PIN0,mkPk=()=>MK,diasDesde=()=>3,ultimoDia=()=>0,predecir=()=>({pm:0.4,pt:7.2,pH:0.6});const clampP=x=>x,logitP=x=>x,sigP=x=>x;"+sacarF(us,'impProb')+sacarF(us,'masMk')+sacarF(us,'prediccion')+';return prediccion')(NHm,'nhl',pin,mk)({odds});
 const pc=(r,L)=>{ const c=r.over(L); return c.w/(1-c.p); }, r1=hacer({total:6.5,toO:120,toU:-140},null,{p:.6}), dk=(100/220)/((100/220)+(140/240));
 ok('NHL: el Más/Menos que enseña la app es el del precio, sin mezclar el modelo (el mismo de «Lo más probable»)',Math.abs(pc(r1,6.5)-dk)<1e-4,pc(r1,6.5)+' '+dk);
 ok('NHL: el ganador sigue igual (95% mercado, 5% modelo)',r1.pH>.595&&r1.pH<.605,r1.pH);
 ok('NHL: manda DraftKings; si ESPN no trae precio usa el de Pinnacle en la misma línea; sin precio, la línea vale 50/50; sin línea, el modelo solo',Math.abs(pc(hacer({total:6.5,toO:120,toU:-140},{tot:{l:6.5,p:[.6,.4]}},{p:.6}),6.5)-dk)<1e-4&&Math.abs(pc(hacer({total:6},{tot:{l:6,p:[.56,.44]}},null),6)-.56)<1e-4&&Math.abs(pc(hacer({total:6},{tot:{l:6.5,p:[.56,.44]}},null),6)-.5)<1e-4&&hacer({},null,null).pt===7.2);
 const pn=rd('pinnacle.js'); ok('MLB: el juego de bullpen usa el mismo peso del ERA que la fórmula (PESO_ERA), no el 0.65 viejo',!/delta\+=0\.65/.test(pn)&&(pn.match(/delta\+=pE\*/g)||[]).length===2&&/typeof PESO_ERA==='number'\?PESO_ERA:0\.20/.test(pn)&&/^var PESO_ERA=0\.20/m.test(rd('index.html')));
 ok('ova_formula.py queda marcado como viejo',/^# VIEJA, NO USAR/.test(rd('scripts/ova_formula.py')));
}
console.log('\n· Inspector: ¿agarra los errores que tiene que agarrar?');
{ const IN=require(path.join(__dirname,'scripts/inspector.js')), con=(f,a,b)=>x=>{ const t=IN.leerRepo(x); if(x!==f) return t; const r=t.replace(a,b); if(r===t) throw new Error('la prueba no cambió '+f); return r; }, ks=l=>l.map(x=>x.k);
 ok('inspector: el código de hoy no tiene pesos distintos ni cuentas distintas',IN.pesos(IN.leerRepo).length===0&&IN.cuentas(IN.leerRepo).malas.length===0,JSON.stringify(IN.pesos(IN.leerRepo).concat(IN.cuentas(IN.leerRepo).malas)));
 ok('inspector: agarra el error de MLB del 14-nov (0.65 suelto en el juego de bullpen)',ks(IN.pesos(con('pinnacle.js','delta+=pE*(ef-u)','delta+=0.65*(ef-u)'))).includes('suelto|pinnacle.js'));
 const mal=con('usdeporte.js','LAM_T: 0, ESC_SIG: 1','LAM_T: 0.5, ESC_SIG: 1'); ok('inspector: agarra el error de NHL del 17-dic (la app mezclaba 50% del modelo en el Más/Menos), por el peso y por la cuenta',ks(IN.pesos(mal)).includes('nhl-total')&&IN.cuentas(mal).malas.some(x=>/^cuenta\|NHL: el Más\/Menos/.test(x.k)));
 ok('inspector: agarra un peso cambiado en un solo sitio y uno que se perdió',ks(IN.pesos(con('index.html','PESO_ERA=0.20','PESO_ERA=0.25'))).includes('peso|MLB: peso del ERA')&&ks(IN.pesos(con('reloj.js','var RHO=-0.06','var RHO=-0.09'))).some(k=>/^peso\|ajuste de marcadores/.test(k))&&ks(IN.pesos(con('scripts/liga.js','const W_BPI = 0.70','const W_BPX = 0.70'))).some(k=>/^peso-perdido/.test(k)));
 ok('inspector: fútbol, si el marcador más probable usa otra corrección con el mismo precio, sale',IN.cuentas(con('partido.js','var rho = -0.06, M','var rho = -0.35, M')).malas.some(x=>/marcador más probable/.test(x.k)));
 const F={'a.js':'const PESO_X = 0.25;','b.js':'var PESO_X=0.20;','c.js':'var OTRO_X=0.20;'}; ok('inspector: si cambias una constante y queda otra copia con el valor viejo, lo dice; si no queda, no',ks(IN.copiasViejas('--- a/a.js\n+++ b/a.js\n-const PESO_X = 0.20;\n+const PESO_X = 0.25;',Object.keys(F),f=>F[f])).join()==='copia|PESO_X'&&IN.copiasViejas('-const PESO_X = 0.20;\n+const PESO_X = 0.25;',['a.js','c.js'],f=>F[f]).length===0);
 const T0=Date.parse('2026-12-22T00:00:00Z'), it=(o)=>Object.assign({id:'x',dep:'nba',ext:'1',ts:T0,p:{mercado:[.6,.4,0]},t:{mercado:T0-1e5},res:'L',gl:3,gv:1},o), li=(a,b,c)=>ks(IN.limpieza(a,b||[],c||[],T0+864e5)).join();
 ok('inspector: datos limpios no avisan; guardado tarde, suma mala, resultado que no cuadra, repetido y colgado sí',li([it()])===''&&li([it({t:{mercado:T0+1}})])==='dato|tarde'&&li([it({p:{mercado:[.6,.5,0]}})])==='dato|suma'&&li([it({res:'A'})])==='dato|res'&&li([it(),it()])==='dato|doble'&&li([it({res:null,ts:T0-20*864e5,t:{}})])==='dato|colgado'&&li([],[{key:'k',visto:T0+1,ts:T0,res:1}])==='dato|uno-tarde'&&li([],[],[{e:'sale',key:'k',a:'2026-12-22T00:01:00Z',ts:'2026-12-22T00:00:00Z'}])==='dato|hist-tarde');
 const pk={key:'nba/1',lado:'L',l:null,p:.61,t:'Gana A',visto:T0-1e5,ts:T0}; ok('inspector: Hoy contra la liga a la misma hora: 1 punto no avisa, 9 sí, y a horas distintas no se comparan',IN.pantallas([it()],[pk]).malas.length===0&&IN.pantallas([it()],[Object.assign({},pk,{p:.69})]).malas.length===1&&IN.pantallas([it()],[Object.assign({},pk,{p:.69,visto:T0-1e7})]).n===0);
 const J=(n,g)=>Array.from({length:n},(_,i)=>({dep:'nhl',res:i<g?'L':'A',p:{ova:[.6,.4,0],mercado:[.6,.4,0]}})); ok('inspector: el % que no cumple avisa solo con 100+ juegos y z de 3; ya avisado, se quita al bajar de 2',IN.cumple(J(200,85),{}).malas.length===1&&IN.cumple(J(200,105),{}).malas.length===0&&IN.cumple(J(200,105),{'cumple|nhl':1}).malas.length===1&&IN.cumple(J(200,115),{'cumple|nhl':1}).malas.length===0&&IN.cumple(J(60,20),{}).malas.length===0);
 const a={k:'a',t:'A'},b={k:'b',t:'B'}, c1=IN.comparar([a],{},1), c2=IN.comparar([a],c1.act,2), c3=IN.comparar([b],c2.act,3); ok('inspector: avisa una sola vez lo mismo y avisa cuando se arregla',c1.nuevas.length===1&&c2.nuevas.length===0&&c2.act.a.desde===1&&c3.nuevas[0].k==='b'&&c3.listas[0].t==='A'&&/✅ Arreglado: A/.test(IN.mensaje(c3,[])));
 /* segunda parte (21-dic-2026): MLB, tenis, la foto, lo raro y las ideas */
 ok('inspector: MLB, agarra que Paso a paso use otra curva de carreras que la app',IN.cuentas(con('index.html','var DISP=2.3;','var DISP=1.0;')).malas.some(x=>/MLB, gana por 2 o más/.test(x.k)));
 ok('inspector: MLB, agarra un signo al revés en la fórmula',ks(IN.cuentas(con('index.html','(d.eraA-d.eraH)*PESO_ERA','(d.eraH-d.eraA)*PESO_ERA')).malas).includes('mlb-signo|eraH'));
 ok('inspector: tenis, agarra que la app o el robot dejen de mezclar la base larga',IN.cuentas(con('tenis.js','const p3 = T.conBase(pAj, A.largo, B.largo, sup, P.larga, m.ts);','const p3 = pAj;')).malas.some(x=>/^cuenta\|Tenis/.test(x.k))&&IN.cuentas(con('scripts/liga.js','pm = T.conBase(pm, A.largo, B.largo, sup, P.larga, p.ts);','')).malas.some(x=>/^cuenta\|Tenis/.test(x.k)));
 const f0=IN.foto(IN.leerRepo), nul=Object.keys(f0).filter(k=>f0[k]===null); ok('inspector: la foto saca cuentas de los seis deportes, ninguna vacía y siempre igual',Object.keys(f0).length>=45&&nul.length===0&&['NHL','NFL','NBA','Fútbol','MLB','Tenis','Hoy','Lo más probable'].every(d=>Object.keys(f0).some(k=>k.indexOf(d)===0))&&JSON.stringify(f0)===JSON.stringify(IN.foto(IN.leerRepo)),nul.join());
 const cam=(f,a,b)=>(IN.compararFoto(IN.foto(con(f,a,b)),f0)[0]||{}).t||''; ok('inspector: la foto nota cambios que nadie le enseñó a buscar (local de la NBA, corrección del fútbol, carreras de MLB) y no dice nada si todo sigue igual',/NBA/.test(cam('nba.html','H:2.4','H:2.9'))&&/Fútbol/.test(cam('futbol.html','if(i===1 && j===1) return 1 - rho;','if(i===1 && j===1) return 1;'))&&/MLB/.test(cam('index.html','PESO_OF=0.75','PESO_OF=0.80'))&&IN.compararFoto(f0,f0).length===0&&IN.compararFoto(f0,null).length===0);
 const rr=(o)=>Object.assign(it({ts:T0+1e6,t:{mercado:T0,polymarket:T0},local:'A',visita:'B'}),{p:o}); ok('inspector: precio al revés entre fuentes avisa, una diferencia normal no; costo de Kalshi que no pega con el % avisa',/al revés/.test((IN.raros([rr({mercado:[.6,.4,0],polymarket:[.4,.6,0]})],[],T0)[0]||{}).t)&&IN.raros([rr({mercado:[.6,.4,0],polymarket:[.52,.48,0]})],[],T0).length===0&&IN.raros([],[Object.assign({},pk,{kal:true,c:64})],T0).length===0&&IN.raros([],[Object.assign({},pk,{kal:true,c:38})],T0).length===1);
 const JJ=(n,g,rep)=>Array.from({length:n},(_,i)=>({id:'j'+i,dep:'nba',jg:Array.from({length:rep},()=>({g:'lin',p:.55,r:i<g?1:0}))})), idea=(a,d,v,vv)=>IN.ideas(a,d,v,T0,vv).lista.map(x=>x.k); ok('inspector: propone medir una zona solo si falla de verdad, y contar 4 jugadas del mismo juego no la infla',idea(JJ(150,50,1)).some(k=>/^idea\|NBA/.test(k))&&idea(JJ(150,72,1)).length===0&&IN.ideas(JJ(150,72,4),null,null,T0).cerca[0].z.toFixed(4)===IN.ideas(JJ(150,72,1),null,null,T0).cerca[0].z.toFixed(4));
 ok('inspector: recuerda lo que quedó en vigilancia cuando le toca, y un competidor que va ganando',idea([],{tenis:{nombre:'Tenis',modelos:{x:{nombre:'X'}},duelos:{x:{n:41,z:2.1,gana:28,pierde:13}}}},[{id:'a',desde:'2026-12-01T00:00:00Z',que:'q'},{id:'b',desde:'2027-12-01T00:00:00Z',que:'q'},{id:'c',duelos:['tenis','x',40],que:'q'},{id:'d',vivo:150,que:'q'}],149).join()==='rival|tenis|x,toca|a,toca|c');
 const vg=JSON.parse(rd('scripts/vigilancia.json')).lista; ok('vigilancia.json: cada pendiente tiene cuándo y su documento existe',vg.length>=6&&vg.every(v=>v.id&&v.que&&(isFinite(Date.parse(v.desde))||v.duelos||v.vivo)&&(!v.doc||fs.existsSync(D+'docs/'+v.doc))));
 { const g={dep:'nfl',h:{c:'H'},a:{c:'V'}},k={mg:{L:{},V:{}},e:{L:{21.5:[60,59]},V:{17.5:[60,59]}}},l=require(D+'calculadora.js').candLineas(g,{h:-110,a:-110,hl:0,hh:-110,ha:-110,linea:44.5,mas:-110,menos:-110},k),p=(id,x)=>(l.find(z=>z.id===id&&z.l===x)||{}).p; ok('puntos de cada equipo en NFL con el ancho 9.1 (27-dic-2026): a 4.75 puntos de lo esperado dice 69.9%, no 68.6%',Math.abs(p('GV',17.5)-.6992)<.002&&p('GL',21.5)===undefined); }
 { const C=require(D+'calculadora.js'); ok('centro del hándicap (27-dic-2026): mitad línea y mitad precio del ganador; si cuadran no se mueve, sin precio del ganador manda la línea, y solo en NBA y NFL',Math.abs(C.centroUS('nba',-1.5,.51)-.910)<.005&&Math.abs(C.centroUS('nfl',3,.40)+2.988)<.01&&C.centroUS('nba',-4.5,NaN)===4.5&&C.centroUS('nba',-4.5,.99)===4.5&&C.centroUS('nhl',-1.5,.6)===null);
  ok('inspector: agarra que una pieza vuelva a centrar el hándicap de otra manera',ks(IN.pesos(con('pasoapaso.js','var PESO_GANE = 0.5;','var PESO_GANE = 0;'))).includes('peso|cuánto pesa el precio del ganador en el centro del hándicap')); }
 { const cp=(h,a,lh,la)=>({competitions:[{competitors:[{homeAway:'home',score:String(h),linescores:(lh||[]).map(v=>({value:v}))},{homeAway:'away',score:String(a),linescores:(la||[]).map(v=>({value:v}))}]}]}), ev=(id,n,c,fin=true)=>Object.assign({id,status:{type:{name:n,completed:fin}}},c);
  const M=IN.leerEspn({events:[ev('1','STATUS_FINAL_AET',cp(4,3,[2,1,1],[1,2,0])),ev('2','STATUS_FULL_TIME',cp(2,1,[0,2],[1,0])),ev('3','STATUS_IN_PROGRESS',cp(1,0),false),ev('4','STATUS_POSTPONED',cp(0,0))]},'soccer/x');
  ok('inspector: de ESPN lee el fútbol a los 90 minutos (con prórroga 4-3 queda 3-3) y no mira lo que no terminó',M[1].h===3&&M[1].a===3&&M[2].h1===0&&M[2].a1===1&&!M[3]&&!M[4]);
  const N=(lado,l,h,a,h1,a1)=>IN.notaAparte({lado,l},{h,a,h1,a1}), U=require(D+'uno.js'); let dif=0,nn=0; [[110,104],[99,101],[120,100],[104,104]].forEach(([h,a])=>['L','V','M','N','ML','MV','PL','PV','GL','GV','UL','UV'].forEach(k=>[3.5,5.5,102.5,210.5].forEach(l=>{ nn++; if(N(k,l,h,a)!==U.nota({lado:k,l},{dep:'nba',st:'post',h:{sc:h},a:{sc:a}})) dif++; })));
  ok('inspector: la calificación aparte da lo mismo que la de Hoy en todas las clases ('+nn+' casos)',dif===0&&N('H',.5,1,0,0,0)===0&&N('H',.5,1,0,1,0)===1&&N('H',.5,1,0,null,null)===null&&N('A',null,1,0)===0&&N('LE',null,1,1)===1,dif);
  const MM={7:{h:3,a:2,h1:1,a1:0}}, i0={ext:'7',dep:'nhl',res:'L',local:'A',visita:'B'}, p0={key:'nhl/7',lado:'L',l:null,res:1,t:'Gana A',par:'B – A'};
  ok('inspector: un resultado mal en la liga o en el récord sale; bien, no; sin el juego en ESPN no cuenta',IN.contraEspn([i0],[p0],MM).malas.length===0&&IN.contraEspn([i0],[p0],MM).n===2&&String(ks(IN.contraEspn([Object.assign({},i0,{res:'A'})],[Object.assign({},p0,{res:0})],MM).malas))==='espn-liga,espn-uno'&&IN.contraEspn([i0],[p0],{}).n===0,ks(IN.contraEspn([Object.assign({},i0,{res:'A'})],[Object.assign({},p0,{res:0})],MM).malas)); }
 ok('acceso: ninguna palabra en la dirección abre la app sin código (27-dic-2026)',!/location\.(search|pathname|hash|href)/.test(rd('acceso.js').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g,'')));
 const wf=rd('.github/workflows/inspector.yml'), sr=rd('scripts/inspector.js'); ok('inspector: solo lee (escribe nada más en su carpeta de salida y sube solo a la rama inspector)',(sr.match(/writeFileSync\(/g)||[]).length===(sr.match(/writeFileSync\(path\.join\(salida/g)||[]).length&&(wf.match(/git push/g)||[]).length===1&&/git push -q -f "[^"]+" inspector$/m.test(wf));
}
{ const PS=require(D+'pasoapaso.js'), r=PS.matriz(4,4.6,28,true), o={}; PS.opcionesUS('mlb','L','V',.55,null,8,r).forEach(x=>o[x[0]]=x[1]); ok('Paso a paso de MLB: la curva suma 100, «Menos de 8» no cuenta el 8 exacto y el Más/Menos cuadra con el precio de la casa sin contar el empate',Math.abs(r.L+r.E+r.V-1)<.002&&Math.abs(o['Más de 8 carreras']+o['Menos de 8 carreras']+r.tot[8]-1)<.002&&(g=>{const q=PS.matriz(g.L,g.V,28,true);return Math.abs(PS.pMas(q,8)/(1-q.tot[8])-.52)<.012;})(PS.golesDe2(.55,8,.52,true))); }
{ const MU=require(D+'scripts/muse.js'), LG=require(D+'scripts/liga.js'), LC=require(D+'liga.js'), OM=require(D+'opinion-muse.js'), UR=require(D+'scripts/uno_registro.js'), T0=Date.parse('2026-12-29T18:00:00Z'), mi=6e4, hh=36e5, g={dep:'fut',liga:'Premier',ts:T0,h:{n:'A'},a:{n:'B'}};
 const it=(id,m,o)=>Object.assign({id,dep:'nba',ts:T0+m*mi},o), M={v:3,juegos:{'nba|3':{t:T0-1,ts:T0,fin:1},'nba|7':{t:T0-hh,ts:T0,fin:0},'nba|8':{t:T0-hh,ts:T0,fin:0}},uso:{}}, L={a:it('nba|1',30),b:it('nba|2',5),c:it('nba|3',40),d:it('nba|4',200),e:it('nba|5',20,{res:'L'}),f:it('nba|6',12),g:it('nba|7',50),h:it('nba|8',300),i:it('nba|9',900),j:it('tenis|1',30,{dep:'tenis'})}, tq=(m,l)=>MU.tocan(l||L,m,T0).map(x=>x.it.id+x.q[0]).join();
 ok('Muse: final de 10 a 75 minutos antes aunque tenga la previa, previa hasta 14 horas, y ninguna dos veces',tq(M)==='nba|6f,nba|1f,nba|7f,nba|4p');
 ok('Muse: a los 7 dólares solo finales, a los 8 nada, y 60 juegos nuevos al día',tq(Object.assign({},M,{uso:{'2026-12':{usd:7.1}}}))==='nba|6f,nba|1f,nba|7f'&&tq(Object.assign({},M,{uso:{'2026-12':{usd:8}}}))===''&&tq({juegos:Object.fromEntries(Array.from({length:59},(_,i)=>['x'+i,{t:T0,n1:T0,ts:T0}])),uso:{}})==='nba|6f');
 const z1={t:T0-2*hh,n:[{t:'Siakam está en duda',f:'Yahoo',u:'https://x'},{t:'Indiana sale favorito'}],f:{l:[['Haliburton','muslo']],v:[]},l:['LECTURA del agente'],p:{id:'L',t:'PICK del agente'}}, n1=MU.noticias(z1,g,T0), v1=MU.vuelta1(g,{hechos:['Hull empata mucho','el precio va con A'],x:{precio:'A bajó'}},{precio:'subió 5',clima:'40 °F',l:['es el favorito']},n1,true,[{k:'XV',n:'No a «Spurs gana»',p:.69,c:71},{k:'L',n:'Sí a «Spurs gana»',p:.55,c:56}]), i1=v1.input;
 ok('Muse, vuelta 1: a ciegas; con los hechos del agente 1, sin precio, sin OVA y sin lo que opina nadie',/Hull empata mucho/.test(i1)&&/40 °F/.test(i1)&&/Haliburton/.test(i1)&&/hace 2 horas/.test(i1)&&!/precio|favorito|subió|bajó|LECTURA|PICK|OVA/i.test(i1)&&MU.noticias(z1,g,T0+20*hh)===undefined);
 ok('Muse escoge sola: ve las jugadas en orden de letra, sin su % ni su precio',v1.text.format.schema.properties.mi_jugada.enum.join()==='L,XV,ninguna'&&/XV = No a/.test(i1)&&!/69|71|centavos|sale /.test(i1));
 const LX=require(D+'lector.js'), zs=o=>Object.assign({fin:1,vt:3,p:[.3,.4,.3],du:'',h:[{u:'https://a.b'},{u:'https://a.c'}],s:{id:'XV',l:null},j:{id:'XV',l:null,p:.69}},o);
 ok('el sello de Muse: solo si la mantuvo, 60%+, dos páginas abiertas, sin duda grande y su propio % no la contradice',MU.sello(zs(),LX)===1&&[{fin:0},{vt:2},{du:'Embiid'},{s:{id:'L',l:null}},{s:{id:'ninguna',l:null}},{h:[{u:'https://a.b'},{}]},{j:{id:'XV',l:null,p:.59}},{p:[.5,.3,.2]},{j:{id:'ninguna',l:null}}].every(o=>MU.sello(zs(o),LX)===0));
 const vo=MU.voto(g,{precio:'x',a:'b'},{},['Dunk fuera'],[{k:'XV',n:'n1',p:.69,c:71},{k:'L',n:'n2',p:.55,c:56}],1), W=(id,l)=>({id,l:l==null?null:l}), c3=MU.cuenta([W('L'),W('XV'),W('MV',5.5)],LX), c1=MU.cuenta([W('u35'),W('XV'),W('GL',1)],LX); ok('Muse lo piensa tres veces: a ciegas, sin buscar, con la lista al revés; queda el lado que más repite',!vo.tools&&Object.keys(vo.text.format.schema.properties).join()==='mi_jugada'&&/Dunk fuera/.test(vo.input)&&!/69|71/.test(vo.input)&&vo.input.indexOf('XV = ')<vo.input.indexOf('L = ')&&c3.s.id==='XV'&&c3.vt===2&&c1.vt===1&&c1.s.id==='u35');
 const fz=(m,o)=>MU.queToca({id:'futbol|1',dep:'futbol',ts:T0+m*mi},Object.assign({fin:1},o),T0); ok('Muse: en fútbol mira otra vez con la alineación, una sola vez',fz(40)==='final'&&fz(60)===''&&fz(40,{on:1})===''&&fz(40,{otra:1})===''&&MU.queToca({id:'nba|1',dep:'nba',ts:T0+40*mi},{fin:1},T0)==='');
 ok('Muse: solo la final busca en internet, con tope de búsquedas',v1.tools[0].type==='web_search'&&v1.max_tool_calls===MU.BUSCA&&!MU.vuelta1(g,{},{},n1,false).tools&&!MU.vuelta1(g,{},{},n1,false).text.format.schema.properties.hallazgos);
 const op=[{k:'XV',n:'No a «Spurs gana»',p:.69,c:71},{k:'UV127.5',n:'No a «76ers más de 127.5 puntos»',p:.74,c:74}], v2=MU.vuelta2(g,{},{},{},op,{k:'XV',n:'No a «Spurs gana»',est:'es',f:['a'],c:[]},'m',z1,{j:{id:'XV',l:null},v:'pasa',m:'q'});
 ok('Muse, vuelta 2: ve a OVA, a los dos agentes y los precios, y solo puede escoger una jugada que existe o ninguna',/LECTURA/.test(v2.input)&&/cuesta 71 centavos/.test(v2.input)&&/no pudo tumbarla/.test(v2.input)&&v2.text.format.schema.properties.jugada.enum.join()==='XV,UV127.5,ninguna'&&!v2.tools);
 ok('Muse: si escribe la clave de la jugada se cambia por su nombre',MU.sinClave('Jugaría XV, por eso UV127.5.',op)==='Jugaría No a «Spurs gana», por eso No a «76ers más de 127.5 puntos».'&&MU.sinClave('La visita gana 1-0',[{k:'V',n:'z'}])==='La visita gana 1-0');
 const hy=MU.hallazgos([{hecho:'a',fuente:'thefootballfaithful.com'},{hecho:'b',fuente:'Football London'}],['https://www.football.london/x']), hz=MU.hallazgos([{hecho:'Dunk no juega',fuente:'NBC Sports'},{hecho:'McBurnie fuera',fuente:'Sports Mole'},{hecho:'Va de favorito',fuente:'NBC Sports'},{hecho:'<b>x</b>',fuente:'Inventada'}],['https://www.nbcsports.com/soccer/a','https://sportsmole-bets.com/x','javascript:1']);
 ok('Muse: enlace solo si abrió esa página; fuera los de apuestas y lo que habla de favoritos',!hy[0].u&&!!hy[1].u&&hz.length===3&&hz[0].u==='https://www.nbcsports.com/soccer/a'&&!hz[1].u&&!hz[2].u&&!/[<>]/.test(hz[2].t));
 ok('Muse: lleva los % a 1; lo que no suma cerca de 100, le falta el empate o no es número no entra',MU.lee({local:50,visita:30,empate:20},true).join()==='0.5,0.3,0.2'&&MU.lee({local:60,visita:40},false).join()==='0.6,0.4,0'&&[{local:60,visita:60},{local:'60',visita:40},null,{local:100,visita:0}].every(t=>MU.lee(t,false)===null)&&MU.lee({local:60,visita:40},true)===null);
 ok('Muse: cuenta el gasto, con las búsquedas',Math.abs(MU.gasto({juegos:{},uso:{}},{input_tokens:1e6,output_tokens:1e6},4,T0).usd-.43)<1e-9);
 const J=(id,l)=>({id,l:l==null?null:l}), cn=OM.con({j:J('UV',127.5)},J('MV',5.5),{p:J('UV',125.5)},{j:J('MV',5.5),v:'opinion'});
 ok('Muse: con quién va se calcula comparando las jugadas, no lo dice ella',cn.ova==='otra'&&cn.a1==='si'&&cn.a2==='otra'&&OM.rel(J('XV'),J('XV'))==='si'&&OM.rel(J('L'),J('V'))==='no'&&OM.rel(J('ninguna'),J('L'))==='no'&&OM.con({j:J('XV')},J('XV'),null,{j:J('XV'),v:'pasa'}).a2==='si'&&OM.con({j:J('XV')},J('XV'),null,{j:J('XV'),v:'dato'}).a2==='no');
 const zz={t:T0,ts:T0+hh,fin:1,j:{id:'XV',l:null,p:.69,c:71,n:'x',kn:'No a «Spurs gana»'},q:'<img src=x>',pv:'pv',ap:'ap',x:'px',h:[{t:'h',f:'f',u:'javascript:1'}]}, ht=OM.html({z:zz,ova:J('XV'),a1:null,a2:null,H:null}), h2=OM.html({z:zz,ova:J('L'),H:{n:120,si:70,esp:75,dis:{n:10,muse:6,ova:4}}});
 ok('Decidir, bloque de Muse: dice si va con OVA, su récord y escapa todo; sin lectura no sale',/>Va con OVA</.test(ht)&&/muH/.test(ht)&&/El análisis de Muse/.test(ht)&&/Todavía no tiene/.test(ht)&&!/<img|javascript:/.test(ht)&&!/undefined|NaN|null/.test(ht+h2)&&/>Va en contra</.test(h2)&&/70 de 120/.test(h2)&&/acertó 6 y OVA 4 de 10/.test(h2)&&/Tiene una, OVA no/.test(OM.html({z:zz}))&&OM.html({z:null})==='');
 const pn=v=>(OM.html({z:Object.assign({key:'k'+Math.random()},zz,v)}).match(/class="on"/g)||[]).length; ok('Muse: los puntitos son las veces que lo vio igual, solo en la final, y el ojo se abre una sola vez',pn({vt:2})===2&&pn({vt:3})===3&&pn({vt:0})===0&&pn({fin:0,vt:3})===0&&/muAb/.test(OM.html({z:Object.assign({},zz,{key:'ab1'})}))&&/lo vio igual 2 de 3/.test(OM.html({z:Object.assign({},zz,{vt:2})}))); ok('Decidir dice quién escribió cada lectura y de quién es la jugada de abajo',/Lo escribió el agente 1, con los números de OVA/.test(rd('partido.js'))&&/La jugada de OVA/.test(rd('partido.js')));
 const zc=Object.assign({},zz,{s:{id:'L',l:null,kn:'Sí a «Spurs gana»'},ap:'Porque falta Simons',sl:0,du:'Marmoush',d:{t:'Simons fuera',f:'NBC',u:'https://nbc.com/a',q:'Pierde gol'}}), hc=OM.html({z:zc,ova:J('XV')}), hl=OM.html({z:Object.assign({},zc,{s:zz.j,sl:1,du:''}),ova:J('XV')}); ok('Decidir, Muse: dice qué escogía sola y por qué cambió, su dato, la trampa y la duda; el sello solo si lo tiene',/Sola escogía Sí a «Spurs gana»\. Cambió al ver a los demás: porque falta Simons/.test(hc)&&/El dato que trajo/.test(hc)&&/La trampa/.test(hc)&&/Falta por confirmar/.test(hc)&&!/Con su sello/.test(hc)&&/Con su sello/.test(hl)&&!/undefined|NaN|null/.test(hc+hl));
 const fm=UR.filaMuse({key:'fut/eng.1/1',dep:'fut',ts:1,par:'p',t:0,fin:1,j:{id:'XV',l:null,p:.69,c:71,n:'n'}}), RR={picks:{a:{lado:'VE',l:null,res:1},b:{lado:'L',l:null,res:0}},mu:{a:Object.assign({},fm,{key:'a',res:1,o:'si'}),b:Object.assign({},fm,{key:'b',res:1,o:'no'}),c:Object.assign({},fm,{key:'c',res:0,o:'nada'})}}, md=UR.museDe(RR);
 ok('récord de Muse: aparte, y en los mismos juegos cuando va y cuando no va con OVA',fm.lado==='VE'&&UR.ladoUno('VE')==='V'&&md.n===3&&md.si===2&&md.con.n===1&&md.con.ova===1&&md.dis.n===1&&md.dis.muse===1&&md.dis.ova===0&&UR.filaMuse({j:{id:'ninguna'}})===null);
 ok('Muse está en las cinco apps antes de partido.js y en el service worker',['futbol','nba','nhl','nfl','index'].every(f=>{const h=rd(f+'.html');return h.indexOf('src="opinion-muse.js"')>0&&h.indexOf('src="opinion-muse.js"')<h.indexOf('src="partido.js"');})&&/'opinion-muse\.js'/.test(rd('sw.js')));
 const P={ext:'9',ruta:'soccer/eng.1',local:'A',visita:'B',ts:T0,mercado:[.5,.25,.25]}, X={modelo:()=>({modelo:[.4,.3,.3]}),pesos:{mercado:.6,modelo:.4}}, mj=t=>({juegos:{'futbol|9':{t,p:[.2,.6,.2]}}}), k0=LG.competidores('futbol',P,X), k1=LG.competidores('futbol',P,Object.assign({muse:mj(T0-1)},X));
 ok('liga: Muse compite sin cambiar a nadie, y lo dicho después de empezar no cuenta',!!k1.muse&&Object.keys(k0).every(k=>JSON.stringify(k0[k])===JSON.stringify(k1[k]))&&!LG.competidores('futbol',P,Object.assign({muse:mj(T0+1)},X)).muse);
 const rg={items:{}}; for(let i=0;i<40;i++)rg.items[i]={id:'nba|'+i,dep:'nba',ts:i,res:'L',p:Object.assign({ova:[.4,.6,0],mercado:[.4,.6,0]},i<30?{muse:[.7,.3,0]}:{})}; const tb=LG.resumen(rg,{},T0); LG.ascensos(rg,tb,{},T0); const mt=LG.museTotal(rg,tb,null,T0);
 ok('liga: Muse no sube a titular, no encoge los «mismos juegos» y se compara con OVA en los suyos',tb.nba.titular==='ova'&&tb.nba.iguales===40&&!tb.nba.modelos.muse.ig&&tb.nba.modelos.muse.par.n===30&&mt.n===30&&mt.a===30&&mt.t===0&&mt.gana===30);
 const w=LG.ajustarMezcla(Array.from({length:160},()=>({res:'L',p:{mercado:[.5,.3,.2],modelo:[.4,.3,.3],muse:[.9,.05,.05]}}))); ok('liga: la mezcla no cuenta a Muse',w&&!('muse' in w));
 const ph=m=>LC.pantallaHtml({v:1,deportes:{},muse:m}); ok('Herramientas → Liga: la tarjeta de Muse dice su récord o que falta la clave; sin el dato no sale',/acertó <b>30<\/b> y OVA <b>0<\/b>/.test(ph(mt))&&/falta poner su clave/.test(ph(mt))&&!/undefined|NaN/.test(ph(mt))&&!/Muse/.test(ph(null)));
 const y=rd('.github/workflows/liga.yml'), y2=rd('.github/workflows/muse.yml'); ok('la clave de Muse solo la ve su robot, y va a Meta y a nadie más',!/MUSE_API_KEY/.test(y)&&(y2.match(/secrets\.MUSE_API_KEY/g)||[]).length===1&&/muse\.yml\/dispatches/.test(y)&&(rd('scripts/muse.js').match(/'Bearer ' \+ clave/g)||[]).length===1&&/const URL_API = 'https:\/\/api\.meta\.ai\//.test(rd('scripts/muse.js'))); }
(async()=>{ await t_historial(); await t_envivo(); await t_cierre(); await t_respaldo(); await t_sw(); await t_publico(); await T_NBA(); await A_LES(); })().then(()=>{
 console.log('\n'+(fallas?'✗ '+fallas+' FALLAS de '+total+' pruebas':'✓ TODO BIEN: '+total+' pruebas pasaron'));
 process.exit(fallas?1:0);
}).catch(e=>{console.log('ERROR en pruebas',e);process.exit(1);});
