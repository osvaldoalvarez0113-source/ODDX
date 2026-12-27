# Baja el precio propio de «ambos anotan» y los puntos/goles de cada equipo (ESPN propBets, casa 100). Uso: python3 -I bajar_precio_propio.py <carpeta> con reg.json (liga-registro.json) y c-nba.json, c-nhl.json, c-nfl.json (cierres-*.json)
import json,subprocess,sys
from concurrent.futures import ThreadPoolExecutor as TP
D=sys.argv[1]+'/';W={'Both Teams To Score':'bt','Team Total Goals':'eq','Team Total Points':'eq','Team Total Goals (Excl OT)':'eq'}
def g(u):
    for _ in range(3):
        try: return json.loads(subprocess.run(['curl','-s','-m','40',u],capture_output=True,text=True).stdout)
        except Exception: pass
    return {}
J=[]
r=json.load(open(D+'reg.json'))['items'];r=r if isinstance(r,list) else list(r.values())
for x in r:
    if x['dep']=='futbol' and x.get('res') in('L','A','D') and x.get('gl') is not None: J.append(dict(dep='fut',ruta=x['ruta'],id=x['ext'],hs=x['gl'],aw=x['gv'],ts=x['ts']))
for dep,ruta in(('nba','basketball/nba'),('nhl','hockey/nhl'),('nfl','football/nfl')):
    for y,t in json.load(open(D+f'c-{dep}.json'))['temps'].items():
        for z in t['juegos']:
            if z.get('done') and not z.get('skip') and z.get('ty')==2: J.append(dict(dep=dep,ruta=ruta,id=z['id'],hs=z['hs'],aw=z['as'],ts=z['ts'],h=z['h'],a=z['a'],linea=z.get('linea'),detail=z.get('detail')))
def f(j):
    s,l=j['ruta'].split('/');B=f"https://sports.core.api.espn.com/v2/sports/{s}/leagues/{l}/events/{j['id']}/competitions/{j['id']}/odds/100"
    o=[];n=1;t=1
    while n<=t and n<=3:
        q=g(B+f'/propBets?limit=1000&page={n}');t=q.get('pageCount') or 1;n+=1
        for i in q.get('items',[]):
            k=W.get((i.get('type')or{}).get('name'))
            if not k: continue
            tm=((i.get('team')or{}).get('$ref') or '').split('/teams/')[-1].split('?')[0];c=i.get('current')or{};d=((i.get('odds')or{}).get('decimal')or{})
            o.append([k,tm,(c.get('target')or{}).get('value'),(c.get('over')or{}).get('decimal') or d.get('value'),((i.get('open')or{}).get('over')or{}).get('decimal') or d.get('open'),((i.get('open')or{}).get('target')or{}).get('value')])
    j['pb']=o
    if j['dep']=='fut': 
        j['od']={k:v for k,v in g(B).items() if k in('homeTeamOdds','awayTeamOdds','drawOdds','overUnder','overOdds','underOdds','current')}
    return j
with TP(16) as p: R=list(p.map(f,J))
json.dump(R,open(D+'props_eq.json','w'))
from collections import Counter
print(Counter(x['dep'] for x in R),Counter(x['dep'] for x in R if x['pb']))
for d in('fut','nhl','nba','nfl'):
    x=[x for x in R if x['dep']==d and x['pb']]
    if x: print(d,json.dumps({k:v for k,v in x[len(x)//2].items()})[:1500])
