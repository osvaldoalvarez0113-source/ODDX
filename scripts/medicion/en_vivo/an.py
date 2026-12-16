import json,math,numpy as np
P=json.load(open('p.json'));rng=np.random.default_rng(7)
allg=np.array([g[0] for o in P for g in o['g']]);print('partidos',len(P),'goles',len(allg),'prom',len(allg)/len(P))
rem=lambda t:(allg>t).mean()
print('goles que faltan por caer tras min', {t:round(rem(t),2) for t in(10,15,20,30,45.005,60,70,75,80)})
lgavg={}
for o in P: lgavg.setdefault(o['lg'],[]).append(o['f'])
for o in P:
    if not o.get('l'): a=np.array(lgavg[o['lg']]);o['l2']=[float(a[:,0].mean()),float(a[:,1].mean())]
    else:o['l2']=o['l']
def pois(l,n=12): return np.array([math.exp(-l)*l**k/math.factorial(k) for k in range(n)])
def res(d,la,lb): # prob gana/empata/pierde dado diferencia actual d y lambdas restantes
    a,b=pois(la),pois(lb);m=np.outer(a,b);i,j=np.indices(m.shape);x=i-j+d
    return m[x>0].sum(),m[x==0].sum(),m[x<0].sum()
def ic(k,n):
    if n==0:return''
    p=k/n;z=1.96;c=(p+z*z/2/n)/(1+z*z/n);h=z*math.sqrt(p*(1-p)/n+z*z/4/n/n)/(1+z*z/n);return f'[{100*(c-h):.0f}-{100*(c+h):.0f}]'
print('\n== A. favorito que cae 0-1 (primer gol en contra)')
for lo,hi in((.5,.6),(.6,1),(.5,1)):
  for t0,t1 in((0,30),(30,60),(0,90)):
    n=w=d=0;e=ed=0;pre=0
    for o in P:
        if not o['mk'] or not o['g']:continue
        f=0 if o['mk'][0]>=o['mk'][2] else 1;pf=o['mk'][0 if f==0 else 2]
        if not(lo<=pf<hi):continue
        g=o['g'][0]
        if g[1]==f or not(t0<=g[0]<t1):continue
        r=rem(g[0]);a,b=o['l'][f]*r,o['l'][1-f]*r;q=res(-1,a,b);n+=1;e+=q[0];ed+=q[1];pre+=pf
        x=o['f'][f]-o['f'][1-f];w+=x>0;d+=x==0
    if n:print(f'fav {lo}-{hi} gol min {t0}-{t1}: n={n} previo {100*pre/n:.0f}% | remonta y gana {w} ({100*w/n:.0f}%) {ic(w,n)} esperado {100*e/n:.0f}% | empata {d} ({100*d/n:.0f}%) esp {100*ed/n:.0f}% | no pierde {100*(w+d)/n:.0f}%')
print('\n== A2. tabla teorica: fav pierde 0-1')
from itertools import product
for pf,l in((.82,(2.7,.7)),(.70,(2.2,.85)),(.60,(1.9,.95)),(.50,(1.65,1.15))):
    print(pf,'previo',[round(100*v) for v in res(0,*l)],{t:(round(100*res(-1,l[0]*rem(t),l[1]*rem(t))[0]),round(100*sum(res(-1,l[0]*rem(t),l[1]*rem(t))[:2]))) for t in(10,20,30,45.005,60,70)})
print('\n== B. gol temprano -> Mas 2.5')
for t1 in(10,15,20):
  for nombre,S in(('todos',P),('con mercado',[o for o in P if o.get('l')])):
    n=k=0;e=ex=0;k4=0
    for o in S:
        if o['g'] and o['g'][0][0]<=t1:
            n+=1;T=sum(o['f']);k+=T>2;k4+=T>3;r=rem(o['g'][0][0]);L=sum(o['l2'])*r;e+=1-pois(L)[:2].sum();ex+=1-pois(sum(o['l2']))[:3].sum()
    print(f'gol antes del {t1} ({nombre}) n={n} Mas2.5 {100*k/n:.0f}% {ic(k,n)} | esperado con 1-0 y reloj {100*e/n:.0f}% | antes del juego {100*ex/n:.0f}%')
for t1 in(30,45.005):
    S=[o for o in P if not o['g'] or o['g'][0][0]>t1];k=sum(sum(o['f'])>2 for o in S);k1=sum(sum(o['f'])>1 for o in S);k0=sum(sum(o['f'])>0 for o in S)
    e=np.mean([1-pois(sum(o['l2'])*rem(t1))[:3].sum() for o in S]);print(f'0-0 al {t1:.0f}: n={len(S)} Mas2.5 {100*k/len(S):.0f}% esp {100*e:.0f}% | Mas1.5 {100*k1/len(S):.0f}% | Mas0.5 {100*k0/len(S):.0f}%')
