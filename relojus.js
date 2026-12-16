/* OVA · Reloj en vivo de NBA y MLB (idea de Osvaldo, 15-dic-2026). Hermano de reloj.js (fútbol), que se carga antes y presta las piezas de pantalla.
   Con la línea de ANTES y cómo va el juego, cuánto le queda a cada equipo. Medido en docs/MEDICION-EN-VIVO-US-2026-12.md.
   NBA (3,705 juegos, 2023-24 a 2025-26): tabla por segundo de juego. El % sale de la fuerza de antes + la ventaja de ahora, y la ventaja pesa menos
     de lo que parece porque las ventajas se achican solas (el que va 10 arriba al descanso termina, en promedio, 8 arriba). Un comienzo caliente
     o frío NO sigue: lo que falta por anotar es lo mismo que se esperaba. Racha de 4 minutos y triples calientes: no mueven nada.
   MLB (9,889 juegos, 2023-2026): qué tanto se anota desde cada situación (outs y corredores, 674,219 turnos), ajustado a lo que la línea esperaba de
     cada equipo, entrada por entrada hasta el final; en extras, corredor en segunda. Que el abridor salga temprano, que el juego empiece caliente o que
     un equipo acabe de anotar no cambió nada de forma confiable.
   No escribe en ningún registro. Las funciones de arriba son puras (pruebas.js). */
