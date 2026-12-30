"""¿Pesa más que falte un jugador según su posición? (29-dic-2026, pregunta de Osvaldo)
Uso: python3 bajas_posicion.py carpeta   (nba.json, nfl.json = boxscores; f6.json = filas_nba; nflg.json, fut.json, valor_once.csv, pos.json = {depID: posición de ESPN})
REGLA FIJADA ANTES DE CORRER. Titular de siempre: NBA, los 5 de más minutos (24+) que jugaron en los últimos 12 días de juego del equipo; NFL, abajo. Falta = no aparece en el boxscore.
 1) Sin mirar el precio: margen − lo que esperaba el modelo sin bajas, según cuántos faltan de cada posición (local − visita).
 2) Encima del precio de cierre. Entraría a la app solo si |z| >= 3 (se prueban unas 15 cosas) y va al mismo lado en la mayoría de temporadas."""
import json, sys, math, collections, numpy as np
D = sys.argv[1].rstrip('/') + '/'; J = lambda f: json.load(open(D + f)); POS = J('pos.json')
def reg(y, X):
    X = np.c_[np.ones(len(y)), X]; b, *_ = np.linalg.lstsq(X, y, rcond=None); e = y - X @ b; iv = np.linalg.inv(X.T @ X); V = iv @ (X.T * e ** 2) @ X @ iv
    return b[1:], np.sqrt(np.diag(V))[1:]
def tabla(tit, noms, y, X, T, n):
    b, s = reg(y, X); print('\n' + tit)
    for i, k in enumerate(noms):
        t = []
        for q in sorted(set(T)):
            m = T == q
            if (X[m][:, i] != 0).sum() >= 8: t.append(reg(y[m], X[m])[0][i])
        print(f'  falta {k:12s} {b[i]:+6.2f} ± {2 * s[i]:.2f}  z {b[i] / s[i]:+.1f}   veces {n[k]:5d}   temporadas negativas {sum(x < 0 for x in t)} de {len(t)}')
G3 = {'PG': 'G', 'SG': 'G', 'G': 'G', 'SF': 'F', 'PF': 'F', 'F': 'F', 'C': 'C'}
# ---------------- NBA
mod = {str(r['id']): r for r in J('f6.json')}; H = collections.defaultdict(list); R = []; PJ = collections.defaultdict(int)
for g in sorted(J('nba.json')['g'], key=lambda z: z['ts']):
    f = {}
    for l in 'ha':
        t = (g['sk'], g[l]); hoy = {p[1]: p for p in g['p'] if p[0] == g[l] and (p[2] or 0) > 0}; h = H[t]
        if len(h) >= 10 and len(hoy) >= 7:
            m = collections.defaultdict(list)
            for x in h:
                for i, mi in x.items(): m[i].append(mi)
            rec = set().union(*[set(x) for x in h[-12:]]); top = sorted(((np.mean(v), i) for i, v in m.items() if len(v) >= 5 and np.mean(v) >= 24 and i in rec), reverse=True)[:5]
            c = collections.Counter(G3.get(POS.get('nba' + i)) for _, i in top if i not in hoy); c['estrella'] = int(bool(top) and top[0][1] not in hoy); f[l] = c
        H[t].append({i: p[2] for i, p in hoy.items()})
    r = mod.get(str(g['id']))
    if len(f) == 2 and r and r.get('spread') is not None and r.get('V0') and r.get('total'):
        dc = lambda a: 100 / (a + 100) if a > 0 else -a / (100 - a)
        a, b = dc(r['mlH']), dc(r['mlA']); R.append((f['h'], f['a'], g['hs'], g['as'], r['spread'], r['total'], r['V0']['pm'], a / (a + b), g['sk']))
