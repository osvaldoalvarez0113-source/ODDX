# MLB: wOBA / wRC+, xwOBA en contra del abridor (de ahí sale el xERA) y bateo contra zurdos y derechos, contra la fórmula de hoy (21-dic-2026)
# Base = los 5 datos de la fórmula de la app (ERA del abridor, K-BB% de la temporada, K-BB% de 3 años, carreras por juego, carreras que permite), con pesos ajustados
# solo en temporadas anteriores; cada idea se agrega o reemplaza y se vuelve a ajustar igual. Prueba: 2022 a 2026, cada una con lo de antes.
# Todo se calcula solo con juegos de fechas ANTERIORES a la del juego (Savant: semanas ya cerradas).
# REGLA FIJADA ANTES DE CORRER (4 comparaciones principales, marcadas *): entra si z <= -2.25 (por ser cuatro), mejora en 4 de 5 temporadas y no baja los aciertos. Lo demás es informativo.
# Datos: ramas lu-S2021…lu-S2026 (juegos, fórmula y cierre) y datos-pa-mlb-2021…2026 (turnos por mano, Savant).
# Uso: python3 -I scripts/medicion/ofensiva_mlb.py CARPETA   (con lu-SAAAA/ y datos-pa-mlb-AAAA/ adentro)
import json, math, sys, bisect, datetime, numpy as np
from collections import defaultdict
from sklearn.linear_model import LogisticRegression
D = sys.argv[1]; AN = range(2021, 2027)
W = (0, .884, 1.257, 1.593, 2.058, .690, 0, .722)   # pesos de wOBA (FanGraphs, promedio 2021-2024): 1B 2B 3B HR BB – HBP
def woba(c): d = c[0] - c[6] - c[9]; return sum(W[i] * c[i] for i in range(1, 8)) / d if d > 0 else None
def ops(c):
    ab = c[0] - c[5] - c[6] - c[7] - c[8] - c[9]; h = c[1] + c[2] + c[3] + c[4]; d = ab + c[5] + c[6] + c[7] + c[8]
    return (h + c[5] + c[6] + c[7]) / d + (c[1] + 2 * c[2] + 3 * c[3] + 4 * c[4]) / ab if ab > 0 else None
J = {}; SAV = {}
for y in AN:
    for g in json.load(open(f'{D}/datos-pa-mlb-{y}/juegos-{y}.json')):
        if g.get('b'): g['yr'] = y; J[g['pk']] = g
    SAV[y] = [(s['d'], s['w']) for s in json.load(open(f'{D}/datos-pa-mlb-{y}/savant-{y}.json')) if s['w']]
# factor de parque: carreras en casa / fuera del equipo, 3 temporadas ANTERIORES como máximo, jalado a 1
PF = {}
for y in AN:
    c = defaultdict(lambda: [0, 0, 0, 0])
    for g in J.values():
        if y - 3 <= g['yr'] < y: r = g['hs'] + g['as']; x = c[g['h']]; x[0] += r; x[1] += 1; x = c[g['a']]; x[2] += r; x[3] += 1
    PF[y] = {t: ((x[0] / x[1]) / (x[2] / x[3]) * x[1] + 81) / (x[1] + 81) for t, x in c.items() if x[1] and x[3]}
# acumulados por equipo y fecha (estado ANTES de la fecha)
ac = defaultdict(list)
for g in sorted(J.values(), key=lambda g: (g['f'], g['t'])):
    for lado, t in (('h', g['h']), ('a', g['a'])):
        ac[(g['yr'], t)].append((g['f'], np.array(g['b'][lado]['L']), np.array(g['b'][lado]['R'])))
CUM = {}
for k, l in ac.items(): CUM[k] = ([x[0] for x in l], np.cumsum([x[1] for x in l], 0), np.cumsum([x[2] for x in l], 0))
LG = {}   # liga antes de la fecha, por mano
for y in AN:
    l = sorted(((x[0], x[1], x[2]) for (yy, t), v in ac.items() if yy == y for x in v), key=lambda x: x[0]); LG[y] = ([x[0] for x in l], np.cumsum([x[1] for x in l], 0), np.cumsum([x[2] for x in l], 0))
