import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
    from mezcla import *
import sys
COR='2026-06-02'; out={'_':'Elo por jugador al '+COR+', calculado por OVA con los resultados del archivo de Jeff Sackmann (Tennis Abstract, github.com/JeffSackmann), CC BY-NC-SA 4.0: uso no comercial, con credito y la misma licencia. Copia usada: github.com/Aneeshers/tennis-sackmann-archive. Hecho con scripts/medicion/tenis_base/semilla.py','corte':COR,'campos':['general','dura','arcilla','hierba','partidos','pDura','pArcilla','pHierba','mejorElo']}
def estado(R,c):   # igual que elo.c, para sacar el estado final
    S={}
    for r in R:
        z=[S.setdefault(i,[1500.,[1500.]*3,0,[0]*3,1500.]) for i in (r[4],r[5])]; z=[S[r[4]],S[r[5]]]
        s=r[6];W,L=z; m=c[0]*250; pa=1/(1+10**(-(W[0]-L[0])/400)); ps=1/(1+10**(-(W[1][s]-L[1][s])/400)); f=lambda n:m*(n+c[1])**-c[2]
        W[0]+=f(W[2])*(1-pa);L[0]-=f(L[2])*(1-pa);W[1][s]+=f(W[3][s])*(1-ps);L[1][s]-=f(L[3][s])*(1-ps)
        for q in z:q[2]+=1;q[3][s]+=1
        W[4]=max(W[4],W[0])
    return S
for t in 'aw':
    R=[r for r in ar[t][0] if r[0]<dia(COR)]; nom=ar[t][1]; c=best[t]['elo']; S=estado(R,c); ult={}
    for r in R: ult[r[4]]=r[0];ult[r[5]]=r[0]
    J={}
    for i,s in sorted(S.items(),key=lambda x:ult[x[0]]):
        if ult[i]<dia('2021-01-01') or s[2]<3 or (ult[i]<dia('2024-01-01') and s[2]<60): continue   # retirados con historia larga tambien: a veces vuelven
        k=norm(nom[i]); 
        if not k: continue
        J[k]=[round(s[0]),*[round(x) for x in s[1]],s[2],*s[3],round(s[4])]     # homonimos: queda el que jugo de ultimo
    ya=sorted({norm(nom[r[4]])+'|'+norm(nom[r[5]]) for r in R if r[0]>=dia(COR)-21})
    # pesos finales con los 4 bloques
    M,_=mapa(t);b=coef(t,0);X=[]
    for T0,z0 in (('2024-01-01','2025-01-01'),('2025-01-01','2026-01-01'),('2026-01-01','2026-06-02'),('2026-06-02','2027-01-01')):
        q=vivo(t,M,T0,0,b)
        X+=[(lg(cl(pr[i]['pW'])),lg(cl(v))) for i,v in q.items() if i in pr and pr[i]['fin']=='F' and dia(T0)<=pr[i]['ts']/86400<dia(z0)]
    w=fitm(np.array(X)); print(t,len(J),len(ya),c,np.round(b,4),np.round(w,3),len(X))
    out[t]={'k':[c[0],c[1],c[2]],'b':[round(float(x),4) for x in b],'mez':[round(float(x),3) for x in w],'hasta':'2027-07-01' if t=='a' else '2028-06-01','j':J,'ya':ya}
json.dump(out,open('tenis-base.json','w'),ensure_ascii=False,separators=(',',':'))
