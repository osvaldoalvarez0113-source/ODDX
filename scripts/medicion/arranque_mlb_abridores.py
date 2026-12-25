"""Primeras semanas de MLB con la fórmula completa (abridores de la rama datos-muestra-mlb: abridores.json → ab.json; f.py = arranque_mlb_formula.py; c.json = cierres-mlb.json)"""
import json,math
from collections import defaultdict
exec(open('f.py').read().split("def kb(s)")[0])
A=json.load(open('ab.json'));LE=4.15
cz={}
im=lambda m:(-m/(100-m)) if m<0 else 100/(100+m)
for y,v in json.load(open('c.json'))['temps'].items():
  for x in v['juegos']:
    ml=(x.get('linea') or {}).get('ml')
    if ml and ml[0] and ml[1]:a,b=im(ml[0]),im(ml[1]);cz.setdefault((int(y),x['ts']//86400000,x['hs'],x['as']),[]).append((x['ts'],a/(a+b) if 1<a+b<1.12 else None))
def precio(y,q):
  l=[p for t,p in cz.get((y,q[8]//86400000,q[4],q[5]),[]) if abs(t-q[8])<5400000];return l[0] if len(l)==1 else None
def pit(i,y,f):
  l=[s for s in A['log'].get(f'{i}-{y}',[]) if s[0]<f];ip=sum(s[1] for s in l);k=sum(s[3] for s in l);w=sum(s[4]+s[5] for s in l);bf=sum(s[6] for s in l);er=sum(s[2] for s in l);hr=sum(s[7] for s in l)
  era=9*er/ip if ip>0 else None;fip=(13*hr+3*w-2*k)/ip+3.15 if ip>=10 else None
  anc=(fip*ip+LE*30)/(ip+30) if fip is not None else LE
  u=l[-5:];ip5=sum(s[1] for s in u);e5=9*sum(s[2] for s in u)/ip5 if ip5>0 else None
  e=None if era is None else .7*(era*ip+anc*40)/(ip+40)+.3*(e5*ip5+anc*25)/(ip5+25)
  kb=(((k-w)/bf)*ip+.12*60)/(ip+60) if ip>0 and bf>0 else .12
  h=A['anios'].get(str(i),{});P=[5,4,3];I=K=B=F=W=0
  for n in range(3):
    o=h.get(str(y-1-n))
    if o and o[0]>0:I+=P[n]*o[0];K+=P[n]*o[1];B+=P[n]*o[2];F+=P[n]*o[3];W+=P[n]
  return e,kb,((K-B)/F if W and I/W>20 and F else .12)
res=[]
Ys=(2022,2023,2024,2025,2026)
for y in Ys:
  J=sorted([q for q in A['juegos'] if q[0][:4]==str(y)],key=lambda q:q[8]);t0=min(d for d in {q[0] for q in J} if sum(q[0]==d for q in J)>=6)
  from datetime import date
  D0=date.fromisoformat(t0);T_=defaultdict(lambda:[0,0,0]);pend=[];cd=None
  for q in J:
    if q[0]!=cd:
      for z in pend:
        for t,f,c in((z[2],z[4],z[5]),(z[3],z[5],z[4])):v=T_[t];v[0]+=1;v[1]+=f;v[2]+=c
      pend=[];cd=q[0]
    pend.append(q)
    day=(date.fromisoformat(q[0])-D0).days
    if day<0:continue
    h,a=pit(q[6],y,q[0]),pit(q[7],y,q[0]);Lg=LG[y-1]
    def d(N,sh=.65,falta=False):
      def eq(t):
        g,f,c=T_[t];o=fin[y-1].get(t);pf,pc=(Lg+sh*(o[0]-Lg),Lg+sh*(o[1]-Lg)) if o else (Lg,Lg)
        if N==0:return (f/g,c/g) if g else (Lg,Lg)
        return (f+N*pf)/(g+N),(c+N*pc)/(g+N)
      H,W=eq(q[2]),eq(q[3])
      eh=h[0] if h[0] is not None else LE;ea=a[0] if a[0] is not None else LE
      x=(ea-eh)*.2+(h[1]-a[1])*10+(h[2]-a[2])*5+(H[0]-W[0])*.75+(W[1]-H[1])*.92*.8+.55
      return min(max(50+6*x,22),78)/100
    sale=h[0] is not None and a[0] is not None and T_[q[2]][0]>0 and T_[q[3]][0]>0
    res.append(dict(y=y,day=day,r=q[4]>q[5],sale=sale,m=precio(y,q),**{f'n{N}':d(N) for N in(0,10,20,30,45,60,90)}))
ll=lambda p,r:-math.log(p if r else 1-p)
def R(l,k):l=[x for x in l if x[k] is not None];return (len(l),round(100*sum((x[k]>=.5)==x['r'] for x in l)/len(l),1),round(sum(ll(x[k],x['r']) for x in l)/len(l),4)) if l else (0,None,None)
def P(l,a,b):
  if len(l)<20:return (len(l),'-','-')
  d=[ll(x[a],x['r'])-ll(x[b],x['r']) for x in l];m=sum(d)/len(d);s=(sum((v-m)**2 for v in d)/len(d))**.5;return len(l),'z %.1f'%(m/s*len(d)**.5),'%+d'%sum(((x[b]>=.5)==x['r'])-((x[a]>=.5)==x['r']) for x in l)
if __name__=='__main__':
 for A_,B_ in((0,5),(5,14),(0,14),(14,30),(0,30)):
  l=[x for x in res if A_<=x['day']<B_];s=[x for x in l if x['sale']];print('\nDIAS',A_+1,'-',B_,'juegos',len(l),'con numero hoy',len(s))
  print(' todos ',{k:R(l,k)[1:] for k in('n0','n10','n20','n30','n45','n60','n90')});print(' donde hoy sale numero',{k:R(s,k)[1:] for k in('n0','n20','n45','n60')})
  mm=[x for x in l if x['m'] is not None];print(' con precio',R(mm,'m'),'n0',R(mm,'n0')[1:],'n20',R(mm,'n20')[1:],'n60',R(mm,'n60')[1:])
  for k in('n20','n45','n60'):print(' n0->',k,P(l,'n0',k),{y:P([x for x in l if x['y']==y],'n0',k)[1:] for y in Ys},'| solo donde sale',P(s,'n0',k))
