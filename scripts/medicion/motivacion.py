# Mide si "lo que se juega" cada equipo agrega algo (mercado y modelo OVA). Uso: python3 motivacion.py CARPETA
import json,sys,math,collections as C,numpy as np
D=sys.argv[1]+'/'; A=json.load(open(D+'act.json')); V={(x['t'],x['lg'],x['h'],x['a']):x.get('F22') for x in json.load(open(D+'v22.json'))}
DED={('E0','2324','Everton'):-8,('E0','2324',"Nott'm Forest"):-4,('I1','2223','Juventus'):-10}
def lineas(lg,t,n):
    ucl=4
    if lg=='F1': ucl=3
    eu={'E0':6,'SP1':6,'I1':6,'D1':6,'F1':5}[lg]
    baja=n-3 if not(lg=='F1' and t=='2223') else 16
    return {'titulo':1,'champions':ucl,'europa':eu,'descenso':baja}
def z(o,e,v): return (o-e)/math.sqrt(v) if v>0 else 0
R=[]
for (lg,t) in sorted({(x['lg'],x['t']) for x in A}):
    if t=='2627': continue
    J=sorted([x for x in A if x['lg']==lg and x['t']==t],key=lambda x:x['d']); eq={x['h'] for x in J}|{x['a'] for x in J}; n=len(eq)
    tot=2*(n-1); P={e:DED.get((lg,t,e),0) for e in eq}; G=C.Counter(); GD=C.Counter(); L=lineas(lg,t,n)
    dias=sorted({x['d']//864e5 for x in J}); por=C.defaultdict(list)
    for x in J: por[x['d']//864e5].append(x)
    if lg=='F1' and t=='1920': continue
    for d in dias:
        info={}
        hoy={e for x in por[d] for e in (x['h'],x['a'])}
        for e in hoy:
            r=tot-G[e]; o=sorted((P[q],3*(tot-G[q])) for q in eq if q!=e); s={}
            pts=sorted([P[q] for q in eq if q!=e],reverse=True); mx=sorted([P[q]+3*(tot-G[q]) for q in eq if q!=e],reverse=True)
            for k,c in L.items():
                alcanza=P[e]+3*r>=pts[c-1]       # todavia puede entrar entre los c primeros
                seguro=P[e]>mx[c-1]              # ya nadie lo saca
                # version practica: faltando 2 puntos por juego o menos de distancia
                dist=pts[c-1]-P[e]               # >0: le falta
                prac=(dist<=2*r) and (-(pts[c-1]-P[e])<=2*r)
                s[k]=(alcanza and not seguro, prac, dist)
            info[e]=dict(r=r,viva=any(v[0] for v in s.values()),prac=any(v[1] for v in s.values()),
              desc=s['descenso'][1] and s['descenso'][0] and s['descenso'][2]>=-3)
        for x in por[d]:
            h,a=info[x['h']],info[x['a']]
            if x.get('mk'): R.append(dict(lg=lg,t=t,y=x['y'],mk=x['mk'],ou=x.get('ou'),g=x['gh']+x['ga'],m=V.get((t,lg,x['h'],x['a'])),h=h,a=a,r=max(h['r'],a['r'])))
        for x in por[d]:
            G[x['h']]+=1;G[x['a']]+=1
            P[x['h']]+=[3,1,0][x['y']];P[x['a']]+=[0,1,3][x['y']]
print('partidos de liga',len(R),'| ultimas 6 fechas',sum(r['r']<=6 for r in R))
def grupo(nom,f,campo='mk',tmin='0'):
    o=e=v=n=0;o2=e2=v2=0;S=C.defaultdict(lambda:[0,0.])
    for r in R:
        if not r[campo] or r['t']<tmin: continue
        k=f(r)
        if k is None: continue
        i=0 if k=='h' else 2; p=r[campo][i]; q=p+r[campo][1]; w=r['y']==i; w2=w or r['y']==1
        n+=1;o+=w;e+=p;v+=p*(1-p);o2+=w2;e2+=q;v2+=q*(1-q);S[r['t']][0]+=w;S[r['t']][1]+=p
    if n: print(f"{nom:<58}{campo} n={n:4d} gana {100*o/n:5.1f} vs {100*e/n:5.1f} ({100*(o-e)/n:+.1f}, z {z(o,e,v):+.1f}) | no pierde {100*o2/n:5.1f} vs {100*e2/n:5.1f} (z {z(o2,e2,v2):+.1f}) | temporadas a favor {sum(a>b for a,b in S.values())}/{len(S)}")
def uno(cond,contra,r6=6):
    def f(r):
        if r['r']>r6: return None
        h,a=r['h'],r['a']
        if cond(h) and contra(a): return 'h'
        if cond(a) and contra(h): return 'a'
    return f
T={'con algo en juego vs SIN nada (matematico)':uno(lambda q:q['viva'],lambda q:not q['viva']),
   'con algo en juego vs SIN nada (practico)':uno(lambda q:q['prac'],lambda q:not q['prac']),
   'peleando descenso vs SIN nada (practico)':uno(lambda q:q['desc'],lambda q:not q['prac']),
   'peleando descenso vs cualquiera que no':uno(lambda q:q['desc'],lambda q:not q['desc']),
   'peleando descenso, ultimas 3 fechas':uno(lambda q:q['desc'],lambda q:not q['desc'],3)}
for k,f in T.items():
    grupo(k,f); grupo('   igual, contra el MODELO',f,'m'); grupo('   igual, mercado en esas temporadas',f,'mk','2021')
def nadie(r): return r['r']<=6 and not r['h']['prac'] and not r['a']['prac']
for nom,f in [('goles: nadie se juega nada',nadie),('goles: solo uno se juega algo',lambda r:r['r']<=6 and r['h']['prac']!=r['a']['prac']),('goles: los dos se juegan algo',lambda r:r['r']<=6 and r['h']['prac'] and r['a']['prac'])]:
    q=[r for r in R if r['ou'] and f(r)];o=sum(r['g']>2 for r in q);e=sum(r['ou'] for r in q);v=sum(r['ou']*(1-r['ou']) for r in q);print(f"{nom:<40} n={len(q)} Mas 2.5 {100*o/len(q):.1f} vs {100*e/len(q):.1f} z {z(o,e,v):+.1f}")
# Fuera de muestra: empujar el % hacia el motivado, b ajustado con temporadas anteriores
def prueba(campo,key,tmin):
    Q=[r for r in R if r[campo] and r['t']>=tmin and r['r']<=6]; S=sorted({r['t'] for r in Q})
    def pr(r,b):
        s=(1 if key(r['h']) else 0)-(1 if key(r['a']) else 0); p=np.array(r[campo])*np.exp([b*s/2,0,-b*s/2]); return p/p.sum()
    ll0=ll1=h0=h1=n=0;dif=[];bs=[];mej=0
    for s in S[2:]:
        tr=[r for r in Q if r['t']<s];te=[r for r in Q if r['t']==s]
        b=min(np.arange(-.6,.81,.05),key=lambda b:-sum(math.log(pr(r,b)[r['y']]) for r in tr));bs.append(round(float(b),2));d=[]
        for r in te:
            p0=np.array(r[campo]);p0=p0/p0.sum();p1=pr(r,b);d.append(math.log(p0[r['y']])-math.log(p1[r['y']]));ll0-=math.log(p0[r['y']]);ll1-=math.log(p1[r['y']]);h0+=p0.argmax()==r['y'];h1+=p1.argmax()==r['y'];n+=1
        mej+=sum(d)<0;dif+=d
    dif=np.array(dif);print(f"   {campo}: n={n} perdida {ll0/n:.4f} -> {ll1/n:.4f} z {dif.mean()/(dif.std()/math.sqrt(n)+1e-12):+.1f} | aciertos {h0} -> {h1} | b {bs} | mejora {mej}/{len(S)-2}")
for nom,key in [('viva (matematico)',lambda q:q['viva']),('practico',lambda q:q['prac']),('descenso',lambda q:q['desc'])]:
    print('FUERA DE MUESTRA',nom); prueba('m',key,'2021'); prueba('mk',key,'1819')
# NBA
E1={1,2,17,30,4,5,8,11,14,15,18,19,20,28,27}
box={g['id']:g for g in json.load(open(D+'box.json'))['g']}; F=[x for x in json.load(open(D+'nba.json')) if x['id'] in box and x['ty']==2 and x['sk']>=2021 and x['sk']<=2025]
todos=sorted([g for g in box.values()],key=lambda g:g['ts'])
fi={x['id']:x for x in F}; N=[]
for sk in range(2021,2026):
    W=C.Counter();K=C.Counter();eq={int(x['h']) for x in todos if x['sk']==sk}&set(range(1,31))
    reg=[g for g in todos if g['sk']==sk and g['id'] in fi]
    for g in reg:
        h,a=int(g['h']),int(g['a']);s={}
        for e in (h,a):
            conf=[q for q in eq if (q in E1)==(e in E1) and q!=e]; w=sorted([W[q] for q in conf],reverse=True); s[e]=dict(elim=W[e]+82-K[e]<w[9] if len(w)>9 else False,r=82-K[e],w=W[e])
        x=fi[g['id']];N.append(dict(sk=sk,mar=g['hs']-g['as'],sp=x.get('spread'),m=(x.get('V3')or{}).get('pm'),h=s[h],a=s[a],mlH=x.get('mlH'),mlA=x.get('mlA')))
        W[h if g['hs']>g['as'] else a]+=1;K[h]+=1;K[a]+=1
print('NBA juegos',len(N))
def pml(m): return None if not m else (100/(m+100) if m>0 else -m/(100-m))
for nom,ref in [('mercado',lambda x:-x['sp'] if x['sp'] is not None else None),('modelo',lambda x:x['m'])]:
  for g,fl in [('vivo vs eliminado',lambda q,w:not q['elim'] and w['elim']),('vivo 40+ gan. vs eliminado',lambda q,w:q['w']>=40 and w['elim'])]:
    d=[];S=C.defaultdict(list);ga=0;pe=0;nn=0
    for x in N:
        if ref(x) is None: continue
        s=1 if fl(x['h'],x['a']) else -1 if fl(x['a'],x['h']) else 0
        if s:
            d.append(s*(x['mar']-ref(x)));S[x['sk']].append(d[-1])
            a,b=pml(x['mlH']),pml(x['mlA'])
            if a and b: p=a/(a+b);p=p if s>0 else 1-p;nn+=1;pe+=p;ga+=s*x['mar']>0
    d=np.array(d);print(f"NBA {g} / {nom}: n={len(d)} margen de mas {d.mean():+.2f} z {d.mean()/(d.std()/math.sqrt(len(d))):+.1f} temporadas {sum(np.mean(v)>0 for v in S.values())}/{len(S)} | gana {100*ga/max(nn,1):.1f} vs precio {100*pe/max(nn,1):.1f}")
