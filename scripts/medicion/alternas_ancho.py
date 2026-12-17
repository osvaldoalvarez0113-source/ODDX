# ¿Por qué las líneas alternas pegan más de lo que dicen? Ancho real del margen y del total alrededor de la línea (NBA y NFL, 17-dic-2026).
# Uso: python3 -I scripts/medicion/alternas_ancho.py <carpeta>   con filas_nba.json (rama resultados-nba-6t) y datos-nfl.json (datos-nhl-nfl)
# Se ajusta el ancho en una mitad de las temporadas y se prueba en la otra. Pasa si baja la pérdida en las dos mitades y en la mayoría de las temporadas.
import json, sys, numpy as np
from math import erf, sqrt
P=np.vectorize(lambda x:.5*(1+erf(x/sqrt(2))))
ll=lambda p,y:-(y*np.log(np.clip(p,1e-4,1))+(1-y)*np.log(np.clip(1-p,1e-4,1)))
def am(a): return 100/(a+100) if a>0 else -a/(100-a)
def correr(n,sk,marg,sp,tot,T,pH,pO,kH,kT,s0H,s0T):
    from statistics import NormalDist as N
    q=np.array([N().inv_cdf(min(max(p,.02),.98)) for p in pH]);qo=np.array([N().inv_cdf(min(max(p,.02),.98)) for p in pO])
    S=sorted(set(sk));mid=S[len(S)//2]
    dog=np.where(sp<0,-1,1);l2=sp+kH*dog;r=marg+l2;k=r!=0
    yH=np.where(sp<0,r<0,r>0).astype(float)
    def fH(s): mu=-sp+s*q; h=1-P((-l2-mu)/s); return np.where(sp<0,1-h,h)
    up=pO>=.5;L2=np.where(up,T-kT,T+kT);rt=tot-L2;kt=rt!=0;yT=np.where(up,rt>0,rt<0).astype(float)
    def fT(s): mu=T+s*qo; o=1-P((L2-mu)/s); return np.where(up,o,1-o)
    for nom,f,y,kk,s0,rng in((f'{n} hándicap +{kH}',fH,yH,k,s0H,np.arange(8,16.1,.25)),(f'{n} total ∓{kT}',fT,yT,kt,s0T,np.arange(10,24.1,.25))):
        A=kk&(sk<mid);B=kk&(sk>=mid);best=lambda m:min(rng,key=lambda s:ll(f(s)[m],y[m]).sum())
        a,b=best(A),best(B);base=ll(f(s0),y)
        d=lambda s,m:1000*(ll(f(s),y)-base)[m]
        j=np.r_[d(a,B),d(b,A)];z=j.mean()/(j.std(ddof=1)/sqrt(len(j)))
        cv=np.where(sk<mid,f(b),f(a));t=best(kk)
        print(f'{nom:20s} n {kk.sum()} | pega {100*y[kk].mean():.1f}% | hoy (ancho ~{np.mean(s0):.1f}) dice {100*f(s0)[kk].mean():.1f}% | ancho por mitades {a} y {b}, todas {t} → dice {100*cv[kk].mean():.1f}% | pérdida {d(a,B).mean():+.2f} / {d(b,A).mean():+.2f} (z {z:+.1f}), mejor en {sum((ll(cv,y)-base)[kk&(sk==s)].mean()<0 for s in S)}/{len(S)} | por temporada pega '+' '.join(f'{100*y[kk&(sk==s)].mean():.0f}' for s in S))
        # según el tamaño de la línea
        if 'hánd' in nom:
            for lo,hi in((0,3.1),(3.1,7.1),(7.1,40)):
                m=kk&(abs(sp)>=lo)&(abs(sp)<hi);print(f'     línea {lo:g}-{hi:g}: {m.sum()} pega {100*y[m].mean():.1f} hoy {100*f(s0)[m].mean():.1f} nuevo {100*cv[m].mean():.1f}')
F=[f for f in json.load(open(sys.argv[1]+'/filas_nba.json')) if f.get('spread') and f.get('total') and 'Live' not in(f.get('prov')or'') and f.get('ty')==2]
a=lambda g:np.array([g(f) for f in F],float)
h=np.full(len(F),.5)
correr('NBA',a(lambda f:f['sk']),a(lambda f:f['mar']),a(lambda f:f['spread']),a(lambda f:f['tot']),a(lambda f:f['total']),h,h,6,7,a(lambda f:f['V0']['sM']),a(lambda f:f['V0']['sT']))
C=json.load(open(sys.argv[1]+'/datos-nfl.json'));G=[]
for y,t in C['temps'].items():
    for g in t['juegos']:
        l=g.get('linea')
        if int(y)>=2020 and l and g.get('done') and not g.get('skip') and g['ty']==2 and l.get('sp') and 33<=l['tot']<=62 and 'ive' not in l['prov'] and all(l['spOdds']) and all(l['ou']): G.append((int(y),g['hs']-g['as'],l['sp'],g['hs']+g['as'],l['tot'],am(l['spOdds'][0])/(am(l['spOdds'][0])+am(l['spOdds'][1])),am(l['ou'][0])/(am(l['ou'][0])+am(l['ou'][1]))))
X=np.array(G,float);print('NFL juegos',len(X),'desvío real margen',round(np.std(X[:,1]+X[:,2]),2),'total',round(np.std(X[:,3]-X[:,4]),2))
print('NBA desvío real margen',round(np.std(a(lambda f:f['mar'])+a(lambda f:f['spread'])),2),'total',round(np.std(a(lambda f:f['tot'])-a(lambda f:f['total'])),2))
correr('NFL',*X.T,7,6,np.full(len(X),13.5),np.full(len(X),13.5))
