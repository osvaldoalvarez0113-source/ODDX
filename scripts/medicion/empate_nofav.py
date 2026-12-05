# Fútbol, favorito bajo 50%: ¿cuánto pega No favorito + Empate (doble oportunidad)?
# Uso: python3 empate_nofav.py partidos_futbol.json partidos_actual.json  (ramas resultados-futbol-6t y resultados-futbol-actual)
import sys
import json
A=[g for f in sys.argv[1:] for g in json.load(open(f))]
seen={};
for g in A:
    if not g.get('mk') or g.get('y') is None: continue
    k=(g['d'],g['h'],g['a'])
    seen[k]=g
G=list(seen.values())
print('partidos únicos',len(G),'ligas',sorted(set(g['lg'] for g in G)),'temps',sorted(set(g['t'] for g in G)))
def fila(sel,nombre):
    n=len(sel)
    if n==0: return
    fw=dw=dr=0; pf=pd=pdog=0
    for g in sel:
        h,d,a=g['mk']; fav=0 if h>=a else 2; dog=2-fav
        pf+=g['mk'][fav]; pd+=d; pdog+=g['mk'][dog]
        if g['y']==fav: fw+=1
        elif g['y']==1: dr+=1
        else: dw+=1
    print(f"{nombre:28s} n={n:5d} | fav gana {fw/n*100:5.1f}% (dice {pf/n*100:5.1f}) | empate {dr/n*100:5.1f}% (dice {pd/n*100:5.1f}) | no fav gana {dw/n*100:5.1f}% (dice {pdog/n*100:5.1f}) | NoFav+Emp {(dr+dw)/n*100:5.1f}% (dice {(pd+pdog)/n*100:5.1f})")
favp=lambda g:max(g['mk'][0],g['mk'][2])
sub=[g for g in G if favp(g)<0.5]
fila(G,'TODOS')
fila(sub,'Favorito <50%')
for lo,hi in [(0.30,0.40),(0.40,0.45),(0.45,0.50)]:
    fila([g for g in sub if lo<=favp(g)<hi],f'  fav {int(lo*100)}-{int(hi*100)}%')
fila([g for g in sub if g['mk'][2]>g['mk'][0]],'  <50% fav de VISITA')
fila([g for g in sub if g['mk'][0]>=g['mk'][2]],'  <50% fav LOCAL')
fila([g for g in sub if g['mk'][2]>g['mk'][0] and 0.45<=favp(g)<0.5],'  visita 45-50% (como Liv)')
print('-- por temporada (fav<50%)')
for t in sorted(set(g['t'] for g in sub)):
    fila([g for g in sub if g['t']==t],'  '+t)
print('-- por liga (fav<50%)')
for l in sorted(set(g['lg'] for g in sub)):
    fila([g for g in sub if g['lg']==l],'  '+l)
print('-- visita 45-50% por temporada')
v=[g for g in sub if g['mk'][2]>g['mk'][0] and 0.45<=favp(g)<0.5]
for t in sorted(set(g['t'] for g in v)): fila([g for g in v if g['t']==t],'  '+t)
print('-- parecidos al Chelsea-Liv (visita fav 44-50%, empate<=26%)')
fila([g for g in v+[g for g in sub if g['mk'][2]>g['mk'][0] and 0.44<=favp(g)<0.45] if g['mk'][1]<=0.26],'  ')
print('-- fav<50% por empate del mercado')
for lo,hi in [(0,.26),(.26,.29),(.29,.32),(.32,1)]:
    fila([g for g in sub if lo<=g['mk'][1]<hi],f'  empate {int(lo*100)}-{int(hi*100)}')
import math
n=len(v); fw=sum(1 for g in v if g['y']==2); p=sum(g['mk'][2] for g in v)/n
print('z visita45-50:',(fw/n-p)/math.sqrt(p*(1-p)/n))
