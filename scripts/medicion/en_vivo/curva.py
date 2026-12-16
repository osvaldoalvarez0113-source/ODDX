import json,math,numpy as np,itertools
P=json.load(open('p2.json'));P.sort(key=lambda o:o['ts'])
allg=np.array([g[0] for o in P for g in o['g']])
K=[0,5,10,15,20,25,30,35,40,44.99,45.005,50,55,60,65,70,75,80,85,89.99]
print({k:round(float((allg>k).mean()),3) for k in K})
# ajuste: tasa lineal por tiempo + descuento
M=[o for o in P if o.get('l')];A=M[::2];B=M[1::2]
def pois(l,n=10): return np.array([math.exp(-l)*l**k/math.factorial(k) for k in range(n)])
def res(d,la,lb):
    m=np.outer(pois(la),pois(lb));i,j=np.indices(m.shape);x=i-j+d;return m[x>0].sum(),m[x==0].sum(),m[x<0].sum()
def ev(S,mp,r10,r11,G):
    rem=lambda t:(G>t).mean();ll=0;n=0;ll2=0
    for o in S:
        for t in(15,30,45.005,60,75):
            s=[0,0]
            for g in o['g']:
                if g[0]<=t:s[g[1]]+=1
            r=rem(t);la,lb=o['l'][0]*r,o['l'][1]*r;d=s[0]-s[1]
            if d<0:la*=mp;lb*=(2-mp) if mp>1 else 1
            if d>0:lb*=mp;la*=(2-mp) if mp>1 else 1
            for x in o['r']:
                if x[0]<=t:
                    if x[1]==0:la*=r10;lb*=r11
                    else:lb*=r10;la*=r11
            q=res(d,la,lb);v=o['f'][0]-o['f'][1];y=0 if v>0 else 1 if v==0 else 2
            ll-=math.log(max(q[y],1e-9));n+=1
            T=sum(o['f'])-sum(s);p=1-pois(la+lb)[:2].sum();ll2-=math.log(max(p if T>1 else 1-p,1e-9))
    return ll/n,ll2/n
for nom,G in(('curva de todos',allg),):
    for mp in(1,1.05,1.1,1.15,1.2,1.25):print('perdiendo x',mp,'A %.4f %.4f B %.4f %.4f'%(*ev(A,mp,.55,1.4,G),*ev(B,mp,.55,1.4,G)))
    for r in((1,1),(.67,1.25),(.55,1.4),(.37,1.57)):print('roja',r,'A %.4f %.4f B %.4f %.4f'%(*ev(A,1,*r,G),*ev(B,1,*r,G)))
