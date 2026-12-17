import csv,glob,re,unicodedata,pickle,datetime as D,os
def norm(s):
    s=unicodedata.normalize('NFD',s or ''); s=''.join(c for c in s if not unicodedata.combining(c)).lower()
    return re.sub(r'\s+',' ',re.sub(r'[^a-z ]+',' ',s)).strip()
RO={'Q1':0,'Q2':1,'Q3':2,'Q4':3,'ER':3.5,'R128':4,'R64':5,'R32':6,'R16':7,'RR':7.5,'QF':8,'SF':9,'BR':10,'F':11}
SU={'Hard':0,'Carpet':0,'Clay':1,'Grass':2,'':0}
E0=D.date(1970,1,1)
out={}
for t,d in (('a','atp'),('w','wta')):
    R=[];nom={}
    for f in sorted(glob.glob(f'sack/{d}/{d}_matches_*.csv')):
        m=re.search(r'_matches_(?:(qual_chall|futures|qual_itf)_)?(\d{4})\.csv$',f)
        if not m or int(m[2])<2008: continue
        for x in csv.DictReader(open(f,encoding='utf-8',errors='replace')):
            sc=x['score'] or ''
            if 'W/O' in sc or 'W/O' in sc.upper() or not sc.strip() : continue
            fd=x['tourney_date']; dd=(D.date(int(fd[:4]),int(fd[4:6]),int(fd[6:8]))-E0).days
            lv=x['tourney_level']; q=x['round'] in('Q1','Q2','Q3','Q4')
            n=0 if (not m[1]) else (2 if (m[1]=='futures' or lv in('15','25','35','40','50','60','75','80','100','10')) else 1)
            if n==0 and lv in('35+H','50+H'): n=2
            ev= 1 if (n==0 and lv!='D') or (q and lv in('G','M','A','I','P','PM')) else 0
            w,l=x['winner_id'],x['loser_id']; nom.setdefault(w,x['winner_name']);nom.setdefault(l,x['loser_name'])
            st=None
            try:
                s=[float(x[k]) for k in('w_svpt','w_1stWon','w_2ndWon','l_svpt','l_1stWon','l_2ndWon')]
                if s[0]>=20 and s[3]>=20: st=((s[1]+s[2])/s[0],(s[4]+s[5])/s[3],s[0],s[3])
            except: pass
            R.append((dd,RO.get(x['round'],6),x['tourney_id'],int(x['match_num'] or 0) if (x['match_num'] or '0').isdigit() else 0,w,l,SU.get(x['surface'],0),n,ev,0 if 'RET' in sc.upper() or 'DEF' in sc.upper() else 1,st))
    R.sort(key=lambda r:(r[0],r[1],r[2],r[3]))
    print(t,len(R),len(nom),sum(r[8] for r in R)); out[t]=(R,nom)
pickle.dump(out,open('arch.pkl','wb'))
