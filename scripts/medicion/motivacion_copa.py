# Copas nacionales: ¿el precio exagera al grande? ¿importa el partido que viene, la ronda o estar peleando abajo?
import json,sys,math,collections as C
D=sys.argv[1]+'/';X=json.load(open(D+'copas.json'))
copa=[x for x in X if x['tipo']=='copa' and 'cu' in x]
eur=C.defaultdict(list)
for x in X:
    if x['tipo']=='europa':
        for e in (x['h'],x['a']): eur[e].append(x['d'])
R=[]
for x in copa:
    c=x['cu']['c']
    if not all(c): continue
    q=[1/k for k in c];s=sum(q);q=[k/s for k in q]
    y=1 if x['est']!='STATUS_FULL_TIME' else (0 if x['gh']>x['ga'] else 2 if x['ga']>x['gh'] else 1)
    i=0 if q[0]>=q[2] else 2; f=x['h'] if i==0 else x['a']; u=x['a'] if i==0 else x['h']
    ant=lambda e:any(-4.5<=(d-x['d'])/864e5<=-.5 for d in eur[e]); des=lambda e:any(.5<=(d-x['d'])/864e5<=4.5 for d in eur[e])
    R.append(dict(sl=x['sl'],nota=x['nota'] or '',p=q[i],e=q[1],y=0 if y==i else 1 if y==1 else 2,vis=i==2,eu=(ant(f) or des(f)) and not(ant(u) or des(u)),d=x['d'],ou=x['cu'].get('ou'),ov=x['cu'].get('over'),un=x['cu'].get('under'),pen=y==1))
print('copas con cuota',len(R),C.Counter(r['sl'] for r in R));print(C.Counter(r['nota'] for r in R).most_common(20))
def g(n,f):
    q=[r for r in R if f(r)]
    if len(q)<20: print(n,len(q),'pocos');return
    o=sum(r['y']==0 for r in q);e=sum(r['p'] for r in q);v=sum(r['p']*(1-r['p']) for r in q);o2=sum(r['y']<2 for r in q);e2=sum(r['p']+r['e'] for r in q);v2=sum((r['p']+r['e'])*(1-r['p']-r['e']) for r in q);k=len(q)
    print(f"{n:<46} n={k:4d} gana {100*o/k:5.1f} vs {100*e/k:5.1f} z {(o-e)/math.sqrt(v):+.1f} | gana o empata {100*o2/k:5.1f} vs {100*e2/k:5.1f} z {(o2-e2)/math.sqrt(v2):+.1f}")
g('todas, el favorito',lambda r:1)
for a,b in [(.33,.5),(.5,.65),(.65,.8),(.8,1)]: g(f'favorito {int(a*100)}-{int(b*100)}%',lambda r:a<=r['p']<b)
g('favorito de visita',lambda r:r['vis']);g('favorito de visita 65%+',lambda r:r['vis'] and r['p']>=.65);g('favorito en casa',lambda r:not r['vis'])
g('favorito con Europa a ≤4 dias',lambda r:r['eu']);g('favorito sin Europa cerca',lambda r:not r['eu'])
tarde=lambda r:any(k in r['nota'].lower() for k in('quarter','semi','final')) 
g('cuartos en adelante',tarde);g('rondas primeras',lambda r:not tarde(r))
for s in sorted({r['sl'] for r in R}): g(s,lambda r:r['sl']==s); g('  visita 65%+ '+s,lambda r:r['sl']==s and r['vis'] and r['p']>=.65)
