# Ancho de los puntos de CADA equipo en NBA y NFL (SDUS[dep][1] de calculadora.js). docs/MEDICION-ANCHO-EQUIPO-2026-12.md
# Uso: python3 -I scripts/medicion/ancho_equipo.py <carpeta> con filas_nba.json (rama resultados-nba-6t), datos-nfl.json (datos-nhl-nfl) y cierres-nba.json (cierres)
# Mismo centro que la app: (total ± margen)/2, con el margen a mitad entre la línea y el precio del ganador. El ancho de cada temporada se escoge con las otras.
import json,sys,numpy as np
from math import erf,sqrt
from statistics import NormalDist
D=sys.argv[1]+'/';I=NormalDist().inv_cdf;Ph=np.vectorize(lambda x:.5*(1+erf(x/sqrt(2))))
imp=lambda a:100/(a+100) if a>0 else -a/(100-a)
def pm(h,a): x,y=imp(h),imp(a);return x/(x+y)
def ll(p,y): p=np.clip(p,1e-4,1-1e-4);return -np.where(y,np.log(p),np.log(1-p))
def arch(f,desde):
    o=[]
    for y,t in json.load(open(D+f))['temps'].items():
        for g in t['juegos']:
            l=g.get('linea')
            if int(y)>=desde and l and g.get('done') and not g.get('skip') and g['ty']==2 and l.get('sp') and l.get('tot') and 'ive' not in l['prov'] and l.get('ml') and all(l['ml']): o.append((int(y),g['hs'],g['as'],-l['sp'],l['tot'],pm(*l['ml'])))
    return o
def T(nom,R,s,hoy,rng):
    R=[r for r in R if r[4] and .02<r[5]<.98];sk=np.array([r[0] for r in R]);H,V,A,to=(np.array([r[i] for r in R],float) for i in(1,2,3,4))
    mu=(A+np.array([s*I(r[5]) for r in R]))/2;K=np.arange(-15,16)
    def L(st):   # pérdida media por juego en las líneas de medio punto que la app usaría (55-85%)
        out=np.zeros(len(R));c=np.zeros(len(R))
        for sg,Z in((1,H),(-1,V)):
            e=(to+sg*mu)/2
            for k in K:
                X=np.floor(e)+k+.5;p0=1-Ph((X-e)/hoy);m=np.maximum(p0,1-p0);u=(m>=.55)&(m<=.85);out+=np.where(u,ll(1-Ph((X-e)/st),Z>X),0);c+=u
        return out/np.maximum(c,1)
    TT={round(float(a),2):L(a) for a in rng};b=L(hoy);S=sorted(set(sk));cv=np.zeros(len(R));ws=[]
    for t in S: w=min(TT,key=lambda a:TT[a][sk!=t].mean());ws.append(w);cv[sk==t]=TT[w][sk==t]
    d=(cv-b)*1000;best=min(TT,key=lambda a:TT[a].mean())
    print(nom,len(R),'juegos · antes',hoy,'mejor',best,'· escogido sin cada temporada',ws,'· milésimas %.2f z %.2f'%(d.mean(),d.mean()/(d.std(ddof=1)/len(d)**.5)),'· mejor en',sum(d[sk==t].mean()<0 for t in S),'de',len(S))
    e=np.concatenate([(to+mu)/2,(to-mu)/2]);Z=np.concatenate([H,V])
    for a,z in((.55,.65),(.65,.75),(.75,.85)):
        p=[];q=[];y=[]
        for k in K:
            X=np.floor(e)+k+.5
            for m in(1,-1):
                p0=1-Ph((X-e)/hoy);p1=1-Ph((X-e)/best);
                if m<0:p0,p1=1-p0,1-p1
                u=(p0>=a)&(p0<z);p+=list(p0[u]);q+=list(p1[u]);y+=list((Z>X if m>0 else Z<X)[u])
        print('   %.0f-%.0f%%: decía %.1f · nuevo %.1f · pasó %.1f'%(100*a,100*z,100*np.mean(p),100*np.mean(q),100*np.mean(y)))
F=[f for f in json.load(open(D+'filas_nba.json')) if f.get('spread') and f.get('mlH') and f.get('mlA') and 'Live' not in(f.get('prov')or'') and f.get('ty')==2]
T('NBA',[(f['sk'],(f['tot']+f['mar'])/2,(f['tot']-f['mar'])/2,-f['spread'],f.get('total'),pm(f['mlH'],f['mlA'])) for f in F]+arch('cierres-nba.json',2026),12.75,11.18,np.arange(9.6,12.6,.2))
T('NFL',arch('datos-nfl.json',2020),11.75,9.8,np.arange(8.2,11,.05))
