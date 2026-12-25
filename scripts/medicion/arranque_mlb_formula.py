"""La fórmula completa de MLB mezclando la temporada pasada (N juegos). Antes, por cada año de 2021 a 2026: git show origin/lu-SAAAA:variantes_SAAAA.json > luAAAA.json"""
import json,math
Y=[2021,2022,2023,2024,2025,2026];D={y:json.load(open(f'lu{y}.json')) for y in Y}
fin={}
for y in Y:
  for x in D[y]:
    for s,i in(('tH','hId'),('tA','aId')):
      t=x['v'][s]; 
      if t and t.get('rg') is not None:fin.setdefault(y,{});o=fin[y].get(x['v'][i]);
      if t and t.get('rg') is not None and (not o or t['g']>o[2]):fin[y][x['v'][i]]=(t['rg'],t['rag'],t['g'])
LG={y:sum(v[0] for v in fin[y].values())/len(fin[y]) for y in Y}
def kb(s):return ((s['x']['kbb']*s['ip']+.12*60)/(s['ip']+60)) if s and s.get('x') and s['x'].get('kbb') is not None else .12
def k3(s):
  h=s and s.get('h3');return (h['kp']-h['bbp']) if h and h.get('kp') is not None else .12
def ll(p,r):return -math.log(p if r else 1-p)
def pred(x,y,N,sh=.65,Np=None):
  v=x['v'];Np=N if Np is None else Np
  def eq(s,i):
    t=v[s];g=t['g'];a=fin.get(y-1,{}).get(v[i]);L=LG[y-1] if y>2021 else 4.45
    pf,pc=(L+sh*(a[0]-L),L+sh*(a[1]-L)) if a else (L,L)
    return (g*t['rg']+N*pf)/(g+N),(g*t['rag']+Np*pc)/(g+Np)
  H,A=eq('tH','hId'),eq('tA','aId')
  d=(v['eA']-v['eH'])*.2+(kb(v['sH'])-kb(v['sA']))*10+(k3(v['sH'])-k3(v['sA']))*5+(H[0]-A[0])*.75+(A[1]-H[1])*.92*.8+.55
  return min(max(50+6*d,22),78)/100
T=[2022,2023,2024,2025,2026]
ok=lambda x:x['v'].get('eA') is not None and x['v'].get('eH') is not None and x['v']['tH'] and x['v']['tA'] and x['v']['tH'].get('rg') is not None and x['v']['tA'].get('rg') is not None
def R(N,ys,ga,gb):
  l=[(pred(x,y,N),x['y']) for y in ys for x in D[y] if ok(x) and ga<=min(x['v']['tH']['g'],x['v']['tA']['g'])<gb]
  return len(l),round(100*sum((p>=.5)==r for p,r in l)/len(l),2),round(sum(ll(p,r) for p,r in l)/len(l),4)
B=[(0,30),(30,60),(60,100),(100,170),(0,170)]
for N in(0,10,20,30,45,60,90):print('N',N,{b:R(N,T,*b) for b in B})
print('\nprecio',{b:(lambda l:(round(100*sum((x['pK']>=.5)==x['y'] for x in l)/len(l),2),round(sum(ll(x['pK'],x['y']) for x in l)/len(l),4)))([x for y in T for x in D[y] if ok(x) and x.get('pK') and b[0]<=min(x['v']['tH']['g'],x['v']['tA']['g'])<b[1]]) for b in B})
def par(Nf,ys,ga,gb):
  d=[];c=0
  for y in ys:
    for x in D[y]:
      if ok(x) and ga<=min(x['v']['tH']['g'],x['v']['tA']['g'])<gb:
        a,b=pred(x,y,0),pred(x,y,Nf[y] if isinstance(Nf,dict) else Nf);r=x['y'];d.append(ll(a,r)-ll(b,r));c+=((b>=.5)==r)-((a>=.5)==r)
  m=sum(d)/len(d);s=(sum((v-m)**2 for v in d)/len(d))**.5;return len(d),'z %.1f'%(m/s*len(d)**.5),'%+d'%c
print('\nN escogido SIN ver la temporada que se prueba')
Nf={}
for y in T:
  o=[k for k in T if k!=y];Nf[y]=min((0,10,20,30,45,60,90),key=lambda N:R(N,o,0,170)[2])
print(Nf)
for b in B:print(b,'todas',par(Nf,T,*b),{y:par(Nf,[y],*b)[1:] for y in T})
print('solo con temporadas anteriores',{y:min((0,10,20,30,45,60,90),key=lambda N:R(N,[k for k in T if k<y],0,170)[2]) for y in T[1:]})