(function(root){
"use strict";
var R=root.OVAReloj||(typeof require!=='undefined'?require('./reloj.js'):null); if(!R) return;

/* ================= NBA ================= */
/* [segundo de juego, peso de la fuerza, peso de la ventaja (probit), puntos que faltan con total 225, cuánto cambia por punto de total, por punto de ventaja,
    desviación del total, parte de la fuerza y de la ventaja en el margen que falta, desviación del margen] */
var TN=[[0,0.0808,0.0355,225.4,0.982,0,17.79,1.02,-0.43,13.85],[180,0.08,0.0374,211.829,0.9175,0.1028,17.5005,0.9839,-0.4319,13.6309],[360,0.0778,0.0401,197.456,0.8329,0.0309,17.0072,0.9271,-0.3808,13.3454],[540,0.0752,0.0437,182.4203,0.7761,0.1431,16.4137,0.8615,-0.3225,12.9533],[720,0.0724,0.0497,168.1458,0.7133,0.0934,15.6346,0.7903,-0.2689,12.4664],[1080,0.0694,0.0592,141.6753,0.6106,0.037,14.7077,0.7022,-0.2475,11.7023],[1440,0.0623,0.0678,112.5708,0.4891,-0.0133,13.4242,0.5614,-0.2053,10.6798],[1800,0.0564,0.081,84.544,0.3529,-0.025,11.9453,0.4328,-0.1733,9.4459],[2160,0.0469,0.1001,56.1237,0.2214,-0.0544,10.0536,0.2747,-0.1349,7.8618],[2340,0.0446,0.1156,43.7508,0.1604,-0.0842,9.2024,0.2186,-0.1263,6.9811],[2520,0.0388,0.1407,30.8542,0.1052,-0.1263,8.2818,0.1361,-0.0949,5.8486],[2640,0.0333,0.1759,22.622,0.0686,-0.1722,7.5223,0.0891,-0.0759,4.8798],[2700,0.032,0.202,18.3478,0.0538,-0.1898,7.0822,0.0729,-0.0667,4.3495],[2760,0.0261,0.257,14.2717,0.0313,-0.2118,6.7025,0.0519,-0.0511,3.7038],[2790,0.02,0.2884,12.0567,0.0242,-0.2287,6.3936,0.0405,-0.0439,3.3017],[2820,0.0232,0.327,9.7096,0.0165,-0.2413,6.1102,0.0353,-0.0385,2.7984],[2850,0.0196,0.412,7.0387,0.011,-0.2422,5.7715,0.0243,-0.0272,2.1928],[2865,0.0099,0.4954,5.2369,0.0052,-0.2124,5.5637,0.0087,-0.0143,1.7685],[2880,0.005,1.2,1.5,0,0,3.5,0,0,0.5]];
function phi(z){ var t=1/(1+0.2316419*Math.abs(z)), d=0.3989423*Math.exp(-z*z/2), q=d*t*(0.3193815+t*(-0.3565638+t*(1.781478+t*(-1.821256+t*1.330274)))); return z>0?1-q:q; }
function probit(p){ p=Math.min(Math.max(p,0.02),0.98); var a=-3,b=3; for(var i=0;i<40;i++){ var c=(a+b)/2; if(phi(c)<p) a=c; else b=c; } return (a+b)/2; }
function filaN(t){ t=Math.max(0,Math.min(2880,t)); for(var i=1;i<TN.length;i++) if(t<=TN[i][0]){ var a=TN[i-1], b=TN[i], w=(t-a[0])/(b[0]-a[0]), o=[t]; for(var k=1;k<a.length;k++) o.push(a[k]+(b[k]-a[k])*w); return o; } return TN[TN.length-1].slice(); }
/* segundos jugados; la prórroga cuenta como los últimos 5 minutos */
function segundos(per,clk){ var m=/(?:(\d+):)?(\d+(?:\.\d+)?)/.exec(String(clk==null?'':clk)), q=m?(m[1]?parseInt(m[1],10)*60:0)+parseFloat(m[2]):0; per=+per; if(!(per>0)) return null; return per<=4?Math.max(0,Math.min(2880,per*720-Math.min(720,q))):2880-Math.min(300,q); }
/* x = {p: % del local antes, T: total de antes, t: segundos, h, a} → L y V (ganar), media y desviación del total y del margen finales */
function nba(x){
 var f=filaN(x.t), mu=13*probit(x.p), d=x.h-x.a, L=phi(f[1]*mu+f[2]*d), T=x.T||225, falta=Math.max(0,f[3]+f[4]*(T-225)+f[5]*Math.abs(d));
 var tot=x.h+x.a+falta, mar=d+f[7]*mu+f[8]*d;
 return {L:L,V:1-L,total:tot,margen:mar,falta:falta,mas:function(l){ return l<x.h+x.a?1:1-phi((l+0.0-tot)/f[6]); },cubre:function(l){ return phi((mar+l)/f[9]); }};
}

/* ================= MLB ================= */
/* % de anotar 0,1,2…10+ carreras de aquí al final de la media entrada. Filas: 0 outs (8 combinaciones de bases: 1.ª=1, 2.ª=2, 3.ª=4), 1 out, 2 outs */
var TM=[[.7271,.1453,.0697,.0324,.0145,.0063,.0028,.0011,.0005,.0002,.0002],
 [.5840,.1621,.1306,.0652,.0321,.0148,.0063,.0026,.0013,.0007,.0004],
 [.3835,.3299,.1491,.0736,.0343,.0152,.0084,.0037,.0011,.0010,.0001],
 [.3775,.2122,.1511,.1272,.0683,.0348,.0162,.0058,.0042,.0019,.0009],
 [.1724,.5510,.1378,.0763,.0297,.0159,.0079,.0069,0,0,.0020],
 [.1427,.4074,.1729,.1380,.0729,.0377,.0167,.0071,.0009,.0025,.0012],
 [.1555,.2446,.3028,.1407,.0933,.0398,.0117,.0051,.0036,.0015,.0015],
 [.1356,.2531,.2036,.1462,.1269,.0635,.0378,.0170,.0094,.0042,.0026],
 [.8382,.0964,.0394,.0161,.0061,.0024,.0010,.0003,.0001,0,0],
 [.7312,.1110,.0933,.0390,.0159,.0057,.0024,.0010,.0003,.0001,.0001],
 [.5931,.2405,.0939,.0435,.0169,.0076,.0031,.0008,.0003,.0001,0],
 [.5808,.1578,.1043,.0926,.0395,.0148,.0066,.0024,.0007,.0002,.0002],
 [.3437,.4815,.1014,.0463,.0162,.0062,.0022,.0018,.0007,0,0],
 [.3466,.3725,.1206,.0888,.0434,.0182,.0061,.0022,.0011,.0004,.0001],
 [.3132,.2684,.2424,.0983,.0462,.0215,.0062,.0030,.0009,0,0],
 [.3202,.2595,.1552,.1027,.0958,.0420,.0169,.0048,.0023,.0007,0],
 [.9299,.0477,.0152,.0049,.0016,.0005,.0002,.0001,0,0,0],
 [.8722,.0569,.0478,.0155,.0051,.0016,.0006,.0002,.0001,0,0],
 [.7792,.1461,.0499,.0173,.0049,.0019,.0006,.0001,0,0,0],
 [.7693,.1044,.0551,.0486,.0159,.0046,.0013,.0005,.0002,0,0],
 [.7433,.1846,.0480,.0166,.0050,.0016,.0006,.0004,0,0,0],
 [.7259,.1435,.0592,.0471,.0158,.0057,.0019,.0008,.0001,.0001,0],
 [.7359,.0504,.1419,.0486,.0161,.0050,.0016,.0006,0,0,0],
 [.6706,.0983,.1080,.0510,.0527,.0133,.0039,.0014,.0007,.0001,0]];
var EX=[[1,0.43],[2,0.07],[3,0.24],[4,0.08],[5,0.08],[6,0.03],[7,0.04],[8,0.03]], NC=20;   /* carreras que suma un juego que se va a extras */
function suma(p){ var s=0; for(var i=0;i<p.length;i++) s+=p[i]*i; return s; }
function inclinar(p,th){ var o=[],s=0,w=1,i; for(i=0;i<p.length;i++){ o.push(p[i]*w); s+=o[i]; w*=th; } for(i=0;i<o.length;i++) o[i]/=s; return o; }
var TH={};
function theta(m){ var k=Math.round(m*1000); if(TH[k]) return TH[k]; var a=0.4,b=2.4; for(var i=0;i<30;i++){ var c=(a+b)/2; if(suma(inclinar(TM[0],c))<m) a=c; else b=c; } return (TH[k]=(a+b)/2); }
function conv(a,b){ var o=[],i,j; for(i=0;i<=NC;i++) o.push(0); for(i=0;i<a.length;i++) if(a[i]) for(j=0;j<b.length;j++) o[Math.min(NC,i+j)]+=a[i]*b[j]; return o; }
function veces(p,n){ var o=[1]; for(var i=0;i<n;i++) o=conv(o,p); return o; }
/* x = {mh, ma: carreras por entrada que se esperan; inn, baja: 0 alta / 1 baja, outs, b: bases, h, a: carreras, post: playoffs (sin corredor en 2.ª)} */
function mlb(x){
 var th=theta(x.mh), ta=theta(x.ma), H0=inclinar(TM[0],th), A0=inclinar(TM[0],ta), e=Math.min(2,x.outs||0)*8+(x.b||0), g=x.post?0:2, ult=Math.max(9,x.inn), d0=x.h-x.a, A, Hp, Hu, i, j, k;
 var Hx=inclinar(TM[g],th), Ax=inclinar(TM[g],ta), ya;
 if(!x.baja){ ya=inclinar(TM[e],ta); A=conv(ya,veces(A0,ult-x.inn)); Hp=veces(H0,ult-x.inn); Hu=x.inn>9?Hx:H0; }
 else { ya=inclinar(TM[e],th); A=veces(A0,ult-x.inn); if(x.inn<ult){ Hp=conv(ya,veces(H0,ult-x.inn-1)); Hu=H0; } else { Hp=[1]; Hu=ya; } }
 var gh=0, gv=0; for(i=0;i<Hx.length;i++) for(j=0;j<Ax.length;j++){ if(i>j) gh+=Hx[i]*Ax[j]; else if(i<j) gv+=Hx[i]*Ax[j]; } var px=gh/(gh+gv);
 var W=0, tot=[], yaBatea=x.baja&&x.inn===ult; for(i=0;i<2*NC+30;i++) tot.push(0);
 for(i=0;i<A.length;i++) if(A[i]) for(j=0;j<Hp.length;j++){
  var p=A[i]*Hp[j]; if(p<1e-9) continue; var d=d0+j-i;
  if(d>0){ W+=p; tot[i+j]+=p; continue; }                                   /* el local va arriba: no batea la última */
  for(k=0;k<Hu.length;k++){ var q=p*Hu[k]; if(!q) continue; var f=d+k;
   if(f>0){ W+=q; tot[i+j+Math.min(k,1-d)]+=q; }                            /* lo deja en el terreno: se acaba ahí */
   else if(f<0) tot[i+j+k]+=q;
   else { W+=q*px; for(var z=0;z<EX.length;z++) tot[i+j+k+EX[z][0]]+=q*EX[z][1]; } }
 }
 return {L:W,V:1-W,ya:yaBatea,total:x.h+x.a+suma(tot),otra:1-ya[0],
  mas:function(l){ var s=0, n=l-x.h-x.a; for(var i=0;i<tot.length;i++) if(i>n) s+=tot[i]; return Math.min(1,s); }};
}
/* las carreras por entrada que reproducen la línea: % del local y Más/Menos (si el total es entero, sin contar el empate) */
function fuerzaMlb(p,T,o){
 function er(h,a){ var r=mlb({mh:h,ma:a,inn:1,baja:0,outs:0,b:0,h:0,a:0}), m=r.mas(T), f=T%1?m:m/(m+1-r.mas(T-1)); return (r.L-p)*(r.L-p)+0.5*(f-o)*(f-o); }
 var b=[0.5,0.5], be=Infinity, h, a; for(h=0.3;h<0.95;h+=0.1) for(a=0.3;a<0.95;a+=0.1){ var e=er(h,a); if(e<be){ be=e; b=[h,a]; } }
 for(var s=0.05;s>0.004;s/=2){ var si=true; while(si){ si=false; [[s,0],[-s,0],[0,s],[0,-s]].forEach(function(v){ var nh=b[0]+v[0], na=b[1]+v[1]; if(nh<0.2||na<0.2||nh>1.2||na>1.2) return; var e2=er(nh,na); if(e2<be-1e-9){ be=e2; b=[nh,na]; si=true; } }); } }
 return {mh:b[0],ma:b[1]};
}

/* ---------- línea de ESPN con dos lados ---------- */
function am(v){ if(v==null) return null; if(typeof v==='object') v=v.american!=null?v.american:(v.alternateDisplayValue!=null?v.alternateDisplayValue:null); if(typeof v==='string'){ if(/^even$/i.test(v)) return 100; v=parseFloat(v.replace('−','-').replace('+','')); } return (typeof v==='number'&&isFinite(v)&&Math.abs(v)>=100)?v:null; }
function nu(v){ if(v==null) return null; if(typeof v==='object') v=v.american!=null?v.american:v.alternateDisplayValue; v=parseFloat(String(v).replace('−','-').replace('+','')); return isFinite(v)?v:null; }
function im(a){ return a>0?100/(a+100):-a/(-a+100); }
function tramo2(it,cual,raiz){
 var h=it.homeTeamOdds||{}, a=it.awayTeamOdds||{}, H=raiz?h:(h[cual]||{}), A=raiz?a:(a[cual]||{}), g=raiz?it:(it[cual]||{}), x=am(H.moneyLine), y=am(A.moneyLine), o={};
 if(x!=null&&y!=null){ var s=im(x)+im(y); if(s>0.9&&s<1.35) o.L=im(x)/s; }
 var t=nu(raiz?it.overUnder:g.total), ov=am(raiz?it.overOdds:g.over), un=am(raiz?it.underOdds:g.under); if(t>0){ o.T=t; o.over=(ov!=null&&un!=null)?im(ov)/(im(ov)+im(un)):0.5; }
 var sp=raiz?null:nu(H.pointSpread); if(sp!=null&&Math.abs(sp)<40) o.sp=sp;
 return (o.L!=null||o.T!=null)?o:null;
}
function leer2(j){
 var out={pre:null,vivo:null};
 ((j&&j.items)||[]).forEach(function(it){
  var id=String((it.provider&&it.provider.id)||''), nom=String((it.provider&&it.provider.name)||'');
  if(id==='200'||/live/i.test(nom)){ var v=tramo2(it,'current'); if(v) out.vivo=v; return; }
  if(out.pre&&out.pre.L!=null&&out.pre.T) return;
  ['close','current','open',null].some(function(c){ var t=tramo2(it,c,c===null); if(t&&t.L!=null&&t.T){ out.pre=t; return true; } return false; });
 });
 return out;
}

/* ---------- pantalla ---------- */
var esc=R.esc, pct=R.pct, cuota=R.cuota, fila=R.fila;
function caja(t){ return '<div class="evCard"><div class="evVacio">'+t+'</div></div>'; }
function cab(hay){ return '<tr><th></th><th>Ahora</th><th>Cuota justa</th><th>Antes</th>'+(hay?'<th>Casa vivo</th>':'')+'</tr>'; }
function signo(n){ return (n>0?'+':(n<0?'−':''))+Math.abs(n); }
function sinLinea(x){ if(!x.lin) return caja(x.error?'No pude traer la línea de este juego. Lo intento otra vez solo.':'Buscando la línea de antes del juego…'); if(!x.lin.pre) return caja('ESPN no publicó la línea de este juego y sin ella el reloj no tiene de dónde partir.'); return ''; }
function tablaPre(tit,cols,filas){ return '<div class="evCard"><h3>⏱️ '+tit+'</h3><table class="rjT"><tr><th></th>'+cols.map(function(c){ return '<th>'+esc(c)+'</th>'; }).join('')+'</tr>'+filas.map(function(f){ return '<tr><td>'+esc(f[0])+'</td>'+f[1].map(function(p){ return '<td class="p">'+pct(p)+'<div class="rjQ">'+(cuota(p)||'')+'</div></td>'; }).join('')+'</tr>'; }).join('')+'</table>'; }
/* x = {state, home, away, lin, h, a, per, clk} */
function htmlNba(x){
 var s='<style>'+R.CSS+'</style>', no=sinLinea(x); if(no) return s+no;
 var P=x.lin.pre, v=x.lin.vivo, p=P.L, T=P.T, favL=p>=0.5, fav=favL?x.home:x.away, t=segundos(x.per,x.clk);
 if(x.state==='post') return s+caja('El juego terminó. Antes de empezar: '+esc(fav)+' '+pct(favL?p:1-p)+' y total '+T+'.');
 if(x.state==='in'&&t!=null){
  var r=nba({p:p,T:T,t:t,h:x.h,a:x.a}), hay=!!v, C=function(q){ return hay?(q==null?null:q):undefined; }, resto=2880-t, A=nba({p:p,T:T,t:0,h:0,a:0}), pier=favL?x.h<x.a:x.a<x.h;
  s+='<div class="evCard"><h3>⏱️ Lo que queda · '+(x.per>4?'prórroga':'quedan '+Math.floor(resto/60)+':'+('0'+Math.floor(resto%60)).slice(-2))+'</h3><table class="rjT">'+cab(hay);
  s+=fila('Gana '+x.away,r.V,1-p,C(v&&v.L!=null?1-v.L:null),r.V>r.L)+fila('Gana '+x.home,r.L,p,C(v&&v.L),r.L>=r.V);
  if(P.sp!=null&&P.sp%1) s+=favL?fila(x.home+' '+signo(P.sp),r.cubre(P.sp),0.5,C(null)):fila(x.away+' '+signo(-P.sp),1-r.cubre(P.sp),0.5,C(null));
  s+=fila('Más de '+T+' (antes)',r.mas(T),0.5,C(v&&v.T===T?v.over:null)); if(v&&v.T&&v.T!==T) s+=fila('Más de '+v.T+' (en vivo)',r.mas(v.T),A.mas(v.T),v.over);
  s+='</table><div class="rjP">Va camino a terminar '+Math.round((r.total-r.margen)/2)+'–'+Math.round((r.total+r.margen)/2)+' (total '+Math.round(r.total)+').</div>';
  if(pier&&x.per<=4) s+='<div class="rjA">'+esc(fav)+' era favorito ('+pct(favL?p:1-p)+') y va abajo por '+Math.abs(x.h-x.a)+': le queda '+pct(favL?r.L:r.V)+'.</div>';
  return s+'</div><div class="evNota">Sale de la línea de antes (DraftKings por ESPN), el marcador y el tiempo. Ya cuenta que las ventajas se achican. Las rachas y los triples calientes no mueven el %: en 3,705 juegos no siguieron.</div>';
 }
 return s+tablaPre('Si '+esc(fav)+' va abajo, le queda…',['por 5','por 10','por 15'],[['Tras el 1.º',720],['Descanso',1440],['Tras el 3.º',2160],['Quedan 6 min',2520]].map(function(f){ return [f[0],[5,10,15].map(function(k){ var r=nba({p:p,T:T,t:f[1],h:favL?50:50+k,a:favL?50+k:50}); return favL?r.L:r.V; })]; }))
  +'<div class="rjP">Antes: '+esc(fav)+' '+pct(favL?p:1-p)+' · total '+T+'. Debajo de cada %, la cuota justa.</div></div><div class="evNota">Medido con 3,705 juegos. Si el juego empieza con muchos puntos, no esperes que siga así: lo que falta se anota al ritmo de siempre.</div>';
}
/* x = {state, home, away, lin, h, a, inn, baja, outs, b, post} */
var FZ={};
function htmlMlb(x){
 var s='<style>'+R.CSS+'</style>', no=sinLinea(x); if(no) return s+no;
 var P=x.lin.pre, v=x.lin.vivo, p=P.L, T=P.T, favL=p>=0.5, fav=favL?x.home:x.away, k=[p.toFixed(3),T,(P.over||0.5).toFixed(2)].join(), F=FZ[k]||(FZ[k]=fuerzaMlb(p,T,P.over||0.5));
 function en(inn,baja,outs,b,h,a){ return mlb({mh:F.mh,ma:F.ma,inn:inn,baja:baja,outs:outs,b:b,h:h,a:a,post:x.post}); }
 if(x.state==='post') return s+caja('El juego terminó. Antes de empezar: '+esc(fav)+' '+pct(favL?p:1-p)+' y total '+T+'.');
 if(x.state==='in'&&x.inn){
  var r=en(x.inn,x.baja,x.outs,x.b,x.h,x.a), A=en(1,0,0,0,0,0), hay=!!v, C=function(q){ return hay?(q==null?null:q):undefined; }, pier=favL?x.h<x.a:x.a<x.h, l=Math.floor(Math.max(T,x.h+x.a+0.6))+0.5;
  s+='<div class="evCard"><h3>⏱️ Lo que queda · '+(x.baja?'▼':'▲')+x.inn+' · '+x.outs+' out'+(x.outs===1?'':'s')+'</h3><table class="rjT">'+cab(hay);
  s+=fila('Gana '+x.away,r.V,1-p,C(v&&v.L!=null?1-v.L:null),r.V>r.L)+fila('Gana '+x.home,r.L,p,C(v&&v.L),r.L>=r.V)+fila('Más de '+l,r.mas(l),A.mas(l),C(v&&v.T===l?v.over:null));
  if(v&&v.T&&v.T!==l&&v.T%1) s+=fila('Más de '+v.T+' (en vivo)',r.mas(v.T),A.mas(v.T),v.over);
  s+=fila((x.baja?x.home:x.away)+' anota en lo que queda de esta entrada',r.otra,null,C(null))+'</table><div class="rjP">Va camino a '+r.total.toFixed(1)+' carreras en total.</div>';
  if(pier) s+='<div class="rjA">'+esc(fav)+' era favorito ('+pct(favL?p:1-p)+') y va perdiendo por '+Math.abs(x.h-x.a)+': le queda '+pct(favL?r.L:r.V)+'.</div>';
  return s+'</div><div class="evNota">Sale de la línea de antes (DraftKings por ESPN), el marcador, la entrada, los outs y los corredores. Medido con 9,889 juegos: que el abridor salga temprano o que un equipo acabe de anotar no cambió nada de forma confiable.</div>';
 }
 return s+tablaPre('Si '+esc(fav)+' va perdiendo, le queda…',['por 1','por 2','por 3'],[['Tras la 1.ª',2],['Tras la 3.ª',4],['Tras la 5.ª',6],['Tras la 6.ª',7],['Tras la 7.ª',8]].map(function(f){ return [f[0],[1,2,3].map(function(q){ var r=en(f[1],0,0,0,favL?2:2+q,favL?2+q:2); return favL?r.L:r.V; })]; }))
  +'<div class="rjP">Antes: '+esc(fav)+' '+pct(favL?p:1-p)+' · total '+T+'. Debajo de cada %, la cuota justa.</div></div><div class="evNota">Medido con 9,889 juegos de 2023 a 2026. En MLB el favorito que va perdiendo no recupera más de lo que dice esta tabla; si acaso, un poco menos.</div>';
}
R.nba=nba; R.segundos=segundos; R.mlb=mlb; R.fuerzaMlb=fuerzaMlb; R.leer2=leer2; R.htmlNba=htmlNba; R.htmlMlb=htmlMlb;
if(typeof module!=='undefined'&&module.exports) module.exports=R;
})(typeof window!=='undefined'?window:globalThis);
