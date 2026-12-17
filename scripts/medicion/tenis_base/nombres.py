# nombre de ESPN -> nombre del archivo. Mismo algoritmo que buscador() en scripts/tenis_datos.js
import collections
def dist(a,b,tope=2):
    if abs(len(a)-len(b))>tope: return 9
    p=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        q=[i]
        for j,y in enumerate(b,1): q.append(min(p[j]+1,q[-1]+1,p[j-1]+(x!=y)))
        p=q
        if min(p)>tope: return 9
    return p[-1]
def buscador(claves):
    J=set(claves);comp={};orden={};ini=collections.defaultdict(list);tok=collections.defaultdict(list)
    for k in claves:
        p=k.split(' ');comp[''.join(p)]=k;orden[' '.join(sorted(p))]=k;ini[p[-1]+' '+k[:2]].append(k)
        for x in set(p): tok[x].append(k)
    rot=lambda p:[''.join(p[i:]+p[:i]) for i in range(len(p))]
    def f(k):
        if not k: return None
        if k in J: return k
        p=k.split(' ');o=orden.get(' '.join(sorted(p)))
        if o: return o
        for r in rot(p):
            if r in comp: return comp[r]
        Q=set(p);c={x for t in Q for x in tok.get(t,[]) if min(len(Q),len(set(x.split(' '))))>=2 and (Q<=set(x.split(' ')) or set(x.split(' '))<=Q)}
        if len(c)==1: return next(iter(c))
        c=ini.get(p[-1]+' '+k[:2],[])
        if len(c)==1 and min(len(p),len(c[0].split(' ')))<=2: return c[0]
        R=rot(p)
        if len(R[0])<10: return None
        c=[x for y,x in comp.items() if x.split(' ')[-1][0]==p[-1][0] and any(y[0]==r[0] and dist(y,r)<=2 for r in R)]   # el apellido empieza igual
        return c[0] if len(c)==1 else None
    return f
