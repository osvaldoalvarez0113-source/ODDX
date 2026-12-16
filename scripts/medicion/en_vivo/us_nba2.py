exec(open('us_nba.py').read().split("import itertools")[0].replace("print('juegos con linea'","0 and print('juegos con linea'"))
def ll(q,y):q=np.clip(q,.002,.998);return -(y*np.log(q)+(1-y)*np.log(1-q)).mean()
TS=[0,180,360,540,720,1080,1440,1800,2160,2340,2520,2640,2700,2760,2790,2820,2850,2865]
D={t:np.array([(g['p'],g['T'],*at(g,t),g['hs'],g['as'],g['sk']) for g in G]) for t in TS}
mu=13.0*np.array([ND.inv_cdf(min(max(g['p'],.02),.98)) for g in G]);sk=np.array([g['sk'] for g in G])
pdf=lambda z:np.exp(-z*z/2)/math.sqrt(2*math.pi)
def probit(X,y,it=60,ridge=1e-4):
    b=np.zeros(X.shape[1]);b[0]=.07
    for _ in range(it):
        z=X@b;P=np.clip(Phi(z),1e-5,1-1e-5);f=pdf(z);w=f*f/(P*(1-P));g=X.T@((y-P)*f/(P*(1-P)))-ridge*b;H=(X*w[:,None]).T@X+ridge*np.eye(len(b));s=np.linalg.solve(H,g);b+=np.clip(s,-.2,.2)
    return b
def fit(mask):
    T={}
    for t in TS:
        X=D[t];d=X[:,2]-X[:,3];y=(X[:,4]>X[:,5])*1.;b=probit(np.c_[mu,d][mask],y[mask]);rem=X[:,4]+X[:,5]-X[:,2]-X[:,3];A=np.c_[np.ones(len(d)),X[:,1]-225,np.abs(d)];c,*_=np.linalg.lstsq(A[mask],rem[mask],rcond=None);sd=(rem-A@c)[mask].std()
        fm=X[:,4]-X[:,5]-d;B=np.c_[mu,d];e,*_=np.linalg.lstsq(B[mask],fm[mask],rcond=None);sm=(fm-B@e)[mask].std();T[t]=[*b,*c,sd,*e,sm]
    return T
tr=fit(sk<2025);n=sk==2025
print('PRUEBA 2025-26 (ajustado con 2023-25)')
for t in TS:
    X=D[t];d=X[:,2]-X[:,3];b=tr[t];q=Phi(b[0]*mu+b[1]*d)[n];y=(X[n,4]>X[n,5])*1.;pre=X[n,0];f=np.maximum(q,1-q);ok=(q>.5)==(y>.5)
    rem=X[:,4]+X[:,5]-X[:,2]-X[:,3];pr=b[2]+b[3]*(X[:,1]-225)+b[4]*np.abs(d);o=1-Phi((X[:,1]-X[:,2]-X[:,3]-pr)/b[5]);yo=(X[:,4]+X[:,5]>X[:,1]);k=n&(X[:,4]+X[:,5]!=X[:,1])
    print(f'{t//60}:{t%60:02d} acierta {100*ok.mean():.0f}% perdida {ll(q,y):.3f} (antes {ll(pre,y):.3f}) |',' '.join(f'{lo}s {100*f[m].mean():.0f}→{100*ok[m].mean():.0f} ({m.sum()})' for lo in(50,60,70,80,90) for m in[(f>=lo/100)&(f<lo/100+.1)] if m.sum()>9),f'| total {100*((o>.5)==yo)[k].mean():.0f}%')
al=fit(sk>0);print('\nTABLA');[print([t]+[round(float(x),4) for x in al[t]]) for t in TS];json.dump({str(t):[round(float(x),4) for x in al[t]] for t in TS},open('/tmp/us/tabla_nba.json','w'))
# temporada actual (fuera de todo)
L={g['id']:g for g in json.load(open('/tmp/viv/cnba.json'))['temps']['2026']['juegos'] if g.get('linea') and g['linea'].get('ml')}
import glob,re
res={t:[] for t in(720,1440,2160,2520)}
for p in glob.glob('/tmp/h/datos/nba/*.gz'):
    j=json.load(gzip.open(p));g=L.get(j['cab']['id'])
    if not g or None in g['linea']['ml']:continue
    a,b=map(imp,g['linea']['ml']);pp=a/(a+b);m=13*ND.inv_cdf(pp);s=[]
    for q in j['jugadas']:
        if q['per'] and q['clk']:
            c=q['clk'].split(':');v=float(c[0])*60+float(c[1]) if len(c)==2 else float(c[0]);t=q['per']*720-v if q['per']<=4 else 2880+(q['per']-4)*300-v;s.append((t,int(q['hs'] or 0),int(q['as'] or 0)))
    for t in res:
        h=w=0
        for x in s:
            if x[0]<=t:h,w=max(h,x[1]),max(w,x[2])
        b_=al[t];res[t].append((float(Phi(b_[0]*m+b_[1]*(h-w))),g['hs']>g['as'],pp,g['hs']+g['as'],g['linea'].get('tot'),h+w,abs(h-w)))
print('\nTEMPORADA ACTUAL');
for t,r in res.items():
    r=[x for x in r];q=np.array([x[0] for x in r]);y=np.array([x[1] for x in r])*1.;pre=np.array([x[2] for x in r]);f=np.maximum(q,1-q);ok=(q>.5)==(y>.5);print(t//60,'n',len(r),f'acierta {100*ok.mean():.0f}% antes {100*((pre>.5)==(y>.5)).mean():.0f}% perdida {ll(q,y):.3f} antes {ll(pre,y):.3f}',' '.join(f'{lo}s {100*f[m].mean():.0f}→{100*ok[m].mean():.0f} ({m.sum()})' for lo in(50,60,70,80,90) for m in[(f>=lo/100)&(f<lo/100+.1)] if m.sum()>9))
# favorito perdiendo con la tabla nueva
print('\nFAVORITO PERDIENDO, reloj corregido')
for t in(720,1440,2160,2520):
    X=D[t];d=X[:,2]-X[:,3];b=al[t];q=Phi(b[0]*mu+b[1]*d);fl=X[:,0]>=.5;pf=np.where(fl,X[:,0],1-X[:,0]);dd=np.where(fl,d,-d);w=np.where(fl,X[:,4]>X[:,5],X[:,4]<X[:,5]);qf=np.where(fl,q,1-q)
    for lo,hi in((.6,.7),(.7,1)):
        print(f' min {t//60} fav {int(lo*100)}+:',' | '.join(f'abajo {a}-{b2}: {100*w[m].mean():.0f}% reloj {100*qf[m].mean():.0f}% ({m.sum()})' for a,b2 in((1,5),(6,10),(11,15),(16,25)) for m in[(pf>=lo)&(pf<hi)&(dd<=-a)&(dd>=-b2)]))
