# NBA: ¿la eficiencia por posesión (net rating ajustado por rival) mide mejor que el margen en puntos que usa el Modelo OVA? (21-dic-2026)
# Mismo motor de scripts/correr_deportes.js (kM 0.06, arrastre 0.65, back-to-back 1.5), pero aprende del margen por 100 posesiones y lo vuelve a puntos con el ritmo esperado.
# Datos: rama resultados-nba-mia (juegos_nba.json, filas_nba.json) y rama datos-resumenes (resumenes.json, posesiones de ESPN por juego).
# Regla fijada antes de correr: entra si, ajustando solo con temporadas anteriores, baja la pérdida con z <= -2, mejora en 4 de 5 temporadas y no baja los aciertos.
# Uso: python3 -I scripts/medicion/eficiencia_nba.py CARPETA_MIA CARPETA_RESUMENES
import json, math, sys, datetime, numpy as np
from collections import defaultdict
from scipy.stats import norm
from sklearn.linear_model import LogisticRegression
M, Rz = sys.argv[1], sys.argv[2]
G = sorted(json.load(open(M + '/juegos_nba.json')), key=lambda g: (g['ts'], g['id']))
F = {r['id']: r for r in json.load(open(M + '/filas_nba.json'))}
P = json.load(open(Rz + '/resumenes.json'))['nba']
def sk(ts): d = datetime.datetime.fromtimestamp(ts / 1000, datetime.timezone.utc); return d.year if d.month >= 9 else d.year - 1
def dk(ts): return int((ts / 1000 - 6 * 3600) // 86400)
def pos(g):
    p = (P.get(g['id']) or {}).get('p') or {}; v = [x for x in p.values() if x and 60 < x < 160]
    return sum(v) / len(v) if len(v) == 2 else None
def motor(efic, kM=0.06, carry=0.65, H=2.4, B=1.5, kR=0.08):
    m = defaultdict(float); of = defaultdict(float); de = defaultdict(float); ri = defaultdict(float); last = {}; lg = 99.0; lp = 113.0; s0 = None; sal = {}; sse = n = 0
    for g in G:
        s = sk(g['ts'])
        if s0 is not None and s != s0:
            for D in (m, of, de, ri):
                for k in D: D[k] *= carry
        s0 = s; h, a, d = g['h'], g['a'], dk(g['ts']); f = lambda t: B if last.get(t) == d - 1 else 0
        ps = pos(g); pe = lg + ri[h] + ri[a]; esc = pe / 100 if efic else 1
        pm = (m[h] - m[a]) * esc + H + f(a) - f(h)
        sal[g['id']] = (pm, math.sqrt(sse / n) if n > 100 else 12.4, of[h] - of[a], de[h] - de[a], pe)
        mar = g['hs'] - g['as']; e = max(-20, min(20, mar - pm)); sse += e * e; n += 1
        usa = (ps if ps else lg) / 100
        m[h] += kM * (e / usa if efic else e); m[a] -= kM * (e / usa if efic else e)
        # ataque y defensa por separado, puntos por 100 posesiones contra lo esperado (de: + = defiende mejor)
        ph, pa = g['hs'] / usa, g['as'] / usa; c = lambda x: max(-25, min(25, x))
        eh = c(ph - (lp + of[h] - de[a])); ea = c(pa - (lp + of[a] - de[h])); lp += 0.01 * ((ph + pa) / 2 - lp)
        of[h] += kM * eh; de[a] -= kM * eh; of[a] += kM * ea; de[h] -= kM * ea
        if ps: x = ps - pe; ri[h] += kR * x; ri[a] += kR * x; lg += 0.01 * (ps - lg)
        last[h] = last[a] = d
    return sal
pt, ef = motor(False), motor(True)
R = [];  con = 0
for g in G:
    r = F.get(g['id'])
    if not r or not r.get('mlH') or not r.get('mlA') or r['V0']['cH'] < 5 or r['V0']['cA'] < 5: continue
    i = lambda x: -x / (-x + 100) if x < 0 else 100 / (x + 100); q, w = i(r['mlH']), i(r['mlA']); con += pos(g) is not None
    lo = lambda p: math.log(min(max(p, 1e-4), 1 - 1e-4) / (1 - min(max(p, 1e-4), 1 - 1e-4)))
    e, p0 = ef[g['id']], pt[g['id']]
    R.append((r['sk'], 1 if g['hs'] > g['as'] else 0, q / (q + w), lo(norm.cdf(r['V0']['pm'] / r['V0']['sM'])), lo(norm.cdf(e[0] / e[1])), e[2] / 5, e[3] / 5, lo(norm.cdf(p0[0] / p0[1]))))
A = np.array(R); S, Y, PK = A[:, 0], A[:, 1], A[:, 2]
print('juegos', len(A), '· con posesiones', con, '· motor propio contra el de la app: correlación %.4f' % np.corrcoef(A[:, 3], A[:, 7])[0, 1])
ll = lambda p, y: -(y * np.log(p) + (1 - y) * np.log(1 - p)); ac = lambda p, y: np.mean((p >= .5) == (y == 1)) * 100
T = [t for t in sorted(set(S)) if t > min(S)]
def wf(cols):
    p = np.full(len(Y), np.nan)
    for t in T: tr, te = S < t, S == t; p[te] = LogisticRegression(C=1e6, max_iter=5000).fit(A[tr][:, cols], Y[tr]).predict_proba(A[te][:, cols])[:, 1]
    return p
sel = np.isin(S, T); b = wf([3]); print('prueba %d-%d: %d juegos · mercado %.4f %.1f%% · Modelo OVA (sin ESPN) %.4f %.1f%%' % (T[0], T[-1], sel.sum(), ll(PK[sel], Y[sel]).mean(), ac(PK[sel], Y[sel]), ll(b[sel], Y[sel]).mean(), ac(b[sel], Y[sel])))
for n, c in (('eficiencia EN VEZ de puntos', [4]), ('OVA + eficiencia', [3, 4]), ('OVA + ataque y defensa por 100', [3, 5, 6]), ('ataque y defensa solos', [5, 6])):
    p = wf(c); d = ll(p[sel], Y[sel]) - ll(b[sel], Y[sel]); mt = [(int(t), round((ll(p[S == t], Y[S == t]) - ll(b[S == t], Y[S == t])).mean() * 1000, 2), round(ac(p[S == t], Y[S == t]) - ac(b[S == t], Y[S == t]), 1)) for t in T]
    print('%-32s %.4f (%+.2f milésimas, z %+.1f) aciertos %.1f%% (%+d juegos) · por temporada %s' % (n, ll(p[sel], Y[sel]).mean(), d.mean() * 1000, d.mean() / (d.std() / math.sqrt(len(d))), ac(p[sel], Y[sel]), round((ac(p[sel], Y[sel]) - ac(b[sel], Y[sel])) * sel.sum() / 100), mt))
# ¿le agrega algo al precio?
lk = np.log(PK / (1 - PK)); A = np.column_stack([A, lk]); k0 = wf([8]); k1 = wf([8, 4]); d = ll(k1[sel], Y[sel]) - ll(k0[sel], Y[sel]); print('precio + eficiencia contra precio solo: %+.2f milésimas, z %+.1f' % (d.mean() * 1000, d.mean() / (d.std() / math.sqrt(len(d)))))
