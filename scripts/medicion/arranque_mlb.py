"""Arranque de temporada en MLB (24-dic-2026). Ver docs/MEDICION-ARRANQUE-MLB-2026-12.md
Antes: git show origin/cierres:cierres-mlb.json > c.json
1) cuánto acierta el favorito del cierre según los días de temporada; 2) solo el equipo (carreras que anota y permite, sin abridores): temporada actual tal cual contra mezclada con la pasada."""
import json,math
from collections import defaultdict
d=json.load(open('c.json'))['temps']
im=lambda m:(-m/(100-m)) if m<0 else 100/(100+m)
def z(a,b):return (a-b)
T=[(0,14,'dias 1-14'),(14,30,'dias 15-30'),(30,60,'mes 2'),(60,120,'meses 3-4'),(120,400,'resto')]
# 1) favorito del cierre por tramo
R=defaultdict(lambda:[0,0,0.])
G=[]
for y in ('2023','2024','2025','2026'):
  l=sorted([x for x in d[y]['juegos'] if not x.get('skip') and x['ty']==2 and x['hs']!=x['as']],key=lambda x:x['ts']);
  # inicio real: primer dia con 8+ juegos
  c=defaultdict(int)
  for x in l:c[x['ts']//86400000]+=1
  t0=min(k for k in c if c[k]>=8)
  for x in l:
    ml=(x.get('linea') or {}).get('ml')
    day=x['ts']//86400000-t0
    p=None
    if ml and ml[0] and ml[1]:
      a,b=im(ml[0]),im(ml[1])
      if 1<a+b<1.12:p=a/(a+b)
    x['p']=p;x['day']=day;x['y']=y;G.append(x)
    if p and day>=0:
      for A,B,n in T:
        if A<=day<B:
          q=max(p,1-p);w=(x['hs']>x['as'])==(p>=.5);r=R[n];r[0]+=1;r[1]+=w;r[2]+=q
print('FAVORITO DEL CIERRE 2023-26');
for _,_,n in T:r=R[n];print(n,r[0],'decia %.1f acerto %.1f'%(100*r[2]/r[0],100*r[1]/r[0]),'z %.1f'%((r[1]-r[2])/math.sqrt(r[0]*.24)))
import json,math
from collections import defaultdict
G.sort(key=lambda x:x['ts'])
LG=4.45
def corre(N,modo):
  # modo: 'crudo' temporada actual tal cual; 'liga' encoge a la liga con N juegos; 'pasada' encoge a la temporada pasada (encogida 35% a la liga) con N
  cur=defaultdict(lambda:[0,0.,0.]);prev={};yy=None;out=[]
  for x in G:
    if x['y']!=yy:
      if yy: prev={k:(LG+.65*(v[1]/v[0]-LG),LG+.65*(v[2]/v[0]-LG)) for k,v in cur.items() if v[0]>50}
      cur=defaultdict(lambda:[0,0.,0.]);yy=x['y']
    def est(t):
      n,f,c=cur[t]
      if modo=='crudo':return (f/n,c/n) if n else (LG,LG)
      a=prev.get(t,(LG,LG)) if modo=='pasada' else (LG,LG)
      return ((f+N*a[0])/(n+N),(c+N*a[1])/(n+N))
    H=est(x['h']);A=est(x['a']);d=.75*(H[0]-A[0])+.8*(A[1]-H[1])+.55*.5
    p=1/(1+math.exp(-d*.24)) # ~ .06 por carrera
    p=min(max(p,.22),.78);out.append((x,p))
    for t,f,c in ((x['h'],x['hs'],x['as']),(x['a'],x['as'],x['hs'])):
      v=cur[t];v[0]+=1;v[1]+=f;v[2]+=c
  return out
def res(o,ys,A,B):
  l=[(x,p) for x,p in o if x['y'] in ys and A<=x['day']<B];w=sum((p>=.5)==(x['hs']>x['as']) for x,p in l);return len(l),round(100*w/len(l),1),round(-sum(math.log(p if x['hs']>x['as'] else 1-p) for x,p in l)/len(l),4)
Y=('2024','2025','2026')
S={'crudo':corre(0,'crudo'),**{f'liga{n}':corre(n,'liga') for n in (15,30,60)},**{f'pasada{n}':corre(n,'pasada') for n in (15,30,45,60,90)}}
for k,o in S.items():print(k.ljust(10),'1-14',res(o,Y,0,14),'1-30',res(o,Y,0,30),'mes2',res(o,Y,30,60),'resto',res(o,Y,60,400))
print()
for y in Y:print(y,'1-30',{k:res(S[k],(y,),0,30)[1:] for k in ('crudo','liga30','pasada30','pasada60')})
def z(a,b,ys,A,B):
  d=[];c=0
  for (x,p),(_,q) in zip(S[a],S[b]):
    if x['y'] in ys and A<=x['day']<B:
      r=x['hs']>x['as'];f=lambda p:-math.log(p if r else 1-p);d.append(f(p)-f(q));c+=((q>=.5)==r)-((p>=.5)==r)
  m=sum(d)/len(d);s=(sum((v-m)**2 for v in d)/len(d))**.5;return len(d),'z %.1f'%(m/s*len(d)**.5),'aciertos %+d'%c
for a in('crudo','liga30'):
 for A,B in((0,14),(0,30),(30,60),(60,400)):print(a,'-> pasada60',(A,B),z(a,'pasada60',Y,A,B),[z(a,'pasada60',(y,),A,B)[1:] for y in Y])
