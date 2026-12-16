import json,gzip,glob,math,re,os,unicodedata,datetime as D
E=lambda k,d:os.environ.get(k,d)
def nrm(s):
    s=unicodedata.normalize('NFD',s.lower());s=''.join(c for c in s if c.isalnum() and not unicodedata.combining(c));return s
reg=json.load(open(E('OVA_REG','liga-registro.json')))['items'];reg=reg if isinstance(reg,list) else list(reg.values())
R={str(x['ext']):x for x in reg if x.get('dep')=='futbol'}
act=json.load(open(E('OVA_ACT','partidos_actual.json')));LG={'E0':'eng.1','SP1':'esp.1','I1':'ita.1','D1':'ger.1','F1':'fra.1'}
A=[a for a in act if a['d']>1791000000000]
def sim(a,b):
    a,b=nrm(a),nrm(b);return a in b or b in a or a[:5]==b[:5]
SH=('Shot On Target','Shot Off Target','Shot Blocked','Shot Hit Woodwork')
out=[];bad=0;nm=0
for p in sorted(glob.glob(E('OVA_HIST','datos/futbol')+'/*/*.gz')):
    j=json.load(gzip.open(p));c=j['cab'];L=[e for e in c['equipos'] if e['local']][0];V=[e for e in c['equipos'] if not e['local']][0]
    if c['estado']!='STATUS_FULL_TIME':continue
    ts=D.datetime.fromisoformat(c['fecha'].replace('Z','+00:00')).timestamp()*1000
    goals=[];shots=[];reds=[];sc=(0,0)
    for q in j['jugadas']:
        per=q['per']
        if per not in(1,2):continue
        m=q['cs']/60
        # minuto efectivo: primera mitad tope 45
        m=min(m,45) if per==1 else max(45.01,min(m,90))
        m_=m
        t=q['t']
        g=re.match(r'^(?:Own )?Goal.*?! (.+?) (\d+), (.+?) (\d+)\.',q['txt'] or '') or re.search(r'(?:Goal!|Own Goal by [^.]*\.) ?\s*(.+?) (\d+), (.+?) (\d+)\.',q['txt'] or '')
        isg=q['gol']
        if isg:
            side=0 if q['eq']==L['id'] else 1
            if t=='Own Goal': pass
            goals.append([m_,side,t,(int(g.group(2)),int(g.group(4))) if g else None])
        if t in SH or (isg and t not in('Own Goal','Penalty - Scored')):
            if q['x'] is not None: shots.append([m_,0 if q['eq']==L['id'] else 1,q['x'],q['y'],1 if isg else 0,1 if (t=='Shot On Target' or isg) else 0,1 if ('header' in (q['txt'] or '').lower()) else 0])
        if t=='Red Card': reds.append([m_,0 if q['eq']==L['id'] else 1])
    f=(int(L['marcador']),int(V['marcador']))
    # reconstruir marcador por texto
    seq=[];s=(0,0);ok=True
    for g in goals:
        if g[3] and sum(g[3])==sum(s)+1: n=g[3]
        else: n=(s[0]+(g[1]==0),s[1]+(g[1]==1)) if g[2]!='Own Goal' else (s[0]+(g[1]==1),s[1]+(g[1]==0))
        seq.append([g[0],0 if n[0]>s[0] else 1]);s=n
    if s!=f: bad+=1;continue
    mk=ou=None;r=R.get(c['id'])
    if r and r['p'].get('mercado'):
        x=r['p']['mercado'];mk=[x[0],x[2],x[1]]
        tt=r.get('mk',{}).get('tot')
        if tt and tt['p'].get('mercado') and tt['l'] in(2.5,): ou=tt['p']['mercado']
    if not mk:
        for a in A:
            if LG.get(a['lg'])==c['liga'] and abs(a['d']-ts)<1.6*864e5 and (a['gh'],a['ga'])==f and sim(a['h'],L['nombre']) and sim(a['a'],V['nombre']): mk=a['mk'];ou=a['ou'];break
    nm+=mk is not None
    out.append(dict(id=c['id'],lg=c['liga'],ts=ts,h=L['nombre'],a=V['nombre'],f=f,g=seq,s=shots,r=reds,mk=mk,ou=ou))
json.dump(out,open('p.json','w'));print('ok',len(out),'marcador no cuadra',bad,'con mercado',nm,'con total',sum(1 for o in out if o['ou']))
