// NBA: puntos que faltan según el tiempo Y la ventaja (16-dic-2026). Con el juego decidido se baja el ritmo; apretado hay faltas y prórroga.
// Tabla de percentiles por tiempo y ventaja; se prueba ajustando con dos temporadas y midiendo en la otra. Uso: node us_tot.js <carpeta> <filas_nba.json>
const fs=require('fs'),z=require('zlib'),path=require('path'),R=require('../../../relojus.js'),[,,D,FN]=process.argv;
const F={};JSON.parse(fs.readFileSync(FN)).forEach(x=>F[x.id]=x);
const TT=[720,1440,2160,2520,2640,2700,2760,2790,2820,2850,2865],VE=[[0,3],[4,7],[8,11],[12,19],[20,70]],VC=[1.5,5.5,9.5,15,25],Q=[0.02,0.05,0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9,0.95,0.98];
const N=[2023,2024,2025].flatMap(y=>JSON.parse(z.gunzipSync(fs.readFileSync(path.join(D,`nba-${y}.json.gz`)))).map(g=>(g.y=y,g))).filter(g=>F[g.id]&&F[g.id].mlH!=null&&F[g.id].total);
const en=(g,t)=>{let h=0,v=0;for(const s of g.s){if(s[0]>t)break;h=s[1];v=s[2];}return [h,v];};
let sem=7;const az=()=>(sem=(sem*16807)%2147483647)/2147483647-0.5;
function ajusta(J){return TT.map(t=>{const X=[];for(const dt of t>2800?[-5,0,5]:[-20,0,20])for(const g of J){const [h,v]=en(g,t+dt);X.push([Math.abs(h-v),g.hs+g.as-h-v,F[g.id].total]);}
 return VE.map(b=>{const x=X.filter(q=>q[0]>=b[0]&&q[0]<=b[1]),mT=x.reduce((s,q)=>s+q[2],0)/x.length,mr=x.reduce((s,q)=>s+q[1],0)/x.length;let a=0,c=0;x.forEach(q=>{a+=(q[2]-mT)*(q[1]-mr);c+=(q[2]-mT)**2;});const be=Math.max(0,a/c);
  const r=x.map(q=>q[1]+az()-be*(q[2]-225)).sort((p,q)=>p-q),cu=u=>r[Math.min(r.length-1,Math.floor(u*r.length))];return [+be.toFixed(3),+(mr-be*(mT-225)).toFixed(1)].concat(Q.map(u=>+cu(u).toFixed(1)));});});}
function fila(TB,t,d){const mezcla=(a,b,w)=>a.map((x,i)=>x+(b[i]-x)*w),en1=R=>{if(d<=VC[0])return R[0];for(let i=1;i<VC.length;i++)if(d<=VC[i])return mezcla(R[i-1],R[i],(d-VC[i-1])/(VC[i]-VC[i-1]));return R[4];};
 if(t<=TT[0])return en1(TB[0]);for(let i=1;i<TT.length;i++)if(t<=TT[i])return mezcla(en1(TB[i-1]),en1(TB[i]),(t-TT[i-1])/(TT[i]-TT[i-1]));return en1(TB[TT.length-1]).map(x=>x*Math.max(0,(2880-t)/15));}
function mas(f,T,nec){const x=nec-f[0]*(T-225),q=f.slice(2);if(x<=q[0])return 1-Q[0]*Math.max(0,1-(q[0]-x)/4);if(x>=q[q.length-1])return 0.02*Math.max(0,1-(x-q[q.length-1])/12);for(let i=1;i<q.length;i++)if(x<=q[i]){const w=q[i]>q[i-1]?(x-q[i-1])/(q[i]-q[i-1]):1;return 1-(Q[i-1]+(Q[i]-Q[i-1])*w);}}
module.exports={ajusta,fila,mas};
const LL=(q,y)=>-Math.log(Math.max(.005,Math.min(.995,y?q:1-q)));
let A={};for(const y of [2023,2024,2025]){const TB=ajusta(N.filter(g=>g.y!==y));for(const g of N.filter(g=>g.y===y))for(const t of [1000,1440,1900,2160,2400,2520,2679,2740,2800,2840]){const [h,v]=en(g,t),d=Math.abs(h-v),T=F[g.id].total,x=R.nba({p:0.5,T,t,h,a:v}),f=fila(TB,t,d),re=g.hs+g.as-h-v;
  for(const o of [-9,-5,-2,0,2,5,9]){const l=Math.floor(x.falta+o*Math.min(1,(2880-t)/600+0.25))+0.5;if(l<1)continue;const y1=re>l,q0=1-0,viejo=x.mas(h+v+l),n=mas(f,T,l),k=(t>=2640?'ultimos 4 min':'antes')+' · ventaja '+(d>=12&&d<=19?'12-19':(d<12?'0-11':'20+'));
   for(const kk of [k,y+' '+(t>=2640?'ultimos 4':'antes')]){const a=A[kk]=A[kk]||{n:0,v:0,w:0,c:{},cv:{}};a.n++;a.v+=LL(viejo,y1);a.w+=LL(n,y1);for(const [m,p] of [['c',n],['cv',viejo]]){const b=Math.min(9,Math.floor(p*10)),z=a[m][b]=a[m][b]||[0,0,0];z[0]++;z[1]+=p;z[2]+=y1;}}}}}
const ver=c=>Object.keys(c).map(b=>`${(100*c[b][1]/c[b][0]).toFixed(0)}→${(100*c[b][2]/c[b][0]).toFixed(0)}`).join(' ');
for(const k of Object.keys(A).sort()){const a=A[k];console.log(k,'n',a.n,'pérdida antes',(a.v/a.n).toFixed(4),'ahora',(a.w/a.n).toFixed(4));if(/ventaja/.test(k)){console.log('   antes ',ver(a.cv));console.log('   ahora ',ver(a.c));}}
if(process.env.TABLA)fs.writeFileSync(process.env.TABLA,JSON.stringify(ajusta(N)));
