const fs=require('fs');const M=require('./us_mlb.js')(JSON.parse(fs.readFileSync('/tmp/us/tabla_mlb_todo.json')));const J=JSON.parse(fs.readFileSync('/tmp/us/J.json'));
const z=(a)=>{const m=a.reduce((s,x)=>s+x,0)/a.length,v=a.reduce((s,x)=>s+(x-m)**2,0)/a.length;return [m,m/Math.sqrt(v/a.length),a.length]};
const ex={},exN=[0];J.forEach(g=>{const e=g.e.find(x=>x[0]===10);if(e){const k=g.hs+g.vs-e[4]-e[5];ex[k]=(ex[k]||0)+1;exN[0]++;}});console.log('extras',exN[0],JSON.stringify(ex));
function caso(nom,inn,f){const A=[],B=[],C=[];for(const g of J){const e=g.e.find(x=>x[0]===inn&&x[1]===0);if(!e)continue;const c=f(g,e);if(!c)continue;const r=M.calc({mh:g.f[0],ma:g.f[1],inn,half:0,outs:0,b:0,hs:e[4],vs:e[5]});A.push(g.hs+g.vs-e[4]-e[5]-r.media);if(c!==true){const w=g.hs>g.vs?1:0;B.push(c>0?w-r.W:r.W-w);}}
 const a=z(A);let s=nom+`: n=${a[2]} carreras que faltaban contra el reloj ${a[0]>=0?'+':''}${a[0].toFixed(2)} (z ${a[1].toFixed(1)})`;if(B.length){const b=z(B);s+=` | gana el equipo señalado ${b[0]>=0?'+':''}${(100*b[0]).toFixed(1)} pts (z ${b[1].toFixed(1)}, n ${b[2]})`;}console.log(s);}
const abr=(g,side,inn)=>{ // abridor que lanza contra side (0 visita batea: lanza local)
 const p=g.e.filter(x=>x[1]===side&&x[0]<inn);return p.length?p[0][6]!==p[p.length-1][6]:false;};
for(const i of [4,5,6,7])caso('todos, antes de la '+i,i,()=>true);
for(const i of [4,5])caso('empezo caliente: 3+ carreras sobre lo esperado, antes de la '+i,i,(g,e)=>e[4]+e[5]-(g.f[0]+g.f[1])*(i-1)>=3);
for(const i of [4,5])caso('empezo frio: 0 carreras, antes de la '+i,i,(g,e)=>e[4]+e[5]===0);
for(const i of [4,5,6]){caso('salio temprano el abridor LOCAL (no el otro), antes de la '+i,i,(g)=>abr(g,0,i)&&!abr(g,1,i)?-1:false);caso('salio temprano el abridor VISITA, antes de la '+i,i,(g)=>abr(g,1,i)&&!abr(g,0,i)?1:false);}
for(const i of [4,6,8])caso('el que anoto 2+ en la entrada anterior, antes de la '+i,i,(g,e)=>{const p=g.e.find(x=>x[0]===i-1&&x[1]===0);const h=e[4]-p[4],a=e[5]-p[5];return h>=2&&a===0?1:a>=2&&h===0?-1:false;});
for(const i of [4,6,7])caso('fav 60+ perdiendo por 1-2, antes de la '+i,i,(g,e)=>{const fl=g.p>=.5,pf=fl?g.p:1-g.p,d=(fl?1:-1)*(e[4]-e[5]);return pf>=.6&&d<0&&d>=-2?(fl?1:-1):false;});