# xG casero
X=[];Y=[];M=[]
def feat(s):
    dx=(100-s[2])*1.05;dy=(s[3]-50)*.68;dist=math.hypot(dx,dy);ang=math.atan2(7.32*max(dx,.1),max(dx*dx+dy*dy-(3.66)**2,.1));ang=ang if ang>0 else ang+math.pi
    return [1,dist,ang,s[6]]
for i,o in enumerate(P):
    for s in o['s']:X.append(feat(s));Y.append(s[4]);M.append(i)
X=np.array(X);Y=np.array(Y,float);M=np.array(M);fold=np.arange(len(P))%5
def logit(X,y,it=40):
    b=np.zeros(X.shape[1])
    for _ in range(it):
        p=1/(1+np.exp(-X@b));W=p*(1-p)+1e-9;b+=np.linalg.solve((X*W[:,None]).T@X+1e-6*np.eye(X.shape[1]),X.T@(y-p))
    return b
xg=np.zeros(len(Y))
for k in range(5):
    te=fold[M]==k;b=logit(X[~te],Y[~te]);xg[te]=1/(1+np.exp(-X[te]@b))
print('\ntiros',len(Y),'goles',int(Y.sum()),'xg tot',xg.sum().round())
c=0
for o in P:
    for s in o['s']: s.append(xg[c]);c+=1
# C. ¿el peligro adelanta goles?
def poisreg(X,y,off,ridge=1e-3,it=60):
    b=np.zeros(X.shape[1])
    for _ in range(it):
        m=np.exp(np.clip(off+X@b,-6,3));g=X.T@(y-m)-ridge*b;H=(X*m[:,None]).T@X+ridge*np.eye(X.shape[1]);b+=np.linalg.solve(H,g)
    return b,np.linalg.inv(H)
share=lambda t:1-rem(t)
print('\n== C. peligro hasta el min t vs goles que faltan (por equipo)')
for S,nom in(([o for o in P if o.get('l')],'con mercado'),(P,'todos')):
  for t in(20,30,45.005,60,70):
    R=[];y=[];off=[];mid=[];yt=[];
    for i,o in enumerate(S):
        if any(r[0]<=t for r in o['r']):continue
        for f in(0,1):
            xgf=sum(s[7] for s in o['s'] if s[1]==f and s[0]<=t and s[4]==0) ; n=sum(1 for s in o['s'] if s[1]==f and s[0]<=t);sot=sum(s[5] for s in o['s'] if s[1]==f and s[0]<=t)
            gf=sum(1 for g in o['g'] if g[1]==f and g[0]<=t);ga=sum(1 for g in o['g'] if g[1]!=f and g[0]<=t)
            R.append([1,xgf,n,sot,np.sign(ga-gf)]);y.append(sum(1 for g in o['g'] if g[1]==f and g[0]>t));off.append(math.log(o['l2'][f]*rem(t)));mid.append(i)
    R=np.array(R,float);y=np.array(y,float);off=np.array(off);mid=np.array(mid);
    for c_ in(1,2,3):R[:,c_]-=R[:,c_].mean()
    sd=R[:,1].std()
    b,V=poisreg(R[:,[0,1]],y,off);b2,V2=poisreg(R[:,[0,2]],y,off);b3,V3=poisreg(R[:,[0,4]],y,off)
    # fuera de muestra
    ll0=ll1=0;m0=np.zeros(len(y));m1=np.zeros(len(y))
    for k in range(10):
        te=mid%10==k;bb,_=poisreg(R[~te][:,[0]],y[~te],off[~te]);bc,_=poisreg(R[~te][:,[0,1]],y[~te],off[~te],ridge=1)
        m0[te]=np.exp(off[te]+R[te][:,[0]]@bb);m1[te]=np.exp(off[te]+R[te][:,[0,1]]@bc)
    d=(y*np.log(m1)-m1)-(y*np.log(m0)-m0);dm=np.array([d[mid==i].sum() for i in np.unique(mid)])
    # total restante: mas o menos que lo esperado; acierto over de 1.5 restante
    T=[(m0[mid==i].sum(),m1[mid==i].sum(),y[mid==i].sum(),R[mid==i][:,1].sum()) for i in np.unique(mid)];T=np.array(T)
    z=dm.mean()/dm.std()*math.sqrt(len(dm));q=np.quantile(T[:,3],[.25,.75]);hi=T[T[:,3]>=q[1]];lo=T[T[:,3]<=q[0]]
    print(f'{nom} min {t:.0f} n={len(T)} | xG +1sd cambia goles x{math.exp(b[1]*sd):.3f} (z {b[1]/math.sqrt(V[1,1]):.1f}) | tiros z {b2[1]/math.sqrt(V2[1,1]):.1f} | ir perdiendo x{math.exp(b3[1]):.2f} z {b3[1]/math.sqrt(V3[1,1]):.1f} | fuera de muestra z {z:.1f} | mucho peligro: faltaban {hi[:,0].mean():.2f} cayeron {hi[:,2].mean():.2f} ; poco: {lo[:,0].mean():.2f} -> {lo[:,2].mean():.2f}')
json.dump(P,open('p2.json','w'))
