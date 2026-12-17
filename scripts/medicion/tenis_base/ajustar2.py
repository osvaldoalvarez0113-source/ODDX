from ajustar import *
lib.saq.argtypes=[C.c_int,C.c_int,I,I,I,F,F,C.c_double,C.c_double,F]
def saque(A,P,sw,sl,k0,kmin):
    o=np.zeros((len(A[0]),2)); lib.saq(len(A[0]),P,A[0],A[1],A[2],sw,sl,k0,kmin,o); return o
if __name__=='__main__':
    ar=pickle.load(open('arch.pkl','rb')); best={}
    for t in 'aw':
        R=[r for r in ar[t][0] if r[0]<dia('2024-01-01')]; ix={}
        for r in R: ix.setdefault(r[4],len(ix));ix.setdefault(r[5],len(ix))
        A=arr(R,ix); d=A[4]; ok=np.array([r[8]==1 and r[9]==1 for r in R]); P=len(ix)
        tr=ok&(d>=dia('2018-01-01'))&(d<dia('2021-01-01')); va=ok&(d>=dia('2021-01-01'))&(d<dia('2024-01-01'))
        def nota(X):
            b=fit(X[tr]);b2=fit(X[va]); return (ll(X[va],b).mean()+ll(X[tr],b2).mean())/2,round(float((X[va]@b>0).mean()),4),np.round(b,3).tolist()
        res=[]
        for kM,off,ex,m1,m2 in itertools.product([.7,.9,1.1,1.4,1.8],[5.,15.],[.3,.4,.5],[1],[1,.8]):
            o=corre(A,P,[1500]*3,[1,m1,m2],kM,off,ex); res.append((*nota(feats(o)[:,:4]),(kM,off,ex,m1,m2)))
        res.sort(key=lambda r:r[0]); [print(t,r) for r in res[:4]]
        c=res[0][3]; o=corre(A,P,[1500]*3,[1,c[3],c[4]],*c[:3]); X=feats(o)
        print(' +descanso',nota(X)[:2])
        sw=np.array([r[10][0] if r[10] else 0. for r in R]);sl=np.array([r[10][1] if r[10] else 0. for r in R])
        rs=[]
        for k0,km in itertools.product([1.,2.,4.],[.01,.02,.04]):
            s=saque(A,P,sw,sl,k0,km); h=np.minimum(s[:,1],20)/20
            rs.append((*nota(np.column_stack([X[:,:4],s[:,0]*10*h])),(k0,km)))
        rs.sort(key=lambda r:r[0]); print(' +saque',rs[0]); best[t]=dict(elo=c,saq=rs[0][3])
    json.dump(best,open('best2.json','w'))
