import json,gzip,math,numpy as np
from math import erf
from statistics import NormalDist
ND=NormalDist()
Phi=np.vectorize(lambda z:0.5*(1+erf(z/math.sqrt(2))))
F={x['id']:x for x in json.load(open('/tmp/viv/fnba.json'))}
imp=lambda a:100/(a+100) if a>0 else -a/(-a+100)
G=[]
for sk in(2023,2024,2025):
    for g in json.load(gzip.open(f'/tmp/us/nba-{sk}.json.gz')):
        f=F[g['id']]
        if f.get('mlH') is None or f.get('mlA') is None or f.get('total') is None: continue
        a,b=imp(f['mlH']),imp(f['mlA']);g['p']=a/(a+b);g['T']=f['total'];g['sp']=f.get('spread');G.append(g)
print('juegos con linea',len(G),[sum(g['sk']==s for g in G) for s in(2023,2024,2025)])
def at(g,t):
    h=a=0
    for s in g['s']:
        if s[0]<=t:h,a=s[1],s[2]
        else:break
    return h,a
TS=[0,360,720,1080,1440,1800,2160,2400,2520,2640,2760,2820]
D={t:np.array([(g['p'],g['T'],*at(g,t),g['hs'],g['as'],g['sk'],-(g['sp'] if g['sp'] is not None else np.nan)) for g in G]) for t in TS}
def wp(d,p,r,s,a,c,k=1.0):
    mu=13.0*np.array([ND.inv_cdf(min(max(x,.02),.98)) for x in p]);return Phi((d+a*mu*r)/(s*np.sqrt(r**k+c)))
import itertools
def ll(q,y):q=np.clip(q,.002,.998);return -(y*np.log(q)+(1-y)*np.log(1-q)).mean()
best=None
mus={t:13.0*np.array([ND.inv_cdf(min(max(x,.02),.98)) for x in D[t][:,0]]) for t in TS}
def loss(par,mask):
    s,a,c=par;L=0
    for t in TS[1:]:
        X=D[t];m=mask(X);r=1-t/2880;q=Phi((X[m,2]-X[m,3]+a*mus[t][m]*r)/(s*np.sqrt(r+c)));L+=ll(q,(X[m,4]>X[m,5])*1.)
    return L/len(TS[1:])
tr=lambda X:X[:,6]<2025;te=lambda X:X[:,6]==2025
for s in(11,11.5,12,12.5,13,13.5,14):
    for a in(.9,1,1.1):
        for c in(0,.003,.006,.01,.015):
            l=loss((s,a,c),tr)
            if best is None or l<best[0]:best=(l,(s,a,c))
print('ajuste',best,'prueba',loss(best[1],te))
s,a,c=best[1]
for t in TS:
    X=D[t];m=te(X);r=1-t/2880;q=Phi((X[m,2]-X[m,3]+a*mus[t][m]*r)/(s*np.sqrt(r+c)));y=(X[m,4]>X[m,5])*1.;pre=X[m,0]
    f=np.maximum(q,1-q);ok=((q>.5)==(y>.5));cal=' '.join(f'{lo}s:{100*f[(f>=lo/100)&(f<lo/100+.1)].mean():.0f}→{100*ok[(f>=lo/100)&(f<lo/100+.1)].mean():.0f}({((f>=lo/100)&(f<lo/100+.1)).sum()})' for lo in(50,60,70,80,90) if((f>=lo/100)&(f<lo/100+.1)).sum())
    print(f'min {t/60:.0f} n={m.sum()} acierta {100*ok.mean():.0f}% (antes {100*((pre>.5)==(y>.5)).mean():.0f}%) perdida {ll(q,y):.3f} antes {ll(pre,y):.3f} | {cal}')
print('\n== favorito perdiendo (3 temporadas)')
for t in(720,1440,2160,2520):
    X=D[t];r=1-t/2880;q=Phi((X[:,2]-X[:,3]+a*mus[t]*r)/(s*np.sqrt(r+c)));fl=X[:,0]>=.5;pf=np.where(fl,X[:,0],1-X[:,0]);d=np.where(fl,1,-1)*(X[:,2]-X[:,3]);w=np.where(fl,X[:,4]>X[:,5],X[:,4]<X[:,5]);qf=np.where(fl,q,1-q)
    for lo,hi in((.6,.7),(.7,1)):
        for d0,d1 in((1,5),(6,10),(11,15),(16,25)):
            m=(pf>=lo)&(pf<hi)&(d<=-d0)&(d>=-d1)
            if m.sum()>25:print(f'  min {t//60} fav {int(lo*100)}+ abajo {d0}-{d1}: n={m.sum()} gano {100*w[m].mean():.0f}% reloj {100*qf[m].mean():.0f}%')
# totales
print('\n== totales: puntos que faltan = b0*T*r + b1*desvio')
for t in TS[1:]:
    X=D[t];r=1-t/2880;cur=X[:,2]+X[:,3];rem=X[:,4]+X[:,5]-cur;dev=cur-X[:,1]*(1-r);ab=np.abs(X[:,2]-X[:,3]);m=tr(X);A=np.c_[X[:,1]*r,dev,ab,np.ones(len(X))];b,*_=np.linalg.lstsq(A[m],rem[m],rcond=None);pr=A@b;n=te(X);e=rem[n]-pr[n];e0=rem[n]-X[n,1]*r
    q=1-Phi((X[n,1]-cur[n]-pr[n])/ (np.std(rem[m]-pr[m])));y=(X[n,4]+X[n,5]>X[n,1]);k=X[n,4]+X[n,5]!=X[n,1]
    se=np.sqrt(np.diag(np.linalg.inv(A[m].T@A[m]))*np.var(rem[m]-pr[m]));print(f'min {t/60:.0f} T {b[0]:.3f} desvio {b[1]:+.3f} (z {b[1]/se[1]:.1f}) ventaja {b[2]:+.3f} (z {b[2]/se[2]:.1f}) cte {b[3]:+.1f} | sd {np.std(rem[m]-pr[m]):.1f} | prueba rmse {e.std():.2f} sin ajuste {e0.std():.2f} | Mas linea de antes acierta {100*((q>.5)==y)[k].mean():.0f}%')
# señales
print('\n== señales sobre el margen que falta (local)')
for t in(720,1440,1800,2160,2520):
    X=D[t];r=1-t/2880;d=X[:,2]-X[:,3];fin=X[:,4]-X[:,5]-d
    run=[];hot=[];
    for g in G:
        h,a0=at(g,t);h1,a1=at(g,t-240);run.append((h-h1)-(a0-a1))
        z=[0,0]
        for x in g['t']:
            if x[0]<=t and x[2]==3 and x[1]>=0:z[x[1]]+=3*(x[3]-.36)
        hot.append(z[0]-z[1])
    run=np.array(run,float);hot=np.array(hot);A=np.c_[mus[t]*r,d,run,hot,np.ones(len(d))];b,*_=np.linalg.lstsq(A,fin,rcond=None);res=fin-A@b;se=np.sqrt(np.diag(np.linalg.inv(A.T@A))*res.var());print(f'min {t//60} fuerza {b[0]:.2f} ventaja {b[1]:+.3f} z {b[1]/se[1]:.1f} | racha 4 min {b[2]:+.3f} z {b[2]/se[2]:.1f} | triples calientes {b[3]:+.3f} z {b[3]/se[3]:.1f}')
