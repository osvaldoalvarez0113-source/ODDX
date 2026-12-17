from ajustar2 import *
import re,collections
ar=pickle.load(open('arch.pkl','rb')); best=json.load(open('best2.json'))
from datos_norm import norm
pr={p['id']:p for p in json.load(open('ova/preds-tenis.json'))}; kal={k['id']:k for k in json.load(open('ova/kalshi.json'))}
ES=[l.split('\t') for l in open('ova/espn.tsv',encoding='utf-8').read().split('\n')]
mm=lambda a:np.mean(a)
def mapa(t):
    R,nom=ar[t]; ult={}
    for r in R: ult[r[4]]=r[0];ult[r[5]]=r[0]
    full=collections.defaultdict(list);tok=collections.defaultdict(list);ini=collections.defaultdict(list)
    for i,n in nom.items():
        n=norm(n); 
        if ult[i]<dia('2021-01-01') : continue
        full[n].append(i);tok[' '.join(sorted(n.split()))].append(i); p=n.split(); ini[(p[-1],p[0][:1])].append(i)
    M={};c=collections.Counter()
    for e in ES:
        if e[2]!=t: continue
        for i,n in ((e[4],e[6]),(e[5],e[7])):
            if i in M: continue
            p=n.split()
            if not p: M[i]='e'+i;continue
            for et,cand in (('igual',full.get(n)),('orden',tok.get(' '.join(sorted(p)))),('inicial',ini.get((p[-1],p[0][:1])))):
                if cand:
                    if et=='inicial' and len(cand)>1: continue
                    M[i]=max(cand,key=lambda z:ult[z]);c[et]+=1;break
            else: M[i]='e'+i;c['nuevo']+=1
    return M,c
SI={'H':0,'C':1,'G':2}
def coef(t,saq):
    R=[r for r in ar[t][0] if r[0]<dia('2024-01-01')]; ix={}
    for r in R: ix.setdefault(r[4],len(ix));ix.setdefault(r[5],len(ix))
    X,d=pasar(t,R,ix,saq); ok=np.array([r[8]==1 and r[9]==1 for r in R])&(d>=dia('2018-01-01')); return fit(X[ok])
def pasar(t,R,ix,saq):
    A=arr(R,ix);c=best[t]['elo']; o=corre(A,len(ix),[1500]*3,[1,c[3],c[4]],*c[:3]); X=feats(o)[:,:4]
    if saq:
        sw=np.array([r[10][0] if r[10] else 0. for r in R]);sl=np.array([r[10][1] if r[10] else 0. for r in R])
        s=saque(A,len(ix),sw,sl,*best[t]['saq']); X=np.column_stack([X,s[:,0]*10*np.minimum(s[:,1],20)/20])
    return X,A[4]
def vivo(t,M,T0,saq,b):
    c=dia(T0); base=[r+(None,) for r in ar[t][0] if r[0]<c]
    visto=collections.defaultdict(list)
    for r in base[-60000:]: visto[(r[4],r[5])].append(r[0])
    for e in ES:
        if e[2]!=t or e[8]=='W': continue
        d=int(e[1])//86400
        if d<c: continue
        w,l=M[e[4]],M[e[5]]
        if any(d-21<=x<=d+2 for x in visto.get((w,l),())): continue
        base.append((d,0,'',0,w,l,SI[e[3]],0,1,1 if e[8]=='F' else 0,None,e[0]))
    ix={}
    for r in base: ix.setdefault(r[4],len(ix));ix.setdefault(r[5],len(ix))
    X,_=pasar(t,base,ix,saq); z=X@b
    return {r[11]:1/(1+np.exp(-z[i])) for i,r in enumerate(base) if r[11]}
def comp(ids,q,tit):
    ids=[i for i in ids if i in pr and pr[i]['fin']=='F']
    if len(ids)<50: return
    a=np.array([pr[i]['pW'] for i in ids]);b=np.array([q[i] for i in ids]); d=np.log(b)-np.log(a); ac=lambda p:(p>.5).sum()+.5*(p==.5).sum()
    s=f'{tit:34s} n={len(ids):5d} aciertos {ac(a)/len(ids):.3%}->{ac(b)/len(ids):.3%} ({ac(b)-ac(a):+.0f})  perdida {-mm(np.log(a)):.4f}->{-mm(np.log(b)):.4f} z={d.mean()/(d.std()/len(d)**.5):.1f}'
    k=[i for i in ids if i in kal]
    if len(k)>100:
        m=np.array([min(max((kal[i]['aW']+kal[i]['bW'])/2,.01),.99) for i in k]);f=lambda v:(v>.5).mean()
        s+=f' | con precio {len(k)}: OVA {f(np.array([pr[i]["pW"] for i in k])):.1%} nuevo {f(np.array([q[i] for i in k])):.1%} mercado {f(m):.1%}'
    print(s)
if __name__=='__main__':
    for t in 'aw':
        M,c=mapa(t);print('\n===',t,dict(c))
        for saq in (0,1):
            b=coef(t,saq); print('saque' if saq else 'solo elo',np.round(b,3))
            for T0,fin in (('2024-01-01','2027-01-01'),('2025-01-01','2027-01-01'),('2026-01-01','2027-01-01'),('2026-06-02','2027-01-01')):
                q=vivo(t,M,T0,saq,b); D0=dia(T0)
                for k in range(0,36,6):
                    ids=[i for i in q if i in pr and D0+k*30.44<=pr[i]['ts']/86400<D0+(k+6)*30.44]
                    comp(ids,q,f'  base hasta {T0}, meses {k}-{k+6}')
                if T0=='2026-06-02':
                    comp([i for i in q if i in pr and not pr[i]['q']],q,'     cuadro principal');comp([i for i in q if i in pr and pr[i]['q']],q,'     clasificacion')
                    json.dump({i:float(v) for i,v in q.items()},open(f'q_{t}{saq}.json','w'))
