// ¿El precio propio de cada jugada (DraftKings) le gana a la cuenta de OVA? docs/MEDICION-PRECIO-PROPIO-2026-12.md · uso: node precio_propio.js <carpeta con props_eq.json>
const C=require('../../calculadora.js'),R=JSON.parse(require('fs').readFileSync(process.argv[2]+'/props_eq.json'));
const us=v=>v>0?1+v/100:1+100/-v,Phi=z=>{const t=1/(1+.2316419*Math.abs(z)),d=.3989423*Math.exp(-z*z/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return z>0?1-p:p};
const inv=p=>{let a=-5,b=5;for(let i=0;i<50;i++){const m=(a+b)/2;Phi(m)<p?a=m:b=m}return(a+b)/2};
const poi=(l,k)=>{let p=Math.exp(-l);for(let i=1;i<=k;i++)p*=l/i;return p},cdf=(l,k)=>{let s=0;for(let i=0;i<=k;i++)s+=poi(l,i);return s};
const ll=(p,y)=>{p=Math.min(.9999,Math.max(.0001,p));return -Math.log(y?p:1-p)};
const mat=(l,m)=>{const M=[];let s=0;for(let i=0;i<11;i++){M[i]=[];for(let j=0;j<11;j++){let p=poi(l,i)*poi(m,j);if(!i&&!j)p*=1+l*m*.06;else if(!i&&j==1)p*=1-l*.06;else if(i==1&&!j)p*=1-m*.06;else if(i==1&&j==1)p*=1.06;M[i][j]=p;s+=p}}return M.map(r=>r.map(x=>x/s))};
const pares=(x,k)=>{const o=[],l=x.pb.filter(z=>z[0]===k);for(let i=0;i+1<l.length;i++){const a=l[i],b=l[i+1];if(a[1]!==b[1]||a[2]!==b[2])continue;if(a[3]==null){o.push([a[1],a[2],null]);i++;continue}const s=1/a[3]+1/b[3];if(s>1.0&&s<1.16){o.push([a[1],a[2],1/a[3]/s]);i++}}return o};
const out={};const add=(k,g,pm,pd,y)=>{(out[k]=out[k]||[]).push({g,pm,pd,y})};let cen={nba:[],nfl:[]},ord=0,no=0,bad=0;
// ids de equipo en futbol: vienen por el favorito; se resuelve con el que mejor cuadre
for(const x of R){ if(!x.pb||!x.pb.length)continue;
 if(x.dep==='fut'){const o=x.od||{},ml=t=>{const c=(o[t]||{});const m=(c.close||{}).moneyLine||(c.current||{}).moneyLine;return m&&m.decimal||(c.moneyLine?us(c.moneyLine):null)};
  const h=ml('homeTeamOdds'),a=ml('awayTeamOdds'),d=o.drawOdds&&(o.drawOdds.moneyLine?us(o.drawOdds.moneyLine):null);if(!h||!a||!d||!o.overUnder||!o.overOdds){bad++;continue}
  const q=C.partido([h,d,a],us(o.overOdds),us(o.underOdds),o.overUnder);if(!q||q.bad){bad++;continue}
  const l=q.l,m=q.m;if(l==null){console.log(Object.keys(q));break}
  const M=mat(l,m);let b=0;for(let i=1;i<11;i++)for(let j=1;j<11;j++)b+=M[i][j];
  const bt=pares(x,'bt')[0];if(bt)add('fut ambos',x.id,b,bt[2],x.hs>0&&x.aw>0);
  const eq=pares(x,'eq'),idT=[...new Set(eq.map(e=>e[0]))];const hid=((o.homeTeamOdds||{}).team||{}).$ref;
  if(hid){const H=hid.split('/teams/')[1].split('?')[0];eq.forEach(e=>{if(e[1]%1!==.5||e[2]==null)return;const L=e[0]===H,k=Math.floor(e[1]);add('fut equipo',x.id,1-cdf(L?l:m,k),e[2],(L?x.hs:x.aw)>k)})}
 }else{const L=x.linea;if(!L||!L.ml||!L.tot)continue;const pH=1/us(L.ml[0])/(1/us(L.ml[0])+1/us(L.ml[1]));
  const eq=pares(x,'eq');
  if(x.dep==='nhl'){if(!L.ou)continue;const po=1/us(L.ou[0])/(1/us(L.ou[0])+1/us(L.ou[1])),la=C.lamUS(pH,L.tot,po);let hs=x.hs,as=x.aw;if(/OT|SO/.test(x.detail||'')){hs>as?hs--:as--;}
   const seen={};eq.forEach(e=>{if(e[2]==null||e[1]%1!==.5)return;const k=Math.floor(e[1]),H=e[0]===x.h;add('nhl equipo',x.id,1-cdf(H?la[0]:la[1],k),e[2],(H?hs:as)>k)});
  }else{const sd={nba:[12.75,11.18],nfl:[11.75,9.1]}[x.dep],mu=C.centroUS(x.dep,L.sp,pH);if(mu==null)continue;const vis={};
   eq.forEach(e=>{if(vis[e[0]])return;vis[e[0]]=1;const H=e[0]===x.h,c0=(L.tot+(H?mu:-mu))/2,z=H?x.hs:x.aw,c1=e[2]==null?e[1]:e[1]+sd[1]*inv(e[2]);cen[x.dep].push({g:x.id,c0,c1,z});
    for(let s=-9;s<=9;s++){const X=Math.floor(c0)+s+.5;const p=1-Phi((X-c0)/sd[1]),q=1-Phi((X-c1)/sd[1]);if(Math.max(p,1-p)<.55||Math.max(p,1-p)>.85)continue;add(x.dep+' equipo (escalera)',x.id,p,q,z>X)}})}}}
console.log('futbol sin cuota',bad);
const tab=(k,l,inver)=>{const pd=e=>inver?1-e.pd:e.pd,by={};let a=0,b=0;l.forEach(e=>{const m=ll(e.pm,e.y),d=ll(pd(e),e.y);a+=m;b+=d;(by[e.g]=by[e.g]||[]).push(d-m)});const D=Object.values(by).map(v=>v.reduce((x,y)=>x+y)/v.length),n=D.length,me=D.reduce((x,y)=>x+y,0)/n,sd=Math.sqrt(D.reduce((x,y)=>x+(y-me)**2,0)/(n-1));
 const ac=f=>l.filter(e=>(f(e)>.5)===!!e.y).length,mu=f=>(100*l.reduce((x,e)=>x+f(e),0)/l.length).toFixed(1);const cr=(()=>{let s=0;l.forEach(e=>s+=Math.abs(e.pm-pd(e)));return(100*s/l.length).toFixed(1)})();
 console.log(k,inver?'(invertido)':'','juegos',n,'jugadas',l.length,'| cuenta',(a/l.length).toFixed(4),'precio propio',(b/l.length).toFixed(4),'z',(me/(sd/Math.sqrt(n))).toFixed(2),'| media cuenta',mu(e=>e.pm),'propio',mu(pd),'pasó',(100*l.filter(e=>e.y).length/l.length).toFixed(1),'| aciertos',ac(e=>e.pm),'vs',ac(pd),'| se apartan',cr);
 for(const [n,f]of[['cuenta',e=>e.pm],['propio',pd]]){const s=l.map(e=>{const p=f(e);return p>=.5?[p,e.y]:[1-p,!e.y]}).filter(z=>z[0]>=.55);console.log('    ',n,'55%+:',s.length,'dice',(100*s.reduce((x,z)=>x+z[0],0)/s.length).toFixed(1),'pasa',(100*s.filter(z=>z[1]).length/s.length).toFixed(1))}
 if(!inver){const c=l.reduce((x,e)=>x+(e.pm-.5)*(e.pd-.5),0);if(c<0)console.log('   OJO orden al revés')}};
for(const k in out)tab(k,out[k]);
for(const d in cen){const l=cen[d],n=l.length;const m=f=>Math.sqrt(l.reduce((x,e)=>x+(e.z-f(e))**2,0)/n).toFixed(2);console.log(d,'centro: equipos',n,'error cuenta',m(e=>e.c0),'propio',m(e=>e.c1),'mitad',m(e=>(e.c0+e.c1)/2),'se apartan',(l.reduce((x,e)=>x+Math.abs(e.c0-e.c1),0)/n).toFixed(2))}
const nh=R.filter(x=>x.dep==='nhl');console.log('nhl detalle',JSON.stringify(nh.reduce((o,x)=>{o[x.detail]=(o[x.detail]||0)+1;return o},{})));