def antes(T, f): i = bisect.bisect_left(T[0], f) - 1; return (T[1][i], T[2][i]) if i >= 0 else None
# xwOBA en contra por lanzador: semanas cerradas antes de la fecha; previa = temporada anterior
def suma(ws, corte=None):
    o = defaultdict(lambda: [0., 0.])
    for d, w in ws:
        if corte and (datetime.date.fromisoformat(d) + datetime.timedelta(6)).isoformat() >= corte: continue
        for p, pa, xw, _ in w:
            if pa and xw is not None and xw == xw: o[p][0] += pa; o[p][1] += pa * xw
    return o
TOT = {y: suma(SAV[y]) for y in AN}; memo = {}
def xw(y, f, p, previa):
    k = (y, sum((datetime.date.fromisoformat(d) + datetime.timedelta(6)).isoformat() < f for d, _ in SAV[y]))
    if k not in memo: o = suma(SAV[y], f); memo[k] = (o, sum(v[1] for v in o.values()) / max(1, sum(v[0] for v in o.values())))
    o, lg = memo[k]; lg = lg or .315; pa, s = o.get(p, (0, 0)); base = lg
    if previa and y - 1 in TOT and p in TOT[y - 1]: q = TOT[y - 1][p]; l1 = sum(v[1] for v in TOT[y - 1].values()) / sum(v[0] for v in TOT[y - 1].values()); base = lg + (q[1] / q[0] - l1) * q[0] / (q[0] + 300)
    return (s + 200 * base) / (pa + 200) - lg
def nz(x, d): return d if x is None else x
filas = []; CR = []; sin = 0
for y in AN:
    for r in json.load(open(f'{D}/lu-S{y}/variantes_S{y}.json')):
        v = r['v']; g = J.get(v.get('pk'))
        if not g: sin += 1; continue
        L = v['L']; o = {}
        for s, k, riv in (('H', 'h', 'sam'), ('A', 'a', 'shm')):
            t = antes(CUM[(y, g[k])], r['f']) if (y, g[k]) in CUM else None; l = antes(LG[y], r['f'])
            if t is None or l is None or (t[0] + t[1])[0] < 200: o = None; break
            todo, lt = t[0] + t[1], l[0] + l[1]; w, lw = woba(todo), woba(lt); m = 0 if g.get(riv) == 'L' else 1
            pf = PF[y].get(g[k], 1); wr = ((w - lw) / 1.24 + .118) / (1 + (pf - 1) / 2) / .118   # wRC+ con medio parque (la mitad de los juegos son en casa)
            op, opm = ops(todo), ops(t[m]) if t[m][0] > 0 else None; f = max(.9, min(1.1, opm / op)) if opm else 1
            wm = woba(t[m]) if t[m][0] > 0 else w; lm = woba(l[m]); n = t[m][0]; ven = ((nz(wm, w) - w) - (lm - lw)) * n / (n + 1000)   # cuánto cambia contra esa mano, jalado a la liga con 1000 turnos
            o[s] = (w - lw, wr, f, ven)
        if not o: sin += 1; continue
        sH, sA, tH, tA = v['sH'], v['sA'], v['tH'], v['tA']
        kb = lambda s: ((nz(s['x']['kbb'], .12)) * (s['ip'] or 0) + .12 * 60) / ((s['ip'] or 0) + 60)
        k3 = lambda s: (s['h3']['kp'] - s['h3']['bbp']) if s['h3']['kp'] is not None and s['h3']['ip'] > 20 else .12
        rh, ra = nz(tH['rg'], 4.4), nz(tA['rg'], 4.4)
        x1 = [xw(y, r['f'], g[k], False) for k in ('sh', 'sa')]; x2 = [xw(y, r['f'], g[k], True) for k in ('sh', 'sa')]
        CR.append((y, g['hs'], g['as'], rh, ra, rh * o['H'][2], ra * o['A'][2], o['H'][0], o['A'][0], v['eH'], v['eA'], kb(sH), kb(sA), nz(tH['rag'], 4.4), nz(tA['rag'], 4.4), PF[y].get(g['h'], 1)))
        filas.append((y, r['y'], r['pK'], v['eA'] - v['eH'], (kb(sH) - kb(sA)) * 10, (k3(sH) - k3(sA)) * 10, rh - ra, nz(tA['rag'], 4.4) - nz(tH['rag'], 4.4),
                      (o['H'][0] - o['A'][0]) * 30, (o['H'][1] - o['A'][1]) * 4, rh * o['H'][2] - ra * o['A'][2], (o['H'][3] - o['A'][3]) * 30, (x1[1] - x1[0]) * 20, (x2[1] - x2[0]) * 20))
