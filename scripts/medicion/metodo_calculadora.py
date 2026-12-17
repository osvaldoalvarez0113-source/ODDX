# ¿Se cumplen los % de la Calculadora de valor? Cada jugada (ganador, goles, combinadas…) sacada de la línea de cierre, contra lo que pasó.
# partidos.json: cinco ligas europeas con marcador (gh, ga), % de cierre ya sin margen (mk = local, empate, visita) y % del Más de 2.5 (ou). 12,911 partidos traen las dos cosas.
# Resultado (17-dic-2026): error medio de 1 a 2.5 puntos por jugada; por tramos 75-85% acertó 81, 65-75% 71, 55-65% 60, 45-55% 50, 35-45% 40. «Gana por 2 o más» decía 59% y pasó 54%.
import json,sys,numpy as np
from math import factorial
P=[x for x in json.load(open(sys.argv[1] if len(sys.argv)>1 else 'partidos.json')) if x['mk'] and x.get('ou')]
K=np.arange(11);fac=np.array([factorial(k) for k in K],float);RHO=-.06
def mat(l,m):
    a=np.exp(-l)*l**K/fac;b=np.exp(-m)*m**K/fac;M=np.outer(a,b);M[0,0]*=1-l*m*RHO;M[0,1]*=1+l*RHO;M[1,0]*=1+m*RHO;M[1,1]*=1-RHO;return M/M.sum()
H,A=np.meshgrid(K,K,indexing='ij')
F={'L':H>A,'E':H==A,'V':H<A,'o15':H+A>1,'o25':H+A>2,'o35':H+A>3,'o45':H+A>4,'btts':(H>0)&(A>0),'L2':H-A>=2,'V2':A-H>=2,'L3':H-A>=3,'Lcero':(H>A)&(A==0),'Vcero':(A>H)&(H==0),'L_o15':(H>A)&(H+A>1),'V_o15':(A>H)&(H+A>1),'L_o25':(H>A)&(H+A>2),'V_o25':(A>H)&(H+A>2),'L_u45':(H>A)&(H+A<5),'V_u45':(A>H)&(H+A<5),'L_u35':(H>A)&(H+A<4),'V_u35':(A>H)&(H+A<4),'L_btts':(H>A)&(A>0),'V_btts':(A>H)&(H>0),'h05':H>0,'h15':H>1,'h25':H>2,'a05':A>0,'a15':A>1,'a25':A>2,'1X':H>=A,'X2':H<=A}
g=np.arange(.2,4.01,.04);G=[(l,m) for l in g for m in g];T=np.array([[ (M:=mat(l,m))[F['L']].sum(),M[F['E']].sum(),M[F['V']].sum(),M[F['o25']].sum()] for l,m in G]);ALL={k:np.array([mat(l,m)[f].sum() for l,m in G]) for k,f in F.items()}
idx=[int(np.argmin(((T-np.array([*x['mk'],x['ou']]))**2).sum(1))) for x in P]
gh=np.array([x['gh'] for x in P]);ga=np.array([x['ga'] for x in P])
print('jugada       dice   paso   n | error tipico por tramos')
for k,f in F.items():
    p=ALL[k][idx];y=np.array([f[min(a,10),min(b,10)] for a,b in zip(gh,ga)]);q=np.quantile(p,np.linspace(0,1,11));e=[abs(p[(p>=q[i])&(p<=q[i+1])].mean()-y[(p>=q[i])&(p<=q[i+1])].mean()) for i in range(10)]
    print(f'{k:8s} {p.mean():.3f} {y.mean():.3f} dif {100*(y.mean()-p.mean()):+.1f} | por decimos {100*np.mean(e):.1f} max {100*max(e):.1f}')
print('\n=== por tramo')
h=np.minimum(gh,10);a=np.minimum(ga,10);T=[(.2,.35),(.35,.45),(.45,.55),(.55,.65),(.65,.75),(.75,.85),(.85,.97)]
GR={'ganador':['L','E','V'],'doble oportunidad':['1X','X2'],'por 2 o mas':['L2','V2'],'mas/menos goles':['o15','o25','o35','o45'],'ambos anotan':['btts'],'goles de un equipo':['h05','h15','a05','a15'],'combinadas':['L_o15','V_o15','L_o25','V_o25','L_u45','V_u45','L_btts','V_btts','Lcero','Vcero']}
tot={t:[0,0,0.] for t in T}
for g_,ks in GR.items():
    o=f'{g_:20s}'
    for t in T:
        n=w=0;s=0.
        for k in ks:
            p=ALL[k][idx];y=F[k][h,a]
            for q,z in ((p,y),(1-p,~y)) if g_ in('mas/menos goles','ambos anotan') else ((p,y),):
                m=(q>=t[0])&(q<t[1]);n+=m.sum();w+=z[m].sum();s+=q[m].sum()
        tot[t][0]+=n;tot[t][1]+=w;tot[t][2]+=s
        o+=f' | {t[0]:.0%}-{t[1]:.0%} ' + (f'{s/n:.1%}->{w/n:.1%} ({n})' if n>=300 else '--')
    print(o)
print({f'{t[0]}-{t[1]}':(round(v[2]/v[0],3),round(v[1]/v[0],3),v[0]) for t,v in tot.items()})
# la mas probable de cada partido con cuota justa entre -233 y -122 (55-70%)
import itertools
ks=['L','V','o15','o25','o35','btts','h15','a15','h05','a05','L_o15','V_o15','L_u45','V_u45']
for lo,hi in((.55,.60),(.60,.65),(.65,.70),(.70,.75),(.75,.80)):
    B=np.full(len(idx),-1.);W=np.zeros(len(idx),bool)
    for k in ks:
        p=ALL[k][idx];y=F[k][h,a];m=(p>=lo)&(p<hi)&(p>B);B[m]=p[m];W[m]=y[m]
    m=B>0;print('mejor jugada del partido entre',lo,hi,m.sum(),'dice',B[m].mean().round(3),'paso',W[m].mean().round(3))
