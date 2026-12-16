import json,math,numpy as np
P=json.load(open('p2.json'));allg=np.array([g[0] for o in P for g in o['g']]);rem=lambda t:(allg>t).mean()
def pois(l,n=12): return np.array([math.exp(-l)*l**k/math.factorial(k) for k in range(n)])
def res(d,la,lb):
    m=np.outer(pois(la),pois(lb));i,j=np.indices(m.shape);x=i-j+d;return m[x>0].sum(),m[x==0].sum(),m[x<0].sum()
def ic(k,n):
    if not n:return''
    p=k/n;z=1.96;c=(p+z*z/2/n)/(1+z*z/n);h=z*math.sqrt(p*(1-p)/n+z*z/4/n/n)/(1+z*z/n);return f'[{100*(c-h):.0f}-{100*(c+h):.0f}]'
def st(o,f,t):
    a=sum(1 for g in o['g'] if g[1]==f and g[0]<=t);b=sum(1 for g in o['g'] if g[1]!=f and g[0]<=t)
    x=sum(s[7] for s in o['s'] if s[1]==f and s[0]<=t and not s[4])-sum(s[7] for s in o['s'] if s[1]!=f and s[0]<=t and not s[4])
    n=sum(1 if s[1]==f else -1 for s in o['s'] if s[0]<=t);return a,b,x,n
print('fav 50%+ perdiendo por 1 en el min t')
for t in(30,45.005,60,70):
  for nom,c in(('todos',lambda x,n:True),('dominando (tiros +4 o mas)',lambda x,n:n>=4),('sin dominar (tiros <+4)',lambda x,n:n<4)):
    n=w=d=0;e=ed=0
    for o in P:
        if not o['mk']:continue
        f=0 if o['mk'][0]>=o['mk'][2] else 1
        if o['mk'][0 if f==0 else 2]<.5 or any(r[0]<=t for r in o['r']):continue
        a,b,x,k=st(o,f,t)
        if a-b!=-1 or not c(x,k):continue
        r=rem(t);q=res(-1,o['l'][f]*r,o['l'][1-f]*r);n+=1;e+=q[0];ed+=q[1];v=o['f'][f]-o['f'][1-f];w+=v>0;d+=v==0
    if n:print(f' min {t:.0f} {nom}: n={n} gana {w} ({100*w/n:.0f}%) {ic(w,n)} esp {100*e/n:.0f}% | no pierde {100*(w+d)/n:.0f}% {ic(w+d,n)} esp {100*(e+ed)/n:.0f}%')
print('0-0 en el min t, favorito 60%+ gana al final')
for t in(30,45.005,60,70):
    n=w=0;e=0;pre=0
    for o in P:
        if not o['mk']:continue
        f=0 if o['mk'][0]>=o['mk'][2] else 1;p=o['mk'][0 if f==0 else 2]
        if p<.6 or any(r[0]<=t for r in o['r']):continue
        a,b,x,k=st(o,f,t)
        if a or b:continue
        r=rem(t);n+=1;pre+=p;e+=res(0,o['l'][f]*r,o['l'][1-f]*r)[0];w+=o['f'][f]>o['f'][1-f]
    print(f' min {t:.0f} n={n} previo {100*pre/n:.0f}% gana {100*w/n:.0f}% {ic(w,n)} esp {100*e/n:.0f}%')
# roja
A=B=EA=EB=0;n=0
for o in P:
    if len(o['r'])<1:continue
    r0=o['r'][0]
    if r0[0]>75:continue
    t,f=r0;fin=o['r'][1][0] if len(o['r'])>1 else 91;n+=1
    frac=rem(t)-(rem(fin) if fin<91 else 0)
    A+=sum(1 for g in o['g'] if g[1]==f and t<g[0]<=fin);B+=sum(1 for g in o['g'] if g[1]!=f and t<g[0]<=fin);EA+=o['l2'][f]*frac;EB+=o['l2'][1-f]*frac
print(f'roja antes del 75: n={n} | con 10 metio {A} esperaba {EA:.1f} (x{A/EA:.2f}) | el de 11 metio {B} esperaba {EB:.1f} (x{B/EB:.2f})')
# calibracion general del modelo reloj
import collections
for t in(30,45.005,60,70):
    S=collections.defaultdict(lambda:[0,0,0.]);ll=lb=0;N=0
    for o in P:
        if not o['mk'] or any(r[0]<=t for r in o['r']):continue
        a,b,x,k=st(o,0,t);r=rem(t);q=res(a-b,o['l'][0]*r,o['l'][1]*r);v=o['f'][0]-o['f'][1];y=0 if v>0 else 1 if v==0 else 2
        ll-=math.log(q[y]);lb-=math.log(o['mk'][y]);N+=1;i=int(np.argmax(q));s=S[min(9,int(q[i]*10))];s[0]+=1;s[1]+=i==y;s[2]+=q[i]
    print(f'reloj min {t:.0f} n={N} perdida {ll/N:.3f} (antes del juego {lb/N:.3f}) | acierta', f"{100*sum(s[1] for s in S.values())/N:.0f}%",'|',' '.join(f'{k*10}s: dice {100*s[2]/s[0]:.0f} pega {100*s[1]/s[0]:.0f} ({s[0]})' for k,s in sorted(S.items())))
