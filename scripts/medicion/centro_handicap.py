# Centro del margen en NBA y NFL: la línea del hándicap, el precio del ganador o la mitad de cada uno. docs/MEDICION-CENTRO-HANDICAP-2026-12.md
# Uso: python3 -I scripts/medicion/centro_handicap.py <carpeta> con filas_nba.json (rama resultados-nba-6t), datos-nfl.json (datos-nhl-nfl), cierres-nba.json y cierres-nfl.json (cierres)
import json,sys,numpy as np
from math import erf,sqrt
from statistics import NormalDist
I=NormalDist().inv_cdf; Ph=np.vectorize(lambda x:.5*(1+erf(x/sqrt(2))))
imp=lambda a:100/(a+100) if a>0 else -a/(100-a)
def ll(p,y): p=np.clip(p,1e-4,1-1e-4); return -np.where(y,np.log(p),np.log(1-p))
def run(nom,G,s):
    # G: (temp, margen, centro linea, centro jugo|None, pML)
    G=[g for g in G if .02<g[4]<.98]
    sk=np.array([g[0] for g in G]); K=np.arange(-24.5,25,1)
    mg=np.array([g[1] for g in G],float); A=np.array([g[2] for g in G],float)
    J=np.array([g[3] if g[3] is not None else np.nan for g in G]); 
    ml=np.array([s*I(g[4]) for g in G]); 
    P0=1-Ph((K[None]-A[:,None])/s); U=(np.maximum(P0,1-P0)>=.55)&(np.maximum(P0,1-P0)<=.85); Y=mg[:,None]>K[None]
    def loss(mu): 
        P=1-Ph((K[None]-mu[:,None])/s); L=np.where(U,ll(P,Y),0); return L.sum(1)/np.maximum(U.sum(1),1)
    b=loss(A)
    C={'jugo':J if not np.isnan(J).any() else None,'solo ML':ml}
    for w in(.25,.5,.75): C['%.0f%% ML'%(w*100)]=(1-w)*A+w*ml
    print(nom,len(G),'desacuerdo medio |ML-linea| pts',round(np.abs(ml-A).mean(),2),'p95',round(np.quantile(np.abs(ml-A),.95),2),'sesgo favorito',round(np.mean((ml-A)*np.sign(A)),2))
    for k,mu in C.items():
        if mu is None: continue
        d=(loss(mu)-b)*1000; print('  ',k,'dif milesimas',round(d.mean(),3),'z',round(d.mean()/(d.std(ddof=1)/sqrt(len(d))),2),'temporadas mejor',sum(d[sk==t].mean()<0 for t in set(sk)),'/',len(set(sk)))
    # los juegos donde no cuadran: quien tiene razon
    for lo,hi in((1,2),(2,9)):
        q=(np.abs(ml-A)>=lo)&(np.abs(ml-A)<hi); d0=loss(A)[q];d1=loss(ml)[q]; d=(d1-d0)*1000
        if q.sum()>30: print('   se apartan %d-%d pts: %d juegos, ML menos linea %.2f z %.2f; margen real-linea en direccion del ML %.2f'%(lo,hi,q.sum(),d.mean(),d.mean()/(d.std(ddof=1)/sqrt(q.sum())),np.mean((mg-A)[q]*np.sign((ml-A)[q]))))
    # jugadas de la app 65-75 por lado
F=[f for f in json.load(open(sys.argv[1]+'/filas_nba.json')) if f.get('spread') and f.get('mlH') and f.get('mlA') and 'Live' not in(f.get('prov')or'') and f.get('ty')==2]
def pm(h,a): x,y=imp(h),imp(a); return x/(x+y)
run('NBA',[(f['sk'],f['mar'],-f['spread'],None,pm(f['mlH'],f['mlA'])) for f in F],12.75)
def arch(p,desde,s):
    G=[]
    for y,t in json.load(open(p))['temps'].items():
        for g in t['juegos']:
            l=g.get('linea')
            if int(y)>=desde and l and g.get('done') and not g.get('skip') and g['ty']==2 and l.get('sp') and 'ive' not in l['prov'] and l.get('spOdds') and all(l['spOdds']) and l.get('ml') and all(l['ml']):
                pc=pm(*l['spOdds']); G.append((int(y),g['hs']-g['as'],-l['sp'],-l['sp']+s*I(min(max(pc,.05),.95)),pm(*l['ml'])))
    return G
run('NFL',arch(sys.argv[1]+'/datos-nfl.json',2020,11.75),11.75)
run('NBA 26-27',arch(sys.argv[1]+'/cierres-nba.json',2026,12.75),12.75)
run('NFL 26',arch(sys.argv[1]+'/cierres-nfl.json',2026,11.75),11.75)
print('--- sesgo de escoger: lineas 60-80% segun la linea, donde el ML dice 2+ puntos menos')
def sel(nom,G,s,ex=.02):
    a=[];b=[];c=[];y=[];n=set()
    for i,g in enumerate(G):
        if not .02<g[4]<.98: continue
        ml=s*I(g[4])
        for k in np.arange(-24.5,25,1):
            p=.5*(1-erf((k-g[2])/s/sqrt(2))); q=.5*(1-erf((k-ml)/s/sqrt(2))); yy=g[1]>k
            if p<.5: p,q,yy=1-p,1-q,not yy
            if .6<=p<=.8 and p-q>=ex: a.append(p);b.append(q);y.append(yy);n.add(i)
    print(nom,'juegos',len(n),'lineas',len(a),'dice linea %.1f · dice ML %.1f · mitad %.1f · pasa %.1f'%(100*np.mean(a),100*np.mean(b),50*(np.mean(a)+np.mean(b)),100*np.mean(y)))
GN=[(f['sk'],f['mar'],-f['spread'],None,pm(f['mlH'],f['mlA'])) for f in F]+arch(sys.argv[1]+'/cierres-nba.json',2026,12.75)
for e in(.02,.04): sel('NBA',GN,12.75,e); sel('NFL',arch(sys.argv[1]+'/datos-nfl.json',2020,11.75),11.75,e)