print('NBA', len(R), 'juegos'); N = ['G', 'F', 'C']; NN = {'G': 'base/escolta', 'F': 'alero', 'C': 'pívot'}
T = np.array([r[8] for r in R]); X = np.array([[r[0][k] - r[1][k] for k in N] for r in R], float); n = {NN[k]: sum(r[0][k] + r[1][k] for r in R) for k in N}; nn = [NN[k] for k in N]
mar = np.array([r[2] - r[3] for r in R], float); sp = np.array([r[4] for r in R], float); pm = np.array([r[6] for r in R], float); p = np.array([r[7] for r in R])
tabla('1) Puntos de margen que pierde el equipo, contra el modelo sin bajas', nn, mar - pm, X, T, n)
tabla('2) Lo mismo, encima de la línea de cierre', nn, mar + sp, X, T, n)
tabla('3) Veces que gana, encima del precio (en puntos de %)', nn, 100 * ((mar > 0) - p), X, T, n)
Xe = np.array([[r[0]['estrella'] - r[1]['estrella']] for r in R], float); ne = {'el de más min': sum(r[0]['estrella'] + r[1]['estrella'] for r in R)}
tabla('1b) El de más minutos, contra el modelo', list(ne), mar - pm, Xe, T, ne); tabla('2b) Encima de la línea', list(ne), mar + sp, Xe, T, ne)
# ataque y defensa: puntos propios y del rival contra lo que esperaba la línea; una fila por equipo
y1, y2, Z, TT = [], [], [], []
for a, b, hs, as_, s, t, _, _, sk in R:
    eh, ea = (t - s) / 2, (t + s) / 2; Z += [[a[k] for k in N] + [b[k] for k in N], [b[k] for k in N] + [a[k] for k in N]]; y1 += [hs - eh, as_ - ea]; y2 += [as_ - ea, hs - eh]; TT += [sk, sk]
tabla('4) Puntos que ANOTA el equipo, contra la línea', nn, np.array(y1), np.array(Z, float), np.array(TT), n); tabla('5) Puntos que LE ANOTAN, contra la línea', nn, np.array(y2), np.array(Z, float), np.array(TT), n)
print('\n6) Solo le falta UN titular y al otro ninguno: gana lo que dice el precio?')
for k in N + ['estrella']:
    w = [(((hs > as_) if u == 0 else (as_ > hs)), (q if u == 0 else 1 - q)) for a, b, hs, as_, s, t, _, q, sk in R for u, (m, o) in enumerate(((a, b), (b, a))) if sum(m[z] for z in N) == 1 and sum(o[z] for z in N) == 0 and m[k] == 1]
    g, e = sum(x[0] for x in w), sum(x[1] for x in w); v = sum(x[1] * (1 - x[1]) for x in w); print(f"  {NN.get(k, 'el de más min'):14s} {len(w):4d} juegos   precio {100 * e / len(w):.1f}%   ganó {100 * g / len(w):.1f}%   z {(g - e) / math.sqrt(v):+.1f}")
print('\n7) Falta un alero (2+ menos de diferencia no se mira): ¿el rival pasa de los puntos que le daba la línea?')
for q in [None] + sorted(set(T)):
    w = [((as_ if u == 0 else hs) > ((t + s) / 2 if u == 0 else (t - s) / 2)) for a, b, hs, as_, s, t, _, _, sk in R for u, m in enumerate((a, b)) if m['F'] >= 1 and (q is None or sk == q)]
    print(f"  {q or 'todas'}: {len(w)} veces, pasó {100 * np.mean(w):.1f}% (z {(np.mean(w) - .5) * 2 * len(w) ** .5:+.1f})")
