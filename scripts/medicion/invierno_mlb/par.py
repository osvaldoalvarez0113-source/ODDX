import sys;sys.argv=['x'];exec(open('mide2.py').read().split("\npickle.dump((R,TOT)")[0].replace("print(y,'novato","0 and print(y,'novato"))
import json,csv,glob
# corte por juegos promedio, como la app
P=0
def ac(l,k):return sum((x[k]>=.5)==x['r'] for x in l)
act=[]
for y in YS:
  G=D[y][0];c=defaultdict(int)
  for g in G:c[g['f']]+=1
  for x in R:
    if x['y']==y: x['med']=2*sum(g['f']<x['g']['f'] for g in G)/30
l=[x for x in R if x['med']<11.7];ll=lambda p,r:-math.log(p if r else 1-p)
print('con el corte de la app: juegos',len(l),'antes %.1f después %.1f'%(100*ac(l,('a',0))/len(l),100*ac(l,('a',1.5))/len(l)),'aciertos',ac(l,('a',1.5))-ac(l,('a',0)),'| días que cubre',max(x['day'] for x in l)+1, 'fuera de 14:',sum(x['day']>=14 for x in l),'faltan',sum(x['day']<14 and x['med']>=11.7 for x in R))
R2M={}
for f in glob.glob('reg/*.csv'):
  for r in csv.DictReader(open(f,encoding='utf-8')):
    if r['key_retro'] and r['key_mlbam']:R2M[r['key_retro']]=int(r['key_mlbam'])
EQ=json.loads(open('eq.json').read())
y=2026;nb=novato(BY,y);vb=lambda i:proy(BY,i,y,1200,nb);BA={t:sum(vb(i)*n for i,n in m.items())/sum(m.values()) for t,m in BT[y-1].items()}
o=[]
for x in l:
  if x['y']==2026:
    g=x['g']
    for t,al in((g['h'],g['lh']),(g['a'],g['la'])):o.append(dict(eq=EQ[t],ids=[R2M.get(i,0) for i in al],v=(sum(w*vb(i) for w,i in zip(PO,al))-BA[t])/SC*38))
json.dump(o,open('par.json','w'));print('sin id',sum(0 in q['ids'] for q in o))
