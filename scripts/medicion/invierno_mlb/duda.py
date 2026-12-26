import pickle,math,json,subprocess,random
from datetime import datetime,timezone,timedelta
ll=lambda p,r:-math.log(p if r else 1-p)
R=pickle.load(open('r.pkl','rb'))[0]
def z(l,a,b):
  d=[ll(x[a],x['r'])-ll(x[b],x['r']) for x in l];n=len(d);m=sum(d)/n;s=(sum((v-m)**2 for v in d)/n)**.5
  return round(m/s*n**.5,2),sum(((x[b]>=.5)==x['r'])-((x[a]>=.5)==x['r']) for x in l)
Q=[x for x in R if x['day']<14]
print('peso: (z, aciertos)',{m:z(Q,('a',0),('a',m)) for m in(.5,1,1.5,2,2.5,3)}, 'error',{m:round(sum(ll(x['a',m],x['r']) for x in Q)/len(Q),4) for m in(0,1,1.5,2,2.5,3)})
for m in(1,1.5):
  c=[x for x in Q if (x['a',0]>=.5)!=(x['a',m]>=.5)];g=sum((x['a',m]>=.5)==x['r'] for x in c);print('peso',m,'picks que cambian',len(c),'bien',g,'mal',len(c)-g,'z %.2f'%((2*g-len(c))/len(c)**.5))
print('mitades',z([x for x in Q if x['y']<2019],('a',0),('a',1.5)),z([x for x in Q if x['y']>=2019],('a',0),('a',1.5)))
# ¿es el local/visita o la fuerza? logit con ajuste
im=lambda m:(-m/(100-m)) if m<0 else 100/(100+m);cz={}
for y,v in json.load(open('c.json'))['temps'].items():
  for x in v['juegos']:
    ml=(x.get('linea') or {}).get('ml')
    if ml and ml[0] and ml[1]:
      a,b=im(ml[0]),im(ml[1]);f=(datetime.fromtimestamp(x['ts']/1e3,timezone.utc)-timedelta(hours=5)).strftime('%Y%m%d')
      if 1<a+b<1.12:cz.setdefault((f,x['hs'],x['as']),[]).append(a/(a+b))
for x in Q+[y for y in R if y['day']>=14]:
  l=cz.get((x['g']['f'],x['g']['rh'],x['g']['ra']),[]);x['m']=l[0] if len(l)==1 else None
P=[x for x in Q if x['m']];A=lambda k:(round(100*sum((x[k]>=.5)==x['r'] for x in P)/len(P),1),round(sum(ll(x[k],x['r']) for x in P)/len(P),4))
print('con precio',len(P),'precio',A('m'),'antes',A(('a',0)),'w1',A(('a',1)),'w1.5',A(('a',1.5)))
lg=lambda p:math.log(p/(1-p));sg=lambda v:1/(1+math.exp(-v))
for k in(0,1.5):
  for w in(.1,.2,.35):
    for x in P:x['z']=sg((1-w)*lg(x['m'])+w*lg(x['a',k]))
    print('  precio+modelo',k,w,A('z'),z(P,'m','z'))
Z=[]
for s in range(60):
  subprocess.run(['python3','mide2.py',str(s)],stdout=subprocess.DEVNULL);B=[x for x in pickle.load(open('r_b.pkl','rb'))[0] if x['day']<14];Z.append(z(B,('a',0),('a',1.5)))
real=z(Q,('a',0),('a',1.5));print('barajado 60 veces: z media %.2f, máx %.2f; aciertos media %.1f, máx %d; veces que iguala al real en z %d, en aciertos %d'%(sum(a for a,_ in Z)/60,max(Z)[0],sum(b for _,b in Z)/60,max(b for _,b in Z),sum(a>=real[0] for a,_ in Z),sum(b>=real[1] for _,b in Z)),'real',real)
