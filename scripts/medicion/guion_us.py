# ¿Cuánto le queda a cada equipo tras el 1.er periodo (NHL) o al descanso (NFL)? P = Phi(a*probit(precio) + b*ventaja). Se ajusta en temporadas viejas y se prueba en las nuevas.
# Uso: python3 scripts/medicion/guion_us.py carpeta. Carpeta: h_nfl.json y h_nhl.json (rama datos-nhl-nfl: datos-nfl.json y datos-nhl.json) y ls.json = {dep: {id de ESPN: [periodos local, periodos visita, final local, final visita]}} (scoreboard de ESPN)
import json,math,sys,os
os.chdir(sys.argv[1])
import numpy as np
from scipy.stats import norm
from scipy.optimize import minimize
ls=json.load(open('ls.json'));am=lambda x:(100/(x+100) if x>0 else -x/(-x+100))
def filas(d):
    j=json.load(open('h_%s.json'%d));o=[]
    for y,t in j['temps'].items():
        for g in t['juegos']:
            l=(g.get('linea') or {}).get('ml');s=ls[d].get(g['id'])
            if not g['done'] or g['skip'] or not l or None in l or not s or s[2]==s[3]:continue
            n=2 if d=='nfl' else 1
            if len(s[0])<n or len(s[1])<n:continue
            a,b=am(l[0]),am(l[1]);o.append((int(y),a/(a+b),sum(s[0][:n])-sum(s[1][:n]),s[2]>s[3]))
    return o
for d,corte,ds in(('nfl',2022,(0,3,7,10,14)),('nhl',2025,(0,1,2,3))):
    F=np.array(filas(d),float);tr=F[F[:,0]<corte];te=F[F[:,0]>=corte];print(d,len(tr),len(te))
    def P(w,X):return np.clip(norm.cdf(w[0]*norm.ppf(np.clip(X[:,1],.02,.98))+w[1]*X[:,2]),1e-4,1-1e-4)
    def ll(w,X):p=P(w,X);return -np.mean(np.where(X[:,3]>0,np.log(p),np.log(1-p)))
    w=minimize(ll,[.7,.1],args=(tr,),method='Nelder-Mead').x;w2=minimize(ll,[.7,.1],args=(te,),method='Nelder-Mead').x;wt=minimize(ll,[.7,.1],args=(F,),method='Nelder-Mead').x
    print('viejas',w.round(4),'nuevas',w2.round(4),'todas',wt.round(4),'brier prueba',round(float(np.mean((P(w,te)-te[:,3])**2)),4),'solo precio',round(float(np.mean((te[:,1]-te[:,3])**2)),4))
    # desde el favorito, en la prueba
    fav=te.copy();m=fav[:,1]<.5;fav[m,1]=1-fav[m,1];fav[m,2]*=-1;fav[m,3]=1-fav[m,3]
    for k in sorted({-x for x in ds}|set(ds)):
        s=fav[fav[:,2]==k]
        if len(s)>=25:p=P(w,s).mean();y=s[:,3].mean();print(' favorito',f'{k:+d}','n',len(s),'dice %.1f pasó %.1f z %.1f'%(100*p,100*y,(y-p)/math.sqrt(p*(1-p)/len(s))))