A = np.array(filas, float); S, Y, PK = A[:, 0], A[:, 1], A[:, 2]; T = [2022, 2023, 2024, 2025, 2026]; sel = np.isin(S, T)
ERA, KB, K3, RG, RA, WO, WR, RGM, VEN, XW, XP = range(3, 14); B = [ERA, KB, K3, RG, RA]
print('juegos', len(A), '· sin datos', sin, '· correlación carreras/wOBA %.2f · K-BB%%/xwOBA %.2f' % (np.corrcoef(A[:, RG], A[:, WO])[0, 1], np.corrcoef(A[:, KB], A[:, XW])[0, 1]))
print('ajuste por mano de la app: cambio típico de la diferencia de carreras %.3f' % np.mean(np.abs(A[:, RGM] - A[:, RG])))
ll = lambda p, y: -(y * np.log(p) + (1 - y) * np.log(1 - p)); acr = lambda p, y: np.mean((p >= .5) == (y == 1)) * 100
def wf(c):
    p = np.full(len(Y), np.nan)
    for t in T: tr, te = S < t, S == t; p[te] = LogisticRegression(C=1e6, max_iter=5000).fit(A[tr][:, c], Y[tr]).predict_proba(A[te][:, c])[:, 1]
    return p
b = wf(B); print('prueba 2022-2026: %d juegos · mercado %.4f %.1f%% · fórmula de hoy %.4f %.1f%%\n' % (sel.sum(), ll(PK[sel], Y[sel]).mean(), acr(PK[sel], Y[sel]), ll(b[sel], Y[sel]).mean(), acr(b[sel], Y[sel])))
sinRG = [c for c in B if c != RG]; sinERA = [c for c in B if c != ERA]
def fila(n, c, ref=None, rn=''):
    q = b if ref is None else ref; p = wf(c); d = ll(p[sel], Y[sel]) - ll(q[sel], Y[sel]); z = d.mean() / (d.std() / math.sqrt(len(d)))
    tt = [(ll(p[S == t], Y[S == t]) - ll(q[S == t], Y[S == t])).mean() * 1000 for t in T]; dj = int(((p[sel] >= .5) == (Y[sel] == 1)).sum() - ((q[sel] >= .5) == (Y[sel] == 1)).sum())
    pasa = z <= -2.25 and sum(x < 0 for x in tt) >= 4 and dj >= 0
    print('%-44s %+.2f milésimas z %+.1f · aciertos %.1f%% (%+d juegos) · mejor en %d de 5 [%s]%s' % (n, d.mean() * 1000, z, acr(p[sel], Y[sel]), dj, sum(x < 0 for x in tt), ' '.join('%+.1f' % x for x in tt), ('  → ' + ('PASA' if pasa else 'no pasa')) if n[0] == '*' else '')); return p
