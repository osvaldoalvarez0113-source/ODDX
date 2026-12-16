'use strict';
const K=11;
function motor(P0){
 const med=p=>p.reduce((s,x,i)=>s+x*i,0);
 function inclinar(p,th){const q=p.map((x,i)=>x*Math.pow(th,i)),s=q.reduce((a,b)=>a+b,0);return q.map(x=>x/s);}
 const m0=med(P0[0]);
 function theta(m){let a=.4,b=2.2;for(let i=0;i<40;i++){const c=(a+b)/2;if(med(inclinar(P0[0],c))<m)a=c;else b=c;}return (a+b)/2;}
 function conv(a,b,N){const o=new Array(N+1).fill(0);for(let i=0;i<a.length;i++)if(a[i])for(let j=0;j<b.length;j++)o[Math.min(N,i+j)]+=a[i]*b[j];return o;}
 const N=22;
 function pot(p,n){let o=[1];for(let i=0;i<n;i++)o=conv(o,p,N);return o;}
 // x:{mh,ma carreras por entrada; inn,half,outs,b,hs,vs, fant}
 function calc(x){
  const th=theta(x.mh),ta=theta(x.ma),H0=inclinar(P0[0],th),A0=inclinar(P0[0],ta),e=x.outs*8+x.b,Hc=inclinar(P0[e],th),Ac=inclinar(P0[e],ta);
  const ult=Math.max(9,x.inn);                   // ultima entrada reglamentaria o la extra de ahora
  const d0=x.hs-x.vs;
  let A,Hpre,Hlast;                              // A: visita que falta hasta el final de "ult"; H antes de la ultima baja; ultima baja
  if(x.half===0){A=conv(Ac,pot(A0,ult-x.inn),N);Hpre=pot(H0,ult-x.inn);Hlast=x.inn>9?inclinar(P0[2],th):H0;}
  else{A=pot(A0,ult-x.inn);if(x.inn<ult){Hpre=conv(Hc,pot(H0,ult-x.inn-1),N);Hlast=H0;}else{Hpre=[1];Hlast=Hc;}}
  // extras: corredor en 2a; gana el local P(h>a)/(P(h>a)+P(a>h))
  const Hx=inclinar(P0[2],th),Ax=inclinar(P0[2],ta);let gh=0,ga=0,ee=0;for(let i=0;i<K;i++)for(let j=0;j<K;j++){const p=Hx[i]*Ax[j];if(i>j)gh+=p;else if(i<j)ga+=p;else ee+=p;}const px=gh/(gh+ga);
  let W=0,T=0;const tot=new Array(2*N+12).fill(0);let emp=0;
  for(let a=0;a<A.length;a++)if(A[a])for(let h=0;h<Hpre.length;h++){const p=A[a]*Hpre[h];if(p<1e-9)continue;const d=d0+h-a;
   if(d>0&&!(x.half===1&&x.inn===ult)){W+=p;tot[a+h]+=p;continue;}
   for(let k=0;k<Hlast.length;k++){const q=p*Hlast[k];if(!q)continue;const dd=d+k;if(dd>0){W+=q;tot[a+h+Math.min(k,-d+1+(k>-d+1?.4:0)|0||1)]+=q;}else if(dd<0)tot[a+h+k]+=q;else{emp+=q;W+=q*px;tot[a+h+k]+=0;for(const [z,w] of EX)tot[a+h+k+z]+=q*w;}}
  }
  return {W,emp,tot,mas:l=>{let s=0;const f=l-x.hs-x.vs;for(let i=0;i<tot.length;i++)if(i>f)s+=tot[i];return s;},media:tot.reduce((s,q,i)=>s+q*i,0)};
 }
 const EX=[[1,.36],[2,.2],[3,.19],[4,.09],[5,.07],[6,.04],[7,.03],[8,.02]];
 return {calc,m0,theta};
}
module.exports=motor;
if(require.main===module){
 const fs=require('fs'),z=require('zlib');const tab=JSON.parse(fs.readFileSync('/tmp/us/tabla_mlb_tr.json'));const M=motor(tab);
 const L=JSON.parse(fs.readFileSync('/tmp/viv/cmlb.json'));const idx={};const nm=s=>s.toLowerCase().replace(/[^a-z]/g,'').replace('oaklandathletics','athletics').replace('stlouis','saintlouis');
 Object.values(L.temps).forEach(t=>t.juegos.forEach(g=>{if(g.linea&&g.linea.ml&&g.linea.ml[0]!=null&&g.linea.tot){const k=nm(g.nh)+'|'+nm(g.na);(idx[k]=idx[k]||[]).push(g);}}));
 const imp=a=>a>0?100/(a+100):-a/(-a+100);
 let J=[];for(const y of [2023,2024,2025,2026])for(const g of JSON.parse(z.gunzipSync(fs.readFileSync(`/tmp/us/mlb-${y}.json.gz`)))){const c=(idx[nm(g.h)+'|'+nm(g.a)]||[]).filter(x=>Math.abs(x.ts-g.ts)<10*36e5&&x.hs===g.hs&&x.as===g.vs);if(c.length!==1)continue;const l=c[0].linea,a=imp(l.ml[0]),b=imp(l.ml[1]),o=l.ou&&l.ou[0]!=null?imp(l.ou[0])/(imp(l.ou[0])+imp(l.ou[1])):.5;g.y=y;g.p=a/(a+b);g.T=l.tot;g.o=o;J.push(g);}
 console.log('juegos con linea',J.length);
 // resolver (mh,ma) por malla
 const gr=[];for(let m=.30;m<=.92;m+=.02)gr.push(m);const S=gr.map(h=>gr.map(a=>{const r=M.calc({mh:h,ma:a,inn:1,half:0,outs:0,b:0,hs:0,vs:0});return [r.W,r];}));
 function fuerza(p,T,o){let m=null,be=9;for(let i=0;i<gr.length;i++)for(let j=0;j<gr.length;j++){const [w,r]=S[i][j];const f=Math.floor(T)===T?(r.mas(T)/(r.mas(T)+1-r.mas(T-1))):r.mas(T);const e=(w-p)**2+(f-o)**2*.5;if(e<be){be=e;m=[gr[i],gr[j]];}}return [m[0],m[1],Math.sqrt(be)];}
 const cache={};J.forEach(g=>{const k=[Math.round(g.p*200),g.T,Math.round(g.o*50)].join();g.f=cache[k]||(cache[k]=fuerza(g.p,g.T,g.o));});
 console.log('error medio de la linea',(J.reduce((s,g)=>s+g.f[2],0)/J.length).toFixed(4),'carreras',(J.reduce((s,g)=>s+g.f[0]+g.f[1],0)/J.length).toFixed(3));
 fs.writeFileSync('/tmp/us/J.json',JSON.stringify(J));
 const LL=(q,y)=>-Math.log(Math.max(.002,Math.min(.998,y?q:1-q)));
 for(const [nom,ys] of [['PRUEBA 2025',[2025]],['PRUEBA 2026',[2026]]]){console.log(nom);
  for(const [inn,half] of [[2,0],[4,0],[5,0],[6,0],[7,0],[8,0],[9,0],[9,1]]){let n=0,ok=0,ob=0,l=0,lb=0,tk=0,tn=0;const B={};
   for(const g of J)if(ys.includes(g.y)){const e=g.e.find(x=>x[0]===inn&&x[1]===half);if(!e)continue;const r=M.calc({mh:g.f[0],ma:g.f[1],inn,half,outs:0,b:0,hs:e[4],vs:e[5]}),y=g.hs>g.vs;n++;ok+=(r.W>.5)===y;ob+=(g.p>.5)===y;l+=LL(r.W,y);lb+=LL(g.p,y);const f=Math.max(r.W,1-r.W),k=Math.min(9,Math.floor(f*10));B[k]=B[k]||[0,0,0];B[k][0]++;B[k][1]+=(r.W>.5)===y;B[k][2]+=f;const o=r.mas(g.T),t=g.hs+g.vs;if(t!==g.T&&o>.001&&o<.999){tn++;tk+=(o>.5)===(t>g.T);}}
   console.log(`  ${half?'baja':'alta'} ${inn} n=${n} acierta ${(100*ok/n).toFixed(0)}% (antes ${(100*ob/n).toFixed(0)}%) perdida ${(l/n).toFixed(3)} antes ${(lb/n).toFixed(3)} | `+Object.entries(B).map(([k,b])=>`${k}0s ${(100*b[2]/b[0]).toFixed(0)}→${(100*b[1]/b[0]).toFixed(0)} (${b[0]})`).join(' ')+` | total ${(100*tk/tn).toFixed(0)}% (${tn})`);}
  // en cualquier turno con corredores
  let n=0,l=0,B={};for(const g of J)if(ys.includes(g.y))for(let i=7;i<g.e.length;i+=11){const e=g.e[i],r=M.calc({mh:g.f[0],ma:g.f[1],inn:e[0],half:e[1],outs:e[2],b:e[3],hs:e[4],vs:e[5]}),y=g.hs>g.vs;n++;l+=LL(r.W,y);const k=Math.floor(r.W*10);B[k]=B[k]||[0,0,0];B[k][0]++;B[k][1]+=y;B[k][2]+=r.W;}
  console.log('  turnos sueltos n='+n+' perdida '+(l/n).toFixed(3)+' | local '+Object.entries(B).map(([k,b])=>`${(100*b[2]/b[0]).toFixed(0)}→${(100*b[1]/b[0]).toFixed(0)}`).join(' '));}
 // favorito perdiendo
 console.log('FAVORITO PERDIENDO (4 temporadas)');
 for(const inn of [2,4,6,7,8])for(const [lo,hi] of [[.55,.6],[.6,.9]]){let s=`  despues de ${inn-1}, fav ${lo*100}+ :`;for(const c of [1,2,3,4]){let n=0,w=0,q=0;for(const g of J){const fl=g.p>=.5,pf=fl?g.p:1-g.p;if(pf<lo||pf>=hi)continue;const e=g.e.find(x=>x[0]===inn&&x[1]===0);if(!e)continue;const d=(fl?1:-1)*(e[4]-e[5]);if(c<4?d!==-c:d>-4)continue;const r=M.calc({mh:g.f[0],ma:g.f[1],inn,half:0,outs:0,b:0,hs:e[4],vs:e[5]});n++;w+=fl===(g.hs>g.vs);q+=fl?r.W:1-r.W;}s+=` abajo ${c}${c===4?'+':''}: ${(100*w/n).toFixed(0)}% reloj ${(100*q/n).toFixed(0)}% (${n}) |`;}console.log(s);}
}
