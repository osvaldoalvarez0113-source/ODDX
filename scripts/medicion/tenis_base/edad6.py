import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
    from mezcla import *
W={'a':np.array([.439,.527]),'w':np.array([.309,.677])}
for t in 'aw':
    M,c=mapa(t);b=coef(t,0);G=collections.defaultdict(list)
    for T0 in ('2024-01-01','2024-07-01','2025-01-01','2025-07-01','2026-01-01','2026-06-02'):
        q=vivo(t,M,T0,0,b);D0=dia(T0)
        for k in range(0,24,6):
            ids=[i for i in q if i in pr and pr[i]['fin']=='F' and D0+k*30.44<=pr[i]['ts']/86400<D0+(k+6)*30.44]
            if len(ids)<600: continue
            a=lg(cl(np.array([pr[i]['pW'] for i in ids])));z=np.column_stack([a,lg(cl(np.array([q[i] for i in ids])))])@W[t];d=np.logaddexp(0,-a)-np.logaddexp(0,-z)
            G[k].append((T0,len(ids),int((z>0).sum()-(a>0).sum()),1000*d.mean()))
    for k,v in G.items(): print(t,f'mes {k}-{k+6}',f'total {sum(x[2] for x in v):+d} de {sum(x[1] for x in v)}, media {sum(x[1]*x[3] for x in v)/sum(x[1] for x in v):.1f}',[(x[0][2:7],x[2],round(x[3],1)) for x in v])
