import sys,io,contextlib
src=open(__file__.replace('motivacion_control','motivacion')).read().split("print('partidos de liga'")[0]
exec(src)
import itertools
def prob(r,w):
    a=np.array(r['m'],float);b=np.array(r['mk'],float);a/=a.sum();b/=b.sum();p=w*b+(1-w)*a;return p/p.sum()
Q=[r for r in R if r['m'] and r['mk']]
# Placebo: ¿el modelo se queda corto con el de abajo tambien a mitad de temporada, cuando aun no es "final"?
def lado(r,f):
    h,a=f(r['h']),f(r['a']); return 0 if h==a else (1 if h else -1)
for nom,f in [('peleando descenso',lambda q:q['desc']),('tiene algo (matem.)',lambda q:q['viva'])]:
  for lo,hi in [(1,3),(1,6),(7,12),(13,19),(20,28)]:
    q=[(r,lado(r,f)) for r in Q if lo<=r['r']<=hi];q=[x for x in q if x[1]]
    if len(q)<50: continue
    o=[r['y']==(0 if s>0 else 2) for r,s in q]
    for k in ('m','mk'):
        e=[r[k][0 if s>0 else 2] for r,s in q];print(f"{nom:<22} faltan {lo:2d}-{hi:2d} {k:<2} n={len(q):4d} gana {100*np.mean(o):5.1f} dice {100*np.mean(e):5.1f} dif {100*(np.mean(o)-np.mean(e)):+5.1f} z {(sum(o)-sum(e))/math.sqrt(sum(p*(1-p) for p in e)):+.1f}")
# fuera de muestra sobre distintas mezclas con el mercado
for w in (0,.35,.65,.85,1):
  for nom,f in [('descenso',lambda q:q['desc']),('viva',lambda q:q['viva'])]:
    T=[r for r in Q if r['r']<=6];S=sorted({r['t'] for r in T});n=h0=h1=0;d=[];mej=0;bs=[]
    def pr(r,b):
        s=lado(r,f);p=prob(r,w)*np.exp([b*s/2,0,-b*s/2]);return p/p.sum()
    for s in S[2:]:
        tr=[r for r in T if r['t']<s];te=[r for r in T if r['t']==s]
        b=min(np.arange(-.3,.81,.05),key=lambda b:-sum(math.log(pr(r,b)[r['y']]) for r in tr));bs.append(round(float(b),2));x=[]
        for r in te:
            a,c=prob(r,w),pr(r,b);x.append(math.log(a[r['y']])-math.log(c[r['y']]));h0+=a.argmax()==r['y'];h1+=c.argmax()==r['y'];n+=1
        mej+=sum(x)<0;d+=x
    d=np.array(d);print(f"mercado {int(w*100):3d}% {nom:<9} n={n} cambio {1000*d.mean():+.1f} milesimas z {d.mean()/(d.std()/math.sqrt(n)+1e-12):+.1f} aciertos {h0}->{h1} b {bs} mejora {mej}/4")
