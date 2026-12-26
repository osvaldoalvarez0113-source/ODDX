import pickle,math
R,TOT=pickle.load(open('r.pkl','rb'));M=(0,.25,.5,.75,1,1.5);Y=sorted({x['y'] for x in R})
ll=lambda p,r:-math.log(p if r else 1-p)
def par(l,k):   # k: función x-> clave nueva
  d=[ll(x['a',0],x['r'])-ll(x[k(x)],x['r']) for x in l];n=len(d);m=sum(d)/n;s=(sum((v-m)**2 for v in d)/n)**.5
  ac=lambda p,x:(p>=.5)==x['r'];b=sum(ac(x['a',0],x) for x in l);c=sum(ac(x[k(x)],x) for x in l)
  return n,round(100*b/n,1),round(100*c/n,1),c-b,round(m/s*n**.5,1) if s else 0
for nm,A,B in(('DIAS 1-14',0,14),('DIAS 15-30',14,30),('1-30',0,30)):
  l=[x for x in R if A<=x['day']<B];print('\n==',nm,len(l))
  for v,t in(('a','H1 alineación del día'),('b','H1b alineación de ayer'),('c','H2 + lanzadores (mira 14 días)')):
    E={m:{y:sum(ll(x[v,m],x['r']) for x in l if x['y']==y) for y in Y} for m in M}
    w={y:min(M,key=lambda m:sum(E[m][z] for z in Y if z!=y)) for y in Y}
    pre={y:min(M,key=lambda m:sum(E[m][z] for z in Y if z<y)) for y in Y[3:]}
    k=lambda x:(v,w[x['y']]);S={y:par([x for x in l if x['y']==y],k) for y in Y}
    print(t,'todas (n, antes, después, aciertos, z)',par(l,k),'| 2022-26',par([x for x in l if x['y']>=2022],k),'| años mejor',sum(E[w[y]][y]<E[0][y] for y in Y),'de',len(Y),'| peso',sorted(set(w.values())),'solo pasado',sorted(set(pre.values())))
    print('   por año',{y:S[y][3:] for y in Y});print('   error por peso',{m:round(sum(E[m].values())/len(l),4) for m in M})
    c=sorted(x['cam'] for x in l)[int(len(l)*.75)];print('   el 25% con más cambios',par([x for x in l if x['cam']>=c],lambda x:(v,1)),' el resto',par([x for x in l if x['cam']<c],lambda x:(v,1)))
