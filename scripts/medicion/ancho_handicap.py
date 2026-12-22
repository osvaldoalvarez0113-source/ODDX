# Ancho del margen alrededor de la línea (NBA y NFL) con todas las líneas de medio punto que vende Kalshi. docs/MEDICION-ANCHO-HANDICAP-2026-12.md
# Uso: python3 -I scripts/medicion/ancho_handicap.py <carpeta> con filas_nba.json (rama resultados-nba-6t) y datos-nfl.json (datos-nhl-nfl)
import sys
import json,numpy as np
from statistics import NormalDist
from math import erf,sqrt
Ph=lambda x:.5*(1+erf(x/sqrt(2)))
imp=lambda a:100/(a+100) if a>0 else -a/(100-a)
def ll(p,y): p=min(max(p,1e-4),1-1e-4); return -np.log(p if y else 1-p)
def corre(nom,G,s0,rng,jugos=True):
    # G: sk, margen, spread(local), pcubreLocal
    S=sorted(set(g[0] for g in G))
    def filas(g,s,ju):
        mu=-g[2]+(s*NormalDist().inv_cdf(min(max(g[3],.05),.95)) if ju and g[3] else 0); o=[]
        for k in np.arange(-24.5,25,1):
            p=1-Ph((k-mu)/s); y=g[1]>k; o.append((p,y,k))
        return o
    def usa(g):  # lineas que la app consideraria hoy: p 55..85 con s0 sin jugo
        return [i for i,(p,y,k) in enumerate(filas(g,s0,False)) if .55<=max(p,1-p)<=.85]
    U=[usa(g) for g in G]
    def perd(s,ju): 
        out=np.zeros(len(G))
        for n,g in enumerate(G):
            f=filas(g,s,ju); out[n]=np.mean([ll(f[i][0],f[i][1]) for i in U[n]]) if U[n] else 0
        return out
    base=perd(s0,False); T={(s,j):perd(s,j) for s in rng for j in ((False,True) if jugos else (False,))}
    sk=np.array([g[0] for g in G])
    for j in ((False,True) if jugos else (False,)):
        cv=np.zeros(len(G)); w=[]
        for s in S:
            tr=sk!=s; b=min(rng,key=lambda x:T[(x,j)][tr].mean()); w.append(b); cv[sk==s]=T[(b,j)][sk==s]
        d=(cv-base)*1000
        print(nom,'con jugo' if j else 'sin jugo','juegos',len(G),'anchos',w,'dif',round(d.mean(),2),'z',round(d.mean()/(d.std(ddof=1)/sqrt(len(d))),2),'temporadas mejor',sum(d[sk==s].mean()<0 for s in S),'/',len(S))
        b=min(rng,key=lambda x:T[(x,j)].mean())
        for a,c in((.55,.65),(.65,.75),(.75,.85)):
            r0=[];r1=[];ys=[]
            for n,g in enumerate(G):
                f0=filas(g,s0,False);f1=filas(g,b,j)
                for i in U[n]:
                    p,y,_=f0[i]; q=f1[i][0]
                    if p<.5: p,y,q=1-p,not y,1-q
                    if a<=p<c: r0.append(p);r1.append(q);ys.append(y)
            print(f'   app {a:.2f}-{c:.2f}: hoy dice {100*np.mean(r0):.1f}, nuevo {100*np.mean(r1):.1f}, pasa {100*np.mean(ys):.1f}  (n {len(ys)})')
F=[f for f in json.load(open(sys.argv[1]+'/filas_nba.json')) if f.get('spread') and 'Live' not in(f.get('prov')or'') and f.get('ty')==2]
corre('NBA',[(f['sk'],f['mar'],f['spread'],None) for f in F],13.57,np.arange(11,14.6,.25),False)
def arch(p,desde,camp='temps'):
    C=json.load(open(p));G=[]
    for y,t in C['temps'].items():
        for g in t['juegos']:
            l=g.get('linea')
            if int(y)>=desde and l and g.get('done') and not g.get('skip') and g['ty']==2 and l.get('sp') and 'ive' not in l['prov'] and l.get('spOdds') and all(l['spOdds']):
                a,b=map(imp,l['spOdds']); G.append((int(y),g['hs']-g['as'],l['sp'],a/(a+b)))
    return G
corre('NFL',arch(sys.argv[1]+'/datos-nfl.json',2020),13.5,np.arange(10.5,14.1,.25))
