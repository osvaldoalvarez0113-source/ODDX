# distribucion de carreras desde (outs,bases) hasta el final de la media entrada; entradas 1-8 (sin walk-off) ; MLB 2023-2026
import json,gzip,numpy as np,sys
YS=[int(y) for y in sys.argv[1].split(',')]
K=11;C=np.zeros((24,K));tot=n=0;pa=0
for y in YS:
    for g in json.load(gzip.open(f'/tmp/us/mlb-{y}.json.gz')):
        E=g['e'];i=0
        while i<len(E):
            j=i
            while j<len(E) and E[j][0]==E[i][0] and E[j][1]==E[i][1]:j+=1
            if E[i][0]<=8:
                side=4 if E[i][1]==1 else 5
                fin=E[j][side] if j<len(E) else (g['hs'] if side==4 else g['vs'])
                for e in E[i:j]:C[e[2]*8+e[3],min(K-1,fin-e[side])]+=1
            i=j
P=C/C.sum(1,keepdims=True);print('turnos',int(C.sum()),'carreras por entrada',round(float((P[0]*np.arange(K)).sum()),3))
for o in range(3):print(o,'outs',[round(float((P[o*8+b]*np.arange(K)).sum()),2) for b in range(8)])
json.dump([[round(float(x),4) for x in r] for r in P],open('/tmp/us/tabla_mlb_%s.json'%sys.argv[2],'w'))
