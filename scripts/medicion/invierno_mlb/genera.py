"""Lo que vale cada bateador para el arranque de MLB → invierno-mlb.json (lo lee invierno.js). Se corre UNA vez cada invierno, con la temporada que terminó ya en Retrosheet.
Uso: python3 lee.py (deja d.pkl; poner el año nuevo en su range) y luego python3 genera.py AÑO salida.json. Los números de MLB de cada jugador salen de chadwickbureau/register (reg/0.csv … reg/f.csv)."""
import sys,json,csv,glob
src=open(__file__.replace('genera.py','mide2.py')).read().split("def pit(L,y,f,i)")[0]; exec(src)
y=int(sys.argv[1]); LW.setdefault(y,0)
R2M={}
for f in glob.glob('reg/*.csv'):
  for r in csv.DictReader(open(f,encoding='utf-8')):
    if r['key_retro'] and r['key_mlbam']: R2M[r['key_retro']]=int(r['key_mlbam'])
EQ=dict(ANA=108,ARI=109,BAL=110,BOS=111,CHN=112,CIN=113,CLE=114,COL=115,DET=116,HOU=117,KCA=118,LAN=119,WAS=120,NYN=121,ATH=133,PIT=134,SDN=135,SEA=136,SFN=137,SLN=138,TBA=139,TEX=140,TOR=141,MIN=142,PHI=143,ATL=144,CHA=145,MIA=146,NYA=147,MIL=158)
nb=novato(BY,y); vb=lambda i:proy(BY,i,y,1200,nb)
eq={EQ[t]:round(1e4*sum(vb(i)*n for i,n in m.items())/sum(m.values())) for t,m in BT[y-1].items()}
ids={i for k in(1,2,3) for i,r in BY[y-k].items() if r[0]>0}; sin=[i for i in ids if i not in R2M]
o=dict(year=y,nov=round(1e4*nb),eq=eq,j={str(R2M[i]):round(1e4*vb(i)) for i in sorted(ids) if i in R2M})
json.dump(o,open(sys.argv[2],'w'),separators=(',',':'))
print(y,'bateadores',len(o['j']),'sin número de MLB',len(sin),sin[:8],'novato',o['nov'],'equipos',len(eq))
