from prueba import *
lg=lambda p:np.log(p/(1-p)); cl=lambda p:np.clip(p,.005,.995)
def fitm(X): 
    def g(b): z=X@b; return np.logaddexp(0,-z).sum()+1e-3*b@b, -(X.T@(1/(1+np.exp(z))))+2e-3*b
    return minimize(g,np.ones(X.shape[1])/X.shape[1],jac=True,method='BFGS').x
tot=collections.defaultdict(list)
for t in 'aw':
    M,c=mapa(t); Q={}
    for s in (0,1):
        b=coef(t,s)
        for T0,a,z in (('2024-01-01','2024-01-01','2025-01-01'),('2025-01-01','2025-01-01','2026-01-01'),('2026-01-01','2026-01-01','2026-06-02'),('2026-06-02','2026-06-02','2027-01-01')):
            q=vivo(t,M,T0,s,b); Q[(s,T0)]={i:v for i,v in q.items() if i in pr and pr[i]['fin']=='F' and dia(a)<=pr[i]['ts']/86400<dia(z)}
    TT=['2024-01-01','2025-01-01','2026-01-01','2026-06-02']; noms=['2024','2025','2026 ene-may','2026 jun-dic']
    def XY(T0):
        ids=sorted(set(Q[(0,T0)])&set(Q[(1,T0)])); return ids,np.column_stack([lg(cl(np.array([pr[i]['pW'] for i in ids]))),lg(cl(np.array([Q[(0,T0)][i] for i in ids]))),lg(cl(np.array([Q[(1,T0)][i] for i in ids])))])
    D={T:XY(T) for T in TT}
    print('\n=====',t)
    for nom,cols in (('OVA calibrado solo',[0]),('nuevo calibrado',[1]),('OVA+nuevo (elo)',[0,1]),('OVA+nuevo (elo+saque)',[0,2]),('solo nuevos',[1,2])):
        print(nom)
        for k in range(4):   # dejar un bloque fuera
            tr=[j for j in range(4) if (j>=2)!=(k>=2)]     # 2024-25 <-> 2026
            b=fitm(np.vstack([D[TT[j]][1][:,cols] for j in tr])); ids,X=D[TT[k]]
            z=X[:,cols]@b; a=X[:,0]; d=np.logaddexp(0,-a)-np.logaddexp(0,-z)
            s=f'  {noms[k]:13s} n={len(ids)} pesos {np.round(b,2)} aciertos {(a>0).mean():.2%}->{(z>0).mean():.2%} ({(z>0).sum()-(a>0).sum():+d}) perdida {np.logaddexp(0,-a).mean():.4f}->{np.logaddexp(0,-z).mean():.4f} z={d.mean()/(d.std()/len(d)**.5):.1f}'
            kk=np.array([i in kal for i in ids])
            if kk.sum()>200:
                m=np.array([(kal[i]['aW']+kal[i]['bW'])/2 for i in np.array(ids)[kk]]); s+=f' | {kk.sum()} con precio: {(a[kk]>0).mean():.1%}->{(z[kk]>0).mean():.1%}, mercado {(m>.5).mean():.1%}'
            print(s); tot[nom].append((len(ids),(a>0).sum(),(z>0).sum(),d))
print('\nTODO')
for n,v in tot.items():
    N=sum(x[0] for x in v); d=np.concatenate([x[3] for x in v]); print(f'{n:24s} {N} {sum(x[1] for x in v)/N:.2%}->{sum(x[2] for x in v)/N:.2%} ({sum(x[2]-x[1] for x in v):+d}) mejora {1000*d.mean():.2f} milesimas z={d.mean()/(d.std()/N**.5):.1f} bloques mejores {sum(x[3].mean()>0 for x in v)}/8')
