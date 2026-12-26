import pickle,math
from collections import defaultdict
from datetime import date
D=pickle.load(open('d.pkl','rb')); LE=4.15; SC=1.25
F=lambda s:date(int(s[:4]),int(s[4:6]),int(s[6:8]))
# por jugador y año
BY={};PY={};BT={};PT={};LW={};LR={};FIN={}
for y,(G,B,P) in D.items():
  b=defaultdict(lambda:[0,0.]);bt=defaultdict(lambda:defaultdict(int));n=v=0
  for (i,t,g),q in B.items():
    b[i][0]+=q.get('n',0);b[i][1]+=q.get('v',0);bt[t][i]+=q.get('pa',0);n+=q.get('n',0);v+=q.get('v',0)
  p=defaultdict(lambda:[0,0.,0,0,0]);pt=defaultdict(lambda:defaultdict(int))
  for g in P.values():
    for (t,i),q in g.items():
      z=p[i];z[0]+=q['bf'];z[1]+=q['wo'];z[2]+=q['k'];z[3]+=q['w'];z[4]+=q['o'];pt[t][i]+=q['bf']
  BY[y]=dict(b);PY[y]=dict(p);BT[y]=bt;PT[y]=pt;LW[y]=v/n
  f=defaultdict(lambda:[0,0,0])
  for g in G:
    for t,a,c in((g['h'],g['rh'],g['ra']),(g['a'],g['ra'],g['rh'])): z=f[t];z[0]+=1;z[1]+=a;z[2]+=c
  LR[y]=sum(z[1] for z in f.values())/sum(z[0] for z in f.values());FIN[y]={t:(z[1]/z[0],z[2]/z[0]) for t,z in f.items()}
def proy(T,i,y,K,nov):   # wOBA relativo a la liga, 3 años antes
  s=w=0
  for k,pw in((1,5),(2,4),(3,3)):
    r=T.get(y-k,{}).get(i)
    if r and r[0]>0: s+=pw*(r[1]-LW[y-k]*r[0]);w+=pw*r[0]
  return s/(w+K) if w>0 else nov
def novato(T,y):   # lo que hicieron, relativo a la liga, los que no tenían historia, en temporadas ANTERIORES (con 3 años detrás)
  s=n=0
  for a in range(2013,y):
    for i,r in T[a].items():
      if r[0]>0 and not any(i in T.get(a-k,{}) for k in(1,2,3)): s+=r[1]-LW[a]*r[0];n+=r[0]
  return s/n if n else -.02
def pit(L,y,f,i):   # igual que la app
  l=[s for s in L[i] if s[0]<f];ip=sum(s[1] for s in l)/3;er=sum(s[2] for s in l);k=sum(s[3] for s in l);w=sum(s[4] for s in l);bf=sum(s[5] for s in l);hr=sum(s[6] for s in l)
  era=9*er/ip if ip>0 else None;fip=(13*hr+3*w-2*k)/ip+3.15 if ip>=10 else None;an=(fip*ip+LE*30)/(ip+30) if fip is not None else LE
  u=l[-5:];i5=sum(s[1] for s in u)/3;e5=9*sum(s[2] for s in u)/i5 if i5>0 else LE
  e=LE if era is None else .7*(era*ip+an*40)/(ip+40)+.3*(e5*i5+an*25)/(i5+25)
  kb=(((k-w)/bf)*ip+.12*60)/(ip+60) if ip>0 and bf>0 else .12
  I=F_=N=W=0
  for n,pw in((1,5),(2,4),(3,3)):
    r=PY.get(y-n,{}).get(i)
    if r and r[4]>0:I+=pw*r[4]/3;N+=pw*(r[2]-r[3]);F_+=pw*r[0];W+=pw
  return e,kb,(N/F_ if W and I/W>20 and F_ else .12)