w = [((as_ if u == 0 else hs) > ((t + s) / 2 if u == 0 else (t - s) / 2)) for a, b, hs, as_, s, t, _, _, sk in R for u, m in enumerate((a, b)) if m['F'] == 0]
print(f'  sin faltar ninguno: {len(w)} veces, pasó {100 * np.mean(w):.1f}%')
# ---------------- NFL: QB = más pases en los últimos 3; RB = más acarreos en 4; WR y TE = más yardas en 5; defensa = salió en 5 de los últimos 5 (ESPN solo lista al que tuvo alguna jugada)
box = {g['id']: g for g in J('nfl.json')['g']}; H = collections.defaultdict(list); R = []; GD = {'DE': 'DL', 'DT': 'DL', 'NT': 'DL', 'LB': 'LB', 'CB': 'CB', 'S': 'S'}; NF = ['QB', 'RB', 'WR', 'TE', 'DL', 'LB', 'CB', 'S']
NNF = dict(QB='mariscal', RB='corredor', WR='receptor 1', TE='ala cerrada', DL='línea def.', LB='apoyador', CB='esquinero', S='safety')
for sk, te in sorted(J('nflg.json')['temps'].items()):
    for g in sorted(te['juegos'], key=lambda z: z['ts']):
        b = box.get(g['id'])
        if not b: continue
        f = {}
        for l in 'ha':
            hoy = {p[1]: p for p in b['p'] if p[0] == g[l]}; h = H[(sk, g[l])]; pos = lambda i: POS.get('nfl' + i)
            if len(h) >= 4 and len(hoy) >= 15:
                c = collections.Counter()
                def lider(col, n, ps): 
                    s = collections.Counter()
                    for x in h[-n:]:
                        for i, p in x.items():
                            if pos(i) in ps: s[i] += p[col] or 0
                    return s.most_common(1)[0][0] if s else None
                q = lider(2, 3, ('QB',)); c['QB'] = int(bool(q) and not (q in hoy and (hoy[q][2] or 0) > 0))
                for k, col, n, ps in (('RB', 6, 4, ('RB', 'FB')), ('WR', 10, 5, ('WR',)), ('TE', 10, 5, ('TE',))): i = lider(col, n, ps); c[k] = int(bool(i) and i not in hoy)
                if len(h) >= 5:
                    for i in set.intersection(*[set(x) for x in h[-5:]]):
                        if pos(i) in GD and i not in hoy: c[GD[pos(i)]] += 1
                f[l] = c
            H[(sk, g[l])].append(hoy)
        L = g.get('linea') or {}
        if len(f) == 2 and L.get('sp') is not None and L.get('ml') and None not in L['ml'] and all(L['ml']) and 'ive' not in str(L.get('prov')):
            a, b2 = dc(L['ml'][0]), dc(L['ml'][1]); R.append((f['h'], f['a'], g['hs'], g['as'], L['sp'], a / (a + b2), sk))
T = np.array([r[6] for r in R]); X = np.array([[r[0][k] - r[1][k] for k in NF] for r in R], float); n = {NNF[k]: sum(r[0][k] + r[1][k] for r in R) for k in NF}; nn = [NNF[k] for k in NF]
mar = np.array([r[2] - r[3] for r in R], float); sp = np.array([r[4] for r in R]); p = np.array([r[5] for r in R])
print('\nNFL', len(R), 'juegos'); tabla('1) Puntos de margen, encima de la línea', nn, mar + sp, X, T, n); tabla('2) Veces que gana, encima del precio (puntos de %)', nn, 100 * ((mar > 0) + .5 * (mar == 0) - p), X, T, n)
Hh = collections.defaultdict(list)   # sin mirar el precio: contra el promedio del equipo en sus últimos 8
# ---------------- FÚTBOL: valor de la línea que sale hoy contra lo normal del equipo (promedio de sus 10 anteriores). «Falta» = sale con 30% menos
import csv, datetime
LG = {'E0': 'GB1', 'SP1': 'ES1', 'I1': 'IT1', 'D1': 'L1', 'F1': 'FR1'}; V = list(csv.DictReader(open(D + 'valor_once.csv'))); P = [x for x in J('fut.json') if x.get('mk')]; idx = collections.defaultdict(list); fl = lambda z: float(z) if z not in ('', None) else float('nan')
NL = ['por', 'def', 'med', 'ata']; NNL = dict(por='portero', **{'def': 'defensa'}, med='medio', ata='ataque'); H = collections.defaultdict(list)
for r in sorted(V, key=lambda z: z['date']):
    for l in 'ha':
        t = (r['season'], r['home_club_id' if l == 'h' else 'away_club_id']); h = H[t]; hoy = [fl(r[k + '_' + l]) for k in NL]; r['c' + l] = None
        if len(h) >= 6: m = np.nanmean(h[-10:], axis=0); r['c' + l] = [int(m[i] > 0 and hoy[i] < .7 * m[i]) for i in range(4)]
        H[t].append(hoy)
    idx[(r['competition_id'], r['date'][:10])].append(r)
dia = lambda ms, k: (datetime.datetime.fromtimestamp(ms / 1000, datetime.timezone.utc) + datetime.timedelta(days=k)).strftime('%Y-%m-%d'); co = collections.Counter(); gol = lambda r, x: float(r['home_club_goals']) == x['gh'] and float(r['away_club_goals']) == x['ga']
for x in P:
    for r in idx[(LG[x['lg']], dia(x['d'], 0))]:
        if gol(r, x): co[(x['h'], r['home_club_id'])] += 1; co[(x['a'], r['away_club_id'])] += 1