fila('* wOBA agregado', B + [WO]); fila('  wOBA en vez de carreras por juego', sinRG + [WO])
fila('* wRC+ agregado (parque)', B + [WR]); fila('  wRC+ en vez de carreras por juego', sinRG + [WR])
fila('* xwOBA en contra (temporada) agregado', B + [XW]); fila('  xwOBA en contra + temporada anterior', B + [XP]); fila('  xwOBA en vez de ERA', sinERA + [XW]); fila('  xwOBA + anterior en vez de ERA', sinERA + [XP])
pm = fila('* zurdos/derechos como la app (×0.90-1.10)', sinRG + [RGM]); fila('  contra esa mano, jalado a la liga', B + [VEN])
print(); fila('  wOBA + xwOBA (temporada y anterior)', B + [WO, XP])
# sobre el precio
lk = np.log(PK / (1 - PK)); A = np.column_stack([A, lk]); k0 = wf([14])
print('\nsobre el precio de cierre (negativo = le agrega algo):')
for n, c in (('wOBA', WO), ('wRC+', WR), ('xwOBA en contra', XW), ('xwOBA + anterior', XP), ('contra esa mano', VEN)):
    p = wf([14, c]); d = ll(p[sel], Y[sel]) - ll(k0[sel], Y[sel]); print('  %-18s %+.2f milésimas z %+.1f' % (n, d.mean() * 1000, d.mean() / (d.std() / math.sqrt(len(d)))))

# control: si el método sirve, quitar el K-BB% (que sí pasó en noviembre) tiene que empeorar
print('\ncontrol:'); fila('  fórmula de hoy SIN K-BB%', [ERA, RG, RA])
fx = lambda c: 1 / (1 + np.exp(-4 * .06 * (A[:, ERA] * .2 + A[:, KB] + A[:, K3] * .5 + A[:, c] * .75 + A[:, RA] * .92 * .8 + .55)))   # pesos fijos de la app, aprox. 6 puntos por carrera
d = ll(fx(RGM)[sel], Y[sel]) - ll(fx(RG)[sel], Y[sel]); print('con los pesos fijos de la app, ajuste por mano contra sin ajuste: %+.2f milésimas z %+.1f · %+d juegos' % (d.mean() * 1000, d.mean() / (d.std() / math.sqrt(len(d))), int(((fx(RGM) >= .5) == (Y == 1))[sel].sum() - ((fx(RG) >= .5) == (Y == 1))[sel].sum())))
# carreras de cada equipo (lo que usa el total): error cuadrado de un ajuste lineal, misma prueba por temporadas
C = np.array(CR, float); Sr = np.r_[C[:, 0], C[:, 0]]; R_ = np.r_[C[:, 1], C[:, 2]]; loc = np.r_[np.ones(len(C)), np.zeros(len(C))]; pq = np.r_[C[:, 15], C[:, 15]]
of, om, wo = np.r_[C[:, 3], C[:, 4]], np.r_[C[:, 5], C[:, 6]], np.r_[C[:, 7], C[:, 8]] * 30; er, kq, rg = np.r_[C[:, 10], C[:, 9]], np.r_[C[:, 12], C[:, 11]], np.r_[C[:, 14], C[:, 13]]
def err(cs):
    X = np.column_stack([np.ones(len(R_)), loc, pq, er, kq, rg] + cs); e = np.full(len(R_), np.nan)
    for t in T: tr, te = Sr < t, Sr == t; e[te] = (R_[te] - X[te] @ np.linalg.lstsq(X[tr], R_[tr], rcond=None)[0]) ** 2
    return e
e0 = err([of]); q = np.isin(Sr, T); print('\ncarreras por equipo (%d): error de la base %.4f' % (q.sum(), e0[q].mean()))
for n, cs in (('ajuste por mano de la app', [om]), ('wOBA en vez de carreras', [wo]), ('carreras + wOBA', [of, wo])):
    d = err(cs) - e0; print('  %-28s %+.4f z %+.1f · mejor en %d de 5' % (n, d[q].mean(), d[q].mean() / (d[q].std() / math.sqrt(q.sum())), sum(d[Sr == t].mean() < 0 for t in T)))
l = LG[2024]; print('\nrevisión: OPS de la liga 2024 %.3f, wOBA %.3f' % (ops(l[1][-1] + l[2][-1]), woba(l[1][-1] + l[2][-1])))