import sys,random
BAR=int(sys.argv[1]) if len(sys.argv)>1 else None
if BAR is not None: random.seed(BAR)
YS=[2013,2014,2015,2016,2017,2018,2019,2022,2023,2024,2025,2026]; PO=[4.65,4.55,4.45,4.35,4.25,4.15,4.05,3.95,3.85]; PO=[x/sum(PO) for x in PO]
R=[];TOT=[]
for y in YS:
  G,B,P=D[y];nb,np=novato(BY,y),novato(PY,y);c=defaultdict(int)
  for g in G:c[g['f']]+=1
  D0=F(min(f for f in c if c[f]>=6));G=sorted(G,key=lambda g:(g['f'],g['n']))
  L=defaultdict(list)
  for g in G:
    for (t,i),q in P[g['id']].items(): L[i].append((g['f'],q['o'],q['er'],q['k'],q['w'],q['bf'],q['hr']))
  vb=lambda i:proy(BY,i,y,1200,nb); vp=lambda i:proy(PY,i,y,1200,np)
  BA={t:sum(vb(i)*n for i,n in m.items())/sum(m.values()) for t,m in BT[y-1].items()}
  PA={t:sum(vp(i)*n for i,n in m.items())/sum(m.values()) for t,m in PT[y-1].items()}
  m14=defaultdict(lambda:defaultdict(int))
  for g in G:
    if 0<=(F(g['f'])-D0).days<14:
      for (t,i),q in P[g['id']].items(): m14[t][i]+=q['bf']
  P14={t:sum(vp(i)*n for i,n in m.items())/sum(m.values()) for t,m in m14.items()}
  te=sorted(BA);ba=te[:]
  if BAR is not None: random.shuffle(ba)
  QU=dict(zip(te,ba));SH={}
  if BAR is not None:
    n_=defaultdict(lambda:[0,0.])
    for g in G:
      if 0<=(F(g['f'])-D0).days<30:
        for t,al in((g['h'],g['lh']),(g['a'],g['la'])): n_[t][0]+=1;n_[t][1]+=(sum(w*vb(i) for w,i in zip(PO,al))-BA[t])/SC*38
    SH={t:n_[QU[t]][1]/n_[QU[t]][0] for t in te}
  T=defaultdict(lambda:[0,0,0]);U={};pend=[];cd=None;Lg=LR[y-1]
  for g in G:
    if g['f']!=cd:
      for z in pend:
        for t,a,b_,al in((z['h'],z['rh'],z['ra'],z['lh']),(z['a'],z['ra'],z['rh'],z['la'])):v=T[t];v[0]+=1;v[1]+=a;v[2]+=b_;U[t]=al
      pend=[];cd=g['f']
    pend.append(g);day=(F(g['f'])-D0).days
    if not 0<=day<30:continue
    h,a=pit(L,y,g['f'],g['ph']),pit(L,y,g['f'],g['pa'])
    val=lambda al:sum(w*vb(i) for w,i in zip(PO,al))
    dB=(lambda t,al:SH[t]) if BAR is not None else (lambda t,al:(val(al)-BA[t])/SC*38)
    dP=lambda t:(P14[t]-PA[t])/SC*38 if t in P14 else 0
    def eq(t,ab,ap):
      n,f,c_=T[t];o=FIN[y-1][t];return (f+20*(Lg+.65*(o[0]-Lg)+ab))/(n+20),(c_+20*(Lg+.65*(o[1]-Lg)+ap))/(n+20)
    def p(mb,mp,al=1):
      x=(a[0]-h[0])*.2+(h[1]-a[1])*10+(h[2]-a[2])*5+.55
      lh,la=(g['lh'],g['la']) if al else (U.get(g['h'],g['lh']),U.get(g['a'],g['la']))
      H,W=eq(g['h'],mb*dB(g['h'],lh),mp*dP(g['h'])),eq(g['a'],mb*dB(g['a'],la),mp*dP(g['a']))
      return min(max(50+6*(x+(H[0]-W[0])*.75+(W[1]-H[1])*.736),22),78)/100
    r=dict(y=y,day=day,r=g['rh']>g['ra'],g=g,cam=abs(dB(g['h'],g['lh'])-dB(g['a'],g['la'])))
    for m in(0,.25,.5,.75,1,1.5,2,2.5,3): r['a',m]=p(m,0);r['b',m]=p(m,0,0);r['c',m]=p(m,m)
    R.append(r)
  dd=sorted((sum(dB(t,g['lh'] if g['h']==t else g['la']) for g in G if t in(g['h'],g['a']) and 0<=(F(g['f'])-D0).days<14)/max(1,sum(t in(g['h'],g['a']) and 0<=(F(g['f'])-D0).days<14 for g in G)),t) for t in BA);TOT+=[(y,t,d) for d,t in dd]
  print(y,'novato bate %.3f lanza %.3f'%(nb,np),'peor',[(t,round(d,2)) for d,t in dd[:3]],'mejor',[(t,round(d,2)) for d,t in dd[-3:]],flush=True)
pickle.dump((R,TOT),open('r%s.pkl'%('' if BAR is None else '_b'),'wb'))
