import pickle,numpy as np,ctypes as C,datetime as D,itertools,json,sys
from scipy.optimize import minimize
lib=C.CDLL('./elo.so'); I=np.ctypeslib.ndpointer(np.int32,flags='C'); F=np.ctypeslib.ndpointer(np.float64,flags='C')
lib.elo.argtypes=[C.c_int,C.c_int,I,I,I,I,I,F,F,C.c_double,C.c_double,C.c_double,F]
def corre(A,P,ini,mult,kM,off=5.,ex=.4):
    o=np.zeros((len(A[0]),8)); lib.elo(len(A[0]),P,*A,np.array(ini,float),np.array(mult,float),kM,off,ex,o); return o
def feats(o):
    L=np.log(10)/400
    f=np.column_stack([o[:,0]*L,o[:,1]*L,np.log1p(np.minimum(o[:,2],30))-np.log1p(np.minimum(o[:,3],30)),(o[:,6]-o[:,7])/100,
      np.log1p(np.clip(o[:,4],0,200))-np.log1p(np.clip(o[:,5],0,200))])
    return f
def fit(X,l2=1e-3):
    def g(b): z=X@b; return np.logaddexp(0,-z).sum()+l2*b@b, -(X.T@(1/(1+np.exp(z))))+2*l2*b
    b0=np.zeros(X.shape[1]);b0[0]=.7;b0[1]=.3
    return minimize(g,b0,jac=True,method='BFGS').x
ll=lambda X,b:np.logaddexp(0,-X@b)
dia=lambda s:(D.date.fromisoformat(s)-D.date(1970,1,1)).days
def arr(R,ix):
    return (np.array([ix[r[4]] for r in R],np.int32),np.array([ix[r[5]] for r in R],np.int32),np.array([r[6] for r in R],np.int32),np.array([r[7] for r in R],np.int32),np.array([r[0] for r in R],np.int32))
if __name__=='__main__':
    ar=pickle.load(open('arch.pkl','rb')); best={}
    for t in 'aw':
        R,nom=ar[t]; R=[r for r in R if r[0]<dia('2024-01-01')]; ix={}
        for r in R: ix.setdefault(r[4],len(ix));ix.setdefault(r[5],len(ix))
        A=arr(R,ix); d=A[4]; ok=np.array([r[8]==1 and r[9]==1 for r in R])
        tr=ok&(d>=dia('2018-01-01'))&(d<dia('2021-01-01')); va=ok&(d>=dia('2021-01-01'))&(d<dia('2024-01-01'))
        res=[]
        for kM,i1,i2,m1,m2,off in itertools.product([.5,.7,.9],[1400,1500],[1150,1250,1350,1500],[1,.8],[1,.8,.6],[5.]):
            if i2>i1: continue
            o=corre(A,len(ix),[1550,i1,i2],[1,m1,m2],kM,off); X=feats(o)[:,:4]
            b=fit(X[tr]); b2=fit(X[va]); s=(ll(X[va],b).mean()+ll(X[tr],b2).mean())/2
            res.append((s,kM,i1,i2,m1,m2,off,np.round(b,3).tolist(),float((X[va]@b>0).mean())))
        res.sort(key=lambda r:r[0]); print(t,tr.sum(),va.sum())
        for r in res[:5]+res[-1:]: print(r)
        best[t]=res[0][1:7]
        # sin challengers/ITF, misma fórmula: cuánto pesa la base grande
        k=[i for i,r in enumerate(R) if r[8]==1 or r[7]==0]; R2=[R[i] for i in k]; A2=arr(R2,ix); o=corre(A2,len(ix),[1500]*3,[1]*3,best[t][0]); X=feats(o)[:,:4]
        b=fit(X[tr[k]]);print('  solo circuito grande:',round(ll(X[va[k]],b).mean(),4),round(float((X[va[k]]@b>0).mean()),4)); 
    json.dump(best,open('best.json','w'))
