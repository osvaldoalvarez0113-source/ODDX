"""El peligro de MLB: carreras que debió anotar cada equipo según sus hits y bases (BaseRuns), contra las que anotó.
Datos: ramas datos-pa-mlb-2021 a 2026 (juegos-AAAA.json guardado como paAAAA.json). Escala fijada con 2021-2022; el resto se prueba fuera.
Uso: python3 peligro_mlb.py  (en la carpeta de los datos)"""
import json,math
from collections import defaultdict
Y=range(2021,2027)
def br(c):
  pa,s,d,t,hr,bb,ib,hb,sf,sh,k=c;h=s+d+t+hr;w=bb+ib;ab=pa-w-hb-sf-sh;tb=s+2*d+3*t+4*hr
  A=h+w+hb-hr;B=(1.4*tb-.6*h-3*hr+.1*(w+hb))*1.02;C=ab-h
  return A*B/(B+C)+hr if B+C>0 else hr
J=[]
for y in Y:
  for g in json.load(open(f'pa{y}.json')):
    if g.get('b') and g['hs'] is not None:
      H,A=([g['b'][s]['L'][i]+g['b'][s]['R'][i] for i in range(11)] for s in 'ha');J.append((y,g['f'],g['t'],g['h'],g['a'],g['hs'],g['as'],H,A))
J.sort(key=lambda g:(g[1],g[2]))
# escala: por temporada entera de equipo (como lo hace la app), 2021-2022
def acum(ys):
  T=defaultdict(lambda:[0]*11);R=defaultdict(int)
  for g in J:
    if g[0] in ys:
      for t,c,r in((g[3],g[7],g[5]),(g[4],g[8],g[6])):
        T[g[0],t]=[a+b for a,b in zip(T[g[0],t],c)];R[g[0],t]+=r
  return T,R
T,R=acum((2021,2022));K=sum(R.values())/sum(br(c) for c in T.values());print('escala 2021-22',round(K,4))
for y in Y:
  T,R=acum((y,));e=[(K*br(T[k])-R[k])/162 for k in T];print(y,'sesgo liga %.3f'%(sum(e)/30),'error medio por juego %.2f'%(sum(map(abs,e))/30))
MIN=20;cas={'anota':[],'recibe':[]};pr=[]
from bisect import bisect
S=defaultdict(lambda:[0,0,0,[0]*11,[0]*11]);cd=None;pend=[];hist=defaultdict(list)
def mete(g):
  for t,o,f,c,F,C in((g[3],g[4],g[5],g[6],g[7],g[8]),(g[4],g[3],g[6],g[5],g[8],g[7])):
    s=S[g[0],t];s[0]+=1;s[1]+=f;s[2]+=c;s[3]=[a+b for a,b in zip(s[3],F)];s[4]=[a+b for a,b in zip(s[4],C)]
# lo que hizo en los 10 juegos siguientes
seq=defaultdict(list)
for i,g in enumerate(J):seq[g[0],g[3]].append((i,g[5],g[6]));seq[g[0],g[4]].append((i,g[6],g[5]))
pos={(k,i):n for k,l in seq.items() for n,(i,_,_) in enumerate(l)}
for i,g in enumerate(J):
  if g[1]!=cd:
    for z in pend:mete(z)
    pend=[];cd=g[1]
  pend.append(g);r=[]
  for t in(g[3],g[4]):
    s=S[g[0],t]
    if s[0]<MIN:r=None;break
    n=s[0];r.append((s[1]/n,K*br(s[3])/n,s[2]/n,K*br(s[4])/n,n))
    if n%10==0 or True:
      l=seq[g[0],t];p=pos[(g[0],t),i]
      cas['anota'].append((r[-1][0],r[-1][1],g[5] if t==g[3] else g[6],n,g[0],t));cas['recibe'].append((r[-1][2],r[-1][3],g[6] if t==g[3] else g[5],n,g[0],t))
  if r:pr.append((g[0],g[5]>g[6],r))
for k,l in cas.items():
  print('\n',k)
  for mn in(20,40):
   for a,b in((-9,-.35),(-9,-.25),(-.1,.1),(.25,9),(.35,9)):
    z=[x for x in l if a<=x[0]-x[1]<b and x[3]>=mn and x[4]>=2023];n=len(z);m=lambda f:sum(map(f,z))/n if n else 0
    h,d,q=m(lambda x:x[0]),m(lambda x:x[1]),m(lambda x:x[2]);eq=len({(x[4],x[5]) for x in z})
    print(f'desde {mn} juegos, {a:+.2f} a {b:+.2f}: n {n} ({eq} equipos-temporada, {100*n/len([x for x in l if x[3]>=mn and x[4]>=2023]):.0f}%) hacia {h:.2f} debia {d:.2f} despues {q:.2f} queda {(q-d)/(h-d) if abs(h-d)>.15 else 0:.2f}')
print('\nganador, solo carreras o debidas (rating de margen, 2023-26)')
for w in(1,.75,.5,.25,0):
  ac=0;L=0;n=0;py=defaultdict(int)
  for y,g,((a,b,c,d,n1),(e,f,h,i,n2)) in pr:
    if y<2023:continue
    q=lambda f,x:w*f+(1-w)*x
    m=(q(a,b)-q(c,d))*n1/(n1+30)-(q(e,f)-q(h,i))*n2/(n2+30);p=1/(1+math.exp(-(.14+.40*m)));ac+=(p>=.5)==g;py[y]+=(p>=.5)==g;L+=-math.log(p if g else 1-p);n+=1
  print(w,n,ac,round(100*ac/n,2),round(L/n,5),dict(py))