nom = {}
for (a, c), _ in co.most_common(): nom.setdefault(a, c)
R = []
for x in P:
    r = next((r for k in (0, 1, -1) for r in idx[(LG[x['lg']], dia(x['d'], k))] if r['home_club_id'] == nom.get(x['h']) and r['away_club_id'] == nom.get(x['a']) and gol(r, x)), None)
    if r and r['ch'] and r['ca']: R.append((r['ch'], r['ca'], x))
T = np.array([r[2]['t'] for r in R]); X = np.array([np.subtract(r[0], r[1]) for r in R], float); n = {NNL[k]: sum(r[0][i] + r[1][i] for r in R) for i, k in enumerate(NL)}; nn = [NNL[k] for k in NL]
pts = lambda y: 3 if y == 0 else 1 if y == 1 else 0
print('\nFÚTBOL', len(R), 'partidos'); tabla('1) Veces que gana o empata a medias, encima del precio de cierre (puntos de %)', nn, np.array([100 * (((x['y'] == 0) - (x['y'] == 2)) - (x['mk'][0] - x['mk'][2])) / 2 for _, _, x in R]), X, T, n)
Z, y1, y2, TT = [], [], [], []
hist = collections.defaultdict(list)
for a, b, x in sorted(R, key=lambda z: z[2]['d']):
    for m, o, nm, ps, si in ((a, b, x['h'], x['mk'][0], x['y'] == 0), (b, a, x['a'], x['mk'][2], x['y'] == 2)): Z.append(m + o); y1.append(100 * (si - ps)); TT.append(x['t'])
tabla('2) Veces que GANA, encima del precio (una fila por equipo)', nn, np.array(y1), np.array(Z, float), np.array(TT), n)
# ---------------- ¿El esquinero es de verdad o es la lista de ESPN? El que va perdiendo recibe menos pases y su esquinero puede quedarse sin jugada (y sin salir en la lista) habiendo jugado
print('\nNFL, esquinero: separar la baja de verdad de «jugó pero no salió en la lista»'); H = collections.defaultdict(list); S = collections.defaultdict(list); GG = []
for sk, te in sorted(J('nflg.json')['temps'].items()):
    for g in sorted(te['juegos'], key=lambda z: z['ts']):
        b = box.get(g['id'])
        if b:
            for l in 'ha': H[(sk, g[l])].append((g, l, {p[1] for p in b['p'] if p[0] == g[l]}))
for (sk, t), h in H.items():
    for k in range(6, len(h)):
        g, l, hoy = h[k]; L = g.get('linea') or {}
        if len(hoy) < 15 or not L.get('ml') or not all(L['ml']) or L.get('sp') is None: continue
        a, b2 = dc(L['ml'][0]), dc(L['ml'][1]); q = a / (a + b2); m = g['hs'] - g['as'] + L['sp']; e = (((g['hs'] > g['as']) - q) if l == 'h' else ((g['as'] > g['hs']) - (1 - q)), m if l == 'h' else -m)
        cb = [i for i in set.intersection(*[h[j][2] for j in range(k - 5, k)]) if POS.get('nfl' + i) == 'CB']; f = [i for i in cb if i not in hoy]
        if f: S['volvió el juego siguiente' if k + 1 < len(h) and f[0] in h[k + 1][2] else 'siguió fuera' if k + 1 < len(h) else 'último juego'].append(e)
        v = [i for i in set.intersection(*[h[j][2] for j in range(k - 6, k - 1)]) if POS.get('nfl' + i) == 'CB' and i not in h[k - 1][2]]
        if v: S['ya faltó el juego anterior (se sabe antes), juegue o no hoy'].append(e)
        if any(i not in hoy for i in v): S['faltó el anterior y hoy también'].append(e)
for k, w in S.items(): a = np.array(w, float); print(f'  {k}: {len(a)} veces, gana {100 * a[:, 0].mean():+.1f} contra el precio (z {a[:, 0].mean() / a[:, 0].std() * len(a) ** .5:+.1f}), margen {a[:, 1].mean():+.2f} (z {a[:, 1].mean() / a[:, 1].std() * len(a) ** .5:+.1f})')
