import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
    from mezcla import *
W={'a':np.array([.46,.51]),'w':np.array([.36,.64])}
print('EDAD DE LA BASE (pesos fijos .46/.51 y .36/.64)')
P={}
for t in 'aw':
    M,c=mapa(t); b=coef(t,0)
    for T0 in ('2024-01-01','2024-07-01','2025-01-01','2025-07-01'):
        q=vivo(t,M,T0,0,b);D0=dia(T0)
        for k in range(0,36,12):
            ids=[i for i in q if i in pr and pr[i]['fin']=='F' and D0+k*30.44<=pr[i]['ts']/86400<D0+(k+12)*30.44]
            if len(ids)<500: continue
            a=lg(cl(np.array([pr[i]['pW'] for i in ids])));z=np.column_stack([a,lg(cl(np.array([q[i] for i in ids])))])@W[t];d=np.logaddexp(0,-a)-np.logaddexp(0,-z)
            print(t,T0,f'mes {k}-{k+12}',len(ids),f'{(a>0).mean():.2%}->{(z>0).mean():.2%} mejora {1000*d.mean():.1f} z={d.mean()/(d.std()/len(d)**.5):.1f}')
    for T0,z0 in (('2025-01-01','2026-01-01'),('2026-01-01','2026-06-02'),('2026-06-02','2027-01-01')):
        q=vivo(t,M,T0,0,b)
        for i,v in q.items():
            if i in pr and i in kal and pr[i]['fin']=='F' and dia(T0)<=pr[i]['ts']/86400<dia(z0): P[i]=(t,float(np.array([lg(cl(pr[i]['pW'])),lg(cl(v))])@W[t]),lg(cl(pr[i]['pW'])),lg(np.clip((kal[i]['aW']+kal[i]['bW'])/2,.01,.99)),pr[i]['ts'],pr[i]['q'])
print('\nENCIMA DEL MERCADO',len(P))
v=sorted(P.values(),key=lambda x:x[4]); h=len(v)//2
Z=np.array([[x[3],x[1],x[2]] for x in v])
for nom,e,s in (('1a->2a',slice(0,h),slice(h,None)),('2a->1a',slice(h,None),slice(0,h))):
    for cn,cols in (('mercado+mezcla nueva',[0,1]),('mercado+OVA',[0,2])):
        b=fitm(Z[e][:,cols]);z=Z[s][:,cols]@b;m=Z[s][:,0];d=np.logaddexp(0,-m)-np.logaddexp(0,-z)
        print(nom,cn,'pesos',np.round(b,2),f'mejora {1000*d.mean():.2f} z={d.mean()/(d.std()/len(d)**.5):.1f} aciertos {(m>0).mean():.2%}->{(z>0).mean():.2%}')
m,n,a=Z.T; print('todos con precio: OVA %.2f%% mezcla %.2f%% mercado %.2f%%'%tuple(100*(x>0).mean() for x in (a,n,m)))
dis=(m>0)!=(n>0); print('discrepan',dis.sum(),'gana la mezcla',((n>0)&dis).sum(),'gana el mercado',((m>0)&dis).sum())
# por superficie / fase / nivel sin la base
print('\nSIN PRECIO DE KALSHI y por grupo (2026)')
for t in 'aw':
    M,c=mapa(t);b=coef(t,0);G=collections.defaultdict(list)
    for T0,z0 in (('2024-01-01','2025-01-01'),('2025-01-01','2026-01-01'),('2026-01-01','2026-06-02'),('2026-06-02','2027-01-01')):
        q=vivo(t,M,T0,0,b)
        for i,v in q.items():
            if i in pr and pr[i]['fin']=='F' and dia(T0)<=pr[i]['ts']/86400<dia(z0):
                p=pr[i];A=lg(cl(p['pW']));B=A*W[t][0]+lg(cl(v))*W[t][1];r=(A,B)
                G['sup '+p['sup']].append(r);G['clasif' if p['q'] else 'cuadro'].append(r);G['5 sets' if p['bo5'] else '3 sets'].append(r);G['alguno <10 partidos ESPN' if min(p['nW'],p['nL'])<10 else 'los dos 10+'].append(r)
                if p['ts']>dia('2026-01-01')*86400: G['2026 con precio' if i in kal else '2026 sin precio'].append(r)
    for g,r in sorted(G.items()):
        r=np.array(r);d=np.logaddexp(0,-r[:,0])-np.logaddexp(0,-r[:,1]);print(t,f'{g:26s}',len(r),f'{(r[:,0]>0).mean():.2%}->{(r[:,1]>0).mean():.2%} z={d.mean()/(d.std()/len(d)**.5):.1f}')
