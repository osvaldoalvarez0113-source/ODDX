import re,glob,csv,pickle,sys
from collections import defaultdict
FR={'OAK':'ATH','FLO':'MIA'}; fr=lambda t:FR.get(t,t)
NOPA=re.compile(r'^(NP|WP|PB|BK|CS|PO|OA|DI|SB|FLE)')
def cl(e):
  b=re.split(r'[/.]',e,maxsplit=1)[0]
  if NOPA.match(b): return None
  if b[0]=='K': return 'K'
  if b.startswith('IW') or b=='I' or b.startswith('I+'): return 'IW'
  if b[0]=='W': return 'W'
  if b.startswith('HP'): return 'HP'
  if b[0]=='H': return 'HR'
  if b[0]=='S': return '1B'
  if b[0]=='D': return '2B'
  if b[0]=='T': return '3B'
  if b[0]=='C': return 'CI'
  return 'O'
def outs(e):
  m,_,adv=e.partition('.'); b=m.split('/')[0]; n=0; ad=adv.split(';') if adv else []
  for a in ad:
    if re.match(r'^[B123]X[123H]',a) and not re.search(r'\((?:[^)]*)E\d',a): n+=1
  mod=m[len(b):]
  k=b.split('+')
  for i,x in enumerate(k):
    if x[0]=='K':
      if not any(a.startswith('B-') or a.startswith('BX') for a in ad): n+=1
    elif x.startswith(('CS','POCS')): n+=sum(1 for y in x.split(';') if 'E' not in y and 'CS' in y)
    elif x.startswith('PO'): n+= 'E' not in x
    elif x[0].isdigit():
      if 'E' in x: continue
      n+=len(re.findall(r'\([123B]\)',x))
      if x[-1].isdigit() and not any(a.startswith('B-') for a in ad): n+=1
  return n
def anio(y):
  bat=defaultdict(lambda:defaultdict(int)); pit=defaultdict(dict); mal=tot=0
  for f in glob.glob(f'rs/seasons/{y}/{y}???.EV[AN]'):
    gid=None
    for l in open(f,encoding='latin-1'):
      if l.startswith('id,'):
        gid=l.strip()[3:]; P=[None,None]; o=[0,0]
      elif l.startswith('info,visteam'): T=[fr(l.strip()[-3:]),None]
      elif l.startswith('info,hometeam'): T[1]=fr(l.strip()[-3:])
      elif l.startswith(('start,','sub,')):
        x=next(csv.reader([l.strip()])); 
        if x[5]=='1':
          s=int(x[3]); P[s]=x[1]; pit[gid].setdefault((T[s],x[1]),dict(o=0,bf=0,k=0,w=0,hr=0,er=0,wo=0.,n=len(pit[gid])))
      elif l.startswith('play,'):
        x=l.strip().split(',',6); s=int(x[2]); e=x[6]; p=pit[gid][(T[1-s],P[1-s])]; q=outs(e); p['o']+=q; c=cl(e)
        if not c: continue
        p['bf']+=1; b=bat[(x[3],T[s],gid)]; b['pa']+=1
        v={'W':.69,'HP':.72,'1B':.88,'2B':1.25,'3B':1.58,'HR':2.03}.get(c,0)
        if c not in('IW','CI'): b['n']+=1; b['v']+=v; p['wo']+=v
        if c=='K':p['k']+=1
        if c in('W','IW','HP'):p['w']+=1
        if c=='HR':p['hr']+=1
      elif l.startswith('data,er,'):
        _,_,i,n=l.strip().split(',')
        for (t,q),v in pit[gid].items():
          if q==i: v['er']+=int(n)
  G=[]
  for x in csv.reader(open(f'rs/seasons/{y}/GL{y}.TXT',encoding='latin-1')):
    if not x or not x[9]: continue
    h=x[6]; gid=h+x[0]+x[1]
    G.append(dict(id=gid,f=x[0],n=x[1],a=fr(x[3]),h=fr(h),ra=int(x[9]),rh=int(x[10]),pa=x[101],ph=x[103],la=[x[105+3*i] for i in range(9)],lh=[x[132+3*i] for i in range(9)],tipo=x[-1]))
  return G,{k:dict(v) for k,v in bat.items()},{k:v for k,v in pit.items()}
D={}
for y in range(2010,2027):
  G,B,P=anio(y);D[y]=(G,B,P)
  o=sum(v['o'] for g in P.values() for v in g.values()); er=sum(v['er'] for g in P.values() for v in g.values()); pa=sum(v['pa'] for v in B.values()); n=sum(v.get('n',0) for v in B.values())
  sin=sum(g['id'] not in P for g in G); L=sum(sum(bool(z) for z in g['la'])==9 for g in G)
  print(y,'juegos',len(G),'sin jugadas',sin,'PA/juego %.1f'%(pa/len(G)),'outs/juego %.1f'%(o/len(G)),'ERA %.2f'%(27*er/o),'wOBA %.3f'%(sum(v.get('v',0) for v in B.values())/n),'carreras %.2f'%(sum(g['ra']+g['rh'] for g in G)/2/len(G)),'alineaciones',L,G[0]['f'],G[-1]['f'],flush=True)
pickle.dump({y:(a,b,{k:dict(v) for k,v in c.items()}) for y,(a,b,c) in D.items()},open('d.pkl','wb'))
